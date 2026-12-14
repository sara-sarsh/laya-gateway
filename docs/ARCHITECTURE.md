# معماری فنی Laya Local Decision Service & Laya Gateway

این سند معماری کامل کل سیستم، اجزای نرم‌افزاری، چرخه درخواست‌ها، مکانیزم روتینگ زبانی و خط لوله انتشار چندپلتفرمه (macOS و Windows) را تشریح می‌کند.

---

## ۱. فلسفه طراحی: موتور تصمیم‌گیری System 1 در برابر LLM (System 2)

| معیار | LLMهای تولیدی (System 2) | موتور تصمیم‌گیری System 1 (`Laya` / `Jev` / `Gemini Decision 1`) |
| :--- | :--- | :--- |
| **معماری اجرا** | Autoregressive (تولید توکن‌به‌توکن) | Non-Autoregressive Single-Pass (یک پاس روبه‌جلو روی Encoder) |
| **خروجی** | متن آزاد یا JSON تولیدشده با احتمال خطای فرمت | پاسخ تایپ‌شده با احتمال کالیبره‌شده و **۰ توکن خروجی** |
| **تأخیر (Latency)** | چند صد میلی‌ثانیه تا چند ثانیه | معمولاً چند ده میلی‌ثانیه پس از لود مدل |
| **کالیبراسیون (`confidence`)** | اعداد خوداظهار و غیرکالیبره | کالیبره‌شده (Temperature-scaled)؛ قابل استفاده برای آستانه‌گذاری (`if confidence < 0.7`) |
| **محل اجرا (Laya)** | ابری یا نیازمند GPU سنگین | کاملاً محلی (CPU / Apple Silicon MPS / NVIDIA CUDA) و رایگان |

### مقایسه Laya با Google Gemini Decisions API و Jev
- **Google Gemini Decisions API (`gemini-decision-1`):** سرویس ابری گوگل روی `v1beta` با ورودی چندرسانه‌ای تا `262k` توکن و تا `1,000` سوال هم‌زمان.
- **Jev (TypeSafe AI):** سرویس ابری تخصصی تصمیم‌گیری با تمرکز بر متن.
- **Laya (هسته این پروژه):** جایگزین متن‌باز و محلی مبتنی بر `ModernBERT-large` (انگلیسی) و `mmBERT-base` (چندزبانه) که حریم خصوصی کامل، هزینه صفر و امکان اجرای آفلاین را فراهم می‌کند.

---

## ۲. نمای کلی معماری سیستم

```mermaid
flowchart TB
    subgraph Clients["کلاینت‌ها و پروژه‌های مصرف‌کننده (مثلاً my-app)"]
        Py["پروژه‌های پایتون (LayaClient / httpx)"]
        Other["سایر سرویس‌ها (Node.js / Go / curl)"]
        Agent["ایجنت‌های هوش مصنوعی (با Global Skill)"]
    end

    subgraph Desktop["اپلیکیشن دسکتاپ Laya Gateway (Rust + Tauri v2)"]
        Tray["Status Bar / System Tray\n(آیکون وضعیت + Toggle ON/OFF)"]
        UI["Control Panel UI\n(تنظیم زبان پروژه، مسیر مدل‌ها و تست زنده)"]
        GW["HTTP Sidecar Gateway (:8100)\n(Singleflight Auto-Start + Proxy + CORS)"]
        Sup["BackendManager Supervisor\n(مدیریت پروسس + لاگ زنده)"]
    end

    subgraph Python["بک‌اند استنتاج پایتون (FastAPI + PyTorch)"]
        API["server.py (:8101)\n(Pydantic Fail-Fast + Auth + Endpoints)"]
        Router["laya.Router\n(تشخیص اسکریپت/زبان + LRU Cache)"]
        Models["چک‌پوینت‌های مدل\n(multilingual | english | typed-decisions)"]
    end

    Py --> GW
    Other --> GW
    Agent --> GW
    Tray --> Sup
    UI --> Sup
    GW -->|"Forward / Auto-Wake"| API
    Sup -->|"Spawn / Stop / Health Poll"| API
    API --> Router
    Router --> Models
```

---

## ۳. لایه‌های کد در مخزن

