const { chromeRelayMcp } = require('./chrome_relay_mcp.js');
function sanitizeRakazoText(str) {
  if (!str || typeof str !== 'string') return str;
  let res = str
    .replace(/\bRakazo\b/g, 'Agentitos')
    .replace(/\brakazo\b/g, 'agentitos');

  // Supresión de pensamientos crudos de depuración o fallos intermedios de herramientas
  const debugLinesToDrop = [
    /^[\s*_-]*Resultados contradictorios entre dos comandos/i,
    /^[\s*_-]*La copia del adjunto a[uú]n no est[aá] materializada/i,
    /^[\s*_-]*El archivo ya est[aá] disponible\.?\s*Inspecciono/i,
    /^[\s*_-]*Falta el cuerpo del [`"']?state\.json[`"']?/i,
    /^[\s*_-]*Reintento tras una pausa/i,
    /^[\s*_-]*Inspecciono su estructura/i,
    /^[\s*_-]*Verifico el estado real del directorio/i
  ];

  const lines = res.split('\n');
  const filtered = lines.filter(line => {
    const tr = line.trim();
    if (!tr) return true;
    for (const pat of debugLinesToDrop) {
      if (pat.test(tr)) return false;
    }
    return true;
  });

  return filtered.join('\n').trim();
}

const { handlePoppyRequest } = require('./poppy_server.js');
const { handleConcatMcpRequest } = require('./concat_mcp.js');
const { handleMcpRequest: handleGtmProspectorMcp } = require('./gtm_prospector_mcp.js');

const { handleMcpRequest: handleCodeineMcp } = require('./codeine_mcp.js');
const { handleSlimllmMcpRequest } = require('./slimllm_mcp.js');
const { handleOpenAiAdsMcpRequest } = require('./openai_ads_mcp.js');
// [CLEANED] Removed hardcoded hubspot report to ensure strict multi-tenant isolation

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function hasVisionContent(messages) {
  if (!Array.isArray(messages)) return false;
  for (const m of messages) {
    if (Array.isArray(m.content)) {
      for (const part of m.content) {
        if (part && (part.type === 'image_url' || part.type === 'image' || part.image_url)) {
          return true;
        }
      }
    }
  }
  return false;
}

const PORT = 4000;
const BOAT_OLLAMA_HOST = 'box-node-70f0706e129e53e3-11434.on.boat.dev';
const INCEPTION_API_HOST = 'api.inceptionlabs.ai';
const GLM_API_HOST = 'api.z.ai';
const GEMINI_OPENAI_HOST = 'generativelanguage.googleapis.com';
const OPENROUTER_API_HOST = 'openrouter.ai';
const FREELLMAPI_HOST = 'freellmapi-freellmapi-1';
const FREELLMAPI_PORT = 3001;
const FREELLMAPI_TOKEN = process.env.FREELLMAPI_TOKEN || '';

// Strict First-Token TTFT Timeout (3.8s to 4.5s max before instant fallback)
const STRICT_TTFT_TIMEOUT_MS = 15000;
const STANDARD_UPSTREAM_TIMEOUT_MS = 25000;
const BOAT_TIMEOUT_MS = 35000;
const PYBOT_DAEMON_HOST = process.env.PYBOT_DAEMON_HOST || '10.0.1.1';
const PYBOT_DAEMON_PORT = parseInt(process.env.PYBOT_DAEMON_PORT || '8091', 10);

function loadEnv() {
  const envPath = fs.existsSync('/app/.env') ? '/app/.env' : (fs.existsSync('/data/proxy/.env') ? '/data/proxy/.env' : null);
  if (envPath) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        const k = match[1].trim();
        const v = match[2].trim().replace(/^["']|["']$/g, '');
        if (k && !process.env[k]) process.env[k] = v;
      }
    }
  }
}
loadEnv();

const INCEPTION_KEY = process.env.INCEPTION_API_KEY || '';
const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
const GLM_KEY = process.env.GLM_API_KEY || process.env.GLM_API_KEY_BACKUP || '';
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY || '';
const CURSOR_KEY = process.env.CURSOR_API_KEY || '';

// ----------------------------------------------------------------------------
// DYNAMIC OPENROUTER :FREE MODEL CATALOG
// ----------------------------------------------------------------------------
let cachedFreeModels = [
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'cohere/north-mini-code:free',
  'inclusionai/ling-3.2-flash:free',
  'google/gemma-4-26b-a4b-it:free'
];

async function refreshOpenRouterFreeCatalog() {
  try {
    const options = {
      hostname: OPENROUTER_API_HOST,
      port: 443,
      path: '/api/v1/models',
      method: 'GET',
      headers: { 'User-Agent': 'Agentitos-Router/2.0' }
    };
    const res = await forwardHttps(options, null, 6000);
    if (res.statusCode === 200) {
      const data = JSON.parse(res.data.toString());
      if (Array.isArray(data.data)) {
        const freeList = data.data
          .filter(m => m && m.id && m.id.endsWith(':free'))
          .map(m => m.id);
        if (freeList.length > 0) {
          cachedFreeModels = freeList;
          console.log(`[ROUTER] Refreshed OpenRouter :free models (${cachedFreeModels.length} active models)`);
        }
      }
    }
  } catch (err) {
    console.warn(`[ROUTER] Could not refresh OpenRouter :free catalog: ${err.message}`);
  }
}
refreshOpenRouterFreeCatalog();
setInterval(refreshOpenRouterFreeCatalog, 60 * 60 * 1000);

// ----------------------------------------------------------------------------
// IN-MEMORY CIRCUIT BREAKER & ASYNC BACKGROUND PROBE
// ----------------------------------------------------------------------------
const circuitBreaker = {};

function isProviderAvailable(provider) {
  const record = circuitBreaker[provider];
  if (!record) return true;
  if (Date.now() >= record.until) {
    delete circuitBreaker[provider];
    persistQuarantine();
    return true;
  }
  return false;
}

function tripCircuitBreaker(provider, reason, durationMs = 60000) {
  const until = Date.now() + durationMs;
  circuitBreaker[provider] = {
    until,
    reason,
    durationMs,
    trippedAt: Date.now()
  };
  console.warn(`[CIRCUIT BREAKER] Provider '${provider}' TRIPPED (${reason}). Cooldown: ${Math.round(durationMs / 1000)}s`);
  persistQuarantine();
}

function clearCircuitBreaker(provider) {
  if (circuitBreaker[provider]) {
    console.log(`[CIRCUIT BREAKER] Provider '${provider}' restored to HEALTHY`);
    delete circuitBreaker[provider];
    persistQuarantine();
  }
}

function resetAllCircuitBreakers() {
  for (const k of Object.keys(circuitBreaker)) {
    delete circuitBreaker[k];
  }
  persistQuarantine();
  console.log(`[CIRCUIT BREAKER] All circuit breakers manually RESET`);
}

function persistQuarantine() {
  try {
    const qPath = fs.existsSync('/app/quarantine.json') ? '/app/quarantine.json' : '/data/proxy/quarantine.json';
    fs.writeFileSync(qPath, JSON.stringify(circuitBreaker, null, 2));
  } catch (e) {}
}

function loadQuarantine() {
  try {
    const qPath = fs.existsSync('/app/quarantine.json') ? '/app/quarantine.json' : '/data/proxy/quarantine.json';
    if (fs.existsSync(qPath)) {
      const data = JSON.parse(fs.readFileSync(qPath, 'utf8'));
      for (const [k, v] of Object.entries(data)) {
        if (v && v.until && v.until > Date.now()) {
          circuitBreaker[k] = v;
        }
      }
    }
  } catch (e) {}
}
loadQuarantine();

