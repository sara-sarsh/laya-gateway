use crate::supervisor::{BackendManager, BackendState};
use crate::traffic::resolve_client_name;
use reqwest::Method;
use serde_json::json;
use std::collections::HashMap;
use std::time::{Duration, Instant};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};

const MAX_HEADER_BYTES: usize = 64 * 1024;
const MAX_BODY_BYTES: usize = 16 * 1024 * 1024;

#[derive(Clone)]
struct GatewayAppState {
    manager: BackendManager,
    client: reqwest::Client,
}

struct ParsedHttpRequest {
    method: String,
    target: String,
    headers: HashMap<String, String>,
    body: Vec<u8>,
}

pub async fn serve_gateway_on(listener: TcpListener, manager: BackendManager) -> Result<(), String> {
    let client = reqwest::Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(180))
        .build()
        .unwrap_or_default();
    let state = GatewayAppState { manager, client };

    loop {
        let (stream, _) = listener
            .accept()
            .await
            .map_err(|e| format!("Gateway accept error: {e}"))?;
        let st = state.clone();
        tokio::spawn(async move {
            let _ = handle_connection(st, stream).await;
        });
    }
}

pub async fn start_gateway_server(manager: BackendManager) -> Result<(), String> {
    let cfg = manager.get_config().await;
    let addr = format!("127.0.0.1:{}", cfg.gateway_port);
    let listener = TcpListener::bind(&addr)
        .await
        .map_err(|e| format!("Failed to bind gateway on {addr}: {e}"))?;

    manager
        .push_log(format!("[gateway] HTTP Gateway listening on http://{addr}"))
        .await;

    serve_gateway_on(listener, manager).await
}

fn find_header_end(buf: &[u8]) -> Option<usize> {
    buf.windows(4).position(|w| w == b"\r\n\r\n").map(|i| i + 4)
}

async fn read_http_request(stream: &mut TcpStream) -> Result<ParsedHttpRequest, (u16, String)> {
    let mut buf = Vec::with_capacity(4096);
    let mut chunk = [0u8; 4096];

    let header_end = loop {
        if let Some(pos) = find_header_end(&buf) {
            break pos;
        }
        if buf.len() >= MAX_HEADER_BYTES {
            return Err((431, "Request headers too large".to_string()));
        }
        let n = stream
            .read(&mut chunk)
            .await
            .map_err(|e| (400, format!("Socket read error: {e}")))?;
        if n == 0 {
            return Err((400, "Empty request / connection closed".to_string()));
        }
        buf.extend_from_slice(&chunk[..n]);
    };

    let mut headers_arr = [httparse::EMPTY_HEADER; 64];
    let mut req = httparse::Request::new(&mut headers_arr);
    match req.parse(&buf[..header_end]) {
        Ok(httparse::Status::Complete(_)) => {}
        Ok(httparse::Status::Partial) => {
            return Err((400, "Incomplete HTTP headers".to_string()));
        }
        Err(e) => {
            return Err((400, format!("Malformed HTTP request: {e}")));
        }
    }

    let method = req.method.unwrap_or("GET").to_string();
    let target = req.path.unwrap_or("/").to_string();

    let mut headers = HashMap::new();
    let mut content_length: usize = 0;
    let mut is_chunked = false;

    for h in req.headers.iter() {
        let name = h.name.to_ascii_lowercase();
        let val = String::from_utf8_lossy(h.value).trim().to_string();
        if name == "content-length" {
            content_length = val.parse::<usize>().unwrap_or(0);
        } else if name == "transfer-encoding" && val.to_ascii_lowercase().contains("chunked") {
            is_chunked = true;
        }
        headers.insert(name, val);
    }

    if content_length > MAX_BODY_BYTES {
        return Err((413, "Request body exceeds 16 MB limit".to_string()));
    }

    let mut body = buf[header_end..].to_vec();
    if is_chunked {
        while !body.ends_with(b"0\r\n\r\n") {
            if body.len() > MAX_BODY_BYTES {
                return Err((413, "Chunked request body exceeds 16 MB limit".to_string()));
            }
            let n = stream
                .read(&mut chunk)
                .await
                .map_err(|e| (400, format!("Socket read error: {e}")))?;
            if n == 0 {
                break;
            }
            body.extend_from_slice(&chunk[..n]);
        }
        body = decode_chunked(&body).map_err(|e| (400, e))?;
    } else {
        while body.len() < content_length {
            let n = stream
                .read(&mut chunk)
                .await
                .map_err(|e| (400, format!("Socket read error: {e}")))?;
            if n == 0 {
                return Err((400, "Unexpected EOF before Content-Length".to_string()));
            }
            body.extend_from_slice(&chunk[..n]);
        }
        body.truncate(content_length);
    }

    Ok(ParsedHttpRequest {
        method,
        target,
        headers,
        body,
    })
}

