# Contributing to Laya Gateway

Thank you for helping improve **Laya Gateway**! All contributions are made under the [Apache License 2.0](LICENSE).

## Branch & Commit Workflow

- Branch off `develop` using `feat/<topic>`, `fix/<topic>`, or `docs/<topic>`.
- Keep commits focused and follow Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `docs(scope): ...`, `test(scope): ...`).
- Never commit `.env` files, downloaded `models/`, or API keys.

## Local Development Setup

```bash
# Python backend & LayaClient SDK
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Desktop app tooling (optional)
cd apps/laya-desktop && npm install
```

## Required Checks Before Opening a PR

All three test suites run in GitHub Actions (`.github/workflows/ci.yml`):

```bash
# 1. Python tests (no model download required)
./.venv/bin/python -m compileall -q config.py schemas.py server.py laya_client.py client_example.py test_laya.py tests
./.venv/bin/python -m unittest discover -s tests -v
./.venv/bin/python test_laya.py

# 2. Antigravity plugin, MCP server & sidecar UI tests (Node 20+)
node --test plugins/laya-gateway/tests/hybrid_plugin.test.mjs

# 3. Rust Desktop Gateway tests
cd apps/laya-desktop/src-tauri && cargo test --locked
```

If you modify anything under `plugins/laya-gateway/skills/laya-decision-api/`, keep `.agents/skills/laya-decision-api/` synchronized so standalone skill installs match the bundled plugin skill.