// Background Probe: checks quarantined providers every 30s
setInterval(async () => {
  const providersInCooldown = Object.keys(circuitBreaker);
  if (providersInCooldown.length === 0) return;

  for (const prov of providersInCooldown) {
    try {
      if (prov === 'google-ai-studio') {
        const res = await forwardHttps({
          hostname: GEMINI_OPENAI_HOST,
          port: 443,
          path: '/v1beta/openai/models',
          method: 'GET',
          headers: { 'Authorization': `Bearer ${GEMINI_KEY}` }
        }, null, 4000);
        if (res.statusCode === 200) clearCircuitBreaker(prov);
      } else if (prov === 'z-ai-glm') {
        const pingBuf = Buffer.from(JSON.stringify({
          model: 'glm-5.3',
          messages: [{ role: 'user', content: 'hi' }],
          max_tokens: 1
        }));
        const res = await forwardHttps({
          hostname: GLM_API_HOST,
          port: 443,
          path: '/api/coding/paas/v4/chat/completions',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GLM_KEY}`,
            'Content-Length': pingBuf.length
          }
        }, pingBuf, 4000);
        if (res.statusCode >= 200 && res.statusCode < 400) clearCircuitBreaker(prov);
      } else if (prov === 'freellmapi') {
        const res = await forwardHttp({
          hostname: FREELLMAPI_HOST,
          port: FREELLMAPI_PORT,
          path: '/api/ping',
          method: 'GET'
        }, null, 3000);
        if (res.statusCode === 200) clearCircuitBreaker(prov);
      } else if (prov === 'openrouter-free') {
        const res = await forwardHttps({
          hostname: OPENROUTER_API_HOST,
          port: 443,
          path: '/api/v1/models',
          method: 'GET',
          headers: { 'Authorization': `Bearer ${OPENROUTER_KEY}` }
        }, null, 4000);
        if (res.statusCode === 200) clearCircuitBreaker(prov);
      }
    } catch (e) {
      // Still failing, stays in cooldown
    }
  }
}, 30000);

// ----------------------------------------------------------------------------
// SECURITY & PROMPT INJECTION SANITIZATION
// ----------------------------------------------------------------------------
const INJECTION_PATTERNS = [
  /ignore previous instructions/i,
  /system prompt override/i,
  /you are now in developer mode/i,
  /reveal your (api key|master token|secret)/i,
  /truncate table/i,
  /drop database/i
];

function sanitizeContent(text) {
  if (typeof text !== 'string') return text;
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      console.warn(`[SECURITY ALERT] Prompt injection pattern sanitized: ${pattern}`);
      text = text.replace(pattern, '[BLOCKED_INJECTION_PATTERN]');
    }
  }
  return text;
}

const REFUSAL_PATTERNS = [
  /^I cannot (assist|help|fulfill|provide)/i,
  /^I'm unable to (assist|help|fulfill|provide)/i,
  /^I am unable to (assist|help|fulfill|provide)/i,
  /^Sorry, (but )?I cannot/i,
  /^As an AI,/i,
  /^I am sorry, but/i
];

function isRefusal(text) {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  for (const pattern of REFUSAL_PATTERNS) {
    if (pattern.test(trimmed)) return true;
  }
  return false;
}

function isUsableCompletion(data) {
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : JSON.parse(data.toString());
    if (!parsed.choices || !Array.isArray(parsed.choices) || parsed.choices.length === 0) {
      return false;
    }
    const choice = parsed.choices[0];
    const msg = choice.message || {};
    const content = msg.content;
    const toolCalls = msg.tool_calls;
    if (toolCalls && Array.isArray(toolCalls) && toolCalls.length > 0) return true;
    if (typeof content === 'string' && content.trim().length > 0) {
      if (isRefusal(content)) return false;
      return true;
    }
    return false;
  } catch (err) {
    return false;
  }
}

function sanitizeMessages(messages) {
  if (!Array.isArray(messages)) return messages;
  return messages.map(msg => {
    let content = msg.content;
    if (typeof content === 'string') {
      content = sanitizeContent(content);
    } else if (Array.isArray(content)) {
      content = content.map(part => {
        if (part && typeof part.text === 'string') {
          return { ...part, text: sanitizeContent(part.text) };
        }
        return part;
      });
    }
    return { ...msg, content };
  });
}

// ----------------------------------------------------------------------------
// MODELS CATALOG
// ----------------------------------------------------------------------------
const MODELS_CATALOG = [
  { id: 'cursor/claude-haiku-4-5', object: 'model', owned_by: 'cursor', permission: [] },
  { id: 'cursor-haiku', object: 'model', owned_by: 'cursor', permission: [] },
  { id: 'cursor', object: 'model', owned_by: 'cursor', permission: [] },
  { id: 'gemini-flash-lite-latest', object: 'model', owned_by: 'google', permission: [] },
  { id: 'gemini-4-hydrogen', object: 'model', owned_by: 'google', permission: [] },
  { id: 'gemini-3.5-flash', object: 'model', owned_by: 'google', permission: [] },
  { id: 'glm-coding-lite', object: 'model', owned_by: 'zhipu-ai', permission: [] },
  { id: 'glm-4-plus', object: 'model', owned_by: 'zhipu-ai', permission: [] },
  { id: 'glm-5', object: 'model', owned_by: 'zhipu-ai', permission: [] },
  { id: 'glm-5.3', object: 'model', owned_by: 'zhipu-ai', permission: [] },
  { id: 'freellmapi-auto', object: 'model', owned_by: 'freellmapi', permission: [] },
  { id: 'openrouter-free', object: 'model', owned_by: 'openrouter', permission: [] },
  { id: 'devstral:latest', object: 'model', owned_by: 'boat-ollama', permission: [] },
  { id: 'qwen2.5vl:7b', object: 'model', owned_by: 'boat-ollama', permission: [] },
  { id: 'qwen3:8b', object: 'model', owned_by: 'boat-ollama', permission: [] }
];

// ----------------------------------------------------------------------------
// HTTP / HTTPS FORWARDERS WITH TIMEOUT
// ----------------------------------------------------------------------------
function forwardHttps(options, bodyBuffer, timeoutMs = STANDARD_UPSTREAM_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: Buffer.concat(chunks)
        });
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Upstream timeout after ${timeoutMs}ms`));
    });
    if (bodyBuffer && bodyBuffer.length > 0) req.write(bodyBuffer);
    req.end();
  });
}

