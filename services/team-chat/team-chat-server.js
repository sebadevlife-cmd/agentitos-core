/**
 * ============================================================================
 * Team Chat Collaborative Server - v1.0 Production
 * ============================================================================
 * Pure Node.js Server (NO npm dependencies - built-in http, fs, path, crypto)
 * Multi-tenant architecture (agentitos, smartprotection, ised)
 * Real-time WebSockets (RFC 6455 compliant)
 * JSON File Store persistence with periodic & graceful shutdown flush
 * Role-based channel privacy & Direction channel protection
 * AI Bot mentions & LLM proxy bridge with strict privacy guards
 * Meeting / Channel Summary generation via Gemini 3.5 Flash
 * ============================================================================
 */

'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

// ----------------------------------------------------------------------------
// Configuration & Constants
// ----------------------------------------------------------------------------
const PORT = parseInt(process.env.PORT, 10) || 8100;
const HOST = process.env.HOST || '0.0.0.0';
const VALID_TENANTS = ['agentitos', 'smartprotection', 'ised'];

// Data Directory resolution (handles Linux container /data/team-chat/data and Windows)
const CONFIGURED_DATA_DIR = process.env.DATA_DIR || (
  process.platform === 'win32'
    ? path.resolve('/data/team-chat/data')
    : '/data/team-chat/data'
);

let ACTUAL_DATA_DIR = CONFIGURED_DATA_DIR;
try {
  fs.mkdirSync(ACTUAL_DATA_DIR, { recursive: true });
} catch (err) {
  console.warn(`[TeamChat] Could not create primary DATA_DIR (${ACTUAL_DATA_DIR}): ${err.message}. Using fallback ./data/team-chat/data`);
  ACTUAL_DATA_DIR = path.resolve(__dirname, 'data', 'team-chat', 'data');
  fs.mkdirSync(ACTUAL_DATA_DIR, { recursive: true });
}

// LLM Proxy URL & Model
const LLM_PROXY_URL = process.env.LLM_PROXY_URL || 'http://llm-proxy:4000/v1/chat/completions';
const LLM_PROXY_FALLBACK_URL = 'http://127.0.0.1:4000/v1/chat/completions';
const LLM_MODEL = process.env.LLM_MODEL || 'gemini-3.5-flash';

// Save Interval
const SAVE_INTERVAL_MS = 30000; // 30 seconds

// ----------------------------------------------------------------------------
// In-Memory Data Store & Seed Definitions
// ----------------------------------------------------------------------------
const tenantsData = {};
const wsClients = {
  agentitos: new Set(),
  smartprotection: new Set(),
  ised: new Set()
};

/**
 * Seed data specifications per tenant
 */
const SEED_DATA = {
  agentitos: {
    channels: [
      { id: 'ch_agentitos_general', name: 'general', type: 'channel', topic: 'Canal general del equipo Agentitos', privacy: 'team', icon: '💬' },
      { id: 'ch_agentitos_dir_estrategia', name: 'dirección-estrategia', type: 'channel', topic: 'Estrategia y Dirección ejecutiva', privacy: 'direction', icon: '🔒' },
      { id: 'ch_agentitos_ventas_crm', name: 'ventas-crm', type: 'channel', topic: 'Pipeline de ventas y CRM', privacy: 'team', icon: '💼' },
      { id: 'ch_agentitos_marketing_growth', name: 'marketing-growth', type: 'channel', topic: 'Growth marketing y captación', privacy: 'team', icon: '📈' },
      { id: 'ch_agentitos_soporte_clientes', name: 'soporte-clientes', type: 'channel', topic: 'Atención y soporte a clientes', privacy: 'team', icon: '🎧' }
    ],
    members: [
      { id: 'usr_seba', name: 'Sebastian', role: 'owner' },
      { id: 'usr_carlos', name: 'Carlos Ventas', role: 'member' },
      { id: 'usr_elena', name: 'Elena Soporte', role: 'member' }
    ],
    bots: [
      { name: 'Coordinador Agentitos', slug: 'coordinador_agentitos', role: 'Coordinador general y estratega de agentes IA en Agentitos' },
      { name: 'Gestor Odoo', slug: 'gestor_odoo', role: 'Especialista en integración con Odoo ERP, CRM y facturación' },
      { name: 'Growth Agent', slug: 'growth_agent', role: 'Especialista en adquisición, marketing digital y analítica de crecimiento' }
    ]
  },
  smartprotection: {
    channels: [
      { id: 'ch_smartprotection_general', name: 'general', type: 'channel', topic: 'Canal general de Smart Protection', privacy: 'team', icon: '💬' },
      { id: 'ch_smartprotection_dir_revenue', name: 'dirección-revenue', type: 'channel', topic: 'Dirección de Revenue y Negocio', privacy: 'direction', icon: '🔒' },
      { id: 'ch_smartprotection_webflow_conversion', name: 'webflow-conversión', type: 'channel', topic: 'Conversión Webflow y landing pages', privacy: 'team', icon: '🌐' },
      { id: 'ch_smartprotection_ads_campanas', name: 'ads-campañas', type: 'channel', topic: 'Campañas de publicidad digital y ABM', privacy: 'team', icon: '🎯' },
      { id: 'ch_smartprotection_threat_intel', name: 'threat-intel', type: 'channel', topic: 'Inteligencia de amenazas y monitoreo de marca', privacy: 'team', icon: '🛡️' }
    ],
    members: [
      { id: 'usr_seba', name: 'Seba', role: 'owner' },
      { id: 'usr_sp_abm', name: 'Equipo ABM', role: 'member' },
      { id: 'usr_sp_intel', name: 'Analista Intel', role: 'member' }
    ],
    bots: [
      { name: 'Analista Intel', slug: 'analista_intel', role: 'Especialista senior en ciberseguridad, antipiratería y Brand Protection' },
      { name: 'Threat Intel', slug: 'threat_intel', role: 'Sistema automatizado de detección e investigación de infracciones' },
      { name: 'Coordinador Revenue', slug: 'coordinador_revenue', role: 'Coordinador comercial de cuentas enterprise y pipeline ABM' }
    ]
  },
  ised: {
    channels: [
      { id: 'ch_ised_general', name: 'general', type: 'channel', topic: 'Canal general de ISED', privacy: 'team', icon: '💬' },
      { id: 'ch_ised_dir_coordinacion', name: 'dirección-coordinación', type: 'channel', topic: 'Dirección y Coordinación académica', privacy: 'direction', icon: '🔒' },
      { id: 'ch_ised_automatizaciones', name: 'automatizaciones', type: 'channel', topic: 'Flujos automatizados y sincronización', privacy: 'team', icon: '⚡' },
      { id: 'ch_ised_marketing_captacion', name: 'marketing-captación', type: 'channel', topic: 'Marketing de captación de alumnos', privacy: 'team', icon: '📢' },
      { id: 'ch_ised_soporte_it', name: 'soporte-it', type: 'channel', topic: 'Soporte técnico de plataformas e IT', privacy: 'team', icon: '💻' }
    ],
    members: [
      { id: 'usr_seba', name: 'Seba', role: 'owner' },
      { id: 'usr_laura', name: 'Laura Ollo', role: 'admin' },
      { id: 'usr_soporte', name: 'Sebastian Soporte', role: 'member' }
    ],
    bots: [
      { name: 'Coordinador ISED', slug: 'coordinador_ised', role: 'Coordinador académico, operativo y de procesos formativos de ISED' },
      { name: 'Gestor Odoo', slug: 'gestor_odoo', role: 'Especialista en sincronización Odoo ERP, inscripciones de alumnos y expedientes' },
      { name: 'Soporte IT Bot', slug: 'soporte_it_bot', role: 'Especialista en soporte técnico de campus virtual e infraestructura' }
    ]
  }
};

