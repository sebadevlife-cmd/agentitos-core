/**
 * Agentitos AI - Native WhatsApp & Lead Flow Gateway
 * 
 * Functions:
 * 1. Webhook for Website Forms (ISED / Agentitos landing pages)
 * 2. Meta WhatsApp Cloud API Outbound HSM Template Dispatcher
 * 3. Bidirectional Webhook for WhatsApp Messages
 * 4. Human-In-The-Loop (HITL) Override & Live Lead REST API
 * 5. Internal Bot Reasoning & Reply Pipeline
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 4100;

// Configuration
const CONFIG = {
  metaToken: process.env.META_WA_TOKEN || '',
  phoneNumberId: process.env.META_PHONE_NUMBER_ID || '',
  verifyToken: process.env.META_VERIFY_TOKEN || '',
  defaultTemplate: process.env.META_DEFAULT_TEMPLATE || 'ised_lead_bienvenida',
  agentitosApiUrl: process.env.AGENTITOS_INTERNAL_URL || 'http://ised-api:3100',
  defaultBotId: process.env.AGENTITOS_DEFAULT_BOT_ID || 'cmw0nm2iehk22yx8fg84vh7qp',
  dataFile: path.join(__dirname, 'leads_store.json')
};

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// In-Memory & File-backed Lead Store
let leadsDb = {};

function loadLeads() {
  try {
    if (fs.existsSync(CONFIG.dataFile)) {
      leadsDb = JSON.parse(fs.readFileSync(CONFIG.dataFile, 'utf8'));
    }
  } catch (err) {
    console.error('[WhatsApp Gateway] Error loading leads store:', err.message);
    leadsDb = {};
  }
}

function saveLeads() {
  try {
    fs.writeFileSync(CONFIG.dataFile, JSON.stringify(leadsDb, null, 2), 'utf8');
  } catch (err) {
    console.error('[WhatsApp Gateway] Error saving leads store:', err.message);
  }
}

loadLeads();

// Normalize Phone Numbers (E.164 without '+')
function cleanPhone(raw) {
  if (!raw) return '';
  let cleaned = String(raw).replace(/[^0-9]/g, '');
  // Default to Spain (34) if 9 digits starting with 6, 7 or 9
  if (cleaned.length === 9 && (cleaned.startsWith('6') || cleaned.startsWith('7') || cleaned.startsWith('9'))) {
    cleaned = '34' + cleaned;
  }
  return cleaned;
}

/* ==========================================================
   1. META WHATSAPP CLOUD API HELPERS
   ========================================================== */

async function sendWhatsAppTemplate(toPhone, templateName, params = []) {
  if (!CONFIG.metaToken || !CONFIG.phoneNumberId) {
    console.log(`[WhatsApp Gateway (Mock Meta)] Template '${templateName}' triggered to ${toPhone} with params:`, params);
    return { success: true, mock: true, messageId: 'mock_msg_' + Date.now() };
  }

  const payload = {
    messaging_product: 'whatsapp',
    to: toPhone,
    type: 'template',
    template: {
      name: templateName,
      language: { code: 'es' },
      components: [
        {
          type: 'body',
          parameters: params.map(p => ({ type: 'text', text: String(p) }))
        }
      ]
    }
  };

  return callMetaApi(payload);
}

async function sendWhatsAppTextMessage(toPhone, text) {
  if (!CONFIG.metaToken || !CONFIG.phoneNumberId) {
    console.log(`[WhatsApp Gateway (Mock Meta)] Text sent to ${toPhone}: "${text}"`);
    return { success: true, mock: true, messageId: 'mock_msg_' + Date.now() };
  }

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: toPhone,
    type: 'text',
    text: { preview_url: false, body: text }
  };

  return callMetaApi(payload);
}

function callMetaApi(payload) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(payload);
    const options = {
      hostname: 'graph.facebook.com',
      port: 443,
      path: `/v21.0/${CONFIG.phoneNumberId}/messages`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CONFIG.metaToken}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ success: true, data: json });
          } else {
            console.error('[WhatsApp Gateway] Meta API error:', json);
            resolve({ success: false, error: json });
          }
        } catch (e) {
          resolve({ success: false, error: body });
        }
      });
    });

    req.on('error', (err) => {
      console.error('[WhatsApp Gateway] Network error calling Meta API:', err);
      resolve({ success: false, error: err.message });
    });

    req.write(postData);
    req.end();
  });
}

