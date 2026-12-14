# آشنایی جامع با Decision API (گوگل جمنای، Jev و Laya)

**توضیح یک‌خطی:** Decision API یک معماری مدل‌سازی غیرتولیدی (Non-Autoregressive / System 1) است که به جای تولید متن کلمه‌به‌کلمه، ورودی‌های متنی یا چندرسانه‌ای را در یک پاس (Single-Pass) ارزیابی کرده و پاسخ‌های ساختاریافته با احتمالات کالیبره‌شده و صفر توکن خروجی برمی‌گرداند.

---

## ۱. چرا در این پروژه استفاده شد؟

در پروژه‌های نرم‌افزاری (مثل پشتیبانی، روتینگ تسک‌ها، فیلترینگ محتوا و گاردریل‌های ایجنت‌ها)، در بسیاری از مواقع نیازی نیست مدل هوش مصنوعی یک پاراگراف توضیح بنویسد؛ فقط می‌خواهیم سریع، ارزان و قابل پیش‌بینی تصمیم بگیرد:
- آیا این پیام فوری است؟ (`بله/خیر`)
- این تیکت باید به کدام تیم برود؟ (`انتخاب از چند گزینه`)
- شدت خطا چقدر است؟ (`امتیازدهی در یک مقیاس مشخص`)

استفاده از LLMهای متداول (System 2) برای این کارها، با تولید توکن‌های متوالی و JSON Parsing همراه است که **تأخیر (Latency)** و **هزینه** را بالا می‌برد. به همین دلیل، در این پروژه ([README.md](../README.md)) از **Laya** به عنوان جایگزین لوکال و متن‌باز **Jev** و هم‌خانواده‌ی **Google Gemini Decisions API** استفاده شده تا روتینگ و تصمیم‌گیری روی سرور محلی (`127.0.0.1:8100`) با تأخیر بسیار پایین و بدون وابستگی به API ابری انجام شود.

---

## ۲. آموزش فنی و معماری (System 1 vs System 2)

### تفاوت بنیادین با LLMهای معمولی
| ویژگی | LLMهای معمولی (System 2 مثل `gemini-4-hydrogen`) | Decision API (System 1 مثل `gemini-decision-1`، `Jev`، `Laya`) |
| :--- | :--- | :--- |
| **نحوه تولید خروجی** | Autoregressive (تولید توکن‌به‌توکن) | Single-Pass Forward (یک پاس محاسباتی، بدون تولید متن) |
| **تعداد توکن خروجی** | ده تا هزاران توکن | **۰ توکن خروجی** |
| **خروجی** | متن آزاد یا JSON تولیدی | ساختار ثابت: مقدار، توزیع احتمال و `confidence` کالیبره‌شده |
| **مقیاس‌پذیری سوالات** | پرسیدن ۱۰۰ سوال در یک پرامپت باعث افت دقت و زمان خطی می‌شود | ارزیابی هم‌زمان ده‌ها یا تا ۱۰۰۰ سوال مستقل روی یک ورودی مشترک |
| **کاربرد اصلی** | تولید محتوا، کدنویسی، استدلال عمیق | Classification، Routing، Guardrails، Moderation، Scoring |

### مفهوم «احتمال کالیبره‌شده» (Calibrated Probabilities)
در مدل‌های معمولی، اگر مدل در متن بنویسد «من ۹۰٪ مطمئنم»، این عدد صرفاً یک توکن متنی است و اعتبار آماری ندارد.
در Decision API، احتمالات خروجی **کالیبره (Calibrated)** هستند؛ یعنی اگر مدل برای یک تصمیم احتمال `0.80` بدهد، در واقعیت هم حدود ۸۰٪ مواقع آن تصمیم درست است (که با معیاری مثل **ECE — Expected Calibration Error** سنجیده می‌شود).

**مزیت معماری:** در بک‌اند می‌توانید بر اساس آستانه (Threshold) مسیر اجرا را تعیین کنید (Confidence-based Escalation):
- `confidence >= 0.85` ← اجرای خودکار عملیات
- `0.50 <= confidence < 0.85` ← ارسال به مدل بزرگ‌تر (System 2) برای بررسی عمیق‌تر
- `confidence < 0.50` ← ارجاع به اپراتور انسانی

### سه نوع سوال اصلی (Typed Questions)
در هر سه ابزار (Gemini Decisions API، Jev و Laya)، قرارداد سوالات بر سه نوع پایه استوار است (در پکیج `laya` به صورت `QTYPES = {'choice': 0, 'score': 1, 'noul': 2}` تعریف شده‌اند):

