# Laya Gateway Rules

When the `laya-gateway` Antigravity plugin is enabled:

1. **Prefer Bundled MCP Tools for Direct Agent Inference:**
   - Use `laya-gateway_gateway` MCP tools (`laya_status`, `laya_route`, `laya_predict`, `laya_decide`, `laya_control`) instead of shelling out with `curl` when performing classification, sentiment scoring, or routing checks directly.
2. **Persian & Non-Latin Routing Safety (Critical):**
   - Never force `model="english"` or `model="typed-decisions"` on Persian (`fa`) or non-Latin inputs. English checkpoints return high-confidence errors on Persian text.
   - Omit `model` (`None`) for automatic script detection or explicitly set `model="multilingual"`.
3. **Downstream Code Integration:**
   - When integrating Laya into Python projects, use `LayaClient` (`laya-local-service` / `laya_client.py`) or `httpx` pointing at `http://127.0.0.1:8100` with `X-Client-Name: <project_name>`.
   - Always check `confidence >= 0.70` before acting autonomously; route lower-confidence predictions to a System 2 LLM or human review, and handle `LayaClientError` / HTTP `400`, `422`, `503`.
4. **Loopback Proxy Bypass:**
   - If using `curl` from a shell where an HTTP proxy/VPN is set, always pass `--noproxy '*'`: `curl --noproxy '*' -sSf http://127.0.0.1:8100/health`.
