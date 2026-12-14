import { realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { inspectEnvironment } from '../core/environment.mjs';
import { HybridGateway } from '../core/hybrid_gateway.mjs';

const PERSIAN_ARABIC_RE = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function containsNonLatinScript(value) {
  try {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return PERSIAN_ARABIC_RE.test(text);
  } catch {
    return false;
  }
}

function validateModelSafety(state, model) {
  if ((model === 'english' || model === 'typed-decisions') && containsNonLatinScript(state)) {
    return (
      `Blocked unsafe model override "${model}" on Persian/Arabic script input. ` +
      'English checkpoints produce high-confidence errors on non-Latin text. ' +
      'Omit "model" for automatic routing or pass model="multilingual".'
    );
  }
  return null;
}

const TOOLS = [
  {
    name: 'laya_status',
    description:
      'Inspect Laya Gateway hybrid mode (attached to Desktop app vs embedded), Python backend state, loaded models, ports, config, and live client traffic stats.',
    inputSchema: {
      type: 'object',
      properties: {
        include_logs: {
          type: 'boolean',
          description: 'Include recent backend log lines (default false).',
        },
      },
    },
  },
  {
    name: 'laya_control',
    description:
      'Start, stop, toggle, or restart the Laya Python backend, or update default project_lang (auto | fa | en | typed-decisions).',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['start', 'stop', 'toggle', 'restart'],
          description: 'Optional lifecycle action for the Python backend.',
        },
        project_lang: {
          type: 'string',
          enum: ['auto', 'fa', 'en', 'typed-decisions'],
          description: 'Optional default project language setting to persist.',
        },
        auto_start_on_request: {
          type: 'boolean',
          description: 'Optional setting to auto-wake Python backend on inference requests.',
        },
      },
    },
  },
  {
    name: 'laya_route',
    description:
      'Dry-run Laya model routing (POST /route) to verify which checkpoint (multilingual vs english) will be selected without loading model weights.',
    inputSchema: {
      type: 'object',
      properties: {
        state: {
          description: 'Non-empty string, JSON object, or array representing the item to classify.',
        },
        questions: {
          type: 'object',
          description: 'Map of question keys to Laya question specs (noul, choice, score).',
        },
        model: {
          type: 'string',
          enum: ['multilingual', 'english', 'typed-decisions'],
          description: 'Optional explicit model override. Omit for automatic language routing.',
        },
      },
      required: ['state', 'questions'],
    },
  },
  {
    name: 'laya_predict',
    description:
      'Run fast calibrated System 1 decisions (POST /predict) with noul (yes/no), choice (single-select), and score (ordered rubric) questions.',
    inputSchema: {
      type: 'object',
      properties: {
        state: {
          description: 'Non-empty string, JSON object, or array representing the state/text to evaluate.',
        },
        questions: {
          type: 'object',
          description:
            'Map of question names to {type: "noul"|"choice"|"score", instructions, criteria?}.',
        },
        model: {
          type: 'string',
          enum: ['multilingual', 'english', 'typed-decisions'],
          description: 'Optional model override. Never pass english/typed-decisions for Persian text.',
        },
        client_name: {
          type: 'string',
          description: 'Optional X-Client-Name label for Live Traffic (default: antigravity-agent).',
        },
      },
      required: ['state', 'questions'],
    },
  },
  {
    name: 'laya_decide',
    description:
      'Evaluate a JSON Schema structured decision (POST /decide) returning calibrated values, probabilities, and confidence.',
    inputSchema: {
      type: 'object',
      properties: {
        state: {
          description: 'Non-empty string, JSON object, or array to evaluate.',
        },
        json_schema: {
          type: 'object',
          description: 'JSON Schema object describing the required structured decision output.',
        },
        model: {
          type: 'string',
          enum: ['multilingual', 'english', 'typed-decisions'],
          description: 'Optional model override. Omit for automatic script routing.',
        },
        client_name: {
          type: 'string',
          description: 'Optional X-Client-Name label for Live Traffic (default: antigravity-agent).',
        },
      },
      required: ['state', 'json_schema'],
    },
  },
];

function toolResult(data, isError = false) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

