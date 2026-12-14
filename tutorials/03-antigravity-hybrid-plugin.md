# آموزش جامع پلاگین هیبریدی Antigravity برای Laya Gateway (`laya-gateway`)

**توضیح یک‌خطی:** پلاگین **`laya-gateway`** یک بسته یکپارچه برای **Antigravity** (شامل **UI Sidecar** شبیه پلاگین `swarm`، سرور **MCP**، **Skill** و **Rules**) است که با معماری هیبریدی هوشمند یا به اپلیکیشن دسکتاپ Menu Bar روی پورت `8100` متصل می‌شود (`Attached Mode`) یا در صورت بسته بودن آن، خودش گیت‌وی و بک‌اند پایتون را بالا می‌آورد (`Embedded Mode`).

---

## ۱. چرا در این پروژه استفاده شد؟

قبل از ساخت این پلاگین، کاربر مجبور بود برای مدیریت پورت `8100` همیشه اپلیکیشن دسکتاپ Tauri (`Laya Gateway.app`) را باز نگه دارد و مهارت `laya-decision-api` را به صورت جداگانه در `~/.gemini/config/skills/` مدیریت کند. با تبدیل گیت‌وی به یک **پلاگین هیبریدی Antigravity**:

1. **تجربه بومی داخل Antigravity (بدون نیاز اجباری به اپ جداگانه):** پنل گرافیکی `Laya Gateway` مستقیماً داخل پنل کناری (**Aux Pane / منوی `+`**) باز می‌شود و خودکار با تم روشن و تیره Antigravity هماهنگ است.
2. **جلوگیری از تداخل پورت (`EADDRINUSE`) و مصرف دوبرابر RAM:** اگر اپ دسکتاپ Menu Bar باز باشد، پلاگین به جای اشغال پورت `8100` یا بالا آوردن یک نمونه دوم از مدل‌های سنگین PyTorch در رم، وارد حالت **`attached`** می‌شود و دقیقاً به همان گیت‌وی دسکتاپ وصل می‌ماند.
3. **Failover خودکار:** به محض اینکه اپ دسکتاپ را ببندید، Watchdog سایدکار ظرف ۳ ثانیه پورت `8100` را در حالت **`embedded`** تحویل می‌گیرد تا کلاینت‌ها (مثل `my-app`) و ایجنت‌ها بدون قطعی کار کنند.
4. **ابزارهای مستقیم MCP برای ایجنت:** ایجنت به جای اجرای `curl` در ترمینال، ابزارهای تایپ‌شده `laya_status`، `laya_control`، `laya_route`، `laya_predict` و `laya_decide` را مستقیم صدا می‌زند.
5. **بسته‌بندی تک‌واحدی (`Single Unit Bundle`):** اسکیل `laya-decision-api`، قوانین روتینگ فارسی (`rules/AGENTS.md`)، سایدکار و سرور MCP همگی زیر یک کلید Enable/Disable در Antigravity مدیریت می‌شوند.

---

## ۲. آموزش فنی و معماری هیبریدی (Attached vs Embedded)

```text
                ┌──────────────────────────────────────────┐
                │   پلاگین Antigravity (laya-gateway)       │
                │  • sidecars/laya_board (Aux Pane UI)     │
                │  • mcp/laya_mcp.mjs (MCP stdio tools)    │
                │  • skills/ + rules/AGENTS.md             │
                └────────────────────┬─────────────────────┘
                                     │
                             Probe 127.0.0.1:8100
                        ┌────────────┴────────────┐
                        ▼                         ▼
        [پورت 8100 آزاد است]             [اپ دسکتاپ Tauri باز است]
                        │                         │
                        ▼                         ▼
             ┌──────────────────┐      ┌──────────────────────┐
             │  Embedded Mode   │      │    Attached Mode     │
             │ پلاگین :8100 را  │      │ پلاگین به :8100 اپ   │
             │ بایند می‌کند و   │      │ دسکتاپ وصل می‌شود و  │
             │ server.py را روی │      │ از طریق /gateway/*   │
             │ :8101 بیدار      │      │ همان بک‌اند واحد را  │
             │ می‌کند           │      │ کنترل و مانیتور      │
             └────────┬─────────┘      │ می‌کند               │
                      │                └──────────┬───────────┘
                      └──────────────┬────────────┘
                                     ▼
               فایل تنظیمات مشترک سیستم‌عامل (config.json)
        ~/Library/Application Support/laya-gateway/config.json
```

