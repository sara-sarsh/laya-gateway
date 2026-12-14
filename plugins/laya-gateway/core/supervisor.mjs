import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  buildBackendEnv,
  configFilePath,
  effectiveDefaultModel,
  resolvePythonExecutable,
} from './config.mjs';
import { httpJsonLoopback } from './http_loopback.mjs';
import { TrafficTracker } from './traffic.mjs';

const MAX_LOG_LINES = 300;
const HEALTH_POLL_INTERVAL_MS = 500;
const HEALTH_POLL_ATTEMPTS = 360;

export class BackendSupervisor {
  #config;
  #child = null;
  #state = 'stopped';
  #lastError = null;
  #logs = [];
  #traffic = new TrafficTracker();
  #lockChain = Promise.resolve();
  #externalPid = null;

  constructor(initialConfig) {
    this.#config = initialConfig;
  }

  get traffic() {
    return this.#traffic;
  }

  getConfig() {
    return { ...this.#config };
  }

  updateConfig(nextConfig) {
    this.#config = { ...nextConfig };
  }

  pushLog(line) {
    const text = String(line ?? '');
    if (!text) return;
    if (this.#logs.length >= MAX_LOG_LINES) {
      this.#logs.shift();
    }
    this.#logs.push(text);
  }

  getLogs() {
    return [...this.#logs];
  }

  clearLogs() {
    this.#logs = [];
  }

  #withLifecycleLock(fn) {
    const next = this.#lockChain.then(fn, fn);
    this.#lockChain = next.catch(() => {});
    return next;
  }

  async #probeBackendHealth(port) {
    try {
      const res = await httpJsonLoopback({
        port,
        method: 'GET',
        path: '/health',
        timeoutMs: 2500,
      });
      if (res.status >= 200 && res.status < 300 && res.data) {
        const models = Array.isArray(res.data.loaded_models)
          ? res.data.loaded_models.map(String)
          : [];
        return { ok: true, loadedModels: models };
      }
    } catch {
      // Backend not reachable yet.
    }
    return { ok: false, loadedModels: [] };
  }

  #isChildAlive() {
    return Boolean(this.#child && this.#child.exitCode === null && !this.#child.killed);
  }

  async status() {
    const cfg = this.getConfig();
    if (this.#child && this.#child.exitCode !== null) {
      const code = this.#child.exitCode;
      this.#child = null;
      if (code === 0) {
        this.#state = 'stopped';
      } else {
        this.#state = 'error';
        this.#lastError = `Backend exited with code ${code}`;
      }
    }

    let pid = this.#isChildAlive() ? this.#child.pid ?? null : this.#externalPid;
    let loadedModels = [];

    if (this.#state === 'running' || this.#state === 'starting') {
      const probe = await this.#probeBackendHealth(cfg.backend_port);
      if (probe.ok) {
        loadedModels = probe.loadedModels;
        if (this.#state === 'starting') {
          this.#state = 'running';
          this.#lastError = null;
        }
      } else if (this.#state === 'running' && !this.#isChildAlive()) {
        // Externally-attached Python backend went away.
        this.#state = 'stopped';
        this.#externalPid = null;
        pid = null;
      }
    }

    return {
      state: this.#state,
      pid,
      gateway_port: cfg.gateway_port,
      backend_port: cfg.backend_port,
      project_lang: cfg.project_lang,
      default_model: effectiveDefaultModel(cfg.project_lang),
      loaded_models: loadedModels,
      last_error: this.#lastError,
    };
  }

