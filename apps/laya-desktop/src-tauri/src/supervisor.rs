use crate::config::{
    admin_token_path_for_config, build_backend_env, config_file_path, effective_default_model,
    load_or_create_admin_token_at, resolve_python_executable, save_config_to, GatewayConfig,
};
use crate::traffic::TrafficTracker;
use serde::Serialize;
use std::collections::VecDeque;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::Arc;
use std::time::Duration;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::{Child, Command};
use tokio::sync::{Mutex, RwLock};

const MAX_LOG_LINES: usize = 300;

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum BackendState {
    Stopped,
    Starting,
    Running,
    Error,
}

#[derive(Debug, Clone, Serialize)]
pub struct BackendStatus {
    pub state: BackendState,
    pub pid: Option<u32>,
    pub gateway_port: u16,
    pub backend_port: u16,
    pub project_lang: String,
    pub default_model: String,
    pub loaded_models: Vec<String>,
    pub last_error: Option<String>,
}

struct InnerProcess {
    child: Option<Child>,
    state: BackendState,
    last_error: Option<String>,
}

#[derive(Clone)]
pub struct BackendManager {
    config: Arc<RwLock<GatewayConfig>>,
    config_path: Option<PathBuf>,
    admin_token: Option<String>,
    inner: Arc<Mutex<InnerProcess>>,
    lifecycle_lock: Arc<Mutex<()>>,
    logs: Arc<Mutex<VecDeque<String>>>,
    traffic: TrafficTracker,
    http: reqwest::Client,
}

impl BackendManager {
    pub fn new(initial_config: GatewayConfig) -> Self {
        Self::with_config_path(initial_config, Some(config_file_path()))
    }

    pub fn with_config_path(initial_config: GatewayConfig, config_path: Option<PathBuf>) -> Self {
        let token = config_path
            .as_ref()
            .and_then(|p| load_or_create_admin_token_at(&admin_token_path_for_config(p)).ok());
        Self::with_admin_token(initial_config, config_path, token)
    }

    pub fn with_admin_token(
        initial_config: GatewayConfig,
        config_path: Option<PathBuf>,
        admin_token: Option<String>,
    ) -> Self {
        let http = reqwest::Client::builder()
            .no_proxy()
            .timeout(Duration::from_secs(3))
            .build()
            .unwrap_or_default();
        Self {
            config: Arc::new(RwLock::new(initial_config)),
            config_path,
            admin_token,
            inner: Arc::new(Mutex::new(InnerProcess {
                child: None,
                state: BackendState::Stopped,
                last_error: None,
            })),
            lifecycle_lock: Arc::new(Mutex::new(())),
            logs: Arc::new(Mutex::new(VecDeque::with_capacity(MAX_LOG_LINES))),
            traffic: TrafficTracker::default(),
            http,
        }
    }

    pub fn admin_token(&self) -> Option<&str> {
        self.admin_token.as_deref()
    }

    pub fn traffic(&self) -> &TrafficTracker {
        &self.traffic
    }

    pub async fn get_config(&self) -> GatewayConfig {
        self.config.read().await.clone()
    }

    pub async fn update_config(&self, next: GatewayConfig) {
        *self.config.write().await = next;
    }

    pub async fn save_and_update_config(&self, next: GatewayConfig) -> Result<(), String> {
        if let Some(ref path) = self.config_path {
            save_config_to(path, &next)?;
        }
        self.update_config(next).await;
        Ok(())
    }

    pub async fn push_log(&self, line: impl Into<String>) {
        let mut logs = self.logs.lock().await;
        if logs.len() >= MAX_LOG_LINES {
            logs.pop_front();
        }
        logs.push_back(line.into());
    }

    pub async fn get_logs(&self) -> Vec<String> {
        self.logs.lock().await.iter().cloned().collect()
    }

    pub async fn clear_logs(&self) {
        self.logs.lock().await.clear();
    }

    pub async fn status(&self) -> BackendStatus {
        let cfg = self.get_config().await;
        let mut state;
        let mut pid = None;
        let mut last_error;

        {
            let mut guard = self.inner.lock().await;
            if let Some(ref mut child) = guard.child {
                match child.try_wait() {
                    Ok(Some(exit)) => {
                        guard.child = None;
                        if exit.success() {
                            guard.state = BackendState::Stopped;
                        } else {
                            guard.state = BackendState::Error;
                            guard.last_error = Some(format!("Backend exited with {exit}"));
                        }
                    }
                    Ok(None) => {
                        pid = child.id();
                    }
                    Err(e) => {
                        guard.state = BackendState::Error;
                        guard.last_error = Some(format!("Failed checking process: {e}"));
                    }
                }
            }
            state = guard.state;
            last_error = guard.last_error.clone();
        }

        let mut loaded_models = Vec::new();
        if state == BackendState::Running || state == BackendState::Starting {
            let url = format!("http://127.0.0.1:{}/health", cfg.backend_port);
            if let Ok(resp) = self.http.get(&url).send().await {
                if resp.status().is_success() {
                    if let Ok(json) = resp.json::<serde_json::Value>().await {
                        if let Some(arr) = json.get("loaded_models").and_then(|v| v.as_array()) {
                            loaded_models = arr
                                .iter()
                                .filter_map(|v| v.as_str().map(str::to_string))
                                .collect();
                        }
                        if state == BackendState::Starting {
                            let mut guard = self.inner.lock().await;
                            guard.state = BackendState::Running;
                            state = BackendState::Running;
                            last_error = None;
                        }
                    }
                }
            }
        }

        BackendStatus {
            state,
            pid,
            gateway_port: cfg.gateway_port,
            backend_port: cfg.backend_port,
            project_lang: cfg.project_lang.clone(),
            default_model: effective_default_model(&cfg.project_lang).to_string(),
            loaded_models,
            last_error,
        }
    }