fn decode_chunked(raw: &[u8]) -> Result<Vec<u8>, String> {
    let mut out = Vec::new();
    let mut idx = 0usize;
    while idx < raw.len() {
        let rel_end = raw[idx..]
            .windows(2)
            .position(|w| w == b"\r\n")
            .ok_or_else(|| "Malformed chunked framing".to_string())?;
        let size_str = std::str::from_utf8(&raw[idx..idx + rel_end])
            .map_err(|_| "Invalid UTF-8 chunk size".to_string())?
            .split(';')
            .next()
            .unwrap_or("")
            .trim();
        let size = usize::from_str_radix(size_str, 16)
            .map_err(|_| format!("Invalid chunk hex size: {size_str}"))?;
        idx += rel_end + 2;
        if size == 0 {
            break;
        }
        if idx + size + 2 > raw.len() {
            return Err("Truncated chunk payload".to_string());
        }
        out.extend_from_slice(&raw[idx..idx + size]);
        idx += size + 2;
    }
    Ok(out)
}

fn status_reason(code: u16) -> &'static str {
    match code {
        200 => "OK",
        204 => "No Content",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        413 => "Payload Too Large",
        422 => "Unprocessable Entity",
        431 => "Request Header Fields Too Large",
        500 => "Internal Server Error",
        502 => "Bad Gateway",
        503 => "Service Unavailable",
        _ => "OK",
    }
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

fn is_allowed_loopback_origin(origin: &str) -> bool {
    let trimmed = origin.trim();
    if trimmed == "tauri://localhost"
        || trimmed == "http://tauri.localhost"
        || trimmed == "https://tauri.localhost"
    {
        return true;
    }
    for prefix in ["http://127.0.0.1", "http://localhost", "http://[::1]"] {
        if let Some(rest) = trimmed.strip_prefix(prefix) {
            if rest.is_empty() {
                return true;
            }
            if let Some(port_str) = rest.strip_prefix(':') {
                if !port_str.is_empty() && port_str.chars().all(|c| c.is_ascii_digit()) {
                    return true;
                }
            }
        }
    }
    false
}

fn validate_inference_origin(headers: &HashMap<String, String>) -> Result<Option<String>, ()> {
    match headers.get("origin") {
        None => Ok(None),
        Some(orig) if is_allowed_loopback_origin(orig) => Ok(Some(orig.trim().to_string())),
        Some(_) => Err(()),
    }
}

fn sanitize_config_json(cfg: &crate::config::GatewayConfig) -> serde_json::Value {
    let mut val = serde_json::to_value(cfg).unwrap_or_else(|_| json!({}));
    if let Some(obj) = val.as_object_mut() {
        let configured = cfg.api_key.as_ref().is_some_and(|k| !k.trim().is_empty());
        obj.insert("api_key".to_string(), serde_json::Value::Null);
        obj.insert("api_key_configured".to_string(), json!(configured));
    }
    val
}

fn require_admin_token(state: &GatewayAppState, req: &ParsedHttpRequest) -> bool {
    let Some(expected) = state.manager.admin_token() else {
        return true;
    };
    let Some(provided) = req.headers.get("x-laya-admin-token") else {
        return false;
    };
    constant_time_eq(provided.trim().as_bytes(), expected.as_bytes())
}