/* ==========================================================
   2. AGENTITOS BOT REASONING DISPATCHER
   ========================================================== */

async function queryAgentitosBot(lead, incomingUserText) {
  try {
    // If running in docker network with proxy or direct API
    const proxyUrl = process.env.PROXY_URL || 'http://proxy-llm-proxy-1:4000/v1/chat/completions';
    const modelName = process.env.BOT_MODEL || 'gemini-flash-lite-latest';
    const prompt = `Eres la asesora académica oficial de ISED (Instituto Superior de Estudios). 
Estás conversando por WhatsApp con un alumno potencial que completó un formulario en la web.
Datos del alumno:
- Nombre: ${lead.name || 'Alumno'}
- Curso de interés: ${lead.course || 'Cursos profesionales'}
- Teléfono: ${lead.phone}

Historial de la conversación:
${lead.messages.slice(-6).map(m => `${m.sender === 'lead' ? 'Alumno' : 'Asesor'}: ${m.text}`).join('\n')}

Instrucciones:
1. Responde de forma muy cercana, profesional y empática en español (estilo WhatsApp: párrafos breves, sin rodeos innecesarios).
2. Resuelve sus dudas de temario, salidas laborales, requisitos y facilidades de financiación.
3. Si el alumno muestra alto interés o pide inscripción/llamada, añade la etiqueta [LEAD_CALIENTE].
4. Tu respuesta debe ir directa al alumno.`;

    const payload = JSON.stringify({
      model: modelName,
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: incomingUserText }
      ],
      temperature: 0.6,
      max_tokens: 350
    });

    const parsed = new URL(proxyUrl);
    const client = parsed.protocol === 'https:' ? https : http;

    return new Promise((resolve) => {
      const req = client.request({
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        },
        timeout: 25000
      }, (res) => {
        let respBody = '';
        res.on('data', chunk => respBody += chunk);
        res.on('end', () => {
          try {
            const data = JSON.parse(respBody);
            const content = data.choices?.[0]?.message?.content || '';
            resolve(content.trim());
          } catch(e) {
            resolve('¡Hola! He recibido tu mensaje. En breves instantes uno de nuestros asesores académicos te atenderá con todo detalle.');
          }
        });
      });

      req.on('error', () => {
        resolve('¡Hola! He recibido tu consulta. Estamos revisando los detalles de tu curso para darte la información completa.');
      });

      req.write(payload);
      req.end();
    });
  } catch (err) {
    console.error('[WhatsApp Gateway] Bot query error:', err);
    return '¡Hola! He recibido tu mensaje. Enseguida te contestamos con la información solicitada.';
  }
}

/* ==========================================================
   3. REST API ENDPOINTS
   ========================================================== */

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'agentitos-whatsapp-gateway',
    leadsCount: Object.keys(leadsDb).length,
    timestamp: new Date().toISOString()
  });
});

/**
 * Lead Ingestion (Website Form Submit Webhook)
 * Accepts: { name, phone, email, course, notes, source }
 */
