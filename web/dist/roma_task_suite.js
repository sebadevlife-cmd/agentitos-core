// ==============================================================================
// AGENTITOS CORE BETA: ROMA TASK PANEL & GROK LIVE SHIMMER STATUS ENGINE (vBeta6)
// ==============================================================================

(function() {
  'use strict';

  // 0. Sustituir marca Rakazo y textos en pantallas de autenticación
  function fixAuthBranding() {
    const p = window.location.pathname;
    const isAuth = p.includes('sign-in') || p.includes('sign-up') || p.includes('login') || p.includes('register');

    const headings = document.querySelectorAll('h1, h2, h3, [class*="text-2xl"], [class*="font-semibold"], [class*="font-bold"], p, span');
    headings.forEach(h => {
      if (h.childNodes.length === 1 && h.childNodes[0].nodeType === 3) {
        const text = (h.textContent || '').trim();
        if (text === 'Inicia sesión en Rakazo' || text === 'Sign in to Rakazo' || text === 'Inicia sesión en Agentitos') {
          h.textContent = 'Hand off tasks to your little agents';
        } else if (text === 'Crea tu Rakazo' || text === 'Create your Rakazo') {
          h.textContent = 'Meet your AI Team';
        }
      }
    });

    if (isAuth) {
      const drawer = document.getElementById('agy-roma-task-drawer');
      if (drawer) drawer.style.display = 'none';
      const opBar = document.getElementById('agy-live-operation-bar');
      if (opBar) opBar.style.display = 'none';
      return true;
    }
    return false;
  }

  // 1. Inyectar estilos para el Task Panel, Header Grid, Botón CTA y Shimmer Status
  function injectTaskPanelStyles() {
    if (document.getElementById('agy-roma-task-panel-styles')) return;
    const style = document.createElement('style');
    style.id = 'agy-roma-task-panel-styles';
    style.textContent = `
      
      /* Botón Checkbox de Archivar / Completar Tarea */
      .agy-task-check-btn {
        width: 18px;
        height: 18px;
        border-radius: 5px;
        border: 1.5px solid rgba(255, 255, 255, 0.25);
        background: rgba(255, 255, 255, 0.04);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        flex-shrink: 0;
        margin-right: 6px;
        color: transparent;
        font-size: 11px;
        user-select: none;
      }
      .agy-task-check-btn:hover {
        border-color: #10b981;
        background: rgba(16, 185, 129, 0.15);
        color: #10b981;
      }
      .agy-task-card-clickable.agy-task-archived {
        opacity: 0.35 !important;
        transform: scale(0.96) !important;
        text-decoration: line-through !important;
        pointer-events: none !important;
        transition: all 0.4s ease !important;
      }

      /* Distribución del Header en Desktop (> 768px): 4 columnas en 1 sola fila */
      @media (min-width: 769px) {
        header.agy-frosted-chat-header,
        .chat-header,
        [data-testid="chat-header"],
        div:has(> [data-testid="bot-settings-trigger"]) {
          display: grid !important;
          grid-template-columns: 1fr auto auto 1fr !important;
          grid-template-rows: 1fr !important;
          align-items: center !important;
          min-height: 54px !important;
          height: 54px !important;
          gap: 8px !important;
        }
      }

      /* Ocultar el badge del modelo en la cabecera */
      #agy-live-model-badge,
      .agy-live-model-badge {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      /* Botón CTA de Tasks en el Header: Misma altura del agente (~34px), llamativo y accionable */
      #agy-task-board-toggle-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        height: 28px !important;
        padding: 0 10px !important;
        border-radius: 9999px !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        user-select: none !important;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
        z-index: 25 !important;
        white-space: nowrap !important;
        box-sizing: border-box !important;
        vertical-align: middle !important;
        flex: 0 0 auto !important;
        flex-grow: 0 !important;
        flex-shrink: 0 !important;
        width: fit-content !important;
        max-width: fit-content !important;
        margin-left: 8px !important;
      }

      /* Tema Oscuro: Botón Tasks sobrio y premium */
      html:not([data-theme="light"]):not(.light) #agy-task-board-toggle-btn {
        background: rgba(255, 255, 255, 0.04) !important;
        border: 1px solid rgba(255, 255, 255, 0.1) !important;
        color: #e2e8f0 !important;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2) !important;
        backdrop-filter: blur(8px) !important;
      }
      html:not([data-theme="light"]):not(.light) #agy-task-board-toggle-btn:hover {
        background: rgba(255, 255, 255, 0.08) !important;
        border-color: rgba(255, 255, 255, 0.22) !important;
        color: #ffffff !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
        transform: translateY(-1px) !important;
      }

      /* Tema Claro: Botón Tasks */
      html[data-theme="light"] #agy-task-board-toggle-btn {
        background: linear-gradient(135deg, #eff6ff, #dbeafe) !important;
        border: 1px solid #93c5fd !important;
        color: #1e40af !important;
        box-shadow: 0 2px 8px rgba(37, 99, 235, 0.12) !important;
      }
      html[data-theme="light"] #agy-task-board-toggle-btn:hover {
        background: #dbeafe !important;
        border-color: #3b82f6 !important;
        box-shadow: 0 0 12px rgba(37, 99, 235, 0.2) !important;
        transform: translateY(-1px) !important;
      }

      /* Contador sobrio y elegante */
      #agy-task-header-counter {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        border-radius: 9999px;
        background: rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        font-size: 10px;
        font-weight: 600;
      }

      /* Punto de alerta animado */
      .agy-task-urgent-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #ef4444;
        box-shadow: 0 0 6px #ef4444;
        animation: agyPulseDot 1.8s infinite ease-in-out;
      }
      @keyframes agyPulseDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.85); }
      }

      /* Backdrop para cerrar al hacer clic afuera */
      #agy-task-drawer-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        z-index: 65;
        display: none;
        opacity: 0;
        transition: opacity 0.8s ease, backdrop-filter 0.8s ease, -webkit-backdrop-filter 0.8s ease;
      }
      body.agy-task-panel-open #agy-task-drawer-backdrop {
        display: block !important;
        opacity: 1 !important;
      }
      body.agy-task-panel-open #agy-task-drawer-backdrop.agy-blur-settled {
        opacity: 0 !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        pointer-events: none !important;
      }

      /* Panel Lateral Flotante: Dimensiones idénticas al sidebar de agentes */
      #agy-roma-task-drawer {
        position: fixed;
        top: 0;
        bottom: 0;
        left: 0;
        width: 380px;
        max-width: 100vw;
        background: rgba(14, 18, 27, 0.98);
        backdrop-filter: blur(24px);
        -webkit-backdrop-filter: blur(24px);
        border-right: 1px solid rgba(255, 255, 255, 0.1);
        z-index: 70;
        display: none;
        flex-direction: column;
        transform: translateX(-100%);
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 8px 0 32px rgba(0, 0, 0, 0.5);
      }
      html[data-theme="light"] #agy-roma-task-drawer {
        background: rgba(255, 255, 255, 0.98);
        border-right: 1px solid rgba(0, 0, 0, 0.1);
        box-shadow: 8px 0 28px rgba(0, 0, 0, 0.12);
      }
      body.agy-task-panel-open #agy-roma-task-drawer {
        display: flex !important;
        transform: translateX(0) !important;
      }

      /* Tarjeta de Tarea Interactiva */
      .agy-task-card-clickable {
        padding: 11px 13px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        gap: 6px;
        cursor: pointer;
        transition: all 0.18s ease;
        user-select: none;
      }
      .agy-task-card-clickable:hover {
        background: rgba(255, 255, 255, 0.07);
        border-color: rgba(59, 130, 246, 0.45);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        transform: translateY(-1px);
      }
      html[data-theme="light"] .agy-task-card-clickable {
        background: #f8fafc;
        border-color: #e2e8f0;
      }
      html[data-theme="light"] .agy-task-card-clickable:hover {
        background: #f1f5f9;
        border-color: #93c5fd;
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
      }

      /* Botones de acción dentro de las tareas */
      .agy-card-action-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 5px;
        font-size: 10px;
        font-weight: 600;
        cursor: pointer;
        border: none;
        transition: all 0.15s ease;
      }
      .agy-card-action-btn:hover {
        filter: brightness(1.15);
        transform: scale(1.02);
      }

      /* ==========================================================
         GROK-STYLE LIVE BUSINESS OPERATION SHIMMER STATUS BAR
         ========================================================== */
      .agy-live-op-bar {
        display: flex !important;
        align-items: center !important;
        gap: 10px !important;
        padding: 6px 16px !important;
        margin: 0 auto 6px auto !important;
        width: 100% !important;
        max-width: 800px !important;
        box-sizing: border-box !important;
        transition: opacity 0.25s ease, transform 0.25s ease !important;
        user-select: none !important;
        z-index: 30 !important;
        animation: agyOpBarFadeIn 0.22s ease-out !important;
      }

      @keyframes agyOpBarFadeIn {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .agy-live-op-pill {
        display: inline-flex !important;
        align-items: center !important;
        gap: 9px !important;
        background: rgba(15, 23, 42, 0.55) !important;
        border: 1px solid rgba(255, 255, 255, 0.09) !important;
        padding: 5px 14px 5px 10px !important;
        border-radius: 9999px !important;
        backdrop-filter: blur(12px) !important;
        -webkit-backdrop-filter: blur(12px) !important;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2) !important;
      }

      html[data-theme="light"] .agy-live-op-pill {
        background: rgba(241, 245, 249, 0.9) !important;
        border: 1px solid rgba(203, 213, 225, 0.85) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05) !important;
      }

      .agy-live-op-avatar {
        width: 18px !important;
        height: 18px !important;
        border-radius: 50% !important;
        background: #38bdf8 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-shadow: 0 0 6px rgba(56, 189, 248, 0.4) !important;
        flex-shrink: 0 !important;
        animation: agyAvatarPulse 2s infinite ease-in-out !important;
      }

      @keyframes agyAvatarPulse {
        0%, 100% { transform: scale(1); opacity: 1; box-shadow: 0 0 6px rgba(16, 185, 129, 0.6); }
        50% { transform: scale(0.88); opacity: 0.75; box-shadow: 0 0 12px rgba(16, 185, 129, 0.9); }
      }

      /* Animación de barrido de transparencia Shimmer Grok-Style */
      @keyframes agyShimmerSweep {
        0% {
          background-position: 250% 0;
        }
        100% {
          background-position: -250% 0;
        }
      }

      .agy-shimmer-sweep {
        display: inline-block !important;
        background: linear-gradient(
          90deg,
          #475569 0%,
          #64748b 20%,
          #0284c7 40%,
          #0ea5e9 50%,
          #0284c7 60%,
          #64748b 80%,
          #475569 100%
        ) !important;
        background-size: 250% 100% !important;
        -webkit-background-clip: text !important;
        -webkit-text-fill-color: transparent !important;
        background-clip: text !important;
        text-fill-color: transparent !important;
        animation: agyShimmerSweep 2.2s linear infinite !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        letter-spacing: -0.01em !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        transition: opacity 0.2s ease !important;
      }

      html.dark .agy-shimmer-sweep,
      html[data-theme="dark"] .agy-shimmer-sweep {
        display: inline-block !important;
        background: linear-gradient(
          90deg,
          #94a3b8 0%,
          #cbd5e1 20%,
          #38bdf8 40%,
          #ffffff 50%,
          #38bdf8 60%,
          #cbd5e1 80%,
          #94a3b8 100%
        ) !important;
        background-size: 250% 100% !important;
        -webkit-background-clip: text !important;
        -webkit-text-fill-color: transparent !important;
        background-clip: text !important;
        text-fill-color: transparent !important;
        animation: agyShimmerSweep 2.2s linear infinite !important;
      }

      /* Detección Proactiva de Intención */
      .agy-proactive-card {
        margin: 12px 0 6px 0;
        padding: 12px 16px;
        border-radius: 12px;
        background: rgba(15, 23, 42, 0.6);
        border: 1px solid rgba(56, 189, 248, 0.3);
        box-shadow: 0 4px 14px rgba(0,0,0,0.15);
        display: flex;
        flex-direction: column;
        gap: 10px;
        user-select: none;
        animation: agyFadeIn 0.3s ease-out;
      }
      html[data-theme="light"] .agy-proactive-card {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        box-shadow: 0 2px 10px rgba(0,0,0,0.05);
      }
      @keyframes agyFadeIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .agy-proactive-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        border: none;
      }
      .agy-btn-primary {
        background: #2563eb;
        color: #fff;
      }
      .agy-btn-primary:hover {
        background: #1d4ed8;
      }
      .agy-btn-secondary {
        background: rgba(255,255,255,0.08);
        color: inherit;
        border: 1px solid rgba(255,255,255,0.15);
      }
      html[data-theme="light"] .agy-btn-secondary {
        background: #e2e8f0;
        color: #334155;
        border: 1px solid #cbd5e1;
      }
    `;
    document.head.appendChild(style);
  }

  // 2. Sincronizar dimensiones exactas del drawer con el sidebar de agentes
  function syncDrawerWidth() {
    const drawer = document.getElementById('agy-roma-task-drawer');
    if (!drawer) return;
    const sidebar = document.querySelector('[data-testid="bots-sidebar"], [data-sidebar="sidebar"], aside, nav');
    if (sidebar) {
      const w = sidebar.offsetWidth || Math.round(sidebar.getBoundingClientRect().width);
      if (w > 200) {
        drawer.style.width = w + 'px';
        return;
      }
    }
    drawer.style.width = '380px';
  }

  // 3. Inyectar botón de Tasks alineado exactamente en el Header
  let agyBlurTimer = null;
  window.agyStartBlurSettledTimer = function() {
    const bd = document.getElementById('agy-task-drawer-backdrop');
    if (bd) bd.classList.remove('agy-blur-settled');
    if (agyBlurTimer) { clearTimeout(agyBlurTimer); agyBlurTimer = null; }
    if (document.body.classList.contains('agy-task-panel-open')) {
      agyBlurTimer = setTimeout(() => {
        const backdropEl = document.getElementById('agy-task-drawer-backdrop');
        if (backdropEl && document.body.classList.contains('agy-task-panel-open')) {
          backdropEl.classList.add('agy-blur-settled');
        }
      }, 4000);
    }
  };

  function injectTaskBoardToggleButton() {
    const headerTrigger = document.querySelector('[data-testid="bot-settings-trigger"]');
    if (!headerTrigger) return;

    const anchor = headerTrigger;
    let btn = document.getElementById('agy-task-board-toggle-btn');

    // Si ya existe y está conectado al DOM en el mismo contenedor, NO LO TOQUES para evitar parpadeos y cancelación de clics
    if (btn && btn.isConnected && btn.parentElement === anchor.parentElement) {
      return;
    }

    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'agy-task-board-toggle-btn';
      btn.type = 'button';
      btn.className = 'app-no-drag';
      btn.title = 'Abrir Centro de Mando de Tareas';
      btn.innerHTML = `
        <span class="agy-task-urgent-dot"></span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="7" height="7"></rect>
          <rect x="14" y="3" width="7" height="7"></rect>
          <rect x="14" y="14" width="7" height="7"></rect>
          <rect x="3" y="14" width="7" height="7"></rect>
        </svg>
        <span>Tasks</span>
        <span id="agy-task-header-counter">1</span>
      `;

      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        syncDrawerWidth();
        renderTasksListDynamic();
        document.body.classList.toggle('agy-task-panel-open');
        window.agyStartBlurSettledTimer();
      };
    }

    if (btn.parentElement !== anchor.parentElement || btn.previousElementSibling !== anchor) {
      anchor.insertAdjacentElement('afterend', btn);
    }
  }

  // 4. Renderizar el Task Drawer con todas las acciones y tarjetas interactivas
  
  
  // ==============================================================================
  // MOTOR DINÁMICO DE TAREAS Y SEGUIMIENTO EN VIVO (CONTEXTUAL Y ARCHIVABLE)
  // ==============================================================================
  const TASKS_STORAGE_KEY_PREFIX = 'agy_live_tasks_';

  function getTenantKey() {
    const host = window.location.hostname;
    if (host.includes('smartprotection')) return 'smartprotection';
    if (host.includes('ised')) return 'ised';
    return 'agentitos_core';
  }

  function getInitialTasksForTenant(tenantKey) {
    if (tenantKey === 'smartprotection') {
      return [
        {
          id: 'sp_task_1',
          title: 'Auditoría Campaña Search Nov 2025',
          desc: 'Revisión de CPL (23,90€), 1 conv. en Request a Demo y verificación de UTMs.',
          assignee: 'PICHON',
          priority: 'Inmediato',
          status: 'in_progress',
          actionLabel: 'Auditar',
          color: '#38bdf8',
          prompt: 'PICHON, revisa el estado de la campaña Search Nov 2025: audita las palabras negativas, verifica por qué solo registra 1 conversión hoy y confirma si los UTMs están configurados.'
        },
        {
          id: 'sp_task_2',
          title: 'Conciliación CRM & HubSpot',
          desc: 'Cruce de 22 contactos calificados vs registros de Google Ads hoy.',
          assignee: 'HubSpot Agent',
          priority: 'Hoy',
          status: 'in_progress',
          actionLabel: 'Ver Leads',
          color: '#10b981',
          prompt: 'HubSpot Agent, cruza los 22 contactos calificados de hoy con los registros de clics de Google Ads y reporta discrepancias.'
        },
        {
          id: 'sp_task_3',
          title: 'Plan de Mitigación Takedowns',
          desc: 'Análisis de infracciones y falsificaciones en marketplaces.',
          assignee: 'Estratega ABM',
          priority: 'En cola',
          status: 'to_do',
          actionLabel: 'Iniciar',
          color: '#f87171',
          prompt: 'Estratega ABM, presenta el informe de dominios sospechosos detectados y el plan de mitigación semanal.'
        }
      ];
    }

    if (tenantKey === 'ised') {
      return [
        {
          id: 'ised_task_1',
          title: 'Habilitación Formulario Prácticas Alumnos',
          desc: 'Comprobación de progreso en Odoo (ej. caso Emely Paternina al 58%).',
          assignee: 'Prácticas y Docencia',
          priority: 'Inmediato',
          status: 'in_progress',
          actionLabel: 'Revisar',
          color: '#10b981',
          prompt: 'Prácticas y Docencia, comprueba en Odoo por qué a la alumna Emely Johanna Paternina no le aparece el formulario de prácticas habiendo superado el 50% y cómo habilitárselo de inmediato.'
        },
        {
          id: 'ised_task_2',
          title: 'Campaña Matrículas Quiromasaje & Acupuntura',
          desc: 'Revisión de 4 campañas activas con presupuesto de 100€/día y ROAS 4.1-5.2x.',
          assignee: 'Growth & Paid Ads',
          priority: 'Hoy',
          status: 'in_progress',
          actionLabel: 'Ver ROAS',
          color: '#38bdf8',
          prompt: 'Growth & Paid Ads, elabora el informe de rendimiento de las 4 campañas activas de ISED (rehabilitación, quiromasaje y acupuntura) con CPA y ROAS actual.'
        }
      ];
    }

    // Default: Core Agentitos
    return [
      {
        id: 'core_task_1',
        title: 'Despliegue del Catálogo de 11 Pilotos',
        desc: 'Construcción de las 3 capas: /entradas, /referencias, /exportados y /tools/.',
        assignee: 'Soporte & CTO',
        priority: 'Inmediato',
        status: 'in_progress',
        actionLabel: 'Verificar',
        color: '#38bdf8',
        prompt: 'Consultor & Coordinador, informa del estado de implementación de las 3 capas en los 11 agentes del catálogo y el despliegue en el Core.'
      },
      {
        id: 'core_task_2',
        title: 'Pipeline de Captación & Ventas B2B',
        desc: 'Integración determinista Gestor CRM + SDR Outbound con validación MX.',
        assignee: 'CRM & SDR',
        priority: 'Hoy',
        status: 'in_progress',
        actionLabel: 'Ver Avance',
        color: '#10b981',
        prompt: 'Consultor & Coordinador, presenta el resumen operativo del motor de captación y ventas (Gestor CRM + SDR Outbound).'
      },
      {
        id: 'core_task_3',
        title: 'Motor de Marketing & Adquisición',
        desc: 'Estructuración de Growth & Paid Ads + Copywriter & Content Lead.',
        assignee: 'Marketing',
        priority: 'En cola',
        status: 'to_do',
        actionLabel: 'Iniciar',
        color: '#f87171',
        prompt: 'Consultor & Coordinador, revisa las directrices operativas del motor de marketing y adquisición.'
      }
    ];
  }

  function loadTenantTasks() {
    const tKey = getTenantKey();
    const stored = localStorage.getItem(TASKS_STORAGE_KEY_PREFIX + tKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      } catch(e) {}
    }
    const initials = getInitialTasksForTenant(tKey);
    saveTenantTasks(initials);
    return initials;
  }

  const bridgeListeners = [];
  function notifyBridgeListeners() {
    try {
      const tKey = getTenantKey();
      const stored = localStorage.getItem(TASKS_STORAGE_KEY_PREFIX + tKey);
      const currentTasks = stored ? JSON.parse(stored) : [];
      bridgeListeners.forEach(cb => {
        try { cb(currentTasks); } catch(e) { console.error('[TaskBridge] Listener error:', e); }
      });
    } catch(e) {}
  }

  function saveTenantTasks(tasks) {
    const tKey = getTenantKey();
    try {
      localStorage.setItem(TASKS_STORAGE_KEY_PREFIX + tKey, JSON.stringify(tasks));
      notifyBridgeListeners();
    } catch(e) {}
  }

  function completeAndArchiveTask(taskId) {
    const tasks = loadTenantTasks();
    const task = tasks.find(t => t.id === taskId);
    
    let taskTitle = task ? task.title : null;
    let taskAssignee = task ? task.assignee : 'Equipo';

    if (!taskTitle) {
      const cardEl = document.getElementById('card-' + taskId) || document.querySelector(`[data-check-task="${taskId}"]`)?.closest('.agy-task-card-clickable');
      if (cardEl) {
        taskTitle = cardEl.getAttribute('data-task-title') || cardEl.querySelector('[style*="font-weight:600"]')?.textContent?.trim() || taskId;
        taskAssignee = cardEl.getAttribute('data-task-assignee') || 'Equipo';
      }
    }
    if (!taskTitle) taskTitle = 'Tarea ' + taskId;

    // Filtrar la tarea archivada
    const remaining = tasks.filter(t => t.id !== taskId);
    saveTenantTasks(remaining);

    // Notificación concisa al Coordinador: acuse de recibo breve y prioridades pendientes
    const noticePrompt = `Coordinador, he completado y archivado la tarea "${taskTitle}" (Asignada a: ${taskAssignee}). Confirma brevemente la toma de nota y lista en 3-4 líneas las prioridades pendientes, alertando solo si detectas algún bloqueo crítico.`;
    console.log('[TaskCommandCenter] Dispatching completion to coordinator:', noticePrompt);
    window.sendChiefQuickAction(noticePrompt);

    // Re-renderizar el panel y actualizar contador
    renderTasksListDynamic();
  }

  function getTenantTaskConfig() {
    const host = window.location.hostname;
    let tenant = 'agentitos';
    if (host.includes('smartprotection')) tenant = 'smartprotection';
    else if (host.includes('ised')) tenant = 'ised';

    if (tenant === 'smartprotection') {
      return {
        badgeSub: 'Orquestación en Vivo • Smart Staff',
        governance: `
          <div style="padding:11px 16px; background:linear-gradient(135deg, rgba(37,99,235,0.12), rgba(37,99,235,0.04)); border-bottom:1px solid rgba(37,99,235,0.25); display:flex; flex-direction:column; gap:7px; flex-shrink:0;">
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <div style="display:flex; align-items:center; gap:6px; font-size:11.5px; font-weight:700; color:#60a5fa;">
                <span>🛡️</span>
                <span>Protección Activa de Marca</span>
              </div>
              <span style="font-size:9.5px; font-weight:600; padding:1px 6px; border-radius:4px; background:rgba(37,99,235,0.2); color:#93c5fd;">Smart Protection</span>
            </div>
            <div style="font-size:11px; opacity:0.85; line-height:1.4;">
              Monitorización de infracciones en marketplaces y rendimiento de campañas Paid Search.
            </div>
          </div>
        `,
        tasksInProgress: `
          <!-- Task 1: Google Ads -->
          <div class="agy-task-card-clickable" 
               data-task-title="Auditoría de Conversiones Google Ads"
               data-task-assignee="PICHON"
               data-task-status="En curso"
               data-task-priority="Inmediato"
               data-task-prompt="PICHON, audita la campaña 'Search Nov 2025': verifica palabras negativas, CPL real y correspondencia de conversiones con HubSpot.">
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <span style="font-size:12.5px; font-weight:600;">Auditoría de Conversiones Google Ads</span>
              <span style="width:7px; height:7px; border-radius:50%; background:#38bdf8; display:inline-block; box-shadow:0 0 7px #38bdf8;"></span>
            </div>
            <div style="font-size:11px; opacity:0.75; line-height:1.35;">Validación de CPL 23,90€, UTMs y eventos Request a Demo.</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
              <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.75;">
                <span style="padding:1.5px 6px; border-radius:4px; background:rgba(37,99,235,0.22); color:#60a5fa; font-weight:600;">PICHON</span>
                <span>• Inmediato</span>
              </div>
              <button type="button" class="agy-card-action-btn" data-btn-action="verificar" style="background:rgba(56,189,248,0.15); color:#38bdf8; border:1px solid rgba(56,189,248,0.3);">
                Auditar
              </button>
            </div>
          </div>

          <!-- Task 2: Webhooks HubSpot -->
          <div class="agy-task-card-clickable" 
               data-task-title="Conciliación CRM & HubSpot"
               data-task-assignee="HubSpot Agent"
               data-task-status="En curso"
               data-task-priority="Hoy"
               data-task-prompt="HubSpot Agent, reporta el estado de leads sincronizados hoy y su correlación con las conversiones de Google Ads.">
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <span style="font-size:12.5px; font-weight:600;">Conciliación CRM & HubSpot</span>
              <span style="width:7px; height:7px; border-radius:50%; background:#10b981; display:inline-block; box-shadow:0 0 7px #10b981;"></span>
            </div>
            <div style="font-size:11px; opacity:0.75; line-height:1.35;">Cruce de 22 contactos calificados vs atribución Paid Search.</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
              <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.75;">
                <span style="padding:1.5px 6px; border-radius:4px; background:rgba(249,115,22,0.22); color:#fb923c; font-weight:600;">HubSpot</span>
                <span>• Hoy</span>
              </div>
              <button type="button" class="agy-card-action-btn" data-btn-action="roas" style="background:rgba(16,185,129,0.15); color:#34d399; border:1px solid rgba(16,185,129,0.3);">
                Ver Leads
              </button>
            </div>
          </div>
        `,
        tasksToDo: `
          <div class="agy-task-card-clickable" 
               data-task-title="Plan de Mitigación Takedowns"
               data-task-assignee="Estratega ABM"
               data-task-status="Por hacer"
               data-task-priority="En cola"
               data-task-prompt="Estratega ABM, presenta el plan de detección y retirada de dominios fraudulentos de esta semana.">
            <div style="font-size:12.5px; font-weight:600;">Plan de Mitigación Takedowns</div>
            <div style="font-size:11px; opacity:0.7; line-height:1.35;">Análisis de falsificaciones en marketplaces globales.</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
              <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.65;">
                <span style="padding:1.5px 6px; border-radius:4px; background:rgba(239,68,68,0.2); color:#f87171; font-weight:600;">Estratega ABM</span>
                <span>• En cola</span>
              </div>
              <button type="button" class="agy-card-action-btn" data-btn-action="guion" style="background:rgba(239,68,68,0.12); color:#fca5a5; border:1px solid rgba(239,68,68,0.25);">
                Iniciar
              </button>
            </div>
          </div>
        `
      };
    }

    if (tenant === 'ised') {
      return {
        badgeSub: 'Orquestación Académica • ISED Staff',
        governance: `
          <div style="padding:11px 16px; background:linear-gradient(135deg, rgba(16,185,129,0.12), rgba(16,185,129,0.04)); border-bottom:1px solid rgba(16,185,129,0.25); display:flex; flex-direction:column; gap:7px; flex-shrink:0;">
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <div style="display:flex; align-items:center; gap:6px; font-size:11.5px; font-weight:700; color:#34d399;">
                <span>🎓</span>
                <span>Gestión de Cursos y Prácticas</span>
              </div>
              <span style="font-size:9.5px; font-weight:600; padding:1px 6px; border-radius:4px; background:rgba(16,185,129,0.2); color:#a7f3d0;">ISED Formación</span>
            </div>
            <div style="font-size:11px; opacity:0.85; line-height:1.4;">
              Atención a alumnos, control de matrículas y asignación de centros veterinarios y clínicos.
            </div>
          </div>
        `,
        tasksInProgress: `
          <!-- Task 1: Prácticas Alumnos -->
          <div class="agy-task-card-clickable" 
               data-task-title="Habilitación Formulario Prácticas"
               data-task-assignee="Prácticas y Docencia"
               data-task-status="En curso"
               data-task-priority="Inmediato"
               data-task-prompt="Prácticas y Docencia, verifica en Odoo el progreso académico de los alumnos al 50% y autoriza el acceso al formulario de prácticas.">
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <span style="font-size:12.5px; font-weight:600;">Habilitación Formulario Prácticas</span>
              <span style="width:7px; height:7px; border-radius:50%; background:#10b981; display:inline-block; box-shadow:0 0 7px #10b981;"></span>
            </div>
            <div style="font-size:11px; opacity:0.75; line-height:1.35;">Validación de progreso en Odoo (caso Emely Johanna Paternina).</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
              <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.75;">
                <span style="padding:1.5px 6px; border-radius:4px; background:rgba(16,185,129,0.22); color:#34d399; font-weight:600;">Docencia</span>
                <span>• Inmediato</span>
              </div>
              <button type="button" class="agy-card-action-btn" data-btn-action="verificar" style="background:rgba(16,185,129,0.15); color:#34d399; border:1px solid rgba(16,185,129,0.3);">
                Revisar
              </button>
            </div>
          </div>
        `,
        tasksToDo: `
          <div class="agy-task-card-clickable" 
               data-task-title="Campaña Nuevas Matrículas Quiromasaje"
               data-task-assignee="Growth & Paid Ads"
               data-task-status="Por hacer"
               data-task-priority="En cola"
               data-task-prompt="Growth & Paid Ads, revisa el presupuesto y el CPL de la campaña de Quiromasaje y Acupuntura.">
            <div style="font-size:12.5px; font-weight:600;">Campaña Nuevas Matrículas Quiromasaje</div>
            <div style="font-size:11px; opacity:0.7; line-height:1.35;">Revisión de 4 campañas activas y ROAS de 4.1-5.2x.</div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
              <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.65;">
                <span style="padding:1.5px 6px; border-radius:4px; background:rgba(37,99,235,0.2); color:#60a5fa; font-weight:600;">Ads ISED</span>
                <span>• En cola</span>
              </div>
              <button type="button" class="agy-card-action-btn" data-btn-action="guion" style="background:rgba(37,99,235,0.12); color:#93c5fd; border:1px solid rgba(37,99,235,0.25);">
                Iniciar
              </button>
            </div>
          </div>
        `
      };
    }

    // Default: Core Agentitos (Limpio y enfocado 100% en tareas vivas)
    return {
      badgeSub: '',
      governance: '', 
      tasksInProgress: `
        <!-- Task 1: Core -->
        <div class="agy-task-card-clickable" 
             data-task-title="Despliegue del Catálogo Profesional"
             data-task-assignee="Soporte & CTO"
             data-task-status="En curso"
             data-task-priority="Inmediato"
             data-task-prompt="Consultor & Coordinador, informa del estado de implementación de las 3 capas en los 11 agentes del catálogo.">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <span style="font-size:12.5px; font-weight:600;">Despliegue del Catálogo Profesional</span>
            <span style="width:7px; height:7px; border-radius:50%; background:#38bdf8; display:inline-block; box-shadow:0 0 7px #38bdf8;"></span>
          </div>
          <div style="font-size:11px; opacity:0.75; line-height:1.35;">Estructuración de /entradas, /referencias, /exportados y /tools/.</div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
            <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.75;">
              <span style="padding:1.5px 6px; border-radius:4px; background:rgba(99,102,241,0.22); color:#a5b4fc; font-weight:600;">Soporte & CTO</span>
              <span>• Inmediato</span>
            </div>
            <button type="button" class="agy-card-action-btn" data-btn-action="verificar" style="background:rgba(56,189,248,0.15); color:#38bdf8; border:1px solid rgba(56,189,248,0.3);">
              Verificar
            </button>
          </div>
        </div>

        <!-- Task 2: Core -->
        <div class="agy-task-card-clickable" 
             data-task-title="Pipeline de Captación & CRM"
             data-task-assignee="Gestor CRM"
             data-task-status="En curso"
             data-task-priority="Hoy"
             data-task-prompt="Consultor & Coordinador, reporta el avance del binomio Gestor CRM + SDR Outbound en la prospección de cuentas B2B.">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <span style="font-size:12.5px; font-weight:600;">Pipeline de Captación & CRM</span>
            <span style="width:7px; height:7px; border-radius:50%; background:#10b981; display:inline-block; box-shadow:0 0 7px #10b981;"></span>
          </div>
          <div style="font-size:11px; opacity:0.75; line-height:1.35;">Validación de MX y sincronización XML-RPC de leads cualificados.</div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
            <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.75;">
              <span style="padding:1.5px 6px; border-radius:4px; background:rgba(16,185,129,0.22); color:#34d399; font-weight:600;">CRM & SDR</span>
              <span>• Hoy</span>
            </div>
            <button type="button" class="agy-card-action-btn" data-btn-action="roas" style="background:rgba(16,185,129,0.15); color:#34d399; border:1px solid rgba(16,185,129,0.3);">
              Ver Avance
            </button>
          </div>
        </div>
      `,
      tasksToDo: `
        <div class="agy-task-card-clickable" 
             data-task-title="Motor de Marketing & Paid Media"
             data-task-assignee="Growth & Paid Ads"
             data-task-status="Por hacer"
             data-task-priority="En cola"
             data-task-prompt="Consultor & Coordinador, revisa las directrices del motor de adquisición Growth & Paid Ads + Copywriter & Content Lead.">
          <div style="font-size:12.5px; font-weight:600;">Motor de Marketing & Paid Media</div>
          <div style="font-size:11px; opacity:0.7; line-height:1.35;">Diseño de STYLE_SHEET.md de marca y auditoría de ROAS.</div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
            <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.65;">
              <span style="padding:1.5px 6px; border-radius:4px; background:rgba(249,115,22,0.2); color:#fb923c; font-weight:600;">Marketing</span>
              <span>• En cola</span>
            </div>
            <button type="button" class="agy-card-action-btn" data-btn-action="guion" style="background:rgba(249,115,22,0.12); color:#fed7aa; border:1px solid rgba(249,115,22,0.25);">
              Iniciar
            </button>
          </div>
        </div>
      `
    };
  }

  
  function renderTasksListDynamic() {
    const scrollContainer = document.getElementById('agy-tasks-scroll-container');
    if (!scrollContainer) return;

    const tasks = loadTenantTasks();
    const inProgress = tasks.filter(t => t.status === 'in_progress');
    const toDo = tasks.filter(t => t.status === 'to_do');

    // Actualizar contadores en la cabecera del drawer y botón flotante
    const badgeInProgress = document.getElementById('agy-count-in-progress');
    const badgeToDo = document.getElementById('agy-count-to-do');
    const headerCounter = document.getElementById('agy-task-header-counter');

    if (badgeInProgress) badgeInProgress.textContent = String(inProgress.length);
    if (badgeToDo) badgeToDo.textContent = String(toDo.length);
    if (headerCounter) headerCounter.textContent = String(tasks.length);

    function buildCardsHtml(taskList, sectionType) {
      if (taskList.length === 0) {
        return '<div style="font-size:11.5px; opacity:0.5; padding:14px 8px; text-align:center; font-style:italic;">No hay tareas pendientes en esta sección</div>';
      }
      return taskList.map(task => `
        <div class="agy-task-card-clickable" 
             id="card-${task.id}"
             data-task-id="${task.id}"
             data-task-title="${task.title}"
             data-task-assignee="${task.assignee}"
             data-task-prompt="${task.prompt}">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:6px;">
            <div style="display:flex; align-items:center; gap:6px; flex:1; min-width:0;">
              <button type="button" 
                      class="agy-task-check-btn" 
                      title="Marcar como terminada y archivar"
                      data-check-task="${task.id}">
                ✓
              </button>
              <span style="font-size:12.5px; font-weight:600; line-height:1.3; word-break:break-word;">${task.title}</span>
            </div>
            <span style="width:7px; height:7px; border-radius:50%; background:${task.color}; display:inline-block; box-shadow:0 0 7px ${task.color}; flex-shrink:0; margin-top:3px;"></span>
          </div>
          <div style="font-size:11px; opacity:0.75; line-height:1.35; margin:6px 0 6px 24px;">${task.desc}</div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-left:24px;">
            <div style="display:flex; align-items:center; gap:6px; font-size:10px; opacity:0.75;">
              <span style="padding:1.5px 6px; border-radius:4px; background:rgba(255,255,255,0.08); font-weight:600;">${task.assignee}</span>
              <span>• ${task.priority}</span>
            </div>
            ${/(?:growth|marketing|ads|quiromasaje|matr[ií]culas|campaña)/i.test((task.assignee || '') + ' ' + (task.title || '')) ? `
            <div style="display:flex; align-items:center; gap:6px;">
              <button type="button" class="agy-card-colab-btn" data-colab-task="${task.id}" style="background:linear-gradient(135deg, rgba(99,102,241,0.2), rgba(236,72,153,0.2)); color:#c084fc; border:1px solid rgba(192,132,252,0.35); font-size:10px; font-weight:700; border-radius:4px; padding:2px 8px; cursor:pointer;" title="Abrir en Co-Lab Studio IA">🎨 Studio IA</button>
              <button type="button" class="agy-card-action-btn" data-action-for="${task.id}" style="background:rgba(56,189,248,0.15); color:#38bdf8; border:1px solid rgba(56,189,248,0.3);">
                ${task.actionLabel || 'Ver'}
              </button>
            </div>
            ` : `
            <button type="button" class="agy-card-action-btn" data-action-for="${task.id}" style="background:rgba(56,189,248,0.15); color:#38bdf8; border:1px solid rgba(56,189,248,0.3);">
              ${task.actionLabel || 'Ver'}
            </button>
            `}
          </div>
        </div>
      `).join('');
    }

    const inProgressContainer = document.getElementById('agy-in-progress-list');
    const toDoContainer = document.getElementById('agy-to-do-list');

    if (inProgressContainer) inProgressContainer.innerHTML = buildCardsHtml(inProgress, 'in_progress');
    if (toDoContainer) toDoContainer.innerHTML = buildCardsHtml(toDo, 'to_do');
    bindOpenCreateTaskButton();

    // Wire up empty state create button
    scrollContainer.querySelectorAll('.agy-btn-create-task-empty').forEach(b => {
      b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const trigger = document.getElementById('agy-btn-open-create-task-modal');
        if (trigger) trigger.click();
      };
    });

    // Cablear clics de las tarjetas y los checks
    scrollContainer.querySelectorAll('.agy-task-check-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const taskId = btn.getAttribute('data-check-task');
        const card = document.getElementById('card-' + taskId);
        if (card) {
          card.classList.add('agy-task-archived');
          btn.style.borderColor = '#10b981';
          btn.style.background = '#10b981';
          btn.style.color = '#fff';
        }
        setTimeout(() => {
          completeAndArchiveTask(taskId);
        }, 300);
      };
    });

    scrollContainer.querySelectorAll('.agy-task-card-clickable').forEach(card => {
      card.onclick = (e) => {
        if (e.target.closest('.agy-task-check-btn') || e.target.closest('.agy-card-action-btn')) return;
        const prompt = card.getAttribute('data-task-prompt');
        if (prompt) {
          window.sendChiefQuickAction(prompt);
          document.body.classList.remove('agy-task-panel-open');
        }
      };
    });

    scrollContainer.querySelectorAll('.agy-card-colab-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const taskId = btn.getAttribute('data-colab-task');
        const tasks = loadTenantTasks();
        const task = tasks.find(t => t.id === taskId);
        document.body.classList.remove('agy-task-panel-open');
        if (typeof window.agyOpenStudioPanel === 'function') {
          window.agyOpenStudioPanel('video', task ? task.title : 'quiromasaje');
        }
      };
    });

    scrollContainer.querySelectorAll('.agy-card-action-btn[data-action-for]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const card = btn.closest('.agy-task-card-clickable');
        if (card) {
          const prompt = card.getAttribute('data-task-prompt');
          if (prompt) {
            window.sendChiefQuickAction(prompt);
            document.body.classList.remove('agy-task-panel-open');
          }
        }
      };
    });
  }

  
  // ==============================================================================
  // MODAL CREAR UNA TAREA (INSTRUCCIONES DIRECTAS AL COORDINADOR)
  // ==============================================================================
  function injectCreateTaskModal() {
    if (document.getElementById('agy-create-task-modal-root')) return;

    const modalRoot = document.createElement('div');
    modalRoot.id = 'agy-create-task-modal-root';
    modalRoot.style.cssText = `
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 100000;
      align-items: center;
      justify-content: center;
      padding: 16px;
    `;

    modalRoot.innerHTML = `
      <div style="width: 100%; max-width: 520px; background: #11141d; border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 14px; box-shadow: 0 20px 45px rgba(0,0,0,0.6); overflow: hidden; display: flex; flex-direction: column;">
        
        <!-- Cabecera del Modal -->
        <div style="padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; justify-content: space-between; background: rgba(255, 255, 255, 0.02);">
          <div style="display: flex; align-items: center; gap: 9px;">
            <div style="width: 28px; height: 28px; border-radius: 8px; background: linear-gradient(135deg, #a855f7, #6366f1); display: flex; align-items: center; justify-content: center; font-size: 14px;">
              ✨
            </div>
            <div>
              <div style="font-size: 14px; font-weight: 700; color: #ffffff;">Nueva Tarea Operativa</div>
              <div style="font-size: 11px; opacity: 0.65; color: #cbd5e1;">Se transmitirá al Coordinador para clasificarla y asignarla</div>
            </div>
          </div>
          <button type="button" id="agy-close-create-task-modal" style="background: transparent; border: none; color: #94a3b8; font-size: 18px; cursor: pointer; padding: 4px 8px; border-radius: 6px;">
            ✕
          </button>
        </div>

        <!-- Cuerpo del Modal -->
        <div style="padding: 18px 20px; display: flex; flex-direction: column; gap: 14px;">
          <div>
            <label style="display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; margin-bottom: 6px;">
              Título de la Tarea
            </label>
            <input type="text" id="agy-input-task-title" placeholder="Ej: Auditoría de concordancia en campañas de Search" style="width: 100%; padding: 10px 12px; background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 8px; color: #ffffff; font-size: 13px; outline: none; box-sizing: border-box;" />
          </div>

          <div>
            <label style="display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; margin-bottom: 6px;">
              Indicaciones y Criterio de Resolución
            </label>
            <textarea id="agy-input-task-desc" rows="4" placeholder="Describe los requerimientos, objetivo final, fuentes a consultar y entregable esperado..." style="width: 100%; padding: 10px 12px; background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 8px; color: #ffffff; font-size: 12.5px; line-height: 1.45; outline: none; resize: vertical; box-sizing: border-box;"></textarea>
          </div>

          <div style="display: flex; gap: 10px;">
            <div style="flex: 1;">
              <label style="display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; margin-bottom: 6px;">
                Prioridad
              </label>
              <select id="agy-select-task-priority" style="width: 100%; padding: 9px 10px; background: #1a1e29; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 8px; color: #ffffff; font-size: 12.5px; outline: none;">
                <option value="Inmediato">🔴 Inmediato (Crítico)</option>
                <option value="Hoy" selected>🟡 Hoy (Prioritario)</option>
                <option value="En cola">🟢 En cola (Normal)</option>
              </select>
            </div>
            <div style="flex: 1;">
              <label style="display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; margin-bottom: 6px;">
                Agente Sugerido
              </label>
              <select id="agy-select-task-assignee" style="width: 100%; padding: 9px 10px; background: #1a1e29; border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 8px; color: #ffffff; font-size: 12.5px; outline: none;">
                <option value="Coordinador Decide" selected>🤖 Coordinador Decide</option>
                <option value="Gestor CRM">Gestor CRM</option>
                <option value="SDR Outbound">SDR Outbound & Prospección</option>
                <option value="Growth & Paid Ads">Growth & Paid Ads</option>
                <option value="Editor de Vídeo">Editor de Vídeo</option>
                <option value="Copywriter & Content">Copywriter & Content</option>
                <option value="Soporte IT">Soporte IT</option>
                <option value="Software Developer & QA">Software Developer & QA</option>
                <option value="Analista Financiero">Analista Financiero</option>
                <option value="Compras & Long-Tail">Compras & Long-Tail</option>
                <option value="Talento & Screening">Talento & Screening</option>
                <option value="Fiscal & Compliance">Fiscal & Compliance</option>
                <option value="Legal & Contratos">Legal & Contratos</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Footer del Modal -->
        <div style="padding: 14px 20px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: rgba(0, 0, 0, 0.25); display: flex; align-items: center; justify-content: flex-end; gap: 10px;">
          <button type="button" id="agy-btn-cancel-create-task" style="padding: 9px 16px; border-radius: 8px; background: transparent; border: 1px solid rgba(255, 255, 255, 0.15); color: #cbd5e1; font-size: 12px; font-weight: 600; cursor: pointer;">
            Cancelar
          </button>
          <button type="button" id="agy-btn-submit-create-task" style="padding: 9px 20px; border-radius: 8px; background: linear-gradient(135deg, #a855f7, #6366f1); border: none; color: #ffffff; font-size: 12px; font-weight: 700; cursor: pointer; box-shadow: 0 4px 14px rgba(168, 85, 247, 0.4); display: flex; align-items: center; gap: 6px;">
            <span>🚀</span> Crear y Asignar
          </button>
        </div>

      </div>
    `;

    document.body.appendChild(modalRoot);

    // Eventos de cierre
    const closeBtn = document.getElementById('agy-close-create-task-modal');
    const cancelBtn = document.getElementById('agy-btn-cancel-create-task');
    const submitBtn = document.getElementById('agy-btn-submit-create-task');

    const closeModal = () => {
      modalRoot.style.display = 'none';
    };

    if (closeBtn) closeBtn.onclick = closeModal;
    if (cancelBtn) cancelBtn.onclick = closeModal;
    modalRoot.onclick = (e) => {
      if (e.target === modalRoot) closeModal();
    };

    // Evento Crear y Asignar
    if (submitBtn) {
      submitBtn.onclick = () => {
        const titleInput = document.getElementById('agy-input-task-title');
        const descInput = document.getElementById('agy-input-task-desc');
        const prioritySelect = document.getElementById('agy-select-task-priority');
        const assigneeSelect = document.getElementById('agy-select-task-assignee');

        const title = (titleInput?.value || '').trim();
        const desc = (descInput?.value || '').trim();
        const priority = prioritySelect?.value || 'Hoy';
        const assignee = assigneeSelect?.value || 'Coordinador Decide';

        if (!title) {
          alert('Por favor, indica al menos un título para la tarea.');
          if (titleInput) titleInput.focus();
          return;
        }

        // 1. Guardar la nueva tarea en el listado local del tenant
        const tasks = loadTenantTasks();
        const newTask = {
          id: 'custom_task_' + Date.now(),
          title: title,
          desc: desc || 'Instrucción directa del usuario pendiente de planificación.',
          assignee: assignee,
          priority: priority,
          status: 'to_do',
          actionLabel: 'Iniciar',
          color: priority === 'Inmediato' ? '#f43f5e' : (priority === 'Hoy' ? '#eab308' : '#a855f7'),
          prompt: `Coordinador, procedamos con la tarea "${title}". Indicaciones: ${desc || 'Planifica la ejecución y asigna al especialista adecuado.'} (Prioridad: ${priority}, Asignado: ${assignee}).`
        };

        tasks.push(newTask);
        saveTenantTasks(tasks);
        renderTasksListDynamic();
        closeModal();

        // 2. Transmitir inmediatamente la directiva al Consultor & Coordinador
        const promptToCoordinator = `Coordinador, he creado una nueva tarea para el equipo:
- **Título**: ${title}
- **Indicaciones**: ${desc || 'Sin observaciones adicionales.'}
- **Prioridad**: ${priority}
- **Asignado propuesto**: ${assignee}

Por favor, clasifícala formalmente, valida dependencias y coordina con el especialista correspondiente su puesta en marcha.`;

        window.sendChiefQuickAction(promptToCoordinator);
        document.body.classList.remove('agy-task-panel-open');
      };
    }
  }

  function bindOpenCreateTaskButton() {
    const btn = document.getElementById('agy-btn-open-create-task-modal');
    if (!btn) return;
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      injectCreateTaskModal();
      const modal = document.getElementById('agy-create-task-modal-root');
      if (modal) {
        modal.style.display = 'flex';
        const titleInput = document.getElementById('agy-input-task-title');
        if (titleInput) {
          titleInput.value = '';
          titleInput.focus();
        }
        const descInput = document.getElementById('agy-input-task-desc');
        if (descInput) descInput.value = '';
      }
    };
  }