async fn write_http_response_with_cors(
    stream: &mut TcpStream,
    status: u16,
    content_type: &str,
    body: &[u8],
    cors_origin: Option<&str>,
) -> Result<(), std::io::Error> {
    let cors_headers = match cors_origin {
        Some(orig) => format!(
            "Access-Control-Allow-Origin: {orig}\r\nVary: Origin\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type, X-API-Key, Authorization, X-Client-Name\r\n"
        ),
        None => String::new(),
    };
    let head = format!(
        "HTTP/1.1 {status} {}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\n{cors_headers}X-Laya-Gateway: rust-hyper-lite\r\nConnection: close\r\n\r\n",
        status_reason(status),
        body.len()
    );
    stream.write_all(head.as_bytes()).await?;
    if !body.is_empty() {
        stream.write_all(body).await?;
    }
    stream.flush().await
}

async fn write_json(
    stream: &mut TcpStream,
    status: u16,
    value: serde_json::Value,
) -> Result<(), std::io::Error> {
    write_json_with_cors(stream, status, value, None).await
}

async fn write_json_with_cors(
    stream: &mut TcpStream,
    status: u16,
    value: serde_json::Value,
    cors_origin: Option<&str>,
) -> Result<(), std::io::Error> {
    let bytes = serde_json::to_vec(&value).unwrap_or_else(|_| b"{}".to_vec());
    write_http_response_with_cors(stream, status, "application/json", &bytes, cors_origin).await
}