### ساختار فایل‌های پلاگین در مخزن (`plugins/laya-gateway/`)
- [`plugin.json`](../plugins/laya-gateway/plugin.json): مانیفست رسمی پلاگین (نام، نسخه `3.2.0`، آیکون SVG و `suggestedPrompts`).
- [`mcp_config.json`](../plugins/laya-gateway/mcp_config.json) و [`mcp/laya_mcp.mjs`](../plugins/laya-gateway/mcp/laya_mcp.mjs): سرور استاندارد MCP روی `stdio` (بدون وابستگی خارجی npm) که در محیط آنتی‌گراویتی با نام `laya-gateway_gateway` ثبت می‌شود.
- [`sidecars/laya_board/sidecar.json`](../plugins/laya-gateway/sidecars/laya_board/sidecar.json) و [`main.mjs`](../plugins/laya-gateway/sidecars/laya_board/main.mjs): سایدکار UI متصل به `sidecar_sdk` آنتی‌گراویتی با ورودی `SIDECAR_UI_ENTRYPOINT_AUX_PANE`.
- [`core/`](../plugins/laya-gateway/core/): هسته مشترک بین سایدکار و MCP شامل `config.mjs`، `traffic.mjs`، `supervisor.mjs`، `http_loopback.mjs` و `hybrid_gateway.mjs`.
- [`rules/AGENTS.md`](../plugins/laya-gateway/rules/AGENTS.md) و [`skills/laya-decision-api/`](../plugins/laya-gateway/skills/laya-decision-api/SKILL.md): قوانین همیشه فعال روتینگ فارسی و مهارت یکپارچه‌سازی.

---

## ۲.۵ راهنمای عملی استفاده و کار با نمایشگر گرافیکی ترافیک زنده (Live Traffic Inspector)

### الف) چطور پنل گرافیکی را داخل Antigravity باز کنیم؟
1. از منوی **`+`** بالای پنل کناری (Aux Pane) گزینه‌ی **Laya Gateway** را بزنید (یا روی لینک/قرص `Laya Gateway` در چت کلیک کنید).
2. در هدر بالا وضعیت اتصال را می‌بینید:
   - چیپ **داخلی** (`embedded`) با نقطه سبز/طوسی: پلاگین خودش پورت `8100` را مدیریت می‌کند.
   - چیپ **متصل** (`attached`) با نقطه آبی: اپ دسکتاپ باز است و پلاگین به آن وصل شده است.

### ب) بخش‌های ۴گانه رابط کاربری جدید (`v3.1.0` به سبک `Swarm`)
پنل گرافیکی ([`app.js`](../plugins/laya-gateway/sidecars/laya_board/app.js)) به ۴ تب متمرکز تقسیم شده تا صفحه اول بدون شلوغی فرم‌های تنظیمات، مخصوص تست سریع و مشاهده لاگ باشد:
1. **آزمایشگاه (`Playground`):** دارای دکمه‌های آماده (**فوریت**، **احساسات**، **شدت باگ**، **متن فارسی** و **سفارشی** برای `noul`/`choice`/`score`)، نمایشگر بصری پاسخ با نوار اطمینان (`Confidence`) و هشدار ارجاع زیر `0.70` به همراه `JSON خام` و بخش بازشونده **لاگ بک‌اند و گیت‌وی**.
2. **ترافیک (`Traffic`):** آمار فشرده، چیپ‌های قابل فیلتر کلاینت‌ها (با گزینه `همه` و رنگ ثابت برای هر `X-Client-Name` مثل `my-app`، `antigravity-agent` و `antigravity-ui`)، نمودار میله‌ای تاخیر (`Sparkline`)، فید رویدادها و پنل **Payload Inspector** با سوییچ `Response / Request` و دکمه کپی.
3. **اتصال (`Connect`):** پرامپت آماده برای اتصال خودکار پروژه‌ها از طریق ایجنت (با دکمه **ارسال به چت**)، نمونه کد `LayaClient` پایتون، دستور `curl --noproxy '*'` و لیست ابزارهای `MCP`.
4. **تنظیمات (`Settings`):** تنظیمات ضروری (`زبان`، `سخت‌افزار`، سوییچ‌های `بیدارسازی خودکار` و `پیش‌بارگذاری`) به همراه وضعیت محیط پایتون و بخش جمع‌شونده **تنظیمات پیشرفته و مسیرهای آفلاین**.

