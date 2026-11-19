/* ==========================================================
   AGENTITOS LIVE LEADS & WHATSAPP INBOX SUITE
   Modal limpio, intuitivo, split-screen y responsive para
   gestión y toma de control humano de conversaciones WhatsApp.
   ========================================================== */

(function() {
  'use strict';

  let currentSelectedPhone = null;
  let leadsCache = [];
  let pollInterval = null;

  // Inyectar Estilos CSS del Modal de Leads
  function injectLeadsStyles() {
    if (document.getElementById('agy-leads-inbox-styles')) return;

    const style = document.createElement('style');
    style.id = 'agy-leads-inbox-styles';
    style.textContent = `
      /* Botón Leads en Header */
      #agy-leads-header-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        height: 32px !important;
        padding: 0 11px !important;
        background: rgba(37, 211, 102, 0.12) !important;
        border: 1px solid rgba(37, 211, 102, 0.35) !important;
        border-radius: 9px !important;
        color: #25d366 !important;
        font-size: 12px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        transition: all 0.18s ease !important;
        margin-left: 4px !important;
      }
      #agy-leads-header-btn:hover {
        background: rgba(37, 211, 102, 0.22) !important;
        border-color: #25d366 !important;
        transform: translateY(-1px) !important;
        box-shadow: 0 4px 14px rgba(37, 211, 102, 0.25) !important;
      }
      #agy-leads-header-btn .badge {
        background: #25d366 !important;
        color: #0c1017 !important;
        border-radius: 10px !important;
        padding: 1px 6px !important;
        font-size: 10.5px !important;
        font-weight: 800 !important;
      }

      @media (max-width: 768px) {
        #agy-leads-header-btn span.label {
          display: none !important;
        }
        #agy-leads-header-btn {
          padding: 0 8px !important;
        }
      }

      /* Modal Backdrop */
      .agy-leads-backdrop {
        position: fixed !important;
        inset: 0 !important;
        z-index: 99999999 !important;
        background: rgba(8, 10, 15, 0.82) !important;
        backdrop-filter: blur(12px) !important;
        -webkit-backdrop-filter: blur(12px) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 16px !important;
        animation: agyLeadsFade 0.2s ease-out !important;
      }
      @keyframes agyLeadsFade {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      /* Modal Dialog */
      .agy-leads-dialog {
        background: #0f121a !important;
        border: 1px solid rgba(255, 255, 255, 0.14) !important;
        border-radius: 20px !important;
        width: min(96vw, 1050px) !important;
        height: min(90vh, 760px) !important;
        display: flex !important;
        flex-direction: column !important;
        box-shadow: 0 30px 80px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.06) !important;
        overflow: hidden !important;
        color: #e2e8f0 !important;
        font-family: inherit !important;
      }

      /* Header */
      .agy-leads-header {
        padding: 16px 22px !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        background: rgba(255, 255, 255, 0.02) !important;
      }
      .agy-leads-header h3 {
        margin: 0 !important;
        font-size: 16.5px !important;
        font-weight: 700 !important;
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        color: #ffffff !important;
      }
      .agy-leads-close-btn {
        background: rgba(255, 255, 255, 0.06) !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        color: #94a3b8 !important;
        width: 30px !important;
        height: 30px !important;
        border-radius: 50% !important;
        cursor: pointer !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 14px !important;
        transition: all 0.15s ease !important;
      }
      .agy-leads-close-btn:hover {
        background: rgba(255, 255, 255, 0.14) !important;
        color: #ffffff !important;
      }

      /* Split Body */
      .agy-leads-body {
        display: flex !important;
        flex: 1 1 auto !important;
        min-height: 0 !important;
      }

      /* Sidebar (Left Column) */
      .agy-leads-sidebar {
        width: 340px !important;
        border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
        display: flex !important;
        flex-direction: column !important;
        background: rgba(0, 0, 0, 0.18) !important;
      }
      .agy-leads-search-box {
        padding: 12px 14px !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.06) !important;
      }
      .agy-leads-search-input {
        width: 100% !important;
        background: rgba(255, 255, 255, 0.05) !important;
        border: 1px solid rgba(255, 255, 255, 0.1) !important;
        border-radius: 10px !important;
        padding: 8px 12px !important;
        color: #ffffff !important;
        font-size: 13px !important;
        outline: none !important;
        box-sizing: border-box !important;
      }
      .agy-leads-search-input:focus {
        border-color: #25d366 !important;
        background: rgba(255, 255, 255, 0.08) !important;
      }
      .agy-leads-list {
        flex: 1 1 auto !important;
        overflow-y: auto !important;
        padding: 8px !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
      }
      .agy-lead-item {
        padding: 12px !important;
        border-radius: 12px !important;
        background: rgba(255, 255, 255, 0.02) !important;
        border: 1px solid rgba(255, 255, 255, 0.05) !important;
        cursor: pointer !important;
        transition: all 0.15s ease !important;
      }
      .agy-lead-item:hover {
        background: rgba(255, 255, 255, 0.06) !important;
        border-color: rgba(255, 255, 255, 0.12) !important;
      }
      .agy-lead-item.active {
        background: rgba(37, 211, 102, 0.1) !important;
        border-color: rgba(37, 211, 102, 0.4) !important;
      }
      .agy-lead-item-top {
        display: flex !important;
        justify-content: space-between !important;
        align-items: center !important;
        margin-bottom: 4px !important;
      }
      .agy-lead-name {
        font-weight: 600 !important;
        font-size: 13.5px !important;
        color: #ffffff !important;
      }
      .agy-lead-course {
        font-size: 11.5px !important;
        color: #38bdf8 !important;
        margin-bottom: 6px !important;
      }
      .agy-lead-preview {
        font-size: 12px !important;
        color: #94a3b8 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }

      /* Badges */
      .agy-status-pill {
        font-size: 10px !important;
        font-weight: 700 !important;
        padding: 2px 7px !important;
        border-radius: 20px !important;
        text-transform: uppercase !important;
        letter-spacing: 0.03em !important;
      }
      .agy-status-pill.bot {
        background: rgba(37, 211, 102, 0.18) !important;
        color: #25d366 !important;
        border: 1px solid rgba(37, 211, 102, 0.3) !important;
      }
      .agy-status-pill.human {
        background: rgba(245, 158, 11, 0.18) !important;
        color: #f59e0b !important;
        border: 1px solid rgba(245, 158, 11, 0.3) !important;
      }
      .agy-status-pill.hot {
        background: rgba(239, 68, 68, 0.2) !important;
        color: #f87171 !important;
        border: 1px solid rgba(239, 68, 68, 0.35) !important;
      }

      /* Chat Area (Right Column) */
      .agy-leads-chat {
        flex: 1 1 auto !important;
        display: flex !important;
        flex-direction: column !important;
        background: #090b10 !important;
      }
      .agy-chat-topbar {
        padding: 12px 20px !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        background: rgba(255, 255, 255, 0.02) !important;
      }
      .agy-chat-lead-info h4 {
        margin: 0 0 2px 0 !important;
        font-size: 14.5px !important;
        font-weight: 700 !important;
        color: #ffffff !important;
      }
      .agy-chat-lead-info p {
        margin: 0 !important;
        font-size: 12px !important;
        color: #94a3b8 !important;
      }

      /* Control Toggle Button */
      .agy-control-toggle-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 6px 14px !important;
        border-radius: 10px !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        cursor: pointer !important;
        transition: all 0.18s ease !important;
      }
      .agy-control-toggle-btn.take-over {
        background: rgba(245, 158, 11, 0.15) !important;
        border: 1px solid #f59e0b !important;
        color: #fbbf24 !important;
      }
      .agy-control-toggle-btn.take-over:hover {
        background: rgba(245, 158, 11, 0.25) !important;
      }
      .agy-control-toggle-btn.resume-bot {
        background: rgba(37, 211, 102, 0.15) !important;
        border: 1px solid #25d366 !important;
        color: #25d366 !important;
      }
      .agy-control-toggle-btn.resume-bot:hover {
        background: rgba(37, 211, 102, 0.25) !important;
      }

      /* Chat Messages Scroll */
      .agy-chat-messages {
        flex: 1 1 auto !important;
        overflow-y: auto !important;
        padding: 20px !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 12px !important;
      }
      .agy-msg-bubble {
        max-width: 78% !important;
        padding: 10px 14px !important;
        border-radius: 16px !important;
        font-size: 13.5px !important;
        line-height: 1.45 !important;
        position: relative !important;
        word-break: break-word !important;
      }
      .agy-msg-bubble.lead {
        align-self: flex-start !important;
        background: #1e2433 !important;
        color: #f1f5f9 !important;
        border-bottom-left-radius: 4px !important;
        border: 1px solid rgba(255, 255, 255, 0.06) !important;
      }
      .agy-msg-bubble.bot {
        align-self: flex-end !important;
        background: #0f3e2b !important;
        color: #ffffff !important;
        border-bottom-right-radius: 4px !important;
        border: 1px solid rgba(37, 211, 102, 0.3) !important;
      }
      .agy-msg-bubble.human {
        align-self: flex-end !important;
        background: #3b2c12 !important;
        color: #ffffff !important;
        border-bottom-right-radius: 4px !important;
        border: 1px solid rgba(245, 158, 11, 0.35) !important;
      }
      .agy-msg-meta {
        font-size: 10.5px !important;
        margin-top: 4px !important;
        opacity: 0.65 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 4px !important;
      }

      /* Chat Input Bar */
      .agy-chat-input-area {
        padding: 14px 18px !important;
        border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
        display: flex !important;
        gap: 10px !important;
        align-items: center !important;
        background: rgba(255, 255, 255, 0.02) !important;
      }
      .agy-chat-input {
        flex: 1 1 auto !important;
        background: rgba(255, 255, 255, 0.06) !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        border-radius: 12px !important;
        padding: 10px 14px !important;
        color: #ffffff !important;
        font-size: 13.5px !important;
        outline: none !important;
      }
      .agy-chat-input:focus {
        border-color: #25d366 !important;
      }
      .agy-send-btn {
        background: #25d366 !important;
        color: #0c1017 !important;
        border: none !important;
        border-radius: 12px !important;
        padding: 10px 18px !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        cursor: pointer !important;
        transition: all 0.15s ease !important;
      }
      .agy-send-btn:hover {
        background: #22c55e !important;
        transform: translateY(-1px) !important;
      }

      @media (max-width: 768px) {
        .agy-leads-dialog {
          width: 100vw !important;
          height: 100vh !important;
          border-radius: 0 !important;
        }
        .agy-leads-sidebar {
          width: 100% !important;
        }
        .agy-leads-chat {
          display: none !important;
        }
        .agy-leads-body.chat-open .agy-leads-sidebar {
          display: none !important;
        }
        .agy-leads-body.chat-open .agy-leads-chat {
          display: flex !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // Cargar lista de leads (mock o backend)
  async function fetchLeadsData() {
    try {
      const res = await fetch('/api/v1/inbox/leads');
      if (res.ok) {
        const json = await res.json();
        leadsCache = json.leads || [];
        return leadsCache;
      }
    } catch (e) {}

    // Fallback de demostración integrado
    leadsCache = [
      {
        id: 'lead_01',
        phone: '34612345678',
        name: 'Elena Martínez',
        course: 'Técnico en Veterinaria',
        status: 'conversando',
        botActive: true,
        lastMessage: 'Sí, exactamente. En ISED incluimos prácticas profesionales...',
        lastMessageTime: new Date().toISOString(),
        messageCount: 3
      },
      {
        id: 'lead_02',
        phone: '34698765432',
        name: 'Carlos Navarro',
        course: 'Quiromasaje y Terapias Manuales',
        status: 'bot_paused',
        botActive: false,
        lastMessage: 'Hola Carlos, soy Laura de admisiones. Sí, disponemos de pago...',
        lastMessageTime: new Date(Date.now() - 3600000).toISOString(),
        messageCount: 3
      }
    ];
    return leadsCache;
  }

  // Abrir Modal Principal
  async function openLeadsInboxModal() {
    injectLeadsStyles();

    const existing = document.getElementById('agy-leads-inbox-modal-container');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'agy-leads-inbox-modal-container';
    backdrop.className = 'agy-leads-backdrop';

    backdrop.innerHTML = `
      <div class="agy-leads-dialog" role="dialog" aria-modal="true">
        <!-- Header -->
        <div class="agy-leads-header">
          <h3>
            <span>🟢</span>
            <span>Bandeja Live Leads & WhatsApp (ISED)</span>
          </h3>
          <button class="agy-leads-close-btn" id="agy-leads-close-x" title="Cerrar">✕</button>
        </div>

        <!-- Body -->
        <div class="agy-leads-body" id="agy-leads-split-body">
          <!-- Sidebar -->
          <div class="agy-leads-sidebar">
            <div class="agy-leads-search-box">
              <input type="text" class="agy-leads-search-input" id="agy-leads-search" placeholder="🔍 Buscar lead por nombre o móvil..." />
            </div>
            <div class="agy-leads-list" id="agy-leads-list-container">
              <div style="padding: 20px; text-align: center; color: #64748b; font-size: 13px;">Cargando leads...</div>
            </div>
          </div>

          <!-- Chat Detail -->
          <div class="agy-leads-chat" id="agy-leads-chat-container">
            <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#64748b; gap:8px;">
              <span style="font-size:32px;">💬</span>
              <span>Selecciona un lead para ver la conversación en directo</span>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    // Eventos de Cierre
    const closeModal = () => {
      if (pollInterval) clearInterval(pollInterval);
      backdrop.remove();
    };
    document.getElementById('agy-leads-close-x')?.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    // Cargar y Renderizar Leads
    await refreshLeadsList();
  }

  // Refrescar lista de la izquierda
  async function refreshLeadsList() {
    const list = await fetchLeadsData();
    const container = document.getElementById('agy-leads-list-container');
    if (!container) return;

    if (list.length === 0) {
      container.innerHTML = '<div style="padding: 20px; text-align:center; color:#64748b; font-size:13px;">No hay leads registrados aún.</div>';
      return;
    }

    container.innerHTML = list.map(l => {
      const isSelected = l.phone === currentSelectedPhone;
      let statusBadge = '<span class="agy-status-pill bot">🤖 Bot Activo</span>';
      if (!l.botActive) {
        statusBadge = '<span class="agy-status-pill human">👤 Control Humano</span>';
      }
      if (l.status === 'calificado') {
        statusBadge = '<span class="agy-status-pill hot">🔥 Caliente</span>';
      }

      return `
        <div class="agy-lead-item ${isSelected ? 'active' : ''}" data-phone="${l.phone}">
          <div class="agy-lead-item-top">
            <span class="agy-lead-name">${l.name}</span>
            ${statusBadge}
          </div>
          <div class="agy-lead-course">📚 ${l.course}</div>
          <div class="agy-lead-preview">${l.lastMessage || 'Esperando respuesta...'}</div>
        </div>
      `;
    }).join('');

    // Click handler en cada lead
    container.querySelectorAll('.agy-lead-item').forEach(el => {
      el.addEventListener('click', () => {
        const phone = el.getAttribute('data-phone');
        selectLeadChat(phone);
      });
    });

    // Si hay un lead seleccionado, refrescarlo
    if (currentSelectedPhone) {
      selectLeadChat(currentSelectedPhone, true);
    } else if (list.length > 0) {
      selectLeadChat(list[0].phone);
    }
  }

  // Seleccionar y Renderizar Chat del Lead
  async function selectLeadChat(phone, skipRosterRefresh = false) {
    currentSelectedPhone = phone;
    const splitBody = document.getElementById('agy-leads-split-body');
    if (splitBody) splitBody.classList.add('chat-open');

    const lead = leadsCache.find(l => l.phone === phone);
    const chatContainer = document.getElementById('agy-leads-chat-container');
    if (!chatContainer || !lead) return;

    const isBotActive = lead.botActive !== false;

    chatContainer.innerHTML = `
      <!-- Topbar -->
      <div class="agy-chat-topbar">
        <div class="agy-chat-lead-info">
          <h4>${lead.name} (${lead.phone})</h4>
          <p>Curso: <strong>${lead.course}</strong> • ${isBotActive ? '🟢 El agente responde automáticamente' : '🟡 Modo manual: El bot está en pausa'}</p>
        </div>
        <button class="agy-control-toggle-btn ${isBotActive ? 'take-over' : 'resume-bot'}" id="agy-toggle-bot-btn">
          ${isBotActive ? '👤 Tomar Control Humano' : '🤖 Reactivar Bot Asesor'}
        </button>
      </div>

      <!-- Messages -->
      <div class="agy-chat-messages" id="agy-chat-messages-scroll">
        <!-- Render dinámico -->
      </div>

      <!-- Input Bar -->
      <div class="agy-chat-input-area">
        <input type="text" class="agy-chat-input" id="agy-human-input" placeholder="Escribe un mensaje de WhatsApp para ${lead.name}..." />
        <button class="agy-send-btn" id="agy-send-human-btn">Enviar</button>
      </div>
    `;

    // Render mensajes mock o reales
    renderMessages(lead);

    // Botón Toggle Control Humano / Bot
    document.getElementById('agy-toggle-bot-btn')?.addEventListener('click', async () => {
      try {
        await fetch(`/api/v1/inbox/leads/${phone}/toggle-bot`, { method: 'POST' });
      } catch (e) {}
      lead.botActive = !lead.botActive;
      selectLeadChat(phone);
      refreshLeadsList();
    });

    // Envío manual humano
    const sendBtn = document.getElementById('agy-send-human-btn');
    const inputEl = document.getElementById('agy-human-input');

    const handleSend = async () => {
      const text = inputEl.value.trim();
      if (!text) return;

      inputEl.value = '';
      lead.botActive = false; // pausa bot
      lead.messages = lead.messages || [];
      lead.messages.push({
        id: 'msg_h_' + Date.now(),
        sender: 'human',
        text: text,
        timestamp: new Date().toISOString()
      });

      renderMessages(lead);

      try {
        await fetch(`/api/v1/inbox/leads/${phone}/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, operatorName: 'Asesor ISED' })
        });
      } catch (e) {}

      refreshLeadsList();
    };

    sendBtn?.addEventListener('click', handleSend);
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSend();
    });
  }

  function renderMessages(lead) {
    const scroll = document.getElementById('agy-chat-messages-scroll');
    if (!scroll) return;

    const msgs = lead.messages || [];
    scroll.innerHTML = msgs.map(m => {
      let bubbleClass = 'lead';
      let senderLabel = '👤 Alumno';
      if (m.sender === 'bot' || m.sender === 'bot_template') {
        bubbleClass = 'bot';
        senderLabel = '🤖 Asesora IA (ISED)';
      } else if (m.sender === 'human') {
        bubbleClass = 'human';
        senderLabel = '👤 Laura (Asesora Humana)';
      }

      const time = new Date(m.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      return `
        <div class="agy-msg-bubble ${bubbleClass}">
          <div style="font-size:11px; font-weight:700; margin-bottom:4px; opacity:0.8;">${senderLabel}</div>
          <div>${m.text}</div>
          <div class="agy-msg-meta">${time}</div>
        </div>
      `;
    }).join('');

    scroll.scrollTop = scroll.scrollHeight;
  }

  // 5. Inyectar Botón en Header de Agentitos
  function injectLeadsHeaderButton() {
    if (document.getElementById('agy-leads-header-btn')) return;

    // Buscar header
    const guideBtn = document.getElementById('agy-agent-guide-btn');
    const taskBtn = document.getElementById('agy-task-board-toggle-btn');
    const targetParent = guideBtn?.parentNode || taskBtn?.parentNode;

    if (!targetParent) return;

    const btn = document.createElement('button');
    btn.id = 'agy-leads-header-btn';
    btn.type = 'button';
    btn.title = 'Bandeja de Leads y WhatsApp en Vivo';
    btn.innerHTML = `
      <span>💬</span>
      <span class="label">Leads WhatsApp</span>
      <span class="badge" id="agy-leads-badge-count">2</span>
    `;

    btn.addEventListener('click', openLeadsInboxModal);

    // Insertar junto al botón de tareas o guía
    if (taskBtn) {
      taskBtn.parentNode.insertBefore(btn, taskBtn.nextSibling);
    } else {
      targetParent.appendChild(btn);
    }
  }

  // Inicializar en ciclo
  setInterval(injectLeadsHeaderButton, 1000);
})();