async fn handle_gateway_management(
    state: &GatewayAppState,
    req: &ParsedHttpRequest,
    path: &str,
    stream: &mut TcpStream,
) -> Result<bool, std::io::Error> {
    if !path.starts_with("/gateway/") {
        return Ok(false);
    }

    if req.headers.contains_key("origin") {
        write_json(
            stream,
            403,
            json!({ "detail": "Browser cross-origin requests to /gateway/* are forbidden" }),
        )
        .await?;
        return Ok(true);
    }

    match (req.method.as_str(), path) {
        ("GET", "/gateway/info") => {
            write_json(
                stream,
                200,
                json!({
                    "service": "laya-gateway",
                    "owner": "desktop-tauri",
                    "version": env!("CARGO_PKG_VERSION"),
                    "pid": std::process::id(),
                    "auth_required": state.manager.admin_token().is_some()
                }),
            )
            .await?;
            return Ok(true);
        }
        ("GET", "/gateway/status") => {
            let st = state.manager.status().await;
            write_json(stream, 200, serde_json::to_value(st).unwrap_or_default()).await?;
            return Ok(true);
        }
        _ => {}
    }

    if !require_admin_token(state, req) {
        write_json(
            stream,
            401,
            json!({ "detail": "Invalid or missing X-Laya-Admin-Token" }),
        )
        .await?;
        return Ok(true);
    }

    match (req.method.as_str(), path) {
        ("GET", "/gateway/traffic") => {
            let snap = state.manager.traffic().snapshot();
            write_json(stream, 200, serde_json::to_value(snap).unwrap_or_default()).await?;
            Ok(true)
        }
        ("POST", "/gateway/traffic/clear") => {
            state.manager.traffic().clear();
            write_json(stream, 200, json!({ "ok": true })).await?;
            Ok(true)
        }
        ("GET", "/gateway/logs") => {
            let logs = state.manager.get_logs().await;
            write_json(stream, 200, json!({ "logs": logs })).await?;
            Ok(true)
        }
        ("POST", "/gateway/logs/clear") => {
            state.manager.clear_logs().await;
            write_json(stream, 200, json!({ "ok": true })).await?;
            Ok(true)
        }
        ("GET", "/gateway/config") => {
            let cfg = state.manager.get_config().await;
            write_json(stream, 200, sanitize_config_json(&cfg)).await?;
            Ok(true)
        }
        ("POST", "/gateway/config") => {
            let parsed_val: serde_json::Value = match serde_json::from_slice(&req.body) {
                Ok(v) => v,
                Err(e) => {
                    write_json(stream, 400, json!({ "detail": format!("Invalid JSON: {e}") }))
                        .await?;
                    return Ok(true);
                }
            };
            let restart = parsed_val
                .get("restart")
                .and_then(|v| v.as_bool())
                .unwrap_or_else(|| req.target.contains("restart=true"));
            let clear_api_key = parsed_val
                .get("clear_api_key")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            let cfg_val = parsed_val
                .get("config")
                .cloned()
                .unwrap_or(parsed_val);
            let mut next_cfg: crate::config::GatewayConfig = match serde_json::from_value(cfg_val) {
                Ok(c) => c,
                Err(e) => {
                    write_json(
                        stream,
                        422,
                        json!({ "detail": format!("Invalid gateway config: {e}") }),
                    )
                    .await?;
                    return Ok(true);
                }
            };
            if !clear_api_key
                && next_cfg
                    .api_key
                    .as_ref()
                    .is_none_or(|k| k.trim().is_empty())
            {
                next_cfg.api_key = state.manager.get_config().await.api_key;
            } else if clear_api_key {
                next_cfg.api_key = None;
            }
            if let Err(err) = state.manager.save_and_update_config(next_cfg.clone()).await {
                write_json(stream, 500, json!({ "detail": err })).await?;
                return Ok(true);
            }
            let status = if restart {
                match state.manager.restart().await {
                    Ok(st) => Some(st),
                    Err(err) => {
                        write_json(stream, 500, json!({ "detail": err })).await?;
                        return Ok(true);
                    }
                }
            } else {
                None
            };
            write_json(
                stream,
                200,
                json!({ "ok": true, "config": sanitize_config_json(&next_cfg), "status": status }),
            )
            .await?;
            Ok(true)
        }
        ("POST", "/gateway/control") => {
            let body_val: serde_json::Value =
                serde_json::from_slice(&req.body).unwrap_or_else(|_| json!({}));
            let action = body_val
                .get("action")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .trim()
                .to_ascii_lowercase();
            let res = match action.as_str() {
                "start" => state.manager.start().await,
                "stop" => state.manager.stop().await,
                "toggle" => state.manager.toggle().await,
                "restart" => state.manager.restart().await,
                _ => {
                    write_json(
                        stream,
                        400,
                        json!({ "detail": format!("Unsupported control action: {action}") }),
                    )
                    .await?;
                    return Ok(true);
                }
            };
            match res {
                Ok(st) => write_json(stream, 200, serde_json::to_value(st).unwrap_or_default()).await?,
                Err(err) => write_json(stream, 500, json!({ "detail": err })).await?,
            }
            Ok(true)
        }
        _ => {
            write_json(stream, 405, json!({ "detail": "Method or path not allowed" })).await?;
            Ok(true)
        }
    }
}