### ج) سه راه برای فرستادن دیتا و دیدن حرکت زنده در پنل
1. **از داخل خود پنل:** در تب **آزمایشگاه (`Playground`)** یکی از پریست‌ها را بزنید و دکمه **تست مسیر (`Dry-Run Route`)** یا **اجرای پیش‌بینی (`Run Predict`)** (یا `Cmd/Ctrl + Enter`) را بزنید تا با نام `antigravity-ui` ثبت شود.
2. **از طریق ایجنت چت (MCP):** به ایجنت بگویید یک متن را با Laya بررسی کند (مثلاً `با laya_route یا laya_predict این خبر را تحلیل کن`) تا با نام `antigravity-agent` ثبت شود.
3. **از داخل کد پایتون پروژه (مثل `my-app`):** از [`LayaClient`](../laya_client.py) استفاده کنید که خودکار `X-Client-Name` را می‌فرستد:

```python
from laya_client import LayaClient

with LayaClient("http://127.0.0.1:8100", client_name="my-app") as client:
    res = client.predict(
        state="گزارش ماهانه رشد فروش ۴۰ درصدی را نشان می‌دهد.",
        questions={"is_positive": {"type": "noul", "instructions": "آیا خبر مثبت است؟"}},
    )
```

> **تفاوت با نمودار پلاگین `Swarm`:** اگر در پلاگین داخلی `swarm` نمودار ارتباطی (`Hive / Mentions`) را دیده‌اید، آن نمودار مخصوص پیام‌های بین ایجنت‌ها هنگام اجرای `/swarm` است؛ اما نمایشگر **ترافیک زنده** در `Laya Gateway` رفت‌وآمد واقعی درخواست‌های تصمیم‌گیری را بین اپلیکیشن‌ها، ایجنت‌های MCP و مدل‌های `Laya` رصد می‌کند.

---

## ۳. کدها و دستورات نصب و استفاده

### نصب سراسری پلاگین در Antigravity
اسکریپت نصب به‌صورت Idempotent پلاگین را در `~/.gemini/config/plugins/laya-gateway/` کپی می‌کند، مسیر مخزن را در `.laya-project-dir` ثبت می‌کند (تا `server.py` و `.venv` از هر پوشه‌ای پیدا شوند) و در صورت وجود نسخه قدیمی مهارت مستقل در `~/.gemini/config/skills/laya-decision-api`، آن را برای جلوگیری از تکرار پاکسازی (Consolidate) می‌کند:

```bash
./plugins/laya-gateway/install.sh
```

### بررسی ثبت شدن پلاگین در Language Server آنتی‌گراویتی
نکته مهم در محیط‌هایی که پروکسی یا VPN فعال است: همیشه `--noproxy '*'` را به `curl` بدهید تا ترافیک Loopback به پروکسی هدایت نشود:

```bash
curl --noproxy '*' -sS -X POST \
  "http://${ANTIGRAVITY_LS_ADDRESS:-localhost:5387}/exa.language_server_pb.LanguageServerService/GetAllPlugins" \
  -H "Content-Type: application/json" \
  -H "x-codeium-csrf-token: ${ANTIGRAVITY_CSRF_TOKEN}" \
  -d '{}' | python3 -m json.tool | grep -A 15 '"laya-gateway"'
```

### تست سریع ابزارهای MCP روی `stdio`
```bash
printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05"}}\n{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n' \
  | node ~/.gemini/config/plugins/laya-gateway/mcp/laya_mcp.mjs
```

---

## ۴. مثال واقعی از کد همین پروژه (تحلیل خط‌به‌خط)

### الف) مکانیزم تشخیص و جابه‌جایی هیبریدی در [`core/hybrid_gateway.mjs`](../plugins/laya-gateway/core/hybrid_gateway.mjs)

```javascript
    this.#supervisor.updateConfig(diskCfg);
    const probe = await this.#probeExternalGateway(diskCfg.gateway_port);
    if (probe.found) {
      this.#mode = 'attached';
      this.#boundPort = null;
      this.#attachedPort = diskCfg.gateway_port;
      this.#externalOwner = probe.owner;
      this.#externalPid = probe.pid ?? null;
      return;
    }

    const bound = await this.#tryBindEmbedded(diskCfg.gateway_port);
    if (bound) {
      this.#mode = 'embedded';
      this.#boundPort = diskCfg.gateway_port;
      this.#attachedPort = null;
    } else {
      // Another process grabbed the port simultaneously: attach to it instead of failing.
      const retryProbe = await this.#probeExternalGateway(diskCfg.gateway_port);
      if (retryProbe.found) {
        this.#mode = 'attached';
        this.#boundPort = null;
        this.#attachedPort = diskCfg.gateway_port;
        this.#externalOwner = retryProbe.owner;
      } else {
        throw new Error(`Port ${diskCfg.gateway_port} is occupied by a non-Laya process`);
      }
    }
```

