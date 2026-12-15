import { existsSync, realpathSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadUiPrefs, saveUiPrefs } from '../../core/config.mjs';
import {
  inspectEnvironment,
  invalidateEnvironmentCache,
  setupRuntimeEnvironment,
} from '../../core/environment.mjs';
import { HybridGateway } from '../../core/hybrid_gateway.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

class FallbackResponse {
  constructor(body, { contentType = 'text/plain', status = 200, headers } = {}) {
    this.body = body;
    this.contentType = contentType;
    this.status = status;
    this.headers = headers;
  }
}

async function loadSidecarSdk() {
  try {
    return await import('sidecar_sdk');
  } catch {
    const userSdkPath = join(
      homedir(),
      '.gemini',
      'antigravity',
      'lib',
      'node_modules',
      'sidecar_sdk',
      'index.mjs',
    );
    if (existsSync(userSdkPath)) {
      return await import(pathToFileURL(userSdkPath).href);
    }
    throw new Error('Antigravity sidecar_sdk module not found');
  }
}

export async function createLayaBoardApp({
  app = null,
  ResponseCtor = null,
  gateway = new HybridGateway({ owner: 'antigravity-sidecar' }),
} = {}) {
  let sidecarApp = app;
  let Resp = ResponseCtor;
  if (!sidecarApp || !Resp) {
    try {
      const sdk = await loadSidecarSdk();
      sidecarApp = sidecarApp || new sdk.SidecarApp();
      Resp = Resp || sdk.Response;
    } catch (err) {
      if (!sidecarApp) throw err;
      Resp = Resp || FallbackResponse;
    }
  }
  const ResponseCtorResolved = Resp;

  sidecarApp.page('/', () => readFileSync(join(__dirname, 'index.html'), 'utf-8'));

  sidecarApp.api(
    '/styles.css',
    () =>
      new ResponseCtorResolved(readFileSync(join(__dirname, 'styles.css'), 'utf-8'), {
        contentType: 'text/css; charset=utf-8',
      }),
    'GET',
  );

  sidecarApp.api(
    '/app.js',
    () =>
      new ResponseCtorResolved(readFileSync(join(__dirname, 'app.js'), 'utf-8'), {
        contentType: 'application/javascript; charset=utf-8',
      }),
    'GET',
  );

  sidecarApp.api(
    '/api/snapshot',
    async () => {
      const snap = await gateway.getSnapshot();
      const environment = await inspectEnvironment(snap.config);
      return {
        ...snap,
        environment,
        ui_prefs: loadUiPrefs(),
      };
    },
    'GET',
  );

  sidecarApp.api('/api/config', async () => gateway.getConfig(), 'GET');

  sidecarApp.api('/api/config', async (data) => {
    const cfgPayload = data?.config && typeof data.config === 'object' ? data.config : data || {};
    invalidateEnvironmentCache();
    return gateway.saveConfig(cfgPayload, {
      restart: Boolean(data?.restart),
      clearApiKey: Boolean(data?.clear_api_key),
    });
  });

  sidecarApp.api('/api/control', async (data) => {
    const status = await gateway.controlBackend(data?.action || '');
    return { ...gateway.getModeInfo(), status };
  });

  sidecarApp.api('/api/setup', async () => {
    const cfg = await gateway.getConfig();
    const res = await setupRuntimeEnvironment({
      cfg,
      onLog: (line) => gateway.supervisor.pushLog(line),
    });
    await gateway.reconcile();
    return res;
  });

  sidecarApp.api('/api/ui-prefs', async (data) => {
    const allowed = {};
    if (data?.lang === 'en' || data?.lang === 'fa') {
      allowed.lang = data.lang;
    }
    return saveUiPrefs(allowed);
  });

  sidecarApp.api('/api/logs/clear', async () => gateway.clearLogs());
  sidecarApp.api('/api/traffic/clear', async () => gateway.clearTraffic());

  sidecarApp.api('/api/test-route', async (data) => {
    const res = await gateway.callGatewayApi('POST', '/route', data, {
      'X-Client-Name': 'antigravity-ui',
    });
    return { http_status: res.status, data: res.data };
  });

  sidecarApp.api('/api/test-predict', async (data) => {
    const res = await gateway.callGatewayApi('POST', '/predict', data, {
      'X-Client-Name': 'antigravity-ui',
    });
    return { http_status: res.status, data: res.data };
  });

  sidecarApp.api('/api/test-decide', async (data) => {
    const res = await gateway.callGatewayApi('POST', '/decide', data, {
      'X-Client-Name': 'antigravity-ui',
    });
    return { http_status: res.status, data: res.data };
  });

  return {
    sidecarApp,
    gateway,
    async start() {
      await gateway.start();
      await sidecarApp.run();
    },
    async close() {
      await gateway.stop();
      await sidecarApp.close();
    },
  };
}

const isEntrypoint = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isEntrypoint) {
  const board = await createLayaBoardApp();
  const shutdown = async () => {
    await board.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  await board.start();
}
