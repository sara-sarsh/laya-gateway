import { timingSafeEqual } from 'node:crypto';
import http from 'node:http';
import {
  effectiveDefaultModel,
  loadConfig,
  loadOrCreateAdminToken,
  normalizeConfig,
  saveConfig,
} from './config.mjs';
import { httpJsonLoopback, httpRequestLoopback } from './http_loopback.mjs';
import { BackendSupervisor } from './supervisor.mjs';
import { resolveClientName } from './traffic.mjs';

const MAX_BODY_BYTES = 16 * 1024 * 1024;
const BASE_HEADERS = {
  'X-Laya-Gateway': 'antigravity-node-hybrid',
};

function isAllowedLoopbackOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  const trimmed = origin.trim();
  if (
    trimmed === 'tauri://localhost' ||
    trimmed === 'http://tauri.localhost' ||
    trimmed === 'https://tauri.localhost'
  ) {
    return true;
  }
  return /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(trimmed);
}

function validateInferenceOrigin(headers = {}) {
  const orig = headers.origin;
  if (!orig) return { allowed: true, origin: null };
  if (isAllowedLoopbackOrigin(orig)) {
    return { allowed: true, origin: String(orig).trim() };
  }
  return { allowed: false, origin: null };
}

function buildCorsHeaders(corsOrigin) {
  if (!corsOrigin) return {};
  return {
    'Access-Control-Allow-Origin': corsOrigin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-API-Key, Authorization, X-Client-Name',
  };
}

function constantTimeEquals(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf-8');
  const bufB = Buffer.from(String(b || ''), 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function sanitizeConfig(cfg) {
  return {
    ...cfg,
    api_key: null,
    api_key_configured: Boolean(cfg.api_key && cfg.api_key.trim()),
  };
}

function writeJson(res, status, value, corsOrigin = null) {
  const payload = Buffer.from(JSON.stringify(value), 'utf-8');
  res.writeHead(status, {
    ...BASE_HEADERS,
    ...buildCorsHeaders(corsOrigin),
    'Content-Type': 'application/json',
    'Content-Length': String(payload.length),
  });
  res.end(payload);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body exceeds 16 MB limit'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', (err) => reject(Object.assign(err, { statusCode: 400 })));
  });
}

export class HybridGateway {
  #owner;
  #version;
  #adminToken;
  #supervisor;
  #server = null;
  #boundPort = null;
  #attachedPort = null;
  #mode = 'stopped'; // 'embedded' | 'attached' | 'stopped'
  #externalOwner = null;
  #externalPid = null;
  #watchdogTimer = null;
  #autoWatchdog;
  #allowEmbed;
  #reconcileLock = Promise.resolve();

  constructor({
    owner = 'antigravity-plugin',
    version = '3.2.0',
    autoWatchdog = true,
    allowEmbed = true,
    adminToken = undefined,
  } = {}) {
    this.#owner = owner;
    this.#version = version;
    this.#adminToken = adminToken === undefined ? loadOrCreateAdminToken() : adminToken;
    this.#autoWatchdog = autoWatchdog;
    this.#allowEmbed = allowEmbed;
    this.#supervisor = new BackendSupervisor(loadConfig());
  }