### الف) لایه بک‌اند پایتون (ریشه پروژه)
1. **[config.py](../config.py) (`Settings`):**
   - خواندن تمام تنظیمات از متغیرهای محیطی `LAYA_*`.
   - نگاشت خودکار `LAYA_PROJECT_LANG` (`fa` / `persian` / `multilingual` ← `multilingual`) به `default_model`.
   - پشتیبانی از مسیرهای لوکال مدل‌ها (`LAYA_MULTILINGUAL_PATH`، `LAYA_ENGLISH_PATH`، `LAYA_TYPED_DECISIONS_PATH`) جهت اجرای ۱۰۰٪ آفلاین.
2. **[schemas.py](../schemas.py):**
   - اعتبارسنجی Fail-Fast ورودی‌ها قبل از لمس مدل یا دانلود وزن‌ها (برگرداندن `422 Unprocessable Entity`):
     - `StateInput`: پذیرش `str | dict | list` غیرخالی.
     - `QuestionSpec`: Discriminated Union برای `NoulQuestion`، `ChoiceQuestion` و `ScoreQuestion`.
     - بررسی روابط عددی (`head_max_len < max_len`، سقف تعداد سوالات و اندازه Batch).
3. **[server.py](../server.py):**
   - فکتوری `create_app(settings, router_instance)` با چرخه حیات `lifespan` (آزادسازی مدل‌ها با `router.unload()` در shutdown).
   - هدر `X-Process-Time-Ms`، پشتیبانی CORS، و احراز هویت اختیاری با `LAYA_API_KEY` (`X-API-Key` یا `Authorization: Bearer`).
   - نگاشت دقیق خطاها (`ValueError`/`SchemaError` ← `400`، نبود وزن مدل ← `503`، خطای داخلی ← `500`).
4. **[laya_client.py](../laya_client.py):**
   - کلاینت پایتون آماده (`LayaClient` و `LayaClientError`) بر پایه `httpx` با Retry روی درخواست‌های `GET`، Timeout قابل تنظیم، و پشتیبانی مستقیم از ارسال کلاس Pydantic به `client.decide(...)`.

### ب) لایه اپلیکیشن دسکتاپ و گیت‌وی Rust (`apps/laya-desktop/`)
1. **[src-tauri/src/config.rs](../apps/laya-desktop/src-tauri/src/config.rs):**
   - ذخیره دائمی `GatewayConfig` در مسیر استاندارد سیستم‌عامل (`~/Library/Application Support/laya-gateway/config.json` در مک یا `%APPDATA%\laya-gateway\config.json` در ویندوز).
   - تشخیص خودکار مفسر پایتون در محیط مجازی (`.venv/bin/python` در مک/لینوکس و `.venv\Scripts\python.exe` در ویندوز).
2. **[src-tauri/src/supervisor.rs](../apps/laya-desktop/src-tauri/src/supervisor.rs):**
   - مدیریت تک‌اجرایی (`lifecycle_lock`) استارت/استاپ/ری‌استارت `server.py` روی پورت داخلی `8101`.
   - جمع‌آوری بلادرنگ لاگ‌های `stdout`/`stderr` (حداکثر ۳۰۰ خط در حافظه) و Polling سلامت `/health`.
3. **[src-tauri/src/gateway.rs](../apps/laya-desktop/src-tauri/src/gateway.rs):**
   - سرور HTTP/1.1 با `tokio::net::TcpListener` و `httparse` روی پورت `8100`.
   - پاسخ‌دهی فوری به `GET /health` بدون بیدار کردن PyTorch زمانی که بک‌اند خاموش است (`backend_running: false`).
   - بیدارسازی خودکار بک‌اند روی درخواست‌های واقعی (`/route`، `/predict`، `/predict/batch`، `/decide`) در صورت فعال بودن `auto_start_on_request`.
   - استفاده از `reqwest::Client::builder().no_proxy()` برای جلوگیری از تداخل پروکسی/VPN سیستم روی `127.0.0.1`.
