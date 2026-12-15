<div align="center">

# Laya Gateway

**سرویس محلی تصمیم‌گیری System 1، پلاگین هیبریدی Antigravity و اپلیکیشن دسکتاپ چندپلتفرمه**

[English](README.md) · [فارسی (Persian)](README.fa.md)

[![CI](https://github.com/sara-sarsh/laya-gateway/actions/workflows/ci.yml/badge.svg)](https://github.com/sara-sarsh/laya-gateway/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/sara-sarsh/laya-gateway)](https://github.com/sara-sarsh/laya-gateway/releases)

</div>

پروژه **Laya Gateway** هسته متن‌باز [`convaiinnovations/laya`](https://github.com/convaiinnovations/laya) (**System 1 Single-Pass Decision API**) را به یک سرویس همیشه-آماده روی `http://127.0.0.1:8100` تبدیل می‌کند؛ شامل روتینگ خودکار متون فارسی و انگلیسی، **پلاگین هیبریدی Antigravity** (پنل کناری UI + سرور MCP + Skill + قوانین روتینگ فارسی)، **اپلیکیشن دسکتاپ Rust / Tauri v2** برای مک و ویندوز، و کتابخانه سبک **`LayaClient`** برای اتصال پروژه‌های پایتون.

---

## نقشه مستندات (Documentation Hub)

| سند | موضوع |
| :--- | :--- |
| **[معماری سیستم (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md)** | مقایسه System 1 vs LLM، دیاگرام کامل گیت‌وی Rust و بک‌اند پایتون، چک‌پوینت‌ها و CI/CD |
| **[مرجع کامل API (`docs/API_REFERENCE.md`)](docs/API_REFERENCE.md)** | قرارداد اندپوینت‌ها (`/health`, `/models`, `/route`, `/predict`, `/predict/batch`, `/decide`) و رفع خطا |
| **[راهنمای نصب و اتصال (`docs/USER_AND_AGENT_GUIDE.md`)](docs/USER_AND_AGENT_GUIDE.md)** | نصب روی مک و ویندوز، Status Bar، مدل‌های آفلاین، نصب Skill و اتصال پروژه‌ها |
| **[آموزش ۰۱: Decision API](tutorials/01-decision-api-gemini-jev-laya.md)** | آموزش مفاهیم `noul`/`choice`/`score` و تحلیل بک‌اند FastAPI |
| **[آموزش ۰۲: گیت‌وی Rust و Global Skill](tutorials/02-rust-laya-gateway-and-skill.md)** | بررسی کدهای Rust گیت‌وی، بیدارسازی خودکار بک‌اند و ساخت نصاب مک |
| **[آموزش ۰۳: پلاگین هیبریدی Antigravity](tutorials/03-antigravity-hybrid-plugin.md)** | معماری Attached/Embedded، رابط ۴ تب (Playground/Traffic/Connect/Settings) و سرور MCP |

---

## ۱. روش اول: پلاگین یکپارچه Antigravity (`laya-gateway`)

نیاز به **Node.js 20+** دارد. شامل پنل گرافیکی مشترک برای Antigravity و Desktop است (**Playground** با توپولوژی زنده سیگنال، اسلات‌های رم، پیش‌بینی و اسکیما `/decide`، **Observatory** با نمودار SVG و Inspector سه‌حالته، **Connect** با ارسال مستقیم به چت و **Engine**)، سرور **MCP** (`laya_status`, `laya_control`, `laya_route`, `laya_predict`, `laya_decide`) و مهارت **`laya-decision-api`**.

**macOS / Linux:**
```bash
./plugins/laya-gateway/install.sh
```

**Windows (PowerShell):**
```powershell
.\plugins\laya-gateway\install.ps1
```

یا فایل فشرده مستقل پلاگین (`laya-gateway-antigravity-plugin-*.zip`) را از **[GitHub Releases](https://github.com/sara-sarsh/laya-gateway/releases)** دانلود کنید و از داخل پنل دکمه **راه‌اندازی خودکار (`Setup Runtime`)** را بزنید تا وابستگی‌های پایتون به‌صورت ایزوله آماده شوند.

- **حالت هیبریدی امن:** اگر اپ دسکتاپ روی پورت `8100` باز باشد، پلاگین با توکن محلی (`admin.token`) به همان متصل (`Attached`) می‌شود و با بسته شدن آن، ظرف ۳ ثانیه خودش پورت `8100` را در حالت `Embedded` تحویل می‌گیرد.

---

## ۲. روش دوم: اپلیکیشن دسکتاپ **Laya Gateway** (مک و ویندوز)

بسته‌های نصبی آماده در **[GitHub Releases](https://github.com/sara-sarsh/laya-gateway/releases)** قرار دارند:
- **macOS (Apple Silicon / Intel):** فایل `.dmg`
- **Windows:** نصاب `.exe` یا `.msi`

یا ساخت محلی روی مک:
```bash
./apps/laya-desktop/scripts/build_macos_dmg.sh
open ./dist/
```

---

## ۳. روش سوم: استفاده در پروژه‌های پایتون (`LayaClient`)

نصب پکیج سبک کلاینت در پروژه هدف:
```bash
pip install -e /path/to/laya-gateway
```

```python
from laya_client import LayaClient

with LayaClient("http://127.0.0.1:8100", client_name="my-app") as client:
    result = client.predict(
        state={"text": "گزارش فعالیت ماهانه نشان از رشد ۴۰ درصدی فروش دارد."},
        questions={
            "sentiment": {
                "type": "choice",
                "instructions": "جهت‌گیری خبر چیست؟",
                "criteria": {"bullish": "مثبت", "bearish": "منفی", "neutral": "خنثی"},
            },
            "is_urgent": {"type": "noul", "instructions": "آیا اثر فوری دارد؟"},
        },
    )
    print(result["routing"]["model"])  # برای فارسی خودکار روی multilingual می‌رود
    if result["answers"]["is_urgent"]["confidence"] < 0.70:
        ...  # ارجاع موارد کم‌اطمینان به LLM یا بررسی انسانی
```

> برای متون فارسی هرگز `model="english"` یا `"typed-decisions"` را اجبار نکنید (`model=None` بگذارید تا روتینگ خودکار مدل `multilingual` را انتخاب کند). کلاینت `LayaClient` به‌طور خودکار پروکسی سیستم را روی `127.0.0.1` دور می‌زند (`trust_env=False`).

نمونه‌های بیشتر در [client_example.py](client_example.py) و [decision_patterns.py](.agents/skills/laya-decision-api/examples/decision_patterns.py) موجود است.

---

## ۴. اجرای مستقیم بک‌اند و تست‌ها

```bash
python3 -m venv .venv
./.venv/bin/pip install -r requirements.txt

# اجرای دستی سرور روی پورت 8100 (متغیرهای کامل در .env.example)
LAYA_PORT=8100 LAYA_PROJECT_LANG=auto ./.venv/bin/python server.py

# اجرای تست‌های پایتون، پلاگین Node.js و گیت‌وی Rust
./.venv/bin/python -m unittest discover -s tests -v
./.venv/bin/python test_laya.py
node --test plugins/laya-gateway/tests/*.test.mjs
cd apps/laya-desktop/src-tauri && cargo test --locked
```

---

## مشارکت، امنیت و لایسنس

- برای گزارش باگ یا ارسال PR راهنمای [CONTRIBUTING.md](CONTRIBUTING.md) و [SECURITY.md](SECURITY.md) را ببینید.
- این پروژه تحت مجوز **[Apache License 2.0](LICENSE)** منتشر شده است (همچنین فایل [NOTICE](NOTICE) را برای جزئیات اعتبارسنجی کتابخانه بالادستی [`convaiinnovations/laya`](https://github.com/convaiinnovations/laya) ببینید).
