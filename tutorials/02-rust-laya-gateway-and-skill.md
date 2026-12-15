# آموزش کامل Laya Gateway (اپ دسکتاپ Rust + Status Bar + Global Skill)

**توضیح یک‌خطی:** **Laya Gateway** یک اپلیکیشن دسکتاپ سبک به زبان **Rust (Tauri v2)** است که در نوار وضعیت بالای سیستم‌عامل (Menu Bar / System Tray) می‌نشیند، گیت‌وی HTTP را روی پورت `8100` ارائه می‌دهد، بک‌اند پایتون Laya را به صورت خودکار یا با دکمه Toggle مدیریت می‌کند و به کمک Global Skill در تمام پروژه‌ها (مثل `my-app`) قابل استفاده است.

---

## ۱. چرا در این پروژه استفاده شد؟

در پروژه‌هایی که همزمان چند سرویس یا ایجنت هوش مصنوعی نیاز به سرویس تصمیم‌گیری Laya دارند:
- نمی‌خواهید هر بار برای بالا آوردن سرور پایتون ترمینال باز نگه دارید.
- نمی‌خواهید بدون نیاز واقعی، مدل ۶۰۰–۸۰۰ مگابایتی PyTorch تمام مدت در RAM بماند؛ بلکه گیت‌وی چندمگابایتی Rust بیدار می‌ماند و به محض رسیدن اولین درخواست از `my-app`، بک‌اند پایتون را خودکار بالا می‌آورد.
- نیاز دارید **زبان پیش‌فرض پروژه** (`auto` / `fa` / `en`)، **مسیر لوکال مدل‌های آفلاین** (`LAYA_MULTILINGUAL_PATH`) و پورت‌ها را در یک پنجره گرافیکی ذخیره کنید و از بالای صفحه (Status Bar) وضعیت بک‌اند را ببینید یا روشن/خاموش کنید.

---

## ۲. معماری فنی (Sidecar Gateway Pattern)

```text
پروژه my-app / کلاینت‌ها  ──(HTTP :8100)──▶  Laya Gateway (Rust + Tray Icon)
                                                  │
                                       (Auto-start / Toggle :8101)
                                                  ▼
                                      Python FastAPI (server.py + PyTorch)
                                                  │
                                      (Offline path or HF cache)
                                                  ▼
                                      models/multilingual  |  english
```

### بخش‌های اصلی کد در `apps/laya-desktop/`
1. **[config.rs](../apps/laya-desktop/src-tauri/src/config.rs):**
   - تنظیمات `GatewayConfig` را در فایل JSON استاندارد سیستم‌عامل (`~/Library/Application Support/laya-gateway/config.json` در مک یا `%APPDATA%\laya-gateway\config.json` در ویندوز) ذخیره می‌کند.
   - متغیرهای محیطی `LAYA_PROJECT_LANG`، `LAYA_DEFAULT_MODEL`، `LAYA_MULTILINGUAL_PATH` و مفسر `.venv` را بسته به مک یا ویندوز (`.venv/bin/python` vs `.venv\Scripts\python.exe`) به صورت خودکار تشخیص می‌دهد.
2. **[supervisor.rs](../apps/laya-desktop/src-tauri/src/supervisor.rs):**
   - پروسس فرزند `server.py` را با قفل `lifecycle_lock` (جلوگیری از استارت تکراری هم‌زمان) مدیریت کرده، خروجی `stdout`/`stderr` را به صورت زنده جمع‌آوری می‌کند و تا آماده شدن `GET /health` صبر می‌کند.
3. **[gateway.rs](../apps/laya-desktop/src-tauri/src/gateway.rs):**
   - سرور HTTP سبک مبتنی بر `tokio` و `httparse` روی `127.0.0.1:8100`.
   - اندپوینت `GET /health` را وقتی بک‌اند خاموش است بدون بیدار کردن PyTorch جواب می‌دهد (`backend_running: false`)، اما روی مسیرهای واقعی (`/route`, `/predict`, `/predict/batch`, `/decide`) اگر `auto_start_on_request=true` باشد بک‌اند را خودکار استارت و درخواست را فوروارد می‌کند.
4. **[lib.rs](../apps/laya-desktop/src-tauri/src/lib.rs):**
   - آیکون دایره‌ای رنگی در نوار بالای صفحه می‌سازد (سبز = آماده، زرد = در حال راه‌اندازی، خاکستری = خاموش، قرمز = خطا) و منوی **Turn ON/OFF Backend** و **Open Control Panel** را در دسترس می‌گذارد.

