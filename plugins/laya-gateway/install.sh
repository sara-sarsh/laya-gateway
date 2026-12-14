#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
PLUGINS_DIR="${HOME}/.gemini/config/plugins"
TARGET_DIR="${PLUGINS_DIR}/laya-gateway"
LEGACY_SKILL_DIR="${HOME}/.gemini/config/skills/laya-decision-api"

mkdir -p "${PLUGINS_DIR}"

STAGE_DIR="$(mktemp -d)"
trap 'rm -rf "${STAGE_DIR}"' EXIT

cp -R "${SCRIPT_DIR}/." "${STAGE_DIR}/"
rm -rf "${STAGE_DIR}/tests" "${STAGE_DIR}/.DS_Store"
find "${STAGE_DIR}" -name ".DS_Store" -delete

if [[ -f "${REPO_ROOT}/server.py" ]]; then
  printf '%s\n' "${REPO_ROOT}" > "${STAGE_DIR}/.laya-project-dir"
  mkdir -p "${STAGE_DIR}/backend"
  for f in server.py config.py schemas.py laya_client.py; do
    if [[ -f "${REPO_ROOT}/${f}" ]]; then
      cp "${REPO_ROOT}/${f}" "${STAGE_DIR}/backend/${f}"
    fi
  done
fi

rm -rf "${TARGET_DIR}"
mkdir -p "${TARGET_DIR}"
cp -R "${STAGE_DIR}/." "${TARGET_DIR}/"

if [[ -d "${LEGACY_SKILL_DIR}" ]]; then
  rm -rf "${LEGACY_SKILL_DIR}"
  echo "Consolidated legacy standalone skill: removed ${LEGACY_SKILL_DIR} (now provided by laya-gateway plugin)."
fi

echo "Installed laya-gateway plugin to ${TARGET_DIR}"
