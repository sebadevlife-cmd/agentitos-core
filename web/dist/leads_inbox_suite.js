/* ==========================================================
   AGENTITOS LIVE LEADS & WHATSAPP INBOX SUITE
   Modal split-screen, responsive, interactivo y con control
   humano (HITL) para conversaciones de WhatsApp.
   ========================================================== */

(function() {
  'use strict';

  let currentSelectedPhone = null;
  let leadsCache = [];
  let pollInterval = null;
  let searchQuery = '';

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
        user-select: none !important;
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
        background: rgba(8, 10, 15, 0.85) !important;
        backdrop-filter: blur(12px) !important;
        -webkit-backdrop-filter: blur(12px) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 16px !important;
        animation: agyLeadsFade 0.2s ease-out !important;
      }
      @keyframes agyLeadsFade {
        from { opacity: 0; transform: scale(0.98); }
        to { opacity: 1; transform: scale(1); }
      }

      /* Modal Dialog */
      .agy-leads-dialog {
        background: #0f121a !important;
        border: 1px solid rgba(255, 255, 255, 0.14) !important;
        border-radius: 20px !important;
        width: min(96vw, 1080px) !important;
        height: min(90vh, 780px) !important;
        display: flex !important;
        flex-direction: column !important;
        box-shadow: 0 30px 80px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06) !important;
        overflow: hidden !important;
        color: #e2e8f0 !important;
        font-family: inherit !important;
      }

      /* Header */
      .agy-leads-header {
        padding: 14px 22px !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        background: rgba(255, 255, 255, 0.02) !important;
      }
      .agy-leads-header h3 {
        margin: 0 !important;
        font-size: 16px !important;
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
        width: 32px !important;
        height: 32px !important;
        border-radius: 50% !important;
        cursor: pointer !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 15px !important;
        transition: all 0.15s ease !important;
      }
      .agy-leads-close-btn:hover {
        background: rgba(239, 68, 68, 0.2) !important;
        border-color: rgba(239, 68, 68, 0.4) !important;
        color: #ef4444 !important;
      }

      /* Split Body */
      .agy-leads-body {
        display: flex !important;
        flex: 1 1 auto !important;
        min-height: 0 !important;
        position: relative !important;
      }

      /* Sidebar (Left Column) */
      .agy-leads-sidebar {
        width: 350px !important;
        min-width: 280px !important;
        border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
        display: flex !important;
        flex-direction: column !important;
        background: rgba(0, 0, 0, 0.22) !important;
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
        transition: border-color 0.15s ease !important;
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
        gap: 6px !important;
      }
      .agy-lead-name {
        font-weight: 600 !important;
        font-size: 13.5px !important;
        color: #ffffff !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      .agy-lead-course {
        font-size: 11.5px !important;
        color: #38bdf8 !important;
        margin-bottom: 4px !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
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
        white-space: nowrap !important;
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
        min-width: 0 !important;
      }
      .agy-chat-topbar {
        padding: 12px 18px !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        background: rgba(255, 255, 255, 0.02) !important;
        gap: 10px !important;
      }
      .agy-chat-topbar-left {
        display: flex !important;
        align-items: center !important;
        gap: 10px !important;
        min-width: 0 !important;
      }
      .agy-chat-back-btn {
        display: none !important;
        align-items: center !important;
        justify-content: center !important;
        background: rgba(255, 255, 255, 0.08) !important;
        border: 1px solid rgba(255, 255, 255, 0.15) !important;
        color: #ffffff !important;
        border-radius: 8px !important;
        padding: 6px 10px !important;
        font-size: 12px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
      }
      .agy-chat-lead-info {
        min-width: 0 !important;
      }
      .agy-chat-lead-info h4 {
        margin: 0 0 2px 0 !important;
        font-size: 14.5px !important;
        font-weight: 700 !important;
        color: #ffffff !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      .agy-chat-lead-info p {
        margin: 0 !important;
        font-size: 11.5px !important;
        color: #94a3b8 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }

      /* Control Toggle Button */
      .agy-chat-actions {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        flex-shrink: 0 !important;
      }
      .agy-control-toggle-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 6px 13px !important;
        border-radius: 9px !important;
        font-size: 11.5px !important;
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
        background: rgba(245, 158, 11, 0.28) !important;
      }
      .agy-control-toggle-btn.resume-bot {
        background: rgba(37, 211, 102, 0.15) !important;
        border: 1px solid #25d366 !important;
        color: #25d366 !important;
      }
      .agy-control-toggle-btn.resume-bot:hover {
        background: rgba(37, 211, 102, 0.28) !important;
      }

      /* Simulation helper button */
      .agy-sim-lead-btn {
        background: rgba(255, 255, 255, 0.05) !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        color: #94a3b8 !important;
        padding: 6px 10px !important;
        border-radius: 9px !important;
        font-size: 11px !important;
        cursor: pointer !important;
        transition: all 0.15s ease !important;
      }
      .agy-sim-lead-btn:hover {
        background: rgba(56, 189, 248, 0.15) !important;
        border-color: #38bdf8 !important;
        color: #38bdf8 !important;
      }

      /* Chat Messages Scroll */
      .agy-chat-messages {
        flex: 1 1 auto !important;
        overflow-y: auto !important;
        padding: 18px !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 12px !important;
      }
      .agy-msg-bubble {
        max-width: 82% !important;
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
        border: 1px solid rgba(255, 255, 255, 0.08) !important;
      }
      .agy-msg-bubble.bot {
        align-self: flex-end !important;
        background: #0d3826 !important;
        color: #ffffff !important;
        border-bottom-right-radius: 4px !important;
        border: 1px solid rgba(37, 211, 102, 0.35) !important;
      }
      .agy-msg-bubble.human {
        align-self: flex-end !important;
        background: #3b280b !important;
        color: #ffffff !important;
        border-bottom-right-radius: 4px !important;
        border: 1px solid rgba(245, 158, 11, 0.4) !important;
      }
      .agy-msg-meta {
        font-size: 10px !important;
        margin-top: 4px !important;
        opacity: 0.7 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-end !important;
        gap: 4px !important;
      }

      /* Chat Input Bar */
      .agy-chat-input-area {
        padding: 12px 16px !important;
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
        white-space: nowrap !important;
      }
      .agy-send-btn:hover {
        background: #22c55e !important;
        transform: translateY(-1px) !important;
      }

      /* Mobile Navigation Rules */
      @media (max-width: 768px) {
        .agy-leads-dialog {
          width: 100vw !important;
          height: 100vh !important;
          border-radius: 0 !important;
          border: none !important;
        }
        .agy-leads-sidebar {
          width: 100% !important;
          border-right: none !important;
        }
        .agy-leads-chat {
          display: none !important;
        }
        .agy-leads-body.chat-open .agy-leads-sidebar {
          display: none !important;
        }
        .agy-leads-body.chat-open .agy-leads-chat {
          display: flex !important;
          width: 100% !important;
        }
        .agy-chat-back-btn {
          display: inline-flex !important;
        }
        .agy-chat-actions {
          gap: 4px !important;
        }
        .agy-control-toggle-btn {
          padding: 5px 9px !important;
          font-size: 11px !important;
        }
        .agy-sim-lead-btn {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // Fetch Leads API con soporte offline/mock
  async function fetchLeadsData() {
    try {
      const res = await fetch('/api/v1/inbox/leads');
      if (res.ok) {
        const json = await res.json();
        if (json.leads && json.leads.length > 0) {
          leadsCache = json.leads;
          return leadsCache;
        }
      }
    } catch (e) {}

    // Fallback inicial con leads de demostración
    if (leadsCache.length === 0) {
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
          messageCount: 3,
          messages: [
            { id: 'm1', sender: 'bot_template', text: '[Plantilla: Bienvenida] ¡Hola Elena! Gracias por contactar con ISED sobre el curso de Técnico en Veterinaria. ¿Prefieres resolver tus dudas por WhatsApp o te llamamos?', timestamp: new Date(Date.now() - 3600000).toISOString() },
            { id: 'm2', sender: 'lead', text: 'Hola! Me gustaría saber si el curso incluye prácticas en clínicas y si se puede pagar a plazos.', timestamp: new Date(Date.now() - 2500000).toISOString() },
            { id: 'm3', sender: 'bot', text: '¡Hola Elena! Por supuesto, en ISED cuentas con hasta 300 horas de prácticas garantizadas en clínicas veterinarias colaboradoras de tu zona, y disponemos de financiación sin intereses en hasta 12 cuotas.', timestamp: new Date(Date.now() - 1000000).toISOString() }
          ]
        },
        {
          id: 'lead_02',
          phone: '34698765432',
          name: 'Carlos Navarro',
          course: 'Quiromasaje y Terapias Manuales',
          status: 'bot_paused',
          botActive: false,
          lastMessage: 'Hola Carlos, soy Laura de admisiones. Sí, disponemos de pago fraccionado.',
          lastMessageTime: new Date(Date.now() - 7200000).toISOString(),
          messageCount: 3,
          messages: [
            { id: 'm1', sender: 'bot_template', text: '[Plantilla: Bienvenida] ¡Hola Carlos! Bienvenido a ISED. ¿En qué horario te viene mejor hablar sobre Quiromasaje?', timestamp: new Date(Date.now() - 14000000).toISOString() },
            { id: 'm2', sender: 'lead', text: 'Buenas tardes. Trabajo por las mañanas, ¿hay grupos de tardes o fines de semana en Madrid?', timestamp: new Date(Date.now() - 10000000).toISOString() },
            { id: 'm3', sender: 'human', operator: 'Laura (Admisiones)', text: 'Hola Carlos, soy Laura de admisiones. ¡Claro que sí! En nuestro campus de Madrid abrimos convocatoria especial los sábados por la mañana y tardes entre semana.', timestamp: new Date(Date.now() - 7200000).toISOString() }
          ]
        }
      ];
    }
    return leadsCache;
  }

  // Cargar conversación completa de un lead específico
  async function fetchLeadConversation(phone) {
    try {
      const res = await fetch(`/api/v1/inbox/leads/${phone}/messages`);
      if (res.ok) {
        const json = await res.json();
        if (json.lead) {
          const idx = leadsCache.findIndex(l => l.phone === phone);
          if (idx >= 0) {
            leadsCache[idx] = { ...leadsCache[idx], ...json.lead };
          } else {
            leadsCache.push(json.lead);
          }
          return json.lead;
        }
      }
    } catch (e) {}

    return leadsCache.find(l => l.phone === phone);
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
            <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#25d366; box-shadow:0 0 10px #25d366;"></span>
            <span>Bandeja Live Leads & WhatsApp (ISED)</span>
          </h3>
          <button class="agy-leads-close-btn" id="agy-leads-close-x" title="Cerrar">✕</button>
        </div>

        <!-- Body -->
        <div class="agy-leads-body" id="agy-leads-split-body">
          <!-- Sidebar -->
          <div class="agy-leads-sidebar">
            <div class="agy-leads-search-box">
              <input type="text" class="agy-leads-search-input" id="agy-leads-search" placeholder="🔍 Buscar lead por nombre, curso o teléfono..." />
            </div>
            <div class="agy-leads-list" id="agy-leads-list-container">
              <div style="padding: 20px; text-align: center; color: #64748b; font-size: 13px;">Cargando leads...</div>
            </div>
          </div>

          <!-- Chat Detail -->
          <div class="agy-leads-chat" id="agy-leads-chat-container">
            <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#64748b; gap:8px;">
              <span style="font-size:36px;">💬</span>
              <span style="font-size:14px;">Selecciona un lead para ver la conversación de WhatsApp en vivo</span>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    // Eventos de Cierre
    const closeModal = () => {
      if (pollInterval) clearInterval(pollInterval);
      pollInterval = null;
      backdrop.remove();
    };
    document.getElementById('agy-leads-close-x')?.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    // Filtro de Búsqueda
    const searchInput = document.getElementById('agy-leads-search');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderRosterItems();
    });

    // Iniciar datos y auto-polling
    await refreshLeadsList();

    if (pollInterval) clearInterval(pollInterval);
    pollInterval = setInterval(async () => {
      await refreshLeadsList(true); // background silent poll
    }, 4000);
  }

  // Refrescar lista de leads
  async function refreshLeadsList(silent = false) {
    await fetchLeadsData();
    renderRosterItems();

    // Actualizar badge en header
    const badge = document.getElementById('agy-leads-badge-count');
    if (badge) {
      badge.textContent = leadsCache.length;
    }

    // Si hay un lead seleccionado, refrescar sus mensajes en segundo plano
    if (currentSelectedPhone) {
      const activeLead = await fetchLeadConversation(currentSelectedPhone);
      if (activeLead) {
        renderMessages(activeLead);
      }
    } else if (!silent && leadsCache.length > 0) {
      // Auto-seleccionar primer lead en desktop
      if (window.innerWidth > 768) {
        selectLeadChat(leadsCache[0].phone);
      }
    }
  }

  // Renderizar items del roster filtrados
  function renderRosterItems() {
    const container = document.getElementById('agy-leads-list-container');
    if (!container) return;

    const filtered = leadsCache.filter(l => {
      if (!searchQuery) return true;
      const name = (l.name || '').toLowerCase();
      const phone = (l.phone || '').toLowerCase();
      const course = (l.course || '').toLowerCase();
      return name.includes(searchQuery) || phone.includes(searchQuery) || course.includes(searchQuery);
    });

    if (filtered.length === 0) {
      container.innerHTML = `<div style="padding: 24px; text-align:center; color:#64748b; font-size:13px;">${searchQuery ? 'No hay leads que coincidan con la búsqueda.' : 'No hay leads registrados aún.'}</div>`;
      return;
    }

    container.innerHTML = filtered.map(l => {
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
  }

  // Seleccionar y Renderizar Chat del Lead
  async function selectLeadChat(phone) {
    currentSelectedPhone = phone;

    const splitBody = document.getElementById('agy-leads-split-body');
    if (splitBody) splitBody.classList.add('chat-open');

    // Actualizar clase activa en roster
    document.querySelectorAll('.agy-lead-item').forEach(el => {
      if (el.getAttribute('data-phone') === phone) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });

    const lead = await fetchLeadConversation(phone);
    const chatContainer = document.getElementById('agy-leads-chat-container');
    if (!chatContainer || !lead) return;

    const isBotActive = lead.botActive !== false;

    chatContainer.innerHTML = `
      <!-- Topbar -->
      <div class="agy-chat-topbar">
        <div class="agy-chat-topbar-left">
          <button class="agy-chat-back-btn" id="agy-chat-back-mobile-btn">← Volver</button>
          <div class="agy-chat-lead-info">
            <h4>${lead.name} (${lead.phone})</h4>
            <p>Curso: <strong>${lead.course}</strong> • <span id="agy-bot-status-desc">${isBotActive ? '🟢 El agente responde automáticamente' : '🟡 Modo manual: El bot está en pausa'}</span></p>
          </div>
        </div>
        <div class="agy-chat-actions">
          <button class="agy-sim-lead-btn" id="agy-sim-lead-action" title="Simular que el alumno responde por WhatsApp">⚡ Simular Alumno</button>
          <button class="agy-control-toggle-btn ${isBotActive ? 'take-over' : 'resume-bot'}" id="agy-toggle-bot-btn">
            ${isBotActive ? '👤 Tomar Control Humano' : '🤖 Reactivar Bot Asesor'}
          </button>
        </div>
      </div>

      <!-- Messages -->
      <div class="agy-chat-messages" id="agy-chat-messages-scroll">
        <!-- Render dinámico -->
      </div>

      <!-- Input Bar -->
      <div class="agy-chat-input-area">
        <input type="text" class="agy-chat-input" id="agy-human-input" placeholder="Escribe un mensaje de WhatsApp para ${lead.name}..." autocomplete="off" />
        <button class="agy-send-btn" id="agy-send-human-btn">Enviar WhatsApp</button>
      </div>
    `;

    // Render mensajes
    renderMessages(lead, true);

    // Botón Volver en Móvil
    document.getElementById('agy-chat-back-mobile-btn')?.addEventListener('click', () => {
      splitBody?.classList.remove('chat-open');
    });

    // Botón Toggle Control Humano / Bot
    document.getElementById('agy-toggle-bot-btn')?.addEventListener('click', async () => {
      try {
        await fetch(`/api/v1/inbox/leads/${phone}/toggle-bot`, { method: 'POST' });
      } catch (e) {}
      lead.botActive = !lead.botActive;
      selectLeadChat(phone);
      renderRosterItems();
    });

    // Simular respuesta del lead (para pruebas)
    document.getElementById('agy-sim-lead-action')?.addEventListener('click', async () => {
      const demoQuestions = [
        '¿El título tiene validez oficial o acreditación en toda España?',
        '¿Qué salidas laborales tiene este curso al terminar?',
        '¿Tienen opción de pago fraccionado en 6 o 12 cuotas?',
        'Me interesa muchísimo matricularme, ¿cómo podemos formalizar la plaza?'
      ];
      const randomText = demoQuestions[Math.floor(Math.random() * demoQuestions.length)];

      try {
        const res = await fetch(`/api/v1/inbox/leads/${phone}/simulate-lead`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: randomText })
        });
        if (res.ok) {
          const fresh = await fetchLeadConversation(phone);
          renderMessages(fresh, true);
          renderRosterItems();
          return;
        }
      } catch (e) {}

      // Fallback local mock simulation
      lead.messages = lead.messages || [];
      lead.messages.push({
        id: 'msg_sim_' + Date.now(),
        sender: 'lead',
        text: randomText,
        timestamp: new Date().toISOString()
      });
      renderMessages(lead, true);
      renderRosterItems();
    });

    // Envío manual humano
    const sendBtn = document.getElementById('agy-send-human-btn');
    const inputEl = document.getElementById('agy-human-input');

    const handleSend = async () => {
      const text = inputEl.value.trim();
      if (!text) return;

      inputEl.value = '';
      lead.botActive = false; // Pausa el bot automáticamente al tomar control manual
      lead.messages = lead.messages || [];
      lead.messages.push({
        id: 'msg_h_' + Date.now(),
        sender: 'human',
        operator: 'Laura (Asesora)',
        text: text,
        timestamp: new Date().toISOString()
      });

      renderMessages(lead, true);
      renderRosterItems();

      // Enviar a la API del Gateway
      try {
        await fetch(`/api/v1/inbox/leads/${phone}/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, operatorName: 'Laura (Asesora ISED)' })
        });
      } catch (e) {}

      // Actualizar botón de toggle en la interfaz
      const toggleBtn = document.getElementById('agy-toggle-bot-btn');
      if (toggleBtn) {
        toggleBtn.className = 'agy-control-toggle-btn resume-bot';
        toggleBtn.textContent = '🤖 Reactivar Bot Asesor';
      }
      const desc = document.getElementById('agy-bot-status-desc');
      if (desc) {
        desc.textContent = '🟡 Modo manual: El bot está en pausa';
      }
    };

    sendBtn?.addEventListener('click', handleSend);
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSend();
    });
  }

  function formatBubbleText(raw) {
    if (!raw) return '';
    let text = String(raw)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    // Bold **text**
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // Italic *text*
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Bullet points: lines starting with * or -
    text = text.replace(/^[*-]\s+(.+)$/gm, '• $1');
    // Newlines
    text = text.replace(/\n/g, '<br/>');
    return text;
  }

  // Renderizar burbujas de mensaje
  function renderMessages(lead, shouldScroll = false) {
    const scroll = document.getElementById('agy-chat-messages-scroll');
    if (!scroll) return;

    const msgs = lead.messages || [];
    if (msgs.length === 0) {
      scroll.innerHTML = '<div style="padding:20px; text-align:center; color:#64748b; font-size:13px;">No hay mensajes registrados aún.</div>';
      return;
    }

    const html = msgs.map(m => {
      let bubbleClass = 'lead';
      let senderLabel = '👤 Alumno';
      if (m.sender === 'bot' || m.sender === 'bot_template') {
        bubbleClass = 'bot';
        senderLabel = '🤖 Asesora IA (ISED)';
      } else if (m.sender === 'human') {
        bubbleClass = 'human';
        senderLabel = `👤 ${m.operator || 'Laura (Asesora Humana)'}`;
      }

      const time = new Date(m.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      return `
        <div class="agy-msg-bubble ${bubbleClass}">
          <div style="font-size:10.5px; font-weight:700; margin-bottom:4px; opacity:0.85;">${senderLabel}</div>
          <div>${formatBubbleText(m.text)}</div>
          <div class="agy-msg-meta">
            <span>${time}</span>
            ${m.sender !== 'lead' ? '<span>✓✓</span>' : ''}
          </div>
        </div>
      `;
    }).join('');

    // Comprobar si hubo cambios antes de re-escribir DOM para no perder foco
    if (scroll.innerHTML !== html) {
      scroll.innerHTML = html;
      if (shouldScroll) {
        scroll.scrollTop = scroll.scrollHeight;
      }
    }
  }

  // Inyectar Botón en Header de Agentitos
  function injectLeadsHeaderButton() {
    const taskBtn = document.getElementById('agy-task-board-toggle-btn');
    const guideBtn = document.getElementById('agy-agent-guide-btn');
    const botSettingsTrigger = document.querySelector('[data-testid="bot-settings-trigger"]');
    const anchor = taskBtn || guideBtn || botSettingsTrigger;

    if (!anchor || !anchor.parentElement) return;

    let btn = document.getElementById('agy-leads-header-btn');
    if (btn && btn.isConnected && btn.parentElement === anchor.parentElement) {
      return;
    }

    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'agy-leads-header-btn';
      btn.type = 'button';
      btn.className = 'app-no-drag';
      btn.title = 'Bandeja de Leads y WhatsApp en Vivo (ISED)';
      btn.innerHTML = `
        <span>💬</span>
        <span class="label">Leads WhatsApp</span>
        <span class="badge" id="agy-leads-badge-count">3</span>
      `;

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openLeadsInboxModal();
      });
    }

    if (btn.parentElement !== anchor.parentElement || btn.previousElementSibling !== anchor) {
      anchor.insertAdjacentElement('afterend', btn);
    }
  }

  // Inicializar observador constante para montar el botón
  setInterval(injectLeadsHeaderButton, 1000);
})();