1. **`noul` (سوال بله / خیر — Binary):**
   - بررسی یک گزاره و برگرداندن احتمال وقوع آن بین `0` تا `1` به همراه `confidence`.
   - مثال: «آیا این درخواست باگ نرم‌افزاری است؟»
2. **`choice` (انتخاب تکی — Multi-class Classification):**
   - انتخاب دقیقاً یک گزینه از میان یک لیست بسته (`2` تا `255` گزینه در Gemini Decisions API) همراه با تعریف `criteria` برای هر گزینه.
   - خروجی شامل گزینه منتخب، توزیع احتمال همه گزینه‌ها و `confidence` است.
3. **`score` (امتیازدهی رتبه‌ای — Ordered Rubric):**
   - ارزیابی ورودی روی یک مقیاس مرتب‌شده (`2` تا `255` سطح از کمترین به بیشترین در `criteria` آرایه‌ای).
   - خروجی شامل **امید ریاضی وزن‌دار امتیاز** (که می‌تواند اعشاری باشد، مثلاً `1.12`)، احتمال هر سطح و `confidence` است.

### مقایسه Google Gemini Decisions API، Jev و Laya

| ویژگی | **Google Gemini Decisions API** | **Jev (TypeSafe AI)** | **Laya (موجود در این پروژه)** |
| :--- | :--- | :--- | :--- |
| **مدل و دسترسی** | `gemini-decision-1` (سرویس ابری گوگل روی `v1beta`) | مدل اختصاصی ابری TypeSafe AI | متن‌باز و لوکال (`ModernBERT-large` و `mmBERT-base`) |
| **پشتیبانی چندرسانه‌ای** | بومی و کامل: متن، تصویر، ویدئو، صدا و PDF (تا `262k` توکن ورودی) | عمدتاً متن (پشتیبانی آزمایشی از تصویر) | متنی (مبتنی بر معماری Encoder) |
| **ظرفیت سوالات در یک درخواست** | تا **۱,۰۰۰ سوال** مستقل روی یک ورودی | دسته‌ای (Batch) | چند سوال هم‌زمان روی یک `state` |
| **پشتیبانی از زبان فارسی** | بومی و قوی | محدودتر | با انتخاب چک‌پوینت `multilingual` (`mmBERT-base` با بیش از ۱۰۰ زبان) |
| **امکان Fine-Tuning** | ندارد (مدل Frontier آماده) | محدود / غیرمستقیم | **کامل** (امکان آموزش و RL روی دیتای اختصاصی با `Agent` / `RLAgent`) |
| **حریم خصوصی و هزینه** | پرداخت به ازای توکن ورودی (~$0.10 / 1M tokens) و `0` برای خروجی | هزینه API ابری | **کاملاً رایگان و آفلاین** روی سرور خودتان |

---

## ۳. کدها و دستورات

### الف) استفاده از Google Gemini Decisions API (نسخه ابری گوگل)

> **نکته حیاتی:** این API روی نسخه `v1beta` فعال است و به `google-genai >= 3.2.0` نیاز دارد.

**نصب SDK:**
```bash
pip install -U google-genai
```

**مثال پایتون (ارزیابی هم‌زمان `noul`، `choice` و `score`):**
```python
from google import genai

# فعال‌سازی اجباری v1beta برای Decisions API
client = genai.Client(http_options={"api_version": "v1beta"})

result = client.decisions.create(
    model="gemini-decision-1",
    input="The blue mug I ordered on Monday arrived cracked on Wednesday.",
    questions={
        "is_damaged": {
            "type": "noul",
            "instructions": "Did the item arrive damaged?",
        },
        "queue": {
            "type": "choice",
            "instructions": "Which support queue should handle this message?",
            "criteria": {
                "billing": "Payment, invoice, or refund questions.",
                "replacements": "Damaged, missing, or wrong items.",
            },
        },
        "severity": {
            "type": "score",
            "instructions": "Rate the severity of the customer issue.",
            "criteria": [
                "Minor inconvenience, no replacement needed",
                "Moderate issue, partial refund or coupon",
                "Severe damage, immediate full replacement required",
            ],
        },
    },
)

ans = result.answers["is_damaged"]
print(f"P(yes)={ans.noul:.2f}, confidence={ans.confidence:.2f}")
```

