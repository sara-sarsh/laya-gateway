# Changelog

## 3.3.0 — 2026-12-15
- **Instrument Console & Workstation UI Redesign**: Unified both the Antigravity Sidecar (`laya_board`) and Desktop Tray UI (`apps/laya-desktop/ui`) around an animated inline SVG **Signal Topology** schematic, **RAM Residency** slot meters, live Persian/Latin script detection badge, calibrated `noul` / `choice` / `score` (`legend`-aware) visualizers with explicit `0.70` System-2 escalation markers, and **Schema `/decide`** builder + structured confidence table.
- **Observatory Telemetry Upgrade**: Replaced basic latency bars with an interactive SVG latency + trend area chart with `2xx`/`4xx`/`5xx` hover tooltips and a 3-mode Payload Inspector (`Calibrated` | `Response` | `Request`).
- **GatewayBridge Adapter & Fixes**: Added `/api/test-decide` to `sidecars/laya_board/main.mjs`, fixed Tauri `api_key` preservation on settings save, verified zero console/accessibility errors in Chromium, and added `tests/ui_core.test.mjs`.

## 3.2.0 — 2026-12-14
- **Open-Source Release (Apache-2.0)**: Switched repository and plugin metadata to **Apache License 2.0** with [`NOTICE`](../../NOTICE) upstream attribution for `convaiinnovations/laya`, bilingual English (`README.md`) & Persian (`README.fa.md`) documentation, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, and GitHub issue templates.
- **Non-Blocking `/health` Check**: Prevented `GET /health` in `server.py` from blocking on `laya.Router._lock` during initial Hugging Face weight downloads, reporting `"model_loading": true` cleanly while weights download.
- **Packaging Cleanup**: Removed leftover unrelated dependencies from root `requirements.txt` and unified `3.2.0` versioning across Python, Rust/Tauri, and Antigravity plugin manifests.

## 3.1.1 — 2026-12-14
- **Dark Theme & RTL Visual Polish**: Derived `--ly-card`, `--ly-fg-muted`, `--ly-fg-faint`, and `.seg-btn.active` from host theme tokens (`color-mix`) so cards and segmented controls stay crisp under dark Antigravity themes when `--card` is unset; fixed RTL switch knob alignment, select caret chevron, `dir="auto"` on bilingual playground inputs, and `autocomplete="off"` on the API key field.

## 3.1.0 — 2026-12-14
- **Swarm-Native UI Redesign**: Replaced the crowded single-page form with a calm 4-tab layout (`Playground`, `Traffic`, `Connect`, `Settings`), sticky header with underline tabs, Antigravity host theme tokens (`--background`, `--foreground`, `--primary`), tactile controls (`--ease-out`), and tabular numeric alignment.
- **Decision Playground**: Added 1-click presets (`Urgency`, `Sentiment`, `Severity`, `Persian`, `Custom` question builder), `Cmd/Ctrl+Enter` shortcut, and visual answer cards with confidence bars and `< 0.70` escalation indicators above collapsible raw JSON.
- **Traffic & Settings Streamlining**: Added clickable client filter pills (including `All`), tabbed `Response`/`Request` payload inspector with formatting and Copy, grouped `Settings` (`Essentials` switches vs collapsed `Advanced & Offline Paths`), and form-dirty protection against live polling overwrites.

## 3.0.0 — 2026-12-13
- **Security Hardening**: Replaced wildcard CORS on gateway endpoints with loopback-only origin checks, added per-user `0600` `admin.token` (`X-Laya-Admin-Token`) authentication for `/gateway/*` management APIs, and redacted `api_key` from `GET /gateway/config` while preserving saved keys on partial updates.
- **Self-Contained Packaging**: Added `core/environment.mjs` with `uv` / `venv` one-click runtime setup (`POST /api/setup`), bundled `backend/requirements-server.txt` (without `spec-kit`), added Windows `install.ps1`, and added `pyproject.toml` for `laya-local-service` (`LayaClient`).
- **Portability & Bug Fixes**: Removed all hardcoded personal paths and private project names; fixed `LayaClient` proxy bypass (`trust_env=False` on loopback URLs); preserved `typed_decisions_model_path` in both Sidecar and Desktop UIs.
- **Swarm-Grade UX**: Added loading skeleton, runtime onboarding card, auto-detected locale (`en`/`fa`) persisted via `/api/ui-prefs`, CSP meta header, keyboard tab navigation (`Arrow`/`Home`/`End`), `prefers-reduced-motion`, traffic JSON export, and toast notifications.