  ensureRunning() {
    return this.#withLifecycleLock(async () => {
      const current = await this.status();
      if (current.state === 'running') {
        return current;
      }
      return this.#startLocked();
    });
  }

  start() {
    return this.#withLifecycleLock(() => this.#startLocked());
  }

  async #startLocked() {
    const cfg = this.getConfig();
    if (this.#state === 'running' && this.#isChildAlive()) {
      return this.status();
    }

    // Reuse an already-healthy standalone backend on backend_port if one is running.
    const existing = await this.#probeBackendHealth(cfg.backend_port);
    if (existing.ok) {
      this.#state = 'running';
      this.#lastError = null;
      this.pushLog(`[gateway] Attached to running Python backend on port ${cfg.backend_port}`);
      return this.status();
    }

    this.#state = 'starting';
    this.#lastError = null;

    const projectDir = String(cfg.project_dir || '').trim();
    if (!projectDir) {
      const msg =
        'Laya project directory is not configured. Run Setup Runtime or point project_dir to the folder containing server.py.';
      this.#setError(msg);
      throw new Error(msg);
    }

    const serverPy = join(projectDir, 'server.py');
    if (!existsSync(serverPy)) {
      const msg = `server.py not found at ${serverPy}`;
      this.#setError(msg);
      throw new Error(msg);
    }

    const pythonBin = resolvePythonExecutable(cfg);
    const backendEnv = buildBackendEnv(cfg);
    this.pushLog(
      `[gateway] Starting backend: ${pythonBin} server.py (port ${cfg.backend_port}, lang=${cfg.project_lang})`,
    );

    let child;
    try {
      child = spawn(pythonBin, ['server.py'], {
        cwd: projectDir,
        env: { ...process.env, ...backendEnv },
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      });
    } catch (err) {
      const msg = `Failed to spawn Python backend (${pythonBin}): ${err.message}`;
      this.#setError(msg);
      throw new Error(msg);
    }

    this.#child = child;
    const pidFile = join(dirname(configFilePath()), `backend-${cfg.backend_port}.pid`);
    try {
      mkdirSync(dirname(pidFile), { recursive: true });
      writeFileSync(
        pidFile,
        JSON.stringify({ pid: child.pid, port: cfg.backend_port, started_at: Date.now() }),
        { encoding: 'utf-8', mode: 0o600 },
      );
    } catch {
      // Non-fatal if PID file cannot be written.
    }

    const attachLineReader = (stream) => {
      if (!stream) return;
      let buffer = '';
      stream.on('data', (chunk) => {
        buffer += chunk.toString('utf-8');
        let nlIdx = buffer.indexOf('\n');
        while (nlIdx !== -1) {
          const line = buffer.slice(0, nlIdx).replace(/\r$/, '');
          this.pushLog(line);
          buffer = buffer.slice(nlIdx + 1);
          nlIdx = buffer.indexOf('\n');
        }
      });
      stream.on('end', () => {
        if (buffer.trim()) this.pushLog(buffer.trim());
      });
    };

    attachLineReader(child.stdout);
    attachLineReader(child.stderr);

    let earlyExitMessage = null;
    child.once('error', (err) => {
      earlyExitMessage = `Failed spawning Python backend: ${err.message}`;
    });
    child.once('exit', (code, signal) => {
      if (this.#child === child) {
        this.#child = null;
      }
      try {
        unlinkSync(pidFile);
      } catch {
        // Already removed or absent.
      }
      if (this.#state === 'starting') {
        earlyExitMessage = `Backend exited prematurely (code=${code}, signal=${signal})`;
      } else if (this.#state === 'running' && code !== 0) {
        this.#setError(`Backend exited unexpectedly (code=${code}, signal=${signal})`);
      } else if (this.#state !== 'error') {
        this.#state = 'stopped';
      }
    });

    for (let i = 0; i < HEALTH_POLL_ATTEMPTS; i++) {
      await new Promise((r) => setTimeout(r, HEALTH_POLL_INTERVAL_MS));
      if (earlyExitMessage) {
        this.#setError(earlyExitMessage);
        throw new Error(earlyExitMessage);
      }
      const probe = await this.#probeBackendHealth(cfg.backend_port);
      if (probe.ok) {
        this.#state = 'running';
        this.#lastError = null;
        this.pushLog('[gateway] Python backend is healthy and ready');
        return this.status();
      }
    }

    const timeoutMsg = 'Timed out waiting for Python backend /health';
    this.#setError(timeoutMsg);
    throw new Error(timeoutMsg);
  }

  #setError(msg) {
    this.#state = 'error';
    this.#lastError = msg;
    this.pushLog(`[gateway:error] ${msg}`);
  }

  stop() {
    return this.#withLifecycleLock(() => this.#stopLocked());
  }

  async #stopLocked() {
    const child = this.#child;
    this.#child = null;
    this.#externalPid = null;
    this.#state = 'stopped';
    this.#lastError = null;

    if (child && child.exitCode === null) {
      this.pushLog('[gateway] Stopping Python backend...');
      await new Promise((resolve) => {
        let settled = false;
        const finish = () => {
          if (!settled) {
            settled = true;
            resolve();
          }
        };
        child.once('exit', finish);
        try {
          child.kill('SIGTERM');
        } catch {
          finish();
          return;
        }
        setTimeout(() => {
          if (!settled && child.exitCode === null) {
            try {
              child.kill('SIGKILL');
            } catch {
              // Ignore already-dead process.
            }
            setTimeout(finish, 400);
          }
        }, 2500);
      });
      this.pushLog('[gateway] Python backend stopped');
    }
    return this.status();
  }

  async toggle() {
    const current = await this.status();
    if (current.state === 'running' || current.state === 'starting') {
      return this.stop();
    }
    return this.start();
  }

  restart() {
    return this.#withLifecycleLock(async () => {
      await this.#stopLocked();
      return this.#startLocked();
    });
  }
}
