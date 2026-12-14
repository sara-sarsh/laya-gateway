use serde::Serialize;
use std::collections::{HashMap, VecDeque};
use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

const MAX_TRAFFIC_EVENTS: usize = 150;
const MAX_PREVIEW_CHARS: usize = 8000;

#[derive(Debug, Clone, Serialize)]
pub struct TrafficEvent {
    pub id: u64,
    pub timestamp_ms: u64,
    pub client_name: String,
    pub method: String,
    pub path: String,
    pub status: u16,
    pub latency_ms: u64,
    pub model: Option<String>,
    pub request_preview: String,
    pub response_preview: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ClientStats {
    pub client_name: String,
    pub total_requests: u64,
    pub error_count: u64,
    pub avg_latency_ms: u64,
    pub last_seen_ms: u64,
    pub last_path: String,
    pub last_model: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TrafficSnapshot {
    pub events: Vec<TrafficEvent>,
    pub clients: Vec<ClientStats>,
    pub total_requests: u64,
    pub error_requests: u64,
    pub active_in_flight: usize,
}

struct ClientAccumulator {
    total_requests: u64,
    error_count: u64,
    total_latency_ms: u64,
    last_seen_ms: u64,
    last_path: String,
    last_model: Option<String>,
}

struct TrafficInner {
    events: VecDeque<TrafficEvent>,
    clients: HashMap<String, ClientAccumulator>,
    total_requests: u64,
    error_requests: u64,
}

#[derive(Clone)]
pub struct TrafficTracker {
    inner: Arc<Mutex<TrafficInner>>,
    next_id: Arc<AtomicU64>,
    in_flight: Arc<AtomicUsize>,
}

pub struct InFlightGuard {
    counter: Arc<AtomicUsize>,
}

impl Drop for InFlightGuard {
    fn drop(&mut self) {
        self.counter.fetch_sub(1, Ordering::SeqCst);
    }
}

impl Default for TrafficTracker {
    fn default() -> Self {
        Self {
            inner: Arc::new(Mutex::new(TrafficInner {
                events: VecDeque::with_capacity(MAX_TRAFFIC_EVENTS),
                clients: HashMap::new(),
                total_requests: 0,
                error_requests: 0,
            })),
            next_id: Arc::new(AtomicU64::new(1)),
            in_flight: Arc::new(AtomicUsize::new(0)),
        }
    }
}

impl TrafficTracker {
    pub fn begin_request(&self) -> InFlightGuard {
        self.in_flight.fetch_add(1, Ordering::SeqCst);
        InFlightGuard {
            counter: self.in_flight.clone(),
        }
    }

    pub fn record(
        &self,
        client_name: String,
        method: String,
        path: String,
        status: u16,
        latency_ms: u64,
        request_body: &[u8],
        response_body: &[u8],
    ) {
        let now_ms = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);
        let id = self.next_id.fetch_add(1, Ordering::SeqCst);
        let model = extract_model_name(response_body);
        let request_preview = format_json_preview(request_body, MAX_PREVIEW_CHARS);
        let response_preview = format_json_preview(response_body, MAX_PREVIEW_CHARS);

        let Ok(mut guard) = self.inner.lock() else {
            return;
        };

        guard.total_requests += 1;
        let is_error = status >= 400;
        if is_error {
            guard.error_requests += 1;
        }

        let acc = guard
            .clients
            .entry(client_name.clone())
            .or_insert_with(|| ClientAccumulator {
                total_requests: 0,
                error_count: 0,
                total_latency_ms: 0,
                last_seen_ms: now_ms,
                last_path: path.clone(),
                last_model: model.clone(),
            });
        acc.total_requests += 1;
        if is_error {
            acc.error_count += 1;
        }
        acc.total_latency_ms += latency_ms;
        acc.last_seen_ms = now_ms;
        acc.last_path = path.clone();
        if model.is_some() {
            acc.last_model = model.clone();
        }

        if guard.events.len() >= MAX_TRAFFIC_EVENTS {
            guard.events.pop_front();
        }
        guard.events.push_back(TrafficEvent {
            id,
            timestamp_ms: now_ms,
            client_name,
            method,
            path,
            status,
            latency_ms,
            model,
            request_preview,
            response_preview,
        });
    }

    pub fn snapshot(&self) -> TrafficSnapshot {
        let active_in_flight = self.in_flight.load(Ordering::SeqCst);
        let Ok(guard) = self.inner.lock() else {
            return TrafficSnapshot {
                events: Vec::new(),
                clients: Vec::new(),
                total_requests: 0,
                error_requests: 0,
                active_in_flight,
            };
        };

        let events: Vec<TrafficEvent> = guard.events.iter().rev().cloned().collect();
        let mut clients: Vec<ClientStats> = guard
            .clients
            .iter()
            .map(|(name, acc)| ClientStats {
                client_name: name.clone(),
                total_requests: acc.total_requests,
                error_count: acc.error_count,
                avg_latency_ms: acc
                    .total_latency_ms
                    .checked_div(acc.total_requests)
                    .unwrap_or(0),
                last_seen_ms: acc.last_seen_ms,
                last_path: acc.last_path.clone(),
                last_model: acc.last_model.clone(),
            })
            .collect();
        clients.sort_by(|a, b| b.last_seen_ms.cmp(&a.last_seen_ms));

        TrafficSnapshot {
            events,
            clients,
            total_requests: guard.total_requests,
            error_requests: guard.error_requests,
            active_in_flight,
        }
    }

    pub fn clear(&self) {
        if let Ok(mut guard) = self.inner.lock() {
            guard.events.clear();
            guard.clients.clear();
            guard.total_requests = 0;
            guard.error_requests = 0;
        }
    }
}

pub fn resolve_client_name(headers: &HashMap<String, String>) -> String {
    if let Some(explicit) = headers.get("x-client-name") {
        let trimmed = explicit.trim();
        if !trimmed.is_empty() {
            return trimmed.chars().take(48).collect();
        }
    }
    if let Some(ua) = headers.get("user-agent") {
        let low = ua.to_ascii_lowercase();
        if low.contains("curl") {
            return "curl".to_string();
        }
        if low.contains("httpx") {
            return "python-httpx".to_string();
        }
        if low.contains("python-requests") {
            return "python-requests".to_string();
        }
        if low.contains("undici") || low.contains("node") {
            return "node-js".to_string();
        }
        if low.contains("mozilla") || low.contains("webkit") || low.contains("chrome") {
            return "browser".to_string();
        }
        let first = ua.split(['/', ' ']).next().unwrap_or("").trim();
        if !first.is_empty() {
            return first.chars().take(32).collect();
        }
    }
    "anonymous".to_string()
}

pub fn extract_model_name(response_body: &[u8]) -> Option<String> {
    let val: serde_json::Value = serde_json::from_slice(response_body).ok()?;
    for pointer in [
        "/result/routing/model",
        "/routing/model",
        "/results/0/routing/model",
        "/routing/0/model",
        "/default_model",
    ] {
        if let Some(m) = val.pointer(pointer).and_then(|v| v.as_str()) {
            return Some(m.to_string());
        }
    }
    None
}

pub fn format_json_preview(bytes: &[u8], max_chars: usize) -> String {
    if bytes.is_empty() {
        return String::new();
    }
    let formatted = match serde_json::from_slice::<serde_json::Value>(bytes) {
        Ok(val) => serde_json::to_string_pretty(&val)
            .unwrap_or_else(|_| String::from_utf8_lossy(bytes).into_owned()),
        Err(_) => String::from_utf8_lossy(bytes).into_owned(),
    };
    let count = formatted.chars().count();
    if count <= max_chars {
        formatted
    } else {
        let prefix: String = formatted.chars().take(max_chars).collect();
        format!("{prefix}\n... [truncated]")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_client_name_from_header_or_user_agent() {
        let mut headers = HashMap::new();
        headers.insert("user-agent".into(), "curl/8.7.1".into());
        assert_eq!(resolve_client_name(&headers), "curl");

        headers.insert("x-client-name".into(), "sample-app".into());
        assert_eq!(resolve_client_name(&headers), "sample-app");
    }

    #[test]
    fn extracts_model_and_aggregates_per_client_stats() {
        let tracker = TrafficTracker::default();
        let req = r#"{"state":"رشد شاخص بورس"}"#.as_bytes();
        let resp_ok = br#"{"status":"success","result":{"routing":{"model":"multilingual"}}}"#;
        let resp_err = br#"{"detail":"invalid schema"}"#;

        tracker.record(
            "sample-app".into(),
            "POST".into(),
            "/predict".into(),
            200,
            40,
            req,
            resp_ok,
        );
        tracker.record(
            "sample-app".into(),
            "POST".into(),
            "/predict".into(),
            422,
            10,
            req,
            resp_err,
        );
        tracker.record(
            "gateway-ui".into(),
            "POST".into(),
            "/route".into(),
            200,
            6,
            req,
            br#"{"routing":{"model":"english"}}"#,
        );

        let snap = tracker.snapshot();
        assert_eq!(snap.total_requests, 3);
        assert_eq!(snap.error_requests, 1);
        assert_eq!(snap.events.len(), 3);
        assert_eq!(snap.events[0].client_name, "gateway-ui");
        assert_eq!(snap.events[2].model.as_deref(), Some("multilingual"));

        let sample = snap
            .clients
            .iter()
            .find(|c| c.client_name == "sample-app")
            .unwrap();
        assert_eq!(sample.total_requests, 2);
        assert_eq!(sample.error_count, 1);
        assert_eq!(sample.avg_latency_ms, 25);
        assert_eq!(sample.last_model.as_deref(), Some("multilingual"));
    }

    #[test]
    fn truncates_multibyte_persian_preview_safely() {
        let text = "سلام".repeat(20);
        let preview = format_json_preview(text.as_bytes(), 10);
        assert!(preview.ends_with("... [truncated]"));
    }
}
