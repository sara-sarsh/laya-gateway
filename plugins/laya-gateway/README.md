# Laya Gateway — Antigravity Plugin

`laya-gateway` packages the complete **Laya System 1 Decision Service** workflow into a single self-contained Antigravity plugin:

- **Hybrid Gateway Sidecar (`sidecars/laya_board`)**: Attaches to the Desktop Menu Bar `Laya Gateway.app` on `:8100` when running (`Attached Mode`), or hosts `:8100` directly inside Antigravity (`Embedded Mode`) with singleflight Python `server.py` auto-start, one-click `uv`/`.venv` runtime provisioning, and automatic failover.
- **Instrument Console & 4-Tab Control Panel**:
  - `Playground`: Animated **Signal Topology** schematic (`Client -> :8100 -> Script Router -> ModernBERT/mmBERT`), **RAM Residency** slots, live Persian/Latin script detector, 1-click presets (`Urgency`, `Sentiment`, `Severity`, `Persian`, `Schema /decide`, `Custom`), calibrated `noul`/`choice`/`score` visualizers with `0.70` System-2 escalation markers, and collapsible logs.
  - `Observatory`: Multi-client request metrics, filter chips (`X-Client-Name`), interactive SVG latency + status distribution chart with hover tooltips, and 3-tab Payload Inspector (`Calibrated` | `Response` | `Request`).
  - `Connect`: One-click **Send to Chat** prompt injection, `LayaClient` code snippets, proxy-safe `curl`, global skill setup, and native MCP catalog.
  - `Engine`: Essentials switches, runtime diagnostics, and collapsed offline model checkpoint overrides.
- **Local Security Hardening**: Protects `/gateway/*` management endpoints with a per-user `0600` `admin.token`, disables wildcard CORS, and blocks non-loopback browser origins.
- **Native MCP Server (`mcp/laya_mcp.mjs`)**: Registers `laya-gateway_gateway` exposing `laya_status`, `laya_control`, `laya_route`, `laya_predict`, and `laya_decide` with built-in Persian/non-Latin routing guardrails.
- **Bundled Skill & Rules**: Includes `laya-decision-api` and always-on multilingual routing rules (`rules/AGENTS.md`).

## Installation

**macOS / Linux:**
```bash
./plugins/laya-gateway/install.sh
```

**Windows (PowerShell):**
```powershell
.\plugins\laya-gateway\install.ps1
```

Or extract the release ZIP (`laya-gateway-antigravity-plugin-*.zip`) into `~/.gemini/config/plugins/laya-gateway` and click **Setup Runtime** inside the sidecar panel.

## Tests

```bash
node --test plugins/laya-gateway/tests/*.test.mjs
```

## License

Licensed under the [Apache License, Version 2.0](LICENSE) (see [NOTICE](NOTICE)).