async fn handle_connection(state: GatewayAppState, mut stream: TcpStream) -> Result<(), std::io::Error> {
    let req = match read_http_request(&mut stream).await {
        Ok(r) => r,
        Err((code, msg)) => {
            return write_json(&mut stream, code, json!({ "detail": msg })).await;
        }
    };

    let path = req.target.split('?').next().unwrap_or("/").to_string();
    if req.method == "OPTIONS" {
        if path.starts_with("/gateway/") {
            return write_json(
                &mut stream,
                403,
                json!({ "detail": "Preflight to /gateway/* is forbidden" }),
            )
            .await;
        }
        return match validate_inference_origin(&req.headers) {
            Ok(orig) => {
                write_http_response_with_cors(&mut stream, 204, "text/plain", b"", orig.as_deref())
                    .await
            }
            Err(()) => {
                write_json(&mut stream, 403, json!({ "detail": "Non-loopback origin blocked" })).await
            }
        };
    }

    if handle_gateway_management(&state, &req, &path, &mut stream).await? {
        return Ok(());
    }

    let cors_origin = match validate_inference_origin(&req.headers) {
        Ok(orig) => orig,
        Err(()) => {
            return write_json(&mut stream, 403, json!({ "detail": "Non-loopback origin blocked" }))
                .await;
        }
    };

    let client_name = resolve_client_name(&req.headers);
    let started = Instant::now();
    let _in_flight = state.manager.traffic().begin_request();

    if path == "/health" {
        let st = state.manager.status().await;
        if st.state == BackendState::Running {
            let (status, resp_bytes) =
                forward_to_backend(&state, &req, &mut stream, cors_origin.as_deref()).await?;
            state.manager.traffic().record(
                client_name,
                req.method,
                path,
                status,
                started.elapsed().as_millis() as u64,
                &req.body,
                &resp_bytes,
            );
            return Ok(());
        }
        let body_val = json!({
            "status": "gateway_ready",
            "service": "laya-gateway",
            "ready": true,
            "backend_running": false,
            "backend_state": st.state,
            "gateway_port": st.gateway_port,
            "backend_port": st.backend_port,
            "project_lang": st.project_lang,
            "default_model": st.default_model,
            "loaded_models": []
        });
        let resp_bytes = serde_json::to_vec(&body_val).unwrap_or_default();
        write_http_response_with_cors(
            &mut stream,
            200,
            "application/json",
            &resp_bytes,
            cors_origin.as_deref(),
        )
        .await?;
        state.manager.traffic().record(
            client_name,
            req.method,
            path,
            200,
            started.elapsed().as_millis() as u64,
            &req.body,
            &resp_bytes,
        );
        return Ok(());
    }

    let cfg = state.manager.get_config().await;
    let current = state.manager.status().await;
    if current.state != BackendState::Running {
        if cfg.auto_start_on_request {
            if let Err(err) = state.manager.ensure_running().await {
                let err_bytes = serde_json::to_vec(
                    &json!({ "detail": format!("Backend failed to auto-start: {err}") }),
                )
                .unwrap_or_default();
                write_http_response_with_cors(
                    &mut stream,
                    503,
                    "application/json",
                    &err_bytes,
                    cors_origin.as_deref(),
                )
                .await?;
                state.manager.traffic().record(
                    client_name,
                    req.method,
                    path,
                    503,
                    started.elapsed().as_millis() as u64,
                    &req.body,
                    &err_bytes,
                );
                return Ok(());
            }
        } else {
            let err_bytes = serde_json::to_vec(
                &json!({ "detail": "Laya backend is stopped (auto-start disabled)" }),
            )
            .unwrap_or_default();
            write_http_response_with_cors(
                &mut stream,
                503,
                "application/json",
                &err_bytes,
                cors_origin.as_deref(),
            )
            .await?;
            state.manager.traffic().record(
                client_name,
                req.method,
                path,
                503,
                started.elapsed().as_millis() as u64,
                &req.body,
                &err_bytes,
            );
            return Ok(());
        }
    }

    let (status, resp_bytes) =
        forward_to_backend(&state, &req, &mut stream, cors_origin.as_deref()).await?;
    state.manager.traffic().record(
        client_name,
        req.method,
        path,
        status,
        started.elapsed().as_millis() as u64,
        &req.body,
        &resp_bytes,
    );
    Ok(())
}

