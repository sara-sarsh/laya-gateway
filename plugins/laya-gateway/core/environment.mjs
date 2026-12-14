import { execFile, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import {
  pluginRootDir,
  pluginRuntimeDir,
  resolvePythonExecutable,
  saveConfig,
} from './config.mjs';

const execFileAsync = promisify(execFile);
const CACHE_TTL_MS = 15000;

let cachedProbe = { key: '', at: 0, value: null };
let activeSetupPromise = null;

function findUvBinary() {
  const candidates = [
    join(homedir(), '.local', 'bin', process.platform === 'win32' ? 'uv.exe' : 'uv'),
    join(homedir(), '.cargo', 'bin', process.platform === 'win32' ? 'uv.exe' : 'uv'),
    '/opt/homebrew/bin/uv',
    '/usr/local/bin/uv',
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return null;
}

async function checkUvOnPath() {
  const known = findUvBinary();
  if (known) return known;
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    const { stdout } = await execFileAsync(cmd, ['uv'], { timeout: 2000 });
    const first = stdout.trim().split(/\r?\n/)[0]?.trim();
    return first || null;
  } catch {
    return null;
  }
}

async function checkPythonPackages(pythonExe) {
  try {
    const script =
      'import importlib.util, json; mods=["fastapi","uvicorn","pydantic","httpx","laya"]; ' +
      'missing=[m for m in mods if importlib.util.find_spec(m) is None]; ' +
      'print(json.dumps({"missing": missing}))';
    const { stdout } = await execFileAsync(pythonExe, ['-c', script], { timeout: 5000 });
    const parsed = JSON.parse(stdout.trim() || '{}');
    const missing = Array.isArray(parsed.missing) ? parsed.missing : ['unknown'];
    return { ok: missing.length === 0, missing };
  } catch {
    return { ok: false, missing: ['python-unreachable'] };
  }
}

function detectCachedModels(cfg) {
  const found = [];
  if (cfg.multilingual_model_path && existsSync(cfg.multilingual_model_path)) {
    found.push('multilingual(local)');
  }
  if (cfg.english_model_path && existsSync(cfg.english_model_path)) {
    found.push('english(local)');
  }
  if (cfg.typed_decisions_model_path && existsSync(cfg.typed_decisions_model_path)) {
    found.push('typed-decisions(local)');
  }

  const hfHub = join(homedir(), '.cache', 'huggingface', 'hub');
  if (existsSync(hfHub)) {
    try {
      const entries = readdirSync(hfHub);
      if (entries.some((e) => e.includes('laya') || e.includes('mmBERT') || e.includes('ModernBERT'))) {
        found.push('hf-cache');
      }
    } catch {
      // Ignore unreadable cache folder.
    }
  }
  return found;
}

function detectHardwareHint() {
  if (process.platform === 'darwin' && process.arch === 'arm64') {
    return 'Apple Silicon (MPS / CPU)';
  }
  return `${process.platform}/${process.arch}`;
}

export function invalidateEnvironmentCache() {
  cachedProbe = { key: '', at: 0, value: null };
}

export async function inspectEnvironment(cfg, { force = false } = {}) {
  const pythonExe = resolvePythonExecutable(cfg);
  const projectDir = String(cfg.project_dir || '').trim();
  const bundledDir = join(pluginRootDir(), 'backend');
  const runtimeDir = pluginRuntimeDir();

  const resolvedProjectDir =
    projectDir && existsSync(join(projectDir, 'server.py'))
      ? projectDir
      : existsSync(join(bundledDir, 'server.py'))
        ? bundledDir
        : existsSync(join(runtimeDir, 'server.py'))
          ? runtimeDir
          : projectDir;

  const serverPyExists = Boolean(
    resolvedProjectDir && existsSync(join(resolvedProjectDir, 'server.py')),
  );

  const cacheKey = `${resolvedProjectDir}|${pythonExe}|${cfg.multilingual_model_path || ''}|${cfg.english_model_path || ''}`;
  if (!force && cachedProbe.value && cachedProbe.key === cacheKey && Date.now() - cachedProbe.at < CACHE_TTL_MS) {
    return cachedProbe.value;
  }

  const [uvPath, pkgResult] = await Promise.all([
    checkUvOnPath(),
    checkPythonPackages(pythonExe),
  ]);

  const venvExists =
    Boolean(resolvedProjectDir && existsSync(join(resolvedProjectDir, '.venv'))) ||
    existsSync(join(runtimeDir, 'venv'));

  const result = {
    ready: serverPyExists && pkgResult.ok,
    setup_in_progress: Boolean(activeSetupPromise),
    server_py_exists: serverPyExists,
    server_py_dir: resolvedProjectDir || null,
    bundled_backend_available: existsSync(join(bundledDir, 'server.py')),
    uv_path: uvPath,
    python_executable: pythonExe,
    venv_exists: venvExists,
    packages_ready: pkgResult.ok,
    missing_packages: pkgResult.missing,
    hardware_hint: detectHardwareHint(),
    cached_models: detectCachedModels(cfg),
    runtime_dir: runtimeDir,
  };

  cachedProbe = { key: cacheKey, at: Date.now(), value: result };
  return result;
}

function runStreaming(cmd, args, { cwd, onLog }) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const forward = (stream) => {
      if (!stream) return;
      let buf = '';
      stream.on('data', (chunk) => {
        buf += chunk.toString('utf-8');
        let idx = buf.indexOf('\n');
        while (idx !== -1) {
          onLog?.(`[setup] ${buf.slice(0, idx).replace(/\r$/, '')}`);
          buf = buf.slice(idx + 1);
          idx = buf.indexOf('\n');
        }
      });
      stream.on('end', () => {
        if (buf.trim()) onLog?.(`[setup] ${buf.trim()}`);
      });
    };
    forward(child.stdout);
    forward(child.stderr);
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

export function stageBundledBackend(targetDir) {
  const bundledDir = join(pluginRootDir(), 'backend');
  mkdirSync(targetDir, { recursive: true });
  for (const name of ['server.py', 'config.py', 'schemas.py', 'laya_client.py', 'requirements-server.txt']) {
    const src = join(bundledDir, name);
    if (existsSync(src)) {
      copyFileSync(src, join(targetDir, name));
    }
  }
}

export async function setupRuntimeEnvironment({ cfg, onLog } = {}) {
  if (activeSetupPromise) {
    return activeSetupPromise;
  }

  activeSetupPromise = (async () => {
    try {
      const runtimeDir = pluginRuntimeDir();
      mkdirSync(runtimeDir, { recursive: true });

      let targetProjectDir = String(cfg?.project_dir || '').trim();
      if (!targetProjectDir || !existsSync(join(targetProjectDir, 'server.py'))) {
        const bundledDir = join(pluginRootDir(), 'backend');
        if (existsSync(join(bundledDir, 'server.py'))) {
          stageBundledBackend(runtimeDir);
          targetProjectDir = runtimeDir;
          onLog?.(`[setup] Staged Laya backend files into ${runtimeDir}`);
        } else {
          throw new Error('Cannot locate server.py or bundled backend templates');
        }
      }

      const venvDir = join(runtimeDir, 'venv');
      const venvPython =
        process.platform === 'win32'
          ? join(venvDir, 'Scripts', 'python.exe')
          : join(venvDir, 'bin', 'python');

      const reqFile = existsSync(join(pluginRootDir(), 'backend', 'requirements-server.txt'))
        ? join(pluginRootDir(), 'backend', 'requirements-server.txt')
        : join(targetProjectDir, 'requirements.txt');

      const uvPath = await checkUvOnPath();
      if (uvPath) {
        onLog?.(`[setup] Creating isolated Python environment using uv (${uvPath})...`);
        if (!existsSync(venvPython)) {
          await runStreaming(uvPath, ['venv', venvDir], { cwd: runtimeDir, onLog });
        }
        onLog?.(`[setup] Installing Laya server dependencies from ${reqFile}...`);
        await runStreaming(
          uvPath,
          ['pip', 'install', '--python', venvPython, '-r', reqFile],
          { cwd: runtimeDir, onLog },
        );
      } else {
        const sysPy = process.platform === 'win32' ? 'python' : 'python3';
        onLog?.(`[setup] Creating Python venv with ${sysPy} (uv not found)...`);
        if (!existsSync(venvPython)) {
          await runStreaming(sysPy, ['-m', 'venv', venvDir], { cwd: runtimeDir, onLog });
        }
        onLog?.('[setup] Installing Laya server dependencies via pip...');
        await runStreaming(venvPython, ['-m', 'pip', 'install', '-r', reqFile], {
          cwd: runtimeDir,
          onLog,
        });
      }

      const saved = saveConfig({
        ...cfg,
        project_dir: targetProjectDir,
        python_path: venvPython,
      });
      invalidateEnvironmentCache();
      onLog?.('[setup] Runtime setup complete! You can now start the backend.');
      return {
        ok: true,
        config: saved,
        environment: await inspectEnvironment(saved, { force: true }),
      };
    } finally {
      activeSetupPromise = null;
    }
  })();

  return activeSetupPromise;
}
