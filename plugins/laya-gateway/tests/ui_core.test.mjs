import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_JS_PATH = path.resolve(__dirname, '../sidecars/laya_board/app.js');

function loadCore() {
  const code = fs.readFileSync(APP_JS_PATH, 'utf-8');
  const sandbox = {
    globalThis: {},
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    Promise,
    Error,
    RegExp,
    console,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: 'sidecars/laya_board/app.js' });
  const core = sandbox.__LAYA_GATEWAY_CORE__;
  if (!core) throw new Error('__LAYA_GATEWAY_CORE__ was not exported');
  return core;
}

const core = loadCore();

test('detectScript classifies English, Persian, mixed, and empty inputs accurately', () => {
  const en = core.detectScript('Payment webhook returning HTTP 502 timeouts.');
  assert.equal(en.script, 'latin');
  assert.equal(en.recommendedModel, 'english');
  assert.equal(en.checkpointName, 'ModernBERT-large');

  const fa = core.detectScript('کاربر گزارش داده که فاکتور در پنل نمایش داده نمی‌شود.');
  assert.equal(fa.script, 'persian');
  assert.equal(fa.recommendedModel, 'multilingual');
  assert.equal(fa.checkpointName, 'mmBERT-base');
  assert.ok(fa.persianCount > 10);

  const mixed = core.detectScript('HTTP 504 پس از پرداخت');
  assert.equal(mixed.script, 'mixed-persian');
  assert.equal(mixed.recommendedModel, 'multilingual');

  const empty = core.detectScript('   ');
  assert.equal(empty.script, 'empty');
});

test('resolveRouting honors overrides and warns on Persian text with typed-decisions', () => {
  const autoFa = core.resolveRouting('رشد شاخص کل بورس در معاملات امروز', 'auto');
  assert.equal(autoFa.model, 'multilingual');
  assert.equal(autoFa.warning, null);

  const warned = core.resolveRouting('رشد شاخص کل بورس در معاملات امروز', 'typed-decisions');
  assert.equal(warned.model, 'typed-decisions');
  assert.equal(warned.warning, 'persian_typed_decisions');

  const okTyped = core.resolveRouting('Checkout timeout in EU region', 'typed-decisions');
  assert.equal(okTyped.model, 'typed-decisions');
  assert.equal(okTyped.warning, null);
});

test('formatAnswerMetrics evaluates 0.70 gate across noul, choice, and score legend labels', () => {
  assert.equal(core.ESCALATION_THRESHOLD, 0.7);

  const highNoul = core.formatAnswerMetrics({ type: 'noul', noul: 0.94, confidence: 0.94 });
  assert.equal(highNoul.verdict, 'YES');
  assert.equal(highNoul.shouldEscalate, false);

  const lowNoul = core.formatAnswerMetrics({ type: 'noul', noul: 0.42, confidence: 0.58 });
  assert.equal(lowNoul.verdict, 'NO');
  assert.equal(lowNoul.shouldEscalate, true);

  const choice = core.formatAnswerMetrics({
    type: 'choice',
    choice: 'billing',
    confidence: 0.85,
    probabilities: { backend: 0.1, billing: 0.85, frontend: 0.05 },
  });
  assert.equal(choice.kind, 'choice');
  assert.equal(choice.winner, 'billing');
  assert.equal(choice.distribution[0].option, 'billing');
  assert.equal(choice.shouldEscalate, false);

  const legendScore = core.formatAnswerMetrics({
    type: 'score',
    score: 2.0,
    confidence: 0.64,
    legend: { '0': 'Frustrated', '1': 'Neutral', '2': 'Satisfied', '3': 'Delighted' },
  });
  assert.equal(legendScore.kind, 'score');
  assert.deepEqual(legendScore.criteria, ['Frustrated', 'Neutral', 'Satisfied', 'Delighted']);
  assert.equal(legendScore.activeLabel, 'Satisfied');
  assert.equal(legendScore.shouldEscalate, true);
});