app.post('/api/v1/leads/form', async (req, res) => {
  const { name, phone, email, course, notes, source } = req.body;
  const clean = cleanPhone(phone);

  if (!clean) {
    return res.status(400).json({ error: 'Teléfono obligatorio y válido requerido' });
  }

  const isExisting = !!leadsDb[clean];
  const lead = leadsDb[clean] || {
    id: 'lead_' + Date.now(),
    phone: clean,
    name: name || 'Lead Web',
    email: email || '',
    course: course || 'General',
    notes: notes || '',
    source: source || 'Web ISED Formulario',
    status: 'esperando_respuesta', // esperando_respuesta, conversando, bot_paused, calificado, cerrado
    botActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: []
  };

  lead.updatedAt = new Date().toISOString();
  if (name) lead.name = name;
  if (course) lead.course = course;
  if (email) lead.email = email;

  // Dispatch initial HSM WhatsApp Template
  const templateParams = [lead.name, lead.course];
  const sendResult = await sendWhatsAppTemplate(clean, CONFIG.defaultTemplate, templateParams);

  const initialMsg = {
    id: 'msg_' + Date.now(),
    sender: 'bot_template',
    text: `[Plantilla: ${CONFIG.defaultTemplate}] ¡Hola ${lead.name}! Gracias por tu interés en el curso de ${lead.course} en ISED. ¿Prefieres resolver tus dudas por WhatsApp o te llamamos por teléfono?`,
    timestamp: new Date().toISOString(),
    status: sendResult.success ? 'delivered' : 'failed'
  };

  lead.messages.push(initialMsg);
  leadsDb[clean] = lead;
  saveLeads();

  console.log(`[WhatsApp Gateway] New Lead ingested: ${clean} (${lead.name}) - Course: ${lead.course}`);

  res.json({
    success: true,
    leadId: lead.id,
    phone: clean,
    templateSent: sendResult.success
  });
});

/**
 * Meta Webhook Verification (GET)
 */
app.get('/api/v1/whatsapp/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === CONFIG.verifyToken) {
    console.log('[WhatsApp Gateway] Webhook successfully verified with Meta');
    return res.status(200).send(challenge);
  }
  res.sendStatus(403);
});

/**
 * Meta Webhook Receiver (POST)
 * Receives incoming WhatsApp messages from leads
 */
app.post('/api/v1/whatsapp/webhook', async (req, res) => {
  res.status(200).send('EVENT_RECEIVED');

  try {
    const entry = req.body.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const message = value?.messages?.[0];

    if (!message || message.type !== 'text') return;

    const fromPhone = cleanPhone(message.from);
    const userText = message.text?.body?.trim() || '';
    if (!fromPhone || !userText) return;

    console.log(`[WhatsApp Gateway] Message received from ${fromPhone}: "${userText}"`);

    let lead = leadsDb[fromPhone];
    if (!lead) {
      const contactName = value.contacts?.[0]?.profile?.name || 'Lead WhatsApp';
      lead = {
        id: 'lead_' + Date.now(),
        phone: fromPhone,
        name: contactName,
        email: '',
        course: 'Consulta General',
        status: 'conversando',
        botActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: []
      };
    }

    // Append incoming message
    lead.messages.push({
      id: message.id || 'msg_' + Date.now(),
      sender: 'lead',
      text: userText,
      timestamp: new Date().toISOString()
    });
    lead.updatedAt = new Date().toISOString();

    // Check if Bot is active or paused by human
    if (lead.botActive !== false) {
      lead.status = 'conversando';
      leadsDb[fromPhone] = lead;
      saveLeads();

      // Get AI Bot answer
      const botResponse = await queryAgentitosBot(lead, userText);

      // Check if lead reached qualification tag
      let cleanedReply = botResponse;
      if (cleanedReply.includes('[LEAD_CALIENTE]')) {
        lead.status = 'calificado';
        cleanedReply = cleanedReply.replace('[LEAD_CALIENTE]', '').trim();
      }

      // Send reply back to lead via WhatsApp
      const sendRes = await sendWhatsAppTextMessage(fromPhone, cleanedReply);

      lead.messages.push({
        id: 'msg_bot_' + Date.now(),
        sender: 'bot',
        text: cleanedReply,
        timestamp: new Date().toISOString(),
        status: sendRes.success ? 'delivered' : 'failed'
      });
    } else {
      console.log(`[WhatsApp Gateway] Bot is paused for ${fromPhone}. Awaiting human response.`);
    }

    leadsDb[fromPhone] = lead;
    saveLeads();
  } catch (err) {
    console.error('[WhatsApp Gateway] Error processing incoming webhook:', err);
  }
});

/* ==========================================================
   4. MODAL FRONTEND API (AGENTITOS INBOX UI)
   ========================================================== */

