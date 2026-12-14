(() => {
  const I18N = {
    fa: {
      appTitle: 'Laya Gateway',
      startBackend: 'شروع',
      stopBackend: 'توقف',
      startingBackend: 'در حال شروع...',
      backendLabel: 'بک‌اند:',
      modelLabel: 'مدل‌ها:',
      setupTitle: 'محیط پایتون Laya آماده نیست',
      setupBtn: 'راه‌اندازی خودکار',
      settingUpBtn: 'در حال راه‌اندازی...',
      setupDesc: 'وابستگی‌های ایزوله Laya با یک کلیک نصب می‌شوند.',
      tabPlayground: 'آزمایشگاه',
      tabTraffic: 'ترافیک',
      tabConnect: 'اتصال',
      tabSettings: 'تنظیمات',
      playgroundTitle: 'تست سریع تصمیم‌گیری',
      playgroundHint: 'تشخیص خودکار فارسی و انگلیسی',
      presetUrgency: 'فوریت',
      presetSentiment: 'احساسات',
      presetSeverity: 'شدت باگ',
      presetPersian: 'متن فارسی',
      presetCustom: 'سفارشی',
      customTypeLabel: 'نوع',
      customInstLabel: 'سوال',
      customCriteriaLabel: 'گزینه‌ها / معیار (با کاما جدا کنید)',
      runRouteTest: 'تست مسیر',
      runPredictTest: 'اجرای پیش‌بینی',
      rawJsonLabel: 'JSON خام',
      logsTitle: 'لاگ بک‌اند و گیت‌وی',
      clearLogs: 'پاک کردن',
      kpiTotal: 'درخواست',
      kpiClients: 'کلاینت',
      kpiAvg: 'میانگین',
      kpiErr: 'خطا',
      pauseLive: 'توقف موقت',
      resumeLive: 'ادامه زنده',
      exportJson: 'خروجی',
      respPayload: 'Response',
      reqPayload: 'Request',
      copyBtn: 'کپی',
      copiedBtn: 'کپی شد',
      copiedUrlToast: 'آدرس گیت‌وی کپی شد.',
      copiedPayloadToast: 'کپی شد.',
      connectPromptTitle: '۱. اتصال خودکار پروژه با ایجنت',
      sendPromptBtn: 'ارسال به چت',
      connectPromptNote: 'پروژه هدف را باز کنید و این پرامپت را بفرستید؛ Laya Gateway همیشه روی پورت 8100 آماده است.',
      guidePythonTitle: '۲. اتصال پایتون (LayaClient)',
      guideCurlTitle: '۳. تست ترمینال (با بایپس پروکسی)',
      guideMcpTitle: '۴. ابزارهای بومی MCP',
      essentialsTitle: 'تنظیمات اصلی',
      sharedNote: 'مشترک با اپ دسکتاپ',
      projectLang: 'زبان پیش‌فرض',
      deviceLabel: 'سخت‌افزار پردازش',
      autoStartLabel: 'بیدارسازی خودکار بک‌اند با اولین درخواست',
      preloadLabel: 'پیش‌بارگذاری مدل‌ها در شروع',
      runtimeDiagTitle: 'وضعیت محیط اجرا و مدل‌ها',
      advancedTitle: 'تنظیمات پیشرفته و مسیرهای آفلاین',
      gatewayPort: 'پورت گیت‌وی',
      backendPort: 'پورت بک‌اند',
      projectDir: 'پوشه سرور (محل server.py)',
      pythonPath: 'مسیر سفارشی Python',
      multilingualPath: 'مسیر آفلاین مدل چندزبانه',
      englishPath: 'مسیر آفلاین مدل انگلیسی',
      typedDecisionsPath: 'مسیر آفلاین Typed-Decisions',
      maxLoaded: 'حداکثر مدل در رم',
      apiKey: 'کلید API (LAYA_API_KEY)',
      clearApiKeyLabel: 'حذف کلید API ذخیره‌شده',
      saveSettings: 'ذخیره تنظیمات',
      saveAndRestart: 'ذخیره و ری‌استارت',
      savedToast: 'تنظیمات ذخیره شد.',
      setupDoneToast: 'محیط پایتون Laya آماده شد.',
      exportedToast: 'فایل ترافیک JSON ذخیره شد.',
      promptSentToast: 'پرامپت به چت ارسال شد.',
      emptyInputErr: 'لطفاً متن یا JSON ورودی را وارد کنید.',
      noClients: 'هنوز کلاینتی متصل نشده است.',
      noTraffic: 'هنوز ترافیکی ثبت نشده است.',
      allClients: 'همه',
      modeAttached: 'متصل',
      modeEmbedded: 'داخلی',
      modeStopped: 'متوقف',
      dryRunNote: 'فقط تست روتینگ (بدون بارگذاری وزن مدل)',
      scriptLabel: 'اسکریپت تشخیص‌داده‌شده',
      modelSelectedLabel: 'مدل انتخابی',
      escalateBadge: 'نیاز به ارجاع (< 0.70)',
      callingLabel: 'در حال اجرا...',
      states: {
        running: 'آماده',
        starting: 'در حال بالا آمدن...',
        stopped: 'خاموش',
        error: 'خطا',
      },
      mcpDescs: {
        laya_status: 'وضعیت هیبریدی، بک‌اند، مدل‌ها و ترافیک زنده',
        laya_control: 'روشن/خاموش/ری‌استارت بک‌اند و تنظیم زبان پیش‌فرض',
        laya_route: 'تست مسیر یابی مدل بدون لود وزن‌ها',
        laya_predict: 'پیش‌بینی کالیبره‌شده noul، choice و score',
        laya_decide: 'خروجی ساختاریافته بر اساس JSON Schema',
      },
    },
    en: {
      appTitle: 'Laya Gateway',
      startBackend: 'Start',
      stopBackend: 'Stop',
      startingBackend: 'Starting...',
      backendLabel: 'Backend:',
      modelLabel: 'Models:',
      setupTitle: 'Python runtime not ready',
      setupBtn: 'Setup Runtime',
      settingUpBtn: 'Setting up...',
      setupDesc: 'Install isolated Laya dependencies with one click.',
      tabPlayground: 'Playground',
      tabTraffic: 'Traffic',
      tabConnect: 'Connect',
      tabSettings: 'Settings',
      playgroundTitle: 'Decision Playground',
      playgroundHint: 'Auto-routes English & Persian',
      presetUrgency: 'Urgency',
      presetSentiment: 'Sentiment',
      presetSeverity: 'Severity',
      presetPersian: 'Persian',
      presetCustom: 'Custom',
      customTypeLabel: 'Type',
      customInstLabel: 'Question',
      customCriteriaLabel: 'Options / Rubric (comma-separated)',
      runRouteTest: 'Dry-Run Route',
      runPredictTest: 'Run Predict',
      rawJsonLabel: 'Raw JSON',
      logsTitle: 'Backend & Gateway Logs',
      clearLogs: 'Clear',
      kpiTotal: 'req',
      kpiClients: 'clients',
      kpiAvg: 'avg',
      kpiErr: 'err',
      pauseLive: 'Pause',
      resumeLive: 'Resume',
      exportJson: 'Export',
      respPayload: 'Response',
      reqPayload: 'Request',
      copyBtn: 'Copy',
      copiedBtn: 'Copied',
      copiedUrlToast: 'Gateway URL copied.',
      copiedPayloadToast: 'Copied to clipboard.',
      connectPromptTitle: '1. Connect Any Project via Agent',
      sendPromptBtn: 'Send to Chat',
      connectPromptNote: 'Open your target project and send this prompt — Laya Gateway listens globally on port 8100.',
      guidePythonTitle: '2. Python SDK (LayaClient)',
      guideCurlTitle: '3. Terminal Test (Proxy-Safe)',
      guideMcpTitle: '4. Native MCP Tools',
      essentialsTitle: 'Essentials',
      sharedNote: 'Synced with Desktop App',
      projectLang: 'Default Language',
      deviceLabel: 'Compute Device',
      autoStartLabel: 'Auto-start backend on incoming request',
      preloadLabel: 'Preload models on startup',
      runtimeDiagTitle: 'Runtime & Models',
      advancedTitle: 'Advanced & Offline Paths',
      gatewayPort: 'Gateway Port',
      backendPort: 'Backend Port',
      projectDir: 'Server Directory (server.py)',
      pythonPath: 'Python Executable Override',
      multilingualPath: 'Offline Multilingual Model',
      englishPath: 'Offline English Model',
      typedDecisionsPath: 'Offline Typed-Decisions',
      maxLoaded: 'Max Models in RAM',
      apiKey: 'API Key (LAYA_API_KEY)',
      clearApiKeyLabel: 'Clear saved API key',
      saveSettings: 'Save Settings',
      saveAndRestart: 'Save & Restart',
      savedToast: 'Settings saved.',
      setupDoneToast: 'Laya Python runtime is ready.',
      exportedToast: 'Traffic JSON exported.',
      promptSentToast: 'Prompt sent to chat.',
      emptyInputErr: 'Enter text or JSON input first.',
      noClients: 'No clients yet.',
      noTraffic: 'No traffic recorded yet.',
      allClients: 'All',
      modeAttached: 'Attached',
      modeEmbedded: 'Embedded',
      modeStopped: 'Stopped',
      dryRunNote: 'Routing dry-run only — model weights not invoked',
      scriptLabel: 'Detected script',
      modelSelectedLabel: 'Selected model',
      escalateBadge: 'Escalate (< 0.70)',
      callingLabel: 'Running...',
      states: {
        running: 'Running',
        starting: 'Starting...',
        stopped: 'Stopped',
        error: 'Error',
      },
      mcpDescs: {
        laya_status: 'Inspect hybrid mode, Python backend, models & traffic',
        laya_control: 'Start, stop, restart backend or set default language',
        laya_route: 'Dry-run script & model routing without loading weights',
        laya_predict: 'Calibrated noul (yes/no), choice, and score questions',
        laya_decide: 'JSON Schema structured decision extraction',
      },
    },
  };

  const PRESETS = {
    urgency: {
      state:
        'Production payment webhook has been returning HTTP 502 timeouts for 12% of checkout requests over the past 8 minutes.',
      questions: {
        is_urgent: {
          type: 'noul',
          instructions: 'Does this require immediate engineering escalation?',
        },
        customer_impact: {
          type: 'noul',
          instructions: 'Is this actively impacting paying users?',
        },
      },
    },
    sentiment: {
      state:
        'The onboarding flow felt super fast and clear, though exporting large CSV reports took slightly longer than expected.',
      questions: {
        sentiment: {
          type: 'choice',
          instructions: 'What is the overall customer sentiment?',
          criteria: {
            positive: 'Mostly satisfied and appreciative',
            mixed: 'Positive feedback with minor friction',
            negative: 'Frustrated or dissatisfied',
          },
        },
        satisfaction: {
          type: 'score',
          instructions: 'Rate overall customer satisfaction',
          criteria: ['Frustrated', 'Neutral', 'Satisfied', 'Delighted'],
        },
      },
    },
    severity: {
      state:
        'Memory leak suspected in nightly report worker; RSS grows 40MB per job but worker recycles cleanly every 6 hours.',
      questions: {
        severity: {
          type: 'choice',
          instructions: 'Which incident severity tier fits best?',
          criteria: {
            sev1: 'Outage or data loss',
            sev2: 'Degraded customer feature',
            sev3: 'Low-impact background bug',
          },
        },
        needs_hotfix: {
          type: 'noul',
          instructions: 'Does this require an out-of-band hotfix?',
        },
      },
    },
    persian: {
      state:
        'کاربر گزارش داده که پس از پرداخت موفق، فاکتور در پنل نمایش داده نمی‌شود و خطای ۵۰۴ دریافت می‌کند.',
      questions: {
        is_urgent: {
          type: 'noul',
          instructions: 'آیا این گزارش نیاز به پیگیری فوری فنی دارد؟',
        },
        owner_team: {
          type: 'choice',
          instructions: 'کدام تیم باید موضوع را بررسی کند؟',
          criteria: {
            billing: 'پرداخت و صدور فاکتور',
            backend: 'گیت‌وی و خطای سرور',
            frontend: 'نمایش پنل کاربری',
          },
        },
      },
    },
  };

  const MCP_TOOLS = ['laya_status', 'laya_control', 'laya_route', 'laya_predict', 'laya_decide'];
  const CLIENT_PALETTE = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#a855f7', '#06b6d4'];

  let uiLang = navigator.language?.toLowerCase().startsWith('fa') ? 'fa' : 'en';
  let langSyncedFromPrefs = false;
  let currentSnap = {
    mode: 'stopped',
    owner: 'antigravity-plugin',
    gateway_port: 8100,
    status: { state: 'stopped', gateway_port: 8100 },
    traffic: { events: [], clients: [], total_requests: 0, error_requests: 0, active_in_flight: 0 },
    logs: [],
    environment: null,
  };
  let configLoaded = false;
  let formDirty = false;
  let selectedClientFilter = null;
  let selectedEventId = null;
  let inspectorView = 'resp';
  let trafficPaused = false;
  let lastTrafficRenderKey = '';
  let activePreset = 'urgency';
  let lastTabTitle = '';
  let toastTimer = null;
  let lastAutoOpenedErrorState = false;

  const sidecarFetch = window.sidecar?.fetch ? window.sidecar.fetch.bind(window.sidecar) : fetch;

  async function apiGet(path) {
    const res = await sidecarFetch(path, { method: 'GET' });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return res.json();
  }

  async function apiPost(path, payload = {}) {
    const res = await sidecarFetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const txt = await res.text();
      let msg = txt || `${path}: ${res.status}`;
      try {
        const parsed = JSON.parse(txt);
        if (parsed.error || parsed.detail) msg = parsed.error || parsed.detail;
      } catch {
        // Keep raw error text.
      }
      throw new Error(msg);
    }
    return res.json();
  }

  function showToast(message, variant = 'ok') {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.className = `toast toast-${variant}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 3000);
  }

  function syncThemeScheme() {
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;color:var(--background, #f7f7f8)';
    document.documentElement.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    const nums = (c.match(/[\d.]+/g) || []).map(Number);
    if (nums.length < 3) return;
    const scale = c.startsWith('color(') ? 1 : 255;
    const [r, g, b] = nums.slice(0, 3).map((v) => v / scale);
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    document.documentElement.dataset.theme = lum < 0.5 ? 'dark' : 'light';
  }
  syncThemeScheme();
  new MutationObserver(syncThemeScheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['style'],
  });

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clientColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    }
    return CLIENT_PALETTE[hash % CLIENT_PALETTE.length];
  }

  function formatTime(ms) {
    if (!ms) return '-';
    return new Date(ms).toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  function formatJsonPreview(raw) {
    if (!raw) return '{}';
    if (typeof raw !== 'string') return JSON.stringify(raw, null, 2);
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }

  async function copyToClipboard(text, okMessage) {
    await navigator.clipboard.writeText(text);
    if (okMessage) showToast(okMessage, 'ok');
  }

  function syncTabTitle(snap) {
    const state = snap?.status?.state || 'stopped';
    const modeTag = snap?.mode === 'attached' ? 'Attached' : 'Embedded';
    const label = state === 'running' ? `Laya Gateway · Ready (${modeTag})` : `Laya Gateway · ${state}`;
    if (label !== lastTabTitle) {
      lastTabTitle = label;
      window.sidecar?.ui?.setTabTitle?.(label);
    }
  }

  function renderEnvironment(env) {
    const setupCard = document.getElementById('setup-card');
    const setupDesc = document.getElementById('setup-desc');
    const pillsEl = document.getElementById('env-pills');
    const dict = I18N[uiLang];

    if (!env) {
      setupCard.classList.add('hidden');
      pillsEl.innerHTML = '';
      return;
    }

    const pills = [
      { ok: env.server_py_exists, label: env.server_py_exists ? 'server.py: OK' : 'server.py: missing' },
      {
        ok: env.packages_ready,
        label: env.packages_ready
          ? 'Python deps: OK'
          : `Missing: ${(env.missing_packages || []).join(', ')}`,
      },
      { ok: Boolean(env.uv_path), label: env.uv_path ? 'uv: detected' : 'venv/pip fallback' },
      { ok: true, label: env.hardware_hint || 'CPU' },
    ];
    if (Array.isArray(env.cached_models) && env.cached_models.length) {
      pills.push({ ok: true, label: `Cached: ${env.cached_models.join(', ')}` });
    }

    pillsEl.innerHTML = pills
      .map(
        (p) =>
          `<span class="env-pill ${p.ok ? 'env-pill-ok' : 'env-pill-warn'}" dir="ltr">${escapeHtml(p.label)}</span>`,
      )
      .join('');

    const setupBtn = document.getElementById('setup-runtime-btn');
    const settingsSetupBtn = document.getElementById('settings-setup-btn');
    const busy = Boolean(env.setup_in_progress);

    if (setupBtn) {
      setupBtn.disabled = busy;
      setupBtn.textContent = busy ? dict.settingUpBtn : dict.setupBtn;
    }
    if (settingsSetupBtn) {
      settingsSetupBtn.disabled = busy;
      settingsSetupBtn.textContent = busy ? dict.settingUpBtn : dict.setupBtn;
    }

    if (env.ready) {
      setupCard.classList.add('hidden');
    } else {
      setupCard.classList.remove('hidden');
      if (Array.isArray(env.missing_packages) && env.missing_packages.length) {
        setupDesc.textContent = `${dict.setupDesc} (${env.missing_packages.join(', ')})`;
      } else {
        setupDesc.textContent = dict.setupDesc;
      }
    }
  }

  function renderStatus(snap) {
    currentSnap = snap;
    const dict = I18N[uiLang];
    const status = snap.status || { state: 'stopped', gateway_port: snap.gateway_port || 8100 };
    const state = status.state || 'stopped';
    const port = status.gateway_port || snap.gateway_port || 8100;

    document.getElementById('status-dot').className = `live-dot dot-${state}`;

    const modeBadge = document.getElementById('hybrid-mode-badge');
    if (snap.mode === 'attached') {
      modeBadge.textContent = dict.modeAttached;
      modeBadge.className = 'mode-chip attached';
    } else if (snap.mode === 'embedded') {
      modeBadge.textContent = dict.modeEmbedded;
      modeBadge.className = 'mode-chip embedded';
    } else {
      modeBadge.textContent = dict.modeStopped;
      modeBadge.className = 'mode-chip';
    }

    document.getElementById('gateway-port-pill').textContent = `:${port}`;
    document.getElementById('copy-url-btn').title = `http://127.0.0.1:${port}`;
    document.getElementById('endpoint-meta-url').textContent = `http://127.0.0.1:${port}`;

    const stateEl = document.getElementById('backend-state-text');
    stateEl.textContent = status.pid
      ? `${dict.states[state] || state} (${status.pid})`
      : dict.states[state] || state;
    stateEl.title = status.last_error || '';

    const loadedList =
      Array.isArray(status.loaded_models) && status.loaded_models.length
        ? status.loaded_models.join(', ')
        : 'none';
    document.getElementById('loaded-models-text').textContent =
      `${status.default_model || 'auto'} / ${loadedList}`;

    const toggleBtn = document.getElementById('toggle-backend-btn');
    if (state === 'running') {
      toggleBtn.textContent = dict.stopBackend;
      toggleBtn.className = 'primary-btn sm danger';
      toggleBtn.disabled = false;
    } else if (state === 'starting') {
      toggleBtn.textContent = dict.startingBackend;
      toggleBtn.className = 'ghost-btn sm';
      toggleBtn.disabled = true;
    } else {
      toggleBtn.textContent = dict.startBackend;
      toggleBtn.className = 'primary-btn sm';
      toggleBtn.disabled = false;
    }

    if (state === 'error' && !lastAutoOpenedErrorState) {
      document.getElementById('logs-details').open = true;
      lastAutoOpenedErrorState = true;
    } else if (state !== 'error') {
      lastAutoOpenedErrorState = false;
    }

    renderEnvironment(snap.environment);
    syncTabTitle(snap);
  }

  function renderInspector(filtered) {
    const card = document.getElementById('inspector-card');
    if (!filtered.length) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');

    const activeEv = filtered.find((e) => e.id === selectedEventId) || filtered[0];
    document.getElementById('inspector-meta').textContent =
      `${activeEv.client_name} · ${activeEv.method} ${activeEv.path} · ${activeEv.status} · ${activeEv.latency_ms}ms`;

    document.getElementById('insp-tab-resp').classList.toggle('active', inspectorView === 'resp');
    document.getElementById('insp-tab-req').classList.toggle('active', inspectorView === 'req');

    const rawPayload =
      inspectorView === 'req' ? activeEv.request_preview : activeEv.response_preview;
    document.getElementById('inspector-body').textContent = rawPayload
      ? formatJsonPreview(rawPayload)
      : '(empty)';
  }

  function renderTraffic(snap) {
    const t = snap || {
      events: [],
      clients: [],
      total_requests: 0,
      error_requests: 0,
      active_in_flight: 0,
    };
    const dict = I18N[uiLang];
    const totalCount = Number(t.total_requests || 0);
    const events = t.events || [];
    const clients = t.clients || [];
    const latestId = events[0]?.id ?? 0;
    const renderKey = [
      uiLang,
      totalCount,
      t.error_requests || 0,
      clients.length,
      events.length,
      latestId,
      selectedClientFilter || '',
      selectedEventId || '',
      inspectorView,
      trafficPaused ? '1' : '0',
    ].join('|');
    if (renderKey === lastTrafficRenderKey) {
      return;
    }
    lastTrafficRenderKey = renderKey;

    document.getElementById('traffic-tab-count').textContent = totalCount > 0 ? String(totalCount) : '';
    document.getElementById('kpi-total-count').textContent = String(totalCount);
    document.getElementById('kpi-clients-count').textContent = String(clients.length);
    document.getElementById('kpi-error-count').textContent = String(t.error_requests || 0);

    const avgMs = events.length
      ? Math.round(events.reduce((acc, ev) => acc + (ev.latency_ms || 0), 0) / events.length)
      : 0;
    document.getElementById('kpi-latency-text').textContent = `${avgMs} ms`;
    document.getElementById('traffic-pause-btn').textContent = trafficPaused
      ? dict.resumeLive
      : dict.pauseLive;

    const clientsGrid = document.getElementById('traffic-clients-grid');
    if (!clients.length) {
      clientsGrid.innerHTML = `<span class="muted-text sm-text">${escapeHtml(dict.noClients)}</span>`;
    } else {
      const allSelected = selectedClientFilter === null ? 'selected' : '';
      const chipsHtml = [
        `<button type="button" class="client-chip ${allSelected}" data-client="">
          <span>${escapeHtml(dict.allClients)}</span>
          <span class="muted-text">${events.length}</span>
        </button>`,
        ...clients.map((c) => {
          const color = clientColor(c.client_name);
          const isSel = selectedClientFilter === c.client_name ? 'selected' : '';
          return `<button type="button" class="client-chip ${isSel}" data-client="${escapeHtml(c.client_name)}">
            <span class="client-dot" style="background:${color}"></span>
            <span>${escapeHtml(c.client_name)}</span>
            <span class="muted-text">${c.total_requests}</span>
          </button>`;
        }),
      ].join('');
      clientsGrid.innerHTML = chipsHtml;

      clientsGrid.querySelectorAll('.client-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const name = chip.getAttribute('data-client');
          selectedClientFilter = !name || selectedClientFilter === name ? null : name;
          renderTraffic(currentSnap.traffic);
        });
      });
    }

    const filtered = selectedClientFilter
      ? events.filter((e) => e.client_name === selectedClientFilter)
      : events;

    const sparkEl = document.getElementById('traffic-sparkline');
    const recent = filtered.slice(0, 28).reverse();
    if (!recent.length) {
      sparkEl.innerHTML = `<span class="muted-text sm-text">${escapeHtml(dict.noTraffic)}</span>`;
    } else {
      const maxLat = Math.max(10, ...recent.map((e) => e.latency_ms || 1));
      sparkEl.innerHTML = recent
        .map((ev) => {
          const hPct = Math.max(14, Math.round(((ev.latency_ms || 1) / maxLat) * 100));
          const cls = ev.status >= 500 ? 'spark-err' : ev.status >= 400 ? 'spark-warn' : 'spark-ok';
          const sel = selectedEventId === ev.id ? 'selected' : '';
          return `<div class="spark-bar ${cls} ${sel}" style="height:${hPct}%" data-ev-id="${ev.id}" title="${escapeHtml(`${ev.client_name} ${ev.method} ${ev.path} (${ev.status}, ${ev.latency_ms}ms)`)}"></div>`;
        })
        .join('');
      sparkEl.querySelectorAll('.spark-bar').forEach((bar) => {
        bar.addEventListener('click', () => {
          selectedEventId = Number(bar.getAttribute('data-ev-id'));
          renderTraffic(currentSnap.traffic);
        });
      });
    }

    const listEl = document.getElementById('traffic-events-list');
    if (!filtered.length) {
      listEl.innerHTML = `<div class="event-row"><span class="muted-text">${escapeHtml(dict.noTraffic)}</span></div>`;
      renderInspector([]);
      return;
    }

    if (!filtered.some((e) => e.id === selectedEventId)) {
      selectedEventId = filtered[0].id;
    }

    listEl.innerHTML = filtered
      .map((ev) => {
        const color = clientColor(ev.client_name);
        const stCls = ev.status >= 500 ? 'pill-err' : ev.status >= 400 ? 'pill-warn' : 'pill-ok';
        const selCls = selectedEventId === ev.id ? 'selected' : '';
        const modelBadge = ev.model ? `<span class="pill">${escapeHtml(ev.model)}</span>` : '';
        return `<div class="event-row ${selCls}" data-ev-id="${ev.id}">
          <div class="event-left" dir="ltr">
            <span class="client-dot" style="background:${color}"></span>
            <strong>${escapeHtml(ev.client_name)}</strong>
            <span class="event-path muted-text">${escapeHtml(ev.method)} ${escapeHtml(ev.path)}</span>
          </div>
          <div class="event-right" dir="ltr">
            ${modelBadge}
            <span class="pill ${stCls}">${ev.status}</span>
            <span class="muted-text">${ev.latency_ms}ms</span>
            <span class="muted-text">${formatTime(ev.timestamp_ms)}</span>
          </div>
        </div>`;
      })
      .join('');

    listEl.querySelectorAll('.event-row').forEach((row) => {
      row.addEventListener('click', () => {
        selectedEventId = Number(row.getAttribute('data-ev-id'));
        renderTraffic(currentSnap.traffic);
      });
    });

    renderInspector(filtered);
  }

  function renderConnectContent() {
    const port = currentSnap?.status?.gateway_port || currentSnap?.gateway_port || 8100;
    const baseUrl = `http://127.0.0.1:${port}`;
    const dict = I18N[uiLang];

    document.getElementById('guide-agent-prompt').textContent =
      uiLang === 'fa'
        ? `با استفاده از ابزارهای MCP گیت‌وی Laya (laya_route و laya_predict) یا LayaClient روی ${baseUrl}، این پروژه را به Laya متصل کن. برای متون غیرانگلیسی model=None بگذار و برای confidence کمتر از 0.70 مسیر Fallback قرار بده.`
        : `Using the laya-decision-api skill and Laya Gateway at ${baseUrl}, integrate LayaClient into this project. Leave model=None for multilingual/Persian text and route predictions with confidence < 0.70 to a System 2 LLM fallback.`;

    document.getElementById('guide-python-code').textContent = `from laya_client import LayaClient

with LayaClient("${baseUrl}", client_name="my-app") as client:
    res = client.predict(
        state="Customer reported checkout timeout after payment.",
        questions={
            "category": {
                "type": "choice",
                "instructions": "Which team owns this ticket?",
                "criteria": {"billing": "Payments", "infra": "Latency", "ui": "Frontend"},
            },
            "is_urgent": {"type": "noul", "instructions": "Does this require urgent triage?"},
        },
    )
    print(res["routing"]["model"], res["answers"])`;

    document.getElementById('guide-curl-code').textContent = `curl --noproxy '*' -sS -X POST "${baseUrl}/route" \\
  -H "Content-Type: application/json" \\
  -H "X-Client-Name: cli-check" \\
  -d '{"state": "رشد شاخص کل بورس", "questions": {"is_positive": {"type": "noul", "instructions": "Is this positive?"}}}'`;

    document.getElementById('guide-mcp-list').innerHTML = MCP_TOOLS.map(
      (tool) => `<div class="mcp-row">
        <span class="mcp-name" dir="ltr">${tool}</span>
        <span class="muted-text">${escapeHtml(dict.mcpDescs[tool] || '')}</span>
      </div>`,
    ).join('');

    const sendBtn = document.getElementById('send-chat-prompt-btn');
    if (window.sidecar?.conversationId && window.sidecar?.agent?.sendMessage) {
      sendBtn.classList.remove('hidden');
    } else {
      sendBtn.classList.add('hidden');
    }
  }

  function buildPlaygroundQuestions() {
    if (activePreset !== 'custom' && PRESETS[activePreset]) {
      return PRESETS[activePreset].questions;
    }
    const qType = document.getElementById('custom-q-type').value || 'noul';
    const inst =
      document.getElementById('custom-q-inst').value.trim() ||
      'Does this require immediate engineering action?';
    const rawCriteria = document.getElementById('custom-q-criteria').value;
    const options = rawCriteria
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (qType === 'choice') {
      const criteria = {};
      (options.length ? options : ['yes', 'no']).forEach((opt) => {
        criteria[opt] = opt;
      });
      return { custom_choice: { type: 'choice', instructions: inst, criteria } };
    }
    if (qType === 'score') {
      return {
        custom_score: {
          type: 'score',
          instructions: inst,
          criteria: options.length >= 2 ? options : ['low', 'medium', 'high', 'critical'],
        },
      };
    }
    return { custom_noul: { type: 'noul', instructions: inst } };
  }

  function formatAnswerSummary(ans) {
    if (!ans || typeof ans !== 'object') return { value: String(ans ?? '-'), conf: null };
    const conf =
      ans.confidence !== undefined
        ? Number(ans.confidence)
        : ans.answer_confidence !== undefined
          ? Number(ans.answer_confidence)
          : null;

    if (ans.type === 'noul' || ans.noul !== undefined) {
      const p = Number(ans.noul ?? 0);
      return { value: `${p >= 0.5 ? 'YES' : 'NO'} (${p.toFixed(2)})`, conf };
    }
    if (ans.type === 'choice' || ans.choice !== undefined) {
      return { value: String(ans.choice ?? '-'), conf };
    }
    if (ans.type === 'score' || ans.score !== undefined) {
      return { value: `score ${Number(ans.score ?? 0).toFixed(2)}`, conf };
    }
    return { value: JSON.stringify(ans), conf };
  }

  function renderResultCard(res, elapsedMs) {
    const card = document.getElementById('result-card');
    const modelPill = document.getElementById('result-model-pill');
    const latencyPill = document.getElementById('result-latency-pill');
    const reasonEl = document.getElementById('result-reason');
    const answersEl = document.getElementById('result-answers');
    const rawPre = document.getElementById('test-output');
    const dict = I18N[uiLang];

    card.classList.remove('hidden');
    rawPre.textContent = JSON.stringify(res.data ?? res, null, 2);
    latencyPill.textContent = `${elapsedMs} ms`;

    const httpStatus = Number(res.http_status || 200);
    const data = res.data || {};

    if (httpStatus >= 400 || data.error || data.detail) {
      modelPill.className = 'pill pill-err';
      modelPill.textContent = `HTTP ${httpStatus}`;
      reasonEl.textContent = data.detail || data.error || 'Request failed';
      answersEl.innerHTML = '';
      document.getElementById('raw-json-details').open = true;
      return;
    }

    const resultObj = data.result || data;
    const routing = data.routing || resultObj.routing || {};
    modelPill.className = 'pill pill-primary';
    modelPill.textContent = routing.model || 'auto';
    reasonEl.textContent = routing.reason || '';

    const answers = resultObj.answers;
    if (answers && typeof answers === 'object' && Object.keys(answers).length) {
      answersEl.innerHTML = Object.entries(answers)
        .map(([qKey, ans]) => {
          const { value, conf } = formatAnswerSummary(ans);
          const pct = conf !== null ? Math.max(0, Math.min(100, Math.round(conf * 100))) : null;
          const isLow = conf !== null && conf < 0.7;
          const escalatePill = isLow
            ? `<span class="pill pill-warn">${escapeHtml(dict.escalateBadge)}</span>`
            : '';
          const confPill =
            pct !== null ? `<span class="pill ${isLow ? 'pill-warn' : 'pill-ok'}">${pct}%</span>` : '';
          const track =
            pct !== null
              ? `<div class="conf-track"><div class="conf-fill ${isLow ? 'low' : ''}" style="width:${pct}%"></div></div>`
              : '';
          return `<div class="answer-row">
            <div class="answer-top">
              <div><strong>${escapeHtml(qKey)}</strong> <span class="muted-text">·</span> <strong>${escapeHtml(value)}</strong></div>
              <div class="inline-actions">${escalatePill}${confPill}</div>
            </div>
            ${track}
          </div>`;
        })
        .join('');
    } else if (data.routing) {
      const det = routing.detection?.script || 'auto';
      answersEl.innerHTML = `<div class="answer-row">
        <div class="answer-top">
          <span><strong>${escapeHtml(dict.modelSelectedLabel)}:</strong> ${escapeHtml(routing.model || '-')}</span>
          <span class="pill pill-primary">${escapeHtml(dict.scriptLabel)}: ${escapeHtml(det)}</span>
        </div>
        <div class="muted-text sm-text">${escapeHtml(dict.dryRunNote)}</div>
      </div>`;
    } else {
      answersEl.innerHTML = '';
    }
  }

  function applyPreset(name) {
    activePreset = name;
    document.querySelectorAll('.chip-btn[data-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-preset') === name);
    });
    document.getElementById('custom-question-box').classList.toggle('hidden', name !== 'custom');
    if (name !== 'custom' && PRESETS[name]) {
      document.getElementById('test-input').value = PRESETS[name].state;
    }
  }

  function applyI18n() {
    const dict = I18N[uiLang];
    document.documentElement.lang = uiLang;
    document.documentElement.dir = uiLang === 'fa' ? 'rtl' : 'ltr';
    document.getElementById('lang-toggle-btn').textContent = uiLang === 'fa' ? 'EN' : 'فا';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    renderStatus(currentSnap);
    renderTraffic(currentSnap.traffic);
    renderConnectContent();
  }

  function fillForm(cfg) {
    if (!cfg) return;
    document.getElementById('project_lang').value = cfg.project_lang || 'auto';
    document.getElementById('device').value = cfg.device || '';
    document.getElementById('gateway_port').value = cfg.gateway_port ?? 8100;
    document.getElementById('backend_port').value = cfg.backend_port ?? 8101;
    document.getElementById('project_dir').value = cfg.project_dir || '';
    document.getElementById('python_path').value = cfg.python_path || '';
    document.getElementById('multilingual_model_path').value = cfg.multilingual_model_path || '';
    document.getElementById('english_model_path').value = cfg.english_model_path || '';
    document.getElementById('typed_decisions_model_path').value = cfg.typed_decisions_model_path || '';
    document.getElementById('max_loaded').value = cfg.max_loaded ?? 2;

    const apiInput = document.getElementById('api_key');
    apiInput.value = '';
    apiInput.placeholder = cfg.api_key_configured
      ? '•••••••• (configured — leave blank to keep)'
      : 'Leave blank for none';
    document.getElementById('clear-api-key-row').classList.toggle('hidden', !cfg.api_key_configured);
    document.getElementById('clear_api_key').checked = false;

    document.getElementById('auto_start_on_request').checked = Boolean(cfg.auto_start_on_request);
    document.getElementById('preload').checked = Boolean(cfg.preload);
    formDirty = false;
    renderConnectContent();
  }

  function collectConfig() {
    const emptyToNull = (v) => (v && v.trim() ? v.trim() : null);
    return {
      config: {
        project_lang: document.getElementById('project_lang').value,
        device: emptyToNull(document.getElementById('device').value),
        gateway_port: Number(document.getElementById('gateway_port').value),
        backend_port: Number(document.getElementById('backend_port').value),
        project_dir: document.getElementById('project_dir').value.trim(),
        python_path: emptyToNull(document.getElementById('python_path').value),
        multilingual_model_path: emptyToNull(document.getElementById('multilingual_model_path').value),
        english_model_path: emptyToNull(document.getElementById('english_model_path').value),
        typed_decisions_model_path: emptyToNull(
          document.getElementById('typed_decisions_model_path').value,
        ),
        max_loaded: Number(document.getElementById('max_loaded').value),
        api_key: emptyToNull(document.getElementById('api_key').value),
        auto_start_on_request: document.getElementById('auto_start_on_request').checked,
        preload: document.getElementById('preload').checked,
      },
      clear_api_key: document.getElementById('clear_api_key').checked,
    };
  }

  async function refreshAll() {
    try {
      const snap = await apiGet('/api/snapshot');
      if (!langSyncedFromPrefs && (snap.ui_prefs?.lang === 'fa' || snap.ui_prefs?.lang === 'en')) {
        langSyncedFromPrefs = true;
        if (uiLang !== snap.ui_prefs.lang) {
          uiLang = snap.ui_prefs.lang;
          applyI18n();
        }
      }
      renderStatus(snap);
      if (!configLoaded && !formDirty && snap.config) {
        fillForm(snap.config);
        configLoaded = true;
      }
      const logs = snap.logs || [];
      document.getElementById('logs-count-badge').textContent = String(logs.length);
      const logsBox = document.getElementById('logs-box');
      const wasAtBottom = logsBox.scrollTop + logsBox.clientHeight >= logsBox.scrollHeight - 20;
      logsBox.textContent = logs.join('\n');
      if (wasAtBottom) logsBox.scrollTop = logsBox.scrollHeight;

      if (!trafficPaused && snap.traffic) {
        renderTraffic(snap.traffic);
      }
      document.getElementById('loading').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');
    } catch (err) {
      console.error('Snapshot refresh failed:', err);
    }
  }

  async function saveConfig(restartBackend = false) {
    const { config, clear_api_key } = collectConfig();
    try {
      const res = await apiPost('/api/config', { config, clear_api_key, restart: restartBackend });
      if (res.config) fillForm(res.config);
      showToast(I18N[uiLang].savedToast, 'ok');
      await refreshAll();
    } catch (err) {
      showToast(err.message, 'err');
    }
  }

  async function runRuntimeSetup() {
    const setupBtn = document.getElementById('setup-runtime-btn');
    const settingsBtn = document.getElementById('settings-setup-btn');
    [setupBtn, settingsBtn].forEach((b) => {
      if (b) {
        b.disabled = true;
        b.textContent = I18N[uiLang].settingUpBtn;
      }
    });
    try {
      const res = await apiPost('/api/setup', {});
      if (res.config) fillForm(res.config);
      showToast(I18N[uiLang].setupDoneToast, 'ok');
      await refreshAll();
    } catch (err) {
      showToast(err.message, 'err');
    } finally {
      [setupBtn, settingsBtn].forEach((b) => {
        if (b) {
          b.disabled = false;
          b.textContent = I18N[uiLang].setupBtn;
        }
      });
    }
  }

  function switchTab(tab, focusTab = false) {
    document.querySelectorAll('.tab-body').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tab}`);
    });
    document.querySelectorAll('.tab').forEach((btn) => {
      const active = btn.getAttribute('data-tab') === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      btn.setAttribute('tabindex', active ? '0' : '-1');
      if (active && focusTab) btn.focus();
    });
  }

  window.addEventListener('DOMContentLoaded', async () => {
    applyI18n();
    applyPreset('urgency');
    await refreshAll();

    setInterval(() => {
      if (!document.hidden) refreshAll();
    }, 1500);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshAll();
    });

    const tabButtons = [...document.querySelectorAll('.tab')];
    tabButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
      btn.addEventListener('keydown', (e) => {
        const rtlStep = document.documentElement.dir === 'rtl' ? -1 : 1;
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (idx + rtlStep + tabButtons.length) % tabButtons.length;
        else if (e.key === 'ArrowLeft')
          nextIdx = (idx - rtlStep + tabButtons.length) % tabButtons.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabButtons.length - 1;
        if (nextIdx !== -1) {
          e.preventDefault();
          switchTab(tabButtons[nextIdx].getAttribute('data-tab'), true);
        }
      });
    });

    document.getElementById('copy-url-btn').addEventListener('click', async () => {
      const port = currentSnap?.status?.gateway_port || currentSnap?.gateway_port || 8100;
      const url = `http://127.0.0.1:${port}`;
      try {
        await copyToClipboard(url, I18N[uiLang].copiedUrlToast);
      } catch (err) {
        showToast(String(err), 'err');
      }
    });

    document.getElementById('lang-toggle-btn').addEventListener('click', async () => {
      uiLang = uiLang === 'fa' ? 'en' : 'fa';
      langSyncedFromPrefs = true;
      applyI18n();
      try {
        await apiPost('/api/ui-prefs', { lang: uiLang });
      } catch {
        // Non-fatal if prefs write fails.
      }
    });

    document.getElementById('setup-runtime-btn').addEventListener('click', runRuntimeSetup);
    document.getElementById('settings-setup-btn').addEventListener('click', runRuntimeSetup);

    document.getElementById('toggle-backend-btn').addEventListener('click', async () => {
      const btn = document.getElementById('toggle-backend-btn');
      btn.disabled = true;
      try {
        await apiPost('/api/control', { action: 'toggle' });
        await refreshAll();
      } catch (err) {
        showToast(err.message, 'err');
      } finally {
        btn.disabled = false;
      }
    });

    document.querySelectorAll('.chip-btn[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-preset')));
    });

    document.getElementById('custom-q-type').addEventListener('change', (e) => {
      document
        .getElementById('custom-criteria-wrap')
        .classList.toggle('hidden', e.target.value === 'noul');
    });

    const runPlaygroundTest = async (endpoint) => {
      const text = document.getElementById('test-input').value.trim();
      if (!text) {
        showToast(I18N[uiLang].emptyInputErr, 'err');
        return;
      }
      const routeBtn = document.getElementById('test-route-btn');
      const predBtn = document.getElementById('test-predict-btn');
      routeBtn.disabled = true;
      predBtn.disabled = true;
      document.getElementById('result-card').classList.remove('hidden');
      document.getElementById('result-latency-pill').textContent = I18N[uiLang].callingLabel;

      const t0 = performance.now();
      try {
        const res = await apiPost(endpoint, {
          state: text,
          questions: buildPlaygroundQuestions(),
        });
        const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
        renderResultCard(res, elapsedMs);
        await refreshAll();
      } catch (err) {
        const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
        renderResultCard({ http_status: 500, data: { error: err.message } }, elapsedMs);
        showToast(err.message, 'err');
      } finally {
        routeBtn.disabled = false;
        predBtn.disabled = false;
      }
    };

    document
      .getElementById('test-route-btn')
      .addEventListener('click', () => runPlaygroundTest('/api/test-route'));
    document
      .getElementById('test-predict-btn')
      .addEventListener('click', () => runPlaygroundTest('/api/test-predict'));
    document.getElementById('test-input').addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        runPlaygroundTest('/api/test-predict');
      }
    });

    document.getElementById('clear-logs-btn').addEventListener('click', async () => {
      await apiPost('/api/logs/clear', {});
      document.getElementById('logs-box').textContent = '';
      document.getElementById('logs-count-badge').textContent = '0';
    });

    document.getElementById('traffic-pause-btn').addEventListener('click', () => {
      trafficPaused = !trafficPaused;
      renderTraffic(currentSnap.traffic);
      if (!trafficPaused) refreshAll();
    });

    document.getElementById('traffic-export-btn').addEventListener('click', () => {
      const jsonText = JSON.stringify(currentSnap.traffic || {}, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'laya-gateway-traffic.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(I18N[uiLang].exportedToast, 'ok');
    });

    document.getElementById('traffic-clear-btn').addEventListener('click', async () => {
      await apiPost('/api/traffic/clear', {});
      selectedClientFilter = null;
      selectedEventId = null;
      currentSnap.traffic = {
        events: [],
        clients: [],
        total_requests: 0,
        error_requests: 0,
        active_in_flight: 0,
      };
      renderTraffic(currentSnap.traffic);
    });

    document.querySelectorAll('.seg-btn[data-insp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        inspectorView = btn.getAttribute('data-insp');
        renderTraffic(currentSnap.traffic);
      });
    });

    document.getElementById('inspector-copy-btn').addEventListener('click', async () => {
      const text = document.getElementById('inspector-body').textContent || '';
      try {
        await copyToClipboard(text, I18N[uiLang].copiedPayloadToast);
      } catch (err) {
        showToast(String(err), 'err');
      }
    });

    document.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetId = btn.getAttribute('data-copy-target');
        const text = document.getElementById(targetId)?.textContent || '';
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = I18N[uiLang].copiedBtn;
          setTimeout(() => {
            btn.textContent = I18N[uiLang].copyBtn;
          }, 1400);
        } catch (err) {
          showToast(String(err), 'err');
        }
      });
    });

    document.getElementById('send-chat-prompt-btn').addEventListener('click', async () => {
      const prompt = document.getElementById('guide-agent-prompt').textContent;
      if (window.sidecar?.agent?.sendMessage) {
        await window.sidecar.agent.sendMessage(prompt);
        showToast(I18N[uiLang].promptSentToast, 'ok');
      }
    });

    const settingsForm = document.getElementById('settings-form');
    settingsForm.addEventListener('input', () => {
      formDirty = true;
    });
    settingsForm.addEventListener('change', () => {
      formDirty = true;
    });
    settingsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await saveConfig(false);
    });
    document.getElementById('save-restart-btn').addEventListener('click', async () => {
      await saveConfig(true);
    });
  });
})();
