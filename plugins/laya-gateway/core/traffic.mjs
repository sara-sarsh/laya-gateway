const MAX_TRAFFIC_EVENTS = 150;
const MAX_PREVIEW_CHARS = 8000;

const MODEL_POINTERS = [
  ['result', 'routing', 'model'],
  ['routing', 'model'],
  ['results', 0, 'routing', 'model'],
  ['routing', 0, 'model'],
  ['default_model'],
];

export function resolveClientName(headers = {}) {
  const lower = {};
  for (const [k, v] of Object.entries(headers || {})) {
    if (v !== undefined && v !== null) {
      lower[k.toLowerCase()] = Array.isArray(v) ? String(v[0]) : String(v);
    }
  }
  const explicit = lower['x-client-name']?.trim();
  if (explicit) {
    return [...explicit].slice(0, 48).join('');
  }
  const ua = lower['user-agent'];
  if (ua) {
    const low = ua.toLowerCase();
    if (low.includes('curl')) return 'curl';
    if (low.includes('httpx')) return 'python-httpx';
    if (low.includes('python-requests')) return 'python-requests';
    if (low.includes('undici') || low.includes('node')) return 'node-js';
    if (low.includes('mozilla') || low.includes('webkit') || low.includes('chrome')) {
      return 'browser';
    }
    const first = ua.split(/[\/\s]/)[0]?.trim();
    if (first) return [...first].slice(0, 32).join('');
  }
  return 'anonymous';
}

export function extractModelName(responseBytes) {
  if (!responseBytes || responseBytes.length === 0) return null;
  try {
    const text = Buffer.isBuffer(responseBytes)
      ? responseBytes.toString('utf-8')
      : String(responseBytes);
    const val = JSON.parse(text);
    for (const pathParts of MODEL_POINTERS) {
      let cur = val;
      for (const part of pathParts) {
        if (cur == null || typeof cur !== 'object') {
          cur = undefined;
          break;
        }
        cur = cur[part];
      }
      if (typeof cur === 'string' && cur) {
        return cur;
      }
    }
  } catch {
    // Non-JSON responses naturally have no model field.
  }
  return null;
}

export function formatJsonPreview(bytes, maxChars = MAX_PREVIEW_CHARS) {
  if (!bytes || bytes.length === 0) return '';
  const rawText = Buffer.isBuffer(bytes) ? bytes.toString('utf-8') : String(bytes);
  let formatted = rawText;
  try {
    formatted = JSON.stringify(JSON.parse(rawText), null, 2);
  } catch {
    // Keep raw text when payload is not valid JSON.
  }
  const chars = [...formatted];
  if (chars.length <= maxChars) {
    return formatted;
  }
  return `${chars.slice(0, maxChars).join('')}\n... [truncated]`;
}

export class TrafficTracker {
  #events = [];
  #clients = new Map();
  #totalRequests = 0;
  #errorRequests = 0;
  #nextId = 1;
  #inFlight = 0;

  beginRequest() {
    this.#inFlight += 1;
    let released = false;
    return () => {
      if (!released) {
        released = true;
        this.#inFlight = Math.max(0, this.#inFlight - 1);
      }
    };
  }

  record({
    clientName,
    method,
    path,
    status,
    latencyMs,
    requestBody,
    responseBody,
  }) {
    const nowMs = Date.now();
    const id = this.#nextId++;
    const model = extractModelName(responseBody);
    const requestPreview = formatJsonPreview(requestBody, MAX_PREVIEW_CHARS);
    const responsePreview = formatJsonPreview(responseBody, MAX_PREVIEW_CHARS);

    this.#totalRequests += 1;
    const isError = status >= 400;
    if (isError) {
      this.#errorRequests += 1;
    }

    const existing = this.#clients.get(clientName) || {
      client_name: clientName,
      total_requests: 0,
      error_count: 0,
      total_latency_ms: 0,
      last_seen_ms: nowMs,
      last_path: path,
      last_model: model,
    };

    existing.total_requests += 1;
    if (isError) existing.error_count += 1;
    existing.total_latency_ms += latencyMs;
    existing.last_seen_ms = nowMs;
    existing.last_path = path;
    if (model) existing.last_model = model;
    this.#clients.set(clientName, existing);

    if (this.#events.length >= MAX_TRAFFIC_EVENTS) {
      this.#events.shift();
    }
    this.#events.push({
      id,
      timestamp_ms: nowMs,
      client_name: clientName,
      method,
      path,
      status,
      latency_ms: latencyMs,
      model,
      request_preview: requestPreview,
      response_preview: responsePreview,
    });
  }

  snapshot() {
    const events = [...this.#events].reverse();
    const clients = [...this.#clients.values()]
      .map((acc) => ({
        client_name: acc.client_name,
        total_requests: acc.total_requests,
        error_count: acc.error_count,
        avg_latency_ms: acc.total_requests
          ? Math.floor(acc.total_latency_ms / acc.total_requests)
          : 0,
        last_seen_ms: acc.last_seen_ms,
        last_path: acc.last_path,
        last_model: acc.last_model,
      }))
      .sort((a, b) => b.last_seen_ms - a.last_seen_ms);

    return {
      events,
      clients,
      total_requests: this.#totalRequests,
      error_requests: this.#errorRequests,
      active_in_flight: this.#inFlight,
    };
  }

  clear() {
    this.#events = [];
    this.#clients.clear();
    this.#totalRequests = 0;
    this.#errorRequests = 0;
  }
}
