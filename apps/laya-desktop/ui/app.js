(() => {
  'use strict';

  const ESCALATION_THRESHOLD = 0.7;

  const CHECKPOINT_LABELS = {
    english: 'ModernBERT-large',
    multilingual: 'mmBERT-base',
    'typed-decisions': 'ModernBERT-typed',
  };

  const ENDPOINTS = [
    'GET /gateway/status',
    'GET /health',
    'GET /models',
    'POST /route',
    'POST /predict',
    'POST /predict/batch',
    'POST /decide',
  ];

  const MCP_TOOLS = ['laya_status', 'laya_control', 'laya_route', 'laya_predict', 'laya_decide'];
  const CLIENT_PALETTE = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#a855f7', '#06b6d4'];

  const I18N = {
    fa: {
      appTitle: 'Laya Gateway',
      startBackend: 'شروع',
      stopBackend: 'توقف',
      startingBackend: 'در حال شروع...',
      topologyTitle: 'توپولوژی سیگنال',
      residencyTitle: 'اسلات‌های رم مدل',
      setupTitle: 'محیط پایتون Laya آماده نیست',
      setupBtn: 'راه‌اندازی خودکار',
      settingUpBtn: 'در حال راه‌اندازی...',
      setupDesc: 'وابستگی‌های ایزوله Laya با یک کلیک نصب می‌شوند.',
      tabPlayground: 'آزمایشگاه',
      tabTraffic: 'ترافیک',
      tabConnect: 'اتصال',
      tabSettings: 'موتور',
      playgroundTitle: 'آزمایشگاه تصمیم‌گیری',
      playgroundHint: 'تشخیص خودکار فارسی و انگلیسی',
      presetUrgency: 'فوریت',
      presetSentiment: 'احساسات',
      presetSeverity: 'شدت باگ',
      presetPersian: 'متن فارسی',
      presetDecide: 'اسکیما /decide',
      presetCustom: 'سفارشی',
      customTypeLabel: 'نوع',
      customInstLabel: 'سوال',
      customCriteriaLabel: 'گزینه‌ها / معیار (با کاما جدا کنید)',
      schemaLabel: 'JSON Schema (/decide)',
      inputLabel: 'متن یا JSON ورودی',
      runRouteTest: 'تست مسیر',
      runPredictTest: 'اجرای پیش‌بینی',
      runDecideTest: 'اجرای /decide',
      calibratedTitle: 'خروجی کالیبره‌شده',
      emptyResultTitle: 'آماده کالیبراسیون سیستم ۱',
      emptyResultDesc:
        'برای مشاهده احتمال‌های کالیبره‌شده و مرز ارجاع 0.70 به سیستم ۲، روی اجرای پیش‌بینی یا تست مسیر کلیک کنید.',
      rawJsonLabel: 'JSON خام',
      logsTitle: 'لاگ بک‌اند و گیت‌وی',
      clearLogs: 'پاک کردن',
      kpiTotal: 'درخواست‌ها',
      kpiClients: 'کلاینت‌ها',
      kpiInFlight: 'در حال اجرا',
      kpiAvg: 'میانگین پاسخ',
      kpiErr: 'خطاها',
      pauseLive: 'توقف موقت',
      resumeLive: 'ادامه زنده',
      exportJson: 'خروجی JSON',
      latencyChartTitle: 'نمودار زمان پاسخ و وضعیت',
      timelineTitle: 'تایم‌لاین درخواست‌ها',
      calPayload: 'کالیبره‌شده',
      respPayload: 'Response',
      reqPayload: 'Request',
      copyBtn: 'کپی',
      copiedBtn: 'کپی شد',
      copiedUrlToast: 'آدرس گیت‌وی کپی شد.',
      copiedPayloadToast: 'در کلیپ‌بورد کپی شد.',
      connectPromptTitle: '۱. اتصال خودکار پروژه با ایجنت',
      sendPromptBtn: 'ارسال به چت',
      connectPromptNote:
        'پروژه هدف را باز کنید و این پرامپت را بفرستید؛ Laya Gateway روی پورت ۸۱۰۰ شنود می‌کند.',
      guidePythonTitle: '۲. اتصال پایتون (LayaClient)',
      guideCurlTitle: '۳. تست ترمینال (بایپس پروکسی)',
      guideMcpTitle: '۴. ابزارهای بومی MCP',
      guideSkillTitle: '۵. نصب اسکیل سراسری و نکات آفلاین',
      guideSkillNote: 'یک‌بار نصب کنید تا همه ایجنت‌ها در تمام پروژه‌ها Laya را بشناسند:',
      essentialsTitle: 'تنظیمات اصلی',
      unsavedNote: 'تغییرات ذخیره‌نشده',
      sharedNote: 'همگام با اپ دسکتاپ',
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
      restartedToast: 'تنظیمات ذخیره و بک‌اند ری‌استارت شد.',
      setupDoneToast: 'محیط پایتون Laya آماده شد.',
      exportedToast: 'فایل ترافیک JSON ذخیره شد.',
      promptSentToast: 'پرامپت به چت ارسال شد.',
      promptMockToast: 'پرامپت در حالت پیش‌نمایش آماده و کپی شد.',
      emptyInputErr: 'لطفاً متن یا JSON ورودی را وارد کنید.',
      invalidSchemaErr: 'ساختار JSON Schema نامعتبر است.',
      invalidPortErr: 'پورت‌ها باید بین ۱۰۲۴ تا ۶۵۵۳۵ باشند.',
      invalidSlotsErr: 'حداکثر مدل در رم باید بین ۱ تا ۳ باشد.',
      noClients: 'هنوز کلاینتی متصل نشده است.',
      noTraffic: 'هنوز ترافیکی ثبت نشده است.',
      allClients: 'همه',
      modeAttached: 'متصل',
      modeEmbedded: 'داخلی',
      modeMock: 'پیش‌نمایش',
      modeStopped: 'متوقف',
      slotLoaded: 'فعال',
      slotEmpty: 'خالی',
      slotLabel: 'اسلات',
      dryRunNote: 'فقط تست روتینگ — وزن مدل بارگذاری نشد',
      scriptLabel: 'اسکریپت',
      modelSelectedLabel: 'مدل انتخابی',
      checkpointLabel: 'چک‌پوینت',
      escalateGate: 'ارجاع به سیستم ۲ (< 0.70)',
      passGate: 'سیستم ۱ تایید شد (≥ 0.70)',
      confidenceLabel: 'اطمینان کالیبره‌شده',
      callingLabel: 'در حال اجرا...',
      persianTypedWarn:
        'هشدار: متن فارسی با حالت اجباری typed-decisions سازگار نیست. زبان پیش‌فرض را روی Auto یا Persian بگذارید.',
      noCalibratedData: 'این درخواست خروجی کالیبره‌شده ندارد. تب Response را ببینید.',
      fieldCol: 'فیلد',
      valueCol: 'مقدار',
      confCol: 'اطمینان',
      gateCol: 'دروازه 0.70',
      states: {
        running: 'آماده',
        starting: 'در حال شروع...',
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
      topologyTitle: 'Signal Topology',
      residencyTitle: 'RAM Residency',
      setupTitle: 'Python runtime not ready',
      setupBtn: 'Setup Runtime',
      settingUpBtn: 'Setting up...',
      setupDesc: 'Install isolated Laya dependencies with one click.',
      tabPlayground: 'Playground',
      tabTraffic: 'Observatory',
      tabConnect: 'Connect',
      tabSettings: 'Engine',
      playgroundTitle: 'Decision Playground',
      playgroundHint: 'Auto-routes English & Persian',
      presetUrgency: 'Urgency',
      presetSentiment: 'Sentiment',
      presetSeverity: 'Severity',
      presetPersian: 'Persian',
      presetDecide: 'Schema /decide',
      presetCustom: 'Custom',
      customTypeLabel: 'Type',
      customInstLabel: 'Question',
      customCriteriaLabel: 'Options / Rubric (comma-separated)',
      schemaLabel: 'JSON Schema (/decide)',
      inputLabel: 'Input state text or JSON',
      runRouteTest: 'Dry-Run Route',
      runPredictTest: 'Run Predict',
      runDecideTest: 'Run Decide',
      calibratedTitle: 'Calibrated Output',
      emptyResultTitle: 'Ready for System 1 calibration',
      emptyResultDesc:
        'Run Predict, Decide, or Dry-Run Route to inspect calibrated probabilities and the 0.70 System-2 escalation gate.',
      rawJsonLabel: 'Raw JSON',
      logsTitle: 'Backend & Gateway Logs',
      clearLogs: 'Clear',
      kpiTotal: 'Requests',
      kpiClients: 'Clients',
      kpiInFlight: 'In-Flight',
      kpiAvg: 'Avg Latency',
      kpiErr: 'Errors',
      pauseLive: 'Pause',
      resumeLive: 'Resume',
      exportJson: 'Export',
      latencyChartTitle: 'Latency & Status Distribution',
      timelineTitle: 'Request Timeline',
      calPayload: 'Calibrated',
      respPayload: 'Response',
      reqPayload: 'Request',
      copyBtn: 'Copy',
      copiedBtn: 'Copied',
      copiedUrlToast: 'Gateway URL copied.',
      copiedPayloadToast: 'Copied to clipboard.',
      connectPromptTitle: '1. Connect Any Project via Agent',
      sendPromptBtn: 'Send to Chat',
      connectPromptNote:
        'Open your target project and send this prompt — Laya Gateway listens globally on port 8100.',
      guidePythonTitle: '2. Python SDK (LayaClient)',
      guideCurlTitle: '3. Terminal Test (Proxy-Safe)',
      guideMcpTitle: '4. Native MCP Tools',
      guideSkillTitle: '5. Global Skill & Offline Routing Guide',
      guideSkillNote: 'Install once so agents across all repositories discover Laya automatically:',
      essentialsTitle: 'Essentials',
      unsavedNote: 'Unsaved changes',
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
      restartedToast: 'Settings saved & backend restarted.',
      setupDoneToast: 'Laya Python runtime is ready.',
      exportedToast: 'Traffic JSON exported.',
      promptSentToast: 'Prompt sent to chat.',
      promptMockToast: 'Preview mode: prompt copied to clipboard.',
      emptyInputErr: 'Enter text or JSON input first.',
      invalidSchemaErr: 'Invalid JSON Schema syntax.',
      invalidPortErr: 'Ports must be integers between 1024 and 65535.',
      invalidSlotsErr: 'Max models in RAM must be between 1 and 3.',
      noClients: 'No clients yet.',
      noTraffic: 'No traffic recorded yet.',
      allClients: 'All',
      modeAttached: 'Attached',
      modeEmbedded: 'Embedded',
      modeMock: 'Preview',
      modeStopped: 'Stopped',
      slotLoaded: 'Resident',
      slotEmpty: 'Empty',
      slotLabel: 'Slot',
      dryRunNote: 'Routing dry-run only — model weights not invoked',
      scriptLabel: 'Detected Script',
      modelSelectedLabel: 'Selected Model',
      checkpointLabel: 'Checkpoint',
      escalateGate: 'Escalate to System-2 (< 0.70)',
      passGate: 'System-1 Pass (≥ 0.70)',
      confidenceLabel: 'Calibrated confidence',
      callingLabel: 'Running...',
      persianTypedWarn:
        'Warning: Persian/non-Latin text should not use typed-decisions. Switch Default Language to Auto or Persian.',
      noCalibratedData: 'No calibrated decision answers in this payload. Switch to Response tab.',
      fieldCol: 'Field',
      valueCol: 'Value',
      confCol: 'Confidence',
      gateCol: '0.70 Gate',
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

  const DEFAULT_DECIDE_SCHEMA = {
    type: 'object',
    properties: {
      requires_paging: {
        type: 'boolean',
        description: 'Should on-call SRE be paged immediately?',
      },
      owner_team: {
        type: 'string',
        enum: ['payments', 'platform', 'support'],
        description: 'Primary team responsible for remediation',
      },
      severity_tier: {
        type: 'string',
        enum: ['sev1', 'sev2', 'sev3'],
        description: 'Incident severity classification',
      },
    },
    required: ['requires_paging', 'owner_team', 'severity_tier'],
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
    decide: {
      state:
        'Checkout API returned 502 gateway timeouts for 12% of EU transactions over the last 8 minutes after deploy #492.',
      schema: DEFAULT_DECIDE_SCHEMA,
    },
  };

  /* =========================================================================
     Pure Logic Core (Decoupled for deterministic node:test unit verification)
     ========================================================================= */

  function detectScript(input) {
    const text = typeof input === 'string' ? input : JSON.stringify(input ?? '');
    if (!text.trim()) {
      return {
        script: 'empty',
        persianCount: 0,
        latinCount: 0,
        otherNonLatinCount: 0,
        nonLatinRatio: 0,
        recommendedModel: 'english',
        checkpointName: CHECKPOINT_LABELS.english,
      };
    }

    let persianCount = 0;
    let latinCount = 0;
    let otherNonLatinCount = 0;

    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (
        (code >= 0x0600 && code <= 0x06ff) ||
        (code >= 0x0750 && code <= 0x077f) ||
        (code >= 0x08a0 && code <= 0x08ff) ||
        (code >= 0xfb50 && code <= 0xfdff) ||
        (code >= 0xfe70 && code <= 0xfeff)
      ) {
        persianCount++;
      } else if ((code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) {
        latinCount++;
      } else if (code > 0x024f && /\p{L}/u.test(text[i])) {
        otherNonLatinCount++;
      }
    }

    const totalLetters = persianCount + latinCount + otherNonLatinCount;
    const nonLatinTotal = persianCount + otherNonLatinCount;
    const nonLatinRatio = totalLetters > 0 ? nonLatinTotal / totalLetters : 0;

    let script = 'latin';
    if (persianCount > 0 && latinCount === 0) script = 'persian';
    else if (persianCount > 0 && latinCount > 0) script = 'mixed-persian';
    else if (otherNonLatinCount > 0) script = 'non-latin';

    const useMultilingual = nonLatinTotal > 0;
    const recommendedModel = useMultilingual ? 'multilingual' : 'english';

    return {
      script,
      persianCount,
      latinCount,
      otherNonLatinCount,
      nonLatinRatio: Number(nonLatinRatio.toFixed(3)),
      recommendedModel,
      checkpointName: CHECKPOINT_LABELS[recommendedModel],
    };
  }

  function resolveRouting(text, projectLang = 'auto') {
    const detection = detectScript(text);
    const hasPersianOrNonLatin = detection.persianCount > 0 || detection.otherNonLatinCount > 0;

    if (projectLang === 'fa') {
      return {
        model: 'multilingual',
        checkpoint: CHECKPOINT_LABELS.multilingual,
        reason: 'project_lang=fa',
        detection,
        warning: null,
      };
    }
    if (projectLang === 'en') {
      return {
        model: 'english',
        checkpoint: CHECKPOINT_LABELS.english,
        reason: 'project_lang=en',
        detection,
        warning: null,
      };
    }
    if (projectLang === 'typed-decisions') {
      return {
        model: 'typed-decisions',
        checkpoint: CHECKPOINT_LABELS['typed-decisions'],
        reason: 'project_lang=typed-decisions',
        detection,
        warning: hasPersianOrNonLatin ? 'persian_typed_decisions' : null,
      };
    }

    const model = hasPersianOrNonLatin ? 'multilingual' : 'english';
    return {
      model,
      checkpoint: CHECKPOINT_LABELS[model],
      reason: hasPersianOrNonLatin ? 'auto_non_latin_script' : 'auto_latin_script',
      detection,
      warning: null,
    };
  }

  function formatAnswerMetrics(ans) {
    if (!ans || typeof ans !== 'object') {
      return {
        kind: 'raw',
        label: String(ans ?? '-'),
        confidence: null,
        shouldEscalate: false,
      };
    }

    const rawConf =
      ans.confidence !== undefined
        ? Number(ans.confidence)
        : ans.answer_confidence !== undefined
          ? Number(ans.answer_confidence)
          : null;
    const confidence = Number.isFinite(rawConf) ? Math.max(0, Math.min(1, rawConf)) : null;
    const shouldEscalate = confidence !== null && confidence < ESCALATION_THRESHOLD;

    if (ans.type === 'noul' || ans.noul !== undefined) {
      const probYes = Math.max(0, Math.min(1, Number(ans.noul ?? 0)));
      const effectiveConf = confidence ?? Math.max(probYes, 1 - probYes);
      return {
        kind: 'noul',
        probYes,
        probNo: 1 - probYes,
        verdict: probYes >= 0.5 ? 'YES' : 'NO',
        label: `${probYes >= 0.5 ? 'YES' : 'NO'} (${(probYes * 100).toFixed(0)}%)`,
        confidence: effectiveConf,
        shouldEscalate: effectiveConf < ESCALATION_THRESHOLD,
      };
    }

    if (ans.type === 'choice' || ans.choice !== undefined) {
      const winner = String(ans.choice ?? '-');
      let distribution = [];
      const probs = ans.probabilities || ans.scores || ans.distribution;
      if (probs && typeof probs === 'object' && !Array.isArray(probs)) {
        distribution = Object.entries(probs)
          .map(([opt, val]) => ({ option: opt, prob: Math.max(0, Math.min(1, Number(val) || 0)) }))
          .sort((a, b) => b.prob - a.prob);
      } else {
        distribution = [{ option: winner, prob: confidence ?? 1 }];
      }
      return {
        kind: 'choice',
        winner,
        distribution,
        label: winner,
        confidence,
        shouldEscalate,
      };
    }

    if (ans.type === 'score' || ans.score !== undefined) {
      const scoreVal = Number(ans.score ?? 0);
      const legendObj = ans.legend && typeof ans.legend === 'object' ? ans.legend : null;
      const criteria = Array.isArray(ans.criteria)
        ? ans.criteria
        : Array.isArray(ans.rubric)
          ? ans.rubric
          : legendObj
            ? Object.keys(legendObj)
                .sort((a, b) => Number(a) - Number(b))
                .map((k) => legendObj[k])
            : ['0', '1', '2', '3'];
      const maxIdx = Math.max(1, criteria.length - 1);
      const activeIndex = Math.max(0, Math.min(criteria.length - 1, Math.round(scoreVal)));
      return {
        kind: 'score',
        score: scoreVal,
        maxIdx,
        criteria,
        activeIndex,
        activeLabel: String(criteria[activeIndex] ?? scoreVal.toFixed(2)),
        label: `${scoreVal.toFixed(2)} / ${maxIdx}`,
        confidence,
        shouldEscalate,
      };
    }

    return {
      kind: 'raw',
      label: JSON.stringify(ans),
      confidence,
      shouldEscalate,
    };
  }

  function computeTrafficMetrics(traffic) {
    const t = traffic || {};
    const events = Array.isArray(t.events) ? t.events : [];
    const clients = Array.isArray(t.clients) ? t.clients : [];
    const avgLatencyMs = events.length
      ? Math.round(events.reduce((acc, ev) => acc + (Number(ev.latency_ms) || 0), 0) / events.length)
      : 0;
    return {
      total: Number(t.total_requests || 0),
      clientsCount: clients.length,
      inFlight: Number(t.active_in_flight || 0),
      avgLatencyMs,
      errorCount: Number(t.error_requests || 0),
    };
  }

  /* =========================================================================
     Isolated GatewayBridge Adapter (Sidecar | Tauri | Interactive Mock Mode)
     ========================================================================= */

  function createMockEngine() {
    const now = Date.now();
    const state = {
      mode: 'embedded',
      owner: 'preview-sandbox',
      ui_prefs: { lang: null },
      config: {
        project_lang: 'auto',
        device: 'mps',
        gateway_port: 8100,
        backend_port: 8101,
        project_dir: '/path/to/laya-gateway',
        python_path: null,
        multilingual_model_path: './models/multilingual',
        english_model_path: './models/english',
        typed_decisions_model_path: null,
        max_loaded: 2,
        api_key_configured: false,
        api_key: null,
        auto_start_on_request: true,
        preload: true,
      },
      status: {
        state: 'running',
        pid: 48219,
        gateway_port: 8100,
        backend_port: 8101,
        default_model: 'auto',
        loaded_models: ['english', 'multilingual'],
        last_error: null,
      },
      environment: {
        ready: true,
        server_py_exists: true,
        packages_ready: true,
        missing_packages: [],
        uv_path: '/opt/homebrew/bin/uv',
        hardware_hint: 'Apple Silicon (MPS)',
        cached_models: ['ModernBERT-large', 'mmBERT-base'],
        setup_in_progress: false,
      },
      logs: [
        '[21:40:02] INFO  laya-gateway listening on http://127.0.0.1:8100 (embedded)',
        '[21:40:03] INFO  PyTorch backend booted on :8101 (pid=48219, device=mps)',
        '[21:40:04] INFO  Preloaded checkpoint [english] ModernBERT-large (1.42 GB)',
        '[21:40:05] INFO  Preloaded checkpoint [multilingual] mmBERT-base (0.98 GB)',
        '[21:41:12] INFO  POST /predict client=checkout-worker model=english 200 38ms',
        '[21:41:45] INFO  POST /predict client=tehran-news-bot model=multilingual 200 44ms',
        '[21:42:08] WARN  POST /predict client=triage-agent conf=0.58 -> escalate_system2',
      ],
      nextEventId: 1013,
      traffic: {
        total_requests: 12,
        error_requests: 1,
        active_in_flight: 0,
        events: [
          {
            id: 1012,
            client_name: 'checkout-worker',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 36,
            model: 'english',
            timestamp_ms: now - 18_000,
            request_preview: JSON.stringify({
              state: 'Stripe webhook latency jumped to 4.2s across EU checkout pods.',
              questions: {
                is_urgent: { type: 'noul', instructions: 'Requires immediate SRE paging?' },
              },
            }),
            response_preview: JSON.stringify({
              routing: {
                model: 'english',
                checkpoint: 'ModernBERT-large',
                reason: 'auto_latin_script',
                detection: { script: 'latin', nonLatinRatio: 0 },
              },
              answers: {
                is_urgent: { type: 'noul', noul: 0.94, confidence: 0.94 },
              },
            }),
          },
          {
            id: 1011,
            client_name: 'tehran-news-bot',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 44,
            model: 'multilingual',
            timestamp_ms: now - 39_000,
            request_preview: JSON.stringify({
              state: 'گزارش ماهانه شپنا رشد ۴۰ درصدی فروش نسبت به ماه گذشته را ثبت کرد.',
              questions: {
                sentiment: {
                  type: 'choice',
                  instructions: 'جهت‌گیری خبر چیست؟',
                  criteria: { bullish: 'مثبت', neutral: 'خنثی', bearish: 'منفی' },
                },
              },
            }),
            response_preview: JSON.stringify({
              routing: {
                model: 'multilingual',
                checkpoint: 'mmBERT-base',
                reason: 'auto_non_latin_script',
                detection: { script: 'persian', nonLatinRatio: 1 },
              },
              answers: {
                sentiment: {
                  type: 'choice',
                  choice: 'bullish',
                  confidence: 0.91,
                  probabilities: { bullish: 0.91, neutral: 0.07, bearish: 0.02 },
                },
              },
            }),
          },
          {
            id: 1010,
            client_name: 'triage-agent',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 41,
            model: 'english',
            timestamp_ms: now - 64_000,
            request_preview: JSON.stringify({
              state: 'Customer says export looks slightly odd on Safari 16, maybe a caching issue?',
              questions: {
                needs_hotfix: { type: 'noul', instructions: 'Needs emergency hotfix?' },
                severity: {
                  type: 'choice',
                  instructions: 'Incident severity tier?',
                  criteria: { sev1: 'Outage', sev2: 'Degraded', sev3: 'Minor' },
                },
              },
            }),
            response_preview: JSON.stringify({
              routing: {
                model: 'english',
                checkpoint: 'ModernBERT-large',
                reason: 'auto_latin_script',
                detection: { script: 'latin', nonLatinRatio: 0 },
              },
              answers: {
                needs_hotfix: { type: 'noul', noul: 0.42, confidence: 0.58 },
                severity: {
                  type: 'choice',
                  choice: 'sev3',
                  confidence: 0.61,
                  probabilities: { sev3: 0.61, sev2: 0.32, sev1: 0.07 },
                },
              },
            }),
          },
          {
            id: 1009,
            client_name: 'antigravity-ui',
            method: 'POST',
            path: '/decide',
            status: 200,
            latency_ms: 52,
            model: 'english',
            timestamp_ms: now - 95_000,
            request_preview: JSON.stringify({
              state: 'EU webhook 502 spike following deploy #492.',
              schema: DEFAULT_DECIDE_SCHEMA,
            }),
            response_preview: JSON.stringify({
              routing: {
                model: 'english',
                checkpoint: 'ModernBERT-large',
                reason: 'auto_latin_script',
              },
              decision: {
                requires_paging: true,
                owner_team: 'payments',
                severity_tier: 'sev1',
              },
              field_confidences: {
                requires_paging: 0.93,
                owner_team: 0.88,
                severity_tier: 0.91,
              },
            }),
          },
          {
            id: 1008,
            client_name: 'tehran-news-bot',
            method: 'POST',
            path: '/route',
            status: 200,
            latency_ms: 4,
            model: 'multilingual',
            timestamp_ms: now - 130_000,
            request_preview: JSON.stringify({ state: 'شاخص کل بورس امروز مثبت بسته شد.' }),
            response_preview: JSON.stringify({
              routing: {
                model: 'multilingual',
                checkpoint: 'mmBERT-base',
                reason: 'auto_non_latin_script',
                detection: { script: 'persian', nonLatinRatio: 1 },
              },
            }),
          },
          {
            id: 1007,
            client_name: 'checkout-worker',
            method: 'POST',
            path: '/predict',
            status: 422,
            latency_ms: 11,
            model: 'english',
            timestamp_ms: now - 165_000,
            request_preview: JSON.stringify({ state: '', questions: {} }),
            response_preview: JSON.stringify({
              detail: 'Validation error: "questions" must contain at least one calibrated question.',
            }),
          },
          {
            id: 1006,
            client_name: 'triage-agent',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 47,
            model: 'english',
            timestamp_ms: now - 210_000,
            request_preview: JSON.stringify({
              state: 'Fast onboarding, slightly slow CSV download.',
              questions: {
                satisfaction: {
                  type: 'score',
                  instructions: 'Rate satisfaction',
                  criteria: ['Frustrated', 'Neutral', 'Satisfied', 'Delighted'],
                },
              },
            }),
            response_preview: JSON.stringify({
              routing: { model: 'english', checkpoint: 'ModernBERT-large', reason: 'auto_latin_script' },
              answers: {
                satisfaction: {
                  type: 'score',
                  score: 2.18,
                  confidence: 0.86,
                  criteria: ['Frustrated', 'Neutral', 'Satisfied', 'Delighted'],
                },
              },
            }),
          },
          {
            id: 1005,
            client_name: 'tehran-news-bot',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 49,
            model: 'multilingual',
            timestamp_ms: now - 245_000,
            request_preview: JSON.stringify({
              state: 'فاکتور پس از پرداخت در پنل نمایش داده نمی‌شود.',
              questions: { is_urgent: { type: 'noul', instructions: 'نیاز به پیگیری فوری؟' } },
            }),
            response_preview: JSON.stringify({
              routing: { model: 'multilingual', checkpoint: 'mmBERT-base', reason: 'auto_non_latin_script' },
              answers: { is_urgent: { type: 'noul', noul: 0.89, confidence: 0.89 } },
            }),
          },
          {
            id: 1004,
            client_name: 'checkout-worker',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 33,
            model: 'english',
            timestamp_ms: now - 290_000,
            request_preview: JSON.stringify({
              state: 'Card declined due to insufficient funds on renewal.',
              questions: { is_urgent: { type: 'noul', instructions: 'System outage?' } },
            }),
            response_preview: JSON.stringify({
              routing: { model: 'english', checkpoint: 'ModernBERT-large', reason: 'auto_latin_script' },
              answers: { is_urgent: { type: 'noul', noul: 0.08, confidence: 0.92 } },
            }),
          },
          {
            id: 1003,
            client_name: 'antigravity-ui',
            method: 'POST',
            path: '/route',
            status: 200,
            latency_ms: 3,
            model: 'english',
            timestamp_ms: now - 340_000,
            request_preview: JSON.stringify({ state: 'Memory RSS grows 40MB per nightly job.' }),
            response_preview: JSON.stringify({
              routing: { model: 'english', checkpoint: 'ModernBERT-large', reason: 'auto_latin_script' },
            }),
          },
          {
            id: 1002,
            client_name: 'triage-agent',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 39,
            model: 'english',
            timestamp_ms: now - 390_000,
            request_preview: JSON.stringify({
              state: 'Database replica lag reached 18 seconds in us-east-1.',
              questions: { is_urgent: { type: 'noul', instructions: 'Escalate immediately?' } },
            }),
            response_preview: JSON.stringify({
              routing: { model: 'english', checkpoint: 'ModernBERT-large', reason: 'auto_latin_script' },
              answers: { is_urgent: { type: 'noul', noul: 0.91, confidence: 0.91 } },
            }),
          },
          {
            id: 1001,
            client_name: 'checkout-worker',
            method: 'POST',
            path: '/predict',
            status: 200,
            latency_ms: 42,
            model: 'english',
            timestamp_ms: now - 440_000,
            request_preview: JSON.stringify({
              state: 'Webhook retry succeeded on attempt 2.',
              questions: { is_urgent: { type: 'noul', instructions: 'Needs paging?' } },
            }),
            response_preview: JSON.stringify({
              routing: { model: 'english', checkpoint: 'ModernBERT-large', reason: 'auto_latin_script' },
              answers: { is_urgent: { type: 'noul', noul: 0.11, confidence: 0.89 } },
            }),
          },
        ],
        clients: [],
      },
    };

    function recomputeClients() {
      const byClient = new Map();
      for (const ev of state.traffic.events) {
        const cur = byClient.get(ev.client_name) || {
          client_name: ev.client_name,
          total_requests: 0,
          error_count: 0,
          total_latency: 0,
          last_model: ev.model || null,
        };
        cur.total_requests++;
        if (ev.status >= 400) cur.error_count++;
        cur.total_latency += ev.latency_ms || 0;
        if (!cur.last_model && ev.model) cur.last_model = ev.model;
        byClient.set(ev.client_name, cur);
      }
      state.traffic.clients = [...byClient.values()].map((c) => ({
        client_name: c.client_name,
        total_requests: c.total_requests,
        error_count: c.error_count,
        avg_latency_ms: c.total_requests ? Math.round(c.total_latency / c.total_requests) : 0,
        last_model: c.last_model,
      }));
    }
    recomputeClients();

    function appendLog(level, msg) {
      const ts = new Date().toLocaleTimeString([], {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      state.logs.push(`[${ts}] ${level.padEnd(5)} ${msg}`);
      if (state.logs.length > 150) state.logs.shift();
    }

    function recordEvent({ client_name, method, path, status, latency_ms, model, reqObj, respObj }) {
      const ev = {
        id: state.nextEventId++,
        client_name,
        method,
        path,
        status,
        latency_ms,
        model,
        timestamp_ms: Date.now(),
        request_preview: JSON.stringify(reqObj),
        response_preview: JSON.stringify(respObj),
      };
      state.traffic.events.unshift(ev);
      if (state.traffic.events.length > 60) state.traffic.events.pop();
      state.traffic.total_requests++;
      if (status >= 400) state.traffic.error_requests++;
      recomputeClients();
      appendLog(status >= 400 ? 'WARN' : 'INFO', `${method} ${path} client=${client_name} model=${model} ${status} ${latency_ms}ms`);
    }

    function ensureLoadedModel(modelName) {
      if (state.status.state !== 'running') {
        if (!state.config.auto_start_on_request) return false;
        state.status.state = 'running';
        state.status.pid = 48219 + Math.floor(Math.random() * 400);
        appendLog('INFO', `Auto-started PyTorch backend on :${state.config.backend_port}`);
      }
      const maxSlots = Math.max(1, Math.min(3, Number(state.config.max_loaded) || 2));
      if (!state.status.loaded_models.includes(modelName)) {
        state.status.loaded_models = [modelName, ...state.status.loaded_models].slice(0, maxSlots);
        appendLog('INFO', `Loaded checkpoint [${modelName}] ${CHECKPOINT_LABELS[modelName] || modelName}`);
      }
      return true;
    }

    function scoreTextHeuristics(text) {
      const lower = String(text || '').toLowerCase();
      const urgentHits = /(502|504|outage|timeout|down|critical|crash|payment|checkout|فوری|خطای|۵۰۴|پرداخت|قطع)/.test(lower);
      const mildHits = /(maybe|slightly|minor|nightly|recycles|sometimes|susp|کمی|شاید)/.test(lower);
      const positiveHits = /(fast|clear|great|love|satisfied|رشد|مثبت|عالی|موفق)/.test(lower);
      const billingHits = /(payment|invoice|billing|checkout|پرداخت|فاکتور)/.test(lower);
      const backendHits = /(502|504|timeout|gateway|worker|rss|memory|گیت‌وی|سرور)/.test(lower);
      return { urgentHits, mildHits, positiveHits, billingHits, backendHits };
    }

    function synthesizeAnswers(text, questions) {
      const h = scoreTextHeuristics(text);
      const answers = {};
      for (const [key, q] of Object.entries(questions || {})) {
        const qType = q.type || 'noul';
        if (qType === 'noul') {
          let prob = 0.78;
          if (/hotfix/i.test(key) && h.mildHits) prob = 0.34;
          else if (h.urgentHits && !h.mildHits) prob = 0.94;
          else if (h.urgentHits && h.mildHits) prob = 0.61; // triggers < 0.70 escalation!
          else if (h.mildHits) prob = 0.42; // triggers < 0.70 escalation!
          else if (h.positiveHits) prob = 0.86;
          const conf = Number(Math.max(prob, 1 - prob).toFixed(2));
          answers[key] = { type: 'noul', noul: prob, confidence: conf };
        } else if (qType === 'choice') {
          const opts = Array.isArray(q.criteria)
            ? q.criteria
            : Object.keys(q.criteria || { a: 'A', b: 'B' });
          let winIdx = 0;
          if (opts.includes('mixed') && h.positiveHits && h.mildHits) winIdx = opts.indexOf('mixed');
          else if (opts.includes('positive') && h.positiveHits) winIdx = opts.indexOf('positive');
          else if (opts.includes('sev3') && h.mildHits) winIdx = opts.indexOf('sev3');
          else if (opts.includes('sev1') && h.urgentHits) winIdx = opts.indexOf('sev1');
          else if (opts.includes('billing') && h.billingHits) winIdx = opts.indexOf('billing');
          else if (opts.includes('backend') && h.backendHits) winIdx = opts.indexOf('backend');

          const topProb = h.mildHits && !h.positiveHits ? 0.63 : 0.85;
          const rem = Number((1 - topProb).toFixed(2));
          const probs = {};
          const otherCount = Math.max(1, opts.length - 1);
          opts.forEach((opt, idx) => {
            if (idx === winIdx) {
              probs[opt] = topProb;
            } else {
              const share = idx === (winIdx + 1) % opts.length ? rem * 0.68 : rem * (0.32 / Math.max(1, otherCount - 1));
              probs[opt] = Number((otherCount === 1 ? rem : share).toFixed(2));
            }
          });
          answers[key] = {
            type: 'choice',
            choice: opts[winIdx] || opts[0],
            confidence: topProb,
            probabilities: probs,
          };
        } else if (qType === 'score') {
          const criteria = Array.isArray(q.criteria) && q.criteria.length ? q.criteria : ['Low', 'Med', 'High'];
          const maxIdx = criteria.length - 1;
          const score = h.positiveHits && h.mildHits
            ? Number((maxIdx * 0.72).toFixed(2))
            : h.positiveHits
              ? Number((maxIdx * 0.91).toFixed(2))
              : Number((maxIdx * 0.45).toFixed(2));
          const conf = h.positiveHits ? 0.87 : 0.64;
          answers[key] = { type: 'score', score, confidence: conf, criteria };
        }
      }
      return answers;
    }

    function synthesizeDecision(text, schema) {
      const h = scoreTextHeuristics(text);
      const props = schema?.properties || {};
      const decision = {};
      const field_confidences = {};
      for (const [k, def] of Object.entries(props)) {
        if (def.type === 'boolean') {
          decision[k] = h.urgentHits;
          field_confidences[k] = h.urgentHits ? 0.93 : 0.64;
        } else if (Array.isArray(def.enum) && def.enum.length) {
          let chosen = def.enum[0];
          if (def.enum.includes('payments') && h.billingHits) chosen = 'payments';
          else if (def.enum.includes('platform') && h.backendHits) chosen = 'platform';
          else if (def.enum.includes('sev3') && h.mildHits) chosen = 'sev3';
          else if (def.enum.includes('sev1') && h.urgentHits) chosen = 'sev1';
          decision[k] = chosen;
          field_confidences[k] = h.mildHits ? 0.66 : 0.89;
        } else {
          decision[k] = h.urgentHits ? 'high' : 'normal';
          field_confidences[k] = 0.82;
        }
      }
      return { decision, field_confidences };
    }

    return {
      getSnapshot() {
        return JSON.parse(
          JSON.stringify({
            mode: state.status.state === 'stopped' ? 'stopped' : state.mode,
            owner: state.owner,
            gateway_port: state.config.gateway_port,
            status: {
              ...state.status,
              gateway_port: state.config.gateway_port,
              backend_port: state.config.backend_port,
              default_model: state.config.project_lang,
            },
            config: { ...state.config, api_key: null },
            traffic: state.traffic,
            logs: state.logs,
            environment: state.environment,
            ui_prefs: state.ui_prefs,
          }),
        );
      },
      getConfig() {
        return JSON.parse(JSON.stringify({ ...state.config, api_key: null }));
      },
      saveConfig({ config, clear_api_key, restart }) {
        const next = { ...state.config, ...config };
        if (clear_api_key) {
          next.api_key = null;
          next.api_key_configured = false;
        } else if (config?.api_key) {
          next.api_key = config.api_key;
          next.api_key_configured = true;
        }
        const maxSlots = Math.max(1, Math.min(3, Number(next.max_loaded) || 2));
        next.max_loaded = maxSlots;
        state.config = next;
        state.status.gateway_port = next.gateway_port;
        state.status.backend_port = next.backend_port;
        state.status.default_model = next.project_lang;
        if (state.status.loaded_models.length > maxSlots) {
          state.status.loaded_models = state.status.loaded_models.slice(0, maxSlots);
        }
        appendLog('INFO', `Config saved (lang=${next.project_lang}, gw=:${next.gateway_port}, slots=${maxSlots})`);
        if (restart) {
          state.status.state = 'running';
          state.status.pid = 48300 + Math.floor(Math.random() * 300);
          appendLog('INFO', `Backend restarted on :${next.backend_port} (pid=${state.status.pid})`);
        }
        return { config: { ...state.config, api_key: null } };
      },
      async controlBackend(action) {
        if (action === 'restart') {
          state.status.state = 'starting';
          appendLog('INFO', 'Restarting PyTorch backend...');
          await new Promise((r) => setTimeout(r, 260));
          state.status.state = 'running';
          state.status.pid = 48400 + Math.floor(Math.random() * 200);
          appendLog('INFO', `Backend online (pid=${state.status.pid})`);
        } else if (action === 'stop' || (action === 'toggle' && state.status.state === 'running')) {
          state.status.state = 'stopped';
          state.status.pid = null;
          state.status.loaded_models = [];
          appendLog('INFO', 'PyTorch backend stopped cleanly; RAM slots released.');
        } else {
          state.status.state = 'starting';
          appendLog('INFO', 'Booting PyTorch backend...');
          await new Promise((r) => setTimeout(r, 280));
          state.status.state = 'running';
          state.status.pid = 48219;
          const maxSlots = Math.max(1, Math.min(3, Number(state.config.max_loaded) || 2));
          state.status.loaded_models = state.config.preload
            ? ['english', 'multilingual'].slice(0, maxSlots)
            : [];
          appendLog('INFO', `PyTorch backend ready on :${state.config.backend_port}`);
        }
        return { mode: state.status.state === 'stopped' ? 'stopped' : state.mode, status: state.status };
      },
      async setupRuntime() {
        state.environment.setup_in_progress = true;
        appendLog('INFO', 'Running isolated uv sync for Laya Python runtime...');
        await new Promise((r) => setTimeout(r, 320));
        state.environment.setup_in_progress = false;
        state.environment.ready = true;
        state.environment.packages_ready = true;
        state.environment.missing_packages = [];
        appendLog('INFO', 'Python runtime verified (torch, transformers, fastapi, safetensors).');
        return { ok: true, config: { ...state.config, api_key: null } };
      },
      saveUiPrefs(prefs) {
        if (prefs?.lang === 'fa' || prefs?.lang === 'en') {
          state.ui_prefs.lang = prefs.lang;
        }
        return { ...state.ui_prefs };
      },
      clearLogs() {
        state.logs = [];
        return { ok: true };
      },
      clearTraffic() {
        state.traffic = { events: [], clients: [], total_requests: 0, error_requests: 0, active_in_flight: 0 };
        return { ok: true };
      },
      testRoute(payload) {
        const routing = resolveRouting(payload.state, state.config.project_lang);
        const latency_ms = 3 + Math.floor(Math.random() * 4);
        const data = { routing };
        recordEvent({
          client_name: 'antigravity-ui',
          method: 'POST',
          path: '/route',
          status: 200,
          latency_ms,
          model: routing.model,
          reqObj: payload,
          respObj: data,
        });
        return { http_status: 200, data };
      },
      testPredict(payload) {
        const routing = resolveRouting(payload.state, state.config.project_lang);
        if (!ensureLoadedModel(routing.model)) {
          const errData = { error: 'Backend is stopped and auto-start is disabled.' };
          recordEvent({
            client_name: 'antigravity-ui',
            method: 'POST',
            path: '/predict',
            status: 503,
            latency_ms: 4,
            model: routing.model,
            reqObj: payload,
            respObj: errData,
          });
          return { http_status: 503, data: errData };
        }
        const answers = synthesizeAnswers(payload.state, payload.questions);
        const latency_ms = routing.model === 'multilingual' ? 41 : 34;
        const data = { routing, answers };
        recordEvent({
          client_name: 'antigravity-ui',
          method: 'POST',
          path: '/predict',
          status: 200,
          latency_ms,
          model: routing.model,
          reqObj: payload,
          respObj: data,
        });
        return { http_status: 200, data };
      },
      testDecide(payload) {
        const routing = resolveRouting(payload.state, state.config.project_lang);
        if (!ensureLoadedModel(routing.model)) {
          const errData = { error: 'Backend is stopped and auto-start is disabled.' };
          recordEvent({
            client_name: 'antigravity-ui',
            method: 'POST',
            path: '/decide',
            status: 503,
            latency_ms: 5,
            model: routing.model,
            reqObj: payload,
            respObj: errData,
          });
          return { http_status: 503, data: errData };
        }
        const { decision, field_confidences } = synthesizeDecision(payload.state, payload.schema);
        const latency_ms = 48;
        const data = {
          status: 'success',
          routing,
          result: {
            values: decision,
            confidence: field_confidences,
            routing,
          },
          decision,
          field_confidences,
        };
        recordEvent({
          client_name: 'antigravity-ui',
          method: 'POST',
          path: '/decide',
          status: 200,
          latency_ms,
          model: routing.model,
          reqObj: payload,
          respObj: data,
        });
        return { http_status: 200, data };
      },
    };
  }

  function createGatewayBridge({ win = globalThis } = {}) {
    const hasSidecar = typeof win?.sidecar?.fetch === 'function';
    const hasTauri = typeof win?.__TAURI__?.core?.invoke === 'function';
    const runtime = hasSidecar ? 'sidecar' : hasTauri ? 'tauri' : 'mock';

    if (runtime === 'sidecar') {
      const sidecarFetch = win.sidecar.fetch.bind(win.sidecar);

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
            // Keep raw text.
          }
          throw new Error(msg);
        }
        return res.json();
      }

      return {
        runtime,
        supportsChatSend: Boolean(win.sidecar?.conversationId && win.sidecar?.agent?.sendMessage),
        supportsThemeToggle: false,
        getSnapshot: () => apiGet('/api/snapshot'),
        getConfig: () => apiGet('/api/config'),
        saveConfig: (args) => apiPost('/api/config', args),
        controlBackend: (action) => apiPost('/api/control', { action }),
        setupRuntime: () => apiPost('/api/setup', {}),
        saveUiPrefs: (prefs) => apiPost('/api/ui-prefs', prefs),
        clearLogs: () => apiPost('/api/logs/clear', {}),
        clearTraffic: () => apiPost('/api/traffic/clear', {}),
        testRoute: (payload) => apiPost('/api/test-route', payload),
        testPredict: (payload) => apiPost('/api/test-predict', payload),
        async testDecide(payload, { port = 8100, apiKey = '' } = {}) {
          try {
            return await apiPost('/api/test-decide', payload);
          } catch {
            const headers = { 'Content-Type': 'application/json', 'X-Client-Name': 'antigravity-ui' };
            if (apiKey) headers['X-API-Key'] = apiKey;
            const resp = await fetch(`http://127.0.0.1:${port}/decide`, {
              method: 'POST',
              headers,
              body: JSON.stringify(payload),
            });
            const data = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
            return { http_status: resp.status, data };
          }
        },
        sendToChat: async (prompt) => {
          if (win.sidecar?.agent?.sendMessage) {
            await win.sidecar.agent.sendMessage(prompt);
            return true;
          }
          return false;
        },
        setTabTitle: (title) => win.sidecar?.ui?.setTabTitle?.(title),
      };
    }

    if (runtime === 'tauri') {
      const invoke = win.__TAURI__.core.invoke;
      let cachedConfig = null;
      let savedRawApiKey = null;

      function sanitizeTauriConfig(cfg) {
        if (!cfg || typeof cfg !== 'object') return cfg;
        const rawKey = typeof cfg.api_key === 'string' && cfg.api_key.trim() ? cfg.api_key.trim() : null;
        savedRawApiKey = rawKey;
        return {
          ...cfg,
          api_key: null,
          api_key_configured: Boolean(rawKey),
        };
      }

      async function directLoopback(path, payload, { port = 8100, apiKey = '' } = {}) {
        const effectivePort = cachedConfig?.gateway_port || port || 8100;
        const effectiveKey = (apiKey && apiKey.trim()) || savedRawApiKey || '';
        const headers = { 'Content-Type': 'application/json', 'X-Client-Name': 'gateway-ui' };
        if (effectiveKey) headers['X-API-Key'] = effectiveKey;
        const resp = await fetch(`http://127.0.0.1:${effectivePort}${path}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        const data = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
        return { http_status: resp.status, data };
      }

      return {
        runtime,
        supportsChatSend: false,
        supportsThemeToggle: true,
        async getSnapshot() {
          const calls = [invoke('get_status'), invoke('get_logs'), invoke('get_traffic')];
          if (!cachedConfig) calls.push(invoke('get_config'));
          const [status, logs, traffic, cfg] = await Promise.all(calls);
          if (cfg) cachedConfig = sanitizeTauriConfig(cfg);
          const storedLang = (() => {
            try {
              return win.localStorage?.getItem('laya_ui_lang');
            } catch {
              return null;
            }
          })();
          return {
            mode: status?.state === 'stopped' ? 'stopped' : 'embedded',
            owner: 'laya-desktop',
            gateway_port: status?.gateway_port || cachedConfig?.gateway_port || 8100,
            status: status || { state: 'stopped', gateway_port: 8100 },
            config: cachedConfig,
            logs: logs || [],
            traffic: traffic || { events: [], clients: [], total_requests: 0, error_requests: 0, active_in_flight: 0 },
            environment: null,
            ui_prefs: storedLang ? { lang: storedLang } : {},
          };
        },
        async getConfig() {
          const raw = await invoke('get_config');
          cachedConfig = sanitizeTauriConfig(raw);
          return cachedConfig;
        },
        async saveConfig({ config, clear_api_key, restart }) {
          const nextConfig = { ...config };
          if (clear_api_key) {
            nextConfig.api_key = null;
          } else if (!nextConfig.api_key) {
            nextConfig.api_key = savedRawApiKey;
          }
          await invoke('save_config', { config: nextConfig });
          cachedConfig = sanitizeTauriConfig(nextConfig);
          if (restart) {
            await invoke('restart_backend');
          }
          return { config: cachedConfig };
        },
        async controlBackend(action) {
          if (action === 'restart') return invoke('restart_backend');
          return invoke('toggle_backend');
        },
        setupRuntime: async () => ({ ok: true }),
        saveUiPrefs: async (prefs) => {
          try {
            if (prefs?.lang) win.localStorage?.setItem('laya_ui_lang', prefs.lang);
          } catch {
            // ignore storage errors
          }
          return prefs;
        },
        clearLogs: () => invoke('clear_logs'),
        clearTraffic: () => invoke('clear_traffic'),
        testRoute: (payload, opts) => directLoopback('/route', payload, opts),
        testPredict: (payload, opts) => directLoopback('/predict', payload, opts),
        testDecide: (payload, opts) => directLoopback('/decide', payload, opts),
        sendToChat: async () => false,
        setTabTitle: () => {},
      };
    }

    // Interactive Mock Preview Mode
    const mock = createMockEngine();
    return {
      runtime: 'mock',
      supportsChatSend: true,
      supportsThemeToggle: true,
      getSnapshot: async () => mock.getSnapshot(),
      getConfig: async () => mock.getConfig(),
      saveConfig: async (args) => mock.saveConfig(args),
      controlBackend: async (action) => mock.controlBackend(action),
      setupRuntime: async () => mock.setupRuntime(),
      saveUiPrefs: async (prefs) => mock.saveUiPrefs(prefs),
      clearLogs: async () => mock.clearLogs(),
      clearTraffic: async () => mock.clearTraffic(),
      testRoute: async (payload) => mock.testRoute(payload),
      testPredict: async (payload) => mock.testPredict(payload),
      testDecide: async (payload) => mock.testDecide(payload),
      sendToChat: async () => true,
      setTabTitle: () => {},
    };
  }

  // Expose pure internals for deterministic unit testing
  if (typeof globalThis !== 'undefined') {
    globalThis.__LAYA_GATEWAY_CORE__ = {
      ESCALATION_THRESHOLD,
      CHECKPOINT_LABELS,
      PRESETS,
      DEFAULT_DECIDE_SCHEMA,
      I18N,
      detectScript,
      resolveRouting,
      formatAnswerMetrics,
      computeTrafficMetrics,
      createGatewayBridge,
    };
  }

  // Abort DOM bootstrap if loaded inside headless Node unit test runner
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  /* =========================================================================
     UI Controller & Reactive Rendering
     ========================================================================= */

  const bridge = createGatewayBridge({ win: window });

  let uiLang = navigator.language?.toLowerCase().startsWith('fa') ? 'fa' : 'en';
  let langSyncedFromPrefs = false;
  let currentSnap = {
    mode: 'stopped',
    owner: 'antigravity-plugin',
    gateway_port: 8100,
    status: { state: 'stopped', gateway_port: 8100, backend_port: 8101, loaded_models: [] },
    config: { project_lang: 'auto', max_loaded: 2, gateway_port: 8100, backend_port: 8101 },
    traffic: { events: [], clients: [], total_requests: 0, error_requests: 0, active_in_flight: 0 },
    logs: [],
    environment: null,
  };
  let configLoaded = false;
  let formDirty = false;
  let selectedClientFilter = null;
  let selectedEventId = null;
  let inspectorView = 'cal';
  let trafficPaused = false;
  let lastTrafficRenderKey = '';
  let activePreset = 'urgency';
  let lastTabTitle = '';
  let toastTimer = null;
  let pulseTimer = null;
  let lastAutoOpenedErrorState = false;
  let userThemeOverride = null;
  let lastResultState = null;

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

  function parseJsonSafe(raw) {
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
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

  async function copyToClipboard(text, okMessage) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    if (okMessage) showToast(okMessage, 'ok');
  }

  /* Antigravity CSS Variable Theme Sync + Standalone Dark/Light Toggle */
  function syncThemeScheme() {
    const rootStyle = getComputedStyle(document.documentElement);
    const hostBg = rootStyle.getPropertyValue('--background').trim();

    if (hostBg) {
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;color:var(--background)';
      document.documentElement.appendChild(probe);
      const c = getComputedStyle(probe).color;
      probe.remove();
      const nums = (c.match(/[\d.]+/g) || []).map(Number);
      if (nums.length >= 3) {
        const scale = c.startsWith('color(') ? 1 : 255;
        const [r, g, b] = nums.slice(0, 3).map((v) => v / scale);
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        document.documentElement.dataset.theme = lum < 0.5 ? 'dark' : 'light';
        return;
      }
    }

    if (userThemeOverride) {
      document.documentElement.dataset.theme = userThemeOverride;
      return;
    }

    try {
      const saved = localStorage.getItem('laya_theme');
      if (saved === 'dark' || saved === 'light') {
        document.documentElement.dataset.theme = saved;
        return;
      }
    } catch {
      // ignore
    }
    document.documentElement.dataset.theme = 'dark';
  }

  syncThemeScheme();
  new MutationObserver(syncThemeScheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['style'],
  });

  function triggerTopologyPulse() {
    const svg = document.getElementById('topology-svg');
    if (!svg) return;
    svg.classList.remove('is-pulsing');
    void svg.getBoundingClientRect();
    svg.classList.add('is-pulsing');
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      svg.classList.remove('is-pulsing');
    }, 750);
  }

  function syncTabTitle(snap) {
    const state = snap?.status?.state || 'stopped';
    const modeTag = snap?.mode === 'attached' ? 'Attached' : 'Embedded';
    const label = state === 'running' ? `Laya Gateway · Ready (${modeTag})` : `Laya Gateway · ${state}`;
    if (label !== lastTabTitle) {
      lastTabTitle = label;
      bridge.setTabTitle(label);
    }
  }

  function updateScriptDetector() {
    const text = document.getElementById('test-input')?.value || '';
    const langSetting =
      document.getElementById('project_lang')?.value ||
      currentSnap?.config?.project_lang ||
      'auto';
    const routing = resolveRouting(text, langSetting);
    const det = routing.detection;
    const indicator = document.getElementById('script-detector-indicator');
    const labelEl = document.getElementById('script-detector-text');
    const warnEl = document.getElementById('script-warning-bar');
    const routerNodeText = document.getElementById('topo-router-mode');
    const topoSvg = document.getElementById('topology-svg');

    const scriptHuman =
      det.script === 'persian'
        ? `Persian (${Math.round(det.nonLatinRatio * 100)}%)`
        : det.script === 'mixed-persian'
          ? `Mixed FA/EN (${Math.round(det.nonLatinRatio * 100)}%)`
          : det.script === 'non-latin'
            ? `Non-Latin (${Math.round(det.nonLatinRatio * 100)}%)`
            : det.script === 'empty'
              ? 'Idle'
              : 'Latin (100%)';

    if (labelEl) {
      labelEl.textContent = `${scriptHuman} → ${routing.checkpoint}`;
    }
    if (indicator) {
      indicator.classList.toggle('is-persian', routing.model === 'multilingual');
      indicator.classList.toggle('is-warn', Boolean(routing.warning));
    }
    if (topoSvg) {
      topoSvg.setAttribute(
        'data-lane',
        routing.model === 'multilingual' ? 'multilingual' : 'english',
      );
    }
    if (routerNodeText) {
      routerNodeText.textContent = `${langSetting} · ${routing.model === 'multilingual' ? 'FA' : 'EN'}`;
    }
    if (warnEl) {
      if (routing.warning === 'persian_typed_decisions') {
        warnEl.textContent = I18N[uiLang].persianTypedWarn;
        warnEl.classList.remove('hidden');
      } else {
        warnEl.classList.add('hidden');
      }
    }
  }

  function renderRamSlots(status, config) {
    const grid = document.getElementById('ram-slots-grid');
    const countEl = document.getElementById('loaded-models-text');
    if (!grid) return;

    const dict = I18N[uiLang];
    const maxSlots = Math.max(1, Math.min(3, Number(config?.max_loaded) || 2));
    const loaded = Array.isArray(status?.loaded_models) ? status.loaded_models : [];
    const activeCount = Math.min(loaded.length, maxSlots);

    if (countEl) {
      countEl.textContent = `${activeCount} / ${maxSlots} slots`;
    }

    const MODEL_FOOTPRINT = {
      english: { size: '1.42 GB', leds: 8 },
      multilingual: { size: '0.98 GB', leds: 6 },
      'typed-decisions': { size: '1.38 GB', leds: 7 },
    };

    const renderLeds = (litCount) =>
      `<div class="ram-leds" aria-hidden="true">${Array.from({ length: 10 }, (_, idx) => `<span class="ram-led ${idx < litCount ? 'is-lit' : ''}"></span>`).join('')}</div>`;

    const slotsHtml = [];
    for (let i = 0; i < maxSlots; i++) {
      const modelId = loaded[i];
      if (modelId) {
        const arch = CHECKPOINT_LABELS[modelId] || modelId;
        const fp = MODEL_FOOTPRINT[modelId] || { size: '1.15 GB', leds: 7 };
        slotsHtml.push(`
          <div class="ram-slot loaded">
            <div class="ram-slot-top">
              <span>${escapeHtml(dict.slotLabel)} 0${i + 1}</span>
              <span class="ram-slot-state">${escapeHtml(dict.slotLoaded)}</span>
            </div>
            <div class="ram-slot-name" dir="ltr">${escapeHtml(modelId)}</div>
            <div class="ram-slot-meta" dir="ltr">
              <span class="ram-slot-arch">${escapeHtml(arch)}</span>
              <span class="ram-slot-size">${escapeHtml(fp.size)}</span>
            </div>
            ${renderLeds(fp.leds)}
          </div>
        `);
      } else {
        slotsHtml.push(`
          <div class="ram-slot empty">
            <div class="ram-slot-top">
              <span>${escapeHtml(dict.slotLabel)} 0${i + 1}</span>
              <span class="ram-slot-state">${escapeHtml(dict.slotEmpty)}</span>
            </div>
            <div class="ram-slot-name" dir="ltr">—</div>
            <div class="ram-slot-meta" dir="ltr">
              <span class="ram-slot-arch">LRU standby</span>
              <span class="ram-slot-size">0.00 GB</span>
            </div>
            ${renderLeds(0)}
          </div>
        `);
      }
    }
    grid.innerHTML = slotsHtml.join('');
  }

  function renderEnvironment(env) {
    const setupCard = document.getElementById('setup-card');
    const setupDesc = document.getElementById('setup-desc');
    const diagEl = document.getElementById('env-pills');
    const dict = I18N[uiLang];

    if (!env) {
      setupCard.classList.add('hidden');
      diagEl.innerHTML = `<div class="diag-row"><span class="muted-text">Runtime</span><span class="diag-val is-ok" dir="ltr">${escapeHtml(bridge.runtime)}</span></div>`;
      return;
    }

    const rows = [
      {
        label: 'server.py',
        ok: Boolean(env.server_py_exists),
        val: env.server_py_exists ? 'Detected' : 'Missing',
      },
      {
        label: 'Python packages',
        ok: Boolean(env.packages_ready),
        val: env.packages_ready
          ? 'Ready'
          : `Missing: ${(env.missing_packages || []).join(', ')}`,
      },
      {
        label: 'Package runner',
        ok: Boolean(env.uv_path),
        val: env.uv_path ? 'uv detected' : 'venv / pip',
      },
      {
        label: 'Accelerator',
        ok: true,
        val: env.hardware_hint || 'CPU',
      },
    ];
    if (Array.isArray(env.cached_models) && env.cached_models.length) {
      rows.push({
        label: 'Cached weights',
        ok: true,
        val: env.cached_models.join(', '),
      });
    }

    diagEl.innerHTML = rows
      .map(
        (r) => `<div class="diag-row">
          <span class="muted-text">${escapeHtml(r.label)}</span>
          <span class="diag-val ${r.ok ? 'is-ok' : 'is-warn'}" dir="ltr">${escapeHtml(r.val)}</span>
        </div>`,
      )
      .join('');

    const setupBtn = document.getElementById('setup-runtime-btn');
    const settingsSetupBtn = document.getElementById('settings-setup-btn');
    const busy = Boolean(env.setup_in_progress);
    [setupBtn, settingsSetupBtn].forEach((b) => {
      if (b) {
        b.disabled = busy;
        b.textContent = busy ? dict.settingUpBtn : dict.setupBtn;
      }
    });

    if (env.ready) {
      setupCard.classList.add('hidden');
    } else {
      setupCard.classList.remove('hidden');
      setupDesc.textContent =
        Array.isArray(env.missing_packages) && env.missing_packages.length
          ? `${dict.setupDesc} (${env.missing_packages.join(', ')})`
          : dict.setupDesc;
    }
  }

  function renderStatus(snap) {
    currentSnap = snap;
    const dict = I18N[uiLang];
    const status = snap.status || { state: 'stopped', gateway_port: snap.gateway_port || 8100 };
    const state = status.state || 'stopped';
    const gwPort = status.gateway_port || snap.gateway_port || 8100;
    const bePort = status.backend_port || snap.config?.backend_port || 8101;

    document.getElementById('status-dot').className = `live-dot dot-${state}`;

    const modeBadge = document.getElementById('hybrid-mode-badge');
    if (bridge.runtime === 'mock') {
      modeBadge.textContent = dict.modeMock;
      modeBadge.className = 'mode-text attached';
    } else if (snap.mode === 'attached') {
      modeBadge.textContent = dict.modeAttached;
      modeBadge.className = 'mode-text attached';
    } else if (snap.mode === 'embedded') {
      modeBadge.textContent = dict.modeEmbedded;
      modeBadge.className = 'mode-text embedded';
    } else {
      modeBadge.textContent = dict.modeStopped;
      modeBadge.className = 'mode-text';
    }

    document.getElementById('gateway-port-pill').textContent = `:${gwPort}`;
    document.getElementById('copy-url-btn').title = `http://127.0.0.1:${gwPort}`;
    document.getElementById('endpoint-meta-url').textContent = `http://127.0.0.1:${gwPort}`;

    const stateEl = document.getElementById('backend-state-text');
    stateEl.textContent = status.pid
      ? `${dict.states[state] || state} · PID ${status.pid}`
      : dict.states[state] || state;
    stateEl.className = `state-label state-${state}`;
    stateEl.title = status.last_error || '';

    const topoSvg = document.getElementById('topology-svg');
    if (topoSvg) topoSvg.setAttribute('data-state', state);
    const gwSvgText = document.getElementById('topo-gw-port');
    if (gwSvgText) gwSvgText.textContent = `:${gwPort}`;
    const beSvgText = document.getElementById('topo-be-port');
    if (beSvgText) beSvgText.textContent = `english · :${bePort}`;
    const beFaSvgText = document.getElementById('topo-be-port-fa');
    if (beFaSvgText) beFaSvgText.textContent = `persian · :${bePort}`;

    renderRamSlots(status, snap.config);
    updateScriptDetector();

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

  /* =========================================================================
     Calibrated Answer Visualizer Renderer (Shared by Playground & Inspector)
     ========================================================================= */

  function renderConfidenceGateHtml(conf, dict) {
    if (conf === null || conf === undefined) return '';
    const pct = Math.max(0, Math.min(100, Math.round(conf * 100)));
    const isLow = conf < ESCALATION_THRESHOLD;
    const statusText = isLow ? dict.escalateGate : dict.passGate;

    return `
      <div class="conf-gate">
        <div class="conf-gate-head">
          <span class="muted-text">${escapeHtml(dict.confidenceLabel)}: <strong dir="ltr">${conf.toFixed(2)}</strong></span>
          <span class="conf-gate-status ${isLow ? 'is-escalate' : 'is-pass'}">${escapeHtml(statusText)}</span>
        </div>
        <div class="conf-track-wrap" dir="ltr" title="System-2 escalation threshold at 0.70">
          <div class="conf-track">
            <div class="conf-fill ${isLow ? 'is-low' : ''}" style="width:${pct}%"></div>
          </div>
          <span class="conf-threshold-marker" aria-hidden="true"></span>
          <span class="conf-threshold-tag" aria-hidden="true">0.70</span>
        </div>
      </div>
    `;
  }

  function renderCalibratedAnswersHtml(data, dict) {
    if (!data || typeof data !== 'object') return '';
    const resultObj = data.result || data;
    const routing = data.routing || resultObj.routing || null;
    const answers = resultObj.answers;

    // 1. Structured /decide output (real server.py uses values + confidence; mock/alt accepts decision + field_confidences)
    const decision = resultObj.values || resultObj.decision;
    if (decision && typeof decision === 'object' && Object.keys(decision).length) {
      const confMap = resultObj.confidence || resultObj.field_confidences || {};
      const ringCirc = 2 * Math.PI * 7;
      const rows = Object.entries(decision)
        .map(([k, val]) => {
          const conf = confMap[k] !== undefined ? Number(confMap[k]) : null;
          const isLow = conf !== null && conf < ESCALATION_THRESHOLD;
          const confHtml =
            conf !== null
              ? (() => {
                  const clamped = Math.max(0, Math.min(1, conf));
                  const dashOff = (ringCirc * (1 - clamped)).toFixed(2);
                  return `<span class="conf-ring-cell">
                    <svg class="ring-meter" viewBox="0 0 18 18" aria-hidden="true">
                      <circle class="ring-bg" cx="9" cy="9" r="7" />
                      <circle class="ring-fg ${isLow ? 'is-low' : ''}" cx="9" cy="9" r="7" stroke-dasharray="${ringCirc.toFixed(2)}" stroke-dashoffset="${dashOff}" />
                    </svg>
                    <span>${escapeHtml(conf.toFixed(2))}</span>
                  </span>`;
                })()
              : '—';
          const gateCell =
            conf === null
              ? '—'
              : `<span class="conf-gate-status ${isLow ? 'is-escalate' : 'is-pass'}">${escapeHtml(
                  isLow ? dict.escalateGate : dict.passGate,
                )}</span>`;
          return `<tr>
            <td class="answer-key" dir="ltr">${escapeHtml(k)}</td>
            <td dir="auto"><strong>${escapeHtml(String(val))}</strong></td>
            <td class="mono-muted" dir="ltr">${confHtml}</td>
            <td>${gateCell}</td>
          </tr>`;
        })
        .join('');
      return `
        <table class="decide-table">
          <thead>
            <tr>
              <th>${escapeHtml(dict.fieldCol)}</th>
              <th>${escapeHtml(dict.valueCol)}</th>
              <th>${escapeHtml(dict.confCol)}</th>
              <th>${escapeHtml(dict.gateCol)}</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      `;
    }

    // 2. Calibrated /predict answers (noul, choice, score)
    if (answers && typeof answers === 'object' && Object.keys(answers).length) {
      return Object.entries(answers)
        .map(([qKey, rawAns]) => {
          const m = formatAnswerMetrics(rawAns);
          let bodyHtml = '';

          if (m.kind === 'noul') {
            const yesHalfPct = m.probYes >= 0.5 ? Math.round((m.probYes - 0.5) * 200) : 0;
            const noHalfPct = m.probYes < 0.5 ? Math.round((0.5 - m.probYes) * 200) : 0;
            const arcLen = Math.PI * 34;
            const clampedYes = Math.max(0, Math.min(1, m.probYes));
            const arcOffset = arcLen * (1 - clampedYes);
            const arcCls = m.shouldEscalate
              ? 'is-escalate'
              : m.verdict === 'YES'
                ? 'is-pass'
                : '';
            bodyHtml = `
              <div class="noul-visual-row" dir="ltr">
                <svg class="arc-dial" viewBox="0 0 88 54" aria-hidden="true">
                  <path class="arc-track" d="M 10 46 A 34 34 0 0 1 78 46" />
                  <path class="arc-fill ${arcCls}" d="M 10 46 A 34 34 0 0 1 78 46" stroke-dasharray="${arcLen.toFixed(1)}" stroke-dashoffset="${arcOffset.toFixed(1)}" />
                  <text class="arc-val" x="44" y="36" text-anchor="middle">${Math.round(clampedYes * 100)}%</text>
                  <text class="arc-sub" x="44" y="48" text-anchor="middle">${escapeHtml(m.verdict)}</text>
                </svg>
                <div class="noul-gauge">
                  <div class="noul-labels">
                    <span>NO ${(m.probNo * 100).toFixed(0)}%</span>
                    <span>0.50</span>
                    <span>YES ${(m.probYes * 100).toFixed(0)}%</span>
                  </div>
                  <div class="noul-track">
                    <div class="noul-half noul-half-no">
                      <div class="noul-fill-no" style="width:${noHalfPct}%"></div>
                    </div>
                    <div class="noul-half noul-half-yes">
                      <div class="noul-fill-yes" style="width:${yesHalfPct}%"></div>
                    </div>
                  </div>
                </div>
              </div>
            `;
          } else if (m.kind === 'choice') {
            bodyHtml = `
              <div class="choice-dist" dir="ltr">
                ${m.distribution
                  .map((item) => {
                    const isWinner = item.option === m.winner;
                    const pct = Math.max(0, Math.min(100, Math.round(item.prob * 100)));
                    return `<div class="choice-row ${isWinner ? 'is-winner' : ''}">
                      <span class="choice-opt-name" title="${escapeHtml(item.option)}">${escapeHtml(item.option)}</span>
                      <div class="choice-bar-track"><div class="choice-bar-fill" style="width:${pct}%"></div></div>
                      <span class="choice-pct">${pct}%</span>
                    </div>`;
                  })
                  .join('')}
              </div>
            `;
          } else if (m.kind === 'score') {
            const scorePct = Math.max(
              2,
              Math.min(98, (m.score / Math.max(1, m.maxIdx)) * 100),
            );
            bodyHtml = `
              <div class="score-spectrum">
                <div class="score-rail-wrap" dir="ltr" aria-hidden="true">
                  <div class="score-rail"></div>
                  <span class="score-pointer" style="left:${scorePct.toFixed(1)}%"></span>
                </div>
                <div class="score-segments">
                  ${m.criteria
                    .map((tier, idx) => {
                      const cls =
                        idx === m.activeIndex
                          ? 'is-active'
                          : idx < m.activeIndex
                            ? 'is-passed'
                            : '';
                      return `<div class="score-seg ${cls}">
                        <div class="score-seg-bar"></div>
                        <span class="score-seg-label" title="${escapeHtml(String(tier))}">${escapeHtml(String(tier))}</span>
                      </div>`;
                    })
                    .join('')}
                </div>
              </div>
            `;
          }

          const verdictCls = m.shouldEscalate
            ? 'is-escalate'
            : m.kind === 'noul'
              ? m.verdict === 'YES'
                ? 'is-yes'
                : 'is-no'
              : '';

          return `
            <div class="answer-block">
              <div class="answer-header">
                <div class="answer-key-wrap" dir="ltr">
                  <span class="answer-key">${escapeHtml(qKey)}</span>
                  <span class="meta-sep">·</span>
                  <span class="answer-kind">${escapeHtml(m.kind)}</span>
                </div>
                <div class="answer-verdict" dir="ltr">
                  <span class="verdict-value ${verdictCls}">${escapeHtml(m.label)}</span>
                </div>
              </div>
              ${bodyHtml}
              ${renderConfidenceGateHtml(m.confidence, dict)}
            </div>
          `;
        })
        .join('');
    }

    // 3. Dry-run /route telemetry
    if (routing) {
      const detScript = routing.detection?.script || 'auto';
      const checkpoint = routing.checkpoint || CHECKPOINT_LABELS[routing.model] || routing.model || '-';
      return `
        <div class="route-summary">
          <div class="route-kv">
            <span class="route-k">${escapeHtml(dict.modelSelectedLabel)}</span>
            <span class="route-v" dir="ltr">${escapeHtml(routing.model || '-')}</span>
          </div>
          <div class="route-kv">
            <span class="route-k">${escapeHtml(dict.checkpointLabel)}</span>
            <span class="route-v" dir="ltr">${escapeHtml(checkpoint)}</span>
          </div>
          <div class="route-kv">
            <span class="route-k">${escapeHtml(dict.scriptLabel)}</span>
            <span class="route-v" dir="ltr">${escapeHtml(detScript)}</span>
          </div>
        </div>
        <div class="muted-text sm-text">${escapeHtml(dict.dryRunNote)}</div>
      `;
    }

    return '';
  }

  function renderResultCard(res, elapsedMs) {
    lastResultState = { res, elapsedMs };
    const emptyEl = document.getElementById('result-empty');
    const answersEl = document.getElementById('result-answers');
    const rawDetails = document.getElementById('raw-json-details');
    const modelEl = document.getElementById('result-model-pill');
    const latencyEl = document.getElementById('result-latency-pill');
    const reasonEl = document.getElementById('result-reason');
    const rawPre = document.getElementById('test-output');
    const dict = I18N[uiLang];

    emptyEl.classList.add('hidden');
    answersEl.classList.remove('hidden');
    rawDetails.classList.remove('hidden');

    rawPre.textContent = JSON.stringify(res.data ?? res, null, 2);
    latencyEl.textContent = `${elapsedMs} ms`;

    const httpStatus = Number(res.http_status || 200);
    const data = res.data || {};

    if (httpStatus >= 400 || data.error || data.detail) {
      modelEl.className = 'meta-accent is-err';
      modelEl.textContent = `HTTP ${httpStatus}`;
      reasonEl.textContent = data.detail || data.error || 'Request failed';
      answersEl.innerHTML = `<div class="inline-warn">${escapeHtml(data.detail || data.error || `HTTP ${httpStatus}`)}</div>`;
      rawDetails.open = true;
      return;
    }

    const resultObj = data.result || data;
    const routing = data.routing || resultObj.routing || {};
    modelEl.className = 'meta-accent';
    modelEl.textContent = routing.model || 'auto';
    reasonEl.textContent = routing.reason || '';

    answersEl.innerHTML = renderCalibratedAnswersHtml(data, dict);
  }

  /* =========================================================================
     Observatory (Interactive SVG Latency Chart + Timeline + 3-Tab Inspector)
     ========================================================================= */

  function renderObservatoryChart(recentEvents) {
    const host = document.getElementById('traffic-sparkline');
    const tooltip = document.getElementById('chart-tooltip');
    const dict = I18N[uiLang];

    if (!recentEvents.length) {
      host.innerHTML = `<span class="muted-text sm-text">${escapeHtml(dict.noTraffic)}</span>`;
      tooltip.classList.add('hidden');
      return;
    }

    const W = 1000;
    const H = 152;
    const padL = 46;
    const padR = 64;
    const padT = 18;
    const padB = 18;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const lats = recentEvents.map((e) => Number(e.latency_ms) || 1);
    const maxLat = Math.max(20, ...lats);
    const midLat = Math.round(maxLat / 2);
    const avgLat = Math.round(lats.reduce((acc, v) => acc + v, 0) / Math.max(lats.length, 1));
    const avgY = padT + plotH - Math.round((avgLat / maxLat) * plotH);
    const slotW = plotW / Math.max(recentEvents.length, 1);
    const barW = Math.max(10, Math.min(34, slotW * 0.58));

    const defs = `
      <defs>
        <linearGradient id="obs-grad-ok" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ly-success)" stop-opacity="0.96" />
          <stop offset="100%" stop-color="var(--ly-success)" stop-opacity="0.32" />
        </linearGradient>
        <linearGradient id="obs-grad-warn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ly-warning)" stop-opacity="0.96" />
          <stop offset="100%" stop-color="var(--ly-warning)" stop-opacity="0.34" />
        </linearGradient>
        <linearGradient id="obs-grad-err" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ly-error)" stop-opacity="0.96" />
          <stop offset="100%" stop-color="var(--ly-error)" stop-opacity="0.36" />
        </linearGradient>
        <linearGradient id="obs-area-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ly-primary)" stop-opacity="0.18" />
          <stop offset="100%" stop-color="var(--ly-primary)" stop-opacity="0.01" />
        </linearGradient>
      </defs>
    `;

    const gridLines = [
      { y: padT, label: `${maxLat}ms` },
      { y: padT + plotH / 2, label: `${midLat}ms` },
      { y: padT + plotH, label: '0ms' },
    ]
      .map(
        (g) => `
        <line class="obs-grid-line" x1="${padL}" y1="${g.y}" x2="${W - padR}" y2="${g.y}" />
        <text class="obs-axis-label" x="${padL - 6}" y="${g.y + 3}" text-anchor="end">${g.label}</text>
      `,
      )
      .join('');

    const points = [];
    const bars = recentEvents
      .map((ev, idx) => {
        const lat = Number(ev.latency_ms) || 1;
        const barH = Math.max(5, Math.round((lat / maxLat) * plotH));
        const x = padL + idx * slotW + (slotW - barW) / 2;
        const y = padT + plotH - barH;
        const cx = x + barW / 2;
        points.push({ cx, y });
        const cls =
          ev.status >= 500 ? 'obs-bar-err' : ev.status >= 400 ? 'obs-bar-warn' : 'obs-bar-ok';
        const sel = selectedEventId === ev.id ? 'selected' : '';
        const aria = `${ev.client_name} ${ev.method} ${ev.path} HTTP ${ev.status} ${lat}ms`;
        return `<rect
          class="obs-bar ${cls} ${sel}"
          x="${x.toFixed(1)}"
          y="${y.toFixed(1)}"
          width="${barW.toFixed(1)}"
          height="${barH}"
          rx="3"
          tabindex="0"
          role="button"
          aria-label="${escapeHtml(aria)}"
          data-ev-id="${ev.id}"
          data-tip="${escapeHtml(`${ev.client_name} · ${ev.method} ${ev.path} · ${ev.status} · ${lat}ms · ${ev.model || 'auto'}`)}"
        />`;
      })
      .join('');

    let trendMarkup = '';
    if (points.length >= 2) {
      const baseY = padT + plotH;
      const linePts = points.map((p) => `${p.cx.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const areaD = `M ${points[0].cx.toFixed(1)} ${baseY} L ${points
        .map((p) => `${p.cx.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' L ')} L ${points[points.length - 1].cx.toFixed(1)} ${baseY} Z`;
      trendMarkup = `
        <path class="obs-area-path" fill="url(#obs-area-grad)" d="${areaD}" />
        <polyline class="obs-trend-line" points="${linePts}" />
      `;
    }

    const avgMarkup = `
      <line class="obs-avg-line" x1="${padL}" y1="${avgY}" x2="${W - padR}" y2="${avgY}" />
      <text class="obs-avg-label" x="${W - padR + 6}" y="${avgY + 3}" text-anchor="start">avg ${avgLat}ms</text>
    `;

    host.innerHTML = `<svg class="obs-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Request latency and HTTP status chart">
      ${defs}
      ${gridLines}
      ${trendMarkup}
      ${avgMarkup}
      ${bars}
    </svg>`;

    const showTip = (el) => {
      tooltip.textContent = el.getAttribute('data-tip') || '';
      tooltip.classList.remove('hidden');
    };
    const hideTip = () => tooltip.classList.add('hidden');

    host.querySelectorAll('.obs-bar').forEach((bar) => {
      bar.addEventListener('mouseenter', () => showTip(bar));
      bar.addEventListener('focus', () => showTip(bar));
      bar.addEventListener('mouseleave', hideTip);
      bar.addEventListener('blur', hideTip);
      bar.addEventListener('click', () => {
        selectedEventId = Number(bar.getAttribute('data-ev-id'));
        renderTraffic(currentSnap.traffic);
      });
      bar.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectedEventId = Number(bar.getAttribute('data-ev-id'));
          renderTraffic(currentSnap.traffic);
        }
      });
    });
  }

  function renderInspector(filtered) {
    const card = document.getElementById('inspector-card');
    const dict = I18N[uiLang];
    if (!filtered.length) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');

    const activeEv = filtered.find((e) => e.id === selectedEventId) || filtered[0];
    document.getElementById('inspector-meta').textContent =
      `${activeEv.client_name} · ${activeEv.method} ${activeEv.path} · HTTP ${activeEv.status} · ${activeEv.latency_ms}ms · ${formatTime(activeEv.timestamp_ms)}`;

    ['cal', 'resp', 'req'].forEach((tab) => {
      const btn = document.getElementById(`insp-tab-${tab}`);
      if (btn) {
        const active = inspectorView === tab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      }
    });

    const calBox = document.getElementById('inspector-calibrated');
    const preBox = document.getElementById('inspector-body');

    if (inspectorView === 'cal') {
      calBox.classList.remove('hidden');
      preBox.classList.add('hidden');
      const parsed = parseJsonSafe(activeEv.response_preview);
      const html = renderCalibratedAnswersHtml(parsed, dict);
      calBox.innerHTML =
        html || `<p class="muted-text sm-text">${escapeHtml(dict.noCalibratedData)}</p>`;
    } else {
      calBox.classList.add('hidden');
      preBox.classList.remove('hidden');
      const rawPayload =
        inspectorView === 'req' ? activeEv.request_preview : activeEv.response_preview;
      preBox.textContent = rawPayload ? formatJsonPreview(rawPayload) : '(empty)';
    }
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
    const metrics = computeTrafficMetrics(t);
    const events = t.events || [];
    const clients = t.clients || [];
    const latestId = events[0]?.id ?? 0;

    const renderKey = [
      uiLang,
      metrics.total,
      metrics.errorCount,
      metrics.inFlight,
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

    document.getElementById('traffic-tab-count').textContent =
      metrics.total > 0 ? String(metrics.total) : '';
    document.getElementById('kpi-total-count').textContent = String(metrics.total);
    document.getElementById('kpi-clients-count').textContent = String(metrics.clientsCount);
    document.getElementById('kpi-inflight-count').textContent = String(metrics.inFlight);
    document.getElementById('kpi-latency-text').textContent = `${metrics.avgLatencyMs} ms`;
    document.getElementById('kpi-error-count').textContent = String(metrics.errorCount);
    document.getElementById('traffic-pause-btn').textContent = trafficPaused
      ? dict.resumeLive
      : dict.pauseLive;

    const filterLabel = document.getElementById('traffic-filter-label');
    if (selectedClientFilter) {
      filterLabel.textContent = `Filtered: ${selectedClientFilter}`;
      filterLabel.classList.remove('hidden');
    } else {
      filterLabel.classList.add('hidden');
    }

    const clientsGrid = document.getElementById('traffic-clients-grid');
    if (!clients.length) {
      clientsGrid.innerHTML = `<span class="muted-text sm-text">${escapeHtml(dict.noClients)}</span>`;
    } else {
      const allSelected = selectedClientFilter === null ? 'selected' : '';
      clientsGrid.innerHTML = [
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

    document.getElementById('timeline-count-meta').textContent = `${filtered.length} events`;

    if (filtered.length && !filtered.some((e) => e.id === selectedEventId)) {
      selectedEventId = filtered[0].id;
    }

    const recent = filtered.slice(0, 28).reverse();
    renderObservatoryChart(recent);

    const listEl = document.getElementById('traffic-events-list');
    if (!filtered.length) {
      listEl.innerHTML = `<div class="event-row"><span class="muted-text">${escapeHtml(dict.noTraffic)}</span></div>`;
      renderInspector([]);
      return;
    }

    listEl.innerHTML = filtered
      .map((ev) => {
        const color = clientColor(ev.client_name);
        const stCls =
          ev.status >= 500 ? 'status-err' : ev.status >= 400 ? 'status-warn' : 'status-ok';
        const selCls = selectedEventId === ev.id ? 'selected' : '';
        return `<button type="button" role="option" aria-selected="${selectedEventId === ev.id}" class="event-row ${selCls}" data-ev-id="${ev.id}">
          <span class="event-left" dir="ltr">
            <span class="client-dot" style="background:${color}"></span>
            <span class="event-client">${escapeHtml(ev.client_name)}</span>
            <span class="event-path">${escapeHtml(ev.method)} ${escapeHtml(ev.path)}</span>
          </span>
          <span class="event-right" dir="ltr">
            ${ev.model ? `<span class="mono-muted">${escapeHtml(ev.model)}</span>` : ''}
            <span class="status-code ${stCls}">${ev.status}</span>
            <span class="mono-muted">${ev.latency_ms}ms</span>
            <span class="mono-muted">${formatTime(ev.timestamp_ms)}</span>
          </span>
        </button>`;
      })
      .join('');

    listEl.querySelectorAll('.event-row[data-ev-id]').forEach((row) => {
      row.addEventListener('click', () => {
        selectedEventId = Number(row.getAttribute('data-ev-id'));
        renderTraffic(currentSnap.traffic);
      });
    });

    renderInspector(filtered);
  }

  /* =========================================================================
     Connect Content & Playground Questions Builder
     ========================================================================= */

  function renderConnectContent() {
    const port = currentSnap?.status?.gateway_port || currentSnap?.gateway_port || 8100;
    const projectDir = document.getElementById('project_dir')?.value.trim() || '/path/to/laya-gateway';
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

    document.getElementById('guide-endpoints-list').innerHTML = ENDPOINTS.map(
      (ep) => `<span>${escapeHtml(ep)}</span>`,
    ).join('');

    document.getElementById('guide-mcp-list').innerHTML = MCP_TOOLS.map(
      (tool) => `<div class="mcp-row">
        <span class="mcp-name" dir="ltr">${tool}</span>
        <span class="muted-text">${escapeHtml(dict.mcpDescs[tool] || '')}</span>
      </div>`,
    ).join('');

    document.getElementById('guide-skill-code').textContent = `# macOS / Linux
mkdir -p ~/.gemini/config/skills
cp -R "${projectDir}/.agents/skills/laya-decision-api" ~/.gemini/config/skills/

# Windows (PowerShell)
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\\.gemini\\config\\skills" | Out-Null
Copy-Item -Recurse -Force "${projectDir}\\.agents\\skills\\laya-decision-api" "$env:USERPROFILE\\.gemini\\config\\skills\\laya-decision-api"`;

    const tips =
      uiLang === 'fa'
        ? [
            'قانون زبان فارسی: برای متون فارسی هرگز model="typed-decisions" ندهید؛ model را خالی یا "multilingual" بگذارید.',
            'دروازه اطمینان 0.70: پاسخ‌های با confidence پایین‌تر از 0.70 را به مدل LLM سیستم ۲ ارجاع دهید.',
            'حالت آفلاین: فایل‌های model.safetensors و tokenizer را در پوشه محلی مدل گذاشته و در بخش Engine تنظیم کنید.',
          ]
        : [
            'Persian routing rule: never force model="typed-decisions" on non-Latin text; omit model (None) or pass "multilingual".',
            'Confidence gate 0.70: route calibrated responses with confidence < 0.70 to a System-2 LLM fallback.',
            'Offline weights: place model.safetensors and tokenizer assets locally and configure paths under Engine -> Advanced.',
          ];
    document.getElementById('guide-tips-list').innerHTML = tips
      .map((t) => `<li>${escapeHtml(t)}</li>`)
      .join('');

    const sendBtn = document.getElementById('send-chat-prompt-btn');
    if (bridge.supportsChatSend) {
      sendBtn.classList.remove('hidden');
    } else {
      sendBtn.classList.add('hidden');
    }
  }

  function buildPlaygroundQuestions() {
    if (activePreset !== 'custom' && activePreset !== 'decide' && PRESETS[activePreset]) {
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

  function renderActiveQuestionsPreview() {
    const host = document.getElementById('active-questions-preview');
    if (!host) return;
    if (activePreset === 'decide') {
      host.innerHTML = `<div class="q-preview-row">
        <span class="q-preview-key" dir="ltr">/decide</span>
        <span class="q-preview-type" dir="ltr">json-schema</span>
        <span class="q-preview-inst">Structured typed decision extraction</span>
      </div>`;
      return;
    }
    const qs = buildPlaygroundQuestions();
    host.innerHTML = Object.entries(qs)
      .map(
        ([k, q]) => `<div class="q-preview-row">
          <span class="q-preview-key" dir="ltr">${escapeHtml(k)}</span>
          <span class="q-preview-type" dir="ltr">${escapeHtml(q.type || 'noul')}</span>
          <span class="q-preview-inst" dir="auto">${escapeHtml(q.instructions || '')}</span>
        </div>`,
      )
      .join('');
  }

  function applyPreset(name) {
    activePreset = name;
    document.querySelectorAll('.chip-btn[data-preset]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-preset') === name);
    });
    document.getElementById('custom-question-box').classList.toggle('hidden', name !== 'custom');
    document.getElementById('decide-schema-box').classList.toggle('hidden', name !== 'decide');
    document.getElementById('test-decide-btn').classList.toggle('hidden', name !== 'decide');
    document.getElementById('test-predict-btn').classList.toggle('hidden', name === 'decide');

    if (name === 'decide') {
      document.getElementById('test-input').value = PRESETS.decide.state;
      const schemaArea = document.getElementById('decide-schema-input');
      if (!schemaArea.value.trim()) {
        schemaArea.value = JSON.stringify(PRESETS.decide.schema, null, 2);
      }
    } else if (name !== 'custom' && PRESETS[name]) {
      document.getElementById('test-input').value = PRESETS[name].state;
    }
    updateScriptDetector();
    renderActiveQuestionsPreview();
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
    renderActiveQuestionsPreview();
    if (lastResultState) {
      renderResultCard(lastResultState.res, lastResultState.elapsedMs);
    }
  }

  /* =========================================================================
     Settings Form & Dirty Guard
     ========================================================================= */

  function setFormDirty(dirty) {
    formDirty = dirty;
    document.getElementById('form-dirty-indicator')?.classList.toggle('hidden', !dirty);
    document.getElementById('shared-sync-note')?.classList.toggle('hidden', dirty);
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
    document.getElementById('typed_decisions_model_path').value =
      cfg.typed_decisions_model_path || '';
    document.getElementById('max_loaded').value = cfg.max_loaded ?? 2;

    const apiInput = document.getElementById('api_key');
    apiInput.value = '';
    apiInput.placeholder = cfg.api_key_configured
      ? '•••••••• (configured — leave blank to keep)'
      : 'Leave blank for none';
    document
      .getElementById('clear-api-key-row')
      .classList.toggle('hidden', !cfg.api_key_configured);
    document.getElementById('clear_api_key').checked = false;

    document.getElementById('auto_start_on_request').checked = Boolean(cfg.auto_start_on_request);
    document.getElementById('preload').checked = Boolean(cfg.preload);
    setFormDirty(false);
    renderConnectContent();
    updateScriptDetector();
  }

  function collectConfig() {
    const emptyToNull = (v) => (v && v.trim() ? v.trim() : null);
    const gwPort = Number(document.getElementById('gateway_port').value);
    const bePort = Number(document.getElementById('backend_port').value);
    const maxLoaded = Number(document.getElementById('max_loaded').value);

    if (
      !Number.isInteger(gwPort) ||
      gwPort < 1024 ||
      gwPort > 65535 ||
      !Number.isInteger(bePort) ||
      bePort < 1024 ||
      bePort > 65535
    ) {
      throw new Error(I18N[uiLang].invalidPortErr);
    }
    if (!Number.isInteger(maxLoaded) || maxLoaded < 1 || maxLoaded > 3) {
      throw new Error(I18N[uiLang].invalidSlotsErr);
    }

    return {
      config: {
        project_lang: document.getElementById('project_lang').value,
        device: emptyToNull(document.getElementById('device').value),
        gateway_port: gwPort,
        backend_port: bePort,
        project_dir: document.getElementById('project_dir').value.trim(),
        python_path: emptyToNull(document.getElementById('python_path').value),
        multilingual_model_path: emptyToNull(
          document.getElementById('multilingual_model_path').value,
        ),
        english_model_path: emptyToNull(document.getElementById('english_model_path').value),
        typed_decisions_model_path: emptyToNull(
          document.getElementById('typed_decisions_model_path').value,
        ),
        max_loaded: maxLoaded,
        api_key: emptyToNull(document.getElementById('api_key').value),
        auto_start_on_request: document.getElementById('auto_start_on_request').checked,
        preload: document.getElementById('preload').checked,
      },
      clear_api_key: document.getElementById('clear_api_key').checked,
    };
  }

  async function refreshAll() {
    try {
      const snap = await bridge.getSnapshot();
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
      document.getElementById('logs-count-badge').textContent = `${logs.length} lines`;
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
    try {
      const { config, clear_api_key } = collectConfig();
      const res = await bridge.saveConfig({ config, clear_api_key, restart: restartBackend });
      if (res?.config) fillForm(res.config);
      else setFormDirty(false);
      showToast(
        restartBackend ? I18N[uiLang].restartedToast : I18N[uiLang].savedToast,
        'ok',
      );
      await refreshAll();
    } catch (err) {
      showToast(err.message || String(err), 'err');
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
      const res = await bridge.setupRuntime();
      if (res?.config) fillForm(res.config);
      showToast(I18N[uiLang].setupDoneToast, 'ok');
      await refreshAll();
    } catch (err) {
      showToast(err.message || String(err), 'err');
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
    const shell = document.getElementById('app-shell');
    if (shell) shell.dataset.runtime = bridge.runtime;

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn && !bridge.supportsThemeToggle) {
      themeBtn.classList.add('hidden');
    }

    applyI18n();
    applyPreset('urgency');
    await refreshAll();

    setInterval(() => {
      if (!document.hidden) refreshAll();
    }, 1500);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshAll();
    });

    // Theme toggle (standalone / Tauri)
    themeBtn?.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      userThemeOverride = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = userThemeOverride;
      try {
        localStorage.setItem('laya_theme', userThemeOverride);
      } catch {
        // ignore
      }
    });

    // Accessible RTL-aware tabs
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
      try {
        await copyToClipboard(`http://127.0.0.1:${port}`, I18N[uiLang].copiedUrlToast);
      } catch (err) {
        showToast(String(err), 'err');
      }
    });

    document.getElementById('lang-toggle-btn').addEventListener('click', async () => {
      uiLang = uiLang === 'fa' ? 'en' : 'fa';
      langSyncedFromPrefs = true;
      applyI18n();
      try {
        await bridge.saveUiPrefs({ lang: uiLang });
      } catch {
        // non-fatal
      }
    });

    document.getElementById('setup-runtime-btn').addEventListener('click', runRuntimeSetup);
    document.getElementById('settings-setup-btn').addEventListener('click', runRuntimeSetup);

    document.getElementById('toggle-backend-btn').addEventListener('click', async () => {
      const btn = document.getElementById('toggle-backend-btn');
      btn.disabled = true;
      try {
        await bridge.controlBackend('toggle');
        await refreshAll();
      } catch (err) {
        showToast(err.message || String(err), 'err');
      } finally {
        btn.disabled = false;
      }
    });

    // Playground presets & live script detector
    document.querySelectorAll('.chip-btn[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-preset')));
    });

    document.getElementById('test-input').addEventListener('input', updateScriptDetector);
    document.getElementById('custom-q-type').addEventListener('change', (e) => {
      document
        .getElementById('custom-criteria-wrap')
        .classList.toggle('hidden', e.target.value === 'noul');
      renderActiveQuestionsPreview();
    });
    document.getElementById('custom-q-inst').addEventListener('input', renderActiveQuestionsPreview);
    document
      .getElementById('custom-q-criteria')
      .addEventListener('input', renderActiveQuestionsPreview);

    const runPlaygroundAction = async (mode) => {
      const text = document.getElementById('test-input').value.trim();
      if (!text) {
        showToast(I18N[uiLang].emptyInputErr, 'err');
        return;
      }

      const routeBtn = document.getElementById('test-route-btn');
      const predBtn = document.getElementById('test-predict-btn');
      const decideBtn = document.getElementById('test-decide-btn');
      [routeBtn, predBtn, decideBtn].forEach((b) => {
        if (b) b.disabled = true;
      });
      document.getElementById('result-latency-pill').textContent = I18N[uiLang].callingLabel;

      const port = currentSnap?.status?.gateway_port || currentSnap?.gateway_port || 8100;
      const apiKey = document.getElementById('api_key')?.value.trim() || '';

      triggerTopologyPulse();
      const t0 = performance.now();
      try {
        let res;
        if (mode === 'decide') {
          let schema;
          try {
            schema = JSON.parse(document.getElementById('decide-schema-input').value);
          } catch {
            showToast(I18N[uiLang].invalidSchemaErr, 'err');
            return;
          }
          res = await bridge.testDecide({ state: text, schema }, { port, apiKey });
        } else if (mode === 'route') {
          res = await bridge.testRoute(
            { state: text, questions: buildPlaygroundQuestions() },
            { port, apiKey },
          );
        } else {
          res = await bridge.testPredict(
            { state: text, questions: buildPlaygroundQuestions() },
            { port, apiKey },
          );
        }
        const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
        renderResultCard(res, elapsedMs);
        await refreshAll();
      } catch (err) {
        const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
        renderResultCard({ http_status: 500, data: { error: err.message || String(err) } }, elapsedMs);
        showToast(err.message || String(err), 'err');
      } finally {
        [routeBtn, predBtn, decideBtn].forEach((b) => {
          if (b) b.disabled = false;
        });
      }
    };

    document.getElementById('test-route-btn').addEventListener('click', () => runPlaygroundAction('route'));
    document.getElementById('test-predict-btn').addEventListener('click', () => runPlaygroundAction('predict'));
    document.getElementById('test-decide-btn').addEventListener('click', () => runPlaygroundAction('decide'));
    document.getElementById('test-input').addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        runPlaygroundAction(activePreset === 'decide' ? 'decide' : 'predict');
      }
    });

    document.getElementById('copy-raw-json-btn').addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const txt = document.getElementById('test-output').textContent || '{}';
      try {
        await copyToClipboard(txt, I18N[uiLang].copiedPayloadToast);
      } catch (err) {
        showToast(String(err), 'err');
      }
    });

    document.getElementById('clear-logs-btn').addEventListener('click', async () => {
      await bridge.clearLogs();
      document.getElementById('logs-box').textContent = '';
      document.getElementById('logs-count-badge').textContent = '0 lines';
    });

    // Observatory toolbar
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
      await bridge.clearTraffic();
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
      const filtered = selectedClientFilter
        ? (currentSnap.traffic?.events || []).filter((e) => e.client_name === selectedClientFilter)
        : currentSnap.traffic?.events || [];
      const activeEv = filtered.find((e) => e.id === selectedEventId) || filtered[0];
      const payload =
        inspectorView === 'req'
          ? formatJsonPreview(activeEv?.request_preview)
          : formatJsonPreview(activeEv?.response_preview);
      try {
        await copyToClipboard(payload, I18N[uiLang].copiedPayloadToast);
      } catch (err) {
        showToast(String(err), 'err');
      }
    });

    // Connect actions
    document.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetId = btn.getAttribute('data-copy-target');
        const text = document.getElementById(targetId)?.textContent || '';
        try {
          await copyToClipboard(text);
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
      const prompt = document.getElementById('guide-agent-prompt').textContent || '';
      if (bridge.runtime === 'mock') {
        await copyToClipboard(prompt);
        showToast(I18N[uiLang].promptMockToast, 'ok');
        return;
      }
      const sent = await bridge.sendToChat(prompt);
      if (sent) showToast(I18N[uiLang].promptSentToast, 'ok');
    });

    // Settings form dirty protection & save
    const settingsForm = document.getElementById('settings-form');
    settingsForm.addEventListener('input', () => {
      setFormDirty(true);
      updateScriptDetector();
    });
    settingsForm.addEventListener('change', () => {
      setFormDirty(true);
      updateScriptDetector();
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