// List all leads with summary
app.get('/api/v1/inbox/leads', (req, res) => {
  const list = Object.values(leadsDb).map(l => {
    const lastMsg = l.messages[l.messages.length - 1];
    return {
      id: l.id,
      phone: l.phone,
      name: l.name,
      course: l.course,
      status: l.status,
      botActive: l.botActive !== false,
      lastMessage: lastMsg ? lastMsg.text : '',
      lastMessageTime: lastMsg ? lastMsg.timestamp : l.updatedAt,
      messageCount: l.messages.length
    };
  });

  // Sort by latest message descending
  list.sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
  res.json({ leads: list });
});

// Get full conversation of a lead
app.get('/api/v1/inbox/leads/:phone/messages', (req, res) => {
  const phone = cleanPhone(req.params.phone);
  const lead = leadsDb[phone];
  if (!lead) return res.status(404).json({ error: 'Lead no encontrado' });
  res.json({ lead });
});

// Human Operator sends message to lead
app.post('/api/v1/inbox/leads/:phone/send', async (req, res) => {
  const phone = cleanPhone(req.params.phone);
  const { text, operatorName } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Texto requerido' });
  }

  const lead = leadsDb[phone];
  if (!lead) return res.status(404).json({ error: 'Lead no encontrado' });

  // When human intervenes, pause the bot automatically
  lead.botActive = false;
  lead.status = 'bot_paused';
  lead.updatedAt = new Date().toISOString();

  const sendResult = await sendWhatsAppTextMessage(phone, text.trim());

  const msg = {
    id: 'msg_human_' + Date.now(),
    sender: 'human',
    operator: operatorName || 'Asesor Humano',
    text: text.trim(),
    timestamp: new Date().toISOString(),
    status: sendResult.success ? 'delivered' : 'failed'
  };

  lead.messages.push(msg);
  leadsDb[phone] = lead;
  saveLeads();

  res.json({ success: true, message: msg, botActive: lead.botActive });
});

// Toggle Bot Active / Human Override
app.post('/api/v1/inbox/leads/:phone/toggle-bot', (req, res) => {
  const phone = cleanPhone(req.params.phone);
  const lead = leadsDb[phone];
  if (!lead) return res.status(404).json({ error: 'Lead no encontrado' });

  lead.botActive = !lead.botActive;
  if (!lead.botActive) {
    lead.status = 'bot_paused';
  } else if (lead.status === 'bot_paused') {
    lead.status = 'conversando';
  }
  lead.updatedAt = new Date().toISOString();

  leadsDb[phone] = lead;
  saveLeads();

  res.json({ success: true, phone, botActive: lead.botActive, status: lead.status });
});

/**
 * Simulate Incoming Lead Message (For Testing & Demo)
 */
app.post('/api/v1/inbox/leads/:phone/simulate-lead', async (req, res) => {
  const phone = cleanPhone(req.params.phone);
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Texto requerido' });
  }

  let lead = leadsDb[phone];
  if (!lead) return res.status(404).json({ error: 'Lead no encontrado' });

  const leadMsg = {
    id: 'msg_sim_' + Date.now(),
    sender: 'lead',
    text: text.trim(),
    timestamp: new Date().toISOString()
  };
  lead.messages.push(leadMsg);
  lead.updatedAt = new Date().toISOString();

  let botReplyMsg = null;
  if (lead.botActive !== false) {
    lead.status = 'conversando';
    leadsDb[phone] = lead;
    saveLeads();

    const botResponse = await queryAgentitosBot(lead, text.trim());
    let cleanedReply = botResponse;
    if (cleanedReply.includes('[LEAD_CALIENTE]')) {
      lead.status = 'calificado';
      cleanedReply = cleanedReply.replace('[LEAD_CALIENTE]', '').trim();
    }

    botReplyMsg = {
      id: 'msg_bot_' + Date.now(),
      sender: 'bot',
      text: cleanedReply,
      timestamp: new Date().toISOString(),
      status: 'delivered'
    };
    lead.messages.push(botReplyMsg);
  }

  leadsDb[phone] = lead;
  saveLeads();

  res.json({
    success: true,
    leadMessage: leadMsg,
    botReply: botReplyMsg,
    botActive: lead.botActive,
    status: lead.status
  });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[WhatsApp Gateway] Agentitos Native WhatsApp & Leads Server running on port ${PORT}`);
});
