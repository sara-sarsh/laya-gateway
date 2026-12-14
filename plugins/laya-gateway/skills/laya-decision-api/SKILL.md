---
name: laya-decision-api
description: >-
  Integrate and call the local Laya System 1 Decision API / Laya Gateway service
  (http://127.0.0.1:8100) for fast calibrated yes/no (noul), single-select (choice),
  rubric scoring (score), routing, and JSON-schema decisions in downstream applications.
  Use whenever adding text classification, Persian/English routing, guardrails,
  triage, sentiment/risk scoring, or LLM escalation gates powered by Laya.
---

# Laya Decision API Integration Skill

Use this skill when using or integrating the local **Laya Decision Service** or **Laya Gateway** (`http://127.0.0.1:8100`) — either directly via the **`laya-gateway` Antigravity plugin** (MCP tools + Aux Pane sidecar) or from downstream application code via `LayaClient`.

## Critical Rules

1. **Persian / Multilingual Routing Rule:**
   - Never hardcode `model="typed-decisions"` or `model="english"` for Persian (`fa`) or non-Latin inputs. Those checkpoints use English `ModernBERT-large` and produce high-confidence wrong answers on non-English text.
   - Leave `model` omitted (`None`) for automatic script routing, or explicitly pass `model="multilingual"` (`mmBERT-base`).
2. **Use `LayaClient` / `httpx` with Loopback Proxy Bypass:**
   - Install `laya-local-service` (or copy `laya_client.py` from the Laya Gateway repository into the target project, requiring `httpx` and `pydantic`).
   - `LayaClient` automatically disables proxy env lookup (`trust_env=False`) for loopback URLs (`127.0.0.1`, `localhost`) and sets `X-Client-Name`.
3. **Fail-Fast & Confidence Gating:**
   - Check `confidence` (0.0 to 1.0) on returned answers before automating actions. Route low-confidence cases (`confidence < 0.70`) to a System 2 LLM or human review.
   - Always handle `LayaClientError` (HTTP `400`/`422`/`503` or connection errors) with a safe fallback.

## Option A: Direct Agent Usage via Antigravity Plugin (`laya-gateway`)

When the `laya-gateway` plugin is active:
- **Native MCP Tools** (`laya-gateway_gateway`):
  - `laya_status`: Inspect hybrid mode (`attached` to Desktop app vs `embedded`), Python backend state, loaded models, and live client traffic.
  - `laya_control`: Start, stop, toggle, or restart the Python backend, or persist `project_lang`.
  - `laya_route`: Dry-run routing (`POST /route`) without loading weights.
  - `laya_predict`: Run calibrated `noul`, `choice`, and `score` questions (`POST /predict`).
  - `laya_decide`: Run JSON Schema structured decisions (`POST /decide`).
- **Aux Pane Control Panel**: Open **Laya Gateway** from the `+` menu (or `[Laya Gateway](sidecar://laya-gateway/laya_board/)`) to inspect live traffic, logs, setup status, and settings.

## Option B: Downstream Project Code Integration

1. **Verify the local Gateway / Server is reachable:**
   ```bash
   curl --noproxy '*' -sSf http://127.0.0.1:8100/health
   ```
   - With either **Laya Gateway** (Desktop Menu Bar app) or the **Antigravity `laya-gateway` plugin** running, requests to `/route`, `/predict`, `/predict/batch`, or `/decide` automatically ensure the Python backend is awake.
   - If unreachable, open the **Laya Gateway** panel in Antigravity (and run Setup Runtime if this is a fresh install), start **Laya Gateway.app**, or run `python server.py` in your Laya installation directory.
2. **Dry-run routing before running heavy batches:**
   - Call `POST /route` with your sample `state` and `questions` to verify Persian inputs select `multilingual` and English inputs select `english`.
3. **Design typed questions (`noul`, `choice`, `score`):**
   - See [API Contracts](./references/api_contracts.md) for exact request/response schemas and status codes.
   - See [Decision Patterns](./examples/decision_patterns.py) for bilingual classification, batching, and Pydantic `/decide` usage.
4. **Verify integration:**
   - Run unit tests mocking `LayaClient` and one live `/route` or `/health` check against `http://127.0.0.1:8100`.