async fn forward_to_backend(
    state: &GatewayAppState,
    req: &ParsedHttpRequest,
    stream: &mut TcpStream,
    cors_origin: Option<&str>,
) -> Result<(u16, Vec<u8>), std::io::Error> {
    let cfg = state.manager.get_config().await;
    let target_url = format!("http://127.0.0.1:{}{}", cfg.backend_port, req.target);
    let method = Method::from_bytes(req.method.as_bytes()).unwrap_or(Method::GET);

    let mut outgoing = state.client.request(method, &target_url);
    for name in ["content-type", "x-api-key", "authorization", "accept", "x-client-name"] {
        if let Some(val) = req.headers.get(name) {
            outgoing = outgoing.header(name, val);
        }
    }
    if !req.body.is_empty() {
        outgoing = outgoing.body(req.body.clone());
    }

    match outgoing.send().await {
        Ok(backend_resp) => {
            let status = backend_resp.status().as_u16();
            let content_type = backend_resp
                .headers()
                .get("content-type")
                .and_then(|v| v.to_str().ok())
                .unwrap_or("application/json")
                .to_string();
            let bytes = backend_resp.bytes().await.unwrap_or_default().to_vec();
            write_http_response_with_cors(stream, status, &content_type, &bytes, cors_origin)
                .await?;
            Ok((status, bytes))
        }
        Err(e) => {
            let err_bytes = serde_json::to_vec(
                &json!({ "detail": format!("Failed forwarding to Python backend: {e}") }),
            )
            .unwrap_or_default();
            write_http_response_with_cors(
                stream,
                502,
                "application/json",
                &err_bytes,
                cors_origin,
            )
            .await?;
            Ok((502, err_bytes))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::config::GatewayConfig;

    #[tokio::test]
    async fn gateway_health_succeeds_without_waking_backend() {
        let mut cfg = GatewayConfig::default();
        cfg.project_lang = "fa".into();
        cfg.auto_start_on_request = false;
        let mgr = BackendManager::with_config_path(cfg, None);

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            let _ = serve_gateway_on(listener, mgr).await;
        });

        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        let health: serde_json::Value = client
            .get(format!("http://{addr}/health"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(health["status"], "gateway_ready");
        assert_eq!(health["backend_running"], false);
        assert_eq!(health["default_model"], "multilingual");

        let status: serde_json::Value = client
            .get(format!("http://{addr}/gateway/status"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(status["state"], "stopped");

        let blocked = client
            .post(format!("http://{addr}/predict"))
            .header("X-Client-Name", "sample-client")
            .json(&json!({"state": "test"}))
            .send()
            .await
            .unwrap();
        assert_eq!(blocked.status().as_u16(), 503);

        let traffic: serde_json::Value = client
            .get(format!("http://{addr}/gateway/traffic"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(traffic["total_requests"], 2);
        assert_eq!(traffic["error_requests"], 1);
        assert_eq!(traffic["events"][0]["client_name"], "sample-client");
    }

    #[tokio::test]
    async fn gateway_forwards_post_request_to_backend() {
        // Spawn a tiny mock backend on an ephemeral port
        let backend_listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let backend_port = backend_listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            if let Ok((mut sock, _)) = backend_listener.accept().await {
                let _ = read_http_request(&mut sock).await;
                let payload = br#"{"status":"success","result":{"mocked":true}}"#;
                let _ = write_http_response_with_cors(&mut sock, 200, "application/json", payload, None).await;
            }
        });

        let mut cfg = GatewayConfig::default();
        cfg.backend_port = backend_port;
        cfg.auto_start_on_request = false;
        let mgr = BackendManager::with_config_path(cfg, None);

        // Simulate running state by checking forward_to_backend directly via helper test
        let client = reqwest::Client::builder().no_proxy().build().unwrap();
        let state = GatewayAppState { manager: mgr, client: client.clone() };
        let gw_listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let gw_addr = gw_listener.local_addr().unwrap();
        tokio::spawn(async move {
            if let Ok((mut stream, _)) = gw_listener.accept().await {
                let req = read_http_request(&mut stream).await.unwrap();
                let _ = forward_to_backend(&state, &req, &mut stream, None).await;
            }
        });

        let resp: serde_json::Value = client
            .post(format!("http://{gw_addr}/predict"))
            .json(&json!({"state": "hello"}))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(resp["status"], "success");
        assert_eq!(resp["result"]["mocked"], true);
    }

    #[test]
    fn decodes_chunked_payload_correctly() {
        let raw = b"5\r\nhello\r\n6\r\n world\r\n0\r\n\r\n";
        assert_eq!(decode_chunked(raw).unwrap(), b"hello world");
    }

    #[tokio::test]
    async fn gateway_management_endpoints_control_config_and_logs() {
        let mut cfg = GatewayConfig::default();
        cfg.project_lang = "auto".into();
        let mgr = BackendManager::with_config_path(cfg, None);
        mgr.push_log("[test] ready").await;

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            let _ = serve_gateway_on(listener, mgr).await;
        });

        let client = reqwest::Client::builder().no_proxy().build().unwrap();

        let info: serde_json::Value = client
            .get(format!("http://{addr}/gateway/info"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(info["service"], "laya-gateway");
        assert_eq!(info["owner"], "desktop-tauri");

        let logs: serde_json::Value = client
            .get(format!("http://{addr}/gateway/logs"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(logs["logs"][0], "[test] ready");

        let clear_logs: serde_json::Value = client
            .post(format!("http://{addr}/gateway/logs/clear"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(clear_logs["ok"], true);

        let logs_after: serde_json::Value = client
            .get(format!("http://{addr}/gateway/logs"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(logs_after["logs"].as_array().unwrap().len(), 0);

        let save_resp: serde_json::Value = client
            .post(format!("http://{addr}/gateway/config"))
            .json(&json!({
                "config": {
                    "project_lang": "fa",
                    "gateway_port": 8100,
                    "backend_port": 8101,
                    "project_dir": "/tmp/laya",
                    "max_loaded": 2,
                    "auto_start_on_request": true,
                    "preload": false
                },
                "restart": false
            }))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(save_resp["ok"], true);
        assert_eq!(save_resp["config"]["project_lang"], "fa");

        let fetched_cfg: serde_json::Value = client
            .get(format!("http://{addr}/gateway/config"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(fetched_cfg["project_lang"], "fa");

        let bad_ctrl = client
            .post(format!("http://{addr}/gateway/control"))
            .json(&json!({"action": "explode"}))
            .send()
            .await
            .unwrap();
        assert_eq!(bad_ctrl.status().as_u16(), 400);

        let clear_traffic: serde_json::Value = client
            .post(format!("http://{addr}/gateway/traffic/clear"))
            .send()
            .await
            .unwrap()
            .json()
            .await
            .unwrap();
        assert_eq!(clear_traffic["ok"], true);
    }

    #[tokio::test]
    async fn management_endpoints_require_admin_token_and_block_external_cors() {
        let mut cfg = GatewayConfig::default();
        cfg.api_key = Some("super-secret-api-key".into());
        let mgr = BackendManager::with_admin_token(cfg, None, Some("deadbeef".repeat(8)));

        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            let _ = serve_gateway_on(listener, mgr).await;
        });

        let client = reqwest::Client::builder().no_proxy().build().unwrap();

        // Missing token -> 401
        let unauth = client
            .get(format!("http://{addr}/gateway/config"))
            .send()
            .await
            .unwrap();
        assert_eq!(unauth.status().as_u16(), 401);

        // External browser origin -> 403 on both /gateway/* and /health
        let evil_gw = client
            .get(format!("http://{addr}/gateway/info"))
            .header("Origin", "https://evil.example.com")
            .send()
            .await
            .unwrap();
        assert_eq!(evil_gw.status().as_u16(), 403);

        let evil_inf = client
            .get(format!("http://{addr}/health"))
            .header("Origin", "https://evil.example.com")
            .send()
            .await
            .unwrap();
        assert_eq!(evil_inf.status().as_u16(), 403);

        // Valid admin token -> 200 and api_key redacted
        let token = "deadbeef".repeat(8);
        let cfg_resp = client
            .get(format!("http://{addr}/gateway/config"))
            .header("X-Laya-Admin-Token", &token)
            .send()
            .await
            .unwrap()
            .json::<serde_json::Value>()
            .await
            .unwrap();
        assert!(cfg_resp["api_key"].is_null());
        assert_eq!(cfg_resp["api_key_configured"], true);

        // Loopback origin allowed on /health with echoed Origin (not *)
        let local_inf = client
            .get(format!("http://{addr}/health"))
            .header("Origin", "tauri://localhost")
            .send()
            .await
            .unwrap();
        assert_eq!(local_inf.status().as_u16(), 200);
        assert_eq!(
            local_inf.headers().get("access-control-allow-origin").unwrap(),
            "tauri://localhost"
        );
    }
}
