const invoke = window.__TAURI__?.core?.invoke;

const I18N = {
  fa: {
    appTitle: "Laya Gateway",
    appSubtitle: "گیت‌وی دسکتاپ و مدیر سرویس تصمیم‌گیری محلی",
    startBackend: "روشن کردن بک‌اند",
    stopBackend: "خاموش کردن بک‌اند",
    startingBackend: "در حال راه‌اندازی...",
    backendStatus: "وضعیت بک‌اند",
    gatewayEndpoint: "آدرس گیت‌وی (برای پروژه‌ها)",
    activeModel: "مدل پیش‌فرض / لودشده",
    tabControl: "تنظیمات و کنترل",
    tabTraffic: "ترافیک زنده و کلاینت‌ها",
    tabGuide: "راهنمای استفاده و اتصال",
    kpiClients: "کلاینت‌های متصل",
    kpiTotal: "کل درخواست‌ها",
    kpiInFlight: "در حال پردازش",
    kpiAvgLatency: "میانگین پاسخ / خطا",
    pauseLive: "توقف موقت",
    resumeLive: "ادامه زنده",
    connectedAppsTitle: "اپلیکیشن‌ها و کلاینت‌های متصل",
    showAllClients: "نمایش همه",
    latencyChartTitle: "نمودار زمان پاسخ و وضعیت آخرین درخواست‌ها",
    timelineTitle: "تایم‌لاین درخواست‌ها",
    inspectorTitle: "جزئیات درخواست و پاسخ (JSON)",
    reqPayload: "بدنه درخواست (Request)",
    respPayload: "بدنه پاسخ (Response)",
    noClients: "هنوز اپلیکیشنی درخواستی نفرستاده است.",
    noTraffic: "هیچ درخواستی برای نمایش ثبت نشده است.",
    settingsTitle: "تنظیمات پروژه و زبان",
    saved: "ذخیره شد",
    projectLang: "زبان پیش‌فرض پروژه",
    deviceLabel: "سخت‌افزار پردازش (Device)",
    gatewayPort: "پورت گیت‌وی (برای اتصال سرویس‌ها و کلاینت‌ها)",
    backendPort: "پورت داخلی بک‌اند پایتون",
    projectDir: "مسیر پوشه پروژه Laya (محل server.py و .venv)",
    pythonPath: "مسیر مفسر Python (اختیاری - خالی = تشخیص خودکار .venv)",
    multilingualPath: "مسیر پوشه لوکال مدل فارسی/چندزبانه (اختیاری - آفلاین)",
    englishPath: "مسیر پوشه لوکال مدل انگلیسی (اختیاری)",
    typedDecisionsPath: "مسیر مدل Typed Decisions (اختیاری)",
    maxLoaded: "حداکثر مدل هم‌زمان در RAM",
    apiKey: "کلید API اختیاری (LAYA_API_KEY)",
    autoStartLabel: "بیدار کردن خودکار بک‌اند هنگام دریافت درخواست از پروژه‌ها",
    preloadLabel: "پیش‌بارگذاری مدل‌ها در زمان روشن شدن بک‌اند (Preload)",
    saveSettings: "ذخیره تنظیمات",
    saveAndRestart: "ذخیره و ری‌استارت بک‌اند",
    quickTestTitle: "تست سریع روتینگ گیت‌وی",
    runRouteTest: "تست /route",
    logsTitle: "لاگ زنده بک‌اند",
    clearLogs: "پاک کردن",
    copyBtn: "کپی",
    copiedBtn: "کپی شد",
    guideTrayTitle: "۱. نوار وضعیت بالا (Status Bar) و بیدارسازی خودکار",
    guideAgentTitle: "۲. پرامپت آماده برای اتصال پروژه‌های شما به Laya",
    guideAgentNote: "اگر Global Skill نصب شده باشد، این متن را مستقیم به ایجنت در پروژه مقصد بدهید:",
    guidePythonTitle: "۳. اتصال مستقیم در پایتون (LayaClient)",
    guideCurlTitle: "۴. تست سریع از ترمینال (curl) و اندپوینت‌ها",
    guideSkillTitle: "۵. نصب مهارت سراسری (Global Skill)",
    guideSkillNote: "برای اینکه همه ایجنت‌ها در تمام پروژه‌ها Laya را بشناسند، یکی از دستورات زیر را بزنید:",
    guideOfflineTitle: "۶. مدل‌های آفلاین، زبان فارسی و نکات مهم",
    states: {
      running: "روشن و آماده",
      starting: "در حال بالا آمدن...",
      stopped: "خاموش",
      error: "خطا",
    },
  },
  en: {
    appTitle: "Laya Gateway",
    appSubtitle: "Desktop Gateway & Local Decision Service Supervisor",
    startBackend: "Start Backend",
    stopBackend: "Stop Backend",
    startingBackend: "Starting...",
    backendStatus: "Backend Status",
    gatewayEndpoint: "Gateway Endpoint (for clients)",
    activeModel: "Default / Loaded Models",
    tabControl: "Control & Logs",
    tabTraffic: "Live Traffic",
    tabGuide: "Usage & Integration Guide",
    kpiClients: "Connected Apps",
    kpiTotal: "Total Requests",
    kpiInFlight: "In-Flight",
    kpiAvgLatency: "Avg Latency / Errors",
    pauseLive: "Pause",
    resumeLive: "Resume",
    connectedAppsTitle: "Connected Applications & Clients",
    showAllClients: "Show All",
    latencyChartTitle: "Recent Request Latency & Status",
    timelineTitle: "Request Timeline",
    inspectorTitle: "Request / Response Inspector (JSON)",
    reqPayload: "Request Payload",
    respPayload: "Response Payload",
    noClients: "No client applications have sent requests yet.",
    noTraffic: "No requests recorded yet.",
    settingsTitle: "Project & Language Settings",
    saved: "Saved",
    projectLang: "Default Project Language",
    deviceLabel: "Compute Device",
    gatewayPort: "Gateway Port (clients connect here)",
    backendPort: "Internal Python Backend Port",
    projectDir: "Laya Project Directory (containing server.py & .venv)",
    pythonPath: "Python Executable Override (blank = auto-detect .venv)",
    multilingualPath: "Local Multilingual Model Path (optional offline dir)",
    englishPath: "Local English Model Path (optional offline dir)",
    typedDecisionsPath: "Typed Decisions Model Path (optional)",
    maxLoaded: "Max Models Kept in RAM",
    apiKey: "Optional API Key (LAYA_API_KEY)",
    autoStartLabel: "Auto-start Python backend on incoming client request",
    preloadLabel: "Preload models on backend startup",
    saveSettings: "Save Settings",
    saveAndRestart: "Save & Restart Backend",
    quickTestTitle: "Quick Gateway Route Test",
    runRouteTest: "Test /route",
    logsTitle: "Live Backend Logs",
    clearLogs: "Clear",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    guideTrayTitle: "1. Status Bar & Auto-Wake Behavior",
    guideAgentTitle: "2. Ready-to-Use Prompt for AI Agents",
    guideAgentNote: "Once the Global Skill is installed, paste this prompt to an agent in your target project:",
    guidePythonTitle: "3. Direct Python Integration (LayaClient)",
    guideCurlTitle: "4. Quick Terminal Test (curl) & Endpoints",
    guideSkillTitle: "5. Install Global Skill (laya-decision-api)",
    guideSkillNote: "Run once so agents across all repositories discover Laya automatically:",
    guideOfflineTitle: "6. Offline Models, Persian Routing & Tips",
    states: {
      running: "Running",
      starting: "Starting...",
      stopped: "Stopped",
      error: "Error",
    },
  },
};