**توضیح مهندسی این قطعه کد:**
1. ابتدا `#probeExternalGateway` اندپوینت‌های `/gateway/info`، `/gateway/status` و `/health` را با `node:http` مستقیم روی `127.0.0.1` صدا می‌زند (بایپس کامل `HTTP_PROXY`).
2. اگر گیت‌وی دیگری (اپ دسکتاپ Tauri یا سرور MCP) روی `gateway_port` در حال گوش دادن باشد، هیچ سوکت جدیدی Bind نمی‌شود و حالت روی `attached` تنظیم می‌گردد.
3. اگر پورت آزاد بود، `#tryBindEmbedded` پورت را بایند می‌کند؛ اما اگر در همان چند میلی‌ثانیه اپ دسکتاپ هم‌زمان پورت را گرفته باشد (`EADDRINUSE`)، به جای کرش کردن، دوباره `retryProbe` می‌زند و بی‌صدا به آن وصل (`attach`) می‌شود!
4. تایمر `reconcile()` هر ۳ ثانیه بررسی می‌کند که آیا گیت‌وی خارجی هنوز زنده است یا خیر؛ اگر اپ دسکتاپ بسته شود، سایدکار خودکار پورت را در حالت `embedded` به دست می‌گیرد.

### ب) اندپوینت‌های مدیریتی سمت Rust در [`apps/laya-desktop/src-tauri/src/gateway.rs`](../apps/laya-desktop/src-tauri/src/gateway.rs)

```rust
        ("GET", "/gateway/info") => {
            write_json(
                stream,
                200,
                json!({
                    "service": "laya-gateway",
                    "owner": "desktop-tauri",
                    "version": env!("CARGO_PKG_VERSION"),
                    "pid": std::process::id()
                }),
            )
            .await?;
            Ok(true)
        }
```

- این مسیرها پیش از `TrafficTracker` و بررسی وضعیت بک‌اند پایتون هندل می‌شوند تا پلاگین بتواند بدون بیدار کردن PyTorch و بدون آلوده کردن نمودار ترافیک کلاینت‌ها، وضعیت، لاگ‌ها، تنظیمات و دستور `start`/`stop`/`restart` را روی اپ دسکتاپ اعمال کند.

### ج) گارد محافظ روتینگ فارسی در سرور MCP ([`mcp/laya_mcp.mjs`](../plugins/laya-gateway/mcp/laya_mcp.mjs))

```javascript
function validateModelSafety(state, model) {
  if ((model === 'english' || model === 'typed-decisions') && containsNonLatinScript(state)) {
    return (
      `Blocked unsafe model override "${model}" on Persian/Arabic script input. ` +
      'English checkpoints produce high-confidence errors on non-Latin text. ' +
      'Omit "model" for automatic routing or pass model="multilingual".'
    );
  }
  return null;
}
```

- پیش از ارسال درخواست از ایجنت به مدل، اگر ورودی دارای کاراکترهای فارسی/عربی باشد و ایجنت به اشتباه `model="english"` یا `"typed-decisions"` فرستاده باشد، سرور MCP بلافاصله خطای واضح `isError: true` برمی‌گرداند و جلوی پیش‌بینی غلط با اعتمادبه‌نفس کاذب را می‌گیرد.

---

## ۵. شبیه‌سازها و محیط تست

تمام تست‌ها به صورت کاملاً ایزوله (با `LAYA_GATEWAY_CONFIG_PATH` موقت و پورت‌های Ephemeral `0`، بدون تغییر تنظیمات واقعی کاربر و بدون نیاز به دانلود وزن‌های PyTorch) نوشته شده‌اند:

```bash
# ۱. تست‌های یکپارچه پلاگین Node.js (حالت embedded، auto-start با mock server.py، حالت attached + failover، MCP و Sidecar)
node --test plugins/laya-gateway/tests/hybrid_plugin.test.mjs

# ۲. تست‌های Rust گیت‌وی دسکتاپ (شامل /gateway/info, /gateway/config, /gateway/logs, /gateway/control)
cd apps/laya-desktop/src-tauri && cargo test --locked

# ۳. تست‌های پایتون بک‌اند و LayaClient
./.venv/bin/python -m unittest discover -s tests -v
./.venv/bin/python test_laya.py
```