function ensureTaskDrawerRendered() {
    const isApp = window.location.pathname.startsWith('/app');
    if (!isApp) {
      const existing = document.getElementById('agy-roma-task-drawer');
      if (existing) existing.remove();
      const backdrop = document.getElementById('agy-task-drawer-backdrop');
      if (backdrop) backdrop.remove();
      return;
    }

    if (!document.getElementById('agy-task-drawer-backdrop')) {
      const backdrop = document.createElement('div');
      backdrop.id = 'agy-task-drawer-backdrop';
      backdrop.onclick = () => {
        document.body.classList.remove('agy-task-panel-open');
      };
      document.body.appendChild(backdrop);
    }

    if (document.getElementById('agy-roma-task-drawer')) {
      syncDrawerWidth();
      return;
    }

    const tenantCfg = getTenantTaskConfig();
    const drawer = document.createElement('div');
    drawer.id = 'agy-roma-task-drawer';
    drawer.className = 'app-no-drag';
    drawer.innerHTML = `
      <!-- Encabezado del Panel -->
      <div style="height:54px; padding:0 16px; border-bottom:1px solid rgba(255,255,255,0.08); display:flex; align-items:center; justify-content:space-between; flex-shrink:0;">
        <div style="display:flex; align-items:center; gap:9px;">
          <div style="width:26px; height:26px; border-radius:7px; background:linear-gradient(135deg, #2563eb, #1d4ed8); display:flex; align-items:center; justify-content:center; color:#fff; font-size:13px; font-weight:bold; box-shadow:0 0 10px rgba(37,99,235,0.5);">
            📋
          </div>
          <div>
            <div style="font-size:13.5px; font-weight:700; letter-spacing:-0.01em;">Task Command Center</div>
          </div>
        </div>
        <button type="button" id="agy-close-task-drawer" style="background:transparent; border:none; color:inherit; font-size:16px; cursor:pointer; padding:6px 10px; border-radius:6px; opacity:0.75; transition:opacity 0.2s;">
          ✕
        </button>
      </div>

      <!-- Alertas de Decisión y Gobernanza dinámicas por Tenant -->
      ${tenantCfg.governance}

      <!-- Columnas / Lista de Tareas Vivas (DINÁMICAS Y CONTEXTUALES) -->
      <div id="agy-tasks-scroll-container" style="flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:16px;">
        
        <!-- SECCIÓN: EN CURSO -->
        <div>
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; opacity:0.65; margin-bottom:9px; display:flex; align-items:center; justify-content:space-between;">
            <span style="display:flex; align-items:center; gap:5px;">
              <span style="width:6px; height:6px; border-radius:50%; background:#38bdf8;"></span>
              <span>En Curso</span>
            </span>
            <span id="agy-count-in-progress" style="background:rgba(56,189,248,0.2); color:#38bdf8; padding:1px 7px; border-radius:9999px; font-size:10px; font-weight:700;">0</span>
          </div>
          <div id="agy-in-progress-list" style="display:flex; flex-direction:column; gap:9px;"></div>
        </div>

        <!-- SECCIÓN: POR HACER -->
        <div>
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; opacity:0.65; margin-bottom:9px; display:flex; align-items:center; justify-content:space-between;">
            <span style="display:flex; align-items:center; gap:5px;">
              <span style="width:6px; height:6px; border-radius:50%; background:#a855f7;"></span>
              <span>Por Hacer</span>
            </span>
            <div style="display:flex; align-items:center; gap:6px;">
              <button type="button" id="agy-btn-open-create-task-modal" style="background:rgba(168,85,247,0.18); border:1px solid rgba(168,85,247,0.35); color:#d8b4fe; font-size:10px; font-weight:700; padding:2px 8px; border-radius:5px; cursor:pointer; display:flex; align-items:center; gap:4px; transition:all 0.2s;">
                <span>+</span> Crear Tarea
              </button>
              <span id="agy-count-to-do" style="background:rgba(255,255,255,0.1); padding:1px 7px; border-radius:9999px; font-size:10px; font-weight:700;">0</span>
            </div>
          </div>
          <div id="agy-to-do-list" style="display:flex; flex-direction:column; gap:9px;"></div>
        </div>

      </div>

      <!-- SECCIÓN: ACCIÓN RÁPIDA DE ORQUESTACIÓN -->
      <div style="padding:12px 16px; border-top:1px solid rgba(255,255,255,0.08); background:rgba(0,0,0,0.15); flex-shrink:0;">
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; opacity:0.65; margin-bottom:8px;">
          Acción Rápida
        </div>
        <button type="button" id="agy-btn-ask-chief-summary" style="width:100%; display:flex; align-items:center; justify-content:center; gap:7px; padding:10px; font-size:12px; font-weight:700; border-radius:8px; background:linear-gradient(135deg, #2563eb, #1d4ed8); border:none; color:#ffffff; cursor:pointer; box-shadow:0 4px 14px rgba(37,99,235,0.35); transition:all 0.2s;">
          <span>⚡</span> Pedir al Coordinador Resumen Ejecutivo
        </button>
      </div>
    `;

    document.body.appendChild(drawer);
    renderTasksListDynamic();
    syncDrawerWidth();

    // Eventos de botones de cabecera y alertas
    document.getElementById('agy-close-task-drawer').onclick = () => {
      document.body.classList.remove('agy-task-panel-open');
    };

    const discBtn = document.getElementById('agy-btn-action-disconnect');
    if (discBtn) {
      discBtn.onclick = (e) => {
        e.stopPropagation();
        window.sendChiefQuickAction('Coordinador, procede a desconectar y desacoplar la cuenta publicitaria de ISED de este espacio core. Deja registrado que dicha cuenta corresponde exclusivamente al entorno propio de ISED.');
        document.body.classList.remove('agy-task-panel-open');
      };
    }

    const auditBtn = document.getElementById('agy-btn-action-audit');
    if (auditBtn) {
      auditBtn.onclick = (e) => {
        e.stopPropagation();
        window.sendChiefQuickAction('Coordinador, realiza una auditoría ejecutiva de la cuenta publicitaria conectada: analiza campañas, ROAS y confirma dependencias.');
        document.body.classList.remove('agy-task-panel-open');
      };
    }

    const summaryBtn = document.getElementById('agy-btn-ask-chief-summary');
    if (summaryBtn) {
      summaryBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.sendChiefQuickAction('Coordinador, elabora un resumen ejecutivo global del avance de todas las tareas en curso, el estado de los agentes y los hitos prioritarios de la jornada.');
        document.body.classList.remove('agy-task-panel-open');
      };
    }

    // Al hacer clic en cualquier tarjeta de tarea, se envía el contexto completo a Chief
    drawer.querySelectorAll('.agy-task-card-clickable').forEach(card => {
      card.onclick = (e) => {
        if (e.target.closest('.agy-card-action-btn')) return;

        const prompt = card.getAttribute('data-task-prompt');
        if (prompt) {
          window.sendChiefQuickAction(prompt);
          document.body.classList.remove('agy-task-panel-open');
        }
      };
    });

    // Handlers para botones específicos de cada tarjeta
    drawer.querySelectorAll('.agy-card-action-btn[data-btn-action]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const actionType = btn.getAttribute('data-btn-action');
        let p = '';
        if (actionType === 'verificar') {
          p = 'Chief, solicita a Soporte IT la verificación técnica inmediata de sandboxes y latencias de los agentes.';
        } else if (actionType === 'roas') {
          p = 'Chief, solicita al agente de Growth & Ads el desglose detallado de ROAS y métricas por campaña activa.';
        } else if (actionType === 'guion') {
          p = 'Chief, instruye al Productor de Vídeo a comenzar de inmediato la redacción del guion para redes de Agentitos.';
        } else if (actionType === 'copy') {
          p = 'Chief, pide al Copy Lead presentar 3 variantes de titular y propuesta de valor para la landing de Agentitos.';
        }

        if (p) {
          window.sendChiefQuickAction(p);
          document.body.classList.remove('agy-task-panel-open');
        }
      };
    });
  }

  // 5. Actualización periódica en vivo de contadores y estados
  function updateTasksLiveStatus() {
    const counterBadge = document.getElementById('agy-task-header-counter');
    const tasks = loadTenantTasks();
    const totalActive = tasks.length;

    if (counterBadge && counterBadge.textContent !== String(totalActive)) {
      counterBadge.textContent = String(totalActive);
    }

    if (document.body.classList.contains('agy-task-panel-open')) {
      syncDrawerWidth();
    }
  }

  // ==============================================================================
  // 6. GROK-STYLE LIVE BUSINESS OPERATION SHIMMER STATUS ENGINE
  // ==============================================================================
  let currentOpIndex = 0;
  let currentOpSteps = [];
  let opInterval = null;
  let isOpActive = false;
  let opStartTime = 0;
  let lastCapturedPrompt = '';

  function getContextualOperations(promptText, botName) {
    const p = (promptText || '').toLowerCase();
    const b = (botName || '').toLowerCase();

    // 1. Coordinador / Tareas / Orquestación / Resumen Ejecutivo
    if (b.includes('coordinador') || b.includes('consultor') || b.includes('chief') || p.includes('tarea') || p.includes('resumen') || p.includes('seguimiento') || p.includes('hito')) {
      return [
        `Sincronizando seguimiento global del equipo y tareas activas...`,
        `Consultando estado operativo y entregables de cada agente...`,
        `Evaluando prioridades y dependencias estratégicas...`,
        `Consolidando resumen ejecutivo estructurado...`
      ];
    }

    // 2. Ventas, CRM y Prospección B2B
    if (b.includes('crm') || b.includes('sdr') || b.includes('ventas') || p.includes('lead') || p.includes('prospect') || p.includes('pipeline')) {
      return [
        `Analizando registros y oportunidades comerciales...`,
        `Validando parámetros y enriqueciendo contexto de contactos...`,
        `Consultando histórico y trazabilidad de interacciones...`,
        `Estructurando informe comercial y próximos pasos...`
      ];
    }

    // 3. Marketing, Paid Media & Ads
    if (b.includes('growth') || b.includes('ads') || p.includes('campaña') || p.includes('ads') || p.includes('roas') || p.includes('conversion')) {
      return [
        `Consultando rendimiento de campañas y canales de adquisición...`,
        `Analizando métricas de conversión, CPA y retorno de inversión...`,
        `Identificando optimizaciones en segmentación y estructura...`,
        `Consolidando balance estratégico de rendimiento...`
      ];
    }

    // 4. Creativo, Contenido & Vídeo
    if (b.includes('vídeo') || b.includes('video') || b.includes('copy') || p.includes('guion') || p.includes('copy') || p.includes('contenido')) {
      return [
        `Estructurando propuesta conceptual y narrativa de impacto...`,
        `Desarrollando estructura de retención y coherencia visual...`,
        `Redactando variantes de copy y llamadas a la acción...`,
        `Finalizando propuesta creativa para validación...`
      ];
    }

    // 5. Soporte IT, Infraestructura & Código
    if (b.includes('it') || b.includes('soporte') || b.includes('dev') || p.includes('sandbox') || p.includes('servidor') || p.includes('api') || p.includes('código')) {
      return [
        `Auditando estado y telemetría de servicios...`,
        `Verificando configuraciones, registros y dependencias...`,
        `Comprobando integridad técnica y parámetros de entorno...`,
        `Generando diagnóstico técnico y propuesta de resolución...`
      ];
    }

    // 6. Genérico agnóstico empresarial
    return [
      `Analizando requerimiento y contexto operativo...`,
      `Consultando bases de conocimiento y registros activos...`,
      `Validando parámetros y procesando la solución...`,
      `Formateando respuesta ejecutiva estructurada...`
    ];
  }

  function startLiveOperationShimmer(promptText) {
    if (promptText) lastCapturedPrompt = promptText;
    isOpActive = true;
    opStartTime = Date.now();

    const initialAction = detectRealLiveBusinessAction() || 'Procesando...';
    renderLiveOperationBar(initialAction);

    // Dynamic fast polling so changes in bot streaming text or verbs reflect within 250ms
    if (opInterval) clearInterval(opInterval);
    opInterval = setInterval(() => {
      if (!isOpActive) {
        clearInterval(opInterval);
        return;
      }
      const currentAction = detectRealLiveBusinessAction();
      if (currentAction) {
        const textEl = document.getElementById('agy-live-op-text');
        if (textEl && textEl.textContent !== currentAction) {
          updateLiveOperationText(currentAction);
        }
      }
    }, 250);
  }

  function stopLiveOperationShimmer() {
    if (!isOpActive) return;
    isOpActive = false;
    if (opInterval) {
      clearInterval(opInterval);
      opInterval = null;
    }

    const bar = document.getElementById('agy-live-operation-bar');
    if (!bar) return;

    const textEl = document.getElementById('agy-live-op-text');
    if (textEl) {
      textEl.textContent = '✓ Operación completada';
      textEl.style.color = '#10b981';
      textEl.classList.remove('agy-shimmer-sweep');
    }
    const avatar = bar.querySelector('.agy-live-op-avatar');
    if (avatar) {
      avatar.style.background = '#10b981';
      avatar.style.boxShadow = '0 0 10px #10b981';
    }

    setTimeout(() => {
      bar.style.opacity = '0';
      bar.style.transform = 'translateY(6px)';
      setTimeout(() => {
        if (bar && bar.parentNode) bar.remove();
      }, 300);
    }, 500);
  }

  function renderLiveOperationBar(initialText) {
    let bar = document.getElementById('agy-live-operation-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'agy-live-operation-bar';
      bar.className = 'agy-live-op-bar app-no-drag';
      bar.innerHTML = `
        <div class="agy-live-op-pill">
          <span class="agy-live-op-avatar"></span>
          <span id="agy-live-op-text" class="agy-shimmer-sweep">${initialText}</span>
        </div>
      `;

      const composer = document.querySelector('[data-testid="composer-bar"]') || 
                       document.querySelector('form:has(textarea)') || 
                       document.querySelector('textarea')?.closest('form') ||
                       document.querySelector('textarea')?.parentElement;

      if (composer) {
        composer.insertAdjacentElement('beforebegin', bar);
      } else {
        const transcript = document.querySelector('[data-testid="transcript"]');
        if (transcript) transcript.appendChild(bar);
      }
    } else {
      updateLiveOperationText(initialText);
      bar.style.display = 'flex';
      bar.style.opacity = '1';
      bar.style.transform = 'translateY(0)';
      const textEl = document.getElementById('agy-live-op-text');
      if (textEl && !textEl.classList.contains('agy-shimmer-sweep')) {
        textEl.classList.add('agy-shimmer-sweep');
        textEl.style.color = '';
      }
    }
  }

  function updateLiveOperationText(newText) {
    const textEl = document.getElementById('agy-live-op-text');
    if (!textEl) return;
    textEl.style.opacity = '0.35';
    setTimeout(() => {
      textEl.textContent = newText;
      textEl.style.opacity = '1';
    }, 180);
  }

  // Interceptar envíos de mensaje del usuario para activar instantáneamente la barra Shimmer
  function attachComposerListeners() {
    const textarea = document.querySelector('textarea[name="chat-message"], textarea');
    if (textarea && !textarea.dataset.hasShimmerListener) {
      textarea.dataset.hasShimmerListener = 'true';

      textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          const val = textarea.value.trim();
          if (val) {
            startLiveOperationShimmer(val);
          }
        }
      }, true);
    }

    const sendBtn = document.querySelector('button[type="submit"], button[aria-label*="Enviar" i], button[aria-label*="Send" i], [data-testid="composer-send-button"]');
    if (sendBtn && !sendBtn.dataset.hasShimmerListener) {
      sendBtn.dataset.hasShimmerListener = 'true';
      sendBtn.addEventListener('click', () => {
        const ta = document.querySelector('textarea[name="chat-message"], textarea');
        const val = ta ? ta.value.trim() : '';
        if (val) {
          startLiveOperationShimmer(val);
        }
      }, true);
    }

    // Si el usuario enfoca o escribe en el textarea después de haber finalizado una respuesta previa,
    // asegurarse de que no quede ninguna barra o etiqueta "Procesando..." colgada
    if (textarea && !textarea.dataset.hasDismissListener) {
      textarea.dataset.hasDismissListener = 'true';
      textarea.addEventListener('focus', () => {
        const stopBtn = document.querySelector('button[aria-label*="Stop" i], button[aria-label*="Detener" i]');
        if (!stopBtn || stopBtn.disabled || stopBtn.offsetParent === null) {
          stopLiveOperationShimmer();
        }
      });
    }
  }

  // ─── DYNAMIC ACTION VERB REFLECTION ENGINE ───
  function convertInfinitiveToGerund(verb) {
    verb = (verb || '').toLowerCase().trim();
    const irregulars = {
      'ir': 'Yendo',
      'leer': 'Leyendo',
      'oir': 'Oyendo',
      'oír': 'Oyendo',
      'traer': 'Trayendo',
      'crear': 'Creando',
      'construir': 'Construyendo',
      'distribuir': 'Distribuyendo',
      'concluir': 'Concluyendo',
      'incluir': 'Incluyendo',
      'ver': 'Viendo',
      'decir': 'Diciendo',
      'pedir': 'Pidiendo',
      'servir': 'Sirviendo'
    };
    if (irregulars[verb]) return irregulars[verb];
    if (verb.endsWith('ar')) {
      return verb.slice(0, -2).charAt(0).toUpperCase() + verb.slice(1, -2) + 'ando';
    } else if (verb.endsWith('er') || verb.endsWith('ir')) {
      return verb.slice(0, -2).charAt(0).toUpperCase() + verb.slice(1, -2) + 'iendo';
    }
    return verb.charAt(0).toUpperCase() + verb.slice(1);
  }

  function extractDynamicActionVerb(text) {
    if (!text) return null;
    const clean = text.trim();

    // 1. Detección de patrones de infinitivo activo: "a diseñar", "voy a buscar", "vamos a definir", "paso a redactar", "procedo a analizar"
    const infMatch = clean.match(/(?:\ba|voy a|vamos a|paso a|procedo a|empiezo a|comienzo a|toca|listo para|dispuesto a)\s+([a-záéíóúñ]{3,}(?:ar|er|ir))\b/i);
    if (infMatch) {
      const inf = infMatch[1].toLowerCase();
      if (!['ser', 'hacer', 'estar', 'haber', 'tener', 'dar', 'ver'].includes(inf)) {
        return convertInfinitiveToGerund(inf) + '...';
      }
    }

    // 2. Detección de gerundios explícitos en el texto: "diseñando", "buscando", "redactando", "definiendo", "analizando"
    const gerundMatch = clean.match(/\b([a-záéíóúñ]{4,}(?:ando|iendo))\b/i);
    if (gerundMatch) {
      const g = gerundMatch[1].toLowerCase();
      const ignore = ['cuando', 'siendo', 'habiendo', 'teniendo', 'estando', 'segundo', 'mirando', 'tomando'];
      if (!ignore.includes(g)) {
        return g.charAt(0).toUpperCase() + g.slice(1) + '...';
      }
    }

    // 3. Verbos en primera persona presente que denotan inicio de acción: "diseño", "busco", "verifico", "redacto", "preparo", "consulto", "defino"
    const presentVerbs = {
      'diseño': 'Diseñando...',
      'diseña': 'Diseñando...',
      'busco': 'Buscando...',
      'busca': 'Buscando...',
      'verifico': 'Verificando...',
      'verifiquemos': 'Verificando...',
      'analizo': 'Analizando...',
      'analizamos': 'Analizando...',
      'redacto': 'Redactando...',
      'redactamos': 'Redactando...',
      'preparo': 'Preparando...',
      'preparamos': 'Preparando...',
      'consulto': 'Consultando...',
      'consultamos': 'Consultando...',
      'defino': 'Definiendo...',
      'definimos': 'Definiendo...',
      'optimizo': 'Optimizando...',
      'optimizamos': 'Optimizando...',
      'genero': 'Generando...',
      'generamos': 'Generando...',
      'sincronizo': 'Sincronizando...',
      'sincronizamos': 'Sincronizando...'
    };
    const words = clean.match(/\b[a-záéíóúñ]+\b/gi) || [];
    for (const w of words) {
      const wLow = w.toLowerCase();
      if (presentVerbs[wLow]) {
        return presentVerbs[wLow];
      }
    }

    // 4. Afinidad semántica por raíces de palabras clave
    const low = clean.toLowerCase();
    if (low.includes('diseñ') || low.includes('creativid') || low.includes('visual') || low.includes('banner')) {
      return 'Diseñando...';
    }
    if (low.includes('redact') || low.includes('copy') || low.includes('escrib') || low.includes('texto')) {
      return 'Redactando...';
    }
    if (low.includes('busc') || low.includes('rastre') || low.includes('encontr')) {
      return 'Buscando...';
    }
    if (low.includes('defin') || low.includes('estructur') || low.includes('alcance')) {
      return 'Definiendo...';
    }
    if (low.includes('analiz') || low.includes('audit') || low.includes('métrica')) {
      return 'Analizando...';
    }
    if (low.includes('consult') || low.includes('windsor') || low.includes('api') || low.includes('mcp')) {
      return 'Consultando...';
    }
    if (low.includes('verific') || low.includes('comprob') || low.includes('valid')) {
      return 'Verificando...';
    }
    if (low.includes('optimiz') || low.includes('cro') || low.includes('conversión')) {
      return 'Optimizando...';
    }
    if (low.includes('sincroniz') || low.includes('crm') || low.includes('hubspot') || low.includes('odoo')) {
      return 'Sincronizando...';
    }
    if (low.includes('gener') || low.includes('elabor')) {
      return 'Generando...';
    }

    return null;
  }

  // Detección en Tiempo Real de Acciones Reales de Negocio (Commands, Tools, Streaming & Verbs)
  function detectRealLiveBusinessAction() {
    // 1. Actividad activa de OpenClap (role="status" o .text-shimmer nativo)
    const statusEl = document.querySelector('[role="status"] span, [role="status"], .text-shimmer');
    if (statusEl) {
      const stText = (statusEl.innerText || statusEl.textContent || '').trim();
      if (stText && !stText.toLowerCase().includes('working') && !stText.toLowerCase().includes('trabajando')) {
        const v = extractDynamicActionVerb(stText);
        if (v) return v;
      }
    }

    // 2. Herramienta o comando de terminal en ejecución activa
    const nodes = document.querySelectorAll('[data-testid="transcript"] *');
    let runningCmd = null;
    for (let i = nodes.length - 1; i >= Math.max(0, nodes.length - 40); i--) {
      const txt = (nodes[i].textContent || '').trim();
      if (txt.startsWith('Running:') || txt.includes('Running: ') || txt.startsWith('Ejecutando:')) {
        runningCmd = txt;
        break;
      }
    }

    if (runningCmd) {
      const lower = runningCmd.toLowerCase();
      if (lower.includes('windsor') || lower.includes('google_ads') || lower.includes('report_fresh')) {
        return 'Consultando...';
      }
      if (lower.includes('hubspot') || lower.includes('crm') || lower.includes('lead')) {
        return 'Sincronizando...';
      }
      if (lower.includes('criterio') || lower.includes('master') || lower.includes('quark') || lower.includes('argus')) {
        return 'Consultando...';
      }
      if (lower.includes('head') || lower.includes('cat') || lower.includes('grep') || lower.includes('find')) {
        return 'Buscando...';
      }
      if (lower.includes('python') || lower.includes('.py') || lower.includes('script')) {
        return 'Calculando...';
      }
      if (lower.includes('curl') || lower.includes('http') || lower.includes('fetch')) {
        return 'Conectando...';
      }
      return 'Ejecutando...';
    }

    // 3. PRIORIDAD ALTA: Lo que el bot está escribiendo o pensando en streaming en este instante
    const streamingBubble = document.querySelector(
      '[data-testid="transcript"] [data-is-streaming="true"], ' +
      '[data-testid="transcript"] [data-streaming="true"], ' +
      '[data-testid="transcript"] [data-composing="true"]'
    );
    let currentBotText = '';
    if (streamingBubble) {
      currentBotText = (streamingBubble.innerText || streamingBubble.textContent || '').trim();
    } else {
      const botBubbles = document.querySelectorAll('[data-testid="message-bot-bubble"], div.bg-muted');
      if (botBubbles.length > 0) {
        currentBotText = (botBubbles[botBubbles.length - 1].innerText || botBubbles[botBubbles.length - 1].textContent || '').trim();
      }
    }

    if (currentBotText) {
      const dynamicVerb = extractDynamicActionVerb(currentBotText);
      if (dynamicVerb) return dynamicVerb;
    }

    // 4. Intención del prompt capturado
    const p = (lastCapturedPrompt || '').trim();
    if (p) {
      const promptVerb = extractDynamicActionVerb(p);
      if (promptVerb) return promptVerb;
    }

    // 5. Especialidad por rol del Bot activo
    const botTitleEl = document.querySelector('[data-testid="bot-settings-trigger"] span') || 
                       document.querySelector('header h1, header h2, .chat-header h1');
    const botName = (botTitleEl ? botTitleEl.textContent : '').toLowerCase();
    if (botName.includes('creativid') || botName.includes('studio') || botName.includes('diseñ')) {
      return 'Diseñando...';
    }
    if (botName.includes('redact') || botName.includes('copy')) {
      return 'Redactando...';
    }
    if (botName.includes('optimiz') || botName.includes('cro')) {
      return 'Optimizando...';
    }
    if (botName.includes('soporte') || botName.includes('it')) {
      return 'Diagnosticando...';
    }
    if (botName.includes('ads') || botName.includes('paid') || botName.includes('media')) {
      return 'Analizando...';
    }
    if (botName.includes('investig') || botName.includes('research')) {
      return 'Investigando...';
    }

    return 'Procesando...';
  }

  // Monitoreo continuo del estado de generación / streaming del agente
  function monitorAgentWorkingState() {
    // 1. Verificación estricta de botón de Stop (debe estar en el DOM, visible y no deshabilitado)
    let hasActiveStop = false;
    const stopCandidates = document.querySelectorAll('button[aria-label*="Stop" i], button[aria-label*="Detener" i], button[data-testid="composer-stop"]');
    for (const btn of stopCandidates) {
      if (!btn.disabled && btn.offsetParent !== null) {
        const style = window.getComputedStyle(btn);
        if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
          hasActiveStop = true;
          break;
        }
      }
    }

    // 2. Verificación de streaming activo en la transcripción
    const hasStreamingBubble = Boolean(
      document.querySelector('[data-testid="transcript"] [data-is-streaming="true"]') ||
      document.querySelector('[data-testid="transcript"] [data-streaming="true"]') ||
      document.querySelector('[data-testid="transcript"] svg.animate-spin')
    );

    // 3. Verificación de si el botón de Send ya está activo/visible y no deshabilitado
    const sendBtn = document.querySelector('[data-testid="composer-send-button"], button[type="submit"], button[aria-label*="Send" i], button[aria-label*="Enviar" i]');
    const isSendReady = Boolean(sendBtn && !sendBtn.disabled && sendBtn.offsetParent !== null);

    const isWorking = (hasActiveStop || hasStreamingBubble) && (!isSendReady || hasActiveStop);

    // Failsafe watchdog: ninguna animación/etiqueta puede quedarse activa más de 12 segundos
    const isOverdue = isOpActive && (Date.now() - opStartTime > 12000);

    if (isWorking && !isOverdue) {
      if (!isOpActive) {
        startLiveOperationShimmer(lastCapturedPrompt || '');
      } else {
        const realAction = detectRealLiveBusinessAction();
        if (realAction) {
          const textEl = document.getElementById('agy-live-op-text');
          if (textEl && textEl.textContent !== realAction) {
            updateLiveOperationText(realAction);
          }
        }
      }
    } else {
      if (isOpActive && (Date.now() - opStartTime > 800 || isOverdue || isSendReady)) {
        stopLiveOperationShimmer();
      }
    }
  }

  // 7. Motor de Detección de Intención Proactiva (Rutinas y Co-Lab)
  function scanAndInjectProactiveCards() {
    const bubbles = document.querySelectorAll('[data-testid="message-bot-bubble"]');
    if (!bubbles || bubbles.length === 0) return;

    const lastBubble = bubbles[bubbles.length - 1];
    if (lastBubble.querySelector('.agy-proactive-card')) return;

    const text = (lastBubble.innerText || lastBubble.textContent || '').trim();
    if (text.length < 50) return;

    // 1. REGLA ESTRICTA ANTI-DUPLICADOS Y CONFIRMACIONES:
    // Nunca sugerir una rutina si el mensaje actual ya es una confirmación o gestión de una rutina creada/existente.
    const isRoutineConfirmationOrManagement = /(?:rutina.*(?:creada|activa|programad|registrad|configurad|actualizad|eliminad|cancelad|ajustad)|routine\s*id|id\s*de\s*rutina|daily.*coordination|weekly.*coordination|se ejecutar[aá] de forma aut[oó]noma|queda registrad[oa]|pr[oó]xima ejecuci[oó]n|horario:\s*lunes|qu[ée] hace cada ma[ñn]ana)/i.test(text);

    // 2. Si el usuario ya solicitó expresamente crear o ajustar una rutina en el turno previo, no volver a sugerirla
    const userBubbles = document.querySelectorAll('[data-testid="message-user-bubble"], [data-role="user"]');
    const lastUserBubble = userBubbles.length > 0 ? userBubbles[userBubbles.length - 1] : null;
    const lastUserText = lastUserBubble ? (lastUserBubble.innerText || lastUserBubble.textContent || '') : '';
    const userAlreadyRequestedRoutine = /(?:crea(?:r)?.*rutina|programa(?:r)?.*rutina|establece(?:r)?.*rutina|rutina diaria|rutina semanal|configura(?:r)?.*rutina|a primera hora)/i.test(lastUserText);

    // 3. Regla de Ofrecimiento Único por Tema/Sesión (Deduplicación Estricta):
    // Verificamos si en la conversación actual ya existe una tarjeta de rutina (activa o completada)
    const existingRoutineCardInDom = document.querySelector('.agy-proactive-card[data-card-type="routine"]');
    
    // Verificamos si en la sesión de este hilo ya se aceptó o creó una rutina recientemente
    const currentPath = window.location.pathname;
    const routineOfferedKey = 'agy_routine_offered_' + currentPath;
    const isAlreadyHandledInSession = sessionStorage.getItem(routineOfferedKey) === 'created' || sessionStorage.getItem(routineOfferedKey) === 'dismissed';

    const canOfferRoutine = !isRoutineConfirmationOrManagement &&
                            !userAlreadyRequestedRoutine &&
                            !existingRoutineCardInDom &&
                            !isAlreadyHandledInSession;

    const isRoutineCandidate = canOfferRoutine &&
                               /(?:auditor[íi]a|revisar|seguimiento|informe|reporte|monitorear|campañas|conversiones)/i.test(text) &&
                               /(?:semanal|diari|cada lunes|periódica|automática|frecuencia|rutina|alertas)/i.test(text);

    // Criterio estricto: Solo cuando hay una propuesta creativa real (ej. post de redes, guion, copy publicitario)
    // Se excluyen expresamente tablas, matrices, diagnósticos técnicos, auditorías e informes ejecutivos.
    const hasTechnicalKeywords = /(?:matriz|diagn[óo]stico|t[ée]cnico|auditor[íi]a|odoo|sandbox|infraestructura|cuello de botella|dependencia)/i.test(text);
    const hasCreativeContent = /(?:guion de v[íi]deo|escaleta|copy publicitario|copy para landing|post para linkedin|post para instagram|feed|carrusel|variantes de titular)/i.test(text);
    const isCoLabCandidate = !hasTechnicalKeywords && (
        text.includes('[BORRADOR CO-LAB]') ||
        text.includes('=== GUION') ||
        text.includes('=== STORYBOARD') ||
        text.includes('=== COPY DE CAMPAÑA') ||
        (hasCreativeContent && (text.includes('Propuesta de contenido:') || text.includes('Guion propuesto:')))
    );

    if (isRoutineCandidate) {
      sessionStorage.setItem(routineOfferedKey, 'offered');
      const card = document.createElement('div');
      card.className = 'agy-proactive-card app-no-drag';
      card.setAttribute('data-card-type', 'routine');
      card.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:14px;">⏱️</span>
            <span style="font-size:12px; font-weight:700;">¿Establecemos una Rutina Automática para esta tarea?</span>
          </div>
          <button type="button" class="agy-proactive-dismiss-btn" style="background:none; border:none; color:inherit; opacity:0.5; cursor:pointer; font-size:14px; padding:0 4px;" title="No ofrecer de nuevo">✕</button>
        </div>
        <div style="font-size:11.5px; opacity:0.8; line-height:1.4; margin-top:2px;">
          Puedo programar a Chief para que ejecute este chequeo de forma desatendida y te notifique únicamente si detecta anomalías.
        </div>
        <div style="display:flex; gap:8px; margin-top:4px;" class="agy-routine-buttons-row">
          <button type="button" class="agy-proactive-btn agy-btn-primary" data-proactive-action="routine_weekly">
            📅 Crear Rutina Semanal (Lunes 9 AM)
          </button>
          <button type="button" class="agy-proactive-btn agy-btn-secondary" data-proactive-action="routine_daily">
            ☀️ Rutina Diaria
          </button>
        </div>
      `;

      // Botón descartar
      const btnDismiss = card.querySelector('.agy-proactive-dismiss-btn');
      if (btnDismiss) {
        btnDismiss.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          sessionStorage.setItem(routineOfferedKey, 'dismissed');
          card.remove();
        };
      }

      // Botón Semanal
      const btnW = card.querySelector('[data-proactive-action="routine_weekly"]');
      if (btnW) {
        btnW.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          sessionStorage.setItem(routineOfferedKey, 'created');
          card.innerHTML = `
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:14px;">✅</span>
              <span style="font-size:12px; font-weight:700; color:#10b981;">Rutina Semanal Solicitada</span>
            </div>
            <div style="font-size:11.5px; opacity:0.8; line-height:1.4; margin-top:2px;">
              Petición enviada al Coordinador para programar la rutina automática de los lunes a las 09:00.
            </div>
          `;
          window.sendChiefQuickAction('Sí, crea una rutina para ejecutar este chequeo semanalmente cada lunes a las 09:00.');
        };
      }

      // Botón Diario
      const btnD = card.querySelector('[data-proactive-action="routine_daily"]');
      if (btnD) {
        btnD.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          sessionStorage.setItem(routineOfferedKey, 'created');
          card.innerHTML = `
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:14px;">✅</span>
              <span style="font-size:12px; font-weight:700; color:#10b981;">Rutina Diaria Solicitada</span>
            </div>
            <div style="font-size:11.5px; opacity:0.8; line-height:1.4; margin-top:2px;">
              Petición enviada al Coordinador para programar la rutina diaria matutina.
            </div>
          `;
          window.sendChiefQuickAction('Crea una rutina diaria para esta tarea a primera hora.');
        };
      }
      lastBubble.appendChild(card);

    // --- NUEVO: DETECCIÓN INTELIGENTE DE OBJETIVOS / TAREAS PENDIENTES ---
    const isTaskCandidate = !lastBubble.querySelector('.agy-proactive-card[data-card-type="task"]') &&
                            /(?:plan de|fases|roadmap|objetivo|tareas pendientes|pendiente(?:s)?|por hacer|pr[oó]ximos pasos|siguientes pasos|siguiente paso|checklist|plan de acci[oó]n|puesta en marcha)/i.test(text) &&
                            /(?:1\.|2\.|- \[ \]|•|\*|paso 1|fase 1)/i.test(text);

    if (isTaskCandidate && !sessionStorage.getItem('agy_task_offered_' + currentPath)) {
      sessionStorage.setItem('agy_task_offered_' + currentPath, 'offered');
      const card = document.createElement('div');
      card.className = 'agy-proactive-card app-no-drag';
      card.setAttribute('data-card-type', 'task');
      card.style.cssText = 'background: rgba(30, 41, 59, 0.95); border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 12px; padding: 12px 14px; margin-top: 10px; box-shadow: 0 4px 14px rgba(0,0,0,0.3);';
      card.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:15px;">📋</span>
            <span style="font-size:12.5px; font-weight:700; color:#38bdf8;">¿Registramos esto como Tarea de Equipo?</span>
          </div>
          <button type="button" class="agy-task-dismiss-btn" style="background:none; border:none; color:#94a3b8; cursor:pointer; font-size:14px; padding:0 4px;" title="Descartar">✕</button>
        </div>
        <div style="font-size:11.5px; color:#cbd5e1; line-height:1.4; margin-top:4px;">
          He detectado un plan con acciones pendientes. Puedo registrarlo formalmente en el tablero de tareas con el detalle de lo trabajado.
        </div>
        <div style="display:flex; gap:8px; margin-top:8px;">
          <button type="button" class="agy-create-task-btn" style="background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:#fff; border:none; border-radius:8px; padding:6px 14px; font-size:11.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(2,132,199,0.3);">
            <span>📌</span> Crear Tarea con este contenido
          </button>
          <button type="button" class="agy-task-later-btn" style="background:rgba(255,255,255,0.06); color:#94a3b8; border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:6px 12px; font-size:11.5px; cursor:pointer;">
            Ahora no
          </button>
        </div>
      `;

      card.querySelector('.agy-task-dismiss-btn').onclick = () => {
        sessionStorage.setItem('agy_task_offered_' + currentPath, 'dismissed');
        card.remove();
      };
      card.querySelector('.agy-task-later-btn').onclick = () => {
        sessionStorage.setItem('agy_task_offered_' + currentPath, 'dismissed');
        card.remove();
      };

      card.querySelector('.agy-create-task-btn').onclick = () => {
        sessionStorage.setItem('agy_task_offered_' + currentPath, 'created');
        card.innerHTML = `
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:14px;">✅</span>
            <span style="font-size:12px; font-weight:700; color:#38bdf8;">Tarea solicitada</span>
          </div>
          <div style="font-size:11.5px; opacity:0.8; margin-top:2px;">
            Petición enviada para registrar la tarea en el tablero con el contenido del plan.
          </div>
        `;
        
        // Extraer título sugerido del primer párrafo
        const firstLine = text.split('\n')[0].replace(/^[#*\-\s]+/, '').slice(0, 60);
        const taskTitle = firstLine ? ('Plan: ' + firstLine) : 'Seguimiento de Tarea Operativa';
        
        if (typeof window.sendChiefQuickAction === 'function') {
          window.sendChiefQuickAction('Registra una tarea en el tablero titulada "' + taskTitle + '" con el desglose de los puntos trabajados en este mensaje para hacerle seguimiento.');
        } else {
          const textarea = document.querySelector('textarea[name="chat-message"], textarea[placeholder*="Mensaje"], textarea');
          if (textarea) {
            textarea.value = 'Registra una tarea en el tablero titulada "' + taskTitle + '" con el desglose de los puntos trabajados en este mensaje para hacerle seguimiento.';
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            setTimeout(() => {
              const sendBtn = document.querySelector('button[aria-label="Send"], button[aria-label="Enviar"], button[data-testid="composer-send"], button[type="submit"]');
              if (sendBtn && !sendBtn.disabled) sendBtn.click();
            }, 50);
          }
        }
      };

      lastBubble.appendChild(card);
    }
    } else if (isCoLabCandidate) {
      const card = document.createElement('div');
      card.className = 'agy-proactive-card app-no-drag';
      card.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:14px;">🎨</span>
          <span style="font-size:12px; font-weight:700;">¿Llevamos este borrador creativo al Co-Lab?</span>
        </div>
        <div style="font-size:11.5px; opacity:0.8; line-height:1.4;">
          Podemos abrir la mesa de trabajo interactiva de Co-Lab & Teams para pulir este contenido con el equipo de arte y copy.
        </div>
        <div style="display:flex; gap:8px; margin-top:2px;">
          <button type="button" class="agy-proactive-btn agy-btn-primary" data-proactive-action="open_colab">
            🚀 Abrir en Co-Lab
          </button>
          <button type="button" class="agy-proactive-btn agy-btn-secondary" data-proactive-action="keep_chat">
            Mantener aquí en el chat
          </button>
        </div>
      `;
      const btnColab = card.querySelector('[data-proactive-action="open_colab"]');
      if (btnColab) {
        btnColab.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          
          // Extract proposal text from candidate bubble
          const rawText = lastBubble ? (lastBubble.innerText || lastBubble.textContent || '') : '';
          const cleanText = rawText.replace(/¿Llevamos este borrador creativo.*$/s, '').trim();
          
          if (window.TeamChatClient && typeof window.TeamChatClient.createProposalInCoLab === 'function') {
            window.TeamChatClient.createProposalInCoLab('💡 Propuesta Creativa / Borrador', cleanText, 'markdown');
            const panel = document.getElementById('tc-standalone-dock-panel');
            if (panel) panel.style.display = 'block';
            document.body.classList.add('tc-dock-open');
          } else if (window.agyOpenCoLabPanel) {
            window.agyOpenCoLabPanel();
          } else {
            const dockBtn = document.getElementById('tc-floating-dock-btn');
            if (dockBtn) dockBtn.click();
            else window.location.href = '/app/board';
          }
        };
      }
      const btnKeep = card.querySelector('[data-proactive-action="keep_chat"]');
      if (btnKeep) {
        btnKeep.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          card.remove();
        };
      }
      lastBubble.appendChild(card);
    }
  }

  function getCoordinatorTargetId() {
    const host = window.location.hostname;
    if (host.includes('smartprotection')) return 'cmwb6tsza40ttrmxik08jzmvn'; // PICHON
    if (host.includes('ised')) return 'cmw0nm2iehk22yx8fg84vh7qp'; // Coordinador ISED
    return 'bot_demo_chief'; // Core Agentitos & default
  }

  function isCurrentlyOnCoordinatorChat() {
    const coordId = getCoordinatorTargetId();
    const path = window.location.pathname;
    if (path.includes(coordId) || path.includes('cmw0nm2iehk22yx8fg84vh7qp') || path.includes('cmwb6tsza40ttrmxik08jzmvn') || path.includes('bot_demo_chief')) {
      return true;
    }

    const headerEl = document.querySelector('header, .chat-header, [data-testid="chat-header"]');
    if (headerEl) {
      const txt = (headerEl.textContent || '').toLowerCase();
      if (txt.includes('coordinador') || txt.includes('chief') || txt.includes('pichon') || txt.includes('consultor')) return true;
    }

    const input = document.querySelector('textarea, input[placeholder*="Mensaje a"]');
    if (input && input.placeholder) {
      const ph = input.placeholder.toLowerCase();
      if (ph.includes('coordinador') || ph.includes('chief') || ph.includes('pichon') || ph.includes('consultor')) return true;
    }

    return false;
  }

  // 8. Helper global para enviar órdenes rápidas al composer con soporte React 16+
  // GARANTIZA que siempre se despache al Consultor & Coordinador
  window.sendChiefQuickAction = function(promptText) {
    if (!promptText) return;
    const coordId = getCoordinatorTargetId();
    const isAlreadyOnCoord = isCurrentlyOnCoordinatorChat();

    // Cerrar drawer de tareas suavemente para ver el chat
    document.body.classList.remove('agy-task-panel-open');
    const drawer = document.getElementById('agy-roma-task-drawer');
    if (drawer) drawer.style.transform = 'translateX(-100%)';
    const backdrop = document.getElementById('agy-task-drawer-backdrop');
    if (backdrop) backdrop.style.opacity = '0';

    if (!isAlreadyOnCoord) {
      console.log('[TaskCommandCenter] Navigating to coordinator session:', coordId);
      sessionStorage.setItem('agy_pending_coordinator_prompt', promptText);
      
      const sideItems = Array.from(document.querySelectorAll('[data-testid="bots-sidebar"] a, [data-testid="bots-sidebar"] button, [data-sidebar="sidebar"] a, [data-sidebar="sidebar"] button, aside a, aside button'));
      const coordEl = sideItems.find(el => {
        const href = el.getAttribute('href') || '';
        const txt = (el.textContent || '').toLowerCase();
        return href.includes(coordId) || txt.includes('coordinador') || txt.includes('chief') || txt.includes('pichon');
      });

      if (coordEl) {
        coordEl.click();
      } else {
        window.location.href = '/app/' + coordId;
      }
      return;
    }

    // Ya estamos en la sesión del Coordinador:
    startLiveOperationShimmer(promptText);

    const textarea = document.querySelector('textarea[name="chat-message"], textarea[placeholder*="Mensaje" i], textarea[placeholder*="Message" i], textarea');
    if (!textarea) {
      console.warn('[TaskCommandCenter] Textarea not found in coordinator chat');
      return;
    }

    // React 16+ controlled value setter
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(textarea, promptText);
    } else {
      textarea.value = promptText;
    }

    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.dispatchEvent(new Event('change', { bubbles: true }));

    // Despacho multi-paso de envío
    setTimeout(() => {
      const form = textarea.closest('form');
      const sendBtn = document.querySelector('button[type="submit"], button[aria-label*="Enviar" i], button[aria-label*="Send" i], button[data-testid="composer-send"], [data-testid="composer-send-button"]');
      
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.click();
        console.log('[TaskCommandCenter] Submit button clicked');
      } else if (form && typeof form.requestSubmit === 'function') {
        form.requestSubmit();
        console.log('[TaskCommandCenter] Form requestSubmit called');
      }

      // Fallback Enter key
      textarea.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true
      }));
    }, 180);
  };

  // Delegated global click listener para botones de intención proactiva (inmune a CSP)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-proactive-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-proactive-action');
    if (action === 'routine_weekly') {
      e.preventDefault();
      e.stopPropagation();
      window.sendChiefQuickAction('Sí, crea una rutina para ejecutar este chequeo semanalmente cada lunes a las 09:00.');
    } else if (action === 'routine_daily') {
      e.preventDefault();
      e.stopPropagation();
      window.sendChiefQuickAction('Crea una rutina diaria para esta tarea a primera hora.');
    }
  });

  // Chequeo de prompt pendiente al ingresar a la pantalla del Coordinador
  function checkPendingCoordinatorPrompt() {
    const pending = sessionStorage.getItem('agy_pending_coordinator_prompt');
    if (pending && isCurrentlyOnCoordinatorChat()) {
      sessionStorage.removeItem('agy_pending_coordinator_prompt');
      setTimeout(() => {
        window.sendChiefQuickAction(pending);
      }, 400);
    }
  }

  // Tecla Escape para cerrar el drawer
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('agy-task-panel-open')) {
      document.body.classList.remove('agy-task-panel-open');
    }
  });

  // Loop de inicialización seguro
  function initRomaSuite() {
    if (fixAuthBranding()) return;
    injectTaskPanelStyles();
    injectTaskBoardToggleButton();
    ensureTaskDrawerRendered();
    updateTasksLiveStatus();
    attachComposerListeners();
    monitorAgentWorkingState();
    scanAndInjectProactiveCards();
    checkPendingCoordinatorPrompt();
  }

  // ─── TASK COMMAND CENTER BRIDGE API (window.agyTaskBridge) ───
  window.agyTaskBridge = {
    getTasks() {
      return loadTenantTasks();
    },
    getInProgress() {
      return loadTenantTasks().filter(t => t.status === 'in_progress');
    },
    getToDo() {
      return loadTenantTasks().filter(t => t.status === 'to_do');
    },
    createTask(opts = {}) {
      const tasks = loadTenantTasks();
      const tKey = getTenantKey();
      const newTask = {
        id: 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        title: opts.title || 'Nueva tarea',
        desc: opts.desc || '',
        assignee: opts.assignee || (tKey === 'ised' ? 'Soporte y Orientación Académica' : (tKey === 'smartprotection' ? 'Consultor & Coordinador' : 'Consultor & Coordinador')),
        priority: opts.priority || 'Medio',
        status: opts.status || 'to_do',
        actionLabel: opts.actionLabel || 'Iniciar',
        color: opts.color || '#6366f1',
        prompt: opts.prompt || opts.title,
        linkedMessages: opts.linkedMessages || [],
        createdAt: new Date().toISOString(),
        createdFrom: opts.createdFrom || 'colab'
      };
      tasks.push(newTask);
      saveTenantTasks(tasks);
      renderTasksListDynamic();
      return newTask;
    },
    linkMessageToTask(messageId, taskId) {
      const tasks = loadTenantTasks();
      const task = tasks.find(t => t.id === taskId);
      if (task) {
        if (!task.linkedMessages) task.linkedMessages = [];
        if (!task.linkedMessages.includes(messageId)) {
          task.linkedMessages.push(messageId);
        }
        saveTenantTasks(tasks);
      }
    },
    onTasksChanged(callback) {
      if (typeof callback === 'function' && !bridgeListeners.includes(callback)) {
        bridgeListeners.push(callback);
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRomaSuite);
  } else {
    initRomaSuite();
  }
  setInterval(initRomaSuite, 800);

})();