test('GatewayBridge auto-detects sidecar, tauri (preserving api_key), and mock runtimes', async () => {
  const calls = [];
  const sidecarBridge = core.createGatewayBridge({
    win: {
      sidecar: {
        conversationId: 'conv-1',
        agent: { sendMessage: async () => {} },
        ui: { setTabTitle: () => {} },
        fetch: async (url, opts) => {
          calls.push(`${opts.method || 'GET'} ${url}`);
          return { ok: true, json: async () => ({ ok: true }) };
        },
      },
    },
  });
  assert.equal(sidecarBridge.runtime, 'sidecar');
  assert.equal(sidecarBridge.supportsChatSend, true);
  assert.equal(sidecarBridge.supportsThemeToggle, false);
  await sidecarBridge.getSnapshot();
  await sidecarBridge.testDecide({ state: 'Outage', schema: core.DEFAULT_DECIDE_SCHEMA });
  await sidecarBridge.controlBackend('toggle');
  await sidecarBridge.clearLogs();
  await sidecarBridge.clearTraffic();
  assert.deepEqual(calls, [
    'GET /api/snapshot',
    'POST /api/test-decide',
    'POST /api/control',
    'POST /api/logs/clear',
    'POST /api/traffic/clear',
  ]);

  // Tauri runtime preserves saved api_key when saving blank field unless clear_api_key=true
  let savedConfigOnDisk = { gateway_port: 8100, project_lang: 'auto', api_key: 'top-secret' };
  const ipcCalls = [];
  const tauriBridge = core.createGatewayBridge({
    win: {
      __TAURI__: {
        core: {
          invoke: async (cmd, args) => {
            ipcCalls.push(cmd);
            if (cmd === 'get_status') return { state: 'running', gateway_port: 8100 };
            if (cmd === 'get_logs') return ['boot ok'];
            if (cmd === 'get_traffic') return { events: [], clients: [], total_requests: 0 };
            if (cmd === 'get_config') return { ...savedConfigOnDisk };
            if (cmd === 'save_config') {
              savedConfigOnDisk = { ...args.config };
              return null;
            }
            return { ok: true };
          },
        },
      },
    },
  });
  assert.equal(tauriBridge.runtime, 'tauri');
  const snapTauri = await tauriBridge.getSnapshot();
  assert.equal(snapTauri.config.api_key, null);
  assert.equal(snapTauri.config.api_key_configured, true);

  await tauriBridge.saveConfig({
    config: { gateway_port: 8200, api_key: null },
    clear_api_key: false,
    restart: true,
  });
  assert.equal(savedConfigOnDisk.gateway_port, 8200);
  assert.equal(savedConfigOnDisk.api_key, 'top-secret');

  await tauriBridge.saveConfig({
    config: { gateway_port: 8200, api_key: null },
    clear_api_key: true,
    restart: false,
  });
  assert.equal(savedConfigOnDisk.api_key, null);
  assert.ok(ipcCalls.includes('restart_backend'));
});

test('GatewayBridge mock mode returns server-compatible predict, route, and decide payloads', async () => {
  const bridge = core.createGatewayBridge({ win: {} });
  assert.equal(bridge.runtime, 'mock');

  const snap0 = await bridge.getSnapshot();
  assert.equal(snap0.status.state, 'running');
  const initialTotal = snap0.traffic.total_requests;

  const faRes = await bridge.testPredict({
    state: 'خطای ۵۰۴ پس از پرداخت موفق در درگاه بانکی',
    questions: {
      is_urgent: { type: 'noul', instructions: 'نیاز به پیگیری فوری دارد؟' },
    },
  });
  assert.equal(faRes.http_status, 200);
  assert.equal(faRes.data.routing.model, 'multilingual');
  assert.ok(faRes.data.answers.is_urgent.noul > 0.7);

  const decideRes = await bridge.testDecide({
    state: 'EU checkout 502 spike after deploy #492',
    schema: core.DEFAULT_DECIDE_SCHEMA,
  });
  assert.equal(decideRes.http_status, 200);
  assert.equal(decideRes.data.result.values.requires_paging, true);
  assert.equal(decideRes.data.result.values.owner_team, 'payments');
  assert.ok(decideRes.data.result.confidence.requires_paging > 0.7);

  const snap1 = await bridge.getSnapshot();
  assert.equal(snap1.traffic.total_requests, initialTotal + 2);
});
