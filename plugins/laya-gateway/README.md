# Laya Gateway — Antigravity Plugin

`laya-gateway` packages the complete **Laya System 1 Decision Service** workflow into a single self-contained Antigravity plugin:

- **Hybrid Gateway Sidecar (`sidecars/laya_board`)**: Attaches to the Desktop Menu Bar `Laya Gateway.app` on `:8100` when running (`Attached Mode`), or hosts `:8100` directly inside Antigravity (`Embedded Mode`) with singleflight Python `server.py` auto-start, one-click `uv`/`.venv` runtime provisioning, and automatic failover.
- **Swarm-Native 4-Tab Control Panel**:
  - `Playground`: 1-click English & Persian presets (`Urgency`, `Sentiment`, `Severity`, `Persian`, `Custom`), visual confidence meters with `< 0.70` escalation indicators, and collapsible logs.
  - `Traffic`: Live multi-client request stream, client filter chips (`X-Client-Name`), latency sparkline, and `Response`/`Request` payload inspector.
  - `Connect`: One-click **Send to Chat** prompt injection, `LayaClient` code snippets, proxy-safe `curl`, and native MCP catalog.
  - `Settings`: Essentials toggles (`Default Language`, `Compute Device`, `Auto-start`, `Preload`), runtime diagnostics, and collapsed offline model checkpoint overrides.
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
node --test plugins/laya-gateway/tests/hybrid_plugin.test.mjs
```

## License

Licensed under the [Apache License, Version 2.0](LICENSE) (see [NOTICE](NOTICE)).