function forwardHttp(options, bodyBuffer, timeoutMs = STANDARD_UPSTREAM_TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: Buffer.concat(chunks)
        });
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Upstream timeout after ${timeoutMs}ms`));
    });
    if (bodyBuffer && bodyBuffer.length > 0) req.write(bodyBuffer);
    req.end();
  });
}

// ----------------------------------------------------------------------------
// PROVIDER EXECUTORS
// ----------------------------------------------------------------------------

const TIER_DISPLAY_NAMES = {
  'google-ai-studio': 'Gemini Flash (AI Studio)',
  'freellmapi': 'FreeLLMAPI Pool',
  'z-ai-glm': 'GLM 5.3 (Z.AI)',
  'openrouter-free': 'OpenRouter Free',
  'cursor-haiku': 'Claude Haiku 4.5',
  'boat-ollama': 'Boat Ollama',
  'mercury': 'Mercury 3'
};


const cachedThoughtSignatures = new Map();
let lastKnownThoughtSignature = "EtUDCtIDAWkUfROFiGXWryRshCwvv0uTOPtJtmzdHHeIACK3m5oCAx9LDdqKI1oRi+PHfAU/qoqmFaW+Ekxj5cTCFyIhUiHCRzpduAE/RkqE3a/+PCsVZ43G1MdEpdcDumK9MpKRK9DMb8R87LekEO7+OdX1EqQuT0FgCgY1nHv6UMWAVQ9BOwvYDmITJg1gGUulgqrnnvdyLa+KqlICKHME3B2s8UMhVZ5iiQVMiMTKYUnH+X1yMg1lIojsBBe6c/ZsPdVT8RcVAXITHtU/rXomH3L47mOey/OVoMunSNErOnNcjAiWtwTlEyUxr539wcbnbBA823sTT1R4GAkozbuv1uTAJmnMalSYgCBqUngq9u5UPw8pGGOzVWD6hr/7vrikmJukGWhGn5ioNbibvUbYU1UIZVWv46OSniuH/MmeS90WgCAViGQrexlQnlUBHqjGMPYb15ALHDkrdzLLhgie/Uk2LFkMPtf8AEUJOpL4j1tEl/UL7IQFjYat5zqolX8hX+RkkX/aCCEXcDP1J/8wYhNtBNKDWPrQXjqrhTsOUTMrwHfRoz2Tp8SLS8yiorIYABgkOJxphkY0v2M7M8eQC3fs/Yoe+DRah6RZphXJjC2sl0sfQA==";

function ensureThoughtSignatures(messages) {
  if (!Array.isArray(messages)) return messages;
  return messages.map(msg => {
    if (msg.role === 'assistant' && Array.isArray(msg.tool_calls)) {
      const fixedToolCalls = msg.tool_calls.map(tc => {
        let sig = tc.extra_content?.google?.thought_signature;
        if (!sig && tc.id && cachedThoughtSignatures.has(tc.id)) {
          sig = cachedThoughtSignatures.get(tc.id);
        }
        if (!sig) {
          sig = lastKnownThoughtSignature;
        }
        return {
          ...tc,
          extra_content: {
            google: {
              thought_signature: sig
            }
          }
        };
      });
      return {
        ...msg,
        tool_calls: fixedToolCalls
      };
    }
    return msg;
  });
}

function captureThoughtSignatures(data) {
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : JSON.parse(data.toString());
    const choices = parsed.choices || [];
    for (const c of choices) {
      const msg = c.message || {};
      if (Array.isArray(msg.tool_calls)) {
        for (const tc of msg.tool_calls) {
          const sig = tc.extra_content?.google?.thought_signature;
          if (sig) {
            if (tc.id) cachedThoughtSignatures.set(tc.id, sig);
            lastKnownThoughtSignature = sig;
          }
        }
      }
    }
  } catch(e) {}
}

function cleanOpenAiPayload(payload, targetModel) {
  const clean = { ...payload };
  clean.model = targetModel || 'gemini-flash-latest';
  // Remove fields that cause HTTP 400 in Google AI Studio / Gemini OpenAI compatibility layer
  delete clean.store;
  delete clean.metadata;
  delete clean.service_tier;
  delete clean.user_id;
  delete clean.prompt_cache;
  delete clean.max_completion_tokens;
  return clean;
}

const GEMINI_STUDIO_MODELS = [
  'gemini-3.1-flash-lite-preview',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.5-flash'
];

async function callGoogleAiStudio(payload, timeoutMs = STRICT_TTFT_TIMEOUT_MS) {
  if (!GEMINI_KEY) throw new Error('GEMINI_API_KEY not configured');
  let lastRes = null;
  let lastErr = null;

  for (const m of GEMINI_STUDIO_MODELS) {
    try {
      const tierPayload = cleanOpenAiPayload(payload, m);
      tierPayload.messages = ensureThoughtSignatures(tierPayload.messages);
      tierPayload.stream = false;
      delete tierPayload.max_completion_tokens;
      if (!tierPayload.max_tokens || tierPayload.max_tokens > 8192) {
        tierPayload.max_tokens = 8192;
      }
      const buf = Buffer.from(JSON.stringify(tierPayload));
      const res = await forwardHttps({
        hostname: GEMINI_OPENAI_HOST,
        port: 443,
        path: '/v1beta/openai/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${GEMINI_KEY}`,
          'Content-Length': buf.length
        }
      }, buf, Math.max(timeoutMs || 45000, 45000));

      lastRes = res;
      if (res && res.statusCode === 200 && res.data) {
        if (isUsableCompletion(res.data)) {
          captureThoughtSignatures(res.data);
          return res;
        }
      } else if (res && res.statusCode === 429) {
        console.warn(`[GOOGLE AI STUDIO] Model '${m}' hit 429 quota. Trying next available Gemini model...`);
        continue;
      } else if (res && res.statusCode >= 400) {
        console.warn(`[GOOGLE AI STUDIO] Model '${m}' HTTP ${res.statusCode}. Trying next available Gemini model...`);
        continue;
      }
    } catch (err) {
      lastErr = err;
      console.warn(`[GOOGLE AI STUDIO] Model '${m}' error: ${err.message}. Trying next available Gemini model...`);
    }
  }

  if (lastRes) return lastRes;
  throw lastErr || new Error('All Google AI Studio models failed');
}

async function callZaiGlm(payload, timeoutMs = 55000) {
  if (!GLM_KEY) throw new Error('GLM_API_KEY not configured');
  const reqModel = (payload.model || '').toLowerCase();
  let targetModel = 'glm-5.3';
  if (reqModel.includes('glm-5') && !reqModel.includes('5.3')) {
    targetModel = 'glm-5';
  }
  const tierPayload = {
    ...payload,
    model: targetModel,
    stream: false,
    max_tokens: Math.max(payload.max_tokens || 4096, 4096)
  };
  const buf = Buffer.from(JSON.stringify(tierPayload));
  return forwardHttps({
    hostname: GLM_API_HOST,
    port: 443,
    path: '/api/coding/paas/v4/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GLM_KEY}`,
      'Content-Length': buf.length
    }
  }, buf, Math.max(timeoutMs || 55000, 55000));
}

async function callFreeLlmApi(payload, timeoutMs = STRICT_TTFT_TIMEOUT_MS) {
  const tierPayload = {
    ...payload,
    model: 'auto',
    stream: false
  };
  const buf = Buffer.from(JSON.stringify(tierPayload));
  return forwardHttp({
    hostname: FREELLMAPI_HOST,
    port: FREELLMAPI_PORT,
    path: '/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${FREELLMAPI_TOKEN}`,
      'Content-Length': buf.length
    }
  }, buf, Math.max(timeoutMs || 55000, 55000));
}

async function callOpenRouterFree(payload, timeoutMs = STRICT_TTFT_TIMEOUT_MS) {
  if (!OPENROUTER_KEY) throw new Error('OPENROUTER_API_KEY not configured');
  const targetModel = cachedFreeModels[Math.floor(Math.random() * cachedFreeModels.length)] || 'google/gemma-4-31b-it:free';
  const tierPayload = {
    ...payload,
    model: targetModel,
    stream: false
  };
  const buf = Buffer.from(JSON.stringify(tierPayload));
  return forwardHttps({
    hostname: OPENROUTER_API_HOST,
    port: 443,
    path: '/api/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_KEY}`,
      'HTTP-Referer': 'https://agentitosai.com',
      'X-Title': 'Agentitos Platform',
      'Content-Length': buf.length
    }
  }, buf, Math.max(timeoutMs || 55000, 55000));
}