**فراخوانی مستقیم REST API:**
```bash
curl -X POST "https://generativelanguage.googleapis.com/v1beta/decisions" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gemini-decision-1",
    "input": "The blue mug I ordered on Monday arrived cracked on Wednesday.",
    "questions": {
      "is_damaged": {
        "type": "noul",
        "instructions": "Did the item arrive damaged?"
      }
    }
  }'
```

---

## ۴. مثال واقعی از کد همین پروژه (Laya)

در این پروژه، کتابخانه `laya` (نسخه `0.3.20`) در قالب یک سرویس ماژولار (`config.py`، `schemas.py`، `server.py` و `laya_client.py`) پیاده‌سازی شده تا در هر پروژه‌ای با اعتبارسنجی دقیق، مدیریت خطای استاندارد و روتینگ خودکار زبان قابل استفاده باشد.

### تحلیل ساختار جدید `server.py` و `schemas.py`
فایل‌ها: [`server.py`](../server.py) و [`schemas.py`](../schemas.py)

1. **مدیریت چرخه حیات با `lifespan` و تنظیمات محیطی (`config.py`):**
   سرور به جای `on_event("startup")` منسوخ‌شده، از `lifespan` استفاده می‌کند، تنظیمات را از متغیرهای `LAYA_*` (مستند در [`.env.example`](../.env.example)) می‌خواند و هنگام خاموش شدن، `router_obj.unload()` را صدا می‌زند تا حافظه آزاد شود.
2. **اعتبارسنجی Fail-Fast با `schemas.py`:**
   قبل از اینکه درخواستی به `Router` برسد و باعث دانلود مدل شود، Pydantic نوع ورودی (`str | dict | list` غیرخالی) و ساختار سه نوع سوال (`NoulQuestion`, `ChoiceQuestion`, `ScoreQuestion`) را بررسی می‌کند و ورودی نامعتبر را با کد `422` رد می‌کند.
3. **روتینگ خودکار زبان (بدون اجبار مدل انگلیسی):**
   مقدار پیش‌فرض `model` در `PredictionRequest` برابر `None` است؛ بنابراین اگر متن فارسی بفرستید، `laya.Router` خودکار آن را به `multilingual` (`mmBERT-base`) هدایت می‌کند.
4. **اندپوینت‌های کامل تولیدی:**
   - `GET /health` و `GET /models`
   - `POST /route` و `POST /route/batch` برای تست روتینگ بدون هزینه لود مدل
   - `POST /predict` و `POST /predict/batch`
   - `POST /decide` برای تبدیل مستقیم JSON Schema / Pydantic به تصمیم ساختاریافته
   - پشتیبانی از احراز هویت اختیاری با `LAYA_API_KEY` (`X-API-Key` یا `Authorization: Bearer`)

### تحلیل کد کلاینت (`laya_client.py` و `client_example.py`)
فایل‌ها: [`laya_client.py`](../laya_client.py) و [`client_example.py`](../client_example.py)

کلاس `LayaClient` با `httpx.Client` (همراه با Timeout، Retry خودکار روی GET، هدر API Key و تبدیل خطاهای HTTP به `LayaClientError`) طراحی شده و در `client_example.py` نحوه استفاده از `route()`، `predict()` و `decide(ticket, SupportTicketSchema)` نمایش داده شده است.

---

## ۵. شبیه‌سازها و محیط تست

برای تست کامل پروژه بدون نیاز به دانلود وزن‌های سنگین مدل و همچنین بررسی زنده سرور:

1. **اجرای مجموعه تست‌های واحد و یکپارچه (۱۷ تست با Mock Agent برای اجرای سریع و آفلاین):**
   ```bash
   ./.venv/bin/python -m unittest discover -s tests -v
   ```
2. **اجرای Smoke Test سریع:**
   ```bash
   ./.venv/bin/python test_laya.py
   ```
3. **اجرای سرور لوکال FastAPI:**
   ```bash
   ./.venv/bin/python server.py
   ```
4. **تست Health Check و Dry-Run Route در ترمینال دیگر:**
   ```bash
   curl http://127.0.0.1:8100/health
   ```
5. **ارسال درخواست واقعی کلاینت:**
   ```bash
   ./.venv/bin/python client_example.py
   ```
   *(توجه: در اولین فراخوانی استنتاج واقعی `/predict` یا `/decide`، `laya` وزن‌های مدل را از Hugging Face دانلود و کش می‌کند.)*

---

## ۶. اشتباهات رایج و نکات پیشرفته