---

## ۳. مثال واقعی از کد همین پروژه (تحلیل گیت‌وی و Skill)

### الف) منطق بیدار کردن خودکار در `gateway.rs`
```rust
let cfg = state.manager.get_config().await;
let current = state.manager.status().await;
if current.state != BackendState::Running {
    if cfg.auto_start_on_request {
        if let Err(err) = state.manager.ensure_running().await {
            return write_json(&mut stream, 503, ...).await;
        }
    } else {
        return write_json(&mut stream, 503, ...).await;
    }
}
```
- در این بخش از [`gateway.rs`](../apps/laya-desktop/src-tauri/src/gateway.rs)، قبل از فوروارد هر درخواست به بک‌اند پایتون، وضعیت پروسس چک می‌شود؛ اگر خاموش باشد و تیک Auto-start فعال باشد، `ensure_running()` با قفل تک‌اجرایی بک‌اند را بالا می‌آورد و سپس همان درخواست را به پورت داخلی (`8101`) می‌فرستد.

### ب) مهارت سراسری (`Global Skill`) برای پروژه‌های مصرف‌کننده
فایل مهارت در مسیرهای زیر نصب شده است:
- سراسری (برای همه پروژه‌ها): `~/.gemini/config/skills/laya-decision-api/SKILL.md`
- داخل ریپوزیتوری: [`.agents/skills/laya-decision-api/SKILL.md`](../.agents/skills/laya-decision-api/SKILL.md)

این مهارت به هر ایجنتی یاد می‌دهد به جای درگیر شدن با جزئیات سرور، مستقیم از `http://127.0.0.1:8100` و الگوی `TicketTriageDecision` در [`decision_patterns.py`](../.agents/skills/laya-decision-api/examples/decision_patterns.py) استفاده کند.

---

## ۴. دستورات بیلد، نصب و تست

### اجرای تست‌های Rust و Python
```bash
# تست‌های پایتون
./.venv/bin/python -m unittest discover -s tests -v

# تست‌های Rust
cd apps/laya-desktop/src-tauri && cargo test --locked
```

### ساخت برنامه قابل نصب macOS (`.app` و `.dmg`)
```bash
./apps/laya-desktop/scripts/build_macos_dmg.sh
```
خروجی در پوشه `dist/` قرار می‌گیرد (`dist/Laya Gateway.app` و `dist/Laya-Gateway-3.3.0-arm64.dmg`).

### ساخت نصاب ویندوز (`.exe` / `.msi`)
ورک‌فلوی [`.github/workflows/release.yml`](../.github/workflows/release.yml) با هر تگ نسخه (مثل `v3.3.0`) روی `windows-latest` و `macos-latest` بسته‌های نصبی را خودکار می‌سازد و در GitHub Releases منتشر می‌کند.

---

## ۵. اشتباهات رایج و نکات پیشرفته

1. **تداخل پورت گیت‌وی و بک‌اند:**
   - پورت گیت‌وی (`8100`) و پورت بک‌اند پایتون (`8101`) باید متفاوت باشند؛ در غیر این صورت گیت‌وی نمی‌تواند پورت را بایند کند.
2. **تداخل پروکسی سیستم روی `127.0.0.1`:**
   - اگر VPN یا پروکسی محلی (`HTTP_PROXY`) روی سیستم فعال باشد، کلاینت داخلی Rust باید با `.no_proxy()` ساخته شود (که در `gateway.rs` و `supervisor.rs` رعایت شده است).
3. **استفاده آفلاین از مدل فارسی:**
   - بعد از دانلود `model.safetensors` مدل `multilingual` در پوشه `models/multilingual/`، کافی است در پنل Laya Gateway مسیر آن را در فیلد `Local Multilingual Model Path` وارد کرده و `Save & Restart` را بزنید.

---

## ۶. چک‌لیست تست و تمرین
- [ ] تست‌های Python (`18` تست) و Rust (`6` تست) را بدون خطا اجرا کنید.
- [ ] فایل `dist/Laya-Gateway-3.3.0-arm64.dmg` را باز کنید و `Laya Gateway.app` را اجرا کنید.
- [ ] از آیکون بالای صفحه (Status Bar) دکمه `Turn ON Backend` را بزنید و سبز شدن وضعیت را ببینید.
- [ ] در تب Quick Test یک جمله فارسی بورس را روی `/route` تست کنید و ببینید مدل `multilingual` انتخاب می‌شود.