  #adminHeaders() {
    return this.#adminToken ? { 'X-Laya-Admin-Token': this.#adminToken } : {};
  }

  get mode() {
    return this.#mode;
  }

  get activePort() {
    return this.#boundPort ?? this.#attachedPort ?? this.#supervisor.getConfig().gateway_port;
  }

  get externalOwner() {
    return this.#externalOwner;
  }

  get supervisor() {
    return this.#supervisor;
  }

  #withReconcileLock(fn) {
    const next = this.#reconcileLock.then(fn, fn);
    this.#reconcileLock = next.catch(() => {});
    return next;
  }

  async #probeExternalGateway(port) {
    try {
      const infoRes = await httpJsonLoopback({
        port,
        method: 'GET',
        path: '/gateway/info',
        timeoutMs: 800,
      });
      if (infoRes.status === 200 && infoRes.data?.service === 'laya-gateway') {
        return {
          found: true,
          owner: infoRes.data.owner || 'external-gateway',
          pid: infoRes.data.pid ?? null,
          hasManagementApi: true,
        };
      }
    } catch {
      // Fall through to status/health probe for older gateway builds.
    }

    try {
      const statusRes = await httpJsonLoopback({
        port,
        method: 'GET',
        path: '/gateway/status',
        timeoutMs: 800,
      });
      if (statusRes.status === 200 && statusRes.data && typeof statusRes.data.state === 'string') {
        return {
          found: true,
          owner: 'desktop-tauri',
          pid: statusRes.data.pid ?? null,
          hasManagementApi: false,
        };
      }
    } catch {
      // Not listening or not Laya Gateway.
    }

    try {
      const healthRes = await httpJsonLoopback({
        port,
        method: 'GET',
        path: '/health',
        timeoutMs: 800,
      });
      if (healthRes.status === 200 && healthRes.data?.service === 'laya-gateway') {
        return {
          found: true,
          owner: 'external-gateway',
          pid: null,
          hasManagementApi: false,
        };
      }
    } catch {
      // Port appears free or unreachable.
    }

    return { found: false };
  }

  start() {
    return this.#withReconcileLock(async () => {
      await this.#reconcileLocked();
      if (this.#autoWatchdog && !this.#watchdogTimer) {
        this.#watchdogTimer = setInterval(() => {
          this.reconcile().catch(() => {});
        }, 3000);
        this.#watchdogTimer.unref?.();
      }
      return this.getModeInfo();
    });
  }

  reconcile() {
    return this.#withReconcileLock(() => this.#reconcileLocked());
  }

  async #reconcileLocked() {
    const diskCfg = loadConfig();
    if (this.#mode === 'embedded' && this.#server) {
      if (diskCfg.gateway_port === this.#boundPort) {
        return;
      }
      // Gateway port changed on disk: rebind cleanly.
      await this.#closeEmbeddedServer();
    }

    if (this.#mode === 'attached') {
      const targetPort = this.#attachedPort ?? diskCfg.gateway_port;
      const probe = await this.#probeExternalGateway(targetPort);
      if (probe.found && diskCfg.gateway_port === targetPort) {
        this.#externalOwner = probe.owner;
        this.#externalPid = probe.pid ?? null;
        this.#supervisor.updateConfig(diskCfg);
        return;
      }
      this.#supervisor.pushLog(
        `[hybrid] External gateway on :${targetPort} went offline or port changed; reconciling`,
      );
      this.#mode = 'stopped';
      this.#attachedPort = null;
      this.#externalOwner = null;
      this.#externalPid = null;
    }

    this.#supervisor.updateConfig(diskCfg);
    const probe = await this.#probeExternalGateway(diskCfg.gateway_port);
    if (probe.found) {
      this.#mode = 'attached';
      this.#boundPort = null;
      this.#attachedPort = diskCfg.gateway_port;
      this.#externalOwner = probe.owner;
      this.#externalPid = probe.pid ?? null;
      this.#supervisor.pushLog(
        `[hybrid] Attached to running gateway (${this.#externalOwner}) on 127.0.0.1:${diskCfg.gateway_port}`,
      );
      return;
    }

    if (!this.#allowEmbed) {
      this.#mode = 'stopped';
      return;
    }

    const bound = await this.#tryBindEmbedded(diskCfg.gateway_port);
    if (bound) {
      this.#mode = 'embedded';
      this.#boundPort = diskCfg.gateway_port;
      this.#attachedPort = null;
      this.#externalOwner = null;
      this.#externalPid = null;
      this.#supervisor.pushLog(
        `[hybrid] Embedded HTTP Gateway listening on http://127.0.0.1:${diskCfg.gateway_port}`,
      );
    } else {
      // Another process grabbed the port simultaneously: attach to it instead of failing.
      const retryProbe = await this.#probeExternalGateway(diskCfg.gateway_port);
      if (retryProbe.found) {
        this.#mode = 'attached';
        this.#boundPort = null;
        this.#attachedPort = diskCfg.gateway_port;
        this.#externalOwner = retryProbe.owner;
        this.#externalPid = retryProbe.pid ?? null;
      } else {
        throw new Error(`Port ${diskCfg.gateway_port} is occupied by a non-Laya process`);
      }
    }
  }

  #tryBindEmbedded(port) {
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        this.#handleHttpConnection(req, res).catch((err) => {
          if (!res.headersSent) {
            writeJson(res, 500, { detail: err.message || 'Internal gateway error' });
          } else {
            res.end();
          }
        });
      });

      const onError = (err) => {
        if (err && err.code === 'EADDRINUSE') {
          server.close(() => resolve(false));
          return;
        }
        reject(err);
      };

      server.once('error', onError);
      server.listen(port, '127.0.0.1', () => {
        server.removeListener('error', onError);
        this.#server = server;
        resolve(true);
      });
    });
  }

  async #closeEmbeddedServer() {
    const srv = this.#server;
    this.#server = null;
    this.#boundPort = null;
    if (srv) {
      await new Promise((resolve) => {
        srv.close(() => resolve());
        srv.closeAllConnections?.();
      });
    }
  }

  async stop() {
    if (this.#watchdogTimer) {
      clearInterval(this.#watchdogTimer);
      this.#watchdogTimer = null;
    }
    await this.#closeEmbeddedServer();
    if (this.#mode === 'embedded') {
      await this.#supervisor.stop();
    }
    this.#mode = 'stopped';
  }

  async #handleHttpConnection(req, res) {
    const rawTarget = req.url || '/';
    const path = rawTarget.split('?')[0] || '/';

    if (req.method === 'OPTIONS') {
      if (path.startsWith('/gateway/')) {
        writeJson(res, 403, { detail: 'Preflight to /gateway/* is forbidden' });
        return;
      }
      const originCheck = validateInferenceOrigin(req.headers);
      if (!originCheck.allowed) {
        writeJson(res, 403, { detail: 'Non-loopback origin blocked' });
        return;
      }
      res.writeHead(204, {
        ...BASE_HEADERS,
        ...buildCorsHeaders(originCheck.origin),
        'Content-Length': '0',
      });
      res.end();
      return;
    }

    let body = Buffer.alloc(0);
    try {
      body = await readRequestBody(req);
    } catch (err) {
      writeJson(res, err.statusCode || 400, { detail: err.message });
      return;
    }

    if (
      await this.#handleManagementRoute(
        req.method || 'GET',
        rawTarget,
        path,
        req.headers,
        body,
        res,
      )
    ) {
      return;
    }

    const originCheck = validateInferenceOrigin(req.headers);
    if (!originCheck.allowed) {
      writeJson(res, 403, { detail: 'Non-loopback origin blocked' });
      return;
    }
    const corsOrigin = originCheck.origin;

    const clientName = resolveClientName(req.headers);
    const startedAt = Date.now();
    const releaseInFlight = this.#supervisor.traffic.beginRequest();

    try {
      if (path === '/health') {
        const st = await this.#supervisor.status();
        if (st.state === 'running') {
          const { status, bodyBuffer } = await this.#forwardToBackend(
            req.method || 'GET',
            rawTarget,
            req.headers,
            body,
            res,
            corsOrigin,
          );
          this.#supervisor.traffic.record({
            clientName,
            method: req.method || 'GET',
            path,
            status,
            latencyMs: Date.now() - startedAt,
            requestBody: body,
            responseBody: bodyBuffer,
          });
          return;
        }

        const readyPayload = {
          status: 'gateway_ready',
          service: 'laya-gateway',
          ready: true,
          backend_running: false,
          backend_state: st.state,
          gateway_port: st.gateway_port,
          backend_port: st.backend_port,
          project_lang: st.project_lang,
          default_model: st.default_model,
          loaded_models: [],
        };
        const respBuf = Buffer.from(JSON.stringify(readyPayload), 'utf-8');
        res.writeHead(200, {
          ...BASE_HEADERS,
          ...buildCorsHeaders(corsOrigin),
          'Content-Type': 'application/json',
          'Content-Length': String(respBuf.length),
        });
        res.end(respBuf);
        this.#supervisor.traffic.record({
          clientName,
          method: req.method || 'GET',
          path,
          status: 200,
          latencyMs: Date.now() - startedAt,
          requestBody: body,
          responseBody: respBuf,
        });
        return;
      }

      const cfg = this.#supervisor.getConfig();
      const current = await this.#supervisor.status();
      if (current.state !== 'running') {
        if (cfg.auto_start_on_request) {
          try {
            await this.#supervisor.ensureRunning();
          } catch (err) {
            const errBuf = Buffer.from(
              JSON.stringify({ detail: `Backend failed to auto-start: ${err.message}` }),
              'utf-8',
            );
            writeJson(res, 503, JSON.parse(errBuf.toString('utf-8')), corsOrigin);
            this.#supervisor.traffic.record({
              clientName,
              method: req.method || 'GET',
              path,
              status: 503,
              latencyMs: Date.now() - startedAt,
              requestBody: body,
              responseBody: errBuf,
            });
            return;
          }
        } else {
          const errPayload = { detail: 'Laya backend is stopped (auto-start disabled)' };
          const errBuf = Buffer.from(JSON.stringify(errPayload), 'utf-8');
          writeJson(res, 503, errPayload, corsOrigin);
          this.#supervisor.traffic.record({
            clientName,
            method: req.method || 'GET',
            path,
            status: 503,
            latencyMs: Date.now() - startedAt,
            requestBody: body,
            responseBody: errBuf,
          });
          return;
        }
      }

      const { status, bodyBuffer } = await this.#forwardToBackend(
        req.method || 'GET',
        rawTarget,
        req.headers,
        body,
        res,
        corsOrigin,
      );
      this.#supervisor.traffic.record({
        clientName,
        method: req.method || 'GET',
        path,
        status,
        latencyMs: Date.now() - startedAt,
        requestBody: body,
        responseBody: bodyBuffer,
      });
    } finally {
      releaseInFlight();
    }
  }

  #isAdminAuthorized(reqHeaders) {
    if (!this.#adminToken) return true;
    const provided = reqHeaders['x-laya-admin-token'];
    if (!provided || typeof provided !== 'string') return false;
    return constantTimeEquals(provided.trim(), this.#adminToken);
  }

  async #handleManagementRoute(method, rawTarget, path, reqHeaders, body, res) {
    if (!path.startsWith('/gateway/')) {
      return false;
    }

    if (reqHeaders.origin) {
      writeJson(res, 403, { detail: 'Browser cross-origin requests to /gateway/* are forbidden' });
      return true;
    }

    if (method === 'GET' && path === '/gateway/info') {
      writeJson(res, 200, {
        service: 'laya-gateway',
        owner: this.#owner,
        version: this.#version,
        pid: process.pid,
        auth_required: Boolean(this.#adminToken),
      });
      return true;
    }

    if (method === 'GET' && path === '/gateway/status') {
      writeJson(res, 200, await this.#supervisor.status());
      return true;
    }

    if (!this.#isAdminAuthorized(reqHeaders)) {
      writeJson(res, 401, { detail: 'Invalid or missing X-Laya-Admin-Token' });
      return true;
    }

    if (method === 'GET' && path === '/gateway/traffic') {
      writeJson(res, 200, this.#supervisor.traffic.snapshot());
      return true;
    }

    if (method === 'POST' && path === '/gateway/traffic/clear') {
      this.#supervisor.traffic.clear();
      writeJson(res, 200, { ok: true });
      return true;
    }

    if (method === 'GET' && path === '/gateway/logs') {
      writeJson(res, 200, { logs: this.#supervisor.getLogs() });
      return true;
    }

    if (method === 'POST' && path === '/gateway/logs/clear') {
      this.#supervisor.clearLogs();
      writeJson(res, 200, { ok: true });
      return true;
    }

    if (method === 'GET' && path === '/gateway/config') {
      writeJson(res, 200, sanitizeConfig(this.#supervisor.getConfig()));
      return true;
    }

    if (method === 'POST' && path === '/gateway/config') {
      let parsed;
      try {
        parsed = JSON.parse(body.toString('utf-8') || '{}');
      } catch (err) {
        writeJson(res, 400, { detail: `Invalid JSON: ${err.message}` });
        return true;
      }

      const restart =
        typeof parsed.restart === 'boolean'
          ? parsed.restart
          : rawTarget.includes('restart=true');
      const clearApiKey = Boolean(parsed.clear_api_key);
      const cfgPayload = parsed.config && typeof parsed.config === 'object' ? parsed.config : parsed;
      const existing = this.#supervisor.getConfig();
      const mergedInput = { ...existing, ...cfgPayload };
      if (!clearApiKey && (!cfgPayload.api_key || !String(cfgPayload.api_key).trim())) {
        mergedInput.api_key = existing.api_key;
      } else if (clearApiKey) {
        mergedInput.api_key = null;
      }
      const saved = saveConfig(normalizeConfig(mergedInput));
      const prevGatewayPort = existing.gateway_port;
      this.#supervisor.updateConfig(saved);

      let status = null;
      if (restart) {
        try {
          status = await this.#supervisor.restart();
        } catch (err) {
          writeJson(res, 500, { detail: err.message });
          return true;
        }
      }
      writeJson(res, 200, { ok: true, config: sanitizeConfig(saved), status });
      if (saved.gateway_port !== prevGatewayPort) {
        setTimeout(() => {
          this.reconcile().catch(() => {});
        }, 50);
      }
      return true;
    }

    if (method === 'POST' && path === '/gateway/control') {
      let parsed = {};
      try {
        parsed = JSON.parse(body.toString('utf-8') || '{}');
      } catch {
        parsed = {};
      }
      const action = String(parsed.action || '').trim().toLowerCase();
      try {
        let st;
        if (action === 'start') st = await this.#supervisor.start();
        else if (action === 'stop') st = await this.#supervisor.stop();
        else if (action === 'toggle') st = await this.#supervisor.toggle();
        else if (action === 'restart') st = await this.#supervisor.restart();
        else {
          writeJson(res, 400, { detail: `Unsupported control action: ${action}` });
          return true;
        }
        writeJson(res, 200, st);
      } catch (err) {
        writeJson(res, 500, { detail: err.message });
      }
      return true;
    }

    writeJson(res, 405, { detail: 'Method or path not allowed' });
    return true;
  }

  async #forwardToBackend(method, target, inHeaders, body, res, corsOrigin = null) {
    const cfg = this.#supervisor.getConfig();
    const fwdHeaders = {};
    for (const key of ['content-type', 'x-api-key', 'authorization', 'accept', 'x-client-name']) {
      if (inHeaders[key]) fwdHeaders[key] = inHeaders[key];
    }

    try {
      const backendResp = await httpRequestLoopback({
        port: cfg.backend_port,
        method,
        path: target,
        headers: fwdHeaders,
        body,
        timeoutMs: 180000,
      });
      const contentType = backendResp.headers['content-type'] || 'application/json';
      res.writeHead(backendResp.status, {
        ...BASE_HEADERS,
        ...buildCorsHeaders(corsOrigin),
        'Content-Type': contentType,
        'Content-Length': String(backendResp.bodyBuffer.length),
      });
      res.end(backendResp.bodyBuffer);
      return { status: backendResp.status, bodyBuffer: backendResp.bodyBuffer };
    } catch (err) {
      const errPayload = Buffer.from(
        JSON.stringify({ detail: `Failed forwarding to Python backend: ${err.message}` }),
        'utf-8',
      );
      res.writeHead(502, {
        ...BASE_HEADERS,
        ...buildCorsHeaders(corsOrigin),
        'Content-Type': 'application/json',
        'Content-Length': String(errPayload.length),
      });
      res.end(errPayload);
      return { status: 502, bodyBuffer: errPayload };
    }
  }

  getModeInfo() {
    return {
      mode: this.#mode,
      owner: this.#mode === 'attached' ? this.#externalOwner : this.#owner,
      gateway_port: this.activePort,
      external_pid: this.#externalPid,
    };
  }

  async getStatus() {
    if (this.#mode === 'attached') {
      const res = await httpJsonLoopback({
        port: this.activePort,
        method: 'GET',
        path: '/gateway/status',
        timeoutMs: 2500,
      });
      if (res.status === 200 && res.data) return res.data;
    }
    return this.#supervisor.status();
  }

  async getTraffic() {
    if (this.#mode === 'attached') {
      const res = await httpJsonLoopback({
        port: this.activePort,
        method: 'GET',
        path: '/gateway/traffic',
        headers: this.#adminHeaders(),
        timeoutMs: 2500,
      });
      if (res.status === 200 && res.data) return res.data;
    }
    return this.#supervisor.traffic.snapshot();
  }

  async clearTraffic() {
    if (this.#mode === 'attached') {
      const res = await httpJsonLoopback({
        port: this.activePort,
        method: 'POST',
        path: '/gateway/traffic/clear',
        headers: this.#adminHeaders(),
        timeoutMs: 2500,
      });
      if (res.status === 200) return { ok: true };
    }
    this.#supervisor.traffic.clear();
    return { ok: true };
  }

  async getLogs() {
    if (this.#mode === 'attached') {
      try {
        const res = await httpJsonLoopback({
          port: this.activePort,
          method: 'GET',
          path: '/gateway/logs',
          headers: this.#adminHeaders(),
          timeoutMs: 2500,
        });
        if (res.status === 200 && Array.isArray(res.data?.logs)) {
          return res.data.logs;
        }
      } catch {
        // Fallback for older desktop binaries without /gateway/logs.
      }
      return [
        '[hybrid] Attached to Desktop Laya Gateway.',
        '[hybrid] Live logs are visible in the Desktop Control Panel unless running v3.0.0+.',
      ];
    }
    return this.#supervisor.getLogs();
  }

  async clearLogs() {
    if (this.#mode === 'attached') {
      try {
        const res = await httpJsonLoopback({
          port: this.activePort,
          method: 'POST',
          path: '/gateway/logs/clear',
          headers: this.#adminHeaders(),
          timeoutMs: 2500,
        });
        if (res.status === 200) return { ok: true };
      } catch {
        // Ignore on older desktop builds.
      }
    }
    this.#supervisor.clearLogs();
    return { ok: true };
  }

  async getConfig() {
    if (this.#mode === 'attached') {
      try {
        const res = await httpJsonLoopback({
          port: this.activePort,
          method: 'GET',
          path: '/gateway/config',
          headers: this.#adminHeaders(),
          timeoutMs: 2500,
        });
        if (res.status === 200 && res.data && res.data.gateway_port) {
          return {
            ...normalizeConfig(res.data),
            api_key_configured: Boolean(res.data.api_key_configured),
          };
        }
      } catch {
        // Fallback to shared config file on disk.
      }
      return sanitizeConfig(loadConfig());
    }
    return sanitizeConfig(this.#supervisor.getConfig());
  }

  async saveConfig(nextCfg, { restart = false, clearApiKey = false } = {}) {
    const existingRaw = loadConfig();
    const mergedInput = { ...existingRaw, ...nextCfg };
    if (!clearApiKey && (!nextCfg?.api_key || !String(nextCfg.api_key).trim())) {
      mergedInput.api_key = existingRaw.api_key;
    } else if (clearApiKey) {
      mergedInput.api_key = null;
    }
    const merged = normalizeConfig(mergedInput);

    if (this.#mode === 'attached') {
      let res = null;
      try {
        res = await httpJsonLoopback({
          port: this.activePort,
          method: 'POST',
          path: '/gateway/config',
          headers: this.#adminHeaders(),
          body: { config: merged, restart, clear_api_key: clearApiKey },
          timeoutMs: 45000,
        });
      } catch {
        res = null;
      }
      if (res && res.status === 200 && res.data?.ok) {
        return res.data;
      }
      if (res && res.status >= 400 && res.status !== 404 && res.status !== 405) {
        throw new Error(res.data?.detail || `HTTP ${res.status}`);
      }
      const saved = saveConfig(merged);
      return { ok: true, config: sanitizeConfig(saved), status: null };
    }

    const saved = saveConfig(merged);
    const prevPort = this.#supervisor.getConfig().gateway_port;
    this.#supervisor.updateConfig(saved);
    let status = null;
    if (restart) {
      status = await this.#supervisor.restart();
    }
    if (saved.gateway_port !== prevPort) {
      await this.reconcile();
    }
    return { ok: true, config: sanitizeConfig(saved), status };
  }

  async controlBackend(action) {
    const cleanAction = String(action || '').trim().toLowerCase();
    if (this.#mode === 'attached') {
      const res = await httpJsonLoopback({
        port: this.activePort,
        method: 'POST',
        path: '/gateway/control',
        headers: this.#adminHeaders(),
        body: { action: cleanAction },
        timeoutMs: 50000,
      });
      if (res.status === 200 && res.data) return res.data;
      if (res.status === 404 || res.status === 405) {
        throw new Error(
          'Attached Desktop Laya Gateway appears older than v3.0.0 and lacks /gateway/control. Update Laya Gateway.app or quit it so the plugin runs in embedded mode.',
        );
      }
      throw new Error(res.data?.detail || `Desktop gateway control returned HTTP ${res.status}`);
    }

    if (cleanAction === 'start') return this.#supervisor.start();
    if (cleanAction === 'stop') return this.#supervisor.stop();
    if (cleanAction === 'toggle') return this.#supervisor.toggle();
    if (cleanAction === 'restart') return this.#supervisor.restart();
    throw new Error(`Unsupported control action: ${cleanAction}`);
  }

  async callGatewayApi(method, path, bodyObj = null, extraHeaders = {}) {
    await this.reconcile();
    const rawCfg = loadConfig();
    const headers = { ...extraHeaders };
    if (rawCfg.api_key && !headers['X-API-Key'] && !headers['x-api-key']) {
      headers['X-API-Key'] = rawCfg.api_key;
    }
    return httpJsonLoopback({
      port: this.activePort,
      method,
      path,
      headers,
      body: bodyObj,
      timeoutMs: 180000,
    });
  }

  async getSnapshot() {
    await this.reconcile();
    const [status, traffic, logs, config] = await Promise.all([
      this.getStatus().catch((err) => ({
        state: 'error',
        gateway_port: this.activePort,
        backend_port: loadConfig().backend_port,
        project_lang: loadConfig().project_lang,
        default_model: effectiveDefaultModel(loadConfig().project_lang),
        loaded_models: [],
        last_error: err.message,
      })),
      this.getTraffic().catch(() => ({
        events: [],
        clients: [],
        total_requests: 0,
        error_requests: 0,
        active_in_flight: 0,
      })),
      this.getLogs().catch(() => []),
      this.getConfig().catch(() => loadConfig()),
    ]);

    return {
      ...this.getModeInfo(),
      status,
      traffic,
      logs,
      config,
    };
  }
}
