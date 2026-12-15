import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { loadConfig, loadOrCreateAdminToken, saveConfig } from '../core/config.mjs';
import { inspectEnvironment } from '../core/environment.mjs';
import { httpJsonLoopback } from '../core/http_loopback.mjs';
import { HybridGateway } from '../core/hybrid_gateway.mjs';
import { createMcpServer } from '../mcp/laya_mcp.mjs';
import { createLayaBoardApp } from '../sidecars/laya_board/main.mjs';

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
  });
}

function createTempEnv() {
  const dir = mkdtempSync(join(tmpdir(), 'laya-hybrid-test-'));
  const prevCfgEnv = process.env.LAYA_GATEWAY_CONFIG_PATH;
  process.env.LAYA_GATEWAY_CONFIG_PATH = join(dir, 'config.json');
  return {
    dir,
    cleanup() {
      if (prevCfgEnv === undefined) {
        delete process.env.LAYA_GATEWAY_CONFIG_PATH;
      } else {
        process.env.LAYA_GATEWAY_CONFIG_PATH = prevCfgEnv;
      }
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

test('embedded gateway responds /health without waking backend and records blocked traffic', async () => {
  const env = createTempEnv();
  const gwPort = await getFreePort();
  const backendPort = await getFreePort();
  saveConfig({
    project_lang: 'fa',
    gateway_port: gwPort,
    backend_port: backendPort,
    project_dir: env.dir,
    auto_start_on_request: false,
  });

  const gw = new HybridGateway({ owner: 'antigravity-plugin', autoWatchdog: false });
  try {
    const modeInfo = await gw.start();
    assert.equal(modeInfo.mode, 'embedded');
    assert.equal(modeInfo.owner, 'antigravity-plugin');

    const infoRes = await httpJsonLoopback({ port: gwPort, method: 'GET', path: '/gateway/info' });
    assert.equal(infoRes.status, 200);
    assert.equal(infoRes.data.owner, 'antigravity-plugin');

    const healthRes = await httpJsonLoopback({ port: gwPort, method: 'GET', path: '/health' });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.data.status, 'gateway_ready');
    assert.equal(healthRes.data.backend_running, false);
    assert.equal(healthRes.data.default_model, 'multilingual');

    const blockedRes = await httpJsonLoopback({
      port: gwPort,
      method: 'POST',
      path: '/predict',
      headers: { 'X-Client-Name': 'sample-client' },
      body: { state: 'رشد شاخص بورس' },
    });
    assert.equal(blockedRes.status, 503);

    const traffic = await gw.getTraffic();
    assert.equal(traffic.total_requests, 2);
    assert.equal(traffic.error_requests, 1);
    assert.equal(traffic.events[0].client_name, 'sample-client');

    // Security check: unauthenticated /gateway/config is 401 and external Origin is 403.
    const unauthCfg = await httpJsonLoopback({
      port: gwPort,
      method: 'GET',
      path: '/gateway/config',
    });
    assert.equal(unauthCfg.status, 401);

    const evilOrigin = await httpJsonLoopback({
      port: gwPort,
      method: 'GET',
      path: '/health',
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(evilOrigin.status, 403);

    const evilMgmt = await httpJsonLoopback({
      port: gwPort,
      method: 'GET',
      path: '/gateway/info',
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(evilMgmt.status, 403);
  } finally {
    await gw.stop();
    env.cleanup();
  }
});

test('embedded gateway auto-starts python server.py on demand and tracks model traffic', async () => {
  const env = createTempEnv();
  const gwPort = await getFreePort();
  const backendPort = await getFreePort();

  // Minimal stdlib mock server.py simulating Laya FastAPI backend.
  writeFileSync(
    join(env.dir, 'server.py'),
    `import json, os
from http.server import BaseHTTPRequestHandler, HTTPServer

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args): pass
    def do_GET(self):
        if self.path == '/health':
            self._send(200, {'status': 'ok', 'loaded_models': ['multilingual']})
        else:
            self._send(404, {'detail': 'not found'})
    def do_POST(self):
        length = int(self.headers.get('content-length', '0'))
        _ = self.rfile.read(length) if length else b''
        if self.path == '/predict':
            self._send(200, {
                'status': 'success',
                'result': {
                    'routing': {'model': 'multilingual'},
                    'answers': {'is_positive': {'type': 'noul', 'noul': 0.91, 'confidence': 0.91}}
                }
            })
        else:
            self._send(404, {'detail': 'not found'})
    def _send(self, code, data):
        raw = json.dumps(data).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

HTTPServer(('127.0.0.1', int(os.environ['LAYA_PORT'])), Handler).serve_forever()
`,
    'utf-8',
  );

  saveConfig({
    project_lang: 'fa',
    gateway_port: gwPort,
    backend_port: backendPort,
    project_dir: env.dir,
    python_path: process.platform === 'win32' ? 'python' : 'python3',
    auto_start_on_request: true,
  });

  const gw = new HybridGateway({ owner: 'antigravity-plugin', autoWatchdog: false });
  try {
    await gw.start();
    const res = await gw.callGatewayApi(
      'POST',
      '/predict',
      {
        state: 'گزارش فروش مثبت بود',
        questions: { is_positive: { type: 'noul', instructions: 'آیا مثبت است؟' } },
      },
      { 'X-Client-Name': 'sample-client' },
    );
    assert.equal(res.status, 200);
    assert.equal(res.data.result.routing.model, 'multilingual');

    const snap = await gw.getSnapshot();
    assert.equal(snap.status.state, 'running');
    assert.deepEqual(snap.status.loaded_models, ['multilingual']);
    assert.equal(snap.traffic.total_requests, 1);
    assert.equal(snap.traffic.clients[0].client_name, 'sample-client');
    assert.equal(snap.traffic.clients[0].last_model, 'multilingual');
  } finally {
    await gw.stop();
    env.cleanup();
  }
});

test('hybrid plugin attaches to running desktop gateway and fails over to embedded on exit', async () => {
  const env = createTempEnv();
  const sharedPort = await getFreePort();
  const backendPort = await getFreePort();
  saveConfig({
    project_lang: 'fa',
    gateway_port: sharedPort,
    backend_port: backendPort,
    project_dir: env.dir,
    auto_start_on_request: false,
  });

  const desktopGw = new HybridGateway({ owner: 'desktop-tauri', autoWatchdog: false });
  const pluginGw = new HybridGateway({ owner: 'antigravity-plugin', autoWatchdog: false });

  try {
    const deskMode = await desktopGw.start();
    assert.equal(deskMode.mode, 'embedded');

    const plugMode = await pluginGw.start();
    assert.equal(plugMode.mode, 'attached');
    assert.equal(plugMode.owner, 'desktop-tauri');

    // Traffic hitting sharedPort is handled by desktopGw and visible through pluginGw.
    await httpJsonLoopback({
      port: sharedPort,
      method: 'GET',
      path: '/health',
      headers: { 'X-Client-Name': 'sample-client' },
    });
    const trafficViaPlugin = await pluginGw.getTraffic();
    assert.equal(trafficViaPlugin.total_requests, 1);
    assert.equal(trafficViaPlugin.clients[0].client_name, 'sample-client');

    // Saving config via plugin proxies to desktopGw and preserves api_key if omitted.
    const adminToken = loadOrCreateAdminToken();
    assert.ok(adminToken.length >= 32);
    await pluginGw.saveConfig({ api_key: 'my-local-secret' });
    const saveRes = await pluginGw.saveConfig({ project_lang: 'en' });
    assert.equal(saveRes.ok, true);
    assert.equal(saveRes.config.api_key, null);
    assert.equal(saveRes.config.api_key_configured, true);
    assert.equal(loadConfig().api_key, 'my-local-secret');
    const deskCfg = await desktopGw.getConfig();
    assert.equal(deskCfg.project_lang, 'en');
    assert.equal(deskCfg.api_key, null);
    assert.equal(deskCfg.api_key_configured, true);

    // Simulate closing Desktop App -> plugin fails over cleanly to embedded mode on the same port.
    await desktopGw.stop();
    await pluginGw.reconcile();
    assert.equal(pluginGw.mode, 'embedded');

    const infoAfter = await httpJsonLoopback({
      port: sharedPort,
      method: 'GET',
      path: '/gateway/info',
    });
    assert.equal(infoAfter.status, 200);
    assert.equal(infoAfter.data.owner, 'antigravity-plugin');
  } finally {
    await pluginGw.stop();
    await desktopGw.stop();
    env.cleanup();
  }
});

test('MCP server exposes 5 tools and blocks unsafe english override on Persian input', async () => {
  const env = createTempEnv();
  const gwPort = await getFreePort();
  const backendPort = await getFreePort();
  saveConfig({
    project_lang: 'fa',
    gateway_port: gwPort,
    backend_port: backendPort,
    project_dir: env.dir,
    auto_start_on_request: false,
  });

  const gw = new HybridGateway({ owner: 'antigravity-mcp', autoWatchdog: false });
  const mcp = createMcpServer({ gateway: gw });

  try {
    const initResp = await mcp.handleMessage({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2024-11-05' },
    });
    assert.equal(initResp.result.serverInfo.name, 'laya-gateway');

    const listResp = await mcp.handleMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const names = listResp.result.tools.map((t) => t.name);
    assert.deepEqual(names, ['laya_status', 'laya_control', 'laya_route', 'laya_predict', 'laya_decide']);

    const statusResp = await mcp.handleMessage({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'laya_status', arguments: {} },
    });
    const statusJson = JSON.parse(statusResp.result.content[0].text);
    assert.equal(statusJson.mode, 'embedded');
    assert.equal(statusJson.config.project_lang, 'fa');

    const guardResp = await mcp.handleMessage({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'laya_route',
        arguments: {
          state: 'رشد شاخص کل بورس',
          model: 'english',
          questions: { q: { type: 'noul', instructions: 'مثبت؟' } },
        },
      },
    });
    assert.equal(guardResp.result.isError, true);
    assert.match(guardResp.result.content[0].text, /Blocked unsafe model override/);
  } finally {
    await mcp.close();
    env.cleanup();
  }
});

test('Sidecar board registers static assets and hybrid snapshot/config routes', async () => {
  const env = createTempEnv();
  const gwPort = await getFreePort();
  const backendPort = await getFreePort();
  saveConfig({
    project_lang: 'auto',
    gateway_port: gwPort,
    backend_port: backendPort,
    project_dir: env.dir,
    auto_start_on_request: false,
  });

  const pages = new Map();
  const apis = new Map();
  const mockApp = {
    page(path, handler) {
      pages.set(path, handler);
    },
    api(path, handler, method = 'POST') {
      apis.set(`${method.toUpperCase()} ${path}`, handler);
    },
    async run() {},
    async close() {},
  };

  const gw = new HybridGateway({ owner: 'antigravity-sidecar', autoWatchdog: false });
  const board = await createLayaBoardApp({ app: mockApp, gateway: gw });

  try {
    await board.start();
    const html = await pages.get('/')();
    assert.match(html, /Laya Gateway/);
    assert.match(html, /\/preload\.js/);
    assert.match(html, /Content-Security-Policy/);
    assert.match(html, /setup-card/);
    assert.match(html, /id="toast"/);
    assert.match(html, /id="tabbtn-playground"/);
    assert.match(html, /id="tabbtn-traffic"/);
    assert.match(html, /id="tabbtn-connect"/);
    assert.match(html, /id="tabbtn-settings"/);
    assert.match(html, /id="result-card"/);
    assert.match(html, /id="inspector-card"/);
    assert.match(html, /id="logs-details"/);
    assert.match(html, /id="topology-svg"/);
    assert.match(html, /id="ram-slots-grid"/);
    assert.match(html, /id="decide-schema-input"/);
    assert.match(html, /class="preset-row"/);

    assert.equal(apis.has('POST /api/test-decide'), true);

    const cssResp = await apis.get('GET /styles.css')();
    assert.equal(cssResp.contentType, 'text/css; charset=utf-8');
    assert.match(cssResp.body, /--ease-out/);

    const jsResp = await apis.get('GET /app.js')();
    assert.equal(jsResp.contentType, 'application/javascript; charset=utf-8');
    assert.match(jsResp.body, /PRESETS/);

    const snap = await apis.get('GET /api/snapshot')();
    assert.equal(snap.mode, 'embedded');
    assert.equal(snap.status.state, 'stopped');
    assert.equal(typeof snap.environment.hardware_hint, 'string');
    assert.equal(snap.environment.server_py_exists, false);

    const uiPrefs = await apis.get('POST /api/ui-prefs')({ lang: 'en' });
    assert.equal(uiPrefs.lang, 'en');

    const envRes = await inspectEnvironment(snap.config, { force: true });
    assert.equal(envRes.ready, false);

    const cleared = await apis.get('POST /api/traffic/clear')({});
    assert.equal(cleared.ok, true);
  } finally {
    await board.close();
    env.cleanup();
  }
});