export function createMcpServer({ gateway = new HybridGateway({ owner: 'antigravity-mcp', autoWatchdog: false }) } = {}) {
  let started = false;
  async function ensureGateway() {
    if (!started) {
      await gateway.start();
      started = true;
    } else {
      await gateway.reconcile();
    }
    return gateway;
  }

  async function handleToolCall(name, args = {}) {
    const gw = await ensureGateway();

    if (name === 'laya_status') {
      const snap = await gw.getSnapshot();
      const environment = await inspectEnvironment(snap.config);
      const out = {
        mode: snap.mode,
        owner: snap.owner,
        gateway_url: `http://127.0.0.1:${snap.gateway_port}`,
        status: snap.status,
        environment,
        config: {
          project_lang: snap.config.project_lang,
          device: snap.config.device,
          gateway_port: snap.config.gateway_port,
          backend_port: snap.config.backend_port,
          project_dir: snap.config.project_dir,
          auto_start_on_request: snap.config.auto_start_on_request,
          preload: snap.config.preload,
        },
        traffic_summary: {
          total_requests: snap.traffic?.total_requests ?? 0,
          error_requests: snap.traffic?.error_requests ?? 0,
          active_in_flight: snap.traffic?.active_in_flight ?? 0,
          clients: snap.traffic?.clients ?? [],
        },
        ...(args.include_logs ? { logs: snap.logs } : {}),
      };
      return toolResult(out);
    }

    if (name === 'laya_control') {
      const patch = {};
      if (typeof args.project_lang === 'string') patch.project_lang = args.project_lang;
      if (typeof args.auto_start_on_request === 'boolean') {
        patch.auto_start_on_request = args.auto_start_on_request;
      }

      let configResult = null;
      if (Object.keys(patch).length > 0) {
        configResult = await gw.saveConfig(patch, {
          restart: args.action === 'restart',
        });
      }

      let status = configResult?.status || null;
      if (args.action && !(Object.keys(patch).length > 0 && args.action === 'restart')) {
        status = await gw.controlBackend(args.action);
      }
      if (!status) {
        status = await gw.getStatus();
      }

      return toolResult({
        ...gw.getModeInfo(),
        status,
        ...(configResult ? { config: configResult.config } : {}),
      });
    }

    if (name === 'laya_route') {
      const safetyErr = validateModelSafety(args.state, args.model);
      if (safetyErr) return toolResult({ error: safetyErr }, true);

      const body = { state: args.state, questions: args.questions };
      if (args.model) body.model = args.model;
      const res = await gw.callGatewayApi('POST', '/route', body, {
        'X-Client-Name': 'antigravity-agent',
      });
      return toolResult(res.data ?? { status: res.status, raw: res.raw }, res.status >= 400);
    }

    if (name === 'laya_predict') {
      const safetyErr = validateModelSafety(args.state, args.model);
      if (safetyErr) return toolResult({ error: safetyErr }, true);

      const body = { state: args.state, questions: args.questions };
      if (args.model) body.model = args.model;
      const clientName =
        typeof args.client_name === 'string' && args.client_name.trim()
          ? args.client_name.trim()
          : 'antigravity-agent';
      const res = await gw.callGatewayApi('POST', '/predict', body, {
        'X-Client-Name': clientName,
      });
      return toolResult(res.data ?? { status: res.status, raw: res.raw }, res.status >= 400);
    }

    if (name === 'laya_decide') {
      const safetyErr = validateModelSafety(args.state, args.model);
      if (safetyErr) return toolResult({ error: safetyErr }, true);

      const body = { state: args.state, json_schema: args.json_schema };
      if (args.model) body.model = args.model;
      const clientName =
        typeof args.client_name === 'string' && args.client_name.trim()
          ? args.client_name.trim()
          : 'antigravity-agent';
      const res = await gw.callGatewayApi('POST', '/decide', body, {
        'X-Client-Name': clientName,
      });
      return toolResult(res.data ?? { status: res.status, raw: res.raw }, res.status >= 400);
    }

    throw Object.assign(new Error(`Unknown tool: ${name}`), { code: -32601 });
  }

  async function handleMessage(msg) {
    const id = msg?.id ?? null;
    const method = typeof msg?.method === 'string' ? msg.method : '';
    const params = msg?.params && typeof msg.params === 'object' ? msg.params : {};

    if (method === 'notifications/initialized' || method.startsWith('notifications/')) {
      return null;
    }

    if (method === 'initialize') {
      const protocolVersion =
        typeof params.protocolVersion === 'string' ? params.protocolVersion : '2024-11-05';
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'laya-gateway', version: '3.2.0' },
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
    }

    if (method === 'tools/call') {
      const toolName = typeof params.name === 'string' ? params.name : '';
      const toolArgs = params.arguments && typeof params.arguments === 'object' ? params.arguments : {};
      try {
        const result = await handleToolCall(toolName, toolArgs);
        return { jsonrpc: '2.0', id, result };
      } catch (err) {
        if (err && typeof err.code === 'number') {
          return { jsonrpc: '2.0', id, error: { code: err.code, message: err.message } };
        }
        return {
          jsonrpc: '2.0',
          id,
          result: toolResult({ error: err.message || String(err) }, true),
        };
      }
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  }

  return {
    handleMessage,
    async close() {
      await gateway.stop();
    },
  };
}

function runStdioServer() {
  const server = createMcpServer();
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

  const shutdown = async () => {
    await server.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let msg;
    try {
      msg = JSON.parse(trimmed);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: `Parse error: ${err.message}` },
        })}\n`,
      );
      return;
    }

    const resp = await server.handleMessage(msg);
    if (resp) {
      process.stdout.write(`${JSON.stringify(resp)}\n`);
    }
  });

  rl.on('close', () => {
    server.close().finally(() => process.exit(0));
  });
}

const isEntrypoint = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isEntrypoint) {
  runStdioServer();
}
