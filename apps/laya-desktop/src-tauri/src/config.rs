use serde::{Deserialize, Serialize};
use std::collections::hash_map::RandomState;
use std::collections::HashMap;
use std::fs;
use std::hash::{BuildHasher, Hasher};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(default)]
pub struct GatewayConfig {
    pub project_lang: String,
    pub device: Option<String>,
    pub gateway_port: u16,
    pub backend_port: u16,
    pub project_dir: String,
    pub python_path: Option<String>,
    pub multilingual_model_path: Option<String>,
    pub english_model_path: Option<String>,
    pub typed_decisions_model_path: Option<String>,
    pub max_loaded: u8,
    pub api_key: Option<String>,
    pub auto_start_on_request: bool,
    pub preload: bool,
}

impl Default for GatewayConfig {
    fn default() -> Self {
        Self {
            project_lang: "auto".to_string(),
            device: None,
            gateway_port: 8100,
            backend_port: 8101,
            project_dir: detect_default_project_dir(),
            python_path: None,
            multilingual_model_path: None,
            english_model_path: None,
            typed_decisions_model_path: None,
            max_loaded: 2,
            api_key: None,
            auto_start_on_request: true,
            preload: false,
        }
    }
}

fn detect_default_project_dir() -> String {
    if let Ok(env_dir) = std::env::var("LAYA_PROJECT_DIR") {
        let trimmed = env_dir.trim();
        if !trimmed.is_empty() && Path::new(trimmed).join("server.py").exists() {
            return trimmed.to_string();
        }
    }
    if let Ok(cwd) = std::env::current_dir() {
        if cwd.join("server.py").exists() {
            return cwd.to_string_lossy().to_string();
        }
        // When running from apps/laya-desktop or src-tauri during development
        for ancestor in cwd.ancestors() {
            if ancestor.join("server.py").exists() {
                return ancestor.to_string_lossy().to_string();
            }
        }
    }
    if let Some(base) = dirs::data_local_dir() {
        let runtime_dir = base.join("laya-gateway").join("runtime");
        if runtime_dir.join("server.py").exists() {
            return runtime_dir.to_string_lossy().to_string();
        }
    }
    String::new()
}

pub fn config_file_path() -> PathBuf {
    if let Ok(custom) = std::env::var("LAYA_GATEWAY_CONFIG_PATH") {
        let trimmed = custom.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed);
        }
    }
    let base = dirs::config_dir().unwrap_or_else(|| PathBuf::from("."));
    base.join("laya-gateway").join("config.json")
}

pub fn admin_token_path_for_config(config_path: &Path) -> PathBuf {
    config_path
        .parent()
        .unwrap_or_else(|| Path::new("."))
        .join("admin.token")
}

fn generate_hex_token() -> String {
    let mut bytes = [0u8; 32];
    let mut seeded = false;
    #[cfg(unix)]
    {
        if let Ok(mut f) = fs::File::open("/dev/urandom") {
            if f.read_exact(&mut bytes).is_ok() {
                seeded = true;
            }
        }
    }
    if !seeded {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(0);
        for (idx, chunk) in bytes.chunks_exact_mut(8).enumerate() {
            let mut hasher = RandomState::new().build_hasher();
            hasher.write_u64(nanos ^ (idx as u64));
            let val = hasher.finish().to_le_bytes();
            chunk.copy_from_slice(&val);
        }
    }
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

pub fn load_or_create_admin_token_at(token_path: &Path) -> Result<String, String> {
    if let Ok(raw) = fs::read_to_string(token_path) {
        let trimmed = raw.trim();
        if trimmed.len() >= 32 {
            return Ok(trimmed.to_string());
        }
    }
    if let Some(parent) = token_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create token dir {}: {e}", parent.display()))?;
    }
    let token = generate_hex_token();
    fs::write(token_path, format!("{token}\n"))
        .map_err(|e| format!("Failed to write admin token {}: {e}", token_path.display()))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(token_path, fs::Permissions::from_mode(0o600));
    }
    Ok(token)
}

pub fn load_config() -> GatewayConfig {
    let path = config_file_path();
    match fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str::<GatewayConfig>(&raw).unwrap_or_default(),
        Err(_) => GatewayConfig::default(),
    }
}

pub fn save_config_to(path: &Path, cfg: &GatewayConfig) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create config dir {}: {e}", parent.display()))?;
    }
    let json = serde_json::to_string_pretty(cfg)
        .map_err(|e| format!("Failed to serialize config: {e}"))?;
    fs::write(path, json)
        .map_err(|e| format!("Failed to write config {}: {e}", path.display()))
}

