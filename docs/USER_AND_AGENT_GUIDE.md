# راهنمای کامل نصب، راه‌اندازی و اتصال به سایر پروژه‌ها (کاربر و ایجنت)

این راهنما برای استفاده روزمره شما و همچنین برای نصب **Global Skill** روی سیستم جهت استفاده در پروژه‌های دیگر (مثل `my-app`) نوشته شده است.

---

## بخش اول: نصب و راه‌اندازی اپلیکیشن دسکتاپ **Laya Gateway**

### ۱. نصب در macOS
**روش الف — از GitHub Releases (پیشنهادی):**
1. به صفحه [Releases](https://github.com/sara-sarsh/laya-gateway/releases) بروید:
   - برای مک‌های Apple Silicon (M1/M2/M3/M4): فایل `Laya.Gateway_<version>_aarch64.dmg`
   - برای مک‌های Intel: فایل `Laya.Gateway_<version>_x64.dmg`
2. فایل `.dmg` را باز کرده و **Laya Gateway.app** را داخل **Applications** بکشید.

**روش ب — ساخت محلی از سورس روی مک:**
```bash
cd /path/to/laya-gateway
./apps/laya-desktop/scripts/build_macos_dmg.sh
open ./dist/
```
*(اگر macOS هنگام اولین اجرای اپِ بدون امضای تجاری هشدار داد، روی آیکون برنامه راست‌کلیک کرده و **Open** را بزنید.)*

### ۲. نصب در Windows
1. از صفحه [GitHub Releases](https://github.com/sara-sarsh/laya-gateway/releases) فایل `Laya.Gateway_<version>_x64-setup.exe` (یا `.msi`) را دانلود و نصب کنید.
2. مطمئن شوید محیط مجازی پایتون در مسیر پروژه ساخته و نصب شده باشد:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

---

## بخش دوم: کار با Status Bar و تنظیمات Laya Gateway

پس از اجرای **Laya Gateway**:
1. **نوار وضعیت بالا (Menu Bar در مک / System Tray در ویندوز):**
   - دایره **خاکستری**: بک‌اند پایتون خاموش است (گیت‌وی روی `8100` آماده است و با اولین درخواست خودکار بیدار می‌شود).
   - دایره **زرد**: بک‌اند در حال استارت شدن است.
   - دایره **سبز**: بک‌اند روی `8101` روشن و آماده است.
   - دایره **قرمز**: خطا در استارت بک‌اند (جزئیات در کادر لاگ زنده پنجره اصلی دیده می‌شود).
   - با کلیک روی آیکون بالا و زدن **Turn ON Backend** / **Turn OFF Backend** می‌توانید دستی بک‌اند را روشن یا خاموش کنید.
2. **تنظیمات کلیدی در پنجره کنترل:**
   - **زبان پیش‌فرض پروژه:** برای پروژه‌های فارسی یا دوزبانه پیشنهاد می‌شود روی **`خودکار (Auto)`** یا **`فارسی / چندزبانه (multilingual)`** بگذارید.
   - **مسیر پوشه پروژه Laya:** مسیر روت همین ریپوزیتوری (جایی که `server.py` و `.venv` قرار دارند).
   - **مسیر پوشه لوکال مدل فارسی (اختیاری):** اگر فایل‌های مدل `multilingual` را دستی دانلود کرده‌اید، ساختار زیر را بسازید و مسیر `./models/multilingual` را در پنل وارد کنید تا ۱۰۰٪ آفلاین و آنی اجرا شود:
     ```text
     models/multilingual/
     ├── rl_agent_config.json
     ├── model.safetensors          (614.01 MB از Hugging Face)
     ├── encoder/
     │   └── config.json
     └── tokenizer/
         ├── tokenizer.json         (32.77 MB)
         └── tokenizer_config.json
     ```
   - **Auto-start on request:** روشن بودن این تیک باعث می‌شود اگر بک‌اند خاموش بود و پروژه‌ای درخواست فرستاد، گیت‌وی خودکار سرور را بالا بیاورد.
   - روی **ذخیره و ری‌استارت بک‌اند** کلیک کنید تا تنظیمات ذخیره شوند (`~/Library/Application Support/laya-gateway/config.json` در مک و `%APPDATA%\laya-gateway\config.json` در ویندوز).

---

## بخش سوم: نصب و استفاده از Global Skill (`laya-decision-api`)

اسکیل رسمی Laya در همین مخزن در مسیر [`.agents/skills/laya-decision-api/`](../.agents/skills/laya-decision-api/SKILL.md) قرار دارد. برای اینکه **همه ایجنت‌ها در تمام پروژه‌های سیستم شما** آن را خودکار بشناسند:

### نصب در macOS / Linux:
```bash
mkdir -p ~/.gemini/config/skills
rm -rf ~/.gemini/config/skills/laya-decision-api
cp -R /path/to/laya-gateway/.agents/skills/laya-decision-api ~/.gemini/config/skills/laya-decision-api
```

### نصب در Windows (PowerShell):
```powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.gemini\config\skills" | Out-Null
Copy-Item -Recurse -Force ".\.agents\skills\laya-decision-api" "$env:USERPROFILE\.gemini\config\skills\laya-decision-api"
```

---

## بخش چهارم: دستورالعمل سپردن پروژه هدف به ایجنت

وقتی **Laya Gateway** روشن است و Skill بالا نصب شده، پروژه مقصد (مثلاً `my-app`) را باز کنید و پرامپت زیر را به ایجنت بدهید:

### پرامپت پیشنهادی (یکپارچه‌سازی کامل):
> «با استفاده از اسکیل `laya-decision-api`، سرویس تصمیم‌گیری محلی `Laya Gateway` روی `http://127.0.0.1:8100` را به این پروژه متصل کن. برای ارتباط از `LayaClient` (پکیج `laya-local-service` با `httpx`) استفاده کن. برای متون فارسی هرگز `model="typed-decisions"` یا `"english"` را اجبار نکن (`model=None` بگذار)، بر اساس الگوهای `decision_patterns.py` سوالات `choice`/`noul`/`score` بساز، آستانه اطمینان (`confidence < 0.70`) را برای ارجاع به LLM سیستم ۲ پیاده‌سازی کن و تست‌های واحد آن را هم بنویس.»

### نکات طلایی هنگام کار با ایجنت:
1. پیش از تست‌های سنگین در پروژه هدف، یک بار دکمه **تست `/route`** را در Laya Gateway بزنید یا از ایجنت بخواهید `/health` و `/route` را چک کند.
2. همیشه از `confidence` / `answer_confidence` به عنوان فیلتر دو-مرحله‌ای استفاده کنید (تصمیم‌های مطمئن ← اجرای سریع Laya؛ تصمیم‌های لب مرزی ← LLM بزرگ‌تر یا بررسی دستی).
3. برای پردازش ده‌ها یا صدها ورودی متنی، به جای حلقه تکی روی `/predict` حتماً از `/predict/batch` (با `batch_size=8` یا `16`) استفاده کنید تا مدل همه ورودی‌ها را در حداقل Forward Pass پردازش کند.
