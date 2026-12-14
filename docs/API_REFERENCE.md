# مرجع کامل API سرویس Laya و Laya Gateway

- **آدرس پیش‌فرض گیت‌وی:** `http://127.0.0.1:8100`
- **آدرس پیش‌فرض بک‌اند داخلی (هنگام اجرا با گیت‌وی):** `http://127.0.0.1:8101`
- **هدر شناسایی کلاینت (اختیاری):** `X-Client-Name: my-app` (در `LayaClient` به صورت خودکار ارسال می‌شود تا ترافیک هر برنامه در تب **ترافیک زنده** جداگانه نمایش داده شود)
- **هدر احراز هویت (در صورت تنظیم `LAYA_API_KEY`):**
  - `X-API-Key: <your-key>` یا `Authorization: Bearer <your-key>`
  - *(اندپوینت `GET /health` و `GET /gateway/status` برای Health Check همیشه باز هستند.)*

---

## ۱. جدول اندپوینت‌ها

| متد | مسیر | توضیح | بیدار کردن بک‌اند؟ |
| :--- | :--- | :--- | :--- |
| `GET` | `/gateway/status` | وضعیت گیت‌وی Rust، `pid`، پورت‌ها و مدل‌های لودشده | خیر |
| `GET` | `/gateway/traffic` | آمار کلاینت‌های متصل و تایم‌لاین آخرین درخواست/پاسخ‌ها | خیر |
| `GET` | `/health` | وضعیت سلامت گیت‌وی یا بک‌اند پایتون | خیر (اگر خاموش باشد) |
| `GET` | `/models` | لیست مدل‌های موجود، مسیر لوکال/ریپو، `project_lang` و مدل‌های لودشده | بله |
| `POST` | `/route` | بررسی خشک (Dry-Run) انتخاب مدل بدون دانلود/لود وزن‌ها | بله (در حالت پایتون سریع است) |
| `POST` | `/route/batch` | بررسی خشک روتینگ برای آرایه‌ای از درخواست‌ها | بله |
| `POST` | `/predict` | تصمیم‌گیری تک‌ورودی با `noul` / `choice` / `score` | بله |
| `POST` | `/predict/batch` | تصمیم‌گیری دسته‌ای روی چند ورودی هم‌زمان | بله |
| `POST` | `/decide` | تصمیم‌گیری مستقیم بر اساس JSON Schema یا مدل Pydantic | بله |

---

## ۲. ساختار ورودی (`state`) و سوالات (`questions`)

### الف) فرمت‌های مجاز `state`
هر درخواست می‌تواند یکی از ۳ نوع غیرخالی زیر باشد (رشته خالی `""`، دیکشنری `{}` و لیست `[]` با کد `422` رد می‌شوند):
1. **رشته متنی (`str`):** `"شاخص کل بورس امروز مثبت بسته شد"`
2. **آبجکت ساختاریافته (`dict`):** `{"symbol": "فولاد", "title": "...", "body": "..."}`
3. **لیست پیام‌ها / مکالمه (`list`):** `[{"role": "user", "content": "..."}]` *(در لایه توکنایزر `laya` برای حفظ جدیدترین پیام، برش از چپ انجام می‌شود.)*

### ب) سه نوع سوال تایپ‌شده

#### ۱) `noul` — سوال بله / خیر (Binary)
```json
{
  "is_urgent": {
    "type": "noul",
    "instructions": "آیا این خبر اثر فوری کوتاه‌مدت دارد؟",
    "criteria": {
      "true": "تعدیل، توقف نماد یا خبر فوری",
      "false": "گزارش روتین یا عمومی"
    },
    "labels": {
      "true": "فوری",
      "false": "عادی"
    }
  }
}
```
*(هر دو فیلد `criteria` و `labels` اختیاری هستند؛ اگر `criteria` داده شود فقط کلیدهای `"true"` و `"false"` مجازند.)*

#### ۲) `choice` — انتخاب یک گزینه از لیست بسته
```json
{
  "sentiment": {
    "type": "choice",
    "instructions": "جهت‌گیری بنیادی خبر چیست؟",
    "criteria": {
      "bullish": "افزایش سود، قرارداد جدید، رشد فروش",
      "bearish": "کاهش سود، ریسک عملیاتی یا بدهی",
      "neutral": "اطلاعیه خنثی"
    }
  }
}
```
*(همچنین می‌توانید `criteria` را به صورت آرایه ساده `["bullish", "bearish", "neutral"]` بفرستید.)*

#### ۳) `score` — امتیازدهی رتبه‌ای (Ordered Rubric)
```json
{
  "impact": {
    "type": "score",
    "instructions": "میزان اهمیت خبر چقدر است؟",
    "criteria": [
      "بی‌اهمیت",
      "اثر جزئی",
      "اثر متوسط",
      "اثر بسیار بالا"
    ]
  }
}
```
*(آرایه `criteria` از کمترین سطح در اندیس `0` تا بیشترین سطح مرتب می‌شود و خروجی امید ریاضی وزن‌دار برمی‌گرداند.)*

---

## ۳. نمونه‌های فراخوانی (curl / Python / JavaScript)