    pub async fn ensure_running(&self) -> Result<BackendStatus, String> {
        let _guard = self.lifecycle_lock.lock().await;
        let current = self.status().await;
        if current.state == BackendState::Running {
            return Ok(current);
        }
        self.start_locked().await
    }

    pub async fn start(&self) -> Result<BackendStatus, String> {
        let _guard = self.lifecycle_lock.lock().await;
        self.start_locked().await
    }

    async fn start_locked(&self) -> Result<BackendStatus, String> {
        let cfg = self.get_config().await;
        {
            let mut guard = self.inner.lock().await;
            let is_running = guard.state == BackendState::Running;
            if let Some(ref mut child) = guard.child {
                if is_running && matches!(child.try_wait(), Ok(None)) {
                    return Ok(BackendStatus {
                        state: BackendState::Running,
                        pid: child.id(),
                        gateway_port: cfg.gateway_port,
                        backend_port: cfg.backend_port,
                        project_lang: cfg.project_lang.clone(),
                        default_model: effective_default_model(&cfg.project_lang).to_string(),
                        loaded_models: Vec::new(),
                        last_error: None,
                    });
                }
            }
            guard.state = BackendState::Starting;
            guard.last_error = None;
        }

        let project_dir_str = cfg.project_dir.trim();
        if project_dir_str.is_empty() {
            let msg = "Laya project directory is not configured (set project_dir to the folder containing server.py)".to_string();
            self.set_error(&msg).await;
            return Err(msg);
        }
        let project_dir = Path::new(project_dir_str);
        let server_py = project_dir.join("server.py");
        if !server_py.exists() {
            let msg = format!("server.py not found at {}", server_py.display());
            self.set_error(&msg).await;
            return Err(msg);
        }

        let python_bin = resolve_python_executable(&cfg);
        let env_map = build_backend_env(&cfg);

        self.push_log(format!(
            "[gateway] Starting backend: {python_bin} server.py (port {}, lang={})",
            cfg.backend_port, cfg.project_lang
        ))
        .await;

        let mut cmd = Command::new(&python_bin);
        cmd.arg("server.py")
            .current_dir(project_dir)
            .envs(&env_map)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());

        #[cfg(target_os = "windows")]
        {
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                let msg = format!("Failed to spawn Python backend ({python_bin}): {e}");
                self.set_error(&msg).await;
                return Err(msg);
            }
        };

        if let Some(stdout) = child.stdout.take() {
            let mgr = self.clone();
            tokio::spawn(async move {
                let mut lines = BufReader::new(stdout).lines();
                while let Ok(Some(line)) = lines.next_line().await {
                    mgr.push_log(line).await;
                }
            });
        }
        if let Some(stderr) = child.stderr.take() {
            let mgr = self.clone();
            tokio::spawn(async move {
                let mut lines = BufReader::new(stderr).lines();
                while let Ok(Some(line)) = lines.next_line().await {
                    mgr.push_log(line).await;
                }
            });
        }

        {
            let mut guard = self.inner.lock().await;
            guard.child = Some(child);
            guard.state = BackendState::Starting;
        }

        let health_url = format!("http://127.0.0.1:{}/health", cfg.backend_port);
        for _ in 0..360 {
            tokio::time::sleep(Duration::from_millis(500)).await;
            {
                let mut guard = self.inner.lock().await;
                if let Some(ref mut ch) = guard.child {
                    if let Ok(Some(status)) = ch.try_wait() {
                        guard.child = None;
                        guard.state = BackendState::Error;
                        let msg = format!("Backend exited prematurely with status {status}");
                        guard.last_error = Some(msg.clone());
                        return Err(msg);
                    }
                }
            }

            if let Ok(resp) = self.http.get(&health_url).send().await {
                if resp.status().is_success() {
                    let mut guard = self.inner.lock().await;
                    guard.state = BackendState::Running;
                    guard.last_error = None;
                    drop(guard);
                    self.push_log("[gateway] Python backend is healthy and ready").await;
                    return Ok(self.status().await);
                }
            }
        }

        let msg = "Timed out waiting for Python backend /health".to_string();
        self.set_error(&msg).await;
        Err(msg)
    }

    async fn set_error(&self, msg: &str) {
        let mut guard = self.inner.lock().await;
        guard.state = BackendState::Error;
        guard.last_error = Some(msg.to_string());
        drop(guard);
        self.push_log(format!("[gateway:error] {msg}")).await;
    }

    pub async fn stop(&self) -> Result<BackendStatus, String> {
        let _guard = self.lifecycle_lock.lock().await;
        let child_opt = {
            let mut guard = self.inner.lock().await;
            guard.state = BackendState::Stopped;
            guard.last_error = None;
            guard.child.take()
        };

        if let Some(mut child) = child_opt {
            self.push_log("[gateway] Stopping Python backend...").await;
            let _ = child.kill().await;
            let _ = child.wait().await;
            self.push_log("[gateway] Python backend stopped").await;
        }
        Ok(self.status().await)
    }

    pub async fn toggle(&self) -> Result<BackendStatus, String> {
        let current = self.status().await;
        match current.state {
            BackendState::Running | BackendState::Starting => self.stop().await,
            BackendState::Stopped | BackendState::Error => self.start().await,
        }
    }

    pub async fn restart(&self) -> Result<BackendStatus, String> {
        let _ = self.stop().await?;
        self.start().await
    }
}
