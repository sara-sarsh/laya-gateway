#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../../.." && pwd)"
TAURI_DIR="$ROOT_DIR/apps/laya-desktop/src-tauri"
DIST_DIR="$ROOT_DIR/dist"
APP_NAME="Laya Gateway.app"
DMG_NAME="Laya-Gateway-3.2.0-arm64.dmg"

echo "Building release binary..."
cd "$TAURI_DIR"
if [[ -n "${SSL_CERT_FILE:-}" && -z "${CARGO_HTTP_CAINFO:-}" ]]; then
  export CARGO_HTTP_CAINFO="$SSL_CERT_FILE"
fi
cargo build --release --locked

BIN_PATH="$TAURI_DIR/target/release/laya-gateway"
if [[ ! -f "$BIN_PATH" ]]; then
  echo "Expected binary not found at $BIN_PATH" >&2
  exit 1
fi

rm -rf "$DIST_DIR/$APP_NAME" "$DIST_DIR/$DMG_NAME"
mkdir -p "$DIST_DIR/$APP_NAME/Contents/MacOS" "$DIST_DIR/$APP_NAME/Contents/Resources"

cp "$BIN_PATH" "$DIST_DIR/$APP_NAME/Contents/MacOS/laya-gateway"
chmod +x "$DIST_DIR/$APP_NAME/Contents/MacOS/laya-gateway"
cp "$TAURI_DIR/icons/icon.icns" "$DIST_DIR/$APP_NAME/Contents/Resources/icon.icns"

cat > "$DIST_DIR/$APP_NAME/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>en</string>
  <key>CFBundleDisplayName</key>
  <string>Laya Gateway</string>
  <key>CFBundleExecutable</key>
  <string>laya-gateway</string>
  <key>CFBundleIconFile</key>
  <string>icon.icns</string>
  <key>CFBundleIdentifier</key>
  <string>dev.laya.gateway</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>Laya Gateway</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>3.2.0</string>
  <key>CFBundleVersion</key>
  <string>3.2.0</string>
  <key>LSMinimumSystemVersion</key>
  <string>11.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
PLIST

echo "Creating macOS DMG installer..."
STAGING_DIR="$(mktemp -d)"
trap 'rm -rf "$STAGING_DIR"' EXIT
cp -R "$DIST_DIR/$APP_NAME" "$STAGING_DIR/"
ln -s /Applications "$STAGING_DIR/Applications"

hdiutil create -volname "Laya Gateway" \
  -srcfolder "$STAGING_DIR" \
  -ov -format UDZO \
  "$DIST_DIR/$DMG_NAME" >/dev/null

echo "Created: $DIST_DIR/$APP_NAME"
echo "Created: $DIST_DIR/$DMG_NAME"