### الف) `POST /predict` با `curl`
> نکته: اگر پروکسی/VPN سیستم روی ترمینال فعال است، از `--noproxy 127.0.0.1` استفاده کنید.

```bash
curl --noproxy 127.0.0.1 -sS -X POST "http://127.0.0.1:8100/predict" \
  -H "Content-Type: application/json" \
  -d '{
    "state": {"symbol": "شپنا", "text": "گزارش فعالیت ماهانه نشان از رشد ۴۰ درصدی فروش دارد."},
    "questions": {
      "sentiment": {
        "type": "choice",
        "instructions": "اثر خبر بر سهم چیست؟",
        "criteria": {
          "bullish": "مثبت و رشدی",
          "bearish": "منفی و نزولی",
          "neutral": "خنثی"
        }
      },
      "is_official": {
        "type": "noul",
        "instructions": "آیا لحن گزارش رسمی و مبتنی بر آمار است؟"
      },
      "importance": {
        "type": "score",
        "instructions": "درجه اهمیت خبر؟",
        "criteria": ["کم", "متوسط", "زیاد"]
      }
    }
  }'
```

### ب) `POST /predict/batch` با `LayaClient` (پایتون)
```python
from laya_client import LayaClient, LayaClientError

questions = {
    "is_positive": {"type": "noul", "instructions": "آیا جهت خبر مثبت است؟"}
}

with LayaClient("http://127.0.0.1:8100", timeout=30.0) as client:
    try:
        results = client.predict_batch(
            [
                {"state": "افزایش سرمایه ۵۰ درصدی تصویب شد", "questions": questions},
                {"state": "توقف خط تولید به دلیل قطعی برق", "questions": questions},
            ],
            batch_size=8,
        )
        for item in results:
            print(item["routing"]["model"], item["answers"]["is_positive"])
    except LayaClientError as exc:
        print(f"HTTP {exc.status_code}: {exc.detail}")
```

### ج) `POST /decide` با مدل Pydantic (پایتون)
```python
from typing import Literal
from pydantic import BaseModel, Field
from laya_client import LayaClient

class NewsAssessment(BaseModel):
    direction: Literal["bullish", "bearish", "neutral"] = Field(description="جهت اثرگذاری خبر")
    severity: int = Field(ge=0, le=3, description="شدت اهمیت از 0 تا 3")
    requires_human_review: bool = Field(description="آیا نیاز به بررسی انسانی دارد؟")

with LayaClient("http://127.0.0.1:8100") as client:
    res = client.decide("شایعه تعدیل منفی در تالار بورس", NewsAssessment)
    print(res["values"])       # {'direction': '...', 'severity': ..., 'requires_human_review': ...}
    print(res["confidence"])   # {'direction': 0.84, ...}
```

### د) فراخوانی از JavaScript / TypeScript (`fetch`)
```typescript
const resp = await fetch("http://127.0.0.1:8100/predict", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    state: "صف خرید سنگین در نماد فولاد",
    questions: {
      is_bullish: { type: "noul", instructions: "آیا خبر حاکی از تقاضای قوی است؟" },
    },
  }),
});
const data = await resp.json();
```

---

## ۴. کدهای خطا و عیب‌یابی (Troubleshooting)

| کد / خطا | علت | راه‌حل |
| :--- | :--- | :--- |
| **`422 Unprocessable Entity`** | ساختار `questions` یا `state` خالی/نامعتبر است، یا `head_max_len >= max_len`. | بدنه JSON را مطابق بخش ۲ اصلاح کنید. |
| **`400 Bad Request`** | نام `model` ناشناخته است یا JSON Schema در `/decide` فیلد آزاد (`string` بدون `enum` یا آبجکت تو‌در‌تو) دارد. | از `multilingual`/`english` استفاده کرده و اسکیما را به فیلدهای `bool`، `Literal/enum` یا `int` محدود محدود کنید. |
| **`401 Unauthorized`** | `LAYA_API_KEY` روی سرور فعال است ولی هدر `X-API-Key` ارسال نشده یا اشتباه است. | هدر صحیح را در کلاینت ست کنید. |
| **`503 Service Unavailable`** | وزن‌های مدل روی دیسک موجود نیست، دانلود شکست خورده یا Auto-Start در گیت‌وی خاموش است. | فایل‌های مدل را کش/دانلود کنید یا دکمه `Turn ON Backend` را بزنید. |
| **`Direct IP access is not allowed` (در `curl`)** | متغیر پروکسی سیستم (`HTTP_PROXY`) ترافیک `127.0.0.1` را به پروکسی می‌فرستد. | از `curl --noproxy 127.0.0.1 ...` استفاده کنید (گیت‌وی Rust و `LayaClient` این مورد را مدیریت می‌کنند). |
| **کندی دانلود اولیه مدل از Hugging Face** | نبود `HF_TOKEN` یا کندی پروتکل `xet` روی برخی شبکه‌ها. | متغیرهای `HF_HUB_DISABLE_XET=1` و `HF_TOKEN=...` را ست کنید یا فایل `model.safetensors` را دستی در `models/multilingual/` قرار داده و مسیرش را در پنل Laya Gateway بدهید. |
