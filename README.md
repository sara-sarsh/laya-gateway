<div align="center">

# Laya Gateway

**Local System 1 Decision API Server, Hybrid Antigravity Plugin & Cross-Platform Tray Gateway**

[English](README.md) · [فارسی (Persian)](README.fa.md)

[![CI](https://github.com/sara-sarsh/laya-gateway/actions/workflows/ci.yml/badge.svg)](https://github.com/sara-sarsh/laya-gateway/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/sara-sarsh/laya-gateway)](https://github.com/sara-sarsh/laya-gateway/releases)

</div>

Laya Gateway turns [`convaiinnovations/laya`](https://github.com/convaiinnovations/laya) (**System 1 Single-Pass Decision API**) into an always-ready local service on `http://127.0.0.1:8100` — complete with automatic English/Persian checkpoint routing, an **Antigravity IDE hybrid plugin** (Sidecar Aux Pane + MCP server + skill + rules), a **Rust/Tauri v2 menu-bar desktop app** (macOS & Windows), and a lightweight **`LayaClient` Python SDK**.

---

## Why System 1 + Laya Gateway?

| Property | Generative LLM (System 2) | **Laya System 1 Engine** |
| :--- | :--- | :--- |
| **Execution** | Autoregressive token generation | Single-pass forward pass (`ModernBERT-large` / `mmBERT-base`) |
| **Output** | Free text or brittle JSON | Calibrated typed decisions (`noul`, `choice`, `score`, `/decide`) with **0 output tokens** |
| **Confidence** | Uncalibrated self-scores | Temperature-scaled `confidence` (`0.0–1.0`) for `< 0.70` fallback routing |
| **Cost & Privacy** | Cloud API latency & cost | 100% local on **Apple Silicon (MPS)**, **NVIDIA (CUDA)**, or **CPU** (works offline) |

Instead of keeping PyTorch weights loaded in every application or opening terminals manually, **Laya Gateway** stays lightweight on port `:8100` and auto-starts the FastAPI Python backend on `:8101` when the first request arrives.

---

## Architecture Overview

```mermaid
flowchart LR
    Apps["Python / Node / curl\n(LayaClient · X-Client-Name)"] --> GW["Laya Gateway :8100\n(Tauri Tray App or Antigravity Sidecar)"]
    Agent["AI Agents / IDE\n(MCP Tools · laya-decision-api Skill)"] --> GW
    GW -->|"Auto-Start & Proxy (:8101)"| API["FastAPI Backend\n(server.py)"]
    API --> Router["laya.Router\n(Script Detection & LRU Cache)"]
    Router -->|"Arabic / Persian / Non-Latin"| Multi["multilingual\n(mmBERT-base)"]
    Router -->|"English Latin"| Eng["english\n(ModernBERT-large)"]
```

- **Hybrid Failover (`Attached` vs `Embedded`):** If the Desktop Tray App is running on `:8100`, the Antigravity plugin attaches to it over authenticated loopback (`/gateway/*` with a per-user `0600` `admin.token`). If you close the desktop app, the plugin watchdog seamlessly takes over `:8100` in embedded mode.
- **Multilingual Safety Guard:** English checkpoints (`english`, `typed-decisions`) produce confident errors on Persian/Arabic script. Omit `model` (`model=None`) for automatic routing, or use `model="multilingual"`.

---

## Quick Start

Choose whichever integration matches your workflow:

### Option 1: Standalone Python Backend + SDK

Requires **Python 3.10+**.

```bash
git clone https://github.com/sara-sarsh/laya-gateway.git
cd laya-gateway

python3 -m venv .venv
source .venv/bin/activate        # Windows: .\.venv\Scripts\activate
pip install -r requirements.txt

# Copy and customize environment variables (optional)
cp .env.example .env

# Start the FastAPI server directly on port 8100 (or port 8101 behind the gateway)
LAYA_PORT=8100 LAYA_PROJECT_LANG=auto python server.py
```

#### Install & Use `LayaClient` in Any Python Project

```bash
pip install -e /path/to/laya-gateway
```

```python
from laya_client import LayaClient, LayaClientError

with LayaClient("http://127.0.0.1:8100", client_name="my-app") as client:
    # Leave model=None so English routes to `english` and Persian/Arabic routes to `multilingual`
    res = client.predict(
        state="Customer reported 504 timeout after checkout payment.",
        questions={
            "is_urgent": {
                "type": "noul",
                "instructions": "Does this require immediate engineering escalation?",
            },
            "category": {
                "type": "choice",
                "instructions": "Which team owns this ticket?",
                "criteria": {
                    "billing": "Payments & invoicing",
                    "infra": "Gateway & timeouts",
                    "ui": "Frontend rendering",
                },
            },
        },
    )

    is_urgent = res["answers"]["is_urgent"]
    if is_urgent["confidence"] < 0.70:
        # Low-confidence gate -> escalate to System 2 LLM or human review
        ...
```

> `LayaClient` automatically sets `X-Client-Name` and disables proxy lookup (`trust_env=False`) on loopback URLs (`127.0.0.1`, `localhost`) so local VPNs/HTTP proxies never intercept traffic.

See [client_example.py](client_example.py) and [.agents/skills/laya-decision-api/examples/decision_patterns.py](.agents/skills/laya-decision-api/examples/decision_patterns.py) for batching (`/predict/batch`) and Pydantic schema (`/decide`) examples.

---

### Option 2: Antigravity IDE Hybrid Plugin

Requires **Node.js 20+**. Includes the interactive **Instrument Console** (`Playground` with live Signal Topology & `/decide` visualizer, `Observatory` latency chart & 3-tab inspector, `Connect`, and `Engine`), **stdio MCP server** (`laya_status`, `laya_control`, `laya_route`, `laya_predict`, `laya_decide`), bundled `laya-decision-api` skill, and routing rules.

**macOS / Linux:**
```bash
./plugins/laya-gateway/install.sh
```

**Windows (PowerShell):**
```powershell
.\plugins\laya-gateway\install.ps1
```

Or download the self-contained plugin archive (`laya-gateway-antigravity-plugin-*.zip`) from **[GitHub Releases](https://github.com/sara-sarsh/laya-gateway/releases)** — it bundles `server.py`, `config.py`, `schemas.py`, `laya_client.py`, and one-click Python environment setup (`Setup Runtime`) so you do not even need to clone the full repo.

---

### Option 3: Desktop Menu Bar / System Tray App (macOS & Windows)

Download prebuilt installers from **[GitHub Releases](https://github.com/sara-sarsh/laya-gateway/releases)**:
- **macOS (Apple Silicon / Intel):** `Laya.Gateway_<version>_aarch64.dmg` / `x64.dmg`
- **Windows:** `Laya.Gateway_<version>_x64-setup.exe` / `.msi`

Or build the macOS bundle locally from source (requires Rust & Node.js):
```bash
./apps/laya-desktop/scripts/build_macos_dmg.sh
```

---

## Core API Endpoints

| Method | Path | Purpose | Auto-Wakes Backend |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Non-blocking readiness check (shows `model_loading: true` during first download) | No (when via Gateway) |
| `GET` | `/models` | Lists checkpoints (`multilingual`, `english`, `typed-decisions`) & loaded RAM slots | Yes |
| `POST` | `/route` | Dry-run language/script routing without loading model weights | Yes |
| `POST` | `/route/batch` | Batch dry-run routing | Yes |
| `POST` | `/predict` | Single-item calibrated `noul`, `choice`, and `score` inference | Yes |
| `POST` | `/predict/batch` | High-throughput batch inference preserving item order | Yes |
| `POST` | `/decide` | Structured JSON Schema / Pydantic extraction | Yes |
| `GET`/`POST` | `/gateway/*` | Loopback-only management API protected by `X-Laya-Admin-Token` (`0600`) | No |

Verify routing safely through any active proxy:
```bash
curl --noproxy '*' -sS -X POST "http://127.0.0.1:8100/route" \
  -H "Content-Type: application/json" \
  -H "X-Client-Name: cli-check" \
  -d '{"state": "رشد شاخص کل بورس", "questions": {"is_positive": {"type": "noul", "instructions": "Is this positive?"}}}'
```

---

## Offline Model Checkpoints

On first prediction, `laya` downloads the needed Hugging Face weights (`convaiinnovations/laya`) into your HF cache automatically. For 100% air-gapped or offline execution, point any checkpoint env var (or UI path setting) at a downloaded model directory containing `rl_agent_config.json`, `model.safetensors`, `encoder/config.json`, and `tokenizer/`:

```env
LAYA_PROJECT_LANG=auto
LAYA_MULTILINGUAL_PATH=./models/multilingual
LAYA_ENGLISH_PATH=./models/english
LAYA_TYPED_DECISIONS_PATH=./models/typed-decisions
```

Full configuration options are documented in [`.env.example`](.env.example).

---

## Documentation Hub

| Document | Language | Topics Covered |
| :--- | :--- | :--- |
| **[Architecture Guide](docs/ARCHITECTURE.md)** | Persian | System 1 vs LLM, Rust + Tauri v2 + Antigravity hybrid diagrams, CI/CD |
| **[API Reference](docs/API_REFERENCE.md)** | Persian | All endpoint contracts, `noul`/`choice`/`score` schemas, error codes |
| **[User & Agent Guide](docs/USER_AND_AGENT_GUIDE.md)** | Persian | Desktop install, status bar, offline weights, installing the agent skill |
| **[Tutorial 01: Decision API](tutorials/01-decision-api-gemini-jev-laya.md)** | Persian | Gemini Decision API vs Jev vs Laya deep dive |
| **[Tutorial 02: Rust Gateway & Skill](tutorials/02-rust-laya-gateway-and-skill.md)** | Persian | Rust supervisor, singleflight startup, macOS `.dmg` build |
| **[Tutorial 03: Antigravity Plugin](tutorials/03-antigravity-hybrid-plugin.md)** | Persian | Attached/Embedded architecture, 4-tab Sidecar UI, MCP guardrails |
| **[Skill API Contracts](.agents/skills/laya-decision-api/references/api_contracts.md)** | English | Concise agent integration contracts & HTTP error handling |

---

## Running Tests

```bash
# 1. Python server, schemas, LayaClient & smoke tests
./.venv/bin/python -m unittest discover -s tests -v
./.venv/bin/python test_laya.py

# 2. Antigravity hybrid plugin, MCP server, sidecar & UI tests (Node 20+)
node --test plugins/laya-gateway/tests/*.test.mjs

# 3. Rust Desktop Gateway unit tests
cd apps/laya-desktop/src-tauri && cargo test --locked
```

---

## Contributing & Security

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md), follow our [Code of Conduct](CODE_OF_CONDUCT.md), and report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

---

## License & Attribution

Licensed under the **[Apache License, Version 2.0](LICENSE)** (see also [NOTICE](NOTICE)).

Built on top of [`convaiinnovations/laya`](https://github.com/convaiinnovations/laya) (Apache-2.0), FastAPI, Pydantic, httpx, and Tauri v2.