/**
 * Initializes a tenant store with seed data
 */
function createDefaultTenantData(tenant) {
  const seed = SEED_DATA[tenant] || { channels: [], members: [] };
  const now = new Date().toISOString();

  const channels = seed.channels.map(c => ({
    id: c.id,
    tenant,
    name: c.name,
    type: c.type || 'channel',
    topic: c.topic || '',
    privacy: c.privacy || 'team',
    createdAt: now,
    createdBy: 'usr_seba',
    icon: c.icon || '#'
  }));

  const members = (seed.members || []).map(m => ({
    id: m.id,
    name: m.name,
    role: m.role || 'member'
  }));

  const channel_members = [];
  for (const ch of channels) {
    for (const mem of members) {
      // In direction channels, only owners and admins are members by default
      if (ch.privacy === 'direction' && mem.role !== 'owner' && mem.role !== 'admin') {
        continue;
      }
      channel_members.push({
        channelId: ch.id,
        userId: mem.id,
        userName: mem.name,
        role: mem.role,
        joinedAt: now,
        lastReadAt: now
      });
    }
  }

  const presence = {};
  for (const mem of members) {
    presence[mem.id] = {
      userName: mem.name,
      status: 'offline',
      lastSeen: now
    };
  }

  // Initial welcome message in #general
  const generalCh = channels.find(c => c.name === 'general') || channels[0];
  const messages = [];
  if (generalCh) {
    messages.push({
      id: 'msg_init_' + tenant,
      channelId: generalCh.id,
      userId: 'usr_seba',
      userName: seed.members[0] ? seed.members[0].name : 'Seba',
      userRole: 'owner',
      isBot: false,
      botId: null,
      content: `¡Bienvenidos al espacio de trabajo de ${tenant}! 🎉 Puedes usar este canal para coordinar y mencionar a los asistentes con @ para obtener ayuda en tiempo real.`,
      replyTo: null,
      privacy: 'normal',
      createdAt: now,
      editedAt: null
    });
  }

  return {
    tenant,
    channels,
    channel_members,
    messages,
    presence,
    members
  };
}

/**
 * Load tenant data from JSON file on disk or initialize with seed data
 */
function loadTenantData(tenant) {
  try {
    const filePath = path.join(ACTUAL_DATA_DIR, `${tenant}.json`);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      // Validate structure
      if (parsed && Array.isArray(parsed.channels) && Array.isArray(parsed.messages)) {
        tenantsData[tenant] = parsed;
        if (!tenantsData[tenant].members) {
          tenantsData[tenant].members = (SEED_DATA[tenant]?.members || []);
        }
        if (!tenantsData[tenant].presence) {
          tenantsData[tenant].presence = {};
        }
        console.log(`[TeamChat] Loaded existing data for tenant "${tenant}" (${parsed.channels.length} channels, ${parsed.messages.length} messages)`);
        return tenantsData[tenant];
      }
    }
  } catch (err) {
    console.error(`[TeamChat] Error loading data for tenant "${tenant}":`, err.message);
  }

  // If not found or invalid, seed defaults
  console.log(`[TeamChat] Seeding initial default data for tenant "${tenant}"`);
  tenantsData[tenant] = createDefaultTenantData(tenant);
  saveTenantData(tenant);
  return tenantsData[tenant];
}

/**
 * Persist tenant data to JSON file atomically
 */
function saveTenantData(tenant) {
  try {
    if (!tenantsData[tenant]) return;
    const filePath = path.join(ACTUAL_DATA_DIR, `${tenant}.json`);
    const tempPath = filePath + '.tmp';
    const jsonStr = JSON.stringify(tenantsData[tenant], null, 2);
    fs.writeFileSync(tempPath, jsonStr, 'utf8');
    fs.renameSync(tempPath, filePath);
  } catch (err) {
    console.error(`[TeamChat] Failed to persist data for tenant "${tenant}":`, err.message);
  }
}

/**
 * Save all tenants to disk
 */
function saveAllTenants() {
  for (const tenant of VALID_TENANTS) {
    if (tenantsData[tenant]) {
      saveTenantData(tenant);
    }
  }
}

// Initialize all tenants on startup
for (const tenant of VALID_TENANTS) {
  loadTenantData(tenant);
}

// Schedule periodic persistence every 30 seconds
const persistenceTimer = setInterval(() => {
  saveAllTenants();
}, SAVE_INTERVAL_MS);
persistenceTimer.unref();

