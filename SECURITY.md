# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `3.2.x` | Yes |
| `< 3.2` | Please upgrade |

## Local Security Model

Laya Gateway is designed for local loopback execution (`127.0.0.1`):

- **Management API Authentication:** `/gateway/*` control and config routes require `X-Laya-Admin-Token`, stored per user with `0600` permissions in `admin.token` (`~/Library/Application Support/laya-gateway/admin.token` on macOS, `%APPDATA%\laya-gateway\admin.token` on Windows).
- **Loopback Origin Enforcement:** Non-loopback browser `Origin` headers are rejected (`403`) on gateway routes, and `/gateway/*` management routes forbid cross-origin browser requests.
- **Secret Redaction:** `GET /gateway/config` redacts `api_key` and returns `api_key_configured: true` without leaking saved secrets to UI clients.
- **Proxy Bypass:** Loopback clients in `LayaClient`, Rust (`reqwest::ClientBuilder::no_proxy`), and Node.js (`node:http`) bypass `HTTP_PROXY` / `HTTPS_PROXY` environment variables.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for suspected security vulnerabilities. Instead, use GitHub's **Private Vulnerability Reporting** ("Report a vulnerability" under the repository Security tab) or contact the maintainer privately with steps to reproduce and impact details.