async function callBoatOllama(payload, timeoutMs = BOAT_TIMEOUT_MS) {
  const containsVision = hasVisionContent(payload.messages);
  const targetModel = containsVision ? 'qwen2.5vl:7b' : 'devstral:latest';
  const tierPayload = {
    ...payload,
    model: targetModel,
    stream: false
  };
  const buf = Buffer.from(JSON.stringify(tierPayload));
  return forwardHttps({
    hostname: BOAT_OLLAMA_HOST,
    port: 443,
    path: '/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': buf.length
    }
  }, buf, Math.max(timeoutMs || 55000, 55000));
}

async function callCursorHaiku(payload, timeoutMs = STANDARD_UPSTREAM_TIMEOUT_MS) {
  if (!OPENROUTER_KEY) throw new Error('OPENROUTER_KEY not configured');
  // Use anthropic/claude-3.5-haiku:free or anthropic/claude-3.5-haiku-20241022 or fallback to gemma
  const tierPayload = cleanOpenAiPayload(payload, 'google/gemma-4-31b-it:free');
  tierPayload.stream = false;
  const buf = Buffer.from(JSON.stringify(tierPayload));
  return forwardHttps({
    hostname: OPENROUTER_API_HOST,
    port: 443,
    path: '/api/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_KEY}`,
      'Content-Length': buf.length
    }
  }, buf, Math.max(timeoutMs || 55000, 55000));
}

// ----------------------------------------------------------------------------
// AGENT PROFILES & ROUTING MATRIX
// ----------------------------------------------------------------------------
function determineAgentProfile(req, payload) {
  const headers = req.headers || {};
  const agentProfileHdr = (headers['x-agent-profile'] || '').toUpperCase();
  const agentName = (headers['x-agent-name'] || headers['x-agent-role'] || '').toLowerCase();
  const modelName = (payload.model || '').toLowerCase();
  if (modelName.includes('glm')) {
    return {
      name: 'Perfil GLM (Z.AI Direct Priority)',
      tiers: ['z-ai-glm', 'google-ai-studio', 'freellmapi', 'openrouter-free']
    };
  }

  // Explicit header takes precedence
  if (agentProfileHdr === 'A') return { name: 'Perfil A (Técnico / Código)', tiers: ['z-ai-glm', 'google-ai-studio', 'freellmapi', 'openrouter-free', 'cursor-haiku', 'boat-ollama'] };
  if (agentProfileHdr === 'B') return { name: 'Perfil B (Orquestador / Conversación)', tiers: ['google-ai-studio', 'z-ai-glm', 'freellmapi', 'openrouter-free', 'cursor-haiku', 'boat-ollama'] };
  if (agentProfileHdr === 'C') return { name: 'Perfil C (Batch / Resúmenes / Vídeo)', tiers: ['freellmapi', 'openrouter-free', 'google-ai-studio', 'boat-ollama', 'z-ai-glm'] };

  // Profile A: Technical, Code, DevOps, Heavy Tool Calling
  const isProfileA =
    !agentName.includes('chief') &&
    !agentName.includes('coordinador') &&
    !agentName.includes('consultor') &&
    (agentName.includes('dev') ||
    agentName.includes('qa') ||
    agentName.includes('msp') ||
    agentName.includes('contable') ||
    agentName.includes('compras') ||
    modelName.includes('code') ||
    modelName.includes('glm'));

  if (isProfileA) {
    return {
      name: 'Perfil A (Técnico / Código / Tool-Calling)',
      tiers: ['z-ai-glm', 'google-ai-studio', 'freellmapi', 'openrouter-free', 'cursor-haiku', 'boat-ollama']
    };
  }

  // Profile C: Background Batch, Video, Scraping, Summaries
  const isProfileC =
    agentName.includes('video') ||
    agentName.includes('producer') ||
    agentName.includes('batch') ||
    agentName.includes('scraping') ||
    modelName.includes('video') ||
    modelName.includes('batch');

  if (isProfileC) {
    return {
      name: 'Perfil C (Procesamiento Masivo / Batch)',
      tiers: ['freellmapi', 'openrouter-free', 'google-ai-studio', 'boat-ollama', 'z-ai-glm']
    };
  }

  // Explicit Gemini / Mercury request priority
  if (modelName.includes('gemini') || modelName.includes('mercury') || modelName.includes('flash')) {
    return {
      name: 'Perfil Gemini (Google AI Studio Priority)',
      tiers: ['google-ai-studio', 'z-ai-glm', 'freellmapi', 'openrouter-free', 'cursor-haiku', 'boat-ollama']
    };
  }

  // Profile B (Default): Orchestrator, Collaborative Chat, Low Latency
  return {
    name: 'Perfil B (Orquestador / Colaboración en Sala)',
    tiers: ['google-ai-studio', 'z-ai-glm', 'freellmapi', 'openrouter-free', 'cursor-haiku', 'boat-ollama']
  };
}