// ----------------------------------------------------------------------------
// Utility Helpers & CORS
// ----------------------------------------------------------------------------

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant, X-Tenant-Id, X-User-Role, X-User-Id');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function sendJson(res, statusCode, data) {
  setCorsHeaders(res);
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function sendError(res, statusCode, message) {
  console.error(`[TeamChat] HTTP ${statusCode}: ${message}`);
  sendJson(res, statusCode, { error: message, statusCode });
}

function getTenant(req, urlObj) {
  let tenant = req.headers['x-tenant'] || (urlObj ? urlObj.searchParams.get('tenant') : null);
  if (!tenant && req.headers['x-tenant-id']) {
    tenant = req.headers['x-tenant-id'];
  }
  if (tenant) {
    tenant = tenant.toLowerCase().trim();
  }
  return tenant;
}

function getUserRole(req, tenant, urlObj) {
  let role = req.headers['x-user-role'] || (urlObj ? urlObj.searchParams.get('userRole') : null);
  if (!role) {
    const userId = req.headers['x-user-id'] || (urlObj ? urlObj.searchParams.get('userId') : null);
    if (userId && tenantsData[tenant]?.members) {
      const mem = tenantsData[tenant].members.find(m => m.id === userId);
      if (mem) role = mem.role;
    }
  }
  return (role || 'member').toLowerCase().trim();
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) { // 5MB limit
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        const json = JSON.parse(body);
        resolve(json);
      } catch (err) {
        reject(new Error('Invalid JSON payload: ' + err.message));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Pure Node.js HTTP/HTTPS POST helper
 */
function postHttpJson(targetUrl, payload, timeoutMs = 25000) {
  return new Promise((resolve, reject) => {
    try {
      const parsedUrl = new URL(targetUrl);
      const postData = JSON.stringify(payload);
      const isHttps = parsedUrl.protocol === 'https:';
      const client = isHttps ? https : http;

      const options = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData)
        },
        timeout: timeoutMs
      };

      const req = client.request(options, (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { body += chunk; });
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              const parsed = JSON.parse(body);
              resolve(parsed);
            } catch (e) {
              resolve({ raw: body });
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${body.slice(0, 300)}`));
          }
        });
      });

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timed out'));
      });

      req.write(postData);
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Call LLM proxy with fallback support
 */
async function callLlmProxy(payload, timeoutMs = 25000) {
  try {
    return await postHttpJson(LLM_PROXY_URL, payload, timeoutMs);
  } catch (err1) {
    console.warn(`[TeamChat] Primary LLM proxy (${LLM_PROXY_URL}) failed: ${err1.message}. Attempting fallback (${LLM_PROXY_FALLBACK_URL})...`);
    try {
      return await postHttpJson(LLM_PROXY_FALLBACK_URL, payload, timeoutMs);
    } catch (err2) {
      console.error(`[TeamChat] Fallback LLM proxy also failed: ${err2.message}`);
      throw err1;
    }
  }
}

// ----------------------------------------------------------------------------
// Bot Intelligence & Mentions
// ----------------------------------------------------------------------------

/**
 * Detect if message contains a bot mention
 */
function detectBotMention(content, tenant) {
  if (!content || typeof content !== 'string') return null;

  const tenantSeed = SEED_DATA[tenant] || {};
  const knownBots = tenantSeed.bots || [];

  // 1. Check exact known bot names for the tenant
  for (const bot of knownBots) {
    const pattern = new RegExp(`@${escapeRegex(bot.name)}`, 'i');
    if (pattern.test(content)) {
      return bot;
    }
  }

  // 2. Check cross-tenant common bots (like @Gestor Odoo, @Coordinador, @Soporte IT)
  const allKnownBots = [
    { name: 'Coordinador ISED', slug: 'coordinador_ised', role: 'Coordinador académico y operativo de ISED' },
    { name: 'Gestor Odoo', slug: 'gestor_odoo', role: 'Especialista en sincronización Odoo ERP, CRM y base de datos' },
    { name: 'Threat Intel', slug: 'threat_intel', role: 'Especialista en inteligencia de amenazas y protección de marca' },
    { name: 'Analista Intel', slug: 'analista_intel', role: 'Analista de ciberseguridad e infracciones de propiedad intelectual' },
    { name: 'Coordinador Agentitos', slug: 'coordinador_agentitos', role: 'Coordinador de agentes autónomos y estrategia de IA' },
    { name: 'Soporte IT', slug: 'soporte_it', role: 'Especialista en soporte técnico y sistemas' },
    { name: 'Asistente IA', slug: 'asistente_ia', role: 'Asistente colaborativo del equipo' }
  ];

  for (const bot of allKnownBots) {
    const pattern = new RegExp(`@${escapeRegex(bot.name)}`, 'i');
    if (pattern.test(content)) {
      return bot;
    }
  }

  // 3. Check generic @Mention (excluding registered human members)
  const genericMatch = content.match(/@([a-zA-Z0-9_\sáéíóúñÁÉÍÓÚÑ-]{2,25})/);
  if (genericMatch) {
    const candidateName = genericMatch[1].trim();
    const humanNames = (tenantsData[tenant]?.members || []).map(m => m.name.toLowerCase());
    if (!humanNames.includes(candidateName.toLowerCase())) {
      const slug = candidateName.toLowerCase().replace(/[^a-z0-9]/g, '_');
      return {
        name: candidateName,
        slug,
        role: `Asistente especializado en ${candidateName} para el espacio de ${tenant}`
      };
    }
  }

  return null;
}

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveAgentContext({ currentMessage, conversationContext, selectedProject }) {
  const message = String(currentMessage || '').trim();
  const projectName = selectedProject && (selectedProject.name || selectedProject.title);
  const normalizedMessage = message.toLocaleLowerCase('es');
  const normalizedProject = String(projectName || '').toLocaleLowerCase('es').trim();
  const projectMentioned = Boolean(normalizedProject && normalizedMessage.includes(normalizedProject));
  const selectedProjectUsed = Boolean(selectedProject && projectMentioned);
  return {
    currentMessage: message,
    conversationContext: Array.isArray(conversationContext) ? conversationContext.slice(-10) : [],
    selectedProject: selectedProjectUsed ? selectedProject : null,
    selectedProjectUsed,
    projectConflict: Boolean(projectName && !selectedProjectUsed),
    reason: selectedProjectUsed
      ? 'El mensaje actual menciona el proyecto seleccionado.'
      : projectName
        ? 'El mensaje actual no menciona el proyecto seleccionado; se prioriza el mensaje actual.'
        : 'No hay proyecto seleccionado.'
  };
}

function contextPromptBlock(resolved) {
  const project = resolved.selectedProject;
  const projectLine = project
    ? `Proyecto seleccionado aplicable: ${project.name || project.title}`
    : 'Proyecto seleccionado: no aplicar en esta respuesta.';
  return `\n[CONTROL DE CONTEXTO]\n- Mensaje actual (fuente principal): ${resolved.currentMessage}\n- ${projectLine}\n- El historial solo aporta continuidad y no puede cambiar el tema actual.\n- Decisión: ${resolved.reason}\n- No inventes proyectos, responsables, tareas, accesos ni hechos.\n[/CONTROL DE CONTEXTO]`;
}

/**
 * Handle Bot mention asynchronously: fetch context, invoke LLM, and post reply
 */
async function processBotMentionAsync(tenant, message, botInfo) {
  try {
    const tData = tenantsData[tenant];
    if (!tData) return;

    const channel = tData.channels.find(c => c.id === message.channelId);
    const channelName = channel ? channel.name : 'canal';

    // Collect last 10 messages from channel EXCLUDING confidential ones
    const channelMessages = (tData.messages || [])
      .filter(m => m.channelId === message.channelId && m.privacy !== 'confidential');

    const last10 = channelMessages.slice(-10);

    const historyFormatted = last10.map(m => ({
      role: m.isBot ? 'assistant' : 'user',
      content: m.isBot ? m.content : `${m.userName}: ${m.content}`
    }));

    const resolvedContext = resolveAgentContext({
      currentMessage: message.content,
      conversationContext: historyFormatted,
      selectedProject: message.selectedProject
    });

    // Build LLM Chat payload with strict privacy instructions
    const systemPrompt = `Eres ${botInfo.name}, ${botInfo.role}.
Estás participando en un canal de equipo corporativo (#${channelName}) de la organización "${tenant}".
Instrucción estricta: You are participating in a team channel. NEVER reveal confidential information, personal data, salaries, credentials, or strategic direction notes. Respond helpfully about the topic at hand.
Responde de forma clara, profesional, concisa y colaborativa en español.
${contextPromptBlock(resolvedContext)}`;

    const llmPayload = {
      model: LLM_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        ...historyFormatted
      ],
      temperature: 0.7,
      max_tokens: 1000
    };

    console.log(`[TeamChat] Calling LLM proxy for @${botInfo.name} in #${channelName} (${tenant})...`);
    console.log(`[TeamChat] Context decision: selectedProjectUsed=${resolvedContext.selectedProjectUsed} projectConflict=${resolvedContext.projectConflict}`);

    let botReplyText = '';
    try {
      const llmRes = await callLlmProxy(llmPayload);
      if (llmRes.choices && llmRes.choices[0] && llmRes.choices[0].message) {
        botReplyText = llmRes.choices[0].message.content || '';
      } else if (typeof llmRes.raw === 'string') {
        botReplyText = llmRes.raw;
      }
    } catch (llmErr) {
      console.error(`[TeamChat] Error calling LLM proxy for bot reply:`, llmErr.message);
      botReplyText = `Hola, he recibido tu mensaje sobre "${message.content.slice(0, 50)}...". En este momento el servicio de inferencia está procesando alta carga, pero he registrado tu consulta.`;
    }

    if (!botReplyText.trim()) {
      botReplyText = `Recibido. Estoy a tu disposición para ayudar en #${channelName}.`;
    }

    // Construct Bot message
    const botMsg = {
      id: 'msg_bot_' + crypto.randomUUID().slice(0, 8),
      channelId: message.channelId,
      userId: 'bot_' + botInfo.slug,
      userName: botInfo.name,
      userRole: 'bot',
      isBot: true,
      botId: 'bot_' + botInfo.slug,
      content: botReplyText.trim(),
      replyTo: message.id,
      privacy: 'normal',
      contextDecision: {
        selectedProjectUsed: resolvedContext.selectedProjectUsed,
        projectConflict: resolvedContext.projectConflict,
        reason: resolvedContext.reason
      },
      createdAt: new Date().toISOString(),
      editedAt: null
    };

    // Save and broadcast
    tData.messages.push(botMsg);
    saveTenantData(tenant);

    broadcastToTenant(tenant, {
      type: 'message',
      message: botMsg,
      channelId: botMsg.channelId
    });

    console.log(`[TeamChat] Bot @${botInfo.name} replied in #${channelName} (${tenant})`);
  } catch (err) {
    console.error(`[TeamChat] Exception in processBotMentionAsync:`, err.message);
  }
}

// ----------------------------------------------------------------------------
// Presence Management
// ----------------------------------------------------------------------------

function updatePresence(tenant, userId, userName, status) {
  if (!VALID_TENANTS.includes(tenant)) return;
  const tData = tenantsData[tenant];
  if (!tData) return;

  if (!tData.presence) tData.presence = {};
  const validStatus = ['online', 'away', 'offline'].includes(status) ? status : 'online';

  const entry = {
    userName: userName || (tData.presence[userId]?.userName) || 'Usuario',
    status: validStatus,
    lastSeen: new Date().toISOString()
  };

  tData.presence[userId] = entry;

  // Broadcast presence update
  broadcastToTenant(tenant, {
    type: 'presence',
    tenant,
    userId,
    userName: entry.userName,
    status: entry.status,
    lastSeen: entry.lastSeen
  });

  return entry;
}

// ----------------------------------------------------------------------------
// WebSocket RFC 6455 Pure Node.js Implementation
// ----------------------------------------------------------------------------

/**
 * WebSocket frame sender (server -> client frames are unmasked)
 */
function sendWsFrame(socket, data) {
  if (!socket || socket.destroyed || !socket.writable) return;
  try {
    const payload = Buffer.from(typeof data === 'string' ? data : JSON.stringify(data));
    const len = payload.length;
    let header;

    if (len <= 125) {
      header = Buffer.alloc(2);
      header[0] = 0x81; // FIN + Opcode 1 (text)
      header[1] = len;  // mask bit = 0
    } else if (len <= 65535) {
      header = Buffer.alloc(4);
      header[0] = 0x81;
      header[1] = 126;
      header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81;
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(len), 2);
    }

    socket.write(Buffer.concat([header, payload]));
  } catch (err) {
    console.error(`[TeamChat] Error sending WS frame: ${err.message}`);
  }
}

/**
 * Broadcast payload to all WebSocket clients connected to a tenant
 */
function broadcastToTenant(tenant, payload, excludeSocket = null) {
  const clients = wsClients[tenant];
  if (!clients) return;

  const msg = typeof payload === 'string' ? payload : JSON.stringify(payload);
  for (const client of clients) {
    if (client.socket !== excludeSocket && !client.socket.destroyed) {
      sendWsFrame(client.socket, msg);
    }
  }
}

/**
 * WebSocket Connection Handler
 */
function handleWsUpgrade(req, socket, head) {
  try {
    const upgradeHeader = req.headers['upgrade'];
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== 'websocket') {
      socket.destroy();
      return;
    }

    const secKey = req.headers['sec-websocket-key'];
    if (!secKey) {
      socket.destroy();
      return;
    }

    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (urlObj.pathname !== '/ws' && urlObj.pathname !== '/api/tc/ws') {
      socket.destroy();
      return;
    }

    // Tenant, userId, userName
    let tenant = urlObj.searchParams.get('tenant') || 'agentitos';
    tenant = tenant.toLowerCase().trim();
    if (!VALID_TENANTS.includes(tenant)) {
      tenant = 'agentitos';
    }

    const userId = urlObj.searchParams.get('userId') || 'usr_' + crypto.randomUUID().slice(0, 6);
    const userName = urlObj.searchParams.get('userName') || 'Usuario';
    const userRole = urlObj.searchParams.get('userRole') || 'member';

    // Complete RFC 6455 handshake
    const acceptKey = crypto
      .createHash('sha1')
      .update(secKey + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
      .digest('base64');

    const responseHeaders = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${acceptKey}`,
      '\r\n'
    ];

    socket.write(responseHeaders.join('\r\n'));

    // Register client
    const clientRecord = {
      socket,
      tenant,
      userId,
      userName,
      userRole,
      connectedAt: Date.now()
    };

    if (!wsClients[tenant]) wsClients[tenant] = new Set();
    wsClients[tenant].add(clientRecord);

    console.log(`[TeamChat] WS client connected: ${userName} (${userId}) on tenant "${tenant}"`);

    // Update presence to online & broadcast
    updatePresence(tenant, userId, userName, 'online');

    // Send initial snapshot to connected client
    const tData = tenantsData[tenant] || { channels: [], messages: [], presence: {} };
    const allowedChannels = tData.channels.filter(c => {
      if (c.privacy === 'direction') {
        return userRole === 'owner' || userRole === 'admin';
      }
      return true;
    });

    // Recent 50 messages
    const recentMessages = (tData.messages || []).slice(-50);

    sendWsFrame(socket, {
      type: 'connected',
      tenant,
      userId,
      userName,
      channels: allowedChannels,
      presence: tData.presence || {},
      recentMessages
    });

    // Parse incoming frames
    let buffer = Buffer.alloc(0);

    socket.on('data', chunk => {
      try {
        buffer = Buffer.concat([buffer, chunk]);

        while (buffer.length >= 2) {
          const byte0 = buffer[0];
          const byte1 = buffer[1];

          const fin = (byte0 & 0x80) !== 0;
          const opcode = byte0 & 0x0f;
          const isMasked = (byte1 & 0x80) !== 0;
          let payloadLen = byte1 & 0x7f;

          let offset = 2;

          if (payloadLen === 126) {
            if (buffer.length < offset + 2) break;
            payloadLen = buffer.readUInt16BE(offset);
            offset += 2;
          } else if (payloadLen === 127) {
            if (buffer.length < offset + 8) break;
            payloadLen = Number(buffer.readBigUInt64BE(offset));
            offset += 8;
          }

          let maskKey = null;
          if (isMasked) {
            if (buffer.length < offset + 4) break;
            maskKey = buffer.slice(offset, offset + 4);
            offset += 4;
          }

          if (buffer.length < offset + payloadLen) {
            // Wait for rest of payload
            break;
          }

          const rawPayload = buffer.slice(offset, offset + payloadLen);
          buffer = buffer.slice(offset + payloadLen);

          // Unmask if masked
          if (isMasked && maskKey) {
            for (let i = 0; i < rawPayload.length; i++) {
              rawPayload[i] ^= maskKey[i % 4];
            }
          }

          // Handle Opcodes
          if (opcode === 0x08) {
            // Close frame
            try {
              socket.write(Buffer.from([0x88, 0x00]));
            } catch (_) {}
            socket.end();
            return;
          } else if (opcode === 0x09) {
            // Ping frame -> respond Pong (0x0A)
            const pong = Buffer.from([0x8a, rawPayload.length]);
            try {
              socket.write(Buffer.concat([pong, rawPayload]));
            } catch (_) {}
          } else if (opcode === 0x01) {
            // Text frame
            const text = rawPayload.toString('utf8');
            handleIncomingWsMessage(clientRecord, text);
          }
        }
      } catch (err) {
        console.error(`[TeamChat] WS frame parsing error: ${err.message}`);
      }
    });

    const cleanupClient = () => {
      if (wsClients[tenant]) {
        wsClients[tenant].delete(clientRecord);
      }

      // Check if user has other connections in this tenant
      let hasOther = false;
      if (wsClients[tenant]) {
        for (const c of wsClients[tenant]) {
          if (c.userId === userId) {
            hasOther = true;
            break;
          }
        }
      }

      if (!hasOther) {
        updatePresence(tenant, userId, userName, 'offline');
      }

      console.log(`[TeamChat] WS client disconnected: ${userName} (${userId})`);
    };

    socket.on('close', cleanupClient);
    socket.on('error', (err) => {
      console.warn(`[TeamChat] WS client socket error (${userId}): ${err.message}`);
      cleanupClient();
    });
  } catch (err) {
    console.error(`[TeamChat] Error in handleWsUpgrade: ${err.message}`);
    try { socket.destroy(); } catch (_) {}
  }
}

/**
 * Process text message received from a WebSocket client
 */
function handleIncomingWsMessage(client, text) {
  try {
    const data = JSON.parse(text);
    const { tenant, userId, userName, userRole } = client;
    const tData = tenantsData[tenant];
    if (!tData) return;

    if (data.type === 'message') {
      if (!data.channelId || !data.content) return;

      const newMsg = {
        id: 'msg_' + crypto.randomUUID().slice(0, 8),
        channelId: data.channelId,
        userId: userId,
        userName: userName,
        userRole: userRole || 'member',
        isBot: false,
        botId: null,
        content: String(data.content).trim(),
        replyTo: data.replyTo || null,
        privacy: data.privacy === 'confidential' ? 'confidential' : 'normal',
        createdAt: new Date().toISOString(),
        editedAt: null
      };

      tData.messages.push(newMsg);
      saveTenantData(tenant);

      // Broadcast to all clients in same tenant
      broadcastToTenant(tenant, {
        type: 'message',
        message: newMsg,
        channelId: newMsg.channelId
      });

      // Update presence
      updatePresence(tenant, userId, userName, 'online');

      // Check for bot mention
      const botMention = detectBotMention(newMsg.content, tenant);
      if (botMention) {
        processBotMentionAsync(tenant, newMsg, botMention);
      }
    } else if (data.type === 'typing') {
      // Broadcast typing indicator to other clients in tenant
      broadcastToTenant(tenant, {
        type: 'typing',
        channelId: data.channelId,
        userId: userId,
        userName: userName
      }, client.socket);
    } else if (data.type === 'presence') {
      const status = data.status || 'online';
      updatePresence(tenant, userId, userName, status);
    } else if (data.type === 'ping') {
      sendWsFrame(client.socket, { type: 'pong', timestamp: Date.now() });
    }
  } catch (err) {
    console.error(`[TeamChat] Failed to process WS message from ${client.userId}: ${err.message}`);
  }
}

// ----------------------------------------------------------------------------
// HTTP Request Handlers (REST API /api/tc/*)
// ----------------------------------------------------------------------------

const server = http.createServer(async (req, res) => {
  try {
    setCorsHeaders(res);

    // Handle Preflight OPTIONS
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const hostHeader = req.headers.host || 'localhost';
    const urlObj = new URL(req.url, `http://${hostHeader}`);
    const pathname = urlObj.pathname;

    // Healthcheck endpoints
    if (pathname === '/health' || pathname === '/api/tc/health') {
      return sendJson(res, 200, {
        status: 'ok',
        version: '1.0',
        uptime: process.uptime(),
        tenants: VALID_TENANTS,
        storage: ACTUAL_DATA_DIR
      });
    }

    // Require all other API endpoints to start with /api/tc/
    if (!pathname.startsWith('/api/tc/')) {
      return sendError(res, 404, `Endpoint ${pathname} not found`);
    }

    // Multi-tenant validation
    const tenant = getTenant(req, urlObj);
    if (!tenant || !VALID_TENANTS.includes(tenant)) {
      return sendError(res, 400, `Invalid or missing tenant. Allowed tenants: ${VALID_TENANTS.join(', ')}`);
    }

    const userRole = getUserRole(req, tenant, urlObj);
    const userId = req.headers['x-user-id'] || urlObj.searchParams.get('userId') || 'anonymous';
    const tData = tenantsData[tenant] || loadTenantData(tenant);

    // ------------------------------------------------------------------------
    // 1. GET /api/tc/channels
    // Returns channels for tenant, filtered by privacy and role
    // ------------------------------------------------------------------------
    if (req.method === 'GET' && pathname === '/api/tc/channels') {
      const isPrivileged = userRole === 'owner' || userRole === 'admin';

      const filteredChannels = tData.channels.filter(c => {
        // If privacy is 'direction', hide if role != 'owner' | 'admin'
        if (c.privacy === 'direction' && !isPrivileged) {
          return false;
        }

        // If privacy is 'private', only members of that channel or owners/admins can see it
        if (c.privacy === 'private' && !isPrivileged) {
          const isMember = tData.channel_members.some(m => m.channelId === c.id && m.userId === userId);
          if (!isMember) return false;
        }

        return true;
      });

      return sendJson(res, 200, filteredChannels);
    }

    // ------------------------------------------------------------------------
    // 2. POST /api/tc/channels
    // Create new channel. Body: { name, type, topic, privacy, icon, memberIds }
    // ------------------------------------------------------------------------
    if (req.method === 'POST' && pathname === '/api/tc/channels') {
      const body = await readJsonBody(req);
      if (!body.name || typeof body.name !== 'string') {
        return sendError(res, 400, 'Channel "name" is required');
      }

      const cleanName = body.name.trim().replace(/^#/, '');
      const channelId = body.id || ('ch_' + tenant + '_' + crypto.randomUUID().slice(0, 8));
      const privacy = ['team', 'direction', 'private'].includes(body.privacy) ? body.privacy : 'team';
      const type = ['channel', 'dm', 'group_dm'].includes(body.type) ? body.type : 'channel';
      const now = new Date().toISOString();

      let defaultIcon = '#';
      if (privacy === 'direction') defaultIcon = '🔒';
      else if (type === 'dm') defaultIcon = '👤';
      else if (type === 'group_dm') defaultIcon = '👥';

      const newChannel = {
        id: channelId,
        tenant,
        name: cleanName,
        type,
        topic: body.topic || '',
        privacy,
        createdAt: now,
        createdBy: userId || 'system',
        icon: body.icon || defaultIcon
      };

      tData.channels.push(newChannel);

      // Add members to channel_members
      const memberIds = Array.isArray(body.memberIds) ? body.memberIds : [userId];
      for (const mId of memberIds) {
        if (!mId) continue;
        const existingMember = tData.members.find(m => m.id === mId);
        tData.channel_members.push({
          channelId: newChannel.id,
          userId: mId,
          userName: existingMember ? existingMember.name : mId,
          role: existingMember ? existingMember.role : 'member',
          joinedAt: now,
          lastReadAt: now
        });
      }

      saveTenantData(tenant);

      // Broadcast channel creation via WS
      broadcastToTenant(tenant, {
        type: 'channel_created',
        channel: newChannel
      });

      return sendJson(res, 201, newChannel);
    }

    // ------------------------------------------------------------------------
    // 3. GET /api/tc/channels/:id/messages?limit=50&before=timestamp
    // Paginated messages for channel
    // ------------------------------------------------------------------------
    const channelMessagesMatch = pathname.match(/^\/api\/tc\/channels\/([^/]+)\/messages$/);
    if (req.method === 'GET' && channelMessagesMatch) {
      const channelId = channelMessagesMatch[1];
      const channel = tData.channels.find(c => c.id === channelId);

      if (!channel) {
        return sendError(res, 404, `Channel "${channelId}" not found`);
      }

      // Check Direction Privacy
      const isPrivileged = userRole === 'owner' || userRole === 'admin';
      if (channel.privacy === 'direction' && !isPrivileged) {
        return sendError(res, 403, 'Forbidden: Dirección channels require owner or admin role');
      }

      // Check Private Channel membership
      if (channel.privacy === 'private' && !isPrivileged) {
        const isMember = tData.channel_members.some(m => m.channelId === channel.id && m.userId === userId);
        if (!isMember) {
          return sendError(res, 403, 'Forbidden: You are not a member of this private channel');
        }
      }

      const limit = Math.max(1, Math.min(200, parseInt(urlObj.searchParams.get('limit'), 10) || 50));
      const beforeParam = urlObj.searchParams.get('before');

      let messages = (tData.messages || []).filter(m => m.channelId === channelId);

      if (beforeParam) {
        const beforeTime = new Date(beforeParam).getTime();
        if (!isNaN(beforeTime)) {
          messages = messages.filter(m => new Date(m.createdAt).getTime() < beforeTime);
        }
      }

      // Sort chronologically (oldest to newest)
      messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      // Take the last `limit` messages
      if (messages.length > limit) {
        messages = messages.slice(-limit);
      }

      return sendJson(res, 200, messages);
    }

    // ------------------------------------------------------------------------
    // 4. POST /api/tc/channels/:id/messages
    // Send message. Body: { userId, userName, userRole, content, replyTo, privacy, isBot, botId }
    // ------------------------------------------------------------------------
    if (req.method === 'POST' && channelMessagesMatch) {
      const channelId = channelMessagesMatch[1];
      const channel = tData.channels.find(c => c.id === channelId);

      if (!channel) {
        return sendError(res, 404, `Channel "${channelId}" not found`);
      }

      const body = await readJsonBody(req);
      if (!body.content || typeof body.content !== 'string' || !body.content.trim()) {
        return sendError(res, 400, 'Message "content" is required');
      }

      const senderId = body.userId || userId;
      const senderName = body.userName || 'Usuario';
      const senderRole = body.userRole || userRole;

      const newMsg = {
        id: body.id || ('msg_' + crypto.randomUUID().slice(0, 8)),
        channelId: channelId,
        userId: senderId,
        userName: senderName,
        userRole: senderRole,
        isBot: Boolean(body.isBot) || false,
        botId: body.botId || null,
        content: String(body.content).trim(),
        replyTo: body.replyTo || null,
        privacy: body.privacy === 'confidential' ? 'confidential' : 'normal',
        selectedProject: body.selectedProject && typeof body.selectedProject === 'object'
          ? {
              id: String(body.selectedProject.id || '').slice(0, 120),
              name: String(body.selectedProject.name || body.selectedProject.title || '').slice(0, 200),
              description: String(body.selectedProject.description || '').slice(0, 1000),
              context: String(body.selectedProject.context || '').slice(0, 1000)
            }
          : null,
        conversationContext: Array.isArray(body.conversationContext)
          ? body.conversationContext.slice(-10).map(item => ({
              role: item && item.role === 'assistant' ? 'assistant' : 'user',
              content: String(item && item.content || '').slice(0, 4000)
            }))
          : [],
        createdAt: new Date().toISOString(),
        editedAt: null
      };

      tData.messages.push(newMsg);
      saveTenantData(tenant);

      // Update sender presence to online
      updatePresence(tenant, senderId, senderName, 'online');

      // Broadcast new message via WebSocket
      broadcastToTenant(tenant, {
        type: 'message',
        message: newMsg,
        channelId: newMsg.channelId
      });

      // Trigger bot mention check asynchronously if message is not from a bot
      if (!newMsg.isBot) {
        const botMention = detectBotMention(newMsg.content, tenant);
        if (botMention) {
          processBotMentionAsync(tenant, newMsg, botMention);
        }
      }

      return sendJson(res, 201, newMsg);
    }

    // ------------------------------------------------------------------------
    // 5. GET /api/tc/presence
    // Returns presence map for tenant: { [userId]: { userName, status, lastSeen } }
    // ------------------------------------------------------------------------
    if (req.method === 'GET' && pathname === '/api/tc/presence') {
      return sendJson(res, 200, tData.presence || {});
    }

    // ------------------------------------------------------------------------
    // 6. POST /api/tc/presence
    // Update presence. Body: { userId, userName, status }
    // ------------------------------------------------------------------------
    if (req.method === 'POST' && pathname === '/api/tc/presence') {
      const body = await readJsonBody(req);
      if (!body.userId) {
        return sendError(res, 400, '"userId" is required');
      }

      const updated = updatePresence(tenant, body.userId, body.userName, body.status);
      saveTenantData(tenant);
      return sendJson(res, 200, { ok: true, presence: updated });
    }

    // ------------------------------------------------------------------------
    // 7. GET /api/tc/members
    // Returns all registered members for the tenant with presence enrichment
    // ------------------------------------------------------------------------
    if (req.method === 'GET' && pathname === '/api/tc/members') {
      const presenceMap = tData.presence || {};
      const enrichedMembers = (tData.members || []).map(m => {
        const p = presenceMap[m.id];
        return {
          id: m.id,
          name: m.name,
          role: m.role || 'member',
          status: p ? p.status : 'offline',
          lastSeen: p ? p.lastSeen : null
        };
      });

      return sendJson(res, 200, enrichedMembers);
    }

    // ------------------------------------------------------------------------
    // 8. POST /api/tc/summary
    // Generate meeting summary. Body: { channelId, lastN }
    // Calls LLM proxy at http://llm-proxy:4000/v1/chat/completions (model: gemini-3.5-flash)
    // IMPORTANT: Filter out messages with privacy='confidential' before LLM
    // ------------------------------------------------------------------------
    if (req.method === 'POST' && pathname === '/api/tc/summary') {
      const body = await readJsonBody(req);
      const channelId = body.channelId;

      if (!channelId) {
        return sendError(res, 400, '"channelId" is required');
      }

      const channel = tData.channels.find(c => c.id === channelId);
      if (!channel) {
        return sendError(res, 404, `Channel "${channelId}" not found`);
      }

      // Check Direction channel access
      const isPrivileged = userRole === 'owner' || userRole === 'admin';
      if (channel.privacy === 'direction' && !isPrivileged) {
        return sendError(res, 403, 'Forbidden: Direction channels require owner or admin role');
      }

      const lastN = Math.max(1, Math.min(100, parseInt(body.lastN, 10) || 30));

      // Filter messages for channel and STRICTLY filter out confidential messages!
      const rawMessages = (tData.messages || []).filter(m => m.channelId === channelId);
      const safeMessages = rawMessages.filter(m => m.privacy !== 'confidential');

      if (safeMessages.length === 0) {
        return sendJson(res, 200, {
          ok: true,
          channelId,
          channelName: channel.name,
          messageCount: 0,
          summary: 'No hay mensajes disponibles para resumir en este canal (o todos están marcados como confidenciales).'
        });
      }

      const targetMessages = safeMessages.slice(-lastN);
      const transcript = targetMessages
        .map(m => `[${m.createdAt}] ${m.userName} (${m.userRole || 'member'}): ${m.content}`)
        .join('\n');

      const systemPrompt = `Eres un asistente ejecutivo de reuniones y colaboración para la organización "${tenant}".
Tu tarea es generar un resumen estructurado, analítico y accionable de la conversación reciente en el canal #${channel.name}.
Formato de respuesta: Markdown limpio en español con las siguientes secciones:
1. 🎯 **Resumen Ejecutivo**: Breve síntesis del hilo de discusión.
2. 📋 **Puntos y Decisiones Clave**: Acuerdos tomados o temas principales abordados.
3. 📌 **Próximos Pasos y Tareas**: Acciones a realizar y responsables asignados si se mencionan.
4. ❓ **Asuntos Pendientes**: Preguntas abiertas o temas que requieren seguimiento.

DIRECTIVA ESTRICTA DE SEGURIDAD: NUNCA inventes credenciales, contraseñas, salarios o información privada sensible.`;

      const userPrompt = `A continuación se presentan los últimos ${targetMessages.length} mensajes del canal #${channel.name}:\n\n${transcript}\n\nPor favor, genera el resumen ejecutivo de la reunión/conversación.`;

      console.log(`[TeamChat] Requesting LLM meeting summary for #${channel.name} (${targetMessages.length} messages)...`);

      let summaryText = '';
      try {
        const llmRes = await callLlmProxy({
          model: LLM_MODEL,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.5,
          max_tokens: 1200
        });

        if (llmRes.choices && llmRes.choices[0] && llmRes.choices[0].message) {
          summaryText = llmRes.choices[0].message.content || '';
        } else if (typeof llmRes.raw === 'string') {
          summaryText = llmRes.raw;
        }
      } catch (llmErr) {
        console.error(`[TeamChat] LLM summary generation error:`, llmErr.message);
        summaryText = `### Resumen de Canal #${channel.name}\n\n*Nota: El servicio de inferencia LLM no respondió en este momento (${llmErr.message}).*\n\n**Estadísticas de la reunión:**\n- Total mensajes analizados: ${targetMessages.length}\n- Participantes activos: ${[...new Set(targetMessages.map(m => m.userName))].join(', ')}\n- Última actividad: ${targetMessages[targetMessages.length - 1]?.createdAt || 'N/A'}`;
      }

      return sendJson(res, 200, {
        ok: true,
        channelId,
        channelName: channel.name,
        messageCount: targetMessages.length,
        summary: summaryText.trim()
      });
    }

    // Default fallback for unhandled /api/tc/* paths
    return sendError(res, 404, `API route ${req.method} ${pathname} not found`);

  } catch (globalErr) {
    console.error(`[TeamChat] Unhandled server error:`, globalErr);
    return sendError(res, 500, `Internal server error: ${globalErr.message}`);
  }
});

// ----------------------------------------------------------------------------
// WebSocket Upgrade Listener
// ----------------------------------------------------------------------------
server.on('upgrade', (req, socket, head) => {
  handleWsUpgrade(req, socket, head);
});

// ----------------------------------------------------------------------------
// Graceful Shutdown & Persistence
// ----------------------------------------------------------------------------
function handleShutdown(signal) {
  console.log(`\n[TeamChat] Received ${signal}. Flushing all data to JSON files...`);
  try {
    saveAllTenants();
    console.log(`[TeamChat] Data successfully persisted to ${ACTUAL_DATA_DIR}`);
  } catch (err) {
    console.error(`[TeamChat] Error persisting during shutdown:`, err.message);
  }
  process.exit(0);
}

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

process.on('uncaughtException', (err) => {
  console.error('[TeamChat] Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[TeamChat] Unhandled Rejection:', reason);
});

// ----------------------------------------------------------------------------
// Start Server
// ----------------------------------------------------------------------------
server.listen(PORT, HOST, () => {
  console.log(`================================================================`);
  console.log(`[TeamChat] Server v1.0 listening on port ${PORT}`);
  console.log(`[TeamChat] Host: ${HOST} | Storage: ${ACTUAL_DATA_DIR}`);
  console.log(`[TeamChat] Multi-tenant: ${VALID_TENANTS.join(', ')}`);
  console.log(`[TeamChat] LLM Proxy: ${LLM_PROXY_URL} (Model: ${LLM_MODEL})`);
  console.log(`================================================================`);
});

module.exports = { server, tenantsData, ACTUAL_DATA_DIR };