4. **[src-tauri/src/lib.rs](../apps/laya-desktop/src-tauri/src/lib.rs) و [ui/](../apps/laya-desktop/ui/index.html):**
   - آیکون پویا در Menu Bar / System Tray با ۴ رنگ وضعیت (سبز، زرد، خاکستری، قرمز) و منوی **Turn ON/OFF Backend**.
   - پنجره کنترل دوزبانه (فارسی RTL / انگلیسی) با تستر زنده `/route` و نمایشگر لاگ.

### ج) لایه پلاگین هیبریدی Antigravity (`plugins/laya-gateway/`)
1. **[core/hybrid_gateway.mjs](../plugins/laya-gateway/core/hybrid_gateway.mjs):**
   - پیاده‌سازی الگوی هیبریدی `Attached` / `Embedded` روی پورت `8100`: در صورت باز بودن اپ دسکتاپ، از طریق اندپوینت‌های `/gateway/*` به آن متصل می‌شود و در صورت بسته بودن آن، خودش گیت‌وی HTTP، ردیابی ترافیک (`traffic.mjs`) و ناظر پروسس پایتون (`supervisor.mjs`) را اجرا می‌کند.
2. **[sidecars/laya_board/](../plugins/laya-gateway/sidecars/laya_board/main.mjs):**
   - سایدکار رابط کاربری بر پایه `sidecar_sdk` آنتی‌گراویتی برای نمایش زنده وضعیت، کنترل بک‌اند، تست `/route` و `/predict`، نمودار ترافیک و هماهنگی خودکار با تم روشن/تیره هاست.
3. **[mcp/laya_mcp.mjs](../plugins/laya-gateway/mcp/laya_mcp.mjs):**
   - سرور MCP بدون وابستگی خارجی برای ارائه ابزارهای `laya_status`، `laya_control`، `laya_route`، `laya_predict` و `laya_decide` همراه با گارد جلوگیری از انتخاب اشتباه مدل انگلیسی روی متون فارسی.

---

## ۴. چک‌پوینت‌های مدل و قانون روتینگ زبانی

| نام در `laya.Router` | مدل پایه | تعداد پارامتر | طول زمینه | کاربرد صحیح |
| :--- | :--- | :--- | :--- | :--- |
| **`multilingual`** | `mmBERT-base` | `322M` | `1024 tokens` | **متون فارسی (`fa`)** و بیش از ۱۰۰ زبان غیرانگلیسی |
| **`english`** | `ModernBERT-large` | `421M` | `512 tokens` | متون انگلیسی عمومی |
| **`typed-decisions`** | `ModernBERT-large` | `421M` | `1024 tokens` | ۴ ورک‌فلو انگلیسی خاص (هرگز روی فارسی اجبار نشود!) |

> **قانون حیاتی:** طبق داکیومنت داخلی `laya/router.py`، چک‌پوینت‌های انگلیسی روی متون غیرانگلیسی با اعتمادبه‌نفس بالا خطا می‌دهند. در معماری این پروژه `model=None` به صورت پیش‌فرض ارسال می‌شود تا `laya.Router` اسکریپت فارسی (`arabic`) را تشخیص داده و خودکار به `multilingual` بفرستد.

---

## ۵. استراتژی Git و خط لوله CI/CD

- **الگوی شاخه‌ها (`senior-git-workflow`):** توسعه در شاخه‌های مجزا (`feat/*`، `fix/*`، `docs/*`، `chore/*`) ← ادغام `--no-ff` در `develop` ← ادغام `--no-ff` در `main` + تگ SemVer (`v2.x.x`).
- **[.github/workflows/ci.yml](../.github/workflows/ci.yml):** اجرای تست‌های پایتون (`ubuntu-latest`) و تست‌های Rust (`macos-latest` و `windows-latest`) در هر Push/PR.
- **[.github/workflows/release.yml](../.github/workflows/release.yml):** ساخت خودکار بسته‌های نصبی مک (`.dmg`، `.app.tar.gz`) و ویندوز (`.exe`، `.msi`) روی هر تگ `v*` و انتشار در GitHub Releases.
- **[apps/laya-desktop/scripts/build_macos_dmg.sh](../apps/laya-desktop/scripts/build_macos_dmg.sh):** اسکریپت ساخت محلی `dist/Laya Gateway.app` و `dist/Laya-Gateway-3.2.0-arm64.dmg` روی مک اپل سیلیکون.