const ENDPOINTS = [
  "GET /gateway/status",
  "GET /health",
  "GET /models",
  "POST /route",
  "POST /predict",
  "POST /predict/batch",
  "POST /decide",
];

let uiLang = "fa";
let currentStatus = { state: "stopped", gateway_port: 8100 };
let latestTraffic = { events: [], clients: [], total_requests: 0, error_requests: 0, active_in_flight: 0 };
let selectedClientFilter = null;
let selectedEventId = null;
let trafficPaused = false;

const CLIENT_PALETTE = ["#3b82f6", "#22c55e", "#f59e0b", "#ec4899", "#a855f7", "#06b6d4"];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function clientColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return CLIENT_PALETTE[hash % CLIENT_PALETTE.length];
}

function formatTime(ms) {
  if (!ms) return "-";
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function renderTraffic(snap) {
  latestTraffic = snap || { events: [], clients: [], total_requests: 0, error_requests: 0, active_in_flight: 0 };
  const dict = I18N[uiLang];
  const events = latestTraffic.events || [];
  const clients = latestTraffic.clients || [];

  document.getElementById("traffic-tab-count").textContent = String(latestTraffic.total_requests || 0);
  document.getElementById("kpi-clients-count").textContent = String(clients.length);
  document.getElementById("kpi-total-count").textContent = String(latestTraffic.total_requests || 0);
  document.getElementById("kpi-inflight-count").textContent = String(latestTraffic.active_in_flight || 0);

  const avgMs = events.length
    ? Math.round(events.reduce((acc, ev) => acc + (ev.latency_ms || 0), 0) / events.length)
    : 0;
  document.getElementById("kpi-latency-text").textContent = `${avgMs} ms / ${latestTraffic.error_requests || 0}`;

  const pauseBtn = document.getElementById("traffic-pause-btn");
  pauseBtn.textContent = trafficPaused ? dict.resumeLive : dict.pauseLive;

  const filterBadge = document.getElementById("traffic-filter-label");
  if (selectedClientFilter) {
    filterBadge.textContent = selectedClientFilter;
    filterBadge.classList.remove("hidden");
  } else {
    filterBadge.classList.add("hidden");
  }

  // Render connected apps cards
  const clientsGrid = document.getElementById("traffic-clients-grid");
  if (!clients.length) {
    clientsGrid.innerHTML = `<span class="muted-meta">${escapeHtml(dict.noClients)}</span>`;
  } else {
    clientsGrid.innerHTML = clients
      .map((c) => {
        const color = clientColor(c.client_name);
        const isSel = selectedClientFilter === c.client_name ? "selected" : "";
        const modelLabel = c.last_model || "-";
        return `<div class="client-card ${isSel}" data-client="${escapeHtml(c.client_name)}">
          <div class="client-card-head">
            <span><span class="client-dot" style="background:${color}"></span>${escapeHtml(c.client_name)}</span>
            <span class="model-pill" dir="ltr">${escapeHtml(modelLabel)}</span>
          </div>
          <div class="client-meta" dir="ltr">${c.total_requests} req • ${c.avg_latency_ms} ms avg • ${c.error_count} err</div>
        </div>`;
      })
      .join("");

    clientsGrid.querySelectorAll(".client-card").forEach((card) => {
      card.addEventListener("click", () => {
        const name = card.getAttribute("data-client");
        selectedClientFilter = selectedClientFilter === name ? null : name;
        renderTraffic(latestTraffic);
      });
    });
  }

  const filtered = selectedClientFilter
    ? events.filter((e) => e.client_name === selectedClientFilter)
    : events;

  // Render latency bar chart (oldest -> newest on last 28 filtered)
  const sparkEl = document.getElementById("traffic-sparkline");
  const recent = filtered.slice(0, 28).reverse();
  if (!recent.length) {
    sparkEl.innerHTML = `<span class="muted-meta">${escapeHtml(dict.noTraffic)}</span>`;
  } else {
    const maxLat = Math.max(10, ...recent.map((e) => e.latency_ms || 1));
    sparkEl.innerHTML = recent
      .map((ev) => {
        const hPct = Math.max(10, Math.round(((ev.latency_ms || 1) / maxLat) * 100));
        const cls = ev.status >= 500 ? "spark-err" : ev.status >= 400 ? "spark-warn" : "spark-ok";
        const sel = selectedEventId === ev.id ? "selected" : "";
        const title = `${ev.client_name} • ${ev.method} ${ev.path} • ${ev.status} • ${ev.latency_ms}ms`;
        return `<div class="spark-bar ${cls} ${sel}" style="height:${hPct}%" data-ev-id="${ev.id}" title="${escapeHtml(title)}"></div>`;
      })
      .join("");

    sparkEl.querySelectorAll(".spark-bar").forEach((bar) => {
      bar.addEventListener("click", () => {
        selectedEventId = Number(bar.getAttribute("data-ev-id"));
        renderTraffic(latestTraffic);
      });
    });
  }

  // Render timeline rows
  const listEl = document.getElementById("traffic-events-list");
  if (!filtered.length) {
    listEl.innerHTML = `<span class="muted-meta">${escapeHtml(dict.noTraffic)}</span>`;
    document.getElementById("inspector-meta").textContent = "-";
    document.getElementById("inspector-req").textContent = "{}";
    document.getElementById("inspector-resp").textContent = "{}";
    return;
  }

  if (!filtered.some((e) => e.id === selectedEventId)) {
    selectedEventId = filtered[0].id;
  }

  listEl.innerHTML = filtered
    .map((ev) => {
      const color = clientColor(ev.client_name);
      const stCls = ev.status >= 500 ? "status-5xx" : ev.status >= 400 ? "status-4xx" : "status-2xx";
      const selCls = selectedEventId === ev.id ? "selected" : "";
      const modelBadge = ev.model ? `<span class="model-pill">${escapeHtml(ev.model)}</span>` : "";
      return `<div class="event-row ${selCls}" data-ev-id="${ev.id}">
        <div class="event-left" dir="ltr">
          <span class="client-dot" style="background:${color}"></span>
          <strong>${escapeHtml(ev.client_name)}</strong>
          <span>${escapeHtml(ev.method)} ${escapeHtml(ev.path)}</span>
        </div>
        <div class="event-right" dir="ltr">
          ${modelBadge}
          <span class="status-pill ${stCls}">${ev.status}</span>
          <span class="muted-meta">${ev.latency_ms} ms</span>
          <span class="muted-meta">${formatTime(ev.timestamp_ms)}</span>
        </div>
      </div>`;
    })
    .join("");

  listEl.querySelectorAll(".event-row").forEach((row) => {
    row.addEventListener("click", () => {
      selectedEventId = Number(row.getAttribute("data-ev-id"));
      renderTraffic(latestTraffic);
    });
  });

  const activeEv = filtered.find((e) => e.id === selectedEventId) || filtered[0];
  document.getElementById("inspector-meta").textContent =
    `${activeEv.client_name} • ${activeEv.method} ${activeEv.path} • HTTP ${activeEv.status} (${activeEv.latency_ms} ms)`;
  document.getElementById("inspector-req").textContent = activeEv.request_preview || "(empty body)";
  document.getElementById("inspector-resp").textContent = activeEv.response_preview || "(empty body)";
}

function renderGuideContent() {
  const port = currentStatus.gateway_port || 8100;
  const projectDir = document.getElementById("project_dir").value.trim() || "/path/to/laya";
  const baseUrl = `http://127.0.0.1:${port}`;

  const trayItems = uiLang === "fa"
    ? [
        "رنگ دایره نوار بالا: سبز (آماده)، زرد (در حال راه‌اندازی)، خاکستری (خاموش)، قرمز (خطا).",
        "از منوی آیکون بالا با Turn ON/OFF Backend می‌توانید بک‌اند پایتون را دستی روشن یا خاموش کنید.",
        "بستن پنجره برنامه گیت‌وی را نمی‌بندد و آن را در نوار بالا نگه می‌دارد؛ برای خروج کامل Quit Laya Gateway را بزنید.",
        "اگر تیک Auto-start روشن باشد، حتی در حالت خاموش بودن بک‌اند، اولین درخواست از پروژه‌ها سرور پایتون را خودکار بالا می‌آورد.",
      ]
    : [
        "Status dot colors: Green (ready), Amber (starting), Gray (stopped), Red (error).",
        "Use Turn ON/OFF Backend in the top menu bar / system tray to toggle the Python server manually.",
        "Closing the window hides it to the tray while keeping the gateway alive; choose Quit Laya Gateway to exit completely.",
        "With Auto-start enabled, incoming client requests automatically boot the Python backend if it is stopped.",
      ];

  const tipItems = uiLang === "fa"
    ? [
        "قانون زبان فارسی: برای متون فارسی هرگز model='typed-decisions' ندهید؛ model را خالی (None) بگذارید یا 'multilingual' بفرستید.",
        "حالت آفلاین: فایل‌های rl_agent_config.json، model.safetensors، encoder/config.json و tokenizer/* را در models/multilingual بگذارید و مسیر آن را در تنظیمات وارد کنید.",
        "سوالات سه‌گانه: noul (بله/خیر)، choice (انتخاب از گزینه‌های بسته)، score (امتیازدهی رتبه‌ای از اندیس ۰ به بالا).",
        "اگر روی سیستم VPN یا پروکسی فعال است، در curl حتماً از فلگ --noproxy 127.0.0.1 استفاده کنید.",
      ]
    : [
        "Persian routing rule: never force model='typed-decisions' on non-English text; omit model (None) or pass 'multilingual'.",
        "Offline mode: place model.safetensors, rl_agent_config.json, encoder/config.json, and tokenizer/* in models/multilingual and set its path in Settings.",
        "Question types: noul (yes/no), choice (single-select map/list), score (ordered rubric starting at index 0).",
        "If an HTTP_PROXY/VPN is active in your shell, pass --noproxy 127.0.0.1 to curl.",
      ];

  document.getElementById("guide-tray-list").innerHTML = trayItems.map((t) => `<li>${t}</li>`).join("");
  document.getElementById("guide-tips-list").innerHTML = tipItems.map((t) => `<li>${t}</li>`).join("");

  document.getElementById("guide-agent-prompt").textContent = uiLang === "fa"
    ? `با استفاده از اسکیل laya-decision-api، سرویس محلی Laya Gateway روی ${baseUrl} را به این پروژه متصل کن. برای ارتباط از LayaClient (الگو در ${projectDir}/laya_client.py) استفاده کن، برای متون فارسی model=None یا "multilingual" بگذار و بر اساس confidence پایین‌تر از 0.70 مسیر Fallback طراحی کن.`
    : `Using the laya-decision-api skill, integrate the local Laya Gateway at ${baseUrl} into this project. Use LayaClient (reference: ${projectDir}/laya_client.py), keep model=None or "multilingual" for Persian text, and add a fallback when confidence < 0.70.`;

  document.getElementById("guide-python-code").textContent = `from laya_client import LayaClient

with LayaClient("${baseUrl}") as client:
    res = client.predict(
        state={"symbol": "شپنا", "text": "گزارش ماهانه رشد فروش ۴۰ درصدی را نشان می‌دهد."},
        questions={
            "sentiment": {
                "type": "choice",
                "instructions": "جهت‌گیری خبر چیست؟",
                "criteria": {"bullish": "مثبت", "bearish": "منفی", "neutral": "خنثی"},
            },
            "is_urgent": {"type": "noul", "instructions": "آیا اثر فوری دارد؟"},
        },
    )
    print(res["routing"]["model"], res["answers"])`;

  document.getElementById("guide-curl-code").textContent = `curl --noproxy 127.0.0.1 -sS -X POST "${baseUrl}/predict" \\
  -H "Content-Type: application/json" \\
  -d '{"state": "رشد شاخص کل بورس", "questions": {"is_positive": {"type": "noul", "instructions": "آیا خبر مثبت است؟"}}}'`;

  document.getElementById("guide-skill-code").textContent = `# macOS / Linux
mkdir -p ~/.gemini/config/skills
cp -R "${projectDir}/.agents/skills/laya-decision-api" ~/.gemini/config/skills/

# Windows (PowerShell)
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\\.gemini\\config\\skills" | Out-Null
Copy-Item -Recurse -Force "${projectDir}\\.agents\\skills\\laya-decision-api" "$env:USERPROFILE\\.gemini\\config\\skills\\laya-decision-api"`;

  document.getElementById("guide-endpoints-list").innerHTML = ENDPOINTS
    .map((ep) => `<span class="endpoint-pill" dir="ltr">${ep}</span>`)
    .join("");
}

function applyI18n() {
  const dict = I18N[uiLang];
  document.documentElement.lang = uiLang;
  document.documentElement.dir = uiLang === "fa" ? "rtl" : "ltr";
  document.getElementById("lang-toggle-btn").textContent = uiLang === "fa" ? "EN" : "فا";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  renderStatus(currentStatus);
  renderGuideContent();
  renderTraffic(latestTraffic);
}

function renderStatus(status) {
  currentStatus = status;
  const dict = I18N[uiLang];
  const state = status.state || "stopped";

  const dot = document.getElementById("status-dot");
  dot.className = `dot dot-${state}`;

  const stateEl = document.getElementById("backend-state-text");
  stateEl.textContent = status.pid
    ? `${dict.states[state] || state} (PID ${status.pid})`
    : dict.states[state] || state;

  document.getElementById("gateway-url-text").textContent = `http://127.0.0.1:${status.gateway_port}`;

  const loadedList = Array.isArray(status.loaded_models) && status.loaded_models.length
    ? status.loaded_models.join(", ")
    : "none";
  document.getElementById("loaded-models-text").textContent = `${status.default_model || "auto"} / ${loadedList}`;

  const toggleBtn = document.getElementById("toggle-backend-btn");
  if (state === "running") {
    toggleBtn.textContent = dict.stopBackend;
    toggleBtn.className = "btn btn-danger";
    toggleBtn.disabled = false;
  } else if (state === "starting") {
    toggleBtn.textContent = dict.startingBackend;
    toggleBtn.className = "btn btn-secondary";
    toggleBtn.disabled = true;
  } else {
    toggleBtn.textContent = dict.startBackend;
    toggleBtn.className = "btn btn-primary";
    toggleBtn.disabled = false;
  }
}

function fillForm(cfg) {
  document.getElementById("project_lang").value = cfg.project_lang || "auto";
  document.getElementById("device").value = cfg.device || "";
  document.getElementById("gateway_port").value = cfg.gateway_port ?? 8100;
  document.getElementById("backend_port").value = cfg.backend_port ?? 8101;
  document.getElementById("project_dir").value = cfg.project_dir || "";
  document.getElementById("python_path").value = cfg.python_path || "";
  document.getElementById("multilingual_model_path").value = cfg.multilingual_model_path || "";
  document.getElementById("english_model_path").value = cfg.english_model_path || "";
  document.getElementById("typed_decisions_model_path").value = cfg.typed_decisions_model_path || "";
  document.getElementById("max_loaded").value = cfg.max_loaded ?? 2;
  document.getElementById("api_key").value = cfg.api_key || "";
  document.getElementById("auto_start_on_request").checked = Boolean(cfg.auto_start_on_request);
  document.getElementById("preload").checked = Boolean(cfg.preload);
  renderGuideContent();
}

function collectConfig() {
  const emptyToNull = (val) => (val && val.trim() ? val.trim() : null);
  return {
    project_lang: document.getElementById("project_lang").value,
    device: emptyToNull(document.getElementById("device").value),
    gateway_port: Number(document.getElementById("gateway_port").value),
    backend_port: Number(document.getElementById("backend_port").value),
    project_dir: document.getElementById("project_dir").value.trim(),
    python_path: emptyToNull(document.getElementById("python_path").value),
    multilingual_model_path: emptyToNull(document.getElementById("multilingual_model_path").value),
    english_model_path: emptyToNull(document.getElementById("english_model_path").value),
    typed_decisions_model_path: emptyToNull(document.getElementById("typed_decisions_model_path").value),
    max_loaded: Number(document.getElementById("max_loaded").value),
    api_key: emptyToNull(document.getElementById("api_key").value),
    auto_start_on_request: document.getElementById("auto_start_on_request").checked,
    preload: document.getElementById("preload").checked,
  };
}

async function refreshAll() {
  if (!invoke) return;
  try {
    const prevPort = currentStatus.gateway_port;
    const calls = [invoke("get_status"), invoke("get_logs")];
    if (!trafficPaused) {
      calls.push(invoke("get_traffic"));
    }
    const [status, logs, traffic] = await Promise.all(calls);
    renderStatus(status);
    if (status.gateway_port !== prevPort) {
      renderGuideContent();
    }
    const logsBox = document.getElementById("logs-box");
    const wasAtBottom = logsBox.scrollTop + logsBox.clientHeight >= logsBox.scrollHeight - 20;
    logsBox.textContent = (logs || []).join("\n");
    if (wasAtBottom) logsBox.scrollTop = logsBox.scrollHeight;
    if (traffic && !trafficPaused) {
      renderTraffic(traffic);
    }
  } catch (err) {
    console.error("Refresh failed:", err);
  }
}

async function saveConfig(restartBackend = false) {
  if (!invoke) return;
  const payload = collectConfig();
  await invoke("save_config", { config: payload });
  renderGuideContent();
  const badge = document.getElementById("save-badge");
  badge.classList.remove("hidden");
  setTimeout(() => badge.classList.add("hidden"), 2000);
  if (restartBackend) {
    await invoke("restart_backend");
  }
  await refreshAll();
}

function switchTab(tab) {
  document.getElementById("view-control").classList.toggle("hidden", tab !== "control");
  document.getElementById("view-traffic").classList.toggle("hidden", tab !== "traffic");
  document.getElementById("view-guide").classList.toggle("hidden", tab !== "guide");
  document.getElementById("tab-control-btn").classList.toggle("active", tab === "control");
  document.getElementById("tab-traffic-btn").classList.toggle("active", tab === "traffic");
  document.getElementById("tab-guide-btn").classList.toggle("active", tab === "guide");
}

window.addEventListener("DOMContentLoaded", async () => {
  applyI18n();
  if (invoke) {
    const cfg = await invoke("get_config");
    fillForm(cfg);
    await refreshAll();
    setInterval(refreshAll, 1500);
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
  });

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy-target");
      const text = document.getElementById(targetId)?.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = I18N[uiLang].copiedBtn;
        setTimeout(() => {
          btn.textContent = I18N[uiLang].copyBtn;
        }, 1500);
      } catch (err) {
        console.error("Clipboard copy failed:", err);
      }
    });
  });

  document.getElementById("lang-toggle-btn").addEventListener("click", () => {
    uiLang = uiLang === "fa" ? "en" : "fa";
    applyI18n();
  });

  document.getElementById("toggle-backend-btn").addEventListener("click", async () => {
    if (!invoke) return;
    await invoke("toggle_backend");
    await refreshAll();
  });

  document.getElementById("settings-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    await saveConfig(false);
  });

  document.getElementById("save-restart-btn").addEventListener("click", async () => {
    await saveConfig(true);
  });

  document.getElementById("clear-logs-btn").addEventListener("click", async () => {
    if (!invoke) return;
    await invoke("clear_logs");
    document.getElementById("logs-box").textContent = "";
  });

  document.getElementById("traffic-pause-btn").addEventListener("click", () => {
    trafficPaused = !trafficPaused;
    renderTraffic(latestTraffic);
    if (!trafficPaused) refreshAll();
  });

  document.getElementById("traffic-clear-btn").addEventListener("click", async () => {
    if (!invoke) return;
    await invoke("clear_traffic");
    selectedClientFilter = null;
    selectedEventId = null;
    renderTraffic({ events: [], clients: [], total_requests: 0, error_requests: 0, active_in_flight: 0 });
  });

  document.getElementById("traffic-filter-all-btn").addEventListener("click", () => {
    selectedClientFilter = null;
    renderTraffic(latestTraffic);
  });

  document.getElementById("test-route-btn").addEventListener("click", async () => {
    const outEl = document.getElementById("test-output");
    const text = document.getElementById("test-input").value.trim();
    if (!text) return;
    outEl.textContent = "Routing...";
    try {
      const port = currentStatus.gateway_port || 8100;
      const apiKey = document.getElementById("api_key").value.trim();
      const headers = {
        "Content-Type": "application/json",
        "X-Client-Name": "gateway-ui",
      };
      if (apiKey) headers["X-API-Key"] = apiKey;
      const resp = await fetch(`http://127.0.0.1:${port}/route`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          state: text,
          questions: {
            is_positive: { type: "noul", instructions: "آیا متن مثبت است؟" },
          },
        }),
      });
      const data = await resp.json();
      outEl.textContent = JSON.stringify(data, null, 2);
    } catch (err) {
      outEl.textContent = String(err);
    }
  });
});