pub fn effective_default_model(project_lang: &str) -> &'static str {
    match project_lang.trim().to_ascii_lowercase().as_str() {
        "fa" | "persian" | "ar" | "multilingual" | "multi" | "non-en" => "multilingual",
        "typed-decisions" | "typed_decisions" | "typed" => "typed-decisions",
        _ => "english",
    }
}

pub fn resolve_python_executable(cfg: &GatewayConfig) -> String {
    if let Some(ref custom) = cfg.python_path {
        let trimmed = custom.trim();
        if !trimmed.is_empty() {
            return trimmed.to_string();
        }
    }

    let proj = Path::new(&cfg.project_dir);
    #[cfg(target_os = "windows")]
    let venv_py = proj.join(".venv").join("Scripts").join("python.exe");
    #[cfg(not(target_os = "windows"))]
    let venv_py = proj.join(".venv").join("bin").join("python");

    if venv_py.exists() {
        return venv_py.to_string_lossy().to_string();
    }

    #[cfg(target_os = "windows")]
    {
        "python".to_string()
    }
    #[cfg(not(target_os = "windows"))]
    {
        "python3".to_string()
    }
}

pub fn build_backend_env(cfg: &GatewayConfig) -> HashMap<String, String> {
    let mut env = HashMap::new();
    env.insert("LAYA_HOST".into(), "127.0.0.1".into());
    env.insert("LAYA_PORT".into(), cfg.backend_port.to_string());
    env.insert("LAYA_PROJECT_LANG".into(), cfg.project_lang.clone());
    env.insert(
        "LAYA_DEFAULT_MODEL".into(),
        effective_default_model(&cfg.project_lang).to_string(),
    );
    env.insert("LAYA_MAX_LOADED".into(), cfg.max_loaded.max(1).to_string());
    env.insert(
        "LAYA_PRELOAD".into(),
        if cfg.preload { "true" } else { "false" }.into(),
    );
    env.insert("PYTHONUNBUFFERED".into(), "1".into());

    if let Some(ref dev) = cfg.device {
        if !dev.trim().is_empty() {
            env.insert("LAYA_DEVICE".into(), dev.trim().to_string());
        }
    }
    if let Some(ref key) = cfg.api_key {
        if !key.trim().is_empty() {
            env.insert("LAYA_API_KEY".into(), key.trim().to_string());
        }
    }
    if let Some(ref p) = cfg.multilingual_model_path {
        if !p.trim().is_empty() {
            env.insert("LAYA_MULTILINGUAL_PATH".into(), p.trim().to_string());
        }
    }
    if let Some(ref p) = cfg.english_model_path {
        if !p.trim().is_empty() {
            env.insert("LAYA_ENGLISH_PATH".into(), p.trim().to_string());
        }
    }
    if let Some(ref p) = cfg.typed_decisions_model_path {
        if !p.trim().is_empty() {
            env.insert("LAYA_TYPED_DECISIONS_PATH".into(), p.trim().to_string());
        }
    }
    env
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_effective_model_from_project_lang() {
        assert_eq!(effective_default_model("fa"), "multilingual");
        assert_eq!(effective_default_model("multilingual"), "multilingual");
        assert_eq!(effective_default_model("en"), "english");
        assert_eq!(effective_default_model("auto"), "english");
        assert_eq!(effective_default_model("typed-decisions"), "typed-decisions");
    }

    #[test]
    fn builds_backend_env_with_optional_paths() {
        let mut cfg = GatewayConfig::default();
        cfg.project_lang = "fa".into();
        cfg.backend_port = 8199;
        cfg.multilingual_model_path = Some("./models/multilingual".into());
        cfg.preload = true;

        let env = build_backend_env(&cfg);
        assert_eq!(env.get("LAYA_PORT").map(String::as_str), Some("8199"));
        assert_eq!(env.get("LAYA_DEFAULT_MODEL").map(String::as_str), Some("multilingual"));
        assert_eq!(
            env.get("LAYA_MULTILINGUAL_PATH").map(String::as_str),
            Some("./models/multilingual")
        );
        assert_eq!(env.get("LAYA_PRELOAD").map(String::as_str), Some("true"));
    }

    #[test]
    fn custom_python_path_wins_over_venv_discovery() {
        let mut cfg = GatewayConfig::default();
        cfg.python_path = Some("/opt/custom/python".into());
        assert_eq!(resolve_python_executable(&cfg), "/opt/custom/python");
    }
}