---

## ۶. اشتباهات رایج و نکات پیشرفته

1. **استفاده از `globalThis.fetch` یا `curl` بدون `--noproxy` روی سیستم‌های دارای VPN:**
   - در سیستم‌هایی که `HTTP_PROXY` یا `HTTPS_PROXY` ست شده، درخواست به `localhost:8100` ممکن است به پروکسی برود و صفحه HTML خطا برگرداند. به همین دلیل در هسته Node.js پلاگین از `node:http` به `127.0.0.1` و در `reqwest` راست از `.no_proxy()` استفاده شده است.
2. **ویرایش دستی `~/.gemini/config/config.json`:**
   - هرگز فایل `config.json` آنتی‌گراویتی را دستی ویرایش نکنید؛ همیشه فعال/غیرفعال‌سازی پلاگین را از صفحه `customization://laya-gateway` در UI انجام دهید تا Language Server به‌صورت زنده تغییر را اعمال کند.
3. **استفاده از `admin.token` و بستن CORS در نسخه `v3.0.0`:**
   - تمام مسیرهای مدیریتی `/gateway/*` بدون هدر `X-Laya-Admin-Token` پاسخ `401` می‌دهند و درخواست‌های مرورگر با `Origin` غیرلوکال `403` می‌گیرند تا هیچ وب‌سایتی نتواند به تنظیمات یا اجرای پروسس محلی دسترسی پیدا کند. فایل توکن در کنار `config.json` با دسترسی `0600` (`admin.token`) بین اپ دسکتاپ و پلاگین به اشتراک گذاشته می‌شود.
4. **راه‌اندازی خودکار محیط پایتون بدون نیاز به کلون مخزن:**
   - ماژول [`core/environment.mjs`](../plugins/laya-gateway/core/environment.mjs) وضعیت `server.py`، `uv` و پکیج‌های پایتون را بررسی می‌کند و اگر کاربر پلاگین را مستقل نصب کرده باشد، با دکمه **Setup Runtime Automatically** محیط ایزوله را در `plugin_data/laya-gateway/runtime` می‌سازد.
5. **اتصال Sidecar به تم و زبان Antigravity:**
   - پنل `laya_board` بر اساس زبان سیستم (`en` یا `fa`) و ترجیح ذخیره‌شده در `ui-prefs.json` تنظیم می‌شود، با گوش دادن به متغیر `--background` که توسط `preload.js` روی `:root` تزریق می‌شود بین تم تیره و روشن جابه‌جا می‌شود، و از ناوبری کیبورد (`Arrow`/`Home`/`End`) و CSP امن پشتیبانی می‌کند.

---

## ۷. منابع بیشتر

- [راهنمای رسمی Antigravity Plugins و Sidecars](https://antigravity.google/docs/plugins.md)
- [مستندات Antigravity Sidecars](https://antigravity.google/docs/sidecars.md)
- [معماری کلی Laya Gateway](../docs/ARCHITECTURE.md)
- [مرجع کامل APIهای Laya](../docs/API_REFERENCE.md)

---

## ۸. چک‌لیست تست و تمرین

- [ ] دستور `node --test plugins/laya-gateway/tests/hybrid_plugin.test.mjs` را اجرا کنید و مطمئن شوید هر ۵ سناریو پاس می‌شوند.
- [ ] دستور `cd apps/laya-desktop/src-tauri && cargo test --locked` را اجرا کنید و پاس شدن ۱۰ تست را ببینید.
- [ ] پنل **Laya Gateway** را از منوی **`+`** بالای چت Antigravity باز کنید و هدر فشرده و تب‌های ۴گانه (`Playground` / `Traffic` / `Connect` / `Settings`) را بررسی کنید.
- [ ] در تب **آزمایشگاه (`Playground`)** پریست **متن فارسی** را انتخاب کنید و **تست مسیر** (`Dry-Run Route`) را بزنید؛ ببینید مدل `multilingual` انتخاب شده و در تب **ترافیک (`Traffic`)** کلاینت `antigravity-ui` ثبت می‌گردد.
- [ ] اگر اپ دسکتاپ `Laya Gateway.app` (نسخه بیلدشده با تغییرات جدید) را هم‌زمان باز کنید، بررسی کنید که پلاگین بدون خطای پورت به حالت `متصل به اپ دسکتاپ` سوئیچ می‌کند.