1. **انتخاب مدل برای متون فارسی (`multilingual` vs `typed-decisions`):**
   - با بررسی سورس `laya/router.py` در `.venv` مشخص است که سه چک‌پوینت وجود دارد:
     - `english` (`ModernBERT-large`, `512 tokens`)
     - `multilingual` (`mmBERT-base`, `1024 tokens`, بیش از ۱۰۰ زبان)
     - `typed-decisions` (`ModernBERT-large`, `1024 tokens` — فاین‌تیون‌شده روی ۴ ورک‌فلو انگلیسی خاص)
   - در داک‌استرینگ `laya/router.py` هشدار داده شده که چک‌پوینت‌های انگلیسی روی متون غیرانگلیسی نه تنها ضعیف عمل می‌کنند بلکه با **اعتمادبه‌نفس کاذب بالا (High Confidence Wrong Predictions)** خروجی غلط می‌دهند!
   - بنابراین برای متون فارسی همیشه `model=None` بگذارید (تا خودکار به `multilingual` برود) یا صراحتاً `model="multilingual"` بدهید.

2. **تنظیم `preload` و `max_loaded` در محیط Production:**
   - در محیط پروداکشن `LAYA_PRELOAD=true` (و در صورت استفاده فقط از فارسی/انگلیسی `LAYA_PRELOAD_MODELS=multilingual`) را ست کنید تا اولین کاربر تأخیر Cold Load نداشته باشد.
   - مقدار پیش‌فرض `max_loaded=2` است (چون هر سه چک‌پوینت با هم حدود `1.16B` پارامتر دارند و با LRU Cache مدیریت می‌شوند).

3. **فراموش کردن `v1beta` در Gemini Decisions API:**
   - کلاینت پیش‌فرض `google-genai` روی نسخه پایدار `v1` کار می‌کند؛ در حالی که `client.decisions.create` فعلاً فقط روی `v1beta` در دسترس است و بدون `http_options={"api_version": "v1beta"}` خطا می‌دهد.

4. **استفاده از `response_format` به جای Decision API:**
   - اگر کار شما فقط دسته‌بندی بسته، امتیازدهی یا فیلترینگ است، استفاده از `response_format` در مدل‌های تولیدی هم هزینه Output Token دارد و هم احتمال کالیبره‌شده به شما نمی‌دهد. این کارها را به Decision API بسپارید.

---

## ۷. منابع بیشتر
- مستندات رسمی Google Gemini Decisions API: [Decisions API Guide](https://aistudio.google.com/docs/decisions-api.md)
- صفحه رسمی مدل گوگل: [Gemini Decision 1 Model](https://aistudio.google.com/docs/models/gemini-decision-1.md)
- مخزن مدل لوکال Laya در Hugging Face: `convaiinnovations/laya`
- راهنمای پروژه در همین مخزن: [`README.md`](../README.md)

---

## ۸. چک‌لیست تست و تمرین (تعامل و فیدبک)

برای اینکه مطمئن شوید مفاهیم و پیاده‌سازی را کامل یاد گرفته‌اید، این چک‌لیست را قدم‌به‌قدم انجام دهید و نتیجه را گزارش کنید:

- [ ] **تمرین ۱ (اجرای تست پایه):** دستور `./.venv/bin/python test_laya.py` را اجرا کنید و خروجی آن را بررسی کنید.
- [ ] **تمرین ۲ (تشخیص نوع سوال):** یک سوال از نوع `score` با ۳ سطح (مثلاً `کم`، `متوسط`، `بحرانی`) به `questions` در `client_example.py` اضافه کنید.
- [ ] **تمرین ۳ (اصلاح مسیر زبانی برای فارسی):** در `client_example.py` مقدار `"model": "typed-decisions"` را به `"model": "multilingual"` تغییر دهید، سرور (`server.py`) را بالا بیاورید و پاسخ JSON برگشتی را با حالت قبلی مقایسه کنید.
- [ ] **تمرین ۴ (مقایسه با Gemini Decisions API):** اگر کلید `GEMINI_API_KEY` دارید، قطعه کد پایتون بخش ۳ را با یک ورودی متنی یا تصویری تست کنید و ببینید `usage.output_tokens` دقیقاً برابر `0` برمی‌گردد.

بعد از انجام تمرین‌ها، خروجی یا هر سوالی که برایتان پیش آمد را همین‌جا بفرستید تا با هم بررسی کنیم!