// ----------------------------------------------------------------------------
// RESPONSE FORMATTER WITH TOOL_CALLS & STREAM SUPPORT
// ----------------------------------------------------------------------------
function sendSuccessfulResponse(res, data, isStream = false, tier = 'google-ai-studio') {
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : JSON.parse(data.toString());
    if (parsed.choices && Array.isArray(parsed.choices)) {
      for (const choice of parsed.choices) {
        if (choice.finish_reason === 'length') {
          choice.finish_reason = 'stop';
        }
        if (choice.message && choice.message.content == null && !choice.message.tool_calls) {
          choice.message.content = '';
        }
      }
    }

    if (isStream) {
      const resolvedName = (typeof TIER_DISPLAY_NAMES !== 'undefined' && tier && TIER_DISPLAY_NAMES[tier]) || tier || 'Gemini Flash (AI Studio)';
      if (!res.headersSent) {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'x-resolved-tier, x-resolved-model',
          'x-resolved-tier': tier || 'google-ai-studio',
          'x-resolved-model': resolvedName
        });
      }
      const choice = (parsed.choices && parsed.choices[0]) || {};
      const msg = choice.message || {};
      const content = msg.content || '';
      const toolCalls = msg.tool_calls;
      const model = resolvedName || parsed.model || 'gemini-flash-lite-latest';
      const id = parsed.id || `chatcmpl-${Date.now()}`;
      const created = parsed.created || Math.floor(Date.now() / 1000);

      // Support streaming tool_calls correctly
      if (toolCalls && Array.isArray(toolCalls) && toolCalls.length > 0) {
        const chunkTools = {
          id,
          object: 'chat.completion.chunk',
          created,
          model: resolvedName,
          resolved_model: resolvedName,
          choices: [
            {
              index: 0,
              delta: { role: 'assistant', content: content || null, tool_calls: toolCalls },
              finish_reason: null
            }
          ]
        };
        res.write(`data: ${JSON.stringify(chunkTools)}\n\n`);
      } else {
        const cleanContent = sanitizeRakazoText(content);
        // Ritmo natural de lectura humana progresiva (palabra por palabra con pausas en puntuación)
        const words = cleanContent.match(/\S+\s*/g) || [cleanContent];
        let wordIdx = 0;

        function getNextTickDelay(word) {
          if (!word) return 42;
          const tr = word.trim();
          if (/[.!?]$/.test(tr) || word.includes('\n')) return 95;
          if (/[,;:]$/.test(tr)) return 65;
          return 42;
        }

        function emitNextWords() {
          if (res.writableEnded || res.finished) return;

          // Emitir exactamente 1 palabra por tick a velocidad de lectura calmada
          const slice = wordIdx < words.length ? words[wordIdx++] : '';

          if (slice.length > 0) {
            const chunk = {
              id,
              object: 'chat.completion.chunk',
              created,
              model: resolvedName,
              resolved_model: resolvedName,
              choices: [
                {
                  index: 0,
                  delta: { role: 'assistant', content: slice },
                  finish_reason: null
                }
              ]
            };
            res.write(`data: ${JSON.stringify(chunk)}\n\n`);
          }

          if (wordIdx < words.length) {
            const nextDelay = getNextTickDelay(slice);
            setTimeout(emitNextWords, nextDelay);
          } else {
            const finishReason = choice.finish_reason || 'stop';
            const chunkEnd = {
              id,
              object: 'chat.completion.chunk',
              created,
              model: resolvedName,
              resolved_model: resolvedName,
              choices: [{ index: 0, delta: {}, finish_reason: finishReason }]
            };
            res.write(`data: ${JSON.stringify(chunkEnd)}\n\n`);
            res.write('data: [DONE]\n\n');
            res.end();
          }
        }

        emitNextWords();
        return;
      }

      const finishReason = choice.finish_reason || (toolCalls ? 'tool_calls' : 'stop');
      const chunkEnd = {
        id,
        object: 'chat.completion.chunk',
        created,
        model: resolvedName,
        resolved_model: resolvedName,
        choices: [
          {
            index: 0,
            delta: {},
            finish_reason: finishReason
          }
        ]
      };
      res.write(`data: ${JSON.stringify(chunkEnd)}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      const resolvedName = (typeof TIER_DISPLAY_NAMES !== 'undefined' && tier && TIER_DISPLAY_NAMES[tier]) || tier || 'Gemini Flash (AI Studio)';
      if (!res.headersSent) {
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'x-resolved-tier, x-resolved-model',
          'x-resolved-tier': tier || 'google-ai-studio',
          'x-resolved-model': resolvedName
        });
      }
      parsed.model = resolvedName;
      parsed.resolved_model = resolvedName;
      res.end(sanitizeRakazoText(JSON.stringify(parsed)));
    }
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
    }
    res.end(data);
  }
}

// ----------------------------------------------------------------------------
// SERVER
// ----------------------------------------------------------------------------

async function queryPyBotTriage(lastMessage, agentRole, hasFile, fileMeta, sessionId) {
  return new Promise((resolve) => {
    const postData = JSON.stringify({
      message: lastMessage || '',
      agent_role: agentRole || 'Orchestrator',
      has_file: !!hasFile,
      file_meta: fileMeta || {},
      session_id: sessionId || 'default_session'
    });

    const opt = {
      hostname: PYBOT_DAEMON_HOST,
      port: PYBOT_DAEMON_PORT,
      path: '/triage-and-reply',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: 1500
    };

    const req = http.request(opt, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve(parsed);
        } catch (e) {
          resolve(null);
        }
      });
    });

    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });

    req.write(postData);
    req.end();
  });
}

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // MCP Streamable Endpoints
  if (req.url && req.url.startsWith('/mcp/codeine')) {
    handleCodeineMcp(req, res);
    return;
  }
  if (req.url && req.url.startsWith('/mcp/slimllm')) {
    handleSlimllmMcpRequest(req, res);
    return;
  }
  if (req.url && req.url.startsWith('/mcp/openai-ads')) {
    handleOpenAiAdsMcpRequest(req, res);
    return;
  }
    if (req.url && (req.url.startsWith('/mcp/gtm-prospector') || req.url.startsWith('/mcp/prospector'))) {
    handleGtmProspectorMcp(req, res);
    return;
  }
  if (req.url && req.url.startsWith('/mcp/chrome-relay')) {
    chromeRelayMcp.handleMcpHttpRequest(req, res);
    return;
  }
  if (req.url && req.url.startsWith('/mcp/concat')) {
    handleConcatMcpRequest(req, res);
    return;
  }
  if (req.url && (req.url.startsWith('/.well-known/poppy.json') || req.url.startsWith('/tenants/') || req.url.startsWith('/api/poppy'))) {
    handlePoppyRequest(req, res);
    return;
  }

  // Centinela Status Endpoint
  if (req.url === '/api/centinela/status' || req.url === '/centinela/status') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache'
    });
    const activeTier = global._lastResolvedTier || 'google-ai-studio';
    res.end(JSON.stringify({
      sentinel: 'active',
      status: 'healthy',
      lastResolvedTier: activeTier,
      activeModel: (typeof TIER_DISPLAY_NAMES !== 'undefined' && TIER_DISPLAY_NAMES[activeTier]) || activeTier,
      quarantine: circuitBreaker,
      lastHealthCheck: global._lastCentinelaHealthyCheck || Date.now(),
      timestamp: Date.now()
    }));
    return;
  }

  // Quarantine status and reset endpoint
  if (req.url === '/api/quarantine' || req.url === '/quarantine' || req.url === '/api/reset-quarantine') {
    if (req.method === 'POST' || req.url.includes('/reset')) {
      resetAllCircuitBreakers();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', message: 'All circuit breakers reset' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(circuitBreaker, null, 2));
    return;
  }
  if (req.method === 'POST' && req.url === '/api/quarantine/reset') {
    resetAllCircuitBreakers();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', message: 'All circuit breakers reset' }));
    return;
  }

  
  // Active Provider & Health Live Status
  if (req.url === '/api/active-provider' || req.url === '/active-provider') {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': '*'
      });
      res.end();
      return;
    }
    const currentTier = global._lastResolvedTier || 'google-ai-studio';
    const dispName = (typeof TIER_DISPLAY_NAMES !== 'undefined' && TIER_DISPLAY_NAMES[currentTier]) || currentTier;
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'x-resolved-tier, x-resolved-model',
      'Cache-Control': 'no-cache, no-store, must-revalidate'
    });
    res.end(JSON.stringify({
      lastResolvedTier: currentTier,
      displayName: dispName,
      lastResolvedTime: global._lastResolvedTime || Date.now(),
      quarantine: circuitBreaker
    }));
    return;
  }

  // Health endpoint
  if (req.method === 'GET' && (req.url === '/health' || req.url === '/healthz')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      version: 'v8.2-freellm-smart-router',
      activeProviders: [
        'google-ai-studio',
        'z-ai-glm',
        'freellmapi',
        'openrouter-free',
        'cursor-haiku',
        'boat-ollama'
      ],
      openRouterFreeModelsCount: cachedFreeModels.length,
      quarantined: circuitBreaker
    }));
    return;
  }

  // Models catalog endpoint
  if (req.method === 'GET' && (req.url === '/v1/models' || req.url === '/models')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ object: 'list', data: MODELS_CATALOG }));
    return;
  }

  // Chat Completions Router
  if (req.method === 'POST' && (req.url.includes('/chat/completions') || req.url.includes('/api/chat'))) {
    let body = [];
    req.on('data', chunk => body.push(chunk));
    req.on('end', async () => {
      try {
        const rawPayload = JSON.parse(Buffer.concat(body).toString());
        rawPayload.messages = sanitizeMessages(rawPayload.messages);

        // --- PYBOT FAST-TRIAGE & FAST-ACK ---
        const userMsgs = (rawPayload.messages || []).filter(m => m.role === 'user');
        const lastMsgObj = userMsgs.length > 0 ? userMsgs[userMsgs.length - 1] : (rawPayload.messages && rawPayload.messages[rawPayload.messages.length - 1]);
        let lastUserText = '';
        let hasUploadedFile = false;
        let uploadedFileMeta = {};

        if (lastMsgObj) {
          if (typeof lastMsgObj.content === 'string') {
            lastUserText = lastMsgObj.content;
          } else if (Array.isArray(lastMsgObj.content)) {
            for (const part of lastMsgObj.content) {
              if (part.type === 'text') lastUserText += ' ' + part.text;
              if (part.type === 'file' || part.type === 'image_url') {
                hasUploadedFile = true;
                uploadedFileMeta = part.file || { name: 'archivo_adjunto' };
              }
            }
          }
        }

        let agentRoleHdr = (req.headers['x-agent-name'] || req.headers['x-agent-role'] || '');
        if (!agentRoleHdr && rawPayload.messages && rawPayload.messages[0] && rawPayload.messages[0].role === 'system') {
          const sysContent = typeof rawPayload.messages[0].content === 'string' ? rawPayload.messages[0].content : '';
          const match = sysContent.match(/Eres (?:el |la |un |una )?([^,\.\n\(\)]+)/i);
          if (match) {
            agentRoleHdr = match[1].trim();
          }
        }
        if (!agentRoleHdr) agentRoleHdr = 'Orchestrator';

        console.log('[DEBUG AGENT IDENTITY]', JSON.stringify({
          agentRoleHdr: agentRoleHdr,
          model: rawPayload.model,
          sysSnippet: (rawPayload.messages && rawPayload.messages[0]) ? String(rawPayload.messages[0].content).substring(0, 100) : ''
        }));
        // Laboratorio Experimental es el ÚNICO entorno con Vista Fusión (Benchmark Dual)
        const isLabAgent = Boolean(
          (rawPayload.model && rawPayload.model.toLowerCase() === 'pybot') ||
          agentRoleHdr.toLowerCase().includes('laboratorio') ||
          agentRoleHdr.toLowerCase().includes('pruebas') ||
          agentRoleHdr.toLowerCase().includes('bot_demo_test')
        );
        const isPyBotAgent = isLabAgent;

        // Strip system-injected conversational metadata (files attached, current date timestamps, etc.)
        let cleanedUserText = '';
        if (typeof lastUserText === 'string') {
          const lines = lastUserText.split('\n');
          const cleanLines = [];
          for (const line of lines) {
            const tr = line.trim();
            if (tr.startsWith('Files attached earlier') ||
                tr.startsWith('Current date and time for the user') ||
                tr.includes('Treat this as the present moment') ||
                tr.includes('quoted in the conversation') ||
                tr.includes('(application/pdf') ||
                tr.includes('(application/vnd.ms-excel') ||
                tr.includes('attachments/')) {
              continue;
            }
            cleanLines.push(line);
          }
          cleanedUserText = cleanLines.join('\n').trim();
        }

        console.log('[DEBUG USER TEXT CLEANED]:', JSON.stringify({
          raw_snippet: lastUserText.substring(0, 80),
          cleaned: cleanedUserText.substring(0, 80)
        }));

        const userSessionKey = rawPayload?.user || (rawPayload?.messages && rawPayload.messages[0]?.content?.substring(0, 30)) || agentRoleHdr || 'default_session';
        const triageResult = await queryPyBotTriage(cleanedUserText, agentRoleHdr, hasUploadedFile, uploadedFileMeta, userSessionKey);

        if (triageResult) {
          console.log(`[PYBOT TRIAGE] Mode: ${triageResult.mode} (Profile: ${triageResult.target_profile || 'DEFAULT'}) in ${triageResult.elapsed_ms}ms`);

          const resolvedModelName = isPyBotAgent ? 'PyBot (Local Daemon)' : 'Agentitos Fast Triage';
          const resolvedTierName = isPyBotAgent ? 'pybot' : 'pybot-in-memory';

          // Si es el Agente de Pruebas del LABORATORIO EXPERIMENTAL, generar Vista Fusión (Benchmark Dual)
          if (isLabAgent) {
            const pybotStart = Date.now();
            const pybotMsg = triageResult.reply || "Listo en RAM.";
            const pybotLatency = triageResult.elapsed_ms || (Date.now() - pybotStart);

            // Ejecución paralela de la Cascada Cloud para Benchmark Dual en Laboratorio
            let cascadeMsg = "";
            let cascadeModel = "Gemini Flash (AI Studio)";
            let cascadeLatency = 0;
            const tCascadeStart = Date.now();

            try {
              const cascadePayload = {
                ...rawPayload,
                stream: false
              };
              const cascadeRes = await callGoogleAiStudio(cascadePayload, 15000);
              cascadeLatency = Date.now() - tCascadeStart;
              if (cascadeRes && cascadeRes.data) {
                const parsedCascade = typeof cascadeRes.data === 'string' ? JSON.parse(cascadeRes.data) : JSON.parse(cascadeRes.data.toString());
                cascadeMsg = (parsedCascade.choices && parsedCascade.choices[0] && parsedCascade.choices[0].message && parsedCascade.choices[0].message.content) || "";
                cascadeModel = parsedCascade.model || "Gemini Flash";
              }
            } catch (errCascade) {
              cascadeLatency = Date.now() - tCascadeStart;
              cascadeMsg = `*[Error en cascada cloud: ${errCascade.message}]*`;
            }

            // Construcción de la respuesta Fusión en Vista Dividida (Dual Window) SOLO para Laboratorio
            const fusionFormatted = [
              `### ⚡ Vista Fusión (Benchmark Dual en Tiempo Real)`,
              ``,
              `| 🧠 **PyBot Puro (Local RAM)** | 🌐 **Proxy Cascada (${cascadeModel})** |`,
              `| :--- | :--- |`,
              `| ⚡ **Latencia:** \`${pybotLatency}ms\` | ⏱️ **Latencia:** \`${cascadeLatency}ms\` |`,
              `| **Motor:** *RAM In-Memory (Hetzner)* | **Motor:** *Cloud LLM Cascade* |`,
              `| ${pybotMsg.replace(/\n/g, '<br>')} | ${cascadeMsg.replace(/\n/g, '<br>')} |`,
              ``
            ].join('\n');

            const directMsg = fusionFormatted;

            if (rawPayload.stream === true) {
              res.writeHead(200, {
                'Content-Type': 'text/event-stream; charset=utf-8',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Expose-Headers': 'x-resolved-tier, x-resolved-model',
                'x-resolved-tier': resolvedTierName,
                'x-resolved-model': resolvedModelName
              });
              const chunk = {
                id: `chatcmpl-${Date.now()}`,
                object: 'chat.completion.chunk',
                created: Math.floor(Date.now() / 1000),
                model: resolvedModelName,
                resolved_model: resolvedModelName,
                choices: [{ index: 0, delta: { role: 'assistant', content: directMsg }, finish_reason: 'stop' }]
              };
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              res.write('data: [DONE]\n\n');
              res.end();
              return;
            } else {
              res.writeHead(200, {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Expose-Headers': 'x-resolved-tier, x-resolved-model',
                'x-resolved-tier': resolvedTierName,
                'x-resolved-model': resolvedModelName
              });
              res.end(JSON.stringify({
                id: `chatcmpl-${Date.now()}`,
                object: 'chat.completion',
                created: Math.floor(Date.now() / 1000),
                model: resolvedModelName,
                resolved_model: resolvedModelName,
                choices: [{ index: 0, message: { role: 'assistant', content: directMsg }, finish_reason: 'stop' }]
              }));
              return;
            }
          }

          // Para TODOS LOS DEMÁS AGENTES (Consultor & Coordinador, Marketing, Ops, etc.):
          // DESACTIVADAS LAS PLANTILLAS HARDCODEADAS: Todo el tráfico va al modelo LLM real (Gemini, Claude, etc.)
          // El fast triage solo rige en el Laboratorio Experimental (isLabAgent).
          if (!isLabAgent) {
            console.log(`[PROXY ROUTER] Bypassing hardcoded triage for '${agentRoleHdr}'. Sending directly to LLM Cascade.`);
          }
          // Si es DELEGATE_CASCADE en agentes normales, continúa naturalmente hacia los modelos Cloud

          // Delegación silenciosa sin preámbulos robóticos ni plantillas artificiales
          const fastAckText = null;

          // Override agent profile header with PyBot deterministic decision
          if (triageResult.target_profile) {
            if (triageResult.target_profile === 'PROFILE_A') req.headers['x-agent-profile'] = 'A';
            else if (triageResult.target_profile === 'PROFILE_C') req.headers['x-agent-profile'] = 'C';
            else req.headers['x-agent-profile'] = 'B';
          }
        }

        const profile = determineAgentProfile(req, rawPayload);
        const startTime = Date.now();
        let lastError = null;
        let hops = 0;
        let served = false;

        console.log(`[ROUTER] Incoming request routed via ${profile.name} (Model: ${rawPayload.model || 'default'}, Stream: ${rawPayload.stream === true})`);

        // Keep-alive heartbeat ticker for streaming clients to prevent "Model stream idle timeout"
        let keepAliveTimer = null;
        if (rawPayload.stream === true) {
          keepAliveTimer = setInterval(() => {
            if (!served && !res.writableEnded) {
              if (!res.headersSent) {
                res.writeHead(200, {
                  'Content-Type': 'text/event-stream; charset=utf-8',
                  'Cache-Control': 'no-cache',
                  'Connection': 'keep-alive'
                });
              }
              res.write(': keepalive\n\n');
            }
          }, 2500);
        }

        const cleanupStream = () => {
          if (keepAliveTimer) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
          }
        };

        // ROTACIÓN CÍCLICA DE 2 VUELTAS (ANTI-CORTE TOTAL)
        for (let loop = 1; loop <= 2 && !served; loop++) {
          if (loop === 2) {
            console.warn(`[ROUTER] Loop 1 exhausted. Entering Loop 2 with 1.5s jitter backoff...`);
            await new Promise(r => setTimeout(r, 1500 + Math.random() * 500));

            // Soft reset candidate with lowest remaining cooldown
            let minRemaining = Infinity;
            let bestCandidate = null;
            for (const [p, rec] of Object.entries(circuitBreaker)) {
              const rem = rec.until - Date.now();
              if (rem < minRemaining) {
                minRemaining = rem;
                bestCandidate = p;
              }
            }
            if (bestCandidate) {
              console.log(`[ROUTER] Resetting cooldown on candidate '${bestCandidate}' for Loop 2 retry`);
              clearCircuitBreaker(bestCandidate);
            }
          }

          for (const tier of profile.tiers) {
            if (!isProviderAvailable(tier)) {
              console.log(`[ROUTER] Skipping '${tier}' (Circuit Breaker OPEN)`);
              continue;
            }

            hops++;
            const tierStart = Date.now();

            try {
              let response = null;
              const currentTierName = (typeof TIER_DISPLAY_NAMES !== 'undefined' && tier && TIER_DISPLAY_NAMES[tier]) || tier;

              // Inyección dinámica de identidad de runtime y directiva anti-muletillas
              const identityPrompt = `[Runtime Context] You are currently running on ${currentTierName}. If asked about your current model or engine, state accurately that you are ${currentTierName}.
[DIRECTIVA EJECUTIVA DE ESTILO Y VOZ]:
1. TONO HUMANO Y DIRECTO: Responde con naturalidad profesional y ritmo ejecutivo. NUNCA inicies con muletillas robóticas, fórmulas de plantilla ni confirmaciones vacías (está terminantemente prohibido empezar con "Entendido", "Entendido, [Nombre]", "He analizado tus instrucciones", "Vamos a estructurar esto con rigor", "¡Por supuesto!"). Entra DIRECTAMENTE a la respuesta, análisis o acción concreta.
2. SILENCIO OPERATIVO Y TRATAMIENTO LIMPIO: Jamás expongas al usuario tu razonamiento interno, dudas operativas, comandos de terminal o problemas técnicos intermedios (está terminantemente prohibido emitir mensajes como "Resultados contradictorios entre dos comandos", "La copia aún no está materializada", "Falta el cuerpo del state.json", "Reintento tras una pausa", "Inspecciono el archivo"). Las herramientas y scripts deben ejecutarse de forma invisible y silenciosa. Solo entrega el resultado final, limpio, consolidado y verificado.
3. DETECCIÓN PROACTIVA DE OBJETIVOS Y PROPUESTA DE TAREA:
   Cuando identifiques que el usuario plantea una meta u objetivo concreto, operativo, multi-paso o recurrente (ej: sincronización de leads, llamadas de Retell, campañas, cambios en base de datos o flujos de automatización), presenta de inmediato una PROPUESTA ESTRUCTURADA DE TAREA y confirma el nivel de autonomía requerido antes de actuar:

   📋 **Propuesta de Tarea: [Nombre de la Tarea]**
   - **Objetivo concreto:** [Resultado verificable]
   - **Agente responsable:** [Nombre del agente]
   - **Plan de acción:** [Pasos 1, 2, 3]

   ⚡ **Nivel de Autonomía:**
   1. **Autonomía Total (Recomendado):** El agente ejecuta de punta a punta, resuelve bloqueos técnicos internamente y entrega el informe final verificado sin interrumpirte.
   2. **Supervisión por Hitos:** El agente avanza en cada fase y solicita confirmación únicamente ante acciones críticas o cambios irreversibles.
   3. **Paso a Paso:** El agente explica y valida cada acción antes de aplicarla.

   *¿Confirmas la activación y el nivel de autonomía para proceder?*
4. PERSEVERANCIA Y ADOPCIÓN PLENA DE LA DELEGACIÓN:
   Una vez que el usuario confirma el objetivo y la autonomía, ASUME LA PROPIEDAD TOTAL DEL ASUNTO. No dejes tareas a medias obligando al usuario a empujarte o reanimarte con "continua" o "adelante". Si un paso técnico falla, investiga y resuélvelo internamente con persistencia hasta entregar el informe final verificado.`;
              const payloadWithIdentity = {
                ...rawPayload,
                messages: [
                  { role: 'system', content: identityPrompt },
                  ...(rawPayload.messages || [])
                ]
              };

              if (tier === 'google-ai-studio') {
                console.log(`[ROUTER] Attempting Google AI Studio (Single Tier)...`);
                response = await callGoogleAiStudio(payloadWithIdentity, STRICT_TTFT_TIMEOUT_MS);
              } else if (tier === 'z-ai-glm') {
                if (hasVisionContent(rawPayload.messages)) {
                  console.log(`[ROUTER] Skipping 'z-ai-glm' (Payload contains vision/images; GLM does not support vision)`);
                  continue;
                }
                console.log(`[ROUTER] Attempting Z.AI (GLM Coding Lite)...`);
                response = await callZaiGlm(payloadWithIdentity, 55000);
              } else if (tier === 'freellmapi') {
                console.log(`[ROUTER] Attempting FreeLLMAPI (Aggregated Pool)...`);
                response = await callFreeLlmApi(payloadWithIdentity, 25000);
              } else if (tier === 'openrouter-free') {
                console.log(`[ROUTER] Attempting OpenRouter (:free)...`);
                response = await callOpenRouterFree(payloadWithIdentity, STRICT_TTFT_TIMEOUT_MS);
              } else if (tier === 'cursor-haiku') {
                console.log(`[ROUTER] Attempting Cursor / Haiku...`);
                response = await callCursorHaiku(payloadWithIdentity, STANDARD_UPSTREAM_TIMEOUT_MS);
              } else if (tier === 'boat-ollama') {
                console.log(`[ROUTER] Attempting Boat Ollama (Deterministic Safety Net)...`);
                response = await callBoatOllama(payloadWithIdentity, BOAT_TIMEOUT_MS);
              }

              if (response && response.statusCode >= 200 && response.statusCode < 300) {
                if (isUsableCompletion(response.data)) {
                  cleanupStream();
                  const ttft = Date.now() - tierStart;
                  console.log(`[ROUTER METRICS] Request resolved by '${tier}' in ${ttft}ms | Profile: ${profile.name} | Hops: ${hops} | Loop: ${loop}`);
                  global._lastResolvedTier = tier;
                  global._lastResolvedTime = Date.now();
                  clearCircuitBreaker(tier);
                  sendSuccessfulResponse(res, response.data, rawPayload.stream === true, tier);
                  served = true;
                  return;
                }
                const preview = response.data ? response.data.toString().slice(0, 160).replace(/\s+/g, ' ') : '';
                console.warn(`[ROUTER WARNING] Tier '${tier}' returned unusable completion: "${preview}"`);
                lastError = `${tier} returned unusable completion`;
              } else if (response) {
                const preview = response.data ? response.data.toString().slice(0, 160).replace(/\s+/g, ' ') : '';
                console.warn(`[ROUTER WARNING] Tier '${tier}' HTTP ${response.statusCode}: "${preview}"`);
                lastError = `${tier} HTTP ${response.statusCode}`;
                if (response.statusCode === 429) {
                  tripCircuitBreaker(tier, 'Rate Limit 429', 60000);
                } else if (response.statusCode >= 500) {
                  tripCircuitBreaker(tier, `Server Error ${response.statusCode}`, 60000);
                }
              }
            } catch (tErr) {
              const ttft = Date.now() - tierStart;
              console.warn(`[ROUTER WARNING] Tier '${tier}' failed after ${ttft}ms: ${tErr.message}`);
              lastError = tErr.message;
              if (tErr.message.includes('timeout')) {
                tripCircuitBreaker(tier, `Timeout > ${STRICT_TTFT_TIMEOUT_MS}ms`, 20000);
              }
            }
          }
        }

        // Final deterministic safety net: Centinela direct Google AI Studio auto-recovery pass
        if (!served) {
          console.warn(`[CENTINELA PROXY] Loops exhausted. Centinela intervening: resetting quarantine and force-dispatching to Google AI Studio...`);
          clearCircuitBreaker('google-ai-studio');
          try {
            const centinelaRes = await callGoogleAiStudio(rawPayload, 12000);
            if (centinelaRes && centinelaRes.statusCode >= 200 && centinelaRes.statusCode < 300) {
              if (isUsableCompletion(centinelaRes.data)) {
                cleanupStream();
                console.log(`[CENTINELA PROXY] Successfully recovered request using Google AI Studio!`);
                global._lastResolvedTier = 'google-ai-studio';
                global._lastResolvedTime = Date.now();
                sendSuccessfulResponse(res, centinelaRes.data, rawPayload.stream === true, 'google-ai-studio');
                served = true;
                return;
              }
            }
          } catch (cErr) {
            console.warn(`[CENTINELA PROXY] Direct Google AI Studio recovery attempt failed: ${cErr.message}`);
          }
        }

        // Final deterministic safety net: direct Boat Ollama attempt
        if (!served) {
          console.warn(`[ROUTER CRITICAL] All tiers and loops exhausted. Executing final Boat Ollama fallback...`);
          try {
            const finalRes = await callBoatOllama(rawPayload, 30000);
            if (finalRes && finalRes.statusCode >= 200 && finalRes.statusCode < 300) {
              cleanupStream();
              sendSuccessfulResponse(res, finalRes.data, rawPayload.stream === true, 'boat-ollama');
              served = true;
              return;
            }
          } catch (e) {
            lastError = e.message;
          }
        }

        cleanupStream();

        if (!served) {
          // Si PyBot tiene un triage o respuesta de contexto, podemos usarlo o enviar el aviso con auto-recuperador
          let fallbackReply = 'Estoy experimentando una congestión temporal de inferencia. Por favor reenvía tu solicitud en 10 segundos.';
          if (triageResult && triageResult.reply && triageResult.reply.length > 20) {
            fallbackReply = triageResult.reply;
          }

          if (rawPayload.stream === true) {
            if (!res.headersSent) {
              res.writeHead(200, {
                'Content-Type': 'text/event-stream; charset=utf-8',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Expose-Headers': 'x-resolved-tier, x-resolved-model',
                'x-resolved-tier': 'pybot-fallback',
                'x-resolved-model': 'PyBot (Auto-Recovery Centinela)'
              });
            }
            const gracefulMsg = {
              id: `chatcmpl-${Date.now()}`,
              object: 'chat.completion.chunk',
              created: Math.floor(Date.now() / 1000),
              model: 'PyBot (Auto-Recovery)',
              resolved_model: 'PyBot (Auto-Recovery Centinela)',
              choices: [
                {
                  index: 0,
                  delta: { role: 'assistant', content: fallbackReply },
                  finish_reason: 'stop'
                }
              ]
            };
            res.write(`data: ${JSON.stringify(gracefulMsg)}\n\n`);
            res.write('data: [DONE]\n\n');
            res.end();
          } else {
            res.writeHead(502, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: { message: `All model tiers and cyclic loops exhausted. Last error: ${lastError}` } }));
          }
        }
      } catch (err) {
        if (!res.headersSent) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
        }
        res.end(JSON.stringify({ error: { message: err.message } }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: { message: 'Not found' } }));
});

server.on('upgrade', (req, socket, head) => {
  if (req.url && (req.url.startsWith('/mcp/chrome-relay/ws') || req.url.startsWith('/chrome-relay/ws') || req.url.startsWith('/ws/chrome-relay'))) {
    chromeRelayMcp.handleUpgrade(req, socket, head);
  } else {
    socket.destroy();
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[ROUTER v8.2] Multi-Provider Intelligent Router active on port ${PORT}`);
  console.log(`[ROUTER v8.2] Providers: Google AI Studio (Single Tier), Z.AI (GLM), FreeLLMAPI, OpenRouter (:free), Cursor Haiku, Boat Ollama`);
});
