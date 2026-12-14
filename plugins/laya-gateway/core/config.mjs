import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(__dirname, '..');

export function pluginRootDir() {
  return PLUGIN_ROOT;
}

export function pluginRuntimeDir() {
  const explicit = process.env.LAYA_PLUGIN_RUNTIME_DIR?.trim();
  if (explicit) return explicit;
  const agyData = process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR?.trim();
  if (agyData) return join(agyData, 'runtime');
  return join(homedir(), '.gemini', 'antigravity', 'plugin_data', 'laya-gateway', 'runtime');
}

function findServerPyInAncestors(startDir) {
  let current = resolve(startDir);
  while (true) {
    if (existsSync(join(current, 'server.py'))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}

export function detectDefaultProjectDir() {
  const envDir = process.env.LAYA_PROJECT_DIR?.trim();
  if (envDir && existsSync(join(envDir, 'server.py'))) {
    return envDir;
  }

  const markerPath = join(PLUGIN_ROOT, '.laya-project-dir');
  if (existsSync(markerPath)) {
    try {
      const marked = readFileSync(markerPath, 'utf-8').trim();
      if (marked && existsSync(join(marked, 'server.py'))) {
        return marked;
      }
    } catch {
      // Ignore unreadable marker file and continue probing.
    }
  }

  const bundledBackend = join(PLUGIN_ROOT, 'backend');
  if (existsSync(join(bundledBackend, 'server.py'))) {
    return bundledBackend;
  }

  const fromPlugin = findServerPyInAncestors(PLUGIN_ROOT);
  if (fromPlugin) return fromPlugin;

  const fromCwd = findServerPyInAncestors(process.cwd());
  if (fromCwd) return fromCwd;

  const runtimeDir = pluginRuntimeDir();
  if (existsSync(join(runtimeDir, 'server.py'))) {
    return runtimeDir;
  }

  return '';
}

export function configFilePath() {
  const custom = process.env.LAYA_GATEWAY_CONFIG_PATH?.trim();
  if (custom) {
    return custom;
  }
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', 'laya-gateway', 'config.json');
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || join(homedir(), 'AppData', 'Roaming');
    return join(appData, 'laya-gateway', 'config.json');
  }
  const xdg = process.env.XDG_CONFIG_HOME || join(homedir(), '.config');
  return join(xdg, 'laya-gateway', 'config.json');
}

export function adminTokenFilePath() {
  return join(dirname(configFilePath()), 'admin.token');
}

export function loadOrCreateAdminToken() {
  const tokenPath = adminTokenFilePath();
  try {
    const existing = readFileSync(tokenPath, 'utf-8').trim();
    if (existing.length >= 32) {
      return existing;
    }
  } catch {
    // Generate a new token below.
  }
  const token = randomBytes(32).toString('hex');
  mkdirSync(dirname(tokenPath), { recursive: true });
  writeFileSync(tokenPath, `${token}\n`, { encoding: 'utf-8', mode: 0o600 });
  return token;
}

export function uiPrefsFilePath() {
  return join(dirname(configFilePath()), 'ui-prefs.json');
}

export function loadUiPrefs() {
  try {
    const raw = readFileSync(uiPrefsFilePath(), 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveUiPrefs(prefs = {}) {
  const current = loadUiPrefs();
  const next = { ...current, ...(prefs && typeof prefs === 'object' ? prefs : {}) };
  const path = uiPrefsFilePath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`, 'utf-8');
  return next;
}

export function defaultConfig() {
  return {
    project_lang: 'auto',
    device: null,
    gateway_port: 8100,
    backend_port: 8101,
    project_dir: detectDefaultProjectDir(),
    python_path: null,
    multilingual_model_path: null,
    english_model_path: null,
    typed_decisions_model_path: null,
    max_loaded: 2,
    api_key: null,
    auto_start_on_request: true,
    preload: false,
  };
}

function emptyToNull(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed ? trimmed : null;
}

function clampPort(val, fallback) {
  const num = Number(val);
  if (Number.isInteger(num) && num >= 1024 && num <= 65535) {
    return num;
  }
  return fallback;
}

export function normalizeConfig(raw = {}) {
  const defaults = defaultConfig();
  const src = raw && typeof raw === 'object' ? raw : {};
  const maxLoadedNum = Number(src.max_loaded);
  return {
    project_lang:
      typeof src.project_lang === 'string' && src.project_lang.trim()
        ? src.project_lang.trim()
        : defaults.project_lang,
    device: emptyToNull(src.device),
    gateway_port: clampPort(src.gateway_port, defaults.gateway_port),
    backend_port: clampPort(src.backend_port, defaults.backend_port),
    project_dir:
      typeof src.project_dir === 'string' && src.project_dir.trim()
        ? src.project_dir.trim()
        : defaults.project_dir,
    python_path: emptyToNull(src.python_path),
    multilingual_model_path: emptyToNull(src.multilingual_model_path),
    english_model_path: emptyToNull(src.english_model_path),
    typed_decisions_model_path: emptyToNull(src.typed_decisions_model_path),
    max_loaded:
      Number.isInteger(maxLoadedNum) && maxLoadedNum >= 1 && maxLoadedNum <= 3
        ? maxLoadedNum
        : defaults.max_loaded,
    api_key: emptyToNull(src.api_key),
    auto_start_on_request:
      typeof src.auto_start_on_request === 'boolean'
        ? src.auto_start_on_request
        : defaults.auto_start_on_request,
    preload: typeof src.preload === 'boolean' ? src.preload : defaults.preload,
  };
}

export function loadConfig() {
  const path = configFilePath();
  try {
    const raw = readFileSync(path, 'utf-8');
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return defaultConfig();
  }
}

export function saveConfig(nextCfg) {
  const normalized = normalizeConfig(nextCfg);
  const path = configFilePath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(normalized, null, 2)}\n`, 'utf-8');
  return normalized;
}

export function effectiveDefaultModel(projectLang = 'auto') {
  switch (String(projectLang).trim().toLowerCase()) {
    case 'fa':
    case 'persian':
    case 'ar':
    case 'multilingual':
    case 'multi':
    case 'non-en':
      return 'multilingual';
    case 'typed-decisions':
    case 'typed_decisions':
    case 'typed':
      return 'typed-decisions';
    default:
      return 'english';
  }
}

export function resolvePythonExecutable(cfg) {
  if (cfg.python_path && cfg.python_path.trim()) {
    return cfg.python_path.trim();
  }
  if (cfg.project_dir && cfg.project_dir.trim()) {
    const venvPy =
      process.platform === 'win32'
        ? join(cfg.project_dir, '.venv', 'Scripts', 'python.exe')
        : join(cfg.project_dir, '.venv', 'bin', 'python');
    if (existsSync(venvPy)) {
      return venvPy;
    }
  }
  const runtimeVenvPy =
    process.platform === 'win32'
      ? join(pluginRuntimeDir(), 'venv', 'Scripts', 'python.exe')
      : join(pluginRuntimeDir(), 'venv', 'bin', 'python');
  if (existsSync(runtimeVenvPy)) {
    return runtimeVenvPy;
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

export function buildBackendEnv(cfg) {
  const env = {
    LAYA_HOST: '127.0.0.1',
    LAYA_PORT: String(cfg.backend_port),
    LAYA_PROJECT_LANG: cfg.project_lang,
    LAYA_DEFAULT_MODEL: effectiveDefaultModel(cfg.project_lang),
    LAYA_MAX_LOADED: String(Math.max(1, cfg.max_loaded || 2)),
    LAYA_PRELOAD: cfg.preload ? 'true' : 'false',
    PYTHONUNBUFFERED: '1',
  };
  if (cfg.device) env.LAYA_DEVICE = cfg.device;
  if (cfg.api_key) env.LAYA_API_KEY = cfg.api_key;
  if (cfg.multilingual_model_path) {
    env.LAYA_MULTILINGUAL_PATH = cfg.multilingual_model_path;
  }
  if (cfg.english_model_path) {
    env.LAYA_ENGLISH_PATH = cfg.english_model_path;
  }
  if (cfg.typed_decisions_model_path) {
    env.LAYA_TYPED_DECISIONS_PATH = cfg.typed_decisions_model_path;
  }
  return env;
}
