import http from 'node:http';

export function httpRequestLoopback({
  host = '127.0.0.1',
  port,
  method = 'GET',
  path = '/',
  headers = {},
  body = null,
  timeoutMs = 5000,
}) {
  return new Promise((resolve, reject) => {
    const payload =
      body == null
        ? null
        : Buffer.isBuffer(body)
          ? body
          : typeof body === 'string'
            ? Buffer.from(body, 'utf-8')
            : Buffer.from(JSON.stringify(body), 'utf-8');

    const outHeaders = { ...headers };
    if (payload !== null && !outHeaders['content-length'] && !outHeaders['Content-Length']) {
      outHeaders['content-length'] = String(payload.length);
    }
    if (
      payload !== null &&
      typeof body === 'object' &&
      !Buffer.isBuffer(body) &&
      !outHeaders['content-type'] &&
      !outHeaders['Content-Type']
    ) {
      outHeaders['content-type'] = 'application/json';
    }

    const req = http.request(
      {
        host,
        port,
        method,
        path,
        headers: outHeaders,
        timeout: timeoutMs,
        agent: false,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const bodyBuffer = Buffer.concat(chunks);
          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            bodyBuffer,
            text() {
              return bodyBuffer.toString('utf-8');
            },
            json() {
              return JSON.parse(bodyBuffer.toString('utf-8'));
            },
          });
        });
      },
    );

    req.on('timeout', () => {
      req.destroy(new Error(`Loopback request timed out after ${timeoutMs}ms (${method} ${path})`));
    });
    req.on('error', (err) => reject(err));

    if (payload !== null && payload.length > 0) {
      req.write(payload);
    }
    req.end();
  });
}

export async function httpJsonLoopback(options) {
  const resp = await httpRequestLoopback(options);
  let data = null;
  const raw = resp.text();
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = { detail: raw };
    }
  }
  return { status: resp.status, headers: resp.headers, data, raw };
}
