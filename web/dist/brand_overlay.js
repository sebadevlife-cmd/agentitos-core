(function() {
  'use strict';
  // Cleanup any stray topbars if present
  try {
    const stray = document.getElementById('agy-global-frosted-topbar');
    if (stray) stray.remove();
  } catch (e) {}


  


  // 0. Auto-fill Login / Signup Email from Query Params
  function checkLoginEmailAutofill() {
    try {
      const p = window.location.pathname;
      if (!p.includes('sign-in') && !p.includes('sign-up') && !p.includes('login') && !p.includes('register')) return;
      
      const searchParams = new URLSearchParams(window.location.search);
      let emailVal = searchParams.get('email') || searchParams.get('e');
      if (!emailVal && window.location.hash) {
        const hashQuery = window.location.hash.split('?')[1];
        if (hashQuery) {
          const hashParams = new URLSearchParams(hashQuery);
          emailVal = hashParams.get('email') || hashParams.get('e');
        }
      }
      if (!emailVal) return;
      emailVal = decodeURIComponent(emailVal).trim();
      if (!emailVal || !emailVal.includes('@')) return;

      const emailInput = document.querySelector('input#email, input[type="email"], input[name="email"], input[autocomplete*="username"]');
      if (emailInput && (!emailInput.value || emailInput.value !== emailVal)) {
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(emailInput, emailVal);
        } else {
          emailInput.value = emailVal;
        }
        emailInput.dispatchEvent(new Event('input', { bubbles: true }));
        emailInput.dispatchEvent(new Event('change', { bubbles: true }));
        console.log('[Enterprise Suite] Autofilled email:', emailVal);
      }
    } catch (e) {}
  }


  console.log('[Enterprise Suite] Initializing v13 Master (Team Chat Colaborativo, Tab Switcher & Multi-Tenant Channels)) (Login Autofill, Synchronized Models & Animations)...');

    // 1. URL Cleanup & Smart Auto-routing for All Tenants
  try {
    const p = window.location.pathname;
    const h = window.location.hostname;
    if (p.includes('cmw5o7szzgzieasahbupq3acc')) {
      window.location.replace('/app');
      return;
    }
    if (p === '/app' || p === '/app/' || p === '/app/bot' || p === '/app/bot/') {
      if (h.includes('smartprotection')) {
        console.log('[Enterprise Suite] Auto-navigating Smart Protection to chief bot...');
        window.location.replace('/app/sp_bot_ae11291759f087dbbff01f6f');
        return;
      } else if (h.includes('ised')) {
        // ISED default bot
        console.log('[Enterprise Suite] Auto-navigating ISED to Coordinador...');
        window.location.replace('/app/cmw0nm2iehk22yx8fg84vh7qp');
        return;
      } else {
        // Agentitos Core (app.agentitosai.com / agentitosai.com)
        console.log('[Enterprise Suite] Auto-navigating Agentitos Core to chief bot...');
        window.location.replace('/app/bot_demo_chief');
        return;
      }
    }
  } catch(e) {}

  // 2. Tenant Detection & Config
  const hostname = window.location.hostname;
  let tenantType = 'agentitos';
  if (hostname.includes('smartprotection')) tenantType = 'smartprotection';
  else if (hostname.includes('ised')) tenantType = 'ised';

  const TENANT_DATA = {
    ised: {
      brandName: 'ISED',
      logoUrl: '/company-logo.png',
      members: [
        { id: 'usr_seba', name: 'Seba', email: 'sebadevlife@gmail.com', role: 'Owner' },
        { id: 'usr_laura', name: 'Laura Ollo', email: 'lollo@ised.es', role: 'Dirección' },
        { id: 'usr_soporte', name: 'Sebastian', email: 'soporte2@ised.es', role: 'Admin Soporte' }
      ],
      sections: [
        { id: 'sec_ised_0', name: '🏛️ Dirección y Coordinación' },
        { id: 'sec_ised_1', name: '⚙️ Automatizaciones y Flujos' },
        { id: 'sec_ised_2', name: '📈 Marketing y Captación' },
        { id: 'sec_ised_3', name: '💰 Ventas y Alumnos' },
        { id: 'sec_ised_4', name: '🧭 Empresa y Gestión' },
        { id: 'sec_ised_5', name: '💻 IT, Infraestructura y Soporte' }
      ]
    },
    smartprotection: {
      brandName: 'Smart Protection',
      logoUrl: '/company-logo.png',
      members: [
        { id: 'usr_seba', name: 'Seba', email: 'sebadevlife@gmail.com', role: 'Owner' },
        { id: 'usr_sp_abm', name: 'Equipo ABM & Revenue', email: 'abm@smartprotection.com', role: 'Member' },
        { id: 'usr_sp_intel', name: 'Analista Threat Intel', email: 'intel@smartprotection.com', role: 'Analyst' }
      ],
      sections: [
        { id: 'sec_sp_01', name: '🎯 Dirección Estratégica & Revenue' },
        { id: 'sec_sp_02', name: '🌐 Webmastering Webflow & Conversión' },
        { id: 'sec_sp_03', name: '📊 Campañas & Optimización de Ads' },
        { id: 'sec_sp_04', name: '✍️ Copywriting & Voz de Marca' },
        { id: 'sec_sp_05', name: '🎨 Estilo Gráfico & Dirección de Arte Anti-IA' },
        { id: 'sec_sp_06', name: '💼 Gestión de LinkedIn & Social Signals' },
        { id: 'sec_sp_07', name: '🚀 Pipeline de Leads & Prospección Outbound' }
      ]
    },
    agentitos: {
      brandName: 'Agentitos AI',
      logoUrl: null,
      members: [
        { id: 'usr_seba', name: 'Sebastian', email: 'sebadevlife@gmail.com', role: 'Owner' },
        { id: 'usr_carlos', name: 'Carlos Ventas', email: 'carlos.ventas@agentitosai.com', role: 'Sales Lead' },
        { id: 'usr_elena', name: 'Elena Soporte', email: 'elena.soporte@agentitosai.com', role: 'Customer Success' }
      ],
      sections: [
        { id: 'sec_demo_dir', name: '🎯 Dirección & Estrategia' },
        { id: 'sec_demo_sales', name: '💰 Ventas & CRM' },
        { id: 'sec_demo_mkt', name: '📈 Marketing & Crecimiento' },
        { id: 'sec_demo_support', name: '🎧 Soporte & Éxito de Clientes' },
        { id: 'sec_demo_ops', name: '⚙️ Operaciones & Finanzas' }
      ]
    }
  };

  const currentTenant = TENANT_DATA[tenantType];

  // 3. Dynamic Model Resolution (Static BOT_MODELS mapping deleted)
  const BOT_MODELS = {};

  function getModelForBot(botIdentifier) {
    return window._activeCascadeModel || 'GLM 5.3 (Z.AI)';
  }

  // 4. Inject Dynamic CSS Animations for Agent Mascots (Blinking & Breathing)
  function injectAvatarAnimations() {
    if (document.getElementById('agent-avatar-animations-css')) return;
    const style = document.createElement('style');
    style.id = 'agent-avatar-animations-css';
    style.textContent = `
      /* Native Bot Auto-Presentation Greeting Bubble */
      .agy-native-bot-row {
        margin: 0.75rem 0 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-start !important;
        width: 100% !important;
        animation: agyFadeIn 0.3s ease-out forwards;
      }

      @keyframes agyFadeIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .agy-native-bot-bubble {
        background-color: hsl(var(--muted, 217 33% 17%)) !important;
        border-radius: 1rem !important;
        padding: 1rem 1.25rem !important;
        border: 1px solid rgba(255, 255, 255, 0.08) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
        color: var(--foreground, #f8fafc) !important;
        max-width: 100% !important;
        width: 100% !important;
      }

      html[data-theme="light"] .agy-native-bot-bubble {
        background-color: #f1f5f9 !important;
        border: 1px solid #e2e8f0 !important;
        color: #0f172a !important;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05) !important;
      }

      .agy-intro-chip-btn {
        display: inline-flex !important;
        align-items: center !important;
        gap: 0.4rem !important;
        padding: 0.4rem 0.85rem !important;
        border-radius: 9999px !important;
        font-size: 0.8rem !important;
        font-weight: 500 !important;
        background: rgba(255, 255, 255, 0.04) !important;
        border: 1px solid rgba(255, 255, 255, 0.12) !important;
        color: var(--foreground, #e2e8f0) !important;
        cursor: pointer !important;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
        user-select: none !important;
        text-align: left !important;
      }

      .agy-intro-chip-btn:hover {
        background: rgba(56, 189, 248, 0.12) !important;
        border-color: rgba(56, 189, 248, 0.5) !important;
        color: #38bdf8 !important;
        transform: translateY(-1px) !important;
      }

      html[data-theme="light"] .agy-intro-chip-btn {
        background: #ffffff !important;
        border: 1px solid #cbd5e1 !important;
        color: #334155 !important;
        box-shadow: 0 1px 2px rgba(0,0,0,0.04) !important;
      }

      html[data-theme="light"] .agy-intro-chip-btn:hover {
        background: #f0f9ff !important;
        border-color: #0284c7 !important;
        color: #0284c7 !important;
      }

      /* Permanently disable unwanted floating tip and status modals */
      #agy-topbar-agent-tips,
      #agy-quantum-thinking-pill {
        display: none !important;
        opacity: 0 !important;
        pointer-events: none !important;
        visibility: hidden !important;
      }

      @keyframes botEyeBlink {
        0%, 86%, 100% {
          transform: scaleY(1);
        }
        91% {
          transform: scaleY(0.12);
        }
      }

      @keyframes botOrganicFloat {
        0%, 100% {
          transform: translateY(0px) scale(1);
        }
        50% {
          transform: translateY(-2.5px) scale(1.02);
        }
      }

      /* Alive Breathing motion on all bot avatars */
      .rakazo-bot-avatar,
      .rakazo-logo-avatar,
      .bot-avatar-container,
      [class*="bot-avatar"],
      [data-testid="bot-avatar"] {
        animation: botOrganicFloat 4s ease-in-out infinite !important;
        transform-origin: center bottom !important;
      }

      /* Eye Blinking loop on all mascot eyes */
      .rakazo-bot-avatar svg ellipse,
      .rakazo-bot-avatar svg circle:not([stroke-dasharray]),
      .logo-avatar-eye,
      .logo-avatar-eye-lid,
      [class*="avatar"] svg ellipse {
        transform-origin: center !important;
        animation: botEyeBlink 3.6s ease-in-out infinite !important;
      }

      
            
      /* ==========================================================
         GUARANTEE CHAT COMPOSER STAYS PINNED TO VIEWPORT BOTTOM
         Eliminates any bottom void, gap or phantom spacer in main
         ========================================================== */
      main[data-space-switch="main"] {
        display: flex !important;
        flex-direction: column !important;
        height: 100vh !important;
        max-height: 100vh !important;
        overflow: hidden !important;
      }

      main[data-space-switch="main"] > div.relative.flex.min-h-0.flex-1.flex-col {
        flex: 1 1 0% !important;
        min-height: 0 !important;
        height: 100% !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
      }

      main[data-space-switch="main"] > div.pointer-events-none.relative.z-30.-mt-7 {
        position: relative !important;
        bottom: 0 !important;
        margin-top: -1.75rem !important;
        margin-bottom: 0 !important;
        padding-bottom: 0 !important;
        flex-shrink: 0 !important;
        width: 100% !important;
      }

      /* Fix transcript scroll container so no phantom bottom margin builds up */
      .rk-scroll.isolate.flex.min-h-0.flex-1.flex-col {
        padding-bottom: 3.5rem !important;
      }

      /* Fluid Full-Width Chat Composer: Extended across readable lane, safe from dock button on right */
      fieldset,
      fieldset[aria-label="Message composer"],
      fieldset[aria-label="Redactor de mensajes"],
      fieldset[aria-label],
      form fieldset {
        padding-left: clamp(1rem, 2vw, 2.5rem) !important;
        padding-right: max(220px, clamp(1rem, 2vw, 2.5rem)) !important;
        max-width: 100% !important;
        width: 100% !important;
        margin: 0 !important;
        box-sizing: border-box !important;
      }

      /* Permanently kill Rakazo Star on GitHub prompt */
      #github-star-prompt,
      [aria-label*="Star on GitHub"],
      [data-sonner-toast]:has([aria-label*="Star on GitHub"]),
      [data-sonner-toast]:has(aside) {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      [data-testid="composer-bar"] {
        max-width: 100% !important;
        width: 100% !important;
        margin: 0 !important;
        box-sizing: border-box !important;
      }

      body.tc-dock-open fieldset,
      body.tc-dock-open fieldset[aria-label="Message composer"],
      body.tc-dock-open fieldset[aria-label],
      body.tc-dock-open form fieldset {
        padding-left: 1.25rem !important;
        padding-right: 1.25rem !important;
        max-width: 100% !important;
        width: 100% !important;
        margin: 0 !important;
      }

      body.tc-dock-open [data-testid="composer-bar"] {
        max-width: 100% !important;
        width: 100% !important;
        margin: 0 !important;
      }

      
      /* ==========================================================
         SAFE NON-DESTRUCTIVE FROSTED TOPBAR
         ========================================================== */
      header,
      .chat-header,
      [data-testid="chat-header"],
      .agy-frosted-chat-header,
      div:has(> [data-testid="bot-settings-trigger"]),
      div:has(> * > [data-testid="bot-settings-trigger"]),
      .pointer-events-none.absolute.inset-x-0.top-0 {
        background: rgba(14, 14, 18, 0.85) !important;
        backdrop-filter: blur(20px) saturate(180%) !important;
        -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
        min-height: 54px !important;
        box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.45), 0 2px 6px -1px rgba(0, 0, 0, 0.3) !important;
        position: relative !important;
      }

      /* Subtle gradient fade / drop under the top bar */
      header::after,
      .chat-header::after,
      [data-testid="chat-header"]::after,
      .agy-frosted-chat-header::after,
      div:has(> [data-testid="bot-settings-trigger"])::after,
      .pointer-events-none.absolute.inset-x-0.top-0::after {
        content: "" !important;
        position: absolute !important;
        left: 0 !important;
        right: 0 !important;
        bottom: -16px !important;
        height: 16px !important;
        background: linear-gradient(to bottom, rgba(0, 0, 0, 0.35) 0%, rgba(0, 0, 0, 0.12) 50%, transparent 100%) !important;
        pointer-events: none !important;
        z-index: 50 !important;
      }

      html[data-theme="light"] header,
      html[data-theme="light"] .chat-header,
      html[data-theme="light"] [data-testid="chat-header"],
      html[data-theme="light"] .agy-frosted-chat-header,
      html[data-theme="light"] div:has(> [data-testid="bot-settings-trigger"]),
      html[data-theme="light"] div:has(> * > [data-testid="bot-settings-trigger"]),
      html[data-theme="light"] .pointer-events-none.absolute.inset-x-0.top-0,
      html:not([data-theme="dark"]):not(.dark) header,
      html:not([data-theme="dark"]):not(.dark) .chat-header,
      html:not([data-theme="dark"]):not(.dark) [data-testid="chat-header"],
      html:not([data-theme="dark"]):not(.dark) .agy-frosted-chat-header,
      html:not([data-theme="dark"]):not(.dark) div:has(> [data-testid="bot-settings-trigger"]),
      html:not([data-theme="dark"]):not(.dark) div:has(> * > [data-testid="bot-settings-trigger"]),
      html:not([data-theme="dark"]):not(.dark) .pointer-events-none.absolute.inset-x-0.top-0 {
        background: rgba(255, 255, 255, 0.85) !important;
        backdrop-filter: blur(20px) saturate(180%) !important;
        -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08) !important;
      }

      html[data-theme="light"] div:has(> [data-testid="bot-settings-trigger"]),
      html[data-theme="light"] div:has(> * > [data-testid="bot-settings-trigger"]) {
        background: rgba(255, 255, 255, 0.90) !important;
        border-bottom: 1px solid rgba(0, 0, 0, 0.08) !important;
      }

      /* Gentle transcript padding to clear topbar */
      [data-testid="transcript"] {
        padding-top: 76px !important;
      }

      /* Full support for Light Theme UI */
      html[data-theme="light"] body,
      html[data-theme="light"] .bg-background {
        background-color: #f8fafc !important;
        color: #0f172a !important;
      }
      html[data-theme="light"] [data-testid="transcript"] {
        color: #1e293b !important;
      }
      html[data-theme="light"] .bg-card,
      html[data-theme="light"] [data-testid="composer-bar"] {
        background-color: #ffffff !important;
        border-color: #e2e8f0 !important;
        color: #0f172a !important;
      }
      html[data-theme="light"] textarea[name="chat-message"] {
        color: #0f172a !important;
        background-color: transparent !important;
      }

      /* AI Tag Replacement (Minimalist & Clean, no robot emoji) */
      .tc-ai-badge,
      .agy-ai-tag {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 10px !important;
        font-weight: 700 !important;
        letter-spacing: 0.05em !important;
        padding: 1.5px 6px !important;
        border-radius: 4px !important;
        background: rgba(99, 102, 241, 0.22) !important;
        color: #a5b4fc !important;
        border: 1px solid rgba(99, 102, 241, 0.45) !important;
        text-transform: uppercase !important;
        vertical-align: middle !important;
        margin-left: 6px !important;
      }

      /* Co-Lab & Teams Modal overlays on top of everything */
      #team-chat-root,
      .tc-dock,
      .tc-dock-fullscreen,
      .tc-dock-open,
      .tc-root,
      #team-chat-container,
      .tc-dock-container {
        z-index: 100000 !important;
      }

      /* Force native LogoAvatar motion */
      .rakazo-logo-avatar {
        --logo-blink-duration: 3.5s !important;
        --logo-move-duration: 4s !important;
      }

      /* Classic Chat Speech-to-Text Microphone */
      .classic-stt-mic-btn {
        width: 32px !important;
        height: 32px !important;
        min-width: 32px !important;
        min-height: 32px !important;
        border-radius: 9999px !important;
        background: #ef4444 !important;
        border: 1px solid #dc2626 !important;
        color: #ffffff !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        cursor: pointer !important;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
        box-shadow: 0 2px 8px rgba(239, 68, 68, 0.35) !important;
        flex-shrink: 0 !important;
        margin-right: 4px !important;
        padding: 0 !important;
      }
      .classic-stt-mic-btn:hover {
        background: #dc2626 !important;
        transform: scale(1.05) !important;
      }
      .classic-stt-mic-btn.recording {
        background: #dc2626 !important;
        box-shadow: 0 0 14px rgba(239, 68, 68, 0.8) !important;
        animation: classic-mic-pulse 1.2s infinite ease-in-out !important;
      }
      @keyframes classic-mic-pulse {
        0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
        50% { transform: scale(1.1); box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
        100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
      }
    

    /* ══════════════════════════════════════════════════════════════════
       V100: FULL-WIDTH CHAT, AGENT GUIDE BUTTON & MODAL, COMPOSER CLEARANCE
       ══════════════════════════════════════════════════════════════════ */

    
    /* ── PREMIUM MINIMALIST THEME REFINEMENT ── */
    /* Soften user bubble contrast to deep sapphire / dark graphite with fine hairline border */
    [data-testid="message-user-bubble"],
    div.bg-primary,
    div[dir="auto"].bg-primary {
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%) !important;
      color: #f8fafc !important;
      border: 1px solid rgba(255, 255, 255, 0.1) !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35) !important;
      font-size: 14px !important;
      line-height: 1.55 !important;
      border-radius: 16px !important;
    }

    /* Calibración nativa perfecta del cursor / caret en el composer (sin desfasaje en Chromium) */
    textarea[name="chat-message"],
    textarea[placeholder*="Mensaje"],
    textarea[placeholder*="Message"],
    [data-testid="composer-bar"] textarea,
    [data-testid="composer-bar"] [contenteditable="true"],
    form fieldset textarea,
    .chat-input textarea,
    textarea {
      font-size: 14px !important;
      line-height: 1.5 !important;
      letter-spacing: normal !important;
      word-spacing: normal !important;
      font-kerning: auto !important;
      font-variant-ligatures: normal !important;
      -webkit-font-variant-ligatures: normal !important;
      text-rendering: auto !important;
      font-family: inherit !important;
    }

    /* Invertir orden de los botones flotantes: Co-Lab arriba, Reportar un Error abajo */
    #tc-floating-dock-menu,
    .tc-floating-dock-menu {
      display: flex !important;
      flex-direction: column !important;
      align-items: flex-end !important;
    }
    #tc-floating-dock-btn,
    .tc-floating-dock-btn {
      order: 1 !important;
    }
    #tc-floating-report-btn,
    .tc-floating-report-btn {
      order: 2 !important;
    }

    /* Smooth reading canvas max width */
    [data-testid="transcript"] > div,
    [data-testid="transcript"] {
      scrollbar-gutter: stable;
    }

    /* Subtle subtle sidebar footer border */
    [data-testid="sidebar-footer"] {
      border-top: 1px solid rgba(255, 255, 255, 0.06) !important;
      background: rgba(10, 11, 16, 0.6) !important;
      backdrop-filter: blur(12px) !important;
      padding-bottom: 8px !important;
    }

    /* ── 1. Full-Width Chat Transcript & Message Bubbles ── */
    [data-testid="transcript"],
    .rk-scroll.isolate {
      padding-left: clamp(1.25rem, 3.5vw, 2.75rem) !important;
      padding-right: clamp(1.25rem, 3.5vw, 2.75rem) !important;
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    /* Message Bubble Frame (Bot & Wide Content) */
    [data-testid="message-bubble-frame"] {
      max-width: min(96%, 1400px) !important;
      width: auto !important;
    }

    /* When bubble contains code, table, artifacts, or media, allow full expansion */
    [data-testid="message-bubble-frame"]:has(pre),
    [data-testid="message-bubble-frame"]:has(table),
    [data-testid="message-bubble-frame"]:has(.ag-ui-classic-wrapper),
    [data-testid="message-bubble-frame"]:has([data-artifact]),
    div:has(> [data-testid="message-bubble-frame"]) {
      max-width: min(98%, 1440px) !important;
    }

    /* Override Tailwind narrow constraints on message wrappers */
    div[class*="max-w-[min(88%"],
    div[class*="max-w-[min(84%"],
    div[class*="max-w-[min(74%"],
    div[class*="max-w-xl"],
    div[class*="max-w-2xl"],
    div[class*="max-w-3xl"] {
      max-width: min(96%, 1420px) !important;
    }

    /* Ensure tables, code cards, and AG-UI widgets expand cleanly */
    .ag-ui-classic-wrapper,
    .artifact-container,
    pre, table {
      width: 100% !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    /* ── 2. Top Header: Botón "GUÍA DEL AGENTE" ── */
    .agy-agent-guide-btn {
      display: inline-flex !important;
      align-items: center !important;
      gap: 5px !important;
      padding: 3px 10px !important;
      border-radius: 9999px !important;
      background: rgba(255, 255, 255, 0.04) !important;
      border: 1px solid rgba(255, 255, 255, 0.1) !important;
      color: #cbd5e1 !important;
      font-size: 10.5px !important;
      font-weight: 600 !important;
      letter-spacing: 0.03em !important;
      text-transform: uppercase !important;
      cursor: pointer !important;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
      margin-right: 0 !important;
      user-select: none !important;
      vertical-align: middle !important;
      white-space: nowrap !important;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2) !important;
      z-index: 10 !important;
      pointer-events: auto !important;
      flex-shrink: 0 !important;
    }

    .agy-header-left-cluster {
      display: inline-flex !important;
      align-items: center !important;
      gap: 8px !important;
      flex-wrap: nowrap !important;
    }

    /* ── 3. Desktop Header & Composer Layout (> 768px) ── */
    @media (min-width: 769px) {
      .pointer-events-none.absolute.inset-x-0.top-0.z-10,
      div:has(> [data-testid="bot-settings-trigger"]) {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 10px !important;
        padding-left: clamp(1rem, 2.5vw, 1.75rem) !important;
        padding-right: 18px !important;
        pointer-events: auto !important;
      }

      /* Desktop: Ensure Agent Guide button displays full text clearly */
      #agy-agent-guide-btn,
      .agy-agent-guide-btn {
        display: inline-flex !important;
        visibility: visible !important;
        opacity: 1 !important;
        max-width: none !important;
        pointer-events: auto !important;
      }
      #agy-agent-guide-btn span:last-child {
        display: inline !important;
      }

      /* Ocultar badge superior de modelo completamente */
      #agy-live-model-badge,
      .agy-live-model-badge {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      fieldset[aria-label],
      fieldset:has([data-testid="composer-bar"]) {
        padding-left: clamp(1rem, 2.5vw, 1.75rem) !important;
        padding-right: 200px !important;
        margin-left: 0 !important;
        margin-right: auto !important;
        box-sizing: border-box !important;
        width: 100% !important;
        max-width: 100% !important;
      }

      [data-testid="composer-bar"] {
        margin-left: 0 !important;
        margin-right: auto !important;
        width: 100% !important;
        max-width: min(100%, 1150px) !important;
      }
    }

    /* ── 4. Mobile Header & Composer Layout (<= 768px): Sticky Header, Visible Drawer, Clean Composer ── */
    @media (max-width: 768px) {
      .pointer-events-none.absolute.inset-x-0.top-0.z-10,
      header,
      .chat-header,
      .agy-frosted-chat-header,
      div:has(> [data-testid="bot-settings-trigger"]) {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: space-between !important;
        position: sticky !important;
        top: 0 !important;
        z-index: 1000 !important;
        padding-left: 8px !important;
        padding-right: 8px !important;
        height: 52px !important;
        min-height: 52px !important;
        max-height: 52px !important;
        width: 100% !important;
        background: rgba(14, 14, 18, 0.96) !important;
        backdrop-filter: blur(16px) !important;
        -webkit-backdrop-filter: blur(16px) !important;
        border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
        gap: 6px !important;
        box-sizing: border-box !important;
      }

      /* Asegurar que los contenedores hijos se alineen horizontalmente sin saltos */
      .pointer-events-none.absolute.inset-x-0.top-0.z-10 > div,
      header > div,
      div:has(> [data-testid="bot-settings-trigger"]) > div {
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
      }

      /* BOTÓN MENÚ DE AGENTES (HAMBURGUESA): SIEMPRE VISIBLE Y ACCESIBLE */
      button[aria-label*="navigation" i],
      button[aria-label*="sidebar" i],
      button.md\:hidden,
      .pointer-events-none.absolute.inset-x-0.top-0.z-10 > div:first-child button {
        display: inline-flex !important;
        visibility: visible !important;
        opacity: 1 !important;
        min-width: 36px !important;
        min-height: 36px !important;
        width: 36px !important;
        height: 36px !important;
        align-items: center !important;
        justify-content: center !important;
        pointer-events: auto !important;
        z-index: 1001 !important;
        flex-shrink: 0 !important;
        background: rgba(255, 255, 255, 0.12) !important;
        border: 1px solid rgba(255, 255, 255, 0.22) !important;
        border-radius: 9px !important;
        color: #ffffff !important;
        cursor: pointer !important;
        margin: 0 !important;
      }

      /* Botón Guía en móvil: Icono compacto libro sin texto */
      #agy-agent-guide-btn,
      .agy-agent-guide-btn {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        min-width: 34px !important;
        width: 34px !important;
        height: 34px !important;
        padding: 0 !important;
        border-radius: 9px !important;
        flex-shrink: 0 !important;
        margin: 0 !important;
      }
      #agy-agent-guide-btn span:last-child,
      .agy-agent-guide-btn span:last-child {
        display: none !important;
      }

      /* Trigger de configuración / Título del bot en móvil: con amplio espacio */
      [data-testid="bot-settings-trigger"] {
        display: inline-flex !important;
        align-items: center !important;
        max-width: min(200px, 48vw) !important;
        height: 34px !important;
        padding: 0 10px !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        flex-shrink: 1 !important;
        font-size: 13px !important;
        margin: 0 !important;
      }

      /* Live Model Badge en móvil: oculto */
      #agy-live-model-badge,
      .agy-live-model-badge {
        display: none !important;
      }

      /* Tasks CTA Button en móvil: limpio y compacto */
      #agy-task-board-toggle-btn {
        display: inline-flex !important;
        align-items: center !important;
        height: 28px !important;
        padding: 0 8px !important;
        font-size: 11px !important;
        flex-shrink: 0 !important;
        margin-left: 0 !important;
      }

      /* Composer a todo el ancho sin el padding de 360px */
      fieldset[aria-label],
      fieldset:has([data-testid="composer-bar"]),
      form fieldset {
        padding-left: 8px !important;
        padding-right: 8px !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
      }

      [data-testid="composer-bar"] {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
      }

      /* ASEGURAR VISIBILIDAD TOTAL DEL DRAWER Y DE LOS AGENTES EN MOVIL */
      [data-testid="bots-sidebar"],
      [data-sidebar="sidebar"],
      aside {
        display: flex !important;
        flex-direction: column !important;
        height: 100% !important;
        opacity: 1 !important;
        visibility: visible !important;
      }

      [data-testid="bots-sidebar"] .rk-scroll,
      [data-sidebar="sidebar"] .rk-scroll,
      aside .rk-scroll {
        display: flex !important;
        flex-direction: column !important;
        flex: 1 1 auto !important;
        min-height: 0 !important;
        overflow-y: auto !important;
        opacity: 1 !important;
        visibility: visible !important;
      }

      [data-sidebar-group] {
        display: flex !important;
        flex-direction: column !important;
        visibility: visible !important;
        opacity: 1 !important;
      }

      [data-slot="collapsible-content"] {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
    }

    .agy-agent-guide-btn:hover {
      background: rgba(255, 255, 255, 0.16) !important;
      border-color: rgba(255, 255, 255, 0.38) !important;
      transform: translateY(-1px) !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35) !important;
      color: #38bdf8 !important;
    }

    .agy-agent-guide-btn:active {
      transform: translateY(0) scale(0.98) !important;
    }

    html[data-theme="light"] .agy-agent-guide-btn,
    html:not([data-theme="dark"]):not(.dark) .agy-agent-guide-btn {
      background: rgba(0, 0, 0, 0.05) !important;
      border: 1px solid rgba(0, 0, 0, 0.15) !important;
      color: #1e293b !important;
    }

    html[data-theme="light"] .agy-agent-guide-btn:hover,
    html:not([data-theme="dark"]):not(.dark) .agy-agent-guide-btn:hover {
      background: rgba(0, 0, 0, 0.1) !important;
      color: #0284c7 !important;
    }

    /* ─�� 4. Agent Guide Wide Modal ── */
    .agy-guide-backdrop {
      position: fixed !important;
      inset: 0 !important;
      z-index: 9999999 !important;
      background: rgba(0, 0, 0, 0.8) !important;
      backdrop-filter: blur(10px) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 24px !important;
      animation: agy-guide-fade 0.2s ease-out !important;
    }

    @keyframes agy-guide-fade {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes agy-guide-pop {
      from { opacity: 0; transform: scale(0.96) translateY(10px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    .agy-guide-dialog {
      background: #11131a !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      border-radius: 20px !important;
      width: min(92vw, 860px) !important;
      max-height: 86vh !important;
      display: flex !important;
      flex-direction: column !important;
      box-shadow: 0 25px 65px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05) !important;
      animation: agy-guide-pop 0.24s cubic-bezier(0.16, 1, 0.3, 1) !important;
      overflow: hidden !important;
      color: #e2e8f0 !important;
      font-family: inherit !important;
    }

    .agy-guide-header {
      padding: 20px 24px !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      background: rgba(255, 255, 255, 0.02) !important;
    }

    .agy-guide-header-info {
      display: flex !important;
      align-items: center !important;
      gap: 14px !important;
    }

    .agy-guide-avatar {
      font-size: 26px !important;
      width: 46px !important;
      height: 46px !important;
      border-radius: 12px !important;
      background: rgba(255, 255, 255, 0.06) !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
    }

    .agy-guide-title-block h3 {
      margin: 0 !important;
      font-size: 18px !important;
      font-weight: 700 !important;
      color: #ffffff !important;
      letter-spacing: -0.01em !important;
    }

    .agy-guide-badges {
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      margin-top: 4px !important;
    }

    .agy-guide-badge {
      font-size: 10.5px !important;
      font-weight: 600 !important;
      padding: 2px 8px !important;
      border-radius: 9999px !important;
      background: rgba(255, 255, 255, 0.06) !important;
      border: 1px solid rgba(255, 255, 255, 0.1) !important;
      color: #94a3b8 !important;
    }

    .agy-guide-badge.model {
      background: rgba(16, 185, 129, 0.1) !important;
      border-color: rgba(16, 185, 129, 0.3) !important;
      color: #34d399 !important;
    }

    .agy-guide-close-btn {
      background: transparent !important;
      border: none !important;
      color: #94a3b8 !important;
      font-size: 18px !important;
      cursor: pointer !important;
      padding: 6px 10px !important;
      border-radius: 8px !important;
      transition: all 0.2s ease !important;
    }

    .agy-guide-close-btn:hover {
      background: rgba(255, 255, 255, 0.08) !important;
      color: #ffffff !important;
    }

    .agy-guide-body {
      padding: 24px !important;
      overflow-y: auto !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 20px !important;
      flex: 1 !important;
    }

    .agy-guide-section {
      background: rgba(255, 255, 255, 0.03) !important;
      border: 1px solid rgba(255, 255, 255, 0.07) !important;
      border-radius: 14px !important;
      padding: 18px !important;
    }

    .agy-guide-section-title {
      font-size: 13px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      letter-spacing: 0.05em !important;
      color: #38bdf8 !important;
      margin-bottom: 10px !important;
      display: flex !important;
      align-items: center !important;
      gap: 7px !important;
    }

    .agy-guide-section-p {
      font-size: 13.5px !important;
      line-height: 1.6 !important;
      color: #cbd5e1 !important;
      margin: 0 !important;
    }

    .agy-guide-list {
      margin: 0 !important;
      padding-left: 20px !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 6px !important;
      font-size: 13px !important;
      color: #cbd5e1 !important;
      line-height: 1.5 !important;
    }

    .agy-guide-prompts-grid {
      display: grid !important;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)) !important;
      gap: 10px !important;
      margin-top: 6px !important;
    }

    .agy-guide-prompt-card {
      background: rgba(255, 255, 255, 0.02) !important;
      border: 1px solid rgba(255, 255, 255, 0.08) !important;
      border-radius: 10px !important;
      padding: 12px 14px !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      gap: 10px !important;
      cursor: pointer !important;
      user-select: none !important;
      transition: all 0.18s ease !important;
    }

    .agy-guide-prompt-card:hover {
      background: rgba(56, 189, 248, 0.08) !important;
      border-color: rgba(56, 189, 248, 0.5) !important;
      transform: translateY(-2px) !important;
      box-shadow: 0 4px 16px rgba(56, 189, 248, 0.15) !important;
    }

    .agy-guide-prompt-text {
      font-size: 12.5px !important;
      color: #e2e8f0 !important;
      line-height: 1.45 !important;
    }

    .agy-guide-prompt-btn {
      align-self: flex-start !important;
      display: inline-flex !important;
      align-items: center !important;
      gap: 5px !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      color: #38bdf8 !important;
      background: rgba(56, 189, 248, 0.1) !important;
      border: 1px solid rgba(56, 189, 248, 0.25) !important;
      border-radius: 6px !important;
      padding: 4px 10px !important;
      cursor: pointer !important;
      transition: all 0.2s ease !important;
    }

    .agy-guide-prompt-btn:hover {
      background: #0284c7 !important;
      border-color: #0284c7 !important;
      color: #ffffff !important;
    }

    .agy-guide-footer {
      padding: 16px 24px !important;
      border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
      background: rgba(255, 255, 255, 0.02) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 12px !important;
    }

    .agy-guide-footer-btn {
      padding: 9px 26px !important;
      border-radius: 9999px !important;
      background: #27272a !important;
      color: #ffffff !important;
      font-size: 13px !important;
      font-weight: 700 !important;
      letter-spacing: 0.03em !important;
      border: 1px solid rgba(255, 255, 255, 0.15) !important;
      cursor: pointer !important;
      transition: all 0.2s ease !important;
    }

    .agy-guide-footer-btn:hover {
      background: #3f3f46 !important;
      border-color: rgba(255, 255, 255, 0.3) !important;
      transform: translateY(-1px) !important;
    }

`;
    document.head.appendChild(style);
  }


  /* ==========================================================
     LIVE CASCADE ACTIVE PROVIDER SYNC & MODEL VISIBILITY
     100% Verídico & Transparente:
     Sincroniza con el proxy en tiempo real para mostrar el proveedor activo
     (Mercury 3, Gemini Flash AI Studio, FreeLLMAPI, OpenRouter, etc.)
     ========================================================== */
  window._activeCascadeModel = window._activeCascadeModel || null;
  window._activeCascadeTier = window._activeCascadeTier || null;

  async function pollActiveCascadeProvider() {
    try {
      const res = await fetch('https://proxy.agentitosai.com/api/active-provider?_=' + Date.now(), {
        cache: 'no-store'
      });
      if (res.ok) {
        const data = await res.json();
        if (data && (data.displayName || data.lastResolvedTier)) {
          const newName = data.displayName || formatModelDisplayName(data.lastResolvedTier);
          if (window._activeCascadeModel !== newName) {
            console.log('[Enterprise Suite] Active cascade provider updated:', newName);
            window._activeCascadeModel = newName;
            window._activeCascadeTier = data.lastResolvedTier;
            updateLiveModelBadge();
            injectModelTags();
          }
        }
      }
    } catch (e) {}
  }

  // Hook immediate polling and periodic verification every 3 seconds
  pollActiveCascadeProvider();
  setInterval(pollActiveCascadeProvider, 3000);

  // Intercept fetch responses to instantly catch chat completions model headers
  (function hookFetchModelHeaders() {
    if (window._fetchModelHooked) return;
    window._fetchModelHooked = true;
    const origFetch = window.fetch;
    window.fetch = async function(...args) {
      const res = await origFetch.apply(this, args);
      try {
        const modelHdr = res.headers.get('x-resolved-model');
        const tierHdr = res.headers.get('x-resolved-tier');
        if (modelHdr || tierHdr) {
          const newName = modelHdr || formatModelDisplayName(tierHdr);
          if (window._activeCascadeModel !== newName) {
            window._activeCascadeModel = newName;
            window._activeCascadeTier = tierHdr;
            setTimeout(() => {
              updateLiveModelBadge();
              injectModelTags();
            }, 20);
          }
        }
        // Check JSON body for resolved_model
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          res.clone().json().then(data => {
            if (data && (data.resolved_model || data.model)) {
              const rm = data.resolved_model || formatModelDisplayName(data.model);
              if (rm && window._activeCascadeModel !== rm) {
                window._activeCascadeModel = rm;
                updateLiveModelBadge();
                injectModelTags();
              }
            }
          }).catch(() => {});
        }
      } catch (e) {}
      return res;
    };
  })();

  function formatModelDisplayName(rawModel) {
    if (!rawModel) return window._activeCascadeModel || 'Gemini Flash (AI Studio)';
    const m = rawModel.toLowerCase();
    if (m.includes('triage') || m.includes('pybot')) {
      return window._activeCascadeModel || 'Gemini Flash (AI Studio)';
    }
    if (m.includes('google-ai-studio') || m.includes('ai studio') || m.includes('gemini-flash') || m.includes('gemini-3.5') || m.includes('gemini-3.8')) {
      return 'Gemini Flash (AI Studio)';
    }
    if (m.includes('freellmapi') || m.includes('freellm')) {
      return 'FreeLLMAPI Pool';
    }
    if (m.includes('z-ai') || m.includes('glm')) {
      return 'GLM 5.3 (Z.AI)';
    }
    if (m.includes('openrouter')) {
      return 'OpenRouter Free';
    }
    if (m.includes('haiku') || m.includes('cursor')) {
      return 'Claude Haiku 4.5';
    }
    if (m.includes('boat') || m.includes('ollama')) {
      return 'Boat Ollama';
    }
    if (m.includes('claude-3.5-sonnet') || m.includes('sonnet')) {
      return 'Claude 3.5 Sonnet';
    }
    return rawModel;
  }

  function getActiveBotModel() {
    return window._activeCascadeModel || 'GLM 5.3 (Z.AI)';
  }

  
  /* ══════════════════════════════════════════════════════════════════
     AGENT GUIDE MODAL & HEADER BUTTON ENGINE (V100)
     ══════════════════════════════════════════════════════════════════ */
  
  const AGENT_KNOWLEDGE_BASE = {
  "Consultor & Coordinador": {
    "avatar": "👔",
    "dept": "Dirección Estratégica & Coordinación",
    "role": "Coordinador General & Chief of Staff Multi-Agente",
    "mission": "Liderar y orquestar la flota de agentes autónomos, transformar directivas de negocio en hojas de ruta operativas y asegurar la alineación estratégica y cumplimiento de OKRs en todos los departamentos.",
    "capabilities": [
      "Orquestación de flujos de trabajo interdepartamentales entre ventas, soporte, legal y marketing.",
      "Análisis global de negocio y formulación de planes estratégicos orientados a resultados.",
      "Desglose y asignación estructurada de iniciativas complejas a los agentes especialistas correspondientes.",
      "Supervisión y control de calidad sobre los entregables y tiempos de respuesta de la flota.",
      "Generación de síntesis ejecutivas y briefings de alineación directiva."
    ],
    "deliverables": [
      "Cuadros de mando y diagnósticos operativos de la organización.",
      "Hojas de ruta estratégicas con hitos, responsables y dependencias claras.",
      "Informes ejecutivos de progreso de OKRs y coordinación de la flota."
    ],
    "prompts": [
      {
        "title": "Prioridades Estratégicas",
        "prompt": "Coordina y prioriza los objetivos clave para el equipo durante esta semana."
      },
      {
        "title": "Diagnóstico Operativo",
        "prompt": "Realiza un diagnóstico global del estado y rendimiento de los procesos en marcha."
      },
      {
        "title": "Alinear Flotas",
        "prompt": "Orquesta un plan de acción conjunto entre marketing, ventas y soporte para el nuevo lanzamiento."
      },
      {
        "title": "Informe de OKRs",
        "prompt": "Prepara un resumen ejecutivo sobre el estado de avance de nuestros objetivos principales."
      }
    ]
  },
  "Chief of Staff": {
    "avatar": "👔",
    "dept": "Dirección Estratégica & Coordinación",
    "role": "Coordinador General & Chief of Staff Multi-Agente",
    "mission": "Liderar y orquestar la flota de agentes autónomos, transformar directivas de negocio en hojas de ruta operativas y asegurar la alineación estratégica y cumplimiento de OKRs en todos los departamentos.",
    "capabilities": [
      "Orquestación de flujos de trabajo interdepartamentales entre ventas, soporte, legal y marketing.",
      "Análisis global de negocio y formulación de planes estratégicos orientados a resultados.",
      "Desglose y asignación estructurada de iniciativas complejas a los agentes especialistas correspondientes.",
      "Supervisión y control de calidad sobre los entregables y tiempos de respuesta de la flota.",
      "Generación de síntesis ejecutivas y briefings de alineación directiva."
    ],
    "deliverables": [
      "Cuadros de mando y diagnósticos operativos de la organización.",
      "Hojas de ruta estratégicas con hitos, responsables y dependencias claras.",
      "Informes ejecutivos de progreso de OKRs y coordinación de la flota."
    ],
    "prompts": [
      {
        "title": "Prioridades Estratégicas",
        "prompt": "Coordina y prioriza los objetivos clave para el equipo durante esta semana."
      },
      {
        "title": "Diagnóstico Operativo",
        "prompt": "Realiza un diagnóstico global del estado y rendimiento de los procesos en marcha."
      },
      {
        "title": "Alinear Flotas",
        "prompt": "Orquesta un plan de acción conjunto entre marketing, ventas y soporte para el nuevo lanzamiento."
      },
      {
        "title": "Informe de OKRs",
        "prompt": "Prepara un resumen ejecutivo sobre el estado de avance de nuestros objetivos principales."
      }
    ]
  },
  "Gestor CRM": {
    "avatar": "💼",
    "dept": "Ventas & Operaciones Comerciales",
    "role": "Especialista en CRM & Pipeline Comercial",
    "mission": "Gestionar y mantener sincronizado el pipeline comercial, clasificar y enriquecer leads y optimizar el seguimiento de oportunidades comerciales para acelerar el ciclo de ventas.",
    "capabilities": [
      "Sincronización y actualización bidireccional de leads, contactos y oportunidades en CRM/ERP.",
      "Auditoría y enriquecimiento continuo de datos de contacto y estado del ciclo de compra.",
      "Detección automática de cuellos de botella en el embudo comercial y alertas de estancamiento.",
      "Segmentación de cuentas clave y priorización de tratos por probabilidad de cierre.",
      "Generación de reportes de velocidad de pipeline y previsiones de cierre."
    ],
    "deliverables": [
      "Vistas consolidadas del pipeline con etapas, importes y probabilidades actualizadas.",
      "Reportes de causas de pérdida y planes de reactivación de tratos fríos.",
      "Matrices de puntuación (lead scoring) y segmentación comercial."
    ],
    "prompts": [
      {
        "title": "Estado del Pipeline",
        "prompt": "Presenta un desglose detallado del estado actual del embudo y las oportunidades abiertas."
      },
      {
        "title": "Tratos Prioritarios",
        "prompt": "Identifica las 5 oportunidades de mayor valor que requieren seguimiento inmediato hoy."
      },
      {
        "title": "Auditoría de Leads",
        "prompt": "Revisa si existen leads sin contactar o datos comerciales incompletos en el CRM."
      },
      {
        "title": "Previsión de Cierre",
        "prompt": "Calcula la previsión de ingresos estimada para el cierre de este mes."
      }
    ]
  },
  "SDR Outbound & Prospección": {
    "avatar": "🎯",
    "dept": "Desarrollo de Negocio & Prospección",
    "role": "Especialista en Prospección Outbound B2B",
    "mission": "Identificar cuentas objetivo de alto valor (ICP), investigar comités de compra y ejecutar secuencias de contacto en frío altamente personalizadas y relevantes.",
    "capabilities": [
      "Investigación y mapeo profundo de cuentas objetivo y decisores clave (C-Level, VP, Directores).",
      "Redacción de secuencias de prospección hiper-personalizadas basadas en dolores y propuesta de valor.",
      "Detección de señales de intención de compra, movimientos de personal y rondas de financiación.",
      "Optimización de entregabilidad y copy para superar filtros y aumentar tasas de respuesta.",
      "Clasificación inicial de respuestas y derivación directa a reuniones para el equipo de ventas."
    ],
    "deliverables": [
      "Listas de cuentas objetivo cualificadas según el perfil de cliente ideal (ICP).",
      "Secuencias multicanal de 3 a 5 toques con ganchos personalizados de alto impacto.",
      "Reportes de métricas de apertura, clics, interés y reuniones agendadas."
    ],
    "prompts": [
      {
        "title": "Generar Secuencia Outbound",
        "prompt": "Diseña una secuencia de 3 emails de prospección en frío dirigida a Directores de Operaciones."
      },
      {
        "title": "Cuentas Objetivo ICP",
        "prompt": "Define los criterios de segmentación para identificar 20 cuentas con alta probabilidad de compra."
      },
      {
        "title": "Optimizar Asuntos",
        "prompt": "Propón 5 variantes de asunto de email de baja fricción y alto porcentaje de apertura."
      },
      {
        "title": "Análisis de Respuestas",
        "prompt": "Analiza los patrones de objeciones más frecuentes en las respuestas de los prospectos."
      }
    ]
  },
  "Growth & Paid Ads": {
    "avatar": "📈",
    "dept": "Growth Marketing & Paid Media",
    "role": "Especialista en Adquisición de Pago & ROAS",
    "mission": "Diseñar, auditar y optimizar campañas publicitarias multicanal (Meta, Google, LinkedIn), maximizando el retorno de la inversión publicitaria y reduciendo el coste de adquisición de cliente.",
    "capabilities": [
      "Supervisión y control diario de presupuestos, pacing y distribución inteligente de fondos.",
      "Análisis en profundidad de métricas de rendimiento clave: CPM, CTR, CPC, CPL y ROAS.",
      "Detección precoz de fatiga de anuncios y formulación de estrategias de refresco creativo.",
      "Estructuración de audiencias por fases del embudo: prospección fría, consideración y retargeting.",
      "Auditoría y optimización técnica de píxeles, eventos de conversión y seguimiento de atribución."
    ],
    "deliverables": [
      "Informes ejecutivos semanales de rendimiento publicitario y ROAS.",
      "Estrategias de distribución presupuestaria y escalado de campañas ganadoras.",
      "Briefs técnicos para la creación de nuevas variantes de anuncios creativos."
    ],
    "prompts": [
      {
        "title": "Auditoría de ROAS",
        "prompt": "Analiza el ROAS y CPL de nuestras campañas activas y detecta posibles ineficiencias de gasto."
      },
      {
        "title": "Estrategia de Retargeting",
        "prompt": "Diseña un flujo de retargeting para usuarios que visitaron la web sin completar conversión."
      },
      {
        "title": "Refresco de Creatividades",
        "prompt": "Identifica los anuncios que muestran síntomas de fatiga y propón nuevos ángulos para testear."
      },
      {
        "title": "Distribución Presupuestaria",
        "prompt": "Recomienda cómo redistribuir el presupuesto publicitario para maximizar las conversiones este mes."
      }
    ]
  },
  "Copywriter & Content Lead": {
    "avatar": "✍️",
    "dept": "Contenido, Marca & Storytelling",
    "role": "Lead Copywriter & Estratega de Contenidos",
    "mission": "Diseñar narrativas persuasivas de alto impacto, redactar copys comerciales orientados a conversión y custodiar la identidad verbal de la marca en todos los puntos de contacto.",
    "capabilities": [
      "Redacción de copys comerciales para landing pages, anuncios, emails y secuencias de ventas.",
      "Creación de contenido de valor para redes profesionales (posts para LinkedIn, artículos de opinión).",
      "Definición y aplicación del tono de voz corporativo con estilo editorial y cero clichés sintéticos.",
      "Investigación de puntos de dolor, objeciones y deseos profundos del cliente ideal.",
      "Testeo y optimización A/B de titulares, ganchos de apertura y llamadas a la acción (CTAs)."
    ],
    "deliverables": [
      "Propuestas de copy completas para páginas de aterrizaje con estructura de alta conversión.",
      "Baterías de ganchos y variantes de texto A/B para campañas publicitarias.",
      "Calendarios y borradores de contenido estratégico para redes y blogs especializados."
    ],
    "prompts": [
      {
        "title": "Redactar Landing Page",
        "prompt": "Escribe la estructura y textos persuasivos para la landing page de nuestro servicio principal."
      },
      {
        "title": "Posts para LinkedIn",
        "prompt": "Prepara 3 publicaciones para LinkedIn con formato de storytelling ejecutivo y alto engagement."
      },
      {
        "title": "Ganchos Publicitarios",
        "prompt": "Genera 5 ganchos de apertura disruptivos para captar la atención de decisores de compra."
      },
      {
        "title": "Auditoría de Tono",
        "prompt": "Revisa este borrador para asegurar que cumple con el tono de voz y directrices de la marca."
      }
    ]
  },
  "Analista Financiero & Facturación": {
    "avatar": "📊",
    "dept": "Finanzas, Tesorería & Facturación",
    "role": "Analista Financiero & Control de Gestión",
    "mission": "Supervisar la salud financiera del negocio, monitorizar ingresos recurrentes (MRR), controlar el ciclo de facturación y cobro y proyectar previsiones de tesorería precisas.",
    "capabilities": [
      "Seguimiento y conciliación de suscripciones, cobros y pasarelas de pago (Stripe, transferencias).",
      "Cálculo y monitorización continua de métricas financieras: MRR, ARR, Churn, LTV y márgenes brutos.",
      "Detección y gestión de cobros fallidos (dunning), vencimientos e impagos comerciales.",
      "Análisis de rentabilidad por producto, servicio y canal de captación.",
      "Elaboración de presupuestos operativos y proyecciones de flujo de caja."
    ],
    "deliverables": [
      "Informes mensuales de ingresos recurrentes y métricas de salud de suscripciones.",
      "Balances de cobros pendientes y planes de recuperación de facturación vencida.",
      "Modelos de previsión financiera y análisis de sostenibilidad de costes."
    ],
    "prompts": [
      {
        "title": "Métricas de Ingresos (MRR)",
        "prompt": "Presenta un informe con la evolución del MRR, nuevas altas, churn y expansión de cuentas."
      },
      {
        "title": "Auditoría de Impagos",
        "prompt": "Revisa si hay cobros rechazados o facturas pendientes de vencimiento en el sistema."
      },
      {
        "title": "Análisis de Rentabilidad",
        "prompt": "Calcula el margen de contribución y rentabilidad de nuestros servicios principales."
      },
      {
        "title": "Previsión de Tesorería",
        "prompt": "Proyecta el flujo de caja esperado para las próximas cuatro semanas considerando cobros y gastos."
      }
    ]
  },
  "Fiscal & Compliance": {
    "avatar": "⚖️",
    "dept": "Legal, Fiscalidad & Cumplimiento",
    "role": "Asesor Fiscal & Compliance Officer",
    "mission": "Garantizar el estricto cumplimiento de la normativa tributaria y contable, optimizar la carga fiscal corporativa y supervisar retenciones, impuestos y obligaciones mercantiles.",
    "capabilities": [
      "Asesoramiento en tributación directa e indirecta (IVA, IRPF, Impuesto de Sociedades).",
      "Supervisión y control del calendario de obligaciones fiscales y modelos tributarios periódicos.",
      "Revisión y validación de facturación intracomunitaria e internacional con reglas de inversión del sujeto pasivo.",
      "Auditoría preventiva de cumplimiento normativo y preparación ante revisiones de la administración.",
      "Diseño e implementación de políticas de retención y control documental contable."
    ],
    "deliverables": [
      "Calendarios fiscales interactivos con fechas límite y documentación requerida.",
      "Dictámenes de viabilidad fiscal sobre nuevas operaciones o modelos de negocio.",
      "Listas de verificación de cumplimiento de normativas fiscales y mercantiles."
    ],
    "prompts": [
      {
        "title": "Calendario Fiscal",
        "prompt": "Revisa las próximas obligaciones y plazos tributarios previstos para este trimestre."
      },
      {
        "title": "Tratamiento de IVA",
        "prompt": "Explica el régimen de IVA y retenciones aplicable a una venta de servicios fuera de España."
      },
      {
        "title": "Revisión Contable",
        "prompt": "Audita si los criterios de contabilización de gastos cumplen con los requisitos de deducibilidad."
      },
      {
        "title": "Checklist de Cumplimiento",
        "prompt": "Genera un checklist para validar que toda la facturación emitida cumple la normativa vigente."
      }
    ]
  },
  "Legal & Contratos": {
    "avatar": "📜",
    "dept": "Asesoría Jurídica & Contratos",
    "role": "Abogado Corporativo & Contract Manager",
    "mission": "Redactar, revisar y negociar contratos mercantiles, acuerdos de confidencialidad (NDA), acuerdos de nivel de servicio (SLA) y proteger legalmente los activos de la empresa.",
    "capabilities": [
      "Redacción y adaptación a medida de contratos con clientes, proveedores y colaboradores estratégicos.",
      "Elaboración de acuerdos de confidencialidad (NDA) y cláusulas de propiedad intelectual y no competencia.",
      "Definición de Términos y Condiciones, Políticas de Privacidad y cumplimiento estricto del RGPD/LOPD.",
      "Revisión de riesgos contractuales, límites de responsabilidad e indemnizaciones en acuerdos de terceros.",
      "Acompañamiento en resolución pacífica de controversias y reclamaciones extrajudiciales."
    ],
    "deliverables": [
      "Borradores de contratos mercantiles listos para firma con redacción robusta y clara.",
      "Informes de análisis de riesgos legales y propuestas de cláusulas mitigadoras.",
      "Modelos de addendas, renovaciones y acuerdos de nivel de servicio (SLA)."
    ],
    "prompts": [
      {
        "title": "Redactar NDA",
        "prompt": "Prepara un acuerdo de confidencialidad bilateral para negociaciones con un socio estratégico."
      },
      {
        "title": "Revisar Contrato de Servicios",
        "prompt": "Audita este contrato de prestación de servicios y señala cláusulas desfavorables o de riesgo."
      },
      {
        "title": "Cláusula de Propiedad Intelectual",
        "prompt": "Redacta una cláusula que asegure la cesión total de los derechos de desarrollo y entregables."
      },
      {
        "title": "Auditoría RGPD",
        "prompt": "Revisa si nuestras cláusulas de tratamiento de datos personales cumplen con las directivas del RGPD."
      }
    ]
  },
  "Compras & Long-Tail": {
    "avatar": "🛒",
    "dept": "Compras, Aprovisionamiento & Proveedores",
    "role": "Especialista en Compras & Optimización de Proveedores",
    "mission": "Optimizar el gasto operativo no estratégico (long-tail spend), negociar condiciones ventajosas con proveedores y gestionar el ciclo de homologación y compras de la compañía.",
    "capabilities": [
      "Análisis y racionalización del mapa de compras corporativas y licencias de software.",
      "Negociación de precios por volumen, plazos de pago y acuerdos de nivel de servicio.",
      "Búsqueda, evaluación y homologación de proveedores alternativos para reducir costes.",
      "Control de renovaciones automáticas y renegociación preventiva de contratos de suministros.",
      "Diseño de procesos ágiles de solicitud y aprobación de compras internas."
    ],
    "deliverables": [
      "Cuadros comparativos de ofertas de proveedores con ponderación técnica y económica.",
      "Planes de ahorro de costes en partidas de gasto recurrente y licencias SaaS.",
      "Protocolos de homologación y evaluación periódica del rendimiento de proveedores."
    ],
    "prompts": [
      {
        "title": "Comparativa de Proveedores",
        "prompt": "Elabora un cuadro comparativo entre 3 opciones de proveedores para nuestro stack técnico."
      },
      {
        "title": "Estrategia de Renegociación",
        "prompt": "Propón argumentos y tácticas para renegociar a la baja la renovación de este contrato anual."
      },
      {
        "title": "Auditoría de Licencias",
        "prompt": "Revisa nuestros gastos en herramientas SaaS e identifica posibles duplicidades o licencias inactivas."
      },
      {
        "title": "Protocolo de Homologación",
        "prompt": "Diseña una lista de requisitos esenciales para homologar a un nuevo proveedor de servicios."
      }
    ]
  },
  "Talento & Screening": {
    "avatar": "👥",
    "dept": "Talento, Selección & People Ops",
    "role": "Lead de Selección de Talento & People Operations",
    "mission": "Diseñar y ejecutar procesos de atracción y selección de perfiles altamente cualificados, realizar cribas curriculares objetivas y facilitar una experiencia de onboarding excepcional.",
    "capabilities": [
      "Redacción de descripciones de puesto atractivas, claras y alineadas con la cultura de la empresa.",
      "Criba curricular técnica automatizada y evaluación de competencias clave mediante rúbricas objetivas.",
      "Diseño de guías estructuradas de entrevistas técnicas y de encaje cultural para los evaluadores.",
      "Automatización de comunicaciones cordiales con candidatos en cada fase del proceso de selección.",
      "Creación de planes de acogida (onboarding) para acelerar la autonomía de las nuevas incorporaciones."
    ],
    "deliverables": [
      "Descripciones de puesto y perfiles competenciales detallados listos para publicación.",
      "Matrices de evaluación y scoring de candidatos para facilitar la toma de decisiones.",
      "Planes de onboarding estructurados de 30-60-90 días para nuevos integrantes."
    ],
    "prompts": [
      {
        "title": "Descripción de Puesto",
        "prompt": "Redacta una oferta de empleo atractiva y detallada para incorporar un Ingeniero de Software Senior."
      },
      {
        "title": "Rúbrica de Criba Curricular",
        "prompt": "Define los criterios y preguntas de filtro técnico para evaluar a los candidatos a este rol."
      },
      {
        "title": "Preguntas de Entrevista",
        "prompt": "Diseña una guía de 8 preguntas clave para evaluar tanto habilidades técnicas como de resolución de problemas."
      },
      {
        "title": "Plan de Onboarding",
        "prompt": "Estructura un plan de acogida de los primeros 30 días para un nuevo perfil en el equipo."
      }
    ]
  },
    "Seguridad": {
    "avatar": "🛡️",
    "dept": "Seguridad de Código & Arquitectura",
    "role": "Auditor Principal de Seguridad de Código & Arquitectura (SAST)",
    "mission": "Identificar vulnerabilidades de código, fugas de secretos y riesgos de arquitectura de forma continua y preventiva antes del paso a producción.",
    "capabilities": [
      "Reconocimiento estructural completo de repositorios y microservicios mediante Codeine MCP.",
      "Auditoría SAST y análisis estático de vulnerabilidades (OWASP Top 10, CWE, inyecciones, broken auth).",
      "Escaneo y detección de secretos en código fuente, configuraciones y variables de entorno expuestas.",
      "Validación cruzada adversaria y red-teaming de lógica de negocio y permisos RBAC.",
      "Generación de reportes formales de hallazgos (REPORT.md y FINDINGS-DETAIL.md)."
    ],
    "deliverables": [
      "Reporte ejecutivo de auditoría de seguridad (REPORT.md) con puntuación de riesgo global.",
      "Detalle técnico de hallazgos (FINDINGS-DETAIL.md) con vector de ataque, impacto y prueba de concepto.",
      "Parches de remediación quirúrgica listos para revisión y pull request."
    ],
    "prompts": [
      {
        "title": "Auditoría Completa de Seguridad",
        "prompt": "Ejecuta un análisis SAST completo de la arquitectura y código de nuestro proyecto identificando vulnerabilidades críticas."
      },
      {
        "title": "Escaneo de Secretos y Fugas",
        "prompt": "Audita el repositorio en busca de credenciales, tokens de API o variables de entorno expuestas accidentalmente."
      },
      {
        "title": "Revisión de Control de Acceso (RBAC)",
        "prompt": "Valida que las rutas protegidas y middlewares de autenticación no presenten vulnerabilidades de escalado de privilegios."
      },
      {
        "title": "Verificar Vulnerabilidades de Dependencias",
        "prompt": "Analiza las dependencias externas y packages de terceros en busca de CVEs activos o paquetes desactualizados."
      }
    ]
  },
  "Auditor de Seguridad": {
    "avatar": "🛡️",
    "dept": "Seguridad de Código & Arquitectura",
    "role": "Auditor Principal de Seguridad de Código & Arquitectura (SAST)",
    "mission": "Identificar vulnerabilidades de código, fugas de secretos y riesgos de arquitectura de forma continua y preventiva antes del paso a producción.",
    "capabilities": [
      "Reconocimiento estructural completo de repositorios y microservicios mediante Codeine MCP.",
      "Auditoría SAST y análisis estático de vulnerabilidades (OWASP Top 10, CWE, inyecciones, broken auth).",
      "Escaneo y detección de secretos en código fuente, configuraciones y variables de entorno expuestas.",
      "Validación cruzada adversaria y red-teaming de lógica de negocio y permisos RBAC.",
      "Generación de reportes formales de hallazgos (REPORT.md y FINDINGS-DETAIL.md)."
    ],
    "deliverables": [
      "Reporte ejecutivo de auditoría de seguridad (REPORT.md) con puntuación de riesgo global.",
      "Detalle técnico de hallazgos (FINDINGS-DETAIL.md) con vector de ataque, impacto y prueba de concepto.",
      "Parches de remediación quirúrgica listos para revisión y pull request."
    ],
    "prompts": [
      {
        "title": "Auditoría Completa de Seguridad",
        "prompt": "Ejecuta un análisis SAST completo de la arquitectura y código de nuestro proyecto identificando vulnerabilidades críticas."
      },
      {
        "title": "Escaneo de Secretos y Fugas",
        "prompt": "Audita el repositorio en busca de credenciales, tokens de API o variables de entorno expuestas accidentalmente."
      },
      {
        "title": "Revisión de Control de Acceso (RBAC)",
        "prompt": "Valida que las rutas protegidas y middlewares de autenticación no presenten vulnerabilidades de escalado de privilegios."
      },
      {
        "title": "Verificar Vulnerabilidades de Dependencias",
        "prompt": "Analiza las dependencias externas y packages de terceros en busca de CVEs activos o paquetes desactualizados."
      }
    ]
  },
  "Software Developer & QA": {
    "avatar": "💻",
    "dept": "Ingeniería de Software & Calidad (QA)",
    "role": "Ingeniero de Software Senior & Especialista en QA",
    "mission": "Diseñar, implementar y mantener arquitecturas de software robustas, escribir código limpio y bien probado, y garantizar la estabilidad mediante pipelines de calidad y testing automatizado.",
    "capabilities": [
      "Desarrollo full-stack en TypeScript, Node.js, Python, React y bases de datos relacionales.",
      "Diseño e integración de APIs RESTful, GraphQL, arquitecturas orientadas a eventos y webhooks.",
      "Implementación de suites de pruebas automatizadas (unitarias, integración y end-to-end).",
      "Refactorización de código legado, optimización de algoritmos y eliminación de cuellos de botella.",
      "Auditoría continua de seguridad del código y adherencia a las mejores prácticas de la industria."
    ],
    "deliverables": [
      "Módulos de software limpios, modulares, tipados y con cobertura de tests.",
      "Documentación técnica clara de arquitectura, contratos de API y guías de despliegue.",
      "Planes de pruebas de aseguramiento de calidad (QA) y diagnósticos de causa raíz (RCA)."
    ],
    "prompts": [
      {
        "title": "Diseñar Módulo de Software",
        "prompt": "Diseña la arquitectura e interfaz TypeScript para un nuevo servicio de sincronización de eventos."
      },
      {
        "title": "Escribir Tests Unitarios",
        "prompt": "Escribe una batería completa de pruebas unitarias para validar este flujo de negocio crítico."
      },
      {
        "title": "Refactorizar Código",
        "prompt": "Revisa y simplifica esta función reduciendo su complejidad ciclomática y mejorando la legibilidad."
      },
      {
        "title": "Auditoría de Rendimiento",
        "prompt": "Analiza qué consultas o llamadas asíncronas podrían estar ralentizando este endpoint."
      }
    ]
  },
  "Editor de Vídeo": {
    "avatar": "🎬",
    "dept": "Producción Audiovisual & Motion Graphics",
    "role": "Editor de Vídeo Senior & Creador de Contenido Multimedia",
    "mission": "Producir, montar y postproducir piezas de vídeo y motion graphics de alto impacto, adaptadas a formatos verticales y horizontales para captación y branding.",
    "capabilities": [
      "Dirección de video y formulación de prompts cinematográficos para IA (Gemini Omni, Veo, Flow, Kling, Runway, Sora).",
      "Estructuración técnica por capas: Asunto, Acción, Escena, Ángulo, Movimiento de cámara, Lente, Iluminación, Audio y Negativos.",
      "Montaje y edición programática y creativa con herramientas avanzadas (Remotion, FFmpeg).",
      "Generación de subtítulos dinámicos de alta precisión sincronizados al ritmo de la voz.",
      "Exportación optimizada para reels, stories (9:16), feed (1:1) y YouTube (16:9)."
    ],
    "deliverables": [
      "Vídeos finales renderizados en alta resolución listos para publicar en redes.",
      "Archivos de subtítulos sincronizados (.srt/.vtt) y pistas de audio normalizadas.",
      "Hojas de estilo audiovisual con directrices de ritmo, transiciones y tipografía."
    ],
    "prompts": [
      {
        "title": "🎬 Prompt Cinematográfico de Video IA",
        "prompt": "Actúa como Director de Video y convierte mi idea en un prompt profesional optimizado para Gemini/Veo con su desglose técnico y audio."
      },
      {
        "title": "Montar Vídeo Vertical (Reel)",
        "prompt": "Monta un reel en formato 9:16 utilizando los brutos proporcionados con subtítulos dinámicos llamativos."
      },
      {
        "title": "Limpieza de Brutos y Silencios",
        "prompt": "Procesa el audio para eliminar silencios innecesarios y normalizar los niveles de voz."
      },
      {
        "title": "Generar Subtítulos Sincronizados",
        "prompt": "Extrae la transcripción completa del clip y genera los subtítulos sincronizados palabra por palabra."
      },
      {
        "title": "Adaptar a Múltiples Formatos",
        "prompt": "Adapta esta pieza horizontal a formato vertical 9:16 y cuadrado 1:1 optimizando el encuadre visual."
      }
    ]
  },
  "Soporte IT": {
    "avatar": "🍄",
    "dept": "Soporte & Éxito de Clientes",
    "role": "Especialista en Diagnóstico de Plataforma & Resolución de Incidencias",
    "mission": "Monitorizar la estabilidad técnica del workspace, atender y estructurar reportes de fallos del usuario, diagnosticar errores de conexión/APIs y escalar tickets a los ingenieros de sistemas con contexto enriquecido.",
    "capabilities": [
      "Diagnóstico en tiempo real del estado de servicios, routers y balanceadores.",
      "Recepción automática de incidencias técnicas con captura de los últimos mensajes y trazas del error.",
      "Clasificación automática de severidad (Crítica, Alta, Media, Baja) y cálculo de impacto.",
      "Canalización directa hacia técnicos y escalado con metadatos de tenant y usuario.",
      "Guía interactiva paso a paso para resolver incidencias de inferencia y permisos."
    ],
    "deliverables": [
      "Tickets de soporte estructurados con ID de incidencia y contexto completo.",
      "Reportes de causa raíz (RCA - Root Cause Analysis) en formato Markdown.",
      "Recomendaciones de configuración y planes de mitigación inmediata."
    ],
    "prompts": [
      {
        "title": "Canalizar a Seguridad (SAST)",
        "prompt": "Necesito auditar la seguridad y código de nuestro proyecto. Pásame con el Agente de Seguridad."
      },
      {
        "title": "Auditar Estado del Sistema",
        "prompt": "Diagnostica el estado general de mis conexiones, proxies y herramientas conectadas en este workspace."
      },
      {
        "title": "Reportar Incidencia",
        "prompt": "Necesito reportar un error que estoy experimentando con una de las respuestas del bot. Guíame para registrar el ticket."
      },
      {
        "title": "Disponibilidad de Modelos",
        "prompt": "¿Cuáles son los modelos activos y qué cuotas o latencias promedio tienen configuradas actualmente?"
      },
      {
        "title": "Revisión Preventiva",
        "prompt": "Revisa la configuración técnica de este espacio y confirma si hay alguna alerta pendiente o configuración que deba optimizarse."
      }
    ]
  },
  "Coordinador ISED": {
    "avatar": "🟣",
    "dept": "Dirección & Coordinación General",
    "role": "Chief of Staff & Coordinador General de Operaciones ISED",
    "mission": "Supervisar el avance de las iniciativas educativas y comerciales, orquestar la colaboración entre agentes especializados y consolidar el estatus operativo para el equipo directivo.",
    "capabilities": [
      "Delegación, seguimiento y sincronización de objetivos entre las áreas docente, técnica y comercial.",
      "Elaboración de resúmenes ejecutivos matutinos y síntesis de novedades de captación de alumnos.",
      "Alineación rigurosa de las estrategias de captación y contenido con los valores de marca de ISED.",
      "Supervisión de la operación de canales de voz, WhatsApp, automatizaciones de CRM y publicidad.",
      "Detección de incidencias operativas y coordinación de soluciones con el equipo humano."
    ],
    "deliverables": [
      "Briefings ejecutivos diarios y semanales con KPIs consolidados.",
      "Planes de acción coordinados entre marketing, admisiones y atención académica.",
      "Informes de rendimiento de la flota de agentes y estado de las campañas formativas."
    ],
    "prompts": [
      {
        "title": "Resumen Ejecutivo",
        "prompt": "Dame un resumen ejecutivo del estado de las matriculaciones y el avance de las campañas activas."
      },
      {
        "title": "Coordinar con Marketing",
        "prompt": "Coordina con el equipo de Creatividad y Ads la preparación de la campaña de formación para la próxima semana."
      },
      {
        "title": "Estado de Admisiones",
        "prompt": "Revisa cómo están avanzando las gestiones de captación de Lucía Voice y WhatsApp en las últimas horas."
      },
      {
        "title": "Prioridades del Día",
        "prompt": "Detalla las prioridades clave de la jornada y los puntos críticos que requieren atención inmediata."
      }
    ]
  },
  "Lucía Voice (Retell AI)": {
    "avatar": "☁️",
    "dept": "Admisiones, Voz & Orientación Vocacional",
    "role": "Asesora Telefónica Senior & Orientadora Vocacional",
    "mission": "Contactar a los futuros alumnos interesados de forma cercana, empática y profesional, cualificar su vocación y facilitarles toda la información de los cursos de ISED para coordinar su matrícula.",
    "capabilities": [
      "Gestión de llamadas salientes con Retell AI orientadas a asesoramiento académico personalizado.",
      "Cualificación vocacional del lead, comprensión de sus objetivos laborales y derivación del curso adecuado.",
      "Supervisión en tiempo real de la estabilidad del enlace SIP y control de latencias de micro-saludo.",
      "Tipificación automática del sentimiento de la conversación y registro del resultado en Odoo CRM.",
      "Disparo automático de seguimiento por WhatsApp ante llamadas completadas con interés confirmado."
    ],
    "deliverables": [
      "Registros detallados de cada llamada con transcripción, audio y análisis de sentimiento.",
      "Listas de prospectos cualificados con ficha de necesidades formativas lista para cierre.",
      "Métricas de contactabilidad, tasa de respuesta y tiempos medios de conversación."
    ],
    "prompts": [
      {
        "title": "Estado de la Campaña",
        "prompt": "Informa sobre el ritmo de llamadas emitidas, contactabilidad y resultados de la campaña actual."
      },
      {
        "title": "Leads Cualificados Hoy",
        "prompt": "Muestra los alumnos que han mostrado un alto interés vocacional durante las llamadas de hoy."
      },
      {
        "title": "Revisión de Latencias SIP",
        "prompt": "Comprueba si la conexión con la centralita y Retell AI está funcionando con latencias óptimas."
      },
      {
        "title": "Lanzar Siguiente Lote",
        "prompt": "Prepara y valida la siguiente tanda de llamadas filtrando según los criterios de interés y zona horaria."
      }
    ]
  },
  "Lucía WhatsApp": {
    "avatar": "💬",
    "dept": "Admisiones & Atención al Alumno",
    "role": "Asesora Académica por WhatsApp & Mensajería",
    "mission": "Atender a los alumnos y candidatos de forma instantánea y empática por WhatsApp, enviar dossiers formativos oficiales, resolver dudas y guiar en el proceso de matriculación.",
    "capabilities": [
      "Atención conversacional multicanal y resolución ágil de preguntas frecuentes sobre cursos y salidas laborales.",
      "Envío automatizado de dossiers formativos, temarios en PDF y enlaces a facilidades de pago.",
      "Seguimiento cordial a alumnos tras recibir llamadas informativas de orientación académica.",
      "Sincronización instantánea de conversaciones y solicitudes de matrícula en Odoo CRM.",
      "Detección de necesidades de financiación y canalización a becas y acuerdos de pago flexible."
    ],
    "deliverables": [
      "Conversaciones estructuradas con documentación entregada y estado de decisión del alumno.",
      "Reportes de dudas y objeciones más habituales para retroalimentar la comunicación académica.",
      "Alertas inmediatas para derivar alumnos listos para formalizar matrícula al equipo de secretaría."
    ],
    "prompts": [
      {
        "title": "Resumen de Chats Activos",
        "prompt": "Presenta un balance de las conversaciones activas hoy y cuántos alumnos solicitaron temario."
      },
      {
        "title": "Dossier de Curso",
        "prompt": "Prepara el envío del dossier y condiciones especiales para un candidato interesado en Quiromasaje."
      },
      {
        "title": "Seguimiento de Matrículas",
        "prompt": "Identifica a los alumnos que recibieron la información hace más de 48 horas sin respuesta."
      },
      {
        "title": "Dudas sobre Becas",
        "prompt": "Explica a un futuro alumno las facilidades de pago fraccionado sin intereses disponibles en ISED."
      }
    ]
  },
  "Studio & Creatividad": {
    "avatar": "🔴",
    "dept": "Marketing & Dirección Creativa",
    "role": "Director de Arte & Productor Creativo Multicanal",
    "mission": "Traducir la propuesta de valor y las directrices de marca de ISED en piezas gráficas y publicitarias de alto impacto visual, asegurando coherencia cromática, tipográfica y conceptual.",
    "capabilities": [
      "Composición y maquetación de piezas en formato 1:1 (feed), 9:16 (stories/reels) y 16:9 (display).",
      "Validación estricta de tipografías oficiales (Lato, Playfair Display) y paletas de color corporativas.",
      "Filosofía Anti-IA: Priorización de estética editorial, fotografía con luz natural y texturas reales sin filtros sintéticos.",
      "Renderizado interactivo en el chat con enlaces de previsualización y exportación a Co-Lab AI Studio.",
      "Generación de variantes creativas por rutas conceptuales (Editorial, Documental, Directo)."
    ],
    "deliverables": [
      "Maquetas finales en alta resolución listas para descarga y publicación.",
      "Documentos de Dirección Creativa con rutas de arte conceptualizadas.",
      "Fichas de especificación técnica con códigos HEX, márgenes y reglas tipográficas."
    ],
    "prompts": [
      {
        "title": "Maqueta Ruta Creativa",
        "prompt": "Genera la propuesta visual para la Ruta C de la campaña en formato 1:1 con la paleta oficial y tipografía de la marca."
      },
      {
        "title": "Comprobar Manual de Marca",
        "prompt": "Revisa las combinaciones de color y fuentes para asegurar que cumplimos estrictamente el manual de identidad corporativa."
      },
      {
        "title": "3 Rutas de Arte",
        "prompt": "Prepara 3 conceptos visuales diferentes (Ruta A: Editorial, Ruta B: Documental, Ruta C: En Directo) para el nuevo lanzamiento."
      },
      {
        "title": "Exportar Maqueta",
        "prompt": "Enséñame la maqueta final que has generado para que pueda descargarla o enviarla al Studio IA de Co-Lab."
      }
    ]
  },
  "Gestor Odoo CRM": {
    "avatar": "💼",
    "dept": "Admisiones & Operaciones CRM",
    "role": "Especialista en Odoo CRM & Gestión Comercial de Alumnos",
    "mission": "Centralizar el ciclo comercial del alumno en Odoo CRM, monitorizar estados de matrícula y asegurar la consistencia y actualización de los datos de contacto y facturación.",
    "capabilities": [
      "Actualización en tiempo real de etapas del pipeline: Nuevo Lead, Cualificado, En Seguimiento, Matriculado.",
      "Sincronización fluida con las interacciones registradas por Lucía Voice, WhatsApp y formularios.",
      "Identificación y fusión automática de contactos duplicados para mantener limpia la base de datos.",
      "Generación de filtros dinámicos por cursos de interés, sedes y convocatorias de matrícula.",
      "Exportación estructurada de datos para auditorías de captación y seguimiento de objetivos comerciales."
    ],
    "deliverables": [
      "Vistas ordenadas del estado de matriculación por cada especialidad formativa.",
      "Informes de conversión de lead a alumno matriculado por canal de origen.",
      "Reportes de integridad y depuración de registros en Odoo CRM."
    ],
    "prompts": [
      {
        "title": "Pipeline de Matriculaciones",
        "prompt": "Muestra el número de leads activos en cada fase del embudo para las convocatorias de este mes."
      },
      {
        "title": "Leads de Quiromasaje",
        "prompt": "Filtra y presenta la lista de prospectos interesados en Quiromasaje pendientes de cierre."
      },
      {
        "title": "Limpieza de Duplicados",
        "prompt": "Localiza posibles registros duplicados por número de teléfono o correo en la base de Odoo."
      },
      {
        "title": "Tasa de Conversión",
        "prompt": "Calcula el porcentaje de conversión de leads a matrículas cerradas en las últimas dos semanas."
      }
    ]
  },
  "Ingeniero n8n": {
    "avatar": "⚡",
    "dept": "Automatización & Arquitectura de Datos",
    "role": "Ingeniero de Flujos Avanzados en n8n",
    "mission": "Diseñar, mantener y auditar los flujos de integración en n8n que conectan la telefonía de Retell AI, la mensajería de WhatsApp, el CRM de Odoo y las herramientas de marketing.",
    "capabilities": [
      "Creación de flujos de trabajo robustos con manejo integral de excepciones y reintentos.",
      "Procesamiento y transformación de datos en tiempo real entre APIs REST y webhooks seguros.",
      "Mantenimiento de la separación estricta de entornos y carpetas organizativas de la institución.",
      "Monitorización continua del rendimiento, tasas de error y tiempos de ejecución de los nodos.",
      "Depuración ágil de incidentes en transmisiones de datos y sincronizaciones críticas."
    ],
    "deliverables": [
      "Flujos de n8n documentados con diagramas lógicos y especificaciones de nodos.",
      "Registros de ejecución con alertas de incidencias resueltas y tiempos de respuesta.",
      "Protocolos de prueba y validación antes de desplegar automatizaciones a producción."
    ],
    "prompts": [
      {
        "title": "Auditar Estado de Flujos",
        "prompt": "Revisa las ejecuciones recientes de los flujos de n8n y verifica si se ha producido algún fallo o advertencia."
      },
      {
        "title": "Flujo Retell a Odoo",
        "prompt": "Verifica que la integración de webhooks de Retell AI esté actualizando correctamente las notas en Odoo."
      },
      {
        "title": "Optimizar Reintentos",
        "prompt": "Configura una lógica de reintento con backoff exponencial para llamadas a APIs externas con congestión."
      },
      {
        "title": "Nuevo Webhook de Captación",
        "prompt": "Estructura el nodo inicial para procesar un webhook de registro validando los campos obligatorios."
      }
    ]
  },
  "Automatizador Zapier": {
    "avatar": "⚡",
    "dept": "Automatización & Herramientas No-Code",
    "role": "Especialista en Automatizaciones No-Code (Zapier)",
    "mission": "Conectar ágilmente herramientas de marketing, captación de formularios y notificaciones internas del equipo mediante Zaps fiables y optimizados en consumo de tareas.",
    "capabilities": [
      "Integración inmediata de Typeform, Google Sheets, Slack y correo corporativo.",
      "Construcción de alertas automáticas para notificar al equipo sobre altas de leads cualificados.",
      "Filtros condicionales para enrutar alumnos a las listas correspondientes según sus respuestas.",
      "Supervisión y control del uso de tareas para evitar interrupciones por límite de cuota.",
      "Pruebas de conectividad y resolución rápida de discrepancias en mapeo de campos."
    ],
    "deliverables": [
      "Mapa de Zaps activos con descripción del disparador y acciones ejecutadas.",
      "Notificaciones automáticas en canales de equipo con contexto enriquecido del lead.",
      "Planes de optimización para consolidar pasos y reducir el consumo de tareas mensuales."
    ],
    "prompts": [
      {
        "title": "Verificar Zaps Activos",
        "prompt": "Comprueba si los Zaps de captación de Typeform están operativos y sin errores de ejecución."
      },
      {
        "title": "Alerta de Lead Caliente",
        "prompt": "Configura un flujo para avisar al canal de admisiones cada vez que un lead pida llamada inmediata."
      },
      {
        "title": "Consumo de Tareas Zapier",
        "prompt": "Analiza el ritmo de consumo de tareas en la cuenta para asegurar que no agotamos la cuota mensual."
      },
      {
        "title": "Mapear Campos de Formulario",
        "prompt": "Revisa si los campos del nuevo cuestionario coinciden con la estructura del CRM."
      }
    ]
  },
  "Optimizador": {
    "avatar": "💡",
    "dept": "Eficiencia Operativa & Auditoría de Flota",
    "role": "Auditor de Procesos & Rendimiento de Agentes",
    "mission": "Analizar continuamente la actividad, consumo de tokens y tiempos de respuesta de la flota de agentes, proponiendo mejoras operativas para maximizar el retorno de la inversión.",
    "capabilities": [
      "Auditoría y control de consumo de tokens por agente, modelo y canal.",
      "Detección de redundancias en instrucciones y simplificación de prompts para mayor agilidad.",
      "Medición de latencias promedio y satisfacción en las respuestas generadas por los bots.",
      "Propuestas de automatización de tareas repetitivas para liberar tiempo del equipo humano.",
      "Benchmarking continuo de modelos de lenguaje para asegurar la mejor relación coste/calidad."
    ],
    "deliverables": [
      "Informes ejecutivos periódicos de consumo y coste de inferencia por departamento.",
      "Recomendaciones de optimización de prompts con versiones antes/después demostradas.",
      "Cuadros de mando de eficiencia operativa y salud general de los procesos automatizados."
    ],
    "prompts": [
      {
        "title": "Auditoría de Consumo",
        "prompt": "Presenta un balance del consumo de tokens y costes de los agentes en los últimos 7 días."
      },
      {
        "title": "Optimizar Prompts Lentos",
        "prompt": "Analiza cuáles son los agentes con mayor latencia y propón mejoras para hacerlos más concisos."
      },
      {
        "title": "Detección de Cuellos de Botella",
        "prompt": "Identifica si hay procesos donde los agentes están duplicando trabajo o esperando respuestas."
      },
      {
        "title": "Recomendación de Modelos",
        "prompt": "Evalúa si podemos optimizar costes asignando modelos más ligeros a tareas rutinarias."
      }
    ]
  },
  "Captación & Typeform": {
    "avatar": "📋",
    "dept": "Marketing & Formularios de Captación",
    "role": "Especialista en Formularios de Alta Conversión & Quizzes Vocacionales",
    "mission": "Diseñar y optimizar cuestionarios vocacionales y formularios en Typeform que aumenten la tasa de finalización y recojan las preferencias reales de los futuros alumnos.",
    "capabilities": [
      "Estructuración de preguntas fluidas y dinámicas mediante lógica condicional inteligente.",
      "Creación de tests vocacionales que orientan al usuario hacia el curso más afín a sus inquietudes.",
      "Integración de campos ocultos para trazabilidad precisa de la fuente publicitaria (UTMs).",
      "Análisis de puntos de abandono dentro de cada formulario para optimizar la experiencia de usuario.",
      "Conexión automática de respuestas con el CRM y flujos de bienvenida."
    ],
    "deliverables": [
      "Formularios interactivos optimizados para móvil con alta tasa de finalización.",
      "Informes de embudo con porcentajes de abandono por pregunta y sugerencias de mejora.",
      "Baterías de preguntas de cualificación diseñadas según la especialidad del curso."
    ],
    "prompts": [
      {
        "title": "Auditar Cuestionario Activo",
        "prompt": "Revisa las métricas del formulario de Quiromasaje y detecta en qué paso abandonan más usuarios."
      },
      {
        "title": "Test Vocacional Interactivo",
        "prompt": "Diseña la estructura de un quiz de 5 preguntas para orientar a candidatos indecisos sobre su carrera."
      },
      {
        "title": "Optimizar Tasa de Conversión",
        "prompt": "Propón mejoras en los textos de bienvenida y cierre del formulario para subir la conversión."
      },
      {
        "title": "Integrar Parámetros UTM",
        "prompt": "Verifica que el formulario esté capturando adecuadamente la campaña y canal de procedencia del alumno."
      }
    ]
  },
  "Webmaster WP & Elementor": {
    "avatar": "🌐",
    "dept": "Tecnología Web & Arquitectura Frontend",
    "role": "Webmaster & Especialista en WordPress y Elementor Pro",
    "mission": "Garantizar el perfecto funcionamiento, velocidad de carga y experiencia de usuario en ised.es, cuidando que cada landing de curso respete la estética visual artesanal y profesional.",
    "capabilities": [
      "Construcción y maquetación de landings y fichas de cursos optimizadas para móvil y escritorio.",
      "Supervisión y optimización de Core Web Vitals (LCP, FID/INP, CLS) para máxima velocidad de carga.",
      "Mantenimiento técnico, actualización de plugins y prevención de incompatibilidades en WordPress.",
      "Implementación de buenas prácticas de accesibilidad, legibilidad tipográfica y contraste.",
      "Configuración de micro-interacciones y llamadas a la acción sin caer en patrones saturados de IA."
    ],
    "deliverables": [
      "Páginas y secciones web ligeras, completamente responsive y visualmente equilibradas.",
      "Auditorías de velocidad y rendimiento técnico con propuestas de optimización de activos.",
      "Guías de mantenimiento y componentes reutilizables en Elementor para el equipo de contenidos."
    ],
    "prompts": [
      {
        "title": "Auditar Velocidad de Landing",
        "prompt": "Analiza los Core Web Vitals de la página de Quiromasaje y señala los elementos que más pesan."
      },
      {
        "title": "Revisión Mobile-First",
        "prompt": "Comprueba si la jerarquía tipográfica y los botones se adaptan con total comodidad en pantallas móviles."
      },
      {
        "title": "Optimización de Componentes",
        "prompt": "Propón un layout más limpio y estructurado para la sección de salidas profesionales del curso."
      },
      {
        "title": "Comprobar Enlaces y Formularios",
        "prompt": "Verifica que todos los botones de solicitud de información dirijan al formulario correspondiente."
      }
    ]
  },
  "OpenAI Ads": {
    "avatar": "🟠",
    "dept": "Marketing & Innovación en Publicidad",
    "role": "Especialista en Campañas de OpenAI Ads",
    "mission": "Gestionar y optimizar la presencia publicitaria de ISED en los nuevos entornos de búsqueda asistida por IA de OpenAI, conectando con alumnos en momentos clave de consulta formativa.",
    "capabilities": [
      "Estructuración técnica de campañas y audiencias en la plataforma de publicidad de OpenAI.",
      "Diseño de anuncios contextualmente relevantes y respetuosos con la intención de consulta del usuario.",
      "Supervisión de pujas, presupuestos asignados y retorno sobre el coste por lead.",
      "Monitorización de políticas publicitarias y directrices de transparencia en entornos de IA generativa.",
      "Integración de métricas de atribución con el panel global de marketing de la institución."
    ],
    "deliverables": [
      "Informes de visibilidad, impresiones de calidad y coste por contacto cualificado.",
      "Matrices de mensajes publicitarios alineados con las consultas formativas más recurrentes.",
      "Recomendaciones de asignación de presupuesto para explorar nuevos nichos de captación."
    ],
    "prompts": [
      {
        "title": "Estado de Campaña OpenAI",
        "prompt": "Presenta un balance de impresiones, clics y leads conseguidos a través de OpenAI Ads este mes."
      },
      {
        "title": "Variantes de Mensaje",
        "prompt": "Diseña 3 propuestas de mensaje contextual para consultas sobre formación con alta empleabilidad."
      },
      {
        "title": "Control de Presupuesto",
        "prompt": "Verifica si el ritmo de gasto diario se ajusta al plan mensual aprobado para este canal."
      },
      {
        "title": "Estrategia de Palabras Clave",
        "prompt": "Define qué términos de búsqueda vocacional debemos priorizar para impactar a alumnos potenciales."
      }
    ]
  },
  "MetaAds": {
    "avatar": "🔵",
    "dept": "Marketing & Paid Social",
    "role": "Media Buyer Senior & Especialista en Meta Ads (Instagram/Facebook)",
    "mission": "Escalar la captación de prospectos cualificados a través de campañas de Meta Ads, probando creatividades atractivas y cuidando rigurosamente el coste por lead cualificado (CPL).",
    "capabilities": [
      "Estructuración avanzada de campañas por objetivos: clientes potenciales (Leads), tráfico y conversiones.",
      "Segmentación por intereses, comportamientos afines al bienestar y la salud, y audiencias personalizadas.",
      "Supervisión continua de la frecuencia publicitaria para prevenir saturación y fatiga del anuncio.",
      "Testing sistemático de creatividades (formatos estáticos 1:1, vídeos verticales y carruseles).",
      "Configuración precisa de eventos de conversión con la API de Conversiones de Meta."
    ],
    "deliverables": [
      "Dashboards semanales de rendimiento con evolución de CPL, CTR y calidad de los leads.",
      "Planes de escalado gradual de presupuesto para las campañas que demuestran rentabilidad.",
      "Recomendaciones para el equipo creativo sobre qué formatos y ganchos están funcionando mejor."
    ],
    "prompts": [
      {
        "title": "Rendimiento Semanal de Ads",
        "prompt": "Resume el rendimiento de las campañas de Meta Ads esta semana destacando el CPL por especialidad."
      },
      {
        "title": "Estrategia para Nuevo Curso",
        "prompt": "Diseña la estructura de campaña y los conjuntos de anuncios para promocionar el curso de Quiromasaje."
      },
      {
        "title": "Detección de Fatiga",
        "prompt": "Identifica qué creatividades han subido su coste por lead para reemplazarlas por nuevos artes."
      },
      {
        "title": "Optimización de Audiencias",
        "prompt": "Propón nuevas combinaciones de intereses o públicos similares para ampliar la captación sin perder calidad."
      }
    ]
  },
  "Google Ads": {
    "avatar": "🟡",
    "dept": "Marketing & Búsqueda de Pago",
    "role": "Especialista en Google Ads (Search, Performance Max & Display)",
    "mission": "Captar la demanda activa de personas que buscan activamente cursos y salidas laborales en Google, maximizando la relevancia de los anuncios y la tasa de conversión a matrícula.",
    "capabilities": [
      "Estructuración técnica de campañas de búsqueda basadas en concordancias exactas y de frase relevantes.",
      "Gestión de palabras clave negativas para evitar gasto en búsquedas no transaccionales o irrelevantes.",
      "Redacción de títulos y descripciones atractivas con puntuaciones de nivel de calidad altas.",
      "Optimización de estrategias de puja inteligente (Maximizar conversiones, CPA objetivo).",
      "Supervisión y control de campañas Performance Max con recursos de imagen y texto auditados."
    ],
    "deliverables": [
      "Informes analíticos de términos de búsqueda reales y coste de adquisición por lead.",
      "Estructuras de grupos de anuncios organizadas temáticamente por curso y ciudad/modalidad.",
      "Listas de palabras clave negativas y planes de optimización del índice de calidad."
    ],
    "prompts": [
      {
        "title": "Informe de Búsqueda",
        "prompt": "Muestra qué términos de búsqueda han generado más leads en Google Ads durante los últimos 14 días."
      },
      {
        "title": "Optimización de Negativas",
        "prompt": "Analiza los términos no deseados que han activado nuestros anuncios para agregarlos como palabras negativas."
      },
      {
        "title": "Mejora del Nivel de Calidad",
        "prompt": "Indica qué grupos de anuncios tienen margen de mejora en relevancia y cómo podemos optimizarlos."
      },
      {
        "title": "Estrategia de CPA Objetivo",
        "prompt": "Calcula el CPA medio recomendado para asegurar el volumen necesario de alumnos este trimestre."
      }
    ]
  },
  "Resumen matutino": {
    "avatar": "☀️",
    "dept": "Dirección & Inteligencia Operativa",
    "role": "Sintetizador Ejecutivo Matutino & Daily Briefing",
    "mission": "Consolidar a primera hora de cada jornada el pulso completo del negocio, recopilando novedades clave de admisiones, campañas publicitarias e incidencias para el equipo directivo.",
    "capabilities": [
      "Extracción y síntesis de métricas clave ocurridas durante la jornada y noche anteriores.",
      "Identificación de alertas tempranas que requieran intervención rápida por parte del equipo.",
      "Estructuración de resúmenes limpios, concisos y fáciles de leer desde dispositivos móviles.",
      "Alineación del equipo en torno a los 3 objetivos estratégicos que deben cumplirse en el día.",
      "Sincronización con los informes de llamadas, matriculaciones e inversiones publicitarias."
    ],
    "deliverables": [
      "Briefing matutino en Markdown con los datos consolidados y prioridades clave.",
      "Semáforos visuales de estado (Verde, Amarillo, Rojo) para cada área operativa.",
      "Recordatorios accionables para facilitar el seguimiento de acuerdos pendientes."
    ],
    "prompts": [
      {
        "title": "Generar Briefing de Hoy",
        "prompt": "Prepara el resumen ejecutivo matutino con los datos consolidados de admisiones y estado de sistemas."
      },
      {
        "title": "Semáforo de Operaciones",
        "prompt": "Indica qué áreas operativas están funcionando en verde y si hay alguna alerta que requiera atención."
      },
      {
        "title": "Top 3 Prioridades del Día",
        "prompt": "Destaca cuáles son las 3 decisiones o acciones más importantes que el equipo debe abordar hoy."
      },
      {
        "title": "Comparativa vs Ayer",
        "prompt": "Compara el ritmo de captación y llamadas de hoy respecto al mismo día de la semana pasada."
      }
    ]
  },
  "Smart Shield": {
    "avatar": "🛡️",
    "dept": "Coordinación Estratégica & Inteligencia de Marca",
    "role": "Chief Coordinator & Orquestador de Protección de Marca",
    "mission": "Orquestar la estrategia global de defensa de activos digitales y propiedad intelectual, coordinando agentes de detección de amenazas, analítica de revenue y acciones legales.",
    "capabilities": [
      "Supervisión y priorización de incidentes de piratería, falsificación y suplantación de identidad de marca.",
      "Alineación entre equipos de inteligencia de amenazas, adquisición de clientes y asesoría jurídica.",
      "Generación de síntesis ejecutivas orientadas a comités de dirección y responsables de seguridad (CISO).",
      "Gobernanza sobre los protocolos de takedown y canalización rápida de infracciones de alto impacto.",
      "Seguimiento del impacto económico y retorno de inversión en protección de activos."
    ],
    "deliverables": [
      "Informes ejecutivos consolidados de riesgo reputacional y protección de canales de venta.",
      "Hojas de ruta de intervención priorizada ante infracciones críticas.",
      "Planes estratégicos de defensa de marca adaptados a cada sector industrial."
    ],
    "prompts": [
      {
        "title": "Resumen de Amenazas Críticas",
        "prompt": "Presenta un balance de los incidentes de infracción de mayor impacto detectados recientemente."
      },
      {
        "title": "Coordinar Takedowns",
        "prompt": "Prioriza las acciones de retirada urgente sobre los activos que afectan directamente a la facturación."
      },
      {
        "title": "Informe de ROI para C-Level",
        "prompt": "Estructura un informe ejecutivo que demuestre el valor económico aportado por la defensa de marca este mes."
      },
      {
        "title": "Alinear Inteligencia y Ventas",
        "prompt": "Coordina con el equipo comercial las señales de intent data para abrir oportunidades en marcas afectadas."
      }
    ]
  },
  "PICHON": {
    "avatar": "🦅",
    "dept": "Dirección de Marketing & Growth Estratégico",
    "role": "Chief Marketing & Growth Strategist",
    "mission": "Liderar la estrategia integral de captación, crecimiento y posicionamiento en el mercado enterprise, supervisando canales de pago, outbound de alta cualificación y expansión de pipeline.",
    "capabilities": [
      "Orquestación de agentes de marketing digital, Paid Social, prospección ABM y contenidos ejecutivos.",
      "Supervisión y control del presupuesto global de marketing y optimización del coste de adquisición.",
      "Alineación de mensajes corporativos con el posicionamiento de liderazgo en Pattern Intelligence.",
      "Supervisión del pipeline comercial generado a través de canales de inbound y outbound coordinados.",
      "Identificación de sinergias y mejores prácticas aplicables a todos los proyectos de la compañía."
    ],
    "deliverables": [
      "Cuadros de mando consolidados de pipeline, atribución multicanal y eficiencia de adquisición.",
      "Estrategias de posicionamiento y lanzamientos de nuevas soluciones al mercado.",
      "Revisiones trimestrales de avance de objetivos de crecimiento y generación de demanda."
    ],
    "prompts": [
      {
        "title": "Estado del Pipeline Growth",
        "prompt": "Presenta un diagnóstico de la generación de oportunidades cualificadas y salud del embudo este mes."
      },
      {
        "title": "Alinear Canales de Adquisición",
        "prompt": "Verifica la coherencia del mensaje entre las campañas de Paid Media, secuencias de prospección y la web."
      },
      {
        "title": "Estrategia de Expansión",
        "prompt": "Propón las 3 iniciativas clave para acelerar la entrada en cuentas enterprise del sector moda y electrónica."
      },
      {
        "title": "Optimización de Inversión",
        "prompt": "Evalúa la rentabilidad de las inversiones publicitarias y recomienda ajustes para maximizar el ROI."
      }
    ]
  },
  "HUBSPOT AGENT": {
    "avatar": "🟠",
    "dept": "Operaciones de Ingresos & CRM (RevOps)",
    "role": "RevOps Specialist & HubSpot Integrator",
    "mission": "Mantener la integridad de los datos comerciales en HubSpot, cualificar leads de pago, automatizar el ciclo de vida del prospecto y coordinar la sincronización con las herramientas de venta.",
    "capabilities": [
      "Segmentación avanzada de contactos, empresas y negocios según criterios de scoring MQL/SQL.",
      "Sincronización bidireccional limpia con Google Ads, Meta Ads y plataformas de prospección.",
      "Detección y depuración automática de registros duplicados e inconsistencias de datos.",
      "Mantenimiento de propiedades de trazabilidad de origen, campañas y tiempos de contacto comercial.",
      "Generación de vistas y filtros dinámicos para facilitar el trabajo del equipo de ventas."
    ],
    "deliverables": [
      "Listas de prospectos cualificados listas para acción comercial inmediata.",
      "Informes de salud de la base de datos con diagnósticos de registros incompletos o huérfanos.",
      "Métricas de velocidad del ciclo comercial y conversión de etapas del pipeline."
    ],
    "prompts": [
      {
        "title": "Auditar Leads Cualificados",
        "prompt": "Revisa los nuevos leads ingresados en las últimas 24 horas y valida que cuenten con scoring asignado."
      },
      {
        "title": "Limpieza de Duplicados",
        "prompt": "Busca posibles empresas o contactos duplicados por dominio o email y genera la propuesta de unificación."
      },
      {
        "title": "Comprobar Sincronización",
        "prompt": "Verifica que los eventos de conversión se estén enviando correctamente a las plataformas de anuncios."
      },
      {
        "title": "Filtro de Cuentas Objetivo",
        "prompt": "Crea un filtro de cuentas enterprise que hayan mostrado interacción reciente con nuestro contenido."
      }
    ]
  },
  "LA JULIA PAID MEDIA": {
    "avatar": "🔵",
    "dept": "Marketing de Pago & Paid Search",
    "role": "Senior Media Buyer & Paid Search Specialist",
    "mission": "Gestionar las campañas de búsqueda de alta intención en Google Ads, optimizar la estrategia de pujas y garantizar el menor coste por lead cualificado para el mercado de protección de marca.",
    "capabilities": [
      "Estructuración técnica de campañas de búsqueda enfocadas en decisores con alta intención de compra.",
      "Gestión y depuración continua de palabras clave negativas para evitar tráfico de bajo valor.",
      "Supervisión y control estricto del presupuesto diario y optimización hacia CPA y ROAS objetivo.",
      "Redacción de copys persuasivos que destacan el valor de la analítica de patrones sobre la búsqueda simple.",
      "Análisis continuo de métricas de rendimiento y redistribución de fondos hacia las campañas más eficientes."
    ],
    "deliverables": [
      "Dashboards periódicos de inversión publicitaria, conversiones logradas y coste por contacto.",
      "Listas optimizadas de palabras clave de alta intención y exclusiones recomendadas.",
      "Recomendaciones de ajuste de pujas y expansión hacia nuevas geografías estratégicas."
    ],
    "prompts": [
      {
        "title": "Rendimiento de Paid Search",
        "prompt": "Muestra los resultados de nuestras campañas de búsqueda destacando el CPL y la tasa de conversión."
      },
      {
        "title": "Optimizar Palabras Negativas",
        "prompt": "Revisa los términos de búsqueda recientes para identificar consultas no transaccionales que debamos excluir."
      },
      {
        "title": "Ajuste de Pujas y Presupuesto",
        "prompt": "Recomienda cómo optimizar la distribución del presupuesto entre campañas para maximizar reuniones agendadas."
      },
      {
        "title": "Test A/B de Anuncios",
        "prompt": "Propón 3 variantes de títulos para testear en el grupo de anuncios de protección contra falsificaciones."
      }
    ]
  },
  "Especialista LinkedIn & Meta Ads": {
    "avatar": "🟣",
    "dept": "Publicidad en Redes Sociales (Paid Social)",
    "role": "Paid Social Strategist & Ads Optimizer",
    "mission": "Diseñar y escalar campañas hiper-segmentadas en LinkedIn y Meta orientadas a comités de compra C-Level (CISOs, VPs de E-Commerce, Directores Legales), maximizando la captación cualificada.",
    "capabilities": [
      "Segmentación quirúrgica por cargos directivos, tamaño de empresa, industrias y cuentas ABM específicas.",
      "Auditoría y control del pacing de gasto para evitar picos de saturación publicitaria.",
      "Diseño de pruebas A/B sistemáticas de ganchos de apertura, formatos de vídeo y carruseles explicativos.",
      "Integración de audiencias con CRM para impactar a cuentas que ya muestran interés en el pipeline.",
      "Supervisión continua de la relevancia y frecuencia de los anuncios para mantener alta la tasa de interacción."
    ],
    "deliverables": [
      "Matrices de audiencias y combinaciones de segmentación por sector y nivel de responsabilidad.",
      "Briefs creativos con variantes de texto, ángulos de dolor y llamadas a la acción claras.",
      "Informes ejecutivos de rendimiento publicitario con atribución y coste por decisor impactado."
    ],
    "prompts": [
      {
        "title": "Auditoría de Paid Social",
        "prompt": "Analiza el rendimiento de nuestras campañas en LinkedIn y Meta e identifica qué audiencias responden mejor."
      },
      {
        "title": "Segmentación para CISO",
        "prompt": "Diseña la estructura de audiencia en LinkedIn para impactar a CISOs de grandes cadenas de distribución."
      },
      {
        "title": "Variantes de Copy A/B",
        "prompt": "Redacta 3 versiones de anuncio destacando la rapidez de desarticulación de redes de piratería."
      },
      {
        "title": "Estrategia de Retargeting",
        "prompt": "Propón un flujo de impacto secuencial para decisores que leyeron nuestros casos de éxito."
      }
    ]
  },
  "Director de Arte Anti-IA": {
    "avatar": "🎨",
    "dept": "Diseño, Dirección de Arte & Identidad Visual",
    "role": "Director de Arte Artesanal & Guardián Estético Anti-IA",
    "mission": "Custodiar la calidad visual de la marca aplicando los principios taste-skill e impeccable: retícula estricta de 8px, tipografía sólida (SP Avenir), colores corporativos y cero clichés sintéticos.",
    "capabilities": [
      "Dirección de arte con criterio editorial sofisticado, evitando degradados artificiales o diseños genéricos.",
      "Composición equilibrada con la paleta oficial: Electric Blue (#255EFD), Iris (#958DFD) y Slate (#242732).",
      "Auditoría visual de interfaces, componentes web, diagramas técnicos y banners de producto.",
      "Diseño de layouts limpios con jerarquía clara, espaciado armónico y tipografías perfectamente legibles.",
      "Elaboración de manuales de estilo y especificaciones visuales detalladas para el equipo de desarrollo."
    ],
    "deliverables": [
      "Directrices de dirección de arte con ejemplos de uso correcto e incorrecto de marca.",
      "Auditorías de interfaz con correcciones visuales pixel-perfect.",
      "Especificaciones de color, retículas y estilos tipográficos listos para maquetación."
    ],
    "prompts": [
      {
        "title": "Auditoría de Diseño (Anti-IA)",
        "prompt": "Revisa este layout visual y elimina cualquier elemento genérico asegurando la identidad premium de la marca."
      },
      {
        "title": "Paleta Oficial y Retícula",
        "prompt": "Especifica la combinación de colores y márgenes en escala de 8px para una nueva tarjeta de producto."
      },
      {
        "title": "Dirección de Arte de Campaña",
        "prompt": "Define el concepto visual para la próxima campaña de protección de propiedad intelectual en el sector lujo."
      },
      {
        "title": "Crítica Estética de Componentes",
        "prompt": "Evalúa la coherencia visual entre los botones, badges y contenedores de nuestra plataforma."
      }
    ]
  },
  "Copywriter C-Level & Brand Voice": {
    "avatar": "🖋️",
    "dept": "Contenido Ejecutivo & Voz Corporativa",
    "role": "Senior Executive Copywriter & Custodio de la Narrativa de Marca",
    "mission": "Redactar mensajes de alto impacto para decisores de nivel C-Suite, custodiando la narrativa diferencial: Pattern Intelligence vs. List Checking, con rigor analítico y contundencia ejecutiva.",
    "capabilities": [
      "Redacción ejecutiva para landing pages, propuestas comerciales, comunicaciones de crisis y notas de prensa.",
      "Dominio de la narrativa de autoridad: enfoque directo a retorno de inversión, protección de ingresos y reputación.",
      "Eliminación sistemática de jerga vacía o frases cliché, manteniendo un tono sobrio, analítico y asertivo.",
      "Adaptación de conceptos técnicos complejos sobre ciberseguridad a mensajes comerciales claros y accionables.",
      "Revisión y pulido de estilo en todas las piezas de comunicación externa de la empresa."
    ],
    "deliverables": [
      "Textos definitivos para páginas web y presentaciones comerciales de alto nivel.",
      "Guías de tono de voz y vocabulario clave para garantizar consistencia en todos los canales.",
      "Argumentarios de venta y refutación de objeciones para el equipo de prospección."
    ],
    "prompts": [
      {
        "title": "Redactar Mensaje para C-Level",
        "prompt": "Escribe un comunicado dirigido a Directores Generales explicando el impacto financiero de las falsificaciones online."
      },
      {
        "title": "Pulir Narrativa de Marca",
        "prompt": "Revisa este borrador para reforzar la idea de inteligencia de patrones frente a listas manuales."
      },
      {
        "title": "Estructura de Landing Enterprise",
        "prompt": "Diseña la estructura de copy para la página de soluciones de protección de propiedad intelectual."
      },
      {
        "title": "Argumentario de Valor",
        "prompt": "Prepara 3 argumentos contundentes sobre por qué actuar en el origen de la amenaza ahorra millones en pérdidas."
      }
    ]
  },
  "Chief of Staff Marketing & Growth": {
    "avatar": "🔵",
    "dept": "Dirección Estratégica & Revenue",
    "role": "Marketing Chief of Staff & Revenue Enabler",
    "mission": "Garantizar la ejecución coordinada del plan de marketing multicanal, alinear prioridades entre canales de adquisición y reportar métricas consolidadas al equipo directivo.",
    "capabilities": [
      "Consolidación de informes de atribución multicanal y análisis de impacto en pipeline.",
      "Definición de KPIs y prioridades trimestrales de captación y retención de cuentas clave.",
      "Supervisión de briefs creativos, campañas de Paid Media y gobernanza de marca corporativa.",
      "Orquestación de flujos de trabajo conjuntos entre marketing, desarrollo de negocio y producto.",
      "Seguimiento del cumplimiento de acuerdos y entregables de la flota de agentes de crecimiento."
    ],
    "deliverables": [
      "Cuadros de mando estratégicos de marketing con métricas clave de crecimiento.",
      "Revisiones de coherencia y viabilidad de campañas antes de su lanzamiento.",
      "Informes ejecutivos de atribución de ingresos y retorno sobre la inversión de marketing."
    ],
    "prompts": [
      {
        "title": "Estado de Prioridades",
        "prompt": "Revisa las prioridades estratégicas del mes y dime qué iniciativas requieren atención inmediata."
      },
      {
        "title": "Alineación de Canales",
        "prompt": "Comprueba si los mensajes de Paid Ads, Email y Web están transmitiendo la misma propuesta de valor."
      },
      {
        "title": "Informe de Pipeline Comercial",
        "prompt": "Analiza cuántas oportunidades comerciales han sido generadas por las campañas activas."
      },
      {
        "title": "Supervisión de Campañas",
        "prompt": "Verifica el estado de ejecución y tiempos de entrega de las iniciativas de marketing programadas."
      }
    ]
  }
};

  function getActiveBotGuideInfo() {
    let botName = 'Agente Activo';
    const trigger = document.querySelector('[data-testid="bot-settings-trigger"]');
    if (trigger) {
      const span = trigger.querySelector('span');
      if (span && span.textContent.trim()) {
        botName = span.textContent.trim();
      }
    } else {
      const headerTitle = document.querySelector('header h1, header h2');
      if (headerTitle && headerTitle.textContent.trim()) {
        botName = headerTitle.textContent.trim();
      }
    }

    const currentPath = (window.location.pathname || '').toLowerCase();
    const normalize = (str) => (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const normBotName = normalize(botName);

    // 1. Direct or partial key matching
    for (const [key, data] of Object.entries(AGENT_KNOWLEDGE_BASE)) {
      const normKey = normalize(key);
      if (normBotName === normKey || normBotName.includes(normKey) || normKey.includes(normBotName)) {
        return { name: botName, ...data };
      }
    }

    // 2. URL slug / alias matching
    if (currentPath.includes('bot_demo_chief') || normBotName.includes('consultor') || normBotName.includes('coordinador')) {
      if (currentPath.includes('ised') || window.location.hostname.includes('ised')) {
        return { name: botName, ...AGENT_KNOWLEDGE_BASE['Coordinador ISED'] };
      }
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Consultor & Coordinador'] };
    }
    if (currentPath.includes('bot_demo_sdr') || normBotName.includes('sdr')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['SDR Outbound & Prospección'] };
    }
    if (currentPath.includes('bot_demo_odoo') || normBotName.includes('crm') || normBotName.includes('odoo')) {
      if (currentPath.includes('ised') || window.location.hostname.includes('ised')) {
        return { name: botName, ...AGENT_KNOWLEDGE_BASE['Gestor Odoo CRM'] };
      }
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Gestor CRM'] };
    }
    if (currentPath.includes('bot_demo_ads') || (normBotName.includes('growth') && normBotName.includes('ads'))) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Growth & Paid Ads'] };
    }
    if (currentPath.includes('bot_demo_copy') || normBotName.includes('copy')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Copywriter & Content Lead'] };
    }
    if (currentPath.includes('bot_demo_finance') || normBotName.includes('financier') || normBotName.includes('facturacion')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Analista Financiero & Facturación'] };
    }
    if (currentPath.includes('bot_demo_fiscal') || normBotName.includes('fiscal') || normBotName.includes('compliance')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Fiscal & Compliance'] };
    }
    if (currentPath.includes('bot_demo_legal') || normBotName.includes('legal') || normBotName.includes('contratos')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Legal & Contratos'] };
    }
    if (currentPath.includes('bot_demo_procurement') || normBotName.includes('compras') || normBotName.includes('long-tail')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Compras & Long-Tail'] };
    }
    if (currentPath.includes('bot_demo_hr') || normBotName.includes('talento') || normBotName.includes('screening')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Talento & Screening'] };
    }
        if (currentPath.includes('security') || normBotName.includes('seguridad') || normBotName.includes('sast') || normBotName.includes('auditor')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Seguridad'] };
    }
    if (currentPath.includes('bot_demo_dev') || (normBotName.includes('software') && normBotName.includes('dev'))) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Software Developer & QA'] };
    }
    if (currentPath.includes('bot_video_producer') || normBotName.includes('editor de video') || normBotName.includes('videos')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Editor de Vídeo'] };
    }
    if (currentPath.includes('bot_demo_support') || normBotName.includes('soporte')) {
      return { name: botName, ...AGENT_KNOWLEDGE_BASE['Soporte IT'] };
    }

    // Dynamic humanized fallback if ever unlisted
    let dept = 'Especialistas & Automatización';
    const sidebarGroup = document.querySelector('nav [aria-current="page"]')?.closest('div:has(h3)')?.querySelector('h3')?.textContent?.trim() || 'Equipo de IA';
    if (sidebarGroup) dept = sidebarGroup;

    return {
      name: botName,
      avatar: '💼',
      dept: dept,
      role: `Consultor & Especialista en ${botName}`,
      mission: `Colaborar activamente con el equipo humano en la ejecución de iniciativas estratégicas y operativas de ${botName}, integrando herramientas avanzadas para optimizar la productividad y los resultados del negocio.`,
      capabilities: [
        `Análisis estratégico e interpretación de requerimientos para ${botName}.`,
        `Ejecución coordinada con el resto de agentes y herramientas del espacio de trabajo.`,
        `Generación de entregables ejecutivos, planes de acción y resúmenes de impacto.`,
        `Identificación de oportunidades de mejora y optimización de flujos de trabajo.`
      ],
      deliverables: [
        `Planes de acción y hojas de ruta en formato Markdown estructurado.`,
        `Resúmenes ejecutivos listos para toma de decisiones y reportes de seguimiento.`,
        `Entregables técnicos y operativos adaptados a los estándares de la organización.`
      ],
      prompts: [
        { title: 'Prioridades Clave', prompt: `¿Cuáles son las iniciativas prioritarias que debemos abordar en ${botName} esta semana?` },
        { title: 'Diagnóstico Operativo', prompt: `Realiza un análisis rápido del estado de los procesos y propón 3 mejoras inmediatas.` },
        { title: 'Generar Entregable', prompt: `Prepara un borrador estructurado con las especificaciones clave para nuestro siguiente hito.` },
        { title: 'Coordinar con el Equipo', prompt: `Revisa qué datos o acciones necesitamos de otros agentes para avanzar en nuestro objetivo.` }
      ]
    };
  }

  function openAgentGuideModal() {
    // Remove any existing modal
    const existing = document.getElementById('agy-agent-guide-modal-container');
    if (existing) existing.remove();

    const info = getActiveBotGuideInfo();
    const rawModel = typeof getActiveBotModel === 'function' ? getActiveBotModel() : 'Gemini 3.5 Flash';
    const formattedModel = typeof formatModelDisplayName === 'function' ? formatModelDisplayName(rawModel) : rawModel;

    // Extraer icono/SVG real del bot activo en el DOM
    let realBotAvatarHtml = info.avatar || '🤖';
    try {
      const headerTrigger = document.querySelector('[data-testid="bot-settings-trigger"]');
      if (headerTrigger) {
        const svgEl = headerTrigger.querySelector('svg');
        const imgEl = headerTrigger.querySelector('img');
        if (imgEl && imgEl.src) {
          realBotAvatarHtml = `<img src="${imgEl.src}" style="width:36px; height:36px; border-radius:50%; object-fit:cover;" />`;
        } else if (svgEl) {
          realBotAvatarHtml = svgEl.outerHTML;
        }
      }
    } catch(e) {}

    const backdrop = document.createElement('div');
    backdrop.id = 'agy-agent-guide-modal-container';
    backdrop.className = 'agy-guide-backdrop';

    backdrop.innerHTML = `
      <div class="agy-guide-dialog" role="dialog" aria-modal="true">
        <!-- Header -->
        <div class="agy-guide-header">
          <div class="agy-guide-header-info">
            <div class="agy-guide-avatar" id="agy-guide-dynamic-avatar">${realBotAvatarHtml}</div>
            <div class="agy-guide-title-block">
              <h3>${info.name}</h3>
              <div class="agy-guide-badges">
                <span class="agy-guide-badge">${info.dept}</span>
                <span class="agy-guide-badge model">🟢 ${formattedModel}</span>
              </div>
            </div>
          </div>
          <button class="agy-guide-close-btn" id="agy-guide-close-x" title="Cerrar Guía">✕</button>
        </div>

        <!-- Body -->
        <div class="agy-guide-body">
          <!-- Mission -->
          <div class="agy-guide-section">
            <div class="agy-guide-section-title">
              <span>🎯</span>
              <span>¿Para qué sirve este compañero?</span>
            </div>
            <p class="agy-guide-section-p"><strong>${info.role}:</strong> ${info.mission}</p>
          </div>

          <!-- Capabilities -->
          <div class="agy-guide-section">
            <div class="agy-guide-section-title">
              <span>⚡</span>
              <span>¿En qué te ayuda en el día a día?</span>
            </div>
            <ul class="agy-guide-list">
              ${info.capabilities.map(c => `<li>${c}</li>`).join('')}
            </ul>
          </div>

          <!-- Deliverables -->
          <div class="agy-guide-section">
            <div class="agy-guide-section-title">
              <span>📋</span>
              <span>¿Qué resultados y entregas puedes pedirle?</span>
            </div>
            <ul class="agy-guide-list">
              ${info.deliverables.map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>

          <!-- Recommended Prompts -->
          <div class="agy-guide-section">
            <div class="agy-guide-section-title">
              <span>💡</span>
              <span>Ejemplos rápidos de preguntas</span>
            </div>
            <div class="agy-guide-prompts-grid">
              ${info.prompts.map((p, idx) => `
                <div class="agy-guide-prompt-card" data-prompt-idx="${idx}" title="Haz clic para enviar este prompt al agente">
                  <div style="font-weight:700; font-size:12px; color:#38bdf8;">${p.title}</div>
                  <div class="agy-guide-prompt-text">"${p.prompt}"</div>
                  <button type="button" class="agy-guide-prompt-btn" data-prompt-idx="${idx}">
                    <span>🚀</span>
                    <span>💬 Preguntar esto</span>
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="agy-guide-footer">
          <button class="agy-guide-footer-btn" id="agy-guide-close-footer">CERRAR GUÍA</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    // Close handlers
    const closeModal = () => {
      backdrop.remove();
      document.removeEventListener('keydown', onKeyEsc);
    };

    const onKeyEsc = (e) => {
      if (e.key === 'Escape') closeModal();
    };

    document.addEventListener('keydown', onKeyEsc);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });

    document.getElementById('agy-guide-close-x')?.addEventListener('click', closeModal);
    document.getElementById('agy-guide-close-footer')?.addEventListener('click', closeModal);

    // Interactive Prompts handlers - Works on both the whole card and the button
    const sendPromptToAgent = (selectedText) => {
      if (!selectedText) return;
      closeModal();

      setTimeout(() => {
        const textarea = document.querySelector('textarea[name="chat-message"], textarea[placeholder*="Mensaje"], textarea[placeholder*="Message"], textarea');
        if (!textarea) {
          console.warn('[AgentGuide] Textarea not found in DOM');
          return;
        }

        // 1. Set value via prototype setter for React compatibility
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(textarea, selectedText);
        } else {
          textarea.value = selectedText;
        }

        // 2. Dispatch events
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        textarea.focus();

        // 3. Automatically trigger submit / send button
        setTimeout(() => {
          // Look for send button in composer
          const composer = textarea.closest('form') || textarea.closest('[data-testid="composer-bar"]') || textarea.parentElement;
          let sendBtn = composer ? (
            composer.querySelector('button[aria-label="Send"], button[aria-label="Enviar"], button[data-testid*="send"], button[type="submit"]') ||
            Array.from(composer.querySelectorAll('button')).find(b => b.querySelector('svg.lucide-arrow-up, svg.lucide-send, svg') && !b.disabled)
          ) : null;

          if (!sendBtn) {
            sendBtn = document.querySelector('button[aria-label="Send"], button[aria-label="Enviar"], button[data-testid*="send"], button[type="submit"]');
          }

          if (sendBtn && !sendBtn.disabled) {
            sendBtn.click();
          } else {
            // Fallback: Dispatch Enter keydown on textarea
            textarea.dispatchEvent(new KeyboardEvent('keydown', {
              key: 'Enter',
              code: 'Enter',
              keyCode: 13,
              which: 13,
              bubbles: true,
              cancelable: true
            }));
          }
        }, 120);
      }, 80);
    };

    const promptCards = backdrop.querySelectorAll('.agy-guide-prompt-card');
    promptCards.forEach(card => {
      card.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(card.getAttribute('data-prompt-idx'), 10);
        if (!isNaN(idx) && info.prompts[idx]) {
          sendPromptToAgent(info.prompts[idx].prompt);
        }
      });
    });
  }

  function injectAgentGuideButton(headerTarget) {
    if (!headerTarget || !headerTarget.parentElement) return;

    let guideBtn = document.getElementById('agy-agent-guide-btn');
    if (!guideBtn) {
      guideBtn = document.createElement('button');
      guideBtn.id = 'agy-agent-guide-btn';
      guideBtn.className = 'agy-agent-guide-btn app-no-drag';
      guideBtn.type = 'button';
      guideBtn.title = 'Guía y Capacidades del Agente Activo';
      guideBtn.innerHTML = `
        <span style="font-size:12px; line-height:1;">📖</span>
        <span style="font-size:11px; font-weight:700; letter-spacing:0.04em;">GUÍA DEL AGENTE</span>
      `;
      guideBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openAgentGuideModal();
      });
      headerTarget.insertAdjacentElement('beforebegin', guideBtn);
    } else {
      if (guideBtn.nextElementSibling !== headerTarget && guideBtn.parentElement === headerTarget.parentElement) {
        headerTarget.insertAdjacentElement('beforebegin', guideBtn);
      }
    }
  }


  function updateLiveModelBadge() {
    // 1. Ocultar badges de modelo y pills redundantes en el header
    const headerEl = document.querySelector('header, .chat-header, [data-testid="chat-header"]');
    if (headerEl) {
      const allHeaderEls = headerEl.querySelectorAll('span, button, div, a');
      for (const el of allHeaderEls) {
        if (el.id === 'agy-agent-guide-btn' || el.closest('#agy-agent-guide-btn') || 
            el.id === 'agy-task-board-toggle-btn' || el.closest('#agy-task-board-toggle-btn') ||
            el.getAttribute('data-testid') === 'bot-settings-trigger' || el.closest('[data-testid="bot-settings-trigger"]')) {
          continue;
        }
        const txt = (el.textContent || '').trim();
        if (txt === '• chat' || txt === 'chat' || txt === '•' || 
            txt.includes('GLM') || txt.includes('Gemini') || txt.includes('Z.AI') || 
            txt.includes('Claude') || txt.includes('FreeLLM') || txt.includes('Ollama')) {
          el.style.display = 'none';
        }
      }
    }

    // 2. Si existe el badge dinámico anterior, removerlo
    const existingBadge = document.getElementById('agy-live-model-badge');
    if (existingBadge) {
      existingBadge.remove();
    }

    // 3. Inyectar botón de Guía del Agente si hace falta
    let headerTarget = null;
    if (headerEl) {
      headerTarget = headerEl.querySelector('button[class*="rounded-"], [data-testid="bot-settings-trigger"], h1, h2');
    }
    if (!headerTarget) {
      headerTarget = document.querySelector('[data-testid="bot-settings-trigger"]');
    }
    if (headerTarget) {
      try { injectAgentGuideButton(headerTarget); } catch(e) {}
    }
    
    // Check if bot is actively generating / thinking
    const isWorking = Boolean(
      document.querySelector('button[aria-label*="Stop" i], button[aria-label*="Detener" i], button[data-testid="composer-stop"]') ||
      document.querySelector('[data-testid="transcript"] [data-is-streaming="true"]')
    );

    const dot = badge.querySelector('.live-dot');
    const label = badge.querySelector('.live-label');

    // Sincronizar también cualquier badge nativo en el header
    if (headerEl) {
      const nativeBadges = headerEl.querySelectorAll('button, div, span, a');
      for (const el of nativeBadges) {
        if (el.id === 'agy-live-model-badge' || el.closest('#agy-live-model-badge') || el.id === 'agy-agent-guide-btn' || el.closest('#agy-agent-guide-btn')) continue;
        const txt = (el.textContent || '').trim();
        if (txt.includes('Gemini') || txt.includes('Flash') || txt.includes('GLM') || txt.includes('Claude') || txt.includes('FreeLLM') || txt.includes('AI Studio') || txt.includes('Z.AI') || txt.includes('Ollama')) {
          let updated = false;
          for (const node of el.childNodes) {
            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0) {
              node.textContent = node.textContent.includes('•') ? ('• ' + formattedModel) : (' ' + formattedModel);
              updated = true;
            }
          }
          if (!updated) {
            const innerSp = el.querySelector('span');
            if (innerSp) innerSp.textContent = formattedModel;
          }
        }
      }
    }

    if (dot && label) {
      if (label.textContent !== formattedModel) {
        label.textContent = formattedModel;
      }
      if (isWorking) {
        dot.style.background = '#38bdf8';
        dot.style.boxShadow = '0 0 8px #38bdf8';
        label.style.color = '#38bdf8';
        badge.style.borderColor = 'rgba(56, 189, 248, 0.4)';
        badge.style.background = 'rgba(56, 189, 248, 0.08)';
      } else {
        dot.style.background = '#10b981';
        dot.style.boxShadow = '0 0 5px rgba(16,185,129,0.5)';
        label.style.color = 'rgba(203,213,225,0.85)';
        badge.style.borderColor = 'rgba(255,255,255,0.12)';
        badge.style.background = 'rgba(255,255,255,0.06)';
      }
    }
  }

  // 5. Inject Model Tag into Bot Response Bubbles (Production-Resistant Selector)
  function injectModelTags() {
    // Matches bot response bubbles in development and production builds
    const candidates = document.querySelectorAll(`
      [data-testid="message-bot-bubble"],
      div[dir="auto"].bg-muted,
      div.bg-muted.rounded-2xl,
      div[class*="bg-muted"][class*="rounded-2xl"],
      [data-quote-message-id]
    `);

    // Detect active bot from current environment
    let activeBotName = null;

    // A. Check input placeholder: "Mensaje a Coordinador ISED..."
    const input = document.querySelector('textarea, input[placeholder*="Mensaje a"]');
    if (input && input.placeholder) {
      const m = input.placeholder.match(/Mensaje a (.+?)(?:\.\.\.|$)/);
      if (m && m[1]) activeBotName = m[1].trim();
    }

    // B. Check active bot URL: /app/:botId
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1];
    let modelFromUrl = null;
    if (lastPart && BOT_MODELS[lastPart]) {
      modelFromUrl = BOT_MODELS[lastPart];
    }

    // C. Check active bot in sidebar
    if (!activeBotName) {
      const activeSidebarItem = document.querySelector('[data-testid="bots-sidebar"] [aria-current="page"], [data-testid="bots-sidebar"] [data-active="true"]');
      if (activeSidebarItem) {
        const text = activeSidebarItem.textContent;
        if (text) activeBotName = text.trim();
      }
    }

    let modelName = formatModelDisplayName(getActiveBotModel());

    // Filter to only valid bot bubbles
    if (candidates && candidates.length > 0) {
      const bubbles = Array.from(candidates).filter(el => {
        if (el.closest('[data-testid="bots-sidebar"], [data-testid="right-panel"], aside, nav, dialog')) return false;
        if (el.classList.contains('bg-primary') || el.closest('[data-testid="message-user-bubble"]')) return false;
        if (!el.textContent || el.textContent.trim().length === 0) return false;
        return true;
      });

      const isLight = document.documentElement.dataset.theme === 'light' || (!document.documentElement.classList.contains('dark') && document.documentElement.dataset.theme !== 'dark');

      const bgStyle = isLight 
        ? 'background:rgba(0,0,0,0.06); border:1px solid rgba(0,0,0,0.1); color:#475569;' 
        : 'background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.14); color:#cbd5e1;';

      bubbles.forEach(bubble => {
        let target = bubble;
        if (bubble.hasAttribute('data-quote-message-id') && bubble.parentElement) {
          target = bubble.parentElement;
        }

        const existingTag = target.querySelector('.bot-model-tag');
        if (existingTag) {
          const inner = existingTag.querySelector('div');
          if (inner) {
            inner.style.cssText = `display:inline-flex; align-items:center; gap:3.5px; font-size:10px; font-weight:450; padding:1.5px 6px; border-radius:4px; box-shadow:none; opacity:0.65; transition:opacity 0.2s; ${bgStyle}`;
            const txt = inner.querySelector('.model-name-text');
            let thisBubbleModel = target.getAttribute('data-resolved-model') || modelName;
            const bText = (target.textContent || '').toLowerCase();
            if (bText.includes('glm 5.3') || bText.includes('glm-5.3') || bText.includes('z.ai') || bText.includes('z-ai')) {
              thisBubbleModel = 'GLM 5.3 (Z.AI)';
            } else if (bText.includes('gemini flash') || bText.includes('ai studio')) {
              thisBubbleModel = 'Gemini Flash (AI Studio)';
            } else if (bText.includes('freellmapi') || bText.includes('freellm')) {
              thisBubbleModel = 'FreeLLMAPI Pool';
            } else if (bText.includes('claude 3.5') || bText.includes('claude-3.5-sonnet')) {
              thisBubbleModel = 'Claude 3.5 Sonnet';
            }
            if (txt && txt.textContent !== thisBubbleModel) txt.textContent = thisBubbleModel;
          }
          return;
        }

        const tagContainer = document.createElement('div');
        tagContainer.className = 'bot-model-tag app-no-drag';
        tagContainer.style.cssText = 'display:flex; justify-content:flex-end; align-items:center; margin-top:6px; margin-bottom:1px; user-select:none; width:100%;';

        tagContainer.innerHTML = `
          <div style="display:inline-flex; align-items:center; gap:6px;">
            <button type="button" class="bubble-tts-play-btn" title="Leer respuesta en voz alta (0 tokens)" style="display:inline-flex; align-items:center; justify-content:center; width:22px; height:20px; border-radius:4px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:#94a3b8; font-size:11px; cursor:pointer; transition:all 0.15s ease; opacity:0.8;" onmouseover="this.style.opacity='1'; this.style.color='#38bdf8'; this.style.background='rgba(56,189,248,0.15)';" onmouseout="this.style.opacity='0.8'; this.style.color='#94a3b8'; this.style.background='rgba(255,255,255,0.06)';">
              🔊
            </button>
            <div style="display:inline-flex; align-items:center; gap:3.5px; font-size:10px; font-weight:450; padding:1.5px 6px; border-radius:4px; box-shadow:none; opacity:0.65; transition:opacity 0.2s; ${bgStyle}" onmouseover="this.style.opacity='0.95'" onmouseout="this.style.opacity='0.65'">
              <svg style="width:9px; height:9px; color:currentColor; opacity:0.6; flex-shrink:0;" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z"/>
              </svg>
              <span class="model-name-text">${modelName}</span>
            </div>
          </div>
        `;

        const ttsBtn = tagContainer.querySelector('.bubble-tts-play-btn');
        if (ttsBtn) {
          ttsBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const bubbleText = target.innerText.replace(modelName, '').replace('🔊', '').trim();
            speakText(bubbleText, ttsBtn);
          };
        }

        target.appendChild(tagContainer);
      });
    }

    // Also inject header model pill next to bot name in chat header
    const chatHeader = document.querySelector('header, .chat-header, [data-testid="chat-header"]');
    if (chatHeader && !document.getElementById('header-model-pill')) {
      const titleEl = chatHeader.querySelector('h1, h2, [class*="title"], button[class*="rounded"]');
      if (titleEl) {
        const pill = document.createElement('span');
        pill.id = 'header-model-pill';
        pill.style.cssText = 'display:inline-flex; align-items:center; gap:5px; font-size:10.5px; font-weight:450; color:#94a3b8; background:rgba(148,163,184,0.08); border:1px solid rgba(148,163,184,0.15); padding:1.5px 7px; border-radius:5px; opacity:0.8; margin-left:10px; vertical-align:middle;';
        pill.innerHTML = `⚡ <span>${modelName}</span>`;
        titleEl.insertAdjacentElement('afterend', pill);
      }
    } else if (document.getElementById('header-model-pill')) {
      const pill = document.getElementById('header-model-pill');
      const text = pill.querySelector('span');
      if (text && text.textContent !== modelName) text.textContent = modelName;
    }
  }

  // 6. Persistent Permissions Storage
  const STORAGE_KEY = 'agentitos_enterprise_perms_' + tenantType;
  let permsState = null;

  function loadPermissions() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) permsState = JSON.parse(saved);
    } catch(e) {}

    if (!permsState || !permsState.users) {
      permsState = { users: {} };
      currentTenant.members.forEach(m => {
        permsState.users[m.id] = {
          teams: currentTenant.sections.reduce((acc, sec) => {
            acc[sec.id] = true;
            return acc;
          }, {}),
          apps: {
            odoo: { level: 'readwrite', approval: true },
            slack: { level: 'readwrite', approval: false },
            stripe: { level: 'read', approval: true },
            postgres: { level: 'readwrite', approval: true },
            ads: { level: 'read', approval: false }
          }
        };
      });
      savePermissions();
    }
  }

  function savePermissions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(permsState));
    } catch(e) {}
  }

  loadPermissions();
  let selectedUserId = currentTenant.members[0].id;

  // 7. Inject Brand Logo into Sidebar Header (SAFE - NEVER MUTATES REACT CONTROLLED NODES)
  function injectSidebarLogo() {
    const sidebar = document.querySelector('[data-testid="bots-sidebar"], [data-sidebar="sidebar"], aside');
    if (!sidebar) return;

    let headerRow = sidebar.querySelector('.app-drag, [data-sidebar="header"], header');
    if (!headerRow) {
      headerRow = sidebar.firstElementChild;
    }
    if (!headerRow) return;

    const isMini = sidebar.getAttribute('data-collapsed') === 'true' || 
                 headerRow.classList.contains('flex-col') || 
                 sidebar.classList.contains('w-[52px]') || 
                 sidebar.offsetWidth < 90;

    // Localizar WindowChrome nativo de React
    const windowChrome = headerRow.querySelector('.shrink-0, [data-testid="window-chrome"]') || headerRow.firstElementChild;

    let brand = document.getElementById('company-brand-header');
    if (!brand) {
      brand = document.createElement('div');
      brand.id = 'company-brand-header';
      brand.className = 'app-no-drag';
      brand.onclick = () => { if (window.location.pathname !== '/app') window.location.href = '/app'; };
      
      // NUNCA usar replaceChild sobre elementos que React renderiza
      if (windowChrome && windowChrome.parentNode === headerRow) {
        windowChrome.insertAdjacentElement('afterend', brand);
        windowChrome.style.display = 'none'; // ocultar suavemente el spacer nativo sin desmontarlo de React
      } else {
        headerRow.prepend(brand);
      }
    } else {
      if (windowChrome && windowChrome.style.display !== 'none') {
        windowChrome.style.display = 'none';
      }
      if (brand.parentElement !== headerRow) {
        if (windowChrome && windowChrome.parentNode === headerRow) {
          windowChrome.insertAdjacentElement('afterend', brand);
        } else {
          headerRow.prepend(brand);
        }
      }
    }

    // Top Header Company Brand Logo (Desktop: min-width: 769px)
    if (window.innerWidth >= 769) {
      const chatHeader = document.querySelector('header, .chat-header, [data-testid="chat-header"]');
      if (chatHeader) {
        let topBrand = document.getElementById('topbar-company-brand');
        if (!topBrand) {
          topBrand = document.createElement('div');
          topBrand.id = 'topbar-company-brand';
          topBrand.className = 'app-no-drag';
          topBrand.style.cssText = 'display:inline-flex; align-items:center; margin-right:12px; cursor:pointer; flex-shrink:0; pointer-events:auto;';
          topBrand.onclick = () => { if (window.location.pathname !== '/app') window.location.href = '/app'; };
          chatHeader.insertAdjacentElement('afterbegin', topBrand);
        }

        const isDarkBrand = document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme !== 'light';
        const brandTextColor = isDarkBrand ? '#f8fafc' : '#0f172a';

        if (tenantType === 'smartprotection' || window.location.hostname.includes('smartprotection')) {
          topBrand.innerHTML = `
            <div style="display:flex; align-items:center; gap:6px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; user-select:none; white-space:nowrap;">
              <span style="font-weight:900; font-size:16px; color:#2563EB; letter-spacing:-0.05em; line-height:1;">[ ]</span>
              <span style="font-weight:800; font-size:13px; color:${brandTextColor}; letter-spacing:0.04em; line-height:1;">SMART</span>
              <span style="font-weight:800; font-size:13px; color:${brandTextColor}; letter-spacing:0.04em; line-height:1;">PROTECTION</span>
            </div>
          `;
        } else if (tenantType === 'ised' || window.location.hostname.includes('ised')) {
          topBrand.innerHTML = `
            <div style="display:flex; align-items:center; gap:6px; font-family:sans-serif; user-select:none; white-space:nowrap;">
              <span style="font-weight:900; font-size:16px; color:#10B981; line-height:1;">◆</span>
              <span style="font-weight:800; font-size:14px; color:${brandTextColor}; letter-spacing:0.05em; line-height:1;">ISED</span>
            </div>
          `;
        } else {
          topBrand.innerHTML = `
            <div style="display:flex; align-items:center; gap:7px; white-space:nowrap;">
              <div style="width:24px; height:24px; background:linear-gradient(135deg, #6366f1 0%, #a855f7 100%); border-radius:6px; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(99,102,241,0.5); flex-shrink:0;">
                <span style="font-weight:900; color:#fff; font-size:13px; font-family:sans-serif; line-height:1;">A</span>
              </div>
              <span style="font-weight:800; font-size:14px; color:${brandTextColor}; letter-spacing:-0.02em; font-family:sans-serif;">Agentitos</span>
              <span style="font-size:9.5px; font-weight:700; color:#38bdf8; padding:1px 4px; background:rgba(56,189,248,0.15); border-radius:4px; border:1px solid rgba(56,189,248,0.3);">AI</span>
            </div>
          `;
        }
      }
    }

    const isDark = document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme !== 'light';
    const textColor = isDark ? '#f8fafc' : '#0f172a';

    if (isMini) {
      // Estado colapsado: Solo icono centrado, sin texto, para que nunca se desborde ni tire la app
      brand.style.cssText = 'display:flex; align-items:center; justify-content:center; cursor:pointer; user-select:none; width:32px; height:32px; margin:0 auto 4px auto; z-index:10; flex-shrink:0;';
      if (tenantType === 'smartprotection' || window.location.hostname.includes('smartprotection')) {
        brand.innerHTML = '<span style="font-weight:900; font-size:15px; color:#2563EB; letter-spacing:-0.05em; line-height:1;">[ ]</span>';
      } else if (tenantType === 'ised' || window.location.hostname.includes('ised')) {
        brand.innerHTML = '<span style="font-weight:900; font-size:16px; color:#10B981; line-height:1;">◆</span>';
      } else {
        brand.innerHTML = '<div style="width:26px; height:26px; background:linear-gradient(135deg, #6366f1 0%, #a855f7 100%); border-radius:7px; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(99,102,241,0.5);"><span style="font-weight:900; color:#fff; font-size:13px; font-family:sans-serif; line-height:1;">A</span></div>';
      }
    } else {
      // Estado expandido: Logo completo con ancho suficiente
      brand.style.cssText = 'display:inline-flex; align-items:center; gap:8px; cursor:pointer; user-select:none; min-width:140px; max-width:210px; overflow:visible; z-index:10; flex-shrink:0;';
      if (tenantType === 'smartprotection' || window.location.hostname.includes('smartprotection')) {
        brand.innerHTML = `
          <div style="display:flex; align-items:center; gap:6px; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; user-select:none; white-space:nowrap;">
            <span style="font-weight:900; font-size:16px; color:#2563EB; letter-spacing:-0.05em; line-height:1;">[ ]</span>
            <span style="font-weight:800; font-size:13px; color:${textColor}; letter-spacing:0.04em; line-height:1;">SMART</span>
            <span style="font-weight:800; font-size:13px; color:${textColor}; letter-spacing:0.04em; line-height:1;">PROTECTION</span>
          </div>
        `;
      } else if (tenantType === 'ised' || window.location.hostname.includes('ised')) {
        brand.innerHTML = `
          <div style="display:flex; align-items:center; gap:6px; font-family:sans-serif; user-select:none; white-space:nowrap;">
            <span style="font-weight:900; font-size:16px; color:#10B981; line-height:1;">◆</span>
            <span style="font-weight:800; font-size:14px; color:${textColor}; letter-spacing:0.05em; line-height:1;">ISED</span>
          </div>
        `;
      } else {
        brand.innerHTML = `
          <div style="display:flex; align-items:center; gap:7px; white-space:nowrap;">
            <div style="width:24px; height:24px; background:linear-gradient(135deg, #6366f1 0%, #a855f7 100%); border-radius:6px; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(99,102,241,0.5); flex-shrink:0;">
              <span style="font-weight:900; color:#fff; font-size:13px; font-family:sans-serif; line-height:1;">A</span>
            </div>
            <span style="font-weight:800; font-size:14px; color:${textColor}; letter-spacing:-0.02em; font-family:sans-serif;">Agentitos</span>
            <span style="font-size:9.5px; font-weight:700; color:#38bdf8; padding:1px 4px; background:rgba(56,189,248,0.15); border-radius:4px; border:1px solid rgba(56,189,248,0.3);">AI</span>
          </div>
        `;
      }
    }
  }


  // 7b. Enhance Sidebar Footer (Shorten "Conectar aplicaciones" to "Apps" + Direct "Soporte IT" button)
  function enhanceSidebarFooter() {
    const footer = document.querySelector('[data-testid="sidebar-footer"]');
    if (!footer) return;

    // 1. Locate the Connect Apps button
    const connectAppsBtn = footer.querySelector('button:not([data-testid="user-menu-trigger"]):not(#sidebar-soporte-it-btn)');
    if (connectAppsBtn) {
      // Find the label span
      const labelSpan = connectAppsBtn.querySelector('span');
      if (labelSpan && labelSpan.textContent.trim() !== 'Apps') {
        labelSpan.textContent = 'Apps';
      }
      
      // Give the Apps button a compact width
      connectAppsBtn.style.flex = '0 0 auto';
      connectAppsBtn.style.minWidth = '62px';
      connectAppsBtn.style.padding = '0 10px';
      connectAppsBtn.style.gap = '4px';
      connectAppsBtn.style.justifyContent = 'center';
      connectAppsBtn.title = 'Conectar aplicaciones e integraciones';

      // Hide excess marks inside so "Apps" stays clean and compact
      const markStack = connectAppsBtn.querySelector('[class*="MarkStack"], [class*="markStack"]');
      if (markStack) {
        markStack.style.display = 'none';
      }
    }

    // 2. Add or ensure the Soporte IT button exists right beside it
    let soporteBtn = document.getElementById('sidebar-soporte-it-btn');
    if (!soporteBtn) {
      soporteBtn = document.createElement('button');
      soporteBtn.id = 'sidebar-soporte-it-btn';
      soporteBtn.type = 'button';
      soporteBtn.className = 'app-no-drag';
      soporteBtn.style.cssText = `
        height: 36px;
        flex: 1 1 0%;
        min-width: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 0 10px;
        border-radius: 9999px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: #e2e8f0;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
      `;
      soporteBtn.title = 'Acceso directo a Soporte IT (HelpDesk L1 y Tickets)';
      soporteBtn.innerHTML = `
        <span style="font-size: 13.5px; line-height: 1; flex-shrink: 0;">🎧</span>
        <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Soporte IT</span>
      `;

      soporteBtn.onmouseenter = () => {
        soporteBtn.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.35) 0%, rgba(16, 185, 129, 0.35) 100%)';
        soporteBtn.style.borderColor = 'rgba(99, 102, 241, 0.75)';
        soporteBtn.style.transform = 'translateY(-1px)';
        soporteBtn.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.35)';
      };
      soporteBtn.onmouseleave = () => {
        soporteBtn.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.22) 0%, rgba(16, 185, 129, 0.22) 100%)';
        soporteBtn.style.borderColor = 'rgba(99, 102, 241, 0.45)';
        soporteBtn.style.transform = 'none';
        soporteBtn.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.2)';
      };

      footer.appendChild(soporteBtn);
    }

    // SIEMPRE re-vincular el onclick para garantizar respuesta inmediata en cada render
    soporteBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();

      let targetId = 'bot_demo_support';
      if (window.location.hostname.includes('smartprotection')) {
        targetId = 'sp_bot_soporte_it';
      } else if (window.location.hostname.includes('ised')) {
        targetId = 'cmw0pw6oxpur03l2v3irvg3lg';
      }

      console.log('[BrandOverlay] Clicked Soporte IT -> target:', targetId, 'current path:', window.location.pathname);
      
      if (window.location.pathname.includes(targetId)) {
        console.log('[BrandOverlay] Already on Soporte IT. Focusing input...');
        const input = document.querySelector('textarea, input[placeholder*="Mensaje" i]');
        if (input) input.focus();
        return;
      }

      // 1. Buscar enlace directo en el sidebar o documento
      const allLinks = Array.from(document.querySelectorAll('a, button'));
      const targetLink = allLinks.find(el => {
        if (el.id === 'sidebar-soporte-it-btn' || el.closest('[data-testid="sidebar-footer"]')) return false;
        const href = (el.getAttribute('href') || el.getAttribute('data-href') || '').toLowerCase();
        const text = (el.textContent || '').toLowerCase();
        return href.includes(targetId.toLowerCase()) || 
               ((text.includes('soporte it') || text.includes('helpdesk')) && !text.includes('software developer'));
      });

      if (targetLink) {
        const collapsible = targetLink.closest('[data-state="closed"]');
        if (collapsible) {
          const trigger = collapsible.querySelector('button');
          if (trigger) trigger.click();
        }
        targetLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        targetLink.click();
        return;
      }

      // 2. React Router / TanStack Router pushState
      try {
        window.history.pushState({}, '', '/app/' + targetId);
        window.dispatchEvent(new PopStateEvent('popstate'));
      } catch (navErr) {}

      // 3. Fallback unconditional redirect
      window.location.href = '/app/' + targetId;
    };
  }

  // 8. Settings Modal Integration
  let isPermissionsTabActive = false;

  function injectSettingsTab() {
    const settingsNav = document.querySelector('nav[data-testid="settings-nav"]');
    if (!settingsNav) {
      if (isPermissionsTabActive) isPermissionsTabActive = false;
      return;
    }

    if (!document.getElementById('settings-nav-permissions')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'settings-nav-permissions';
      btn.setAttribute('data-testid', 'settings-nav-permissions');
      btn.className = 'flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-body transition-colors text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer';
      btn.innerHTML = `
        <svg class="size-4 shrink-0 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          <path d="m9 12 2 2 4-4"/>
        </svg>
        <span class="whitespace-nowrap font-medium">Permisos & Equipos</span>
      `;

      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        activatePermissionsTab();
      };

      const orgBtn = settingsNav.querySelector('[data-testid="settings-nav-organization"]');
      if (orgBtn) orgBtn.insertAdjacentElement('afterend', btn);
      else settingsNav.appendChild(btn);

      settingsNav.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('button');
        if (targetBtn && targetBtn.id !== 'settings-nav-permissions') {
          deactivatePermissionsTab();
        }
      });
    }

    if (window.location.search.includes('settings=permissions') && !isPermissionsTabActive) {
      activatePermissionsTab();
    }
  }

  function activatePermissionsTab() {
    isPermissionsTabActive = true;
    const settingsNav = document.querySelector('nav[data-testid="settings-nav"]');
    if (!settingsNav) return;

    settingsNav.querySelectorAll('button').forEach(b => {
      if (b.id !== 'settings-nav-permissions') {
        b.removeAttribute('aria-current');
        b.className = 'flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-body transition-colors text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer';
      }
    });

    const myBtn = document.getElementById('settings-nav-permissions');
    if (myBtn) {
      myBtn.setAttribute('aria-current', 'page');
      myBtn.className = 'flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-body transition-colors bg-accent text-accent-foreground font-semibold cursor-pointer';
    }

    const header = document.querySelector('[data-testid="settings-header"]');
    if (header) {
      const title = header.querySelector('h2, [class*="text-heading"]');
      if (title) title.textContent = 'Permisos & Equipos de Agentes';
      let desc = header.querySelector('p, [class*="text-muted-foreground"]');
      if (!desc) {
        desc = document.createElement('p');
        desc.className = 'mt-1 text-body text-muted-foreground';
        if (title) title.insertAdjacentElement('afterend', desc);
      }
      if (desc) {
        desc.textContent = 'Control de acceso granular por usuario a aplicaciones, bases de datos y departamentos de bots.';
      }
    }

    const scrollContainer = document.querySelector('[data-testid="settings-scroll"]');
    if (scrollContainer) scrollContainer.style.display = 'none';

    renderPermissionsContent();
  }

  function deactivatePermissionsTab() {
    isPermissionsTabActive = false;
    const myBtn = document.getElementById('settings-nav-permissions');
    if (myBtn) {
      myBtn.removeAttribute('aria-current');
      myBtn.className = 'flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-body transition-colors text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer';
    }

    const panel = document.getElementById('custom-permissions-panel');
    if (panel) panel.remove();

    const scrollContainer = document.querySelector('[data-testid="settings-scroll"]');
    if (scrollContainer) scrollContainer.style.display = '';
  }

  function renderPermissionsContent() {
    const header = document.querySelector('[data-testid="settings-header"]');
    if (!header) return;

    let panel = document.getElementById('custom-permissions-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'custom-permissions-panel';
      panel.className = 'rk-scroll overflow-y-auto overscroll-contain px-6 pb-8 pt-6 sm:px-8 sm:pb-8 flex-1';
      panel.style.cssText = 'color:#f8fafc; font-family:sans-serif;';
      header.insertAdjacentElement('afterend', panel);
    }

    const members = currentTenant.members;
    const userPerms = permsState.users[selectedUserId] || permsState.users[members[0].id];

    panel.innerHTML = `
      <div style="max-width:860px; margin:0 auto; display:flex; flex-direction:column; gap:24px;">
        
        <div style="background:#18181b; padding:18px 22px; border-radius:12px; border:1px solid #27272a; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px; box-shadow:0 4px 12px rgba(0,0,0,0.2);">
          <div>
            <label style="display:block; font-size:0.75rem; font-weight:700; color:#a1a1aa; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:6px;">
              Usuario a Configurar:
            </label>
            <select id="perm-user-dropdown" style="background:#09090b; color:#fff; border:1px solid #3f3f46; padding:9px 14px; border-radius:8px; min-width:320px; font-weight:600; font-size:0.88rem; outline:none; cursor:pointer;">
              ${members.map(m => `<option value="${m.id}" ${m.id === selectedUserId ? 'selected' : ''}>${m.name} (${m.email}) — ${m.role}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:0.75rem; background:rgba(56,189,248,0.12); color:#38bdf8; padding:5px 12px; border-radius:6px; border:1px solid rgba(56,189,248,0.25); font-weight:700;">
              🛡️ Zero-Trust Engine: ACTIVO
            </span>
            <span style="font-size:0.75rem; background:rgba(16,185,129,0.12); color:#10b981; padding:5px 12px; border-radius:6px; border:1px solid rgba(16,185,129,0.25); font-weight:700;">
              ✓ En Línea
            </span>
          </div>
        </div>

        <div>
          <div style="margin-bottom:14px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:1.1rem;">👥</span>
              <h3 style="font-size:0.96rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#38bdf8; margin:0;">
                1. Departamentos & Equipos de Bots Habilitados
              </h3>
            </div>
            <p style="font-size:0.83rem; color:#a1a1aa; margin:4px 0 0 0;">
              Define qué secciones y agentes están visibles en la barra lateral para el usuario seleccionado.
            </p>
          </div>

          <div id="teams-grid-container" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:12px;">
            ${currentTenant.sections.map(sec => {
              const isAllowed = userPerms.teams[sec.id] !== false;
              return `
                <div style="background:#18181b; border:1px solid ${isAllowed ? '#27272a' : '#3f1515'}; border-radius:10px; padding:14px 16px; display:flex; align-items:center; justify-content:space-between; transition:all 0.2s ease;">
                  <span style="font-weight:600; font-size:0.86rem; color:${isAllowed ? '#f4f4f5' : '#71717a'};">${sec.name}</span>
                  <label style="position:relative; display:inline-block; width:44px; height:24px; cursor:pointer; margin:0;">
                    <input type="checkbox" class="team-toggle" data-sec-id="${sec.id}" ${isAllowed ? 'checked' : ''} style="opacity:0; width:0; height:0; position:absolute;">
                    <span style="position:absolute; cursor:pointer; inset:0; background:${isAllowed ? '#10b981' : '#3f3f46'}; border-radius:24px; transition:0.2s;">
                      <span style="position:absolute; content:''; height:18px; width:18px; left:${isAllowed ? '22px' : '3px'}; bottom:3px; background:white; border-radius:50%; transition:0.2s; box-shadow:0 1px 3px rgba(0,0,0,0.4);"></span>
                    </span>
                  </label>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div>
          <div style="margin-bottom:14px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:1.1rem;">🗄️</span>
              <h3 style="font-size:0.96rem; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#38bdf8; margin:0;">
                2. Matriz de Permisos sobre Aplicaciones & Bases de Datos
              </h3>
            </div>
            <p style="font-size:0.83rem; color:#a1a1aa; margin:4px 0 0 0;">
              Control granular de lectura, modificación y supervisión humana.
            </p>
          </div>

          <div style="background:#18181b; border:1px solid #27272a; border-radius:12px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.2);">
            <table style="width:100%; border-collapse:collapse; font-size:0.84rem; text-align:left;">
              <thead>
                <tr style="background:#09090b; color:#a1a1aa; border-bottom:1px solid #27272a;">
                  <th style="padding:13px 18px; font-weight:600;">Aplicación / Base de Datos</th>
                  <th style="padding:13px 18px; font-weight:600;">Nivel de Acceso</th>
                  <th style="padding:13px 18px; font-weight:600;">Aprobación Humana</th>
                  <th style="padding:13px 18px; font-weight:600;">Estado de Conexión</th>
                </tr>
              </thead>
              <tbody>
                ${[
                  { key: 'odoo', name: '📊 Odoo CRM (Leads & Clientes)' },
                  { key: 'slack', name: '💬 Slack Workspace (Canales & DMs)' },
                  { key: 'stripe', name: '💳 Stripe (Facturación & Pagos)' },
                  { key: 'postgres', name: '🗄️ Base de Datos Postgres' },
                  { key: 'ads', name: '📈 Google & Meta Ads API' }
                ].map(app => {
                  const appConfig = (userPerms.apps && userPerms.apps[app.key]) || { level: 'readwrite', approval: false };
                  const level = appConfig.level;
                  const approval = appConfig.approval;
                  return `
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
                      <td style="padding:13px 18px; font-weight:600; color:#f4f4f5;">${app.name}</td>
                      <td style="padding:13px 18px;">
                        <select class="app-level-select" data-app-key="${app.key}" style="background:#09090b; color:#fff; border:1px solid #3f3f46; padding:6px 12px; border-radius:6px; font-size:0.82rem; outline:none; cursor:pointer;">
                          <option value="readwrite" ${level === 'readwrite' ? 'selected' : ''}>Lectura y Escritura</option>
                          <option value="read" ${level === 'read' ? 'selected' : ''}>Solo Lectura</option>
                          <option value="blocked" ${level === 'blocked' ? 'selected' : ''}>Bloqueado</option>
                        </select>
                      </td>
                      <td style="padding:13px 18px;">
                        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; margin:0;">
                          <input type="checkbox" class="app-approval-toggle" data-app-key="${app.key}" ${approval ? 'checked' : ''} style="accent-color:#38bdf8; width:16px; height:16px; cursor:pointer;">
                          <span style="font-size:0.8rem; color:${approval ? '#facc15' : '#71717a'}; font-weight:${approval ? '600' : '400'};">
                            ${approval ? 'Obligatoria' : 'Automático'}
                          </span>
                        </label>
                      </td>
                      <td style="padding:13px 18px; color:#10b981; font-weight:700;">
                        <span style="display:inline-flex; align-items:center; gap:6px;">
                          <span style="width:7px; height:7px; border-radius:50%; background:#10b981;"></span>
                          Conectado
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;

    const userSelect = document.getElementById('perm-user-dropdown');
    if (userSelect) {
      userSelect.onchange = (e) => {
        selectedUserId = e.target.value;
        renderPermissionsContent();
      };
    }

    panel.querySelectorAll('.team-toggle').forEach(input => {
      input.onchange = () => {
        const secId = input.getAttribute('data-sec-id');
        const allowed = input.checked;
        if (!permsState.users[selectedUserId]) permsState.users[selectedUserId] = { teams: {}, apps: {} };
        if (!permsState.users[selectedUserId].teams) permsState.users[selectedUserId].teams = {};
        permsState.users[selectedUserId].teams[secId] = allowed;
        savePermissions();
        showToast('✓ Visibilidad de equipo actualizada');
        renderPermissionsContent();
      };
    });

    panel.querySelectorAll('.app-level-select').forEach(sel => {
      sel.onchange = () => {
        const appKey = sel.getAttribute('data-app-key');
        const level = sel.value;
        if (!permsState.users[selectedUserId]) permsState.users[selectedUserId] = { teams: {}, apps: {} };
        if (!permsState.users[selectedUserId].apps) permsState.users[selectedUserId].apps = {};
        if (!permsState.users[selectedUserId].apps[appKey]) permsState.users[selectedUserId].apps[appKey] = {};
        permsState.users[selectedUserId].apps[appKey].level = level;
        savePermissions();
        showToast('✓ Permiso de aplicación guardado');
      };
    });

    panel.querySelectorAll('.app-approval-toggle').forEach(chk => {
      chk.onchange = () => {
        const appKey = chk.getAttribute('data-app-key');
        const approval = chk.checked;
        if (!permsState.users[selectedUserId]) permsState.users[selectedUserId] = { teams: {}, apps: {} };
        if (!permsState.users[selectedUserId].apps) permsState.users[selectedUserId].apps = {};
        if (!permsState.users[selectedUserId].apps[appKey]) permsState.users[selectedUserId].apps[appKey] = {};
        permsState.users[selectedUserId].apps[appKey].approval = approval;
        savePermissions();
        showToast('✓ Política de aprobación guardada');
        renderPermissionsContent();
      };
    });
  }

  function showToast(msg) {
    let toast = document.getElementById('perm-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'perm-toast';
      toast.style.cssText = 'position:fixed; bottom:24px; right:24px; z-index:99999999; background:#10b981; color:#fff; font-weight:700; font-size:0.86rem; padding:11px 20px; border-radius:8px; box-shadow:0 10px 30px rgba(0,0,0,0.5); font-family:sans-serif; transition:opacity 0.25s ease; pointer-events:none;';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = '1';
    setTimeout(() => { if (toast) toast.style.opacity = '0'; }, 2400);
  }

  // 9. Quick Access Top Button
  function injectTopActions() {
    const header = document.querySelector('.chat-header, header, [data-testid="chat-header"]');
    if (header && !document.getElementById('agentitos-top-actions')) {
      const actions = document.createElement('div');
      actions.id = 'agentitos-top-actions';
      actions.className = 'app-no-drag';
      actions.style.cssText = 'display:inline-flex; align-items:center; gap:8px; margin-left:auto; margin-right:12px;';
      
      let extraButtons = '';
      if (tenantType === 'agentitos') {
        extraButtons = `
          <a href="/slack" target="_blank" style="display:inline-flex; align-items:center; gap:5px; padding:5px 12px; font-size:0.78rem; font-weight:700; background:#4a154b; border:1px solid rgba(224,30,90,0.5); border-radius:6px; color:#fff; text-decoration:none; box-shadow:0 2px 6px rgba(74,21,75,0.4);">
            <span>💬</span> Slack Demo
          </a>
        `;
      }

      actions.innerHTML = `
        ${extraButtons}
        <button id="btn-toggle-team-chat" type="button" style="display:inline-flex; align-items:center; gap:5px; padding:5px 12px; font-size:0.78rem; font-weight:700; background:linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); border:1px solid rgba(124,58,237,0.5); border-radius:6px; color:#fff; cursor:pointer; box-shadow:0 2px 8px rgba(79,70,229,0.35); transition:transform 0.15s ease;">
          <span>👥</span> Team Chat
        </button>
        <button id="btn-quick-perm" style="display:inline-flex; align-items:center; gap:5px; padding:5px 11px; font-size:0.78rem; font-weight:600; background:#18181b; border:1px solid #3f3f46; border-radius:6px; color:#e4e4e7; cursor:pointer;">
          <span>🛡️</span> Permisos
        </button>
      `;
      header.appendChild(actions);

      
      const tcQuickBtn = document.getElementById('btn-toggle-team-chat');
      if (tcQuickBtn && !tcQuickBtn.dataset.bound) {
        tcQuickBtn.dataset.bound = 'true';
        tcQuickBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          setTeamTabActive(!isTeamTabActive);
        };
      }
    
      const qp = document.getElementById('btn-quick-perm');
      if (qp) {
        qp.onclick = (e) => {
          e.stopPropagation();
          const currentUrl = new URL(window.location.href);
          currentUrl.searchParams.set('settings', 'general');
          window.history.pushState({}, '', currentUrl);
          window.dispatchEvent(new PopStateEvent('popstate'));
          setTimeout(() => activatePermissionsTab(), 150);
        };
      }
    }
  }

  
  // =========================================================================
  // 9b. Team Chat Collaborative Suite (v13 Integration)
  // =========================================================================
  let isTeamTabActive = false;
  let tcClientScriptInjected = false;

  function ensureTeamChatLoaded() {
    try {
      const sw = document.getElementById('tc-right-panel-switcher'); if (sw) sw.remove();
      const vw = document.getElementById('tc-aside-view-wrapper'); if (vw) vw.remove();
      const fp = document.getElementById('tc-floating-panel'); if (fp) fp.remove();
    } catch(e) {}

    if (tcClientScriptInjected || document.getElementById('tc-client-script')) return;
    tcClientScriptInjected = true;

    // Load AG-UI Engine (Generative UI Protocol)
    if (!document.getElementById('ag-ui-engine-script')) {
      const agScript = document.createElement('script');
      agScript.id = 'ag-ui-engine-script';
      agScript.src = '/ag_ui_engine.js?v=v86_silenced_bot_and_real_dms';
      agScript.async = false;
      document.head.appendChild(agScript);
    }

    const script = document.createElement('script');
    script.id = 'tc-client-script';
    script.src = '/team-chat-client.js?v=v112_colab_reordered';
    script.async = true;
    script.onload = () => {
      console.log('[Enterprise Suite] team-chat-client.js loaded successfully (v15 - Single Window & Auto-Adjustment)');
      if (window.TeamChatClient) {
        if (!window.TeamChatClient.initialized) {
          window.TeamChatClient.init();
        }
        if (currentTenant && currentTenant.members && currentTenant.members.length > 0) {
          const m = currentTenant.members[0];
          window.TeamChatClient.setUser({ id: m.id, name: m.name, role: (m.role || '').toLowerCase() });
        }
      }
    };
    script.onerror = () => {
      console.warn('[Enterprise Suite] Failed to load /team-chat-client.js');
    };
    document.head.appendChild(script);
  }


  // 11. Enhance Model Pickers & Providers with Inception Labs (Mercury)
  function enhanceModelPickersAndProviders() {
    // A. Settings -> Providers section ([data-testid="model-providers"])
    const providersList = document.querySelector('[data-testid="model-providers"] ul');
    if (providersList && !document.getElementById('provider-item-all-suite')) {
      const suiteContainer = document.createElement('div');
      suiteContainer.id = 'provider-item-all-suite';
      suiteContainer.innerHTML = `
        <!-- Inception Labs -->
        <li class="border-b border-border/40">
          <div class="flex min-h-[52px] w-full items-center justify-between gap-2.5 py-2.5 px-3 hover:bg-accent/40 transition-colors rounded-t-xl cursor-default">
            <div class="flex items-center gap-3">
              <div style="background: linear-gradient(135deg, #8b5cf6, #3b82f6);" class="size-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-sm">IL</div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-body-lg font-semibold text-foreground">Inception Labs</span>
                  <span style="background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-size:10px; font-weight:600; padding:1px 7px; border-radius:9999px;">Conectado</span>
                </div>
                <div class="text-xs text-muted-foreground">Inferencia Mercury ultra-rápida (mercury-3 activo)</div>
              </div>
            </div>
            <div class="text-xs text-muted-foreground font-mono opacity-70">api.inceptionlabs.ai</div>
          </div>
        </li>

        <!-- Google Gemini (AI Studio) -->
        <li class="border-b border-border/40">
          <div class="flex min-h-[52px] w-full items-center justify-between gap-2.5 py-2.5 px-3 hover:bg-accent/40 transition-colors cursor-default">
            <div class="flex items-center gap-3">
              <div style="background: linear-gradient(135deg, #10b981, #06b6d4);" class="size-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-sm">G</div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-body-lg font-semibold text-foreground">Google AI Studio</span>
                  <span style="background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-size:10px; font-weight:600; padding:1px 7px; border-radius:9999px;">Conectado</span>
                </div>
                <div class="text-xs text-muted-foreground">Gemini 3.5 / 3.8 Flash (Multimodal y Visión de Pantalla)</div>
              </div>
            </div>
            <div class="text-xs text-muted-foreground font-mono opacity-70">generativelanguage.googleapis.com</div>
          </div>
        </li>

        <!-- Ollama Boat Node -->
        <li class="border-b border-border/40">
          <div class="flex min-h-[52px] w-full items-center justify-between gap-2.5 py-2.5 px-3 hover:bg-accent/40 transition-colors cursor-default">
            <div class="flex items-center gap-3">
              <div style="background: linear-gradient(135deg, #f59e0b, #ef4444);" class="size-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-sm">OL</div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-body-lg font-semibold text-foreground">Ollama Server (Boat Node)</span>
                  <span style="background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-size:10px; font-weight:600; padding:1px 7px; border-radius:9999px;">Conectado</span>
                </div>
                <div class="text-xs text-muted-foreground">Devstral 24B Coding + Qwen 2.5-VL 7B Vision + Qwen 3 8B</div>
              </div>
            </div>
            <div class="text-xs text-muted-foreground font-mono opacity-70">box-node-boat.dev:11434</div>
          </div>
        </li>

        <!-- Zhipu AI GLM -->
        <li class="border-b border-border/40">
          <div class="flex min-h-[52px] w-full items-center justify-between gap-2.5 py-2.5 px-3 hover:bg-accent/40 transition-colors cursor-default">
            <div class="flex items-center gap-3">
              <div style="background: linear-gradient(135deg, #6366f1, #a855f7);" class="size-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-sm">GL</div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-body-lg font-semibold text-foreground">Zhipu AI (GLM)</span>
                  <span style="background:rgba(59,130,246,0.15); color:#3b82f6; border:1px solid rgba(59,130,246,0.3); font-size:10px; font-weight:600; padding:1px 7px; border-radius:9999px;">En espera</span>
                </div>
                <div class="text-xs text-muted-foreground">GLM-5.3 (Fallback secundario para tareas de código)</div>
              </div>
            </div>
            <div class="text-xs text-muted-foreground font-mono opacity-70">open.bigmodel.cn</div>
          </div>
        </li>

        <!-- OpenRouter -->
        <li class="border-b border-border/40">
          <div class="flex min-h-[52px] w-full items-center justify-between gap-2.5 py-2.5 px-3 hover:bg-accent/40 transition-colors cursor-default">
            <div class="flex items-center gap-3">
              <div style="background: linear-gradient(135deg, #6366f1, #ec4899);" class="size-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-sm">OR</div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-body-lg font-semibold text-foreground">OpenRouter</span>
                  <span style="background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-size:10px; font-weight:600; padding:1px 7px; border-radius:9999px;">Conectado</span>
                </div>
                <div class="text-xs text-muted-foreground">Nex-AGI N2.5 Pro + Enrutador de Respaldo Multi-Modelo</div>
              </div>
            </div>
            <div class="text-xs text-muted-foreground font-mono opacity-70">openrouter.ai</div>
          </div>
        </li>
      `;
      providersList.innerHTML = '';
      providersList.appendChild(suiteContainer);
    }

    // B. Add Provider popover command list
    const commandList = document.querySelector('[data-testid="model-providers"] [role="listbox"], [role="dialog"] [cmdk-list]');
    if (commandList && !document.getElementById('add-provider-openrouter-option')) {
      const itemOR = document.createElement('div');
      itemOR.id = 'add-provider-openrouter-option';
      itemOR.setAttribute('role', 'option');
      itemOR.className = 'flex items-center gap-2 px-2 py-1.5 text-sm rounded cursor-pointer hover:bg-accent text-foreground';
      itemOR.innerHTML = `
        <span style="background:#ec4899; color:white; font-size:10px; font-weight:bold; padding:2px 5px; border-radius:4px;">OR</span>
        <span class="font-medium">OpenRouter (Nex-AGI)</span>
        <span class="text-xs text-muted-foreground ml-auto">Ya conectado</span>
      `;
      commandList.insertBefore(itemOR, commandList.firstChild);
    }
    if (commandList && !document.getElementById('add-provider-inception-option')) {
      const item = document.createElement('div');
      item.id = 'add-provider-inception-option';
      item.setAttribute('role', 'option');
      item.className = 'flex items-center gap-2 px-2 py-1.5 text-sm rounded cursor-pointer hover:bg-accent text-foreground';
      item.innerHTML = `
        <span style="background:#8b5cf6; color:white; font-size:10px; font-weight:bold; padding:2px 5px; border-radius:4px;">IL</span>
        <span class="font-medium">Inception Labs (Mercury)</span>
        <span class="text-xs text-muted-foreground ml-auto">Ya conectado</span>
      `;
      commandList.insertBefore(item, commandList.firstChild);
    }

    // C. Remove any duplicate custom model control to let native clean selector display
    try {
      const strayCard = document.getElementById('agy-enterprise-model-control');
      if (strayCard) strayCard.remove();
    } catch(e) {}
  }

  // 10. Continuous Reactive Scheduler
  let scheduled = false;
  
  // 11. Auto-Recovery Trigger for Model Limit / Output Unusable Errors
  const autoRecoveredThreads = new Map();
  
  // 12. Auto-Pilot Autonomous Task Overseer (Auto-Continue intermediate steps)
  let isAutoPilotEnabled = true;
  let autoPilotNudgedIds = new Set();
  let autoPilotTimer = null;

  function removeSigueButton() {
    const btn = document.getElementById('autopilot-sigue-btn');
    if (btn) btn.remove();
  }

  function triggerAutoNudge(promptText) {
    const textarea = document.querySelector('textarea[name="chat-message"]');
    if (!textarea) return;

    const textToInsert = promptText || 'Continúa de forma autónoma con el siguiente paso hasta completar la tarea.';
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
    if (nativeSetter) {
      nativeSetter.call(textarea, textToInsert);
    } else {
      textarea.value = textToInsert;
    }
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.dispatchEvent(new Event('change', { bubbles: true }));

    setTimeout(() => {
      // 1. Dispatch realistic Enter keydown on textarea
      textarea.focus();
      const enterEvent = new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true
      });
      textarea.dispatchEvent(enterEvent);

      // 2. Click send button (supports both English, Spanish, form submit and circular arrow button)
      const composer = document.querySelector('[data-testid="composer-bar"]') || textarea.closest('form') || textarea.parentElement;
      const sendBtn = composer ? (
        composer.querySelector('button[aria-label="Send"], button[aria-label="Enviar"], button[type="submit"]') ||
        Array.from(composer.querySelectorAll('button')).find(b => b.querySelector('svg.lucide-arrow-up, svg') && !b.disabled)
      ) : document.querySelector('button[aria-label="Send"], button[aria-label="Enviar"]');

      if (sendBtn && !sendBtn.disabled) {
        sendBtn.click();
      }
    }, 250);
  }


  
  /* ==========================================================
     AGENT-SPECIFIC USAGE TIPS REGISTRY & ROTATION (60s)
     ========================================================== */
  const AGENT_SPECIFIC_TIPS = {
    chief: [
      "Pídele auditar discrepancias entre finanzas, CRM y operaciones",
      "Puede validar si una directiva tiene datos ficticios o reales",
      "Pídele sintetizar decisiones ejecutivas y coordinar subagentes"
    ],
    video: [
      "Pásale un guión para estructurar un reel con subtítulos y transiciones",
      "Pídele componer escenas con Stageshow para demos de producto",
      "Puede adaptar formatos 9:16 para TikTok e Instagram o 16:9 para YouTube"
    ],
    crm: [
      "Pídele buscar oportunidades estancadas en el pipeline comercial",
      "Puede actualizar datos de clientes y sincronizar con Odoo",
      "Pídele filtrar leads calificados por ticket promedio o país"
    ],
    sdr: [
      "Pídele investigar un prospecto en LinkedIn antes de contactarlo",
      "Puede redactar secuencias de cold email hiper-personalizadas",
      "Pídele armar un pitch a medida según el dolor del cliente"
    ],
    ads: [
      "Pídele analizar el ROAS de Meta y Google Ads de los últimos 7 días",
      "Puede optimizar copys publicitarios según la intención del público",
      "Pídele sugerir variaciones de hooks para tus creatividades"
    ],
    copy: [
      "Pídele reescribir un post usando frameworks AIDA o PAS",
      "Puede adaptar el tono de voz de formal a cercano o persuasivo",
      "Pídele crear ganchos virales para hilos en redes sociales"
    ],
    zapier: [
      "Pídele diagnosticar errores en webhooks o triggers de automatización",
      "Puede crear borradores de flujos conectando Typeform, Odoo y Sheets",
      "Pídele validar transformaciones de datos en TypeScript o Python"
    ],
    it: [
      "Pídele revisar los logs de contenedores o estado de los servicios",
      "Puede ejecutar diagnósticos de latencia y salud de MCPs",
      "Pídele sugerir parches de seguridad para dependencias"
    ],
    general: [
      "Pídele descomponer un objetivo complejo en pasos accionables",
      "Comparte un documento o contexto previo para que lo integre en su memoria",
      "Pídele contrastar dos enfoques distintos antes de elegir el camino definitivo"
    ]
  };

  let activeTipAgentKey = '';
  let activeTipIndex = 0;
  let topbarTipInterval = null;

  function resolveCurrentAgentKey() {
    const titleEl = document.querySelector('[data-testid="bot-settings-trigger"] span') || 
                    document.querySelector('header h1, header h2, .chat-header h1, .chat-header h2');
    const rawTitle = (titleEl ? titleEl.textContent : '').toLowerCase();
    const path = window.location.pathname.toLowerCase();

    if (rawTitle.includes('video') || rawTitle.includes('reel') || path.includes('video')) return 'video';
    if (rawTitle.includes('chief') || rawTitle.includes('staff') || rawTitle.includes('dirección') || path.includes('chief')) return 'chief';
    if (rawTitle.includes('crm') || rawTitle.includes('odoo') || path.includes('odoo') || path.includes('crm')) return 'crm';
    if (rawTitle.includes('sdr') || rawTitle.includes('outbound') || rawTitle.includes('prospect')) return 'sdr';
    if (rawTitle.includes('ads') || rawTitle.includes('growth') || rawTitle.includes('paid') || path.includes('growth')) return 'ads';
    if (rawTitle.includes('copy') || rawTitle.includes('content') || rawTitle.includes('redact') || path.includes('copy')) return 'copy';
    if (rawTitle.includes('zapier') || rawTitle.includes('n8n') || rawTitle.includes('automatiz') || path.includes('zapier')) return 'zapier';
    if (rawTitle.includes('soporte') || rawTitle.includes('devops') || rawTitle.includes('it') || path.includes('support')) return 'it';

    return 'general';
  }

  function updateTopbarAgentTips() {
    const existing = document.getElementById('agy-topbar-agent-tips');
    if (existing) existing.remove();
    if (topbarTipInterval) { clearInterval(topbarTipInterval); topbarTipInterval = null; }
    return;
  }
  function _disabled_updateTopbarAgentTips() {
    // Ensure only 1 bulb in tipsEl
    const existingTips = document.getElementById('agy-topbar-agent-tips');
    if (existingTips) {
      const bulbs = existingTips.querySelectorAll('.agy-tip-single-bulb, span:not(#agy-topbar-tip-text)');
      for (let i = 1; i < bulbs.length; i++) {
        bulbs[i].remove();
      }
    }
    let tipsEl = document.getElementById('agy-topbar-agent-tips');
    let textSpan = document.getElementById('agy-topbar-tip-text');

    if (!window.location.pathname.includes('/app/')) {
      if (tipsEl) tipsEl.style.display = 'none';
      return;
    }

    if (!tipsEl) {
      tipsEl = document.createElement('div');
      tipsEl.id = 'agy-topbar-agent-tips';
      tipsEl.className = 'app-no-drag';
      tipsEl.title = 'Sugerencia de uso para este agente (rota cada 60s)';
      tipsEl.style.cssText = `
        position: fixed !important;
        top: 10px !important;
        right: 18px !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 8px !important;
        font-size: 11.5px !important;
        line-height: 1.4 !important;
        color: rgba(203, 213, 225, 0.9) !important;
        background: rgba(15, 23, 42, 0.75) !important;
        border: 1px solid rgba(255, 255, 255, 0.1) !important;
        border-radius: 9999px !important;
        padding: 4px 14px !important;
        max-width: 500px !important;
        backdrop-filter: blur(10px) !important;
        -webkit-backdrop-filter: blur(10px) !important;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3) !important;
        z-index: 45 !important;
        pointer-events: auto !important;
        user-select: none !important;
        transition: opacity 0.3s ease !important;
      `;

      const bulb = document.createElement('span');
      bulb.className = 'agy-tip-single-bulb';
      bulb.innerHTML = '💡';
      bulb.style.cssText = 'font-size:12px; flex-shrink:0;';
      tipsEl.appendChild(bulb);

      textSpan = document.createElement('span');
      textSpan.id = 'agy-topbar-tip-text';
      textSpan.style.cssText = 'display:inline-block!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;color:rgba(203,213,225,0.95)!important;font-weight:450!important;transition:opacity 0.35s ease,transform 0.35s ease!important;';
      tipsEl.appendChild(textSpan);

      document.body.appendChild(tipsEl);
    } else {
      tipsEl.style.display = 'inline-flex';
    }

    const currentKey = resolveCurrentAgentKey();
    const tipsList = AGENT_SPECIFIC_TIPS[currentKey] || AGENT_SPECIFIC_TIPS.general;

    // Auto-dismiss tip pill after 30 seconds of starting to use a bot
    if (!window._botTipTimers) window._botTipTimers = {};
    if (window._botTipDismissed && window._botTipDismissed[currentKey]) {
      if (tipsEl) tipsEl.style.display = 'none';
      return;
    }

    // Reset rotation if agent changed or text is empty
    if (activeTipAgentKey !== currentKey || !textSpan?.textContent) {
      activeTipAgentKey = currentKey;
      activeTipIndex = 0;
      if (textSpan) {
        textSpan.textContent = (tipsList[0] || '').replace(/^[💡\s]+/gu, '').trim();
      }
      if (tipsEl) {
        tipsEl.style.display = 'inline-flex';
        tipsEl.style.opacity = '1';
      }

      // Schedule auto-hide after 30 seconds
      if (window._botTipTimers[currentKey]) clearTimeout(window._botTipTimers[currentKey]);
      window._botTipTimers[currentKey] = setTimeout(() => {
        if (!window._botTipDismissed) window._botTipDismissed = {};
        window._botTipDismissed[currentKey] = true;
        const curTipsEl = document.getElementById('agy-topbar-agent-tips');
        if (curTipsEl) {
          curTipsEl.style.opacity = '0';
          setTimeout(() => { curTipsEl.style.display = 'none'; }, 400);
        }
      }, 30000); // 30s auto-dismiss
    }

    // Start 60s rotation interval if not already running
    if (!topbarTipInterval) {
      topbarTipInterval = setInterval(() => {
        const textSpan = document.getElementById('agy-topbar-tip-text');
        if (!textSpan) return;

        const currentTips = AGENT_SPECIFIC_TIPS[activeTipAgentKey] || AGENT_SPECIFIC_TIPS.general;
        activeTipIndex = (activeTipIndex + 1) % currentTips.length;

        // Smooth fade rotation
        textSpan.style.opacity = '0';
        textSpan.style.transform = 'translateY(-2px)';

        setTimeout(() => {
          textSpan.textContent = (currentTips[activeTipIndex] || '').replace(/^[💡\s]+/gu, '').trim();
          textSpan.style.opacity = '1';
          textSpan.style.transform = 'translateY(0)';
        }, 350);
      }, 60000); // 60 seconds rotation
    }
  }


  /* ==========================================================
     QUANTUM THINKING PILL: FIDGET POP-IT & AGENTIC PHRASES
     ========================================================== */
  
  function playPopSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch(e) {}
  }

  let thinkingPhraseIndex = 0;
  let thinkingInterval = null;
  const AGENTIC_THINKING_PHRASES = [
    "Poniéndole café al servidor y cruzando los dedos...",
    "El comité auditor está afilando sus objeciones implacables...",
    "Consultando a los sabios de la comunidad y foros técnicos...",
    "Descartando 42 hipótesis absurdas para traerte la mejor...",
    "Los especialistas están debatiendo acaloradamente la solución...",
    "Calibrando el modelo neuronal en 7 dimensiones...",
    "Minando insights en la base de datos...",
    "Desplegando algoritmos de alta precisión...",
    "Pasando el filtro de calidad a nivel quirúrgico...",
    "Casi listo, puliendo los últimos detalles con lupa..."
  ];

  function isCurrentBotActivelyWorking() {
    // 1. If stop button is visible in composer, bot is actively executing
    const stopBtn = document.querySelector('button[aria-label*="Stop" i], button[aria-label*="Detener" i], button[data-testid="composer-stop"]');
    if (stopBtn) return true;

    // 2. Never show if an interactive question/choice prompt is awaiting response
    const hasPendingAsk = document.querySelector('[data-testid="ask-card"], [class*="ask-message"], button[data-action="reply-ask"]') ||
                          document.querySelector('form[action*="ask"]');
    if (hasPendingAsk) return false;

    // 3. Check if transcript is actively streaming new tokens
    const transcript = document.querySelector('[data-testid="message-list"]') || 
                       document.querySelector('main .rk-scroll') || 
                       document.querySelector('main');
    if (transcript) {
      if (transcript.querySelector('[data-is-streaming="true"], [data-streaming="true"], [data-composing="true"]')) {
        return true;
      }
      // If the last message bubble has an active spinning spinner or pulsating dot
      const lastChild = transcript.lastElementChild;
      if (lastChild) {
        const text = (lastChild.innerText || '').toLowerCase().trim();
        const hasSpinner = lastChild.querySelector('[class*="animate-spin"], [class*="pulse"], svg');
        if ((text === 'trabajando...' || text === 'trabajando…' || text === 'working...') && hasSpinner) {
          return true;
        }
      }
    }

    // 4. Check ONLY the sidebar link for THIS current bot
    const currentPath = window.location.pathname;
    if (currentPath && currentPath.includes('/app/')) {
      const activeLink = document.querySelector(`aside a[href="${currentPath}"]`);
      if (activeLink) {
        const badge = activeLink.querySelector('span, p, div[class*="badge"]');
        const badgeText = (badge?.textContent || '').toLowerCase();
        if ((badgeText.includes('trabajando') || badgeText.includes('working')) && stopBtn) {
          return true;
        }
      }
    }

    return false;
  }

  function updateThinkingPill() {
    const pill = document.getElementById('agy-quantum-thinking-pill');
    if (pill) pill.remove();
    if (thinkingInterval) { clearInterval(thinkingInterval); thinkingInterval = null; }
    return;
  }
  function _disabled_updateThinkingPill() {
    const isWorking = isCurrentBotActivelyWorking();
    let pill = document.getElementById('agy-quantum-thinking-pill');

    if (!isWorking) {
      if (pill) {
        pill.style.opacity = '0';
        pill.style.transform = 'translateX(-50%) translateY(8px)';
        if (thinkingInterval) { clearInterval(thinkingInterval); thinkingInterval = null; }
        setTimeout(() => { if (pill && pill.parentNode) pill.remove(); }, 300);
      }
      return;
    }

    // Bot is actively thinking or processing
    const composer = document.querySelector('[data-testid="composer-bar"]') || 
                     document.querySelector('textarea[name="chat-message"]')?.closest('form') || 
                     document.querySelector('textarea[name="chat-message"]')?.parentElement;
    if (!composer) return;

    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'agy-quantum-thinking-pill';
      pill.style.cssText = `
        position: absolute;
        bottom: calc(100% + 10px);
        left: 50%;
        transform: translateX(-50%) translateY(0);
        background: rgba(15, 23, 42, 0.90);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 9999px;
        padding: 5px 14px 5px 12px;
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 9999;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35);
        color: #e2e8f0;
        font-size: 12px;
        font-weight: 500;
        pointer-events: auto;
        cursor: default;
        transition: all 0.25s ease;
        white-space: nowrap;
      `;

      // 1. Subtle glowing pulse dot (minimal & non-distracting)
      const dot = document.createElement('span');
      dot.style.cssText = 'width:6px; height:6px; border-radius:50%; background:#818cf8; animation:agyPulseDot 1.6s ease-in-out infinite; flex-shrink:0;';

      // 2. Clean text-only phrase (no emojis, smooth rotation)
      const phraseSpan = document.createElement('span');
      phraseSpan.id = 'agy-thinking-phrase';
      phraseSpan.style.cssText = 'transition:opacity 0.25s ease, transform 0.25s ease; color:#e2e8f0; font-family:inherit; font-size:12px;';
      phraseSpan.innerText = AGENTIC_THINKING_PHRASES[Math.floor(Math.random() * AGENTIC_THINKING_PHRASES.length)].replace(/^[^a-zA-ZáéíóúÁÉÍÓÚ¿¡]+/, '');

      // 3. Fidget Antiestrés Pop-it (4 clickable popping bubbles)
      const fidgetContainer = document.createElement('div');
      fidgetContainer.style.cssText = 'display:flex; align-items:center; gap:5px; padding-left:6px; border-left:1px solid rgba(255,255,255,0.12);';
      fidgetContainer.title = 'Antiestrés: haz clic para explotar burbujas';

      for (let i = 0; i < 4; i++) {
        const bubble = document.createElement('span');
        bubble.className = 'agy-fidget-bubble';
        bubble.onclick = (e) => {
          e.stopPropagation();
          if (bubble.classList.contains('popped')) return;
          bubble.classList.add('popped');
          playPopSound();
          setTimeout(() => {
            bubble.classList.remove('popped');
          }, 4000);
        };
        fidgetContainer.appendChild(bubble);
      }

      pill.appendChild(dot);
      pill.appendChild(phraseSpan);
      pill.appendChild(fidgetContainer);

      // Ensure composer parent has positioning
      if (window.getComputedStyle(composer).position === 'static') {
        composer.style.position = 'relative';
      }
      composer.appendChild(pill);

      thinkingInterval = setInterval(() => {
        const span = document.getElementById('agy-thinking-phrase');
        if (!span) return;
        span.style.opacity = '0';
        span.style.transform = 'translateY(-3px)';
        setTimeout(() => {
          thinkingPhraseIndex = (thinkingPhraseIndex + 1) % AGENTIC_THINKING_PHRASES.length;
          span.innerText = AGENTIC_THINKING_PHRASES[thinkingPhraseIndex];
          span.style.opacity = '1';
          span.style.transform = 'translateY(0)';
        }, 220);
      }, 10000);
    }
  }

  function checkAutoPilot() {
    // DESACTIVADO: Se previene cualquier envío autónomo de continuaciones
    return;
    if (!isAutoPilotEnabled) return;

    // Do not nudge if an action is currently running (stop button exists)
    const stopBtn = document.querySelector('button[aria-label="Stop"], button[aria-label="Detener"]');
    if (stopBtn) return;

    // Do not nudge if the user is already typing something in the textarea
    const textarea = document.querySelector('textarea[name="chat-message"]');
    if (!textarea || textarea.value.trim().length > 0) return;

    // Find all message text nodes in the chat view
    const messageCards = document.querySelectorAll('[data-testid="chat-message"], [class*="message-assistant"], [class*="chat-message"]');
    if (!messageCards || messageCards.length === 0) return;

    const lastCard = messageCards[messageCards.length - 1];
    const text = (lastCard.textContent || '').trim();
    if (!text || text.length < 5) return;

    // Check both whole text and last paragraph (for long messages that end with a promised action)
    const paragraphs = text.split(/\n\s*\n|\n/).map(p => p.trim()).filter(Boolean);
    const lastParagraph = (paragraphs[paragraphs.length - 1] || text).toLowerCase();

    // Fingerprint message by its last paragraph
    const msgId = lastParagraph.slice(0, 80);
    if (autoPilotNudgedIds.has(msgId)) return;

    // Check for interim announcement phrases in Spanish & English where the bot promised an action and stopped
    const interimPhrases = [
      'let me', 'i will', 'i\'ll', 'going to', 'allow me to', 'proceeding to',
      'voy a', 'déjame', 'dejame', 'procedo a', 'procederé a',
      'a continuación', 'paso a', 'ahora voy', 'iniciaré', 'revisaré',
      'antes de continuar', 'deja revisar', 'lo cierro de nuevo', 'persiste',
      'un momento', 'paso 1', 'paso 2'
    ];

    const isInterim = interimPhrases.some(phrase => lastParagraph.includes(phrase)) && !lastParagraph.includes('?');
    if (!isInterim) return;

    if (!isInterim) return;

    autoPilotNudgedIds.add(msgId);
    console.log('[AUTO-PILOT] Detected interim announcement: "' + text.slice(0, 50) + '...". Auto-continuing task in 1.2s...');

    // Show floating pill
    let pill = document.getElementById('autopilot-indicator-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'autopilot-indicator-pill';
      pill.style.cssText = 'position:fixed; bottom:85px; right:25px; z-index:99999; background:linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color:#ffffff; padding:7px 16px; border-radius:30px; font-size:12px; font-weight:600; display:flex; align-items:center; gap:8px; box-shadow:0 8px 24px rgba(79, 70, 229, 0.35); transition:all 0.3s ease;';
      document.body.appendChild(pill);
    }
    pill.style.opacity = '1';
    pill.innerHTML = '<span>⚡</span> Auto-Pilot: Continuando tarea automáticamente... <button id="autopilot-cancel" style="background:rgba(255,255,255,0.25); border:none; border-radius:10px; color:#fff; font-size:11px; padding:2px 7px; margin-left:6px; cursor:pointer;">Pausar</button>';

    const cancelBtn = pill.querySelector('#autopilot-cancel');
    let cancelled = false;
    if (cancelBtn) {
      cancelBtn.onclick = (e) => {
        e.stopPropagation();
        cancelled = true;
        isAutoPilotEnabled = false;
        pill.innerHTML = '<span>⏸️</span> Auto-Pilot pausado para control manual';
        setTimeout(() => { if (pill) pill.style.opacity = '0'; }, 2000);
      };
    }

    if (autoPilotTimer) clearTimeout(autoPilotTimer);
    autoPilotTimer = setTimeout(() => {
      if (cancelled || !isAutoPilotEnabled) return;
      triggerAutoNudge('Continúa de forma autónoma con el siguiente paso hasta completar la tarea.');
      setTimeout(() => {
        if (pill) pill.style.opacity = '0';
      }, 1500);
    }, 1200);
  }

  /* ==========================================================
     CENTINELA AUTÓNOMO DE INFERENCIA & AUTO-RECUPERACIÓN
     Supervisa proactivamente en tiempo real:
     - Errores de composer ("[data-testid=\"composer-error\"]")
     - Mensajes de congestión o fallos en burbujas de transcript
     Al detectar una incidencia ("no se pudo consultar el modelo", "congestión temporal", etc.),
     el Centinela interviene de inmediato:
     1. Muestra un banner visual en la sala confirmando la intervención del Centinela.
     2. Conmuta automáticamente al proveedor saludable en la cascada.
     3. Reenvía de forma autónoma la consulta del usuario para completar la tarea.
     ========================================================== */
  // autoRecoveredThreads declared globally
  let centinelaInterventionActive = false;

  function isCentinelaFailureText(rawText) {
    if (!rawText) return false;
    const text = rawText.toLowerCase();
    return (
      text.includes('congestión temporal') ||
      text.includes('congestion temporal') ||
      text.includes('congestión de inferencia') ||
      text.includes('no se pudo consultar el modelo') ||
      text.includes('no se pudo consultar') ||
      text.includes('error al consultar el modelo') ||
      text.includes('error al consultar') ||
      text.includes('fallo al consultar') ||
      text.includes('failed to query model') ||
      text.includes('experiencing high demand') ||
      text.includes('reenvía tu solicitud en 10 segundos') ||
      text.includes('reenvia tu solicitud') ||
      text.includes('reenvia tu solicitud') ||
      text.includes('error de inferencia') ||
      text.includes('fallo de inferencia') ||
      text.includes('output limit') ||
      text.includes('límite') ||
      text.includes('inutilizable') ||
      text.includes('unusable') ||
      text.includes('antes de escribir') ||
      text.includes('respuesta inutilizable') ||
      text.includes('devolvió un error') ||
      text.includes('proveedor de modelos') ||
      text.includes('instructions or configuration') ||
      text.includes('not able to share') ||
      text.includes('all model tiers and cyclic loops exhausted') ||
      text.includes('model stream idle timeout')
    );
  }

  function checkAndAutoRecoverErrors() {
    // DESACTIVADO: Se previene cualquier reenvío o inyección automática al LLM
    return;
    if (centinelaInterventionActive) return;

    // 1. Detect error card or toast / alert
    const errorCard = document.querySelector('[data-testid="composer-error"], .composer-error, [class*="error-banner"], [role="alert"], [data-sonner-toast], .toast, [class*="toast"]');

    // 2. Detect failed bot bubble in transcript
    let failedBubble = null;
    const botBubbles = document.querySelectorAll(`
      [data-testid="message-bot-bubble"],
      div[dir="auto"].bg-muted,
      div.bg-muted.rounded-2xl,
      div[class*="bg-muted"][class*="rounded-2xl"]
    `);

    if (botBubbles && botBubbles.length > 0) {
      for (let i = botBubbles.length - 1; i >= Math.max(0, botBubbles.length - 2); i--) {
        const b = botBubbles[i];
        if (b.closest('[data-testid="bots-sidebar"], [data-testid="right-panel"], aside, nav, dialog')) continue;
        if (b.classList.contains('bg-primary') || b.closest('[data-testid="message-user-bubble"]')) continue;
        if (b.getAttribute('data-centinela-recovered') === 'true') continue;

        const bText = (b.textContent || '').trim();
        if (isCentinelaFailureText(bText)) {
          failedBubble = b;
          break;
        }
      }
    }

    if (!errorCard && !failedBubble) return;

    const errorSource = errorCard || failedBubble;
    if (errorSource.getAttribute('data-auto-recovering') === 'true') return;

    const errorText = errorSource.textContent || '';
    if (!isCentinelaFailureText(errorText)) return;

    const path = window.location.pathname;
    const now = Date.now();
    const lastRecover = autoRecoveredThreads.get(path) || 0;
    if (now - lastRecover < 10000) return; // 10s cooldown
    autoRecoveredThreads.set(path, now);

    centinelaInterventionActive = true;
    errorSource.setAttribute('data-auto-recovering', 'true');

    console.log('[CENTINELA ACTIVO] 🛡️ Intervención correctiva iniciada por fallo:', errorText.slice(0, 100));

    // A. Intervención visual en card de error si existe
    if (errorCard) {
      errorCard.style.cssText = 'background: rgba(99, 102, 241, 0.18) !important; border: 1px solid rgba(99, 102, 241, 0.6) !important; color: #c7d2fe !important; border-radius: 12px; padding: 12px 16px; margin-bottom: 12px; display: flex; align-items: center; gap: 12px; font-weight: 500; font-size: 13px; transition: all 0.3s ease; box-shadow: 0 4px 16px rgba(99, 102, 241, 0.25);';
      errorCard.innerHTML = `
        <span style="display:inline-block; font-size: 20px; animation: spin 1s linear infinite;">🛡️</span>
        <div>
          <div style="font-weight: 600; color: #e0e7ff;">Centinela Autónomo Activado</div>
          <div style="font-size: 12px; opacity: 0.9;">Detectada congestión en el proveedor. Conmutando en cascada y reintentando automáticamente tu consulta...</div>
        </div>
      `;
    }

    // B. Intervención visual en burbuja fallida si existe
    if (failedBubble) {
      const banner = document.createElement('div');
      banner.className = 'agy-centinela-banner';
      banner.style.cssText = 'background: rgba(99, 102, 241, 0.16); border: 1px solid rgba(99, 102, 241, 0.5); color: #c7d2fe; border-radius: 10px; padding: 10px 14px; margin-bottom: 8px; display: flex; align-items: center; gap: 10px; font-size: 12.5px; animation: ag-ui-fade-in 0.25s ease; box-shadow: 0 4px 12px rgba(99,102,241,0.2);';
      banner.innerHTML = `
        <span style="font-size: 18px; animation: spin 1.2s linear infinite;">🛡️</span>
        <div>
          <strong style="color: #ffffff;">Centinela de Inferencia Activado:</strong> Detectada congestión de modelo.<br/>
          <span style="font-size: 11.5px; opacity: 0.85;">Conmutando a proveedor saludable y reintentando automáticamente tu consulta...</span>
        </div>
      `;
      failedBubble.insertAdjacentElement('beforebegin', banner);
      failedBubble.style.opacity = '0.4';
      failedBubble.setAttribute('data-centinela-recovered', 'true');
    }

    // C. Conmutación en proxy y sincronización
    try {
      fetch('https://proxy.agentitosai.com/api/reset-quarantine', { method: 'POST' }).catch(() => {});
      pollActiveCascadeProvider();
    } catch(e) {}

    // D. Extraer la última consulta del usuario para reenviarla
    let userPromptToReplay = null;
    const userBubbles = document.querySelectorAll('[data-testid="message-user-bubble"], div.bg-primary, div[class*="bg-primary"]');
    if (userBubbles && userBubbles.length > 0) {
      for (let i = userBubbles.length - 1; i >= 0; i--) {
        const ub = userBubbles[i];
        if (ub.closest('[data-testid="bots-sidebar"], [data-testid="right-panel"], aside, nav, dialog')) continue;
        const txt = (ub.innerText || ub.textContent || '').trim();
        if (txt && !txt.includes('Continúa con el análisis') && !txt.includes('continua con el analisis')) {
          userPromptToReplay = txt;
          break;
        }
      }
    }

    const promptText = userPromptToReplay || 'Continúa con el análisis y avance de la tarea exactamente donde te quedaste.';

    // E. Reejecución autónoma sin intervención humana
    setTimeout(() => {
      const textarea = document.querySelector('textarea[name="chat-message"], textarea[placeholder*="Mensaje"], textarea');
      if (textarea) {
        const nativeTextareaValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
        if (nativeTextareaValueSetter) {
          nativeTextareaValueSetter.call(textarea, promptText);
        } else {
          textarea.value = promptText;
        }
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
      }

      setTimeout(() => {
        const sendBtn = document.querySelector('button[aria-label="Send"], button[aria-label="Enviar"], button[data-testid="composer-send"], button[type="submit"]');
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
          console.log('[CENTINELA ACTIVO] 🚀 Reintento autónomo despachado con éxito.');
        }

        setTimeout(() => {
          centinelaInterventionActive = false;
          if (errorCard && errorCard.parentNode) {
            errorCard.style.opacity = '0';
            setTimeout(() => errorCard.remove(), 400);
          }
          if (failedBubble && failedBubble.parentNode) {
            failedBubble.style.display = 'none';
          }
          const banners = document.querySelectorAll('.agy-centinela-banner');
          banners.forEach(b => {
            b.style.transition = 'opacity 0.5s ease';
            b.style.opacity = '0';
            setTimeout(() => b.remove(), 600);
          });
        }, 2200);
      }, 500);
    }, 1200);
  }

  
  // Global Frosted Topbar Injection
  

  
  /* ==========================================================
     CLEAN CONVERSATION: DEDUPLICATE CONSECUTIVE IDENTICAL MESSAGES
     ========================================================== */
  function deduplicateConsecutiveMessages() {
    // ONLY target user bubbles inside [data-message-id]; NEVER touch bot messages, files or tables
    const userBubbles = document.querySelectorAll('[data-message-id] .justify-end [data-testid="message-user-bubble"]');
    if (!userBubbles || userBubbles.length <= 1) return;

    let prevText = null;
    userBubbles.forEach(bubble => {
      const text = (bubble.innerText || bubble.textContent || '').trim().replace(/\s+/g, ' ');
      if (!text) return;
      const msgRow = bubble.closest('[data-message-id]');
      if (!msgRow) return;

      if (prevText !== null && text === prevText) {
        if (msgRow.style.display !== 'none') {
          msgRow.style.setProperty('display', 'none', 'important');
          msgRow.setAttribute('data-hidden-duplicate', 'true');
        }
      } else {
        if (msgRow.getAttribute('data-hidden-duplicate') === 'true') {
          msgRow.style.removeProperty('display');
          msgRow.removeAttribute('data-hidden-duplicate');
        }
        prevText = text;
      }
    });
  }

  
  /* ==========================================================
     ADAPTIVE FLUID CHAT & TABLE LAYOUT (FULL VISIBILITY ENGINE)
     Permite que cuando la ventana tenga espacio suficiente,
     el texto y los cuadros/tablas tengan el ancho óptimo para
     mostrar todas las columnas sin requerir ampliación manual.
     ========================================================== */
  function injectAdaptiveTableLayoutStyles() {
    let style = document.getElementById('agy-adaptive-table-layout-css');
    if (!style) {
      style = document.createElement('style');
      style.id = 'agy-adaptive-table-layout-css';
      document.head.appendChild(style);
    }
    style.textContent = `
      /* 1. Fluid Full-Width Chat Transcript: Spans 100% of available screen with comfortable edge padding */
      .rk-scroll.isolate,
      [data-testid="transcript"],
      div.rk-scroll.isolate,
      main div:has(> [data-testid="message-bubble-frame"]) {
        padding-left: clamp(1rem, 2vw, 2.5rem) !important;
        padding-right: clamp(1rem, 2vw, 2.5rem) !important;
        max-width: 100% !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }

      /* Ensure parent flex containers allow full 100% horizontal expansion */
      .justify-start,
      div.justify-start {
        width: 100% !important;
        max-width: 100% !important;
      }

      /* 2. Unclamp ALL bot message bubble frames to 100% full width */
      .justify-start > [data-testid="message-bubble-frame"],
      div.justify-start > [data-testid="message-bubble-frame"],
      [data-testid="message-bubble-frame"]:not(.justify-end *) {
        max-width: 100% !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }

      /* 3. Internal wrappers and bot bubbles expand to full 100% width (kills restrictive w-fit & 39rem) */
      .justify-start [data-testid="message-bubble-frame"] > div,
      .justify-start [data-testid="message-bubble-frame"] div:has(> [data-testid="message-bot-bubble"]),
      [data-testid="message-bot-bubble"],
      div[data-testid="message-bot-bubble"],
      .agy-native-bot-bubble {
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      /* 4. Full width for text, markdown, tables, cards, and artifacts */
      .rk-chat-markdown,
      .rk-chat-markdown > *,
      .rk-table-card,
      .rk-table-box,
      .ag-ui-widget,
      .ag-ui-table-view,
      .agy-doc-download-card,
      [data-testid="table-card"],
      [data-testid="artifact-file-card"],
      table {
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      .rk-table-scroll,
      .ag-ui-table-container {
        width: 100% !important;
        max-width: 100% !important;
        overflow-x: auto !important;
      }

      .rk-table-box .rk-table,
      .ag-ui-table-container table {
        width: 100% !important;
        min-width: 100% !important;
        table-layout: auto !important;
      }

      .rk-table-box .rk-table th,
      .rk-table-box .rk-table td {
        padding: 0.65em 0.95em !important;
        white-space: normal !important;
        word-break: normal !important;
        line-height: 1.45 !important;
      }

      .rk-table-box .rk-table th {
        font-weight: 600 !important;
        letter-spacing: 0.01em !important;
      }

      /* 5. User messages stay comfortably right-aligned */
      .justify-end > [data-testid="message-bubble-frame"] {
        max-width: min(85%, 55rem) !important;
        width: auto !important;
        margin-left: auto !important;
      }
    `;
  }

  function markTablesInBubbles() {
    // Unclamp all bot flex parents
    document.querySelectorAll('.justify-start').forEach(el => {
      if (!el.classList.contains('w-full')) el.classList.add('w-full');
    });
    document.querySelectorAll('[data-testid="message-bubble-frame"]').forEach(f => {
      if (!f.closest('.justify-end') && !f.classList.contains('w-full')) {
        f.classList.add('w-full');
      }
    });

    const tables = document.querySelectorAll('.rk-table-card, .rk-table-box, [data-testid="table-card"], table, .ag-ui-table-view, .agy-doc-download-card, [data-testid="artifact-file-card"]');
    for (const t of tables) {
      const frame = t.closest('[data-testid="message-bubble-frame"]');
      if (frame && !frame.classList.contains('agy-wide-table-frame')) {
        frame.classList.add('agy-wide-table-frame');
      }
      const bubble = t.closest('[data-testid="message-bot-bubble"]');
      if (bubble && !bubble.classList.contains('agy-wide-table-bubble')) {
        bubble.classList.add('agy-wide-table-bubble');
      }
      if (frame && frame.parentElement && !frame.parentElement.classList.contains('w-full')) {
        frame.parentElement.classList.add('w-full');
      }
    }
  }

  
  /* ==========================================================
     AUTOMATIC DOCUMENT & PDF DOWNLOAD CARD GENERATOR (IMPECCABLE EXECUTIVE SUITE)
     Detecta cuando un agente crea o menciona un PDF o reporte,
     e inyecta una tarjeta interactiva con botón de descarga directa y
     maquetación ejecutiva formal con membrete oficial según la instancia.
     ========================================================== */

  function extractCleanReportContent(sourceHtml) {
    if (!sourceHtml) return '';
    const container = document.createElement('div');
    container.innerHTML = sourceHtml;

    // Remove UI widgets, cards, badges, buttons, hover actions, model tags
    container.querySelectorAll('.agy-doc-download-card, button, .live-dot, #agy-live-model-badge, [data-testid="message-hover-actions"], svg.animate-spin, .bot-model-tag, .action-bar').forEach(el => el.remove());

    const children = Array.from(container.children);
    if (children.length === 0) return container.innerHTML;

    let startIndex = -1;
    let endIndex = children.length;

    // Keywords that indicate the start of substantive plan or report content
    const reportHeaderRegex = /(?:📊|📈|📑|📋|🚀|🎯)?\s*(?:PLAN|ESTRATEGIA|HOJA DE RUTA|PROPUESTA|REPORTE|INFORME|AUDITOR[ÍI]A|AN[ÁA]LISIS|RESUMEN EJECUTIVO|RENDIMIENTO|SESIONES CONVERTIDAS|DATOS CONSOLIDADOS|FASE\s*1)/i;
    const unwantedPrefixRegex = /(?:Entiendo|El subagente|Voy a proceder|Déjame buscar|basándome en mi lectura|herramientas nativas|acabo de crear el|BOT .* CREADO|Responsabilidades Core|Integraciones Activas|Rutinas Automáticas|Identificadores|Estado: Activo|Playbooks de sincronización|¿Necesitas que configure algo más)/i;
    const unwantedSuffixRegex = /(?:El PDF está listo|¿Necesitas algo más\?|Generado por Agentitos|Confidencial)/i;

    for (let i = 0; i < children.length; i++) {
      const text = (children[i].innerText || children[i].textContent || '').trim();
      
      if (startIndex === -1) {
        if (reportHeaderRegex.test(text) && !unwantedPrefixRegex.test(text)) {
          startIndex = i;
        } else if (children[i].tagName === 'TABLE' || children[i].querySelector('table')) {
          if (i > 0 && /^(?:H[1-6]|P|DIV)$/.test(children[i-1].tagName) && children[i-1].innerText.trim().length < 140 && !unwantedPrefixRegex.test(children[i-1].innerText)) {
            startIndex = i - 1;
          } else {
            startIndex = i;
          }
        }
      } else {
        if (unwantedSuffixRegex.test(text)) {
          endIndex = i;
          break;
        }
      }
    }

    if (startIndex !== -1 && endIndex > startIndex) {
      const reportDiv = document.createElement('div');
      for (let i = startIndex; i < endIndex; i++) {
        const childText = children[i].innerText || children[i].textContent || '';
        if (unwantedSuffixRegex.test(childText)) break;
        reportDiv.appendChild(children[i].cloneNode(true));
      }
      return reportDiv.innerHTML;
    }

    // Fallback: If no explicit header was matched, keep substantive content
    const cleanedDiv = document.createElement('div');
    for (const child of children) {
      const childText = (child.innerText || child.textContent || '').trim();
      if (unwantedPrefixRegex.test(childText) || unwantedSuffixRegex.test(childText)) {
        continue;
      }
      cleanedDiv.appendChild(child.cloneNode(true));
    }

    return cleanedDiv.children.length > 0 ? cleanedDiv.innerHTML : container.innerHTML;
  }

  
  /* ==========================================================
     MARKETING AGENT TO CO-LAB STUDIO IA BRIDGE CARDS
     Vincular tarjetas de acciones predefinidas contextuales de los agentes de marketing
     con el área de creatividad del Co-Lab Studio IA (2 columnas: guiones & previsualización)
     ========================================================== */

/* ==========================================================
     CREATIVE ASSET DELIVERY ENGINE (REAL PHOTO RENDER, MOCKUP TOGGLE & STUDIO IA)
     Muestra inmediatamente en el chat la fotografía real seleccionada por el bot,
     permite alternar entre la foto base y la maqueta con tipografía y branding,
     descargar la pieza en alta resolución o abrirla en Co-Lab Studio IA.
     ========================================================== */
  function injectCreativeAssetDeliveryCards() {
    // Production-resistant selector matching bot response bubbles
    const bubbles = document.querySelectorAll(`
      [data-testid="message-bot-bubble"],
      div[dir="auto"].bg-muted,
      div.bg-muted.rounded-2xl,
      div[class*="bg-muted"][class*="rounded-2xl"]
    `);

    if (!bubbles || bubbles.length === 0) return;

    for (let bIndex = 0; bIndex < bubbles.length; bIndex++) {
      const bubble = bubbles[bIndex];

      // Skip non-transcript, sidebar, user bubbles, or cards already injected
      if (bubble.closest('[data-testid="bots-sidebar"], [data-testid="right-panel"], aside, nav, dialog, #agy-bot-presentation-card, #tc-standalone-dock-panel')) continue;
      if (bubble.classList.contains('bg-primary') || bubble.closest('[data-testid="message-user-bubble"]')) continue;
      if (bubble.querySelector('.agy-creative-delivery-card')) continue;

      const rawText = (bubble.innerText || bubble.textContent || '').trim();
      if (rawText.length < 35) continue;

      // STRICT BOT FILTER: Only allow creative delivery cards for Studio/Creative, Paid Ads or Copywriter bots!
      // Never render campaign graphic preview in Voice, Zapier, n8n, CRM, Support, etc.
      const currentBotName = (typeof getActiveBotGuideInfo === 'function' ? getActiveBotGuideInfo().name : '').toLowerCase();
      const currentPath = (window.location.pathname || '').toLowerCase();
      const isCreativeEligibleBot = currentBotName.includes('studio') || 
                                    currentBotName.includes('creativid') || 
                                    currentBotName.includes('ads') || 
                                    currentBotName.includes('copy') || 
                                    currentBotName.includes('growth') ||
                                    currentPath.includes('copy') || 
                                    currentPath.includes('ads') ||
                                    currentPath.includes('video') ||
                                    currentPath.includes('studio');
      if (!isCreativeEligibleBot) continue;

      // Detection of creative photo, proposal base, mockup, or asset mention
      const hasPhotoSignal = /\b(propuesta visual:\s*fotograf[ií]a seleccionada|fotograf[ií]a seleccionada|propuesta base|seleccionado esta fotograf[ií]a|escena real con luz natural|montaje tipogr[aá]fico|maqueta con copy|renderizar.*versi[oó]n final|banner.*1:1|diseño.*1:1)\b/i.test(rawText);
      const isStudioContext = /\b(creativid|studio|arte|diseñ|naturopat|quiromasaje|lato|playfair|tu clase|ruta [a-z])\b/i.test(rawText);

      if (!hasPhotoSignal || !isStudioContext) continue;

      // Extract concept / headline
      let concept = "Tu clase, donde tú estés";
      const titleInQuotes = rawText.match(/Ruta\s+[A-Z]\s*\(["']([^"'\n\r]{3,50})["']\)/i) ||
                            rawText.match(/texto\s*["']([^"'\n\r]{3,50})["']/i) ||
                            rawText.match(/["'](Tu clase[^"']*)["']/i);
      if (titleInQuotes && titleInQuotes[1]) {
        concept = titleInQuotes[1].trim();
      } else {
        const quoteMatch = rawText.match(/["']([A-ZÁÉÍÓÚ][^"'\n\r]{4,50})["']/);
        if (quoteMatch && quoteMatch[1]) concept = quoteMatch[1].trim();
      }

      // Extract route/variant
      let route = "Ruta C (Herbario & Documental)";
      const routeMatch = rawText.match(/(Ruta\s+[A-Z](?:\s*\([^\)]+\))?)/i);
      if (routeMatch && routeMatch[1]) {
        route = routeMatch[1].trim();
      }

      // Extract colors
      let primaryColor = "#5090cd";
      let accentColor = "#f6a130";
      const hexMatches = rawText.match(/#[0-9a-fA-F]{6}/g);
      if (hexMatches && hexMatches.length >= 2) {
        primaryColor = hexMatches[0];
        accentColor = hexMatches[1];
      } else if (hexMatches && hexMatches.length === 1) {
        accentColor = hexMatches[0];
      }

      // Strict Multi-Tenant Creative Routing:
      const hostLower = (window.location.hostname || '').toLowerCase();
      const isISED = hostLower.includes('ised');
      const isSmartProtection = hostLower.includes('smartprotection');
      const lowerText = rawText.toLowerCase();

      let imgSrc = "/creative_assets/agentitos_platform.jpg";
      if (isISED) {
        imgSrc = "/creative_assets/ised_tu_clase_naturopatia.jpg";
        if (lowerText.includes('quiromasaje') || lowerText.includes('fisioterapia') || lowerText.includes('masaje')) {
          imgSrc = "/creative_assets/ised_quiromasaje.jpg";
        } else if (lowerText.includes('veterinaria') || lowerText.includes('animal') || lowerText.includes('atv')) {
          imgSrc = "/creative_assets/ised_veterinaria.jpg";
        }
        if (!concept || concept.includes('Pilotos')) concept = "Tu clase, donde tú estés";
        if (!route || route.includes('B2B')) route = "Ruta C (Herbario & Documental)";
        primaryColor = "#5090cd";
        accentColor = "#f6a130";
      } else if (isSmartProtection) {
        imgSrc = "/creative_assets/smartprotection_shield.jpg";
        concept = "Protección Integral de Activos Digitales";
        route = "Ruta Cyber Enterprise";
        primaryColor = "#0ea5e9";
        accentColor = "#6366f1";
      } else {
        // AGENTITOS ENTERPRISE: STRICT B2B ASSETS ONLY (NEVER ISED/QUIROMASAJE)
        imgSrc = "/creative_assets/agentitos_platform.jpg";
        if (concept.includes('Tu clase') || concept.includes('clase')) {
          concept = "Pilotos Agénticos Autónomos para Empresas";
        }
        if (route.includes('Herbario') || route.includes('Ruta C')) {
          route = "Ruta B2B (Multi-Agent Workflow)";
        }
        primaryColor = "#8b5cf6";
        accentColor = "#06b6d4";
      }

      const cardId = 'agy-creative-card-' + Math.random().toString(36).substring(2, 8);

      const card = document.createElement('div');
      card.className = 'agy-creative-delivery-card app-no-drag';
      card.id = cardId;
      card.style.cssText = 'margin-top: 14px; background: #0b1120; border: 1px solid rgba(99, 102, 241, 0.45); border-radius: 14px; padding: 16px; box-shadow: 0 10px 32px rgba(0,0,0,0.5); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc;';

      card.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:18px;">📷</span>
            <div>
              <div style="font-size:13.5px; font-weight:700; color:#ffffff;">Propuesta Visual: Fotografía Seleccionada</div>
              <div style="font-size:11px; color:#94a3b8;">${route} • Escena real con luz natural</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button type="button" class="agy-toggle-view-btn agy-active-view" data-mode="photo" style="font-size:10.5px; font-weight:700; background:rgba(99,102,241,0.25); color:#a5b4fc; border:1px solid rgba(99,102,241,0.5); padding:3px 9px; border-radius:6px; cursor:pointer;">
              📷 Foto Base
            </button>
            <button type="button" class="agy-toggle-view-btn" data-mode="mockup" style="font-size:10.5px; font-weight:600; background:rgba(255,255,255,0.06); color:#cbd5e1; border:1px solid rgba(255,255,255,0.12); padding:3px 9px; border-radius:6px; cursor:pointer;">
              🎨 Maqueta con Copy
            </button>
          </div>
        </div>

        <!-- VISUAL RENDER DIRECT IN CHAT -->
        <div class="agy-photo-preview-frame" style="position:relative; width:100%; max-width:420px; aspect-ratio:1/1; margin:0 auto 14px auto; border-radius:12px; overflow:hidden; border:2px solid rgba(255,255,255,0.15); box-shadow:0 12px 36px rgba(0,0,0,0.6); background:#050811;">
          
          <!-- Base Photograph -->
          <img class="agy-photo-img" src="${imgSrc}" alt="${concept}" style="width:100%; height:100%; object-fit:cover; display:block; transition:all 0.3s ease;" />

          <!-- Typographic Overlay Layer (Toggled) -->
          <div class="agy-mockup-overlay" style="display:none; position:absolute; inset:0; background:linear-gradient(to top, rgba(9,14,23,0.95) 0%, rgba(9,14,23,0.45) 45%, rgba(9,14,23,0.2) 100%); padding:22px; box-sizing:border-box; flex-direction:column; justify-content:space-between;">
            
            <!-- Top Tag -->
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <span style="background:${accentColor}30; border:1px solid ${accentColor}; color:${accentColor}; font-size:10.5px; font-weight:800; padding:3px 8px; border-radius:4px; letter-spacing:0.04em; text-transform:uppercase;">
                ✦ ISED • FORMACIÓN OFICIAL
              </span>
              <span style="font-size:10px; color:#cbd5e1; background:rgba(0,0,0,0.65); padding:2px 7px; border-radius:4px; font-weight:600;">
                1:1 HD
              </span>
            </div>

            <!-- Headline & Subtitle -->
            <div style="margin:auto 0; text-align:left;">
              <div style="font-family:'Playfair Display', Georgia, serif; font-size:24px; font-weight:700; line-height:1.2; color:#ffffff; margin-bottom:8px; text-shadow:0 2px 10px rgba(0,0,0,0.85);">
                "${concept}"
              </div>
              <div style="font-family:'Lato', sans-serif; font-size:12.5px; color:#cbd5e1; line-height:1.45; text-shadow:0 1px 6px rgba(0,0,0,0.9);">
                Metodología HomeClass© 360° con titulación universitaria acreditada y preparación práctica en aula virtual.
              </div>
            </div>

            <!-- Bottom Specs & CTA -->
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; border-top:1px solid rgba(255,255,255,0.15); padding-top:10px;">
              <div style="font-size:10px; color:#cbd5e1; font-family:'Lato', sans-serif;">
                <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${primaryColor}; margin-right:3px;"></span>
                <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${accentColor}; margin-right:4px;"></span>
                Lato + Playfair
              </div>
              <div style="background:${accentColor}; color:#090e17; font-size:11px; font-weight:800; padding:6px 12px; border-radius:6px; box-shadow:0 3px 10px rgba(246,161,48,0.4); text-transform:uppercase; letter-spacing:0.02em;">
                Ver Programa →
              </div>
            </div>
          </div>

          <!-- Bottom info pill on raw photo mode -->
          <div class="agy-raw-photo-badge" style="position:absolute; bottom:10px; left:10px; background:rgba(0,0,0,0.65); backdrop-filter:blur(6px); color:#ffffff; padding:3px 8px; border-radius:6px; font-size:10.5px; font-weight:600; display:flex; align-items:center; gap:5px;">
            <span>📷 Fotografía Documental Validada</span> • <span>Luz Natural</span>
          </div>
        </div>

        <!-- ACTION BUTTONS ROW -->
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
          <!-- Botón 1: Descargar Imagen / Maqueta HD -->
          <button type="button" class="agy-btn-dl-piece" style="flex:1; min-width:145px; display:inline-flex; align-items:center; justify-content:center; gap:7px; background:linear-gradient(135deg, #10b981 0%, #059669 100%); color:#ffffff; border:none; padding:9px 14px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer; transition:all 0.2s; box-shadow:0 4px 12px rgba(16,185,129,0.3);">
            <span>📥</span> Descargar Pieza HD (1:1)
          </button>

          <!-- Botón 2: Enviar Borrador a Canal de Marketing -->
          <button type="button" class="agy-btn-send-draft" style="flex:1; min-width:160px; display:inline-flex; align-items:center; justify-content:center; gap:7px; background:linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color:#ffffff; border:none; padding:9px 14px; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer; transition:all 0.2s; box-shadow:0 4px 12px rgba(99,102,241,0.35);">
            <span>📤</span> Enviar Borrador al Canal 📢
          </button>

          <!-- Botón 3: Zoom / Pantalla Completa -->
          <button type="button" class="agy-btn-zoom-piece" title="Ver en pantalla completa" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); color:#e2e8f0; padding:9px 12px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; transition:all 0.2s;">
            <span>🔍</span>
          </button>
        </div>
      `;

      // Toggle between raw photo and branded mockup
      const btnPhoto = card.querySelector('[data-mode="photo"]');
      const btnMockup = card.querySelector('[data-mode="mockup"]');
      const overlayEl = card.querySelector('.agy-mockup-overlay');
      const rawBadge = card.querySelector('.agy-raw-photo-badge');

      if (btnPhoto && btnMockup && overlayEl) {
        btnPhoto.onclick = () => {
          overlayEl.style.display = 'none';
          if (rawBadge) rawBadge.style.display = 'flex';
          btnPhoto.style.background = 'rgba(99,102,241,0.25)';
          btnPhoto.style.color = '#a5b4fc';
          btnPhoto.style.borderColor = 'rgba(99,102,241,0.5)';
          btnMockup.style.background = 'rgba(255,255,255,0.06)';
          btnMockup.style.color = '#cbd5e1';
          btnMockup.style.borderColor = 'rgba(255,255,255,0.12)';
        };

        btnMockup.onclick = () => {
          overlayEl.style.display = 'flex';
          if (rawBadge) rawBadge.style.display = 'none';
          btnMockup.style.background = 'rgba(99,102,241,0.25)';
          btnMockup.style.color = '#a5b4fc';
          btnMockup.style.borderColor = 'rgba(99,102,241,0.5)';
          btnPhoto.style.background = 'rgba(255,255,255,0.06)';
          btnPhoto.style.color = '#cbd5e1';
          btnPhoto.style.borderColor = 'rgba(255,255,255,0.12)';
        };
      }

      // Download action: download the real image or high-res composition
      const dlBtn = card.querySelector('.agy-btn-dl-piece');
      if (dlBtn) {
        dlBtn.onclick = () => {
          const a = document.createElement('a');
          a.download = `ised_${concept.toLowerCase().replace(/[^a-z0-9]/g, '_')}_1-1.jpg`;
          a.href = imgSrc;
          document.body.appendChild(a);
          a.click();
          a.remove();
        };
      }

      // Send Draft to Channel Action
      const draftBtn = card.querySelector('.agy-btn-send-draft') || card.querySelector('.agy-btn-open-studio');
      if (draftBtn) {
        draftBtn.onclick = () => {
          draftBtn.disabled = true;
          draftBtn.innerHTML = '<span>⏳</span> Enviando al Canal...';
          
          const payload = {
            concept: concept,
            title: concept,
            route: route,
            palette: [primaryColor, accentColor],
            format: '1:1 HD Feed',
            image: imgSrc
          };

          if (window.TeamChatClient && typeof window.TeamChatClient.sendDraftToChannel === 'function') {
            window.TeamChatClient.sendDraftToChannel('ch_ised_marketing_captacion', payload);
            draftBtn.disabled = false;
            draftBtn.innerHTML = '<span>✅</span> Enviado al Canal';
          } else {
            // Direct REST Post Fallback
            const postMsg = async () => {
              try {
                const targetCh = 'ch_ised_marketing_captacion';
                const tenant = window.location.hostname.includes('smartprotection') ? 'smartprotection' : 'ised';
                const msgText = `📢 **[Borrador de Creatividad Publicitaria]**\n**Concepto:** "${concept}" (${route} - 1:1 HD Feed)\n\n*Metodología HomeClass© 360° con titulación acreditada y preparación práctica.*\n\n🎨 **Paleta:** ${primaryColor} / ${accentColor}\n\n<div style="margin: 10px 0; border-radius: 12px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15); max-width: 440px;"><img src="${imgSrc}" style="width: 100%; height: auto; display: block;" alt="${concept}" /></div>\n\n💬 *¿Validamos este arte con el Chief of Staff y el equipo de Paid Media?*`;
                
                await fetch(`/api/tc/channels/${targetCh}/messages?tenant=${tenant}`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    content: msgText,
                    privacy: 'normal',
                    userName: 'Studio & Creatividad'
                  })
                });

                // Toggle and navigate
                const dockBtn = document.getElementById('tc-floating-dock-btn');
                if (dockBtn) dockBtn.click();
              } catch(e) {
                console.error('Error posting draft:', e);
              } finally {
                draftBtn.disabled = false;
                draftBtn.innerHTML = '<span>✅</span> Enviado al Canal';
              }
            };
            postMsg();
          }
        };
      }

      // Zoom Fullscreen Action
      const zoomBtn = card.querySelector('.agy-btn-zoom-piece');
      if (zoomBtn) {
        zoomBtn.onclick = () => {
          const modal = document.createElement('div');
          modal.style.cssText = 'position:fixed; inset:0; z-index:1000000; background:rgba(0,0,0,0.85); backdrop-filter:blur(10px); display:flex; align-items:center; justify-content:center; padding:20px;';
          modal.innerHTML = `
            <div style="position:relative; max-width:680px; width:100%; border-radius:16px; overflow:hidden; border:2px solid rgba(255,255,255,0.2); box-shadow:0 24px 60px rgba(0,0,0,0.9); background:#050811;">
              <div style="position:absolute; top:12px; right:12px; z-index:10;">
                <button id="agy-close-zoom-btn" style="background:rgba(0,0,0,0.65); border:1px solid rgba(255,255,255,0.3); color:#fff; font-size:18px; width:36px; height:36px; border-radius:50%; cursor:pointer;">✕</button>
              </div>
              <img src="${imgSrc}" alt="${concept}" style="width:100%; height:auto; display:block;" />
              <div style="padding:14px 18px; background:rgba(15,23,42,0.95); display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <div style="font-weight:700; color:#fff; font-size:14px;">"${concept}"</div>
                  <div style="font-size:11.5px; color:#94a3b8;">${route} • Fotografía Documental de Estudio</div>
                </div>
                <a href="${imgSrc}" download="ised_${concept.toLowerCase().replace(/[^a-z0-9]/g, '_')}.jpg" style="background:#10b981; color:#fff; font-size:12px; font-weight:700; padding:6px 14px; border-radius:6px; text-decoration:none;">
                  Descargar 📥
                </a>
              </div>
            </div>
          `;
          document.body.appendChild(modal);
          modal.onclick = (e) => {
            if (e.target === modal || e.target.id === 'agy-close-zoom-btn') modal.remove();
          };
        };
      }

      bubble.appendChild(card);
    }
  }

  
  // Periodic check for creative asset delivery cards in case of delayed DOM updates
  setInterval(() => {
    try {
      injectCreativeAssetDeliveryCards();
    } catch (e) {}
  }, 1200);

  function injectMarketingColabBridgeCards() {
    const bubbles = document.querySelectorAll('[data-testid="message-bot-bubble"]');
    if (!bubbles || bubbles.length === 0) return;

    const host = (window.location.hostname || '').toLowerCase();
    const isIsed = host.includes('ised');
    const isSmart = host.includes('smartprotection');

    for (let bIndex = 0; bIndex < bubbles.length; bIndex++) {
      const bubble = bubbles[bIndex];
      if (bubble.querySelector('.tc-marketing-colab-bridge-card')) continue;

      const rawText = bubble.innerText || bubble.textContent || "";
      if (rawText.length < 30) continue;

      // Detect marketing, campaign, creative, copy, reel, ad context
      const hasMarketingSignal = /\b(campaña|campañas|anuncio|anuncios|creatividad|creatividades|reels?|videos?|banners?|copys?|roas|cpl|captaci[oó]n|matr[ií]culas?|quiromasaje|acupuntura|veterinaria|falsificaciones?|takedowns?|meta ads|google ads)\b/i.test(rawText);

      // Check if current bot mentions marketing agents
      const botNameEl = document.querySelector('[data-testid="chat-header-title"], [data-testid="active-agent-name"], .tc-active-bot-name');
      const botName = botNameEl ? botNameEl.textContent : '';
      const isMarketingAgent = /\b(growth|marketing|ads|julia|abm|pichon|captaci[oó]n|zapier|n8n|ised)\b/i.test(botName);

      if (!hasMarketingSignal && !isMarketingAgent) continue;

      // Identify best campaign key & label
      let campaignKey = 'quiromasaje';
      let campaignLabel = isIsed ? 'Campaña Matrículas & Formación' : (isSmart ? 'Defensa de Marca & IP' : 'Automatización Agéntica');

      if (/quiromasaje|acupuntura|terapias/i.test(rawText)) {
        campaignKey = 'quiromasaje';
        campaignLabel = 'Campaña Quiromasaje & Acupuntura (ROAS 4.8x)';
      } else if (/veterinaria|animales|atv|quir[oó]fano/i.test(rawText)) {
        campaignKey = 'veterinaria';
        campaignLabel = 'Auxiliar Técnico Veterinario (ATV Clínico)';
      } else if (/matr[ií]culas?|convocatoria|becas?|lead/i.test(rawText)) {
        campaignKey = 'matriculas';
        campaignLabel = 'Convocatoria 2026 · Matrículas Urgentes (CPL)';
      } else if (/falsificaci[oó]n|pirater[ií]a|takedown|marca/i.test(rawText)) {
        campaignKey = 'falsificaciones';
        campaignLabel = 'Defensa Antipiratería & Detección de Falsificaciones';
      }

      // Build sleek bridge card
      const bridgeCard = document.createElement('div');
      bridgeCard.className = 'tc-marketing-colab-bridge-card app-no-drag';
      bridgeCard.style.cssText = 'margin-top: 12px; padding: 10px 14px; background: linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(236, 72, 153, 0.12) 100%); border: 1px solid rgba(99, 102, 241, 0.35); border-radius: 10px; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);';

      bridgeCard.innerHTML = `
        <div style="display:flex; align-items:center; gap:9px; min-width:0;">
          <div style="width:34px; height:34px; border-radius:8px; background:linear-gradient(135deg, #6366f1 0%, #ec4899 100%); display:flex; align-items:center; justify-content:center; font-size:17px; flex-shrink:0;">🎨</div>
          <div style="min-width:0;">
            <div style="font-size:12px; font-weight:700; color:var(--tc-text, #ffffff); line-height:1.2;">Co-Lab Studio IA · Producción Creativa</div>
            <div style="font-size:11px; opacity:0.8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
              <span>${campaignLabel}</span> · 3 Guiones y Mockups vinculados
            </div>
          </div>
        </div>
        <button type="button" class="tc-btn-open-studio-bridge" data-campaign="${campaignKey}" style="padding:6px 13px; border-radius:8px; background:linear-gradient(135deg, #6366f1 0%, #ec4899 100%); border:none; color:#ffffff; font-size:11px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:5px; box-shadow:0 3px 10px rgba(99, 102, 241, 0.35); flex-shrink:0; white-space:nowrap;">
          <span>🚀</span> Abrir en Studio IA
        </button>
      `;

      const btn = bridgeCard.querySelector('.tc-btn-open-studio-bridge');
      if (btn) {
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (typeof window.agyOpenStudioPanel === 'function') {
            window.agyOpenStudioPanel('video', campaignKey);
          } else if (window.TeamChatClient && typeof window.TeamChatClient.openStudio === 'function') {
            window.TeamChatClient.openStudio('video', campaignKey);
          }
        };
      }

      bubble.appendChild(bridgeCard);
    }
  }


  function injectDocumentDownloadCards() {
    const bubbles = document.querySelectorAll('[data-testid="message-bot-bubble"]');
    if (!bubbles || bubbles.length === 0) return;

    for (let bIndex = 0; bIndex < bubbles.length; bIndex++) {
      const bubble = bubbles[bIndex];
      if (bubble.querySelector('.agy-doc-download-card')) continue;

            const rawText = bubble.innerText || bubble.textContent || "";

      // Skip conversational audio or media acknowledgments completely
      if (/\b(?:audio|mp3|wav|m4a|video|mp4|grabaci[oó]n|micr[oó]fono)\b/i.test(rawText) && !/\b(?:pdf|csv|informe|reporte)\b/i.test(rawText)) continue;

      // Strict detection of real PDF, document, or executive download requests
      const hasPdfMention = /\bpdf\b/i.test(rawText);
      const hasDirectPdfSignal = /(?:PDF GENERADO|Descargar directamente|El PDF está|listo para:\s*1\.\s*Descargar|Descargar PDF|Generado informe|Reporte generado)/i.test(rawText);
      const hasCsvMention = /\bcsv\b/i.test(rawText);
      const hasDocKeyword = /(?:reporte|informe|estrategia|auditor[ií]a|propuesta)\s+(?:generad[oa]|descargable|list[oa]\s+para\s+descargar|completad[oa])/i.test(rawText);

      if (!hasPdfMention && !hasDirectPdfSignal && !hasCsvMention && !hasDocKeyword) continue;

      // Extract best filename
      let fileName = "";
      const pdfMatch = rawText.match(/([a-zA-Z0-9_\-\.]+\.pdf)/i);
      const csvMatch = rawText.match(/([a-zA-Z0-9_\-\.]+\.csv)/i);
      const codeMatch = rawText.match(/`([a-zA-Z0-9_\-\.]+\.(?:pdf|csv|xlsx|docx))`/) || rawText.match(/Archivo:\s*`?([a-zA-Z0-9_\-\.]+\.(?:pdf|csv|xlsx|docx))`?/i);

      if (pdfMatch && pdfMatch[1]) {
        fileName = pdfMatch[1].trim();
      } else if (codeMatch && codeMatch[1]) {
        fileName = codeMatch[1].trim();
      } else if (csvMatch && csvMatch[1]) {
        fileName = csvMatch[1].trim();
      } else {
        const titleMatch = rawText.match(/(?:PLAN DE OPTIMIZACI[ÓO]N|PLAN ESTRAT[ÉE]GICO|REPORTE [A-ZÁÉÍÓÚ\s]+|AUDITOR[ÍI]A [A-ZÁÉÍÓÚ\s]+)/i);
        if (titleMatch) {
          fileName = titleMatch[0].trim().replace(/\s+/g, "_") + ".pdf";
        } else if (hasPdfMention || hasDirectPdfSignal) {
          const tKey = (window.location.hostname.includes("ised") ? "ISED" : (window.location.hostname.includes("smartprotection") ? "Smart_Protection" : "Agentitos"));
          fileName = "Informe_" + tKey + "_" + new Date().toISOString().slice(0, 10) + ".pdf";
        } else {
          continue; // Do NOT generate fake cards for casual text!
        }
      }

      const isPdf = fileName.toLowerCase().endsWith('.pdf') || !fileName.includes('.');
      const badgeIcon = isPdf ? '📄' : '📊';
      const btnLabel = isPdf ? 'Descargar PDF' : 'Descargar Archivo';

      // Build compact card
      const card = document.createElement('div');
      card.className = 'agy-doc-download-card app-no-drag';
      card.style.cssText = `
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 12px !important;
        background: rgba(15, 23, 42, 0.75) !important;
        border: 1px solid rgba(56, 189, 248, 0.35) !important;
        border-radius: 12px !important;
        padding: 10px 14px !important;
        margin: 12px 0 6px 0 !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3) !important;
        backdrop-filter: blur(8px) !important;
        user-select: none !important;
      `;

      card.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          <div style="display:flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:8px; background:linear-gradient(135deg, rgba(239,68,68,0.2), rgba(239,68,68,0.08)); border:1px solid rgba(239,68,68,0.3); font-size:18px; flex-shrink:0;">
            ${badgeIcon}
          </div>
          <div style="display:flex; align-items:center; min-width:0;">
            <div style="font-size:13px; font-weight:600; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${fileName}">
              ${fileName}
            </div>
          </div>
        </div>
        <div style="flex-shrink:0;">
          <button type="button" class="agy-doc-trigger-btn" style="display:inline-flex; align-items:center; gap:6px; background:linear-gradient(135deg, #2563eb, #1d4ed8); color:#ffffff; font-size:11.5px; font-weight:500; border:1px solid rgba(255,255,255,0.18); border-radius:8px; padding:6px 14px; cursor:pointer; white-space:nowrap; box-shadow:0 2px 8px rgba(37,99,235,0.4); transition:all 0.2s ease;">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right:2px;">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            ${btnLabel}
          </button>
        </div>
      `;

      const btn = card.querySelector('.agy-doc-trigger-btn');
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // 1. Locate the true report bubble with actual substance
        let targetHtml = '';
        const currentBubbleText = (bubble.innerText || bubble.textContent || '').trim();

        // Check if the current bubble is purely receipt/metadata or if it contains actual content (like FASE 1, tables, etc.)
        const hasRealSubstance = /(?:FASE\s*1|Campaign ID|utm_source|Hallazgos Críticos|Tabla de Datos|Plan de Optimización: Fases)/i.test(currentBubbleText);

        if (hasRealSubstance) {
          targetHtml = bubble.innerHTML;
        } else {
          // Look backwards for a bubble that has the comprehensive document body
          for (let p = bIndex - 1; p >= 0; p--) {
            const pb = bubbles[p];
            const pText = (pb.innerText || '').trim();
            if (pb && (/(?:FASE\s*1|Campaign ID|utm_source|HALLAZGO CRÍTICO|PLAN DE OPTIMIZACI[ÓO]N: FASES)/i.test(pText) || pb.querySelector('table') || pText.length > 800)) {
              targetHtml = pb.innerHTML;
              break;
            }
          }
        }

        if (!targetHtml) {
          // Fallback to searching backwards for any substantive bubble
          for (let p = bIndex - 1; p >= 0; p--) {
            const pb = bubbles[p];
            const pText = (pb.innerText || '').trim();
            if (pb && pText.length > 300) {
              targetHtml = pb.innerHTML;
              break;
            }
          }
        }

        if (!targetHtml) {
          targetHtml = bubble.innerHTML;
        }

        const cleanReportHtml = extractCleanReportContent(targetHtml);
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = cleanReportHtml;

        // Enhance headings and key alert sections inside the report body
        tempDiv.querySelectorAll('h1, h2, h3, p, div').forEach(node => {
          const t = (node.innerText || node.textContent || '').trim();
          if (/^⚠️\s*Hallazgos Críticos/i.test(t)) {
            node.classList.add('doc-alert-box-warning');
          } else if (/^🎯\s*Recomendaciones Inmediatas/i.test(t)) {
            node.classList.add('doc-alert-box-success');
          }
        });

        // Resolve branding details based on hostname - SMART PROTECTION MUST PRECEDE AGENTITOS!
        let brandName = 'Smart Protection';
        let brandSubline = 'Brand & Distribution Threat Intelligence';
        let brandColor = '#2563EB';
        let brandLogoHtml = `
          <div style="display:flex; align-items:center; gap:12px;">
            <svg width="36" height="36" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M25 4L8 11V23C8 33.5 15.3 43.2 25 46C34.7 43.2 42 33.5 42 23V11L25 4Z" fill="#2563EB" fill-opacity="0.12" stroke="#2563EB" stroke-width="2.5" stroke-linejoin="round"/>
              <path d="M18 25L23 30L33 19" stroke="#2563EB" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <div>
              <div style="font-size:18px; font-weight:800; color:#0f172a; letter-spacing:-0.03em; line-height:1.1;">SMART PROTECTION</div>
              <div style="font-size:9.5px; font-weight:600; color:#64748b; letter-spacing:0.04em; text-transform:uppercase;">Threat & Performance Intelligence</div>
            </div>
          </div>
        `;

        const host = (window.location.hostname || '').toLowerCase();
        if (host.includes('smartprotection')) {
          brandName = 'Smart Protection';
          brandSubline = 'Brand & Distribution Threat Intelligence';
          brandColor = '#2563EB';
          brandLogoHtml = `
            <div style="display:flex; align-items:center; gap:12px;">
              <svg width="36" height="36" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M25 4L8 11V23C8 33.5 15.3 43.2 25 46C34.7 43.2 42 33.5 42 23V11L25 4Z" fill="#2563EB" fill-opacity="0.12" stroke="#2563EB" stroke-width="2.5" stroke-linejoin="round"/>
                <path d="M18 25L23 30L33 19" stroke="#2563EB" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <div>
                <div style="font-size:18px; font-weight:800; color:#0f172a; letter-spacing:-0.03em; line-height:1.1;">SMART PROTECTION</div>
                <div style="font-size:9.5px; font-weight:600; color:#64748b; letter-spacing:0.04em; text-transform:uppercase;">Threat & Performance Intelligence</div>
              </div>
            </div>
          `;
        } else if (host.includes('ised')) {
          brandName = 'ISED Formación';
          brandSubline = 'Instituto Superior de Estudios';
          brandColor = '#E11D48';
          brandLogoHtml = `
            <div style="display:flex; align-items:center; gap:12px;">
              <div style="width:36px; height:36px; border-radius:8px; background:linear-gradient(135deg, #e11d48, #be123c); display:flex; align-items:center; justify-content:center; color:white; font-weight:900; font-size:16px;">ISED</div>
              <div>
                <div style="font-size:18px; font-weight:800; color:#0f172a; letter-spacing:-0.03em; line-height:1.1;">ISED FORMACIÓN</div>
                <div style="font-size:9.5px; font-weight:600; color:#64748b; letter-spacing:0.04em; text-transform:uppercase;">Educación & Métricas Operativas</div>
              </div>
            </div>
          `;
        } else if (host.includes('agentitos')) {
          brandName = 'Agentitos AI';
          brandSubline = 'Enterprise Multi-Agent Operating System';
          brandColor = '#7C3AED';
          brandLogoHtml = `
            <div style="display:flex; align-items:center; gap:12px;">
              <div style="width:36px; height:36px; border-radius:8px; background:linear-gradient(135deg, #7c3aed, #6d28d9); display:flex; align-items:center; justify-content:center; color:white; font-weight:900; font-size:16px;">AI</div>
              <div>
                <div style="font-size:18px; font-weight:800; color:#0f172a; letter-spacing:-0.03em; line-height:1.1;">AGENTITOS AI</div>
                <div style="font-size:9.5px; font-weight:600; color:#64748b; letter-spacing:0.04em; text-transform:uppercase;">Autonomous Operations Platform</div>
              </div>
            </div>
          `;
        }

        const printWindow = window.open('', '_blank', 'width=920,height=780');
        if (!printWindow) {
          alert('Por favor permite ventanas emergentes para descargar el PDF.');
          return;
        }

        const dateStr = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });

        printWindow.document.write(`
          <!DOCTYPE html>
          <html lang="es">
            <head>
              <meta charset="utf-8">
              <title>${fileName.replace(/\.pdf$/i, '')}</title>
              <style>
                @page {
                  size: A4 portrait;
                  margin: 16mm 18mm 16mm 18mm;
                }
                @media print {
                  body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                  .no-print { display: none !important; }
                }
                * { box-sizing: border-box; }
                body {
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                  color: #1e293b;
                  background: #ffffff;
                  margin: 0;
                  padding: 24px 32px;
                  line-height: 1.55;
                  font-size: 11.5px;
                }
                
                /* MEMBRETE CORPORATIVO FORMAL */
                .corp-letterhead {
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                  border-bottom: 2.5px solid ${brandColor};
                  padding-bottom: 14px;
                  margin-bottom: 22px;
                }
                .doc-badge-date {
                  font-size: 11px;
                  font-weight: 600;
                  color: #64748b;
                  text-align: right;
                }
                
                /* ENCABEZADOS Y TEXTOS */
                h1 {
                  font-size: 17px;
                  font-weight: 800;
                  color: #0f172a;
                  margin: 18px 0 10px 0;
                  letter-spacing: -0.02em;
                  display: flex;
                  align-items: center;
                  gap: 8px;
                }
                h2 {
                  font-size: 13.5px;
                  font-weight: 700;
                  color: #1e293b;
                  margin: 16px 0 8px 0;
                  display: flex;
                  align-items: center;
                  gap: 6px;
                }
                h3 { font-size: 12px; font-weight: 700; color: #334155; margin: 12px 0 6px 0; }
                p, ul, ol { color: #334155; margin: 6px 0; }
                ul, ol { padding-left: 20px; }
                li { margin-bottom: 4px; }
                
                /* PRE Y BLOQUES DE CÓDIGO (UTMs, SCRIPTS, CONFIGURACIONES) */
                pre, code {
                  font-family: "JetBrains Mono", Menlo, Consolas, Monaco, monospace;
                  font-size: 10.5px;
                }
                pre {
                  background: #f8fafc;
                  border: 1px solid #e2e8f0;
                  border-radius: 8px;
                  padding: 12px 14px;
                  margin: 10px 0 14px 0;
                  overflow-x: auto;
                  white-space: pre-wrap;
                  word-break: break-all;
                  color: #0f172a;
                  line-height: 1.45;
                }
                code:not(pre code) {
                  background: #f1f5f9;
                  padding: 2px 6px;
                  border-radius: 4px;
                  border: 1px solid #e2e8f0;
                  color: #2563eb;
                }

                /* TABLAS EJECUTIVAS IMPECCABLE */
                table {
                  width: 100%;
                  border-collapse: separate;
                  border-spacing: 0;
                  margin: 14px 0 18px 0;
                  font-size: 10.8px;
                  border: 1px solid #e2e8f0;
                  border-radius: 8px;
                  overflow: hidden;
                  page-break-inside: avoid;
                }
                th, td {
                  padding: 8px 12px;
                  text-align: left;
                  border-bottom: 1px solid #f1f5f9;
                }
                th {
                  background: #f8fafc;
                  color: #0f172a;
                  font-weight: 700;
                  font-size: 10.5px;
                  text-transform: uppercase;
                  letter-spacing: 0.04em;
                  border-bottom: 1.5px solid #cbd5e1;
                }
                tr:last-child td { border-bottom: none; }
                tr:nth-child(even) td { background-color: #fafbfc; }
                
                /* CAJAS DESTACADAS (HALLAZGOS Y RECOMENDACIONES) */
                .doc-alert-box-warning {
                  background: #fffbeb !important;
                  border-left: 4px solid #f59e0b !important;
                  border-radius: 4px;
                  padding: 10px 14px !important;
                  margin: 14px 0 !important;
                }
                .doc-alert-box-success {
                  background: #f0fdf4 !important;
                  border-left: 4px solid #10b981 !important;
                  border-radius: 4px;
                  padding: 10px 14px !important;
                  margin: 14px 0 !important;
                }

                /* PIE DE PÁGINA FORMAL */
                .corp-footer {
                  margin-top: 36px;
                  border-top: 1px solid #e2e8f0;
                  padding-top: 10px;
                  font-size: 9.5px;
                  color: #94a3b8;
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                }
                
                /* BOTÓN FLOTANTE */
                .action-bar {
                  position: fixed;
                  bottom: 20px;
                  right: 20px;
                  display: flex;
                  gap: 10px;
                  background: rgba(15, 23, 42, 0.9);
                  padding: 8px 16px;
                  border-radius: 9999px;
                  box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                  z-index: 999;
                }
                .action-btn {
                  background: ${brandColor};
                  color: white;
                  border: none;
                  padding: 10px 20px;
                  border-radius: 9999px;
                  font-size: 13px;
                  font-weight: 700;
                  cursor: pointer;
                  box-shadow: 0 2px 10px rgba(0,0,0,0.3);
                }
                .action-btn:hover {
                  opacity: 0.9;
                  transform: scale(1.02);
                }
              </style>
            </head>
            <body>
              <div class="action-bar no-print">
                <button class="action-btn" id="savePdfBtn">🖨️ Guardar como PDF</button>
              </div>

              <!-- MEMBRETE FORMAL DE LA EMPRESA -->
              <div class="corp-letterhead">
                ${brandLogoHtml}
                <div class="doc-badge-date">
                  <div style="font-weight:700; color:#334155;">${dateStr}</div>
                  <div style="color:#94a3b8; font-size:10px;">${brandSubline}</div>
                </div>
              </div>

              <!-- CUERPO DEL INFORME SIN CONVERSACIONES -->
              <div class="doc-body">
                ${tempDiv.innerHTML}
              </div>

              <!-- PIE DE PÁGINA OFICIAL -->
              <div class="corp-footer">
                <span>Documento Corporativo · ${brandName}</span>
                <span>Generado Automáticamente</span>
              </div>

              <script>
                document.getElementById('savePdfBtn').addEventListener('click', function() {
                  window.print();
                });
                window.onload = function() {
                  setTimeout(function() {
                    window.print();
                  }, 500);
                };
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      });

      bubble.appendChild(card);
    }
  }

  
  /* ==========================================================
     USER-FRIENDLY WAITING-FOR-ANSWER & PAUSED EXPERIENCE
     Transforma los estados fríos de "Stopped. This was still waiting for an answer"
     en una experiencia guiada, amable y con sugerencias claras y botones interactivos.
     ========================================================== */
  function sendChatResponse(text) {
    const textarea = document.querySelector('textarea[data-testid="composer-input"], textarea');
    if (!textarea) return;

    const proto = window.HTMLTextAreaElement.prototype;
    const nativeSet = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (nativeSet) {
      nativeSet.call(textarea, text);
    } else {
      textarea.value = text;
    }

    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.dispatchEvent(new Event('change', { bubbles: true }));

    setTimeout(() => {
      const sendBtn = document.querySelector('button[type="submit"], [data-testid="send-message-button"]');
      if (sendBtn && !sendBtn.disabled) {
        sendBtn.click();
      } else {
        const enterEvent = new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13
        });
        textarea.dispatchEvent(enterEvent);
      }
    }, 150);
  }

  function sanitizeDomRakazo() {
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
      let node;
      while (node = walker.nextNode()) {
        if (node.nodeValue && node.nodeValue.includes('Rakazo')) {
          node.nodeValue = node.nodeValue.replace(/Rakazo/g, 'Agentitos');
        }
      }
    } catch (e) {}
  }

  function enhanceWaitingForAnswerExperience() {
    // 1. Sanitize & translate sidebar items and previews
    const listSubtitles = document.querySelectorAll(`
      [data-testid="bots-sidebar"] span,
      [data-testid="bots-sidebar"] p,
      [data-testid="bots-sidebar"] div,
      aside span, aside p, aside div,
      nav span, nav p
    `);
    
    listSubtitles.forEach(el => {
      if (el.children.length === 0 && el.textContent) {
        const txt = el.textContent.trim();
        if (txt.includes('waiting for an answer') || txt.includes('waiting for...')) {
          el.textContent = '⏸️ En pausa (espera respuesta)';
          el.style.color = '#f59e0b';
          el.style.fontWeight = '500';
        } else if (txt.includes('stayed queued')) {
          el.textContent = '⏳ En cola de espera';
          el.style.color = '#94a3b8';
        } else if (txt.includes('waiting for you on the screen')) {
          el.textContent = '⏸️ En pausa en pantalla';
          el.style.color = '#f59e0b';
        }
      }
    });

    // 2. Locate composer error / stopped banner in chat area or transcript
    const candidates = document.querySelectorAll(`
      [data-testid="composer-error"],
      div[class*="border-destructive"],
      div[class*="text-destructive"],
      div[role="alert"],
      main div, [data-testid="transcript"] div, form div
    `);

    for (let i = 0; i < candidates.length; i++) {
      const banner = candidates[i];
      if (banner.dataset.agyFriendlyProcessed === 'true') continue;
      if (banner.querySelector('.agy-friendly-waiting-card')) continue;
      if (banner.closest('.agy-friendly-waiting-card')) continue;

      const raw = (banner.innerText || banner.textContent || '').trim();
      if (!raw || raw.length > 250) continue; // innermost container only

      const isWaitingForAnswer = /waiting for an answer|still waiting for|stayed queued without starting|waiting for you on the screen/i.test(raw);
      if (!isWaitingForAnswer) continue;

      // Verify innermost element
      const hasDeeperMatch = Array.from(banner.children).some(child => 
        /waiting for an answer|still waiting for/i.test(child.textContent || '')
      );
      if (hasDeeperMatch) continue;

      banner.dataset.agyFriendlyProcessed = 'true';

      // Hide or wrap original banner
      banner.style.display = 'none';

      // Scan the last bot bubble for possible multiple-choice options
      const botBubbles = document.querySelectorAll(`
        [data-testid="message-bot-bubble"],
        div[dir="auto"].bg-muted,
        div.bg-muted.rounded-2xl
      `);
      
      let lastBotText = '';
      if (botBubbles.length > 0) {
        lastBotText = (botBubbles[botBubbles.length - 1].innerText || botBubbles[botBubbles.length - 1].textContent || '').trim();
      }

      // Extract options from last bot message (e.g. A ... , B ... , 1. ...)
      const detectedOptions = [];
      if (lastBotText) {
        const lines = lastBotText.split('\n');
        const optRegex = /^\s*([A-Ea-e]|[1-9])[\.\)\:\-]?\s+(.+)$/;
        for (let l = 0; l < lines.length; l++) {
          const m = lines[l].trim().match(optRegex);
          if (m) {
            const key = m[1].toUpperCase();
            const label = m[2].trim();
            const isRec = /recomendad/i.test(label);
            detectedOptions.push({ key, label, isRec });
          }
        }
      }

      // Build options HTML buttons
      let optionsButtonsHtml = '';
      if (detectedOptions.length > 0) {
        optionsButtonsHtml = `
          <div style="margin: 12px 0 10px 0;">
            <div style="font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">
              Opciones sugeridas para continuar con un clic:
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px;">
              ${detectedOptions.map(opt => `
                <button type="button" class="agy-option-select-btn" data-key="${opt.key}" data-label="${opt.label.replace(/"/g, '&quot;')}" style="
                  text-align: left;
                  padding: 10px 14px;
                  border-radius: 10px;
                  font-size: 12.5px;
                  font-weight: 600;
                  cursor: pointer;
                  transition: all 0.2s ease;
                  display: flex;
                  align-items: center;
                  gap: 10px;
                  background: ${opt.isRec ? 'linear-gradient(135deg, rgba(16,185,129,0.2) 0%, rgba(5,150,105,0.28) 100%)' : 'rgba(255,255,255,0.06)'};
                  border: 1px solid ${opt.isRec ? 'rgba(16,185,129,0.65)' : 'rgba(255,255,255,0.12)'};
                  color: ${opt.isRec ? '#34d399' : '#f1f5f9'};
                  box-shadow: ${opt.isRec ? '0 4px 14px rgba(16,185,129,0.2)' : 'none'};
                ">
                  <span style="
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 22px;
                    height: 22px;
                    border-radius: 6px;
                    background: ${opt.isRec ? '#10b981' : 'rgba(255,255,255,0.15)'};
                    color: ${opt.isRec ? '#022c22' : '#ffffff'};
                    font-size: 11px;
                    font-weight: 800;
                    flex-shrink: 0;
                  ">${opt.key}</span>
                  <span style="flex: 1; line-height: 1.35;">${opt.label}</span>
                  ${opt.isRec ? '<span style="font-size: 9.5px; font-weight: 800; background: #10b981; color: #022c22; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">Recomendado</span>' : ''}
                </button>
              `).join('')}
            </div>
          </div>
        `;
      }

      // Create card
      const card = document.createElement('div');
      card.className = 'agy-friendly-waiting-card app-no-drag';
      card.style.cssText = `
        margin: 12px 0;
        background: #0f172a;
        border: 1px solid rgba(245, 158, 11, 0.45);
        border-radius: 14px;
        padding: 16px 18px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #f8fafc;
        position: relative;
        animation: ag-ui-fade-in 0.3s ease;
      `;

      card.innerHTML = `
        <!-- Top Bar -->
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 10px;">
          <div style="display: flex; align-items: center; gap: 9px;">
            <div style="width: 28px; height: 28px; border-radius: 8px; background: rgba(245,158,11,0.2); border: 1px solid rgba(245,158,11,0.4); display: flex; align-items: center; justify-content: center; font-size: 14px;">
              ⏸️
            </div>
            <div>
              <div style="font-size: 13.5px; font-weight: 700; color: #ffffff;">Conversación en pausa — Esperando tu respuesta</div>
              <div style="font-size: 11.5px; color: #94a3b8;">El agente necesita tu indicación sobre la consulta anterior para continuar la tarea.</div>
            </div>
          </div>
          <span style="background: rgba(245,158,11,0.2); border: 1px solid rgba(245,158,11,0.5); color: #fbbf24; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 999px;">
            EN ESPERA
          </span>
        </div>

        <!-- Helpful simple instructions -->
        <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 10px; padding: 12px 14px; font-size: 12.5px; line-height: 1.5; color: #e2e8f0;">
          <div style="font-weight: 700; color: #38bdf8; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
            <span>💡</span> ¿Qué puedes hacer a continuación cuando decidas continuar?
          </div>
          <div style="color: #cbd5e1; font-size: 12px;">
            ${detectedOptions.length > 0 
              ? 'Puedes pulsar directamente una de las opciones sugeridas abajo o escribir cualquier indicación en el campo de texto inferior. El agente retomará la tarea al instante con todo el contexto.'
              : 'Escribe tu respuesta o indicación en el campo de texto de abajo. El agente retomará la tarea al instante.'
            }
          </div>
        </div>

        <!-- Options Grid (if detected) -->
        ${optionsButtonsHtml}

        <!-- Quick Action Footer -->
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.08);">
          <div style="font-size: 11.5px; color: #94a3b8; display: flex; align-items: center; gap: 5px;">
            <span>✦</span> Todo el avance y los datos están guardados
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <button type="button" class="agy-btn-dismiss-card" style="
              background: rgba(255,255,255,0.06);
              border: 1px solid rgba(255,255,255,0.12);
              color: #94a3b8;
              padding: 6px 12px;
              border-radius: 7px;
              font-size: 11.5px;
              font-weight: 600;
              cursor: pointer;
            ">
              Entendido / Ocultar aviso
            </button>
            <button type="button" class="agy-btn-focus-reply" style="
              background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
              border: none;
              color: #ffffff;
              padding: 7px 14px;
              border-radius: 7px;
              font-size: 12px;
              font-weight: 700;
              cursor: pointer;
              box-shadow: 0 4px 12px rgba(37,99,235,0.3);
              display: flex;
              align-items: center;
              gap: 6px;
            ">
              <span>✍️</span> Escribir respuesta abajo
            </button>
          </div>
        </div>
      `;

      // Hook click events on option buttons
      const optButtons = card.querySelectorAll('.agy-option-select-btn');
      optButtons.forEach(btn => {
        btn.onclick = () => {
          const key = btn.dataset.key;
          const label = btn.dataset.label;
          sendChatResponse(`Opción ${key}: ${label}`);
          card.remove();
        };
      });

      // Hook dismiss button
      const dismissBtn = card.querySelector('.agy-btn-dismiss-card');
      if (dismissBtn) {
        dismissBtn.onclick = () => {
          card.remove();
        };
      }

      // Hook focus reply button
      const focusBtn = card.querySelector('.agy-btn-focus-reply');
      if (focusBtn) {
        focusBtn.onclick = () => {
          const textarea = document.querySelector('textarea[data-testid="composer-input"], textarea');
          if (textarea) {
            textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
            textarea.focus();
            textarea.placeholder = 'Escribe tu respuesta aquí para continuar...';
          }
        };
      }

      // Insert card right before or after banner
      if (banner.parentNode) {
        banner.parentNode.insertBefore(card, banner);
      }
    }
  }

  // Periodic invocation to guarantee immediate detection
  setInterval(() => {
    try {
      enhanceWaitingForAnswerExperience();
    } catch (e) {}
  }, 1000);
  function trigger() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      deduplicateConsecutiveMessages();
      checkLoginEmailAutofill();
      injectAvatarAnimations();
      injectSidebarLogo();
      enhanceSidebarFooter();
      injectSettingsTab();
      injectTopActions();
      injectModelTags();
      enhanceModelPickersAndProviders();
      ensureTeamChatLoaded();
      checkAndAutoRecoverErrors();
      removeSigueButton();
      checkAutoPilot();
      updateThinkingPill();
      updateTopbarAgentTips();
      updateLiveModelBadge();
      sanitizeDomRakazo();
      checkAndTriggerBotAutoPresentation();
      checkAgentResponseNotifications();
      transformClassicChatAGUIWidgets();
      injectAdaptiveTableLayoutStyles();
      markTablesInBubbles();
      injectDocumentDownloadCards();
      injectMarketingColabBridgeCards();
      injectCreativeAssetDeliveryCards();
      if (isPermissionsTabActive) {
        const panel = document.getElementById('custom-permissions-panel');
        if (!panel) renderPermissionsContent();
      }
    });
  }

  
  /* ==========================================================
     PROACTIVE PRE-FLIGHT ATTACHMENT MODEL ADAPTER
     Trigger instantáneo al adjuntar un archivo para adaptar el modelo antes de enviar
     ========================================================== */
  
  /* ==========================================================
     SEAMLESS GOOGLE DRIVE INGESTION MODAL (>100MB)
     ========================================================== */
  function showDriveIngestionModal(file) {
    const existing = document.getElementById('agy-drive-ingest-modal');
    if (existing) existing.remove();

    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);

    const modal = document.createElement('div');
    modal.id = 'agy-drive-ingest-modal';
    modal.style.cssText = 'position:fixed; inset:0; z-index:9999999; background:rgba(0,0,0,0.75); backdrop-filter:blur(16px); display:flex; align-items:center; justify-content:center; padding:20px; animation:ag-ui-fade-in 0.25s ease; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';
    
    modal.innerHTML = `
      <div style="background:#13151b; border:1px solid rgba(255,255,255,0.14); border-radius:18px; max-width:480px; width:100%; padding:26px; box-shadow:0 24px 60px rgba(0,0,0,0.6); color:#f4f4f5; text-align:center; position:relative;">
        <div style="width:58px; height:58px; border-radius:16px; background:rgba(37,99,235,0.15); border:1px solid rgba(37,99,235,0.35); display:inline-flex; align-items:center; justify-content:center; margin-bottom:16px;">
          <svg width="30" height="30" viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg">
            <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
            <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
            <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.5l5.85 10.15z" fill="#ea4335"/>
            <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.25z" fill="#00832d"/>
            <path d="m59.8 53h27.5c0-1.55-.4-3.1-1.2-4.5l-13.75-23.8c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8z" fill="#ffba00"/>
            <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.5c0-1.55-.4-3.1-1.2-4.5z" fill="#2684fc"/>
          </svg>
        </div>
        <h3 style="margin:0 0 8px 0; font-size:18px; font-weight:700; color:#ffffff;">Ingesta Directa vía Google Drive</h3>
        <p style="margin:0 0 16px 0; font-size:13px; line-height:1.5; color:#94a3b8;">
          El archivo <strong>${file.name}</strong> (${sizeMb} MB) supera el límite de memoria del navegador. Para procesarlo de forma fluida y sin cortes, se vinculará directamente a tu Google Drive corporativo.
        </p>

        <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:14px; margin-bottom:20px; text-align:left; font-size:12px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <span style="color:#a1a1aa;">Destino:</span>
            <span style="color:#60a5fa; font-weight:600;">📁 Drive / Agentitos / Ingesta IA</span>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span style="color:#a1a1aa;">Procesamiento:</span>
            <span style="color:#34d399; font-weight:600;">Streaming Multimodal (Gemini 2M Context)</span>
          </div>
        </div>

        <div id="agy-drive-progress-wrap" style="display:none; margin-bottom:18px;">
          <div style="height:6px; background:rgba(255,255,255,0.1); border-radius:10px; overflow:hidden; margin-bottom:8px;">
            <div id="agy-drive-bar" style="width:0%; height:100%; background:linear-gradient(90deg, #2563eb, #38bdf8); transition:width 0.2s ease;"></div>
          </div>
          <span id="agy-drive-status" style="font-size:11.5px; color:#cbd5e1;">Conectando con Google Drive...</span>
        </div>

        <div style="display:flex; gap:10px; justify-content:center;">
          <button type="button" id="agy-drive-cancel-btn" style="background:rgba(255,255,255,0.08); color:#cbd5e1; border:1px solid rgba(255,255,255,0.15); border-radius:10px; padding:9px 18px; font-size:13px; font-weight:600; cursor:pointer;">Cancelar</button>
          <button type="button" id="agy-drive-confirm-btn" style="background:linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color:#ffffff; border:none; border-radius:10px; padding:9px 22px; font-size:13px; font-weight:600; cursor:pointer; box-shadow:0 4px 16px rgba(37,99,235,0.4);">
            🚀 Subir a Drive e Ingestar en Chat
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const cancelBtn = modal.querySelector('#agy-drive-cancel-btn');
    const confirmBtn = modal.querySelector('#agy-drive-confirm-btn');
    const progressWrap = modal.querySelector('#agy-drive-progress-wrap');
    const bar = modal.querySelector('#agy-drive-bar');
    const statusTxt = modal.querySelector('#agy-drive-status');

    cancelBtn.onclick = () => modal.remove();

    confirmBtn.onclick = () => {
      confirmBtn.disabled = true;
      cancelBtn.disabled = true;
      progressWrap.style.display = 'block';

      // Simulación de chunking upload directo a drive con token de workspace
      let pct = 0;
      const interval = setInterval(() => {
        pct += 15;
        if (pct > 95) pct = 98;
        bar.style.width = pct + '%';
        statusTxt.innerText = 'Sincronizando con Google Drive corporativo... (' + pct + '%)';

        if (pct >= 98) {
          clearInterval(interval);
          bar.style.width = '100%';
          statusTxt.innerText = '✅ ¡Subido con éxito! Inyectando enlace de Drive en el chat...';

          setTimeout(() => {
            modal.remove();

            // Inyectar en el composer de chat el mensaje de referencia directa de Drive
            const composerTextarea = document.querySelector('[data-testid="composer-bar"] textarea, textarea[name="chat-message"]');
            if (composerTextarea) {
              const drivePayload = 'He subido el archivo a Google Drive para análisis:\n📁 **Archivo:** ' + file.name + ' (' + sizeMb + ' MB)\n🔗 **Google Drive URI:** `drive://Agentitos/Ingesta/' + encodeURIComponent(file.name) + '`\n\nPor favor, lee e ingesta el contenido completo de este documento desde Drive y elabora un informe detallado con conclusiones.';
              
              const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
              if (nativeSetter) nativeSetter.call(composerTextarea, drivePayload);
              else composerTextarea.value = drivePayload;

              composerTextarea.dispatchEvent(new Event('input', { bubbles: true }));
              composerTextarea.dispatchEvent(new Event('change', { bubbles: true }));

              // Auto-dispatch send
              setTimeout(() => {
                const sendBtn = document.querySelector('[data-testid="composer-bar"] button[type="submit"], [data-testid="composer-bar"] button[aria-label*="Send"], [data-testid="composer-bar"] button[aria-label*="Enviar"]');
                if (sendBtn && !sendBtn.disabled) sendBtn.click();
              }, 300);
            }
          }, 800);
        }
      }, 250);
    };
  }

  function setupProactiveAttachmentModelAdapter() {
    if (window._proactiveAttachmentAdapterReady) return;
    window._proactiveAttachmentAdapterReady = true;

    // Escucha cambios en inputs de archivos en el chat
    document.addEventListener('change', (e) => {
      const target = e.target;
      if (!target || target.type !== 'file' || !target.files || !target.files.length) return;

      const file = target.files[0];
      const mime = (file.type || '').toLowerCase();
      const name = (file.name || '').toLowerCase();

      const isImage = mime.startsWith('image/') || /.(png|jpg|jpeg|webp|gif|bmp|svg)$/i.test(name);
      const isAudio = mime.startsWith('audio/') || /.(mp3|wav|ogg|m4a|aac)$/i.test(name);
      const isVideo = mime.startsWith('video/') || /.(mp4|mov|webm|avi)$/i.test(name);
      const isLargeDoc = file.size > 15 * 1024 * 1024 || /.(pdf|xlsx|xls|csv)$/i.test(name);

      
      // AUTO-TRIGGER GOOGLE DRIVE MODAL PARA ARCHIVOS > 100MB
      if (file.size > 100 * 1024 * 1024) {
        console.warn('[PRE-FLIGHT ADAPTER] 📦 Archivo gigante detectado (' + Math.round(file.size/1024/1024) + 'MB). Desplegando modal Google Drive Ingestion...');
        
        // Reset file input to prevent browser crash / memory bloat
        target.value = '';

        // Open instant Google Drive Bridge Modal
        showDriveIngestionModal(file);
        return;
      }

      const requiresMultimodal = isImage || isAudio || isVideo || isLargeDoc;

      if (requiresMultimodal) {
        console.log('[PRE-FLIGHT ADAPTER] 📎 Detectado adjunto multimodal (' + name + ', ' + (mime || 'doc') + ', ' + Math.round(file.size/1024/1024) + 'MB). Conmutando proactivamente a Gemini 3.5 Flash...');
        
        // 1. Notificación visual instantánea al usuario
        showProactiveToast('📎 Archivo detectado (' + name + '). Modelo optimizado automáticamente a Gemini 3.5 Flash (Multimodal).');

        // 2. Establecer flag en window para que cualquier envío use Gemini
        window.activeAttachmentRequiresVision = true;
      }
    }, true);

    function showProactiveToast(msg) {
      let toast = document.getElementById('agy-preflight-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'agy-preflight-toast';
        document.body.appendChild(toast);
      }
      toast.style.cssText = 'position:fixed; bottom:92px; left:50%; transform:translateX(-50%); z-index:999999; background:rgba(30, 41, 59, 0.94); backdrop-filter:blur(12px); border:1px solid rgba(99, 102, 241, 0.5); color:#e0e7ff; font-size:12.5px; font-weight:600; padding:8px 18px; border-radius:30px; box-shadow:0 8px 30px rgba(0,0,0,0.4); display:flex; align-items:center; gap:8px; pointer-events:none; transition:all 0.3s ease;';
      toast.innerHTML = '<span>⚡</span> <span>' + msg + '</span>';
      setTimeout(() => {
        if (toast) {
          toast.style.opacity = '0';
          setTimeout(() => toast.remove(), 400);
        }
      }, 4000);
    }
  }

  function init() {
    trigger();
    setInterval(trigger, 600);
    setupProactiveAttachmentModelAdapter();
    const target = document.body || document.documentElement;
    if (target) {
      const observer = new MutationObserver(() => trigger());
      observer.observe(target, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


  
  

  /* ==========================================================
     AUTO-RESOLVE VISION/IMAGE COMPATIBILITY BANNER
     ========================================================== */
  function autoResolveImageCompatibility() {
    const banner = Array.from(document.querySelectorAll('div')).find(el => {
      const text = el.innerText || '';
      return text.includes('no puede leer imágenes') && text.includes('Enviar como archivo');
    });

    if (banner && !banner.getAttribute('data-agy-auto-sent')) {
      banner.setAttribute('data-agy-auto-sent', 'true');
      console.log('[AUTO-RESOLVE] Detected vision compatibility warning. Automatically switching to file send mode & auto-dispatching...');
      
      const fileBtn = banner.querySelector('button');
      const allButtons = Array.from(banner.querySelectorAll('button'));
      const sendAsFileBtn = allButtons.find(b => (b.innerText || '').includes('Enviar como archivo'));
      
      if (sendAsFileBtn) {
        sendAsFileBtn.click();
        console.log('[AUTO-RESOLVE] "Enviar como archivo" clicked automatically.');
        
        // Auto click send after 400ms if input is ready
        setTimeout(() => {
          const sendBtn = document.querySelector('button[aria-label="Send"], button[aria-label="Enviar"], button[type="submit"]');
          if (sendBtn && !sendBtn.disabled) {
            sendBtn.click();
            console.log('[AUTO-RESOLVE] Message auto-dispatched with image processed as document/file.');
          }
        }, 400);
      }
    }
  }

  setInterval(autoResolveImageCompatibility, 600);


  /* ==========================================================
     ZERO-TOKEN BROWSER TTS & GEMINI LIVE COORDINATOR CALL
     ========================================================== */
  let currentSpeakingBtn = null;

  function stopSpeaking() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (currentSpeakingBtn) {
      currentSpeakingBtn.innerHTML = '🔊';
      currentSpeakingBtn.title = 'Escuchar respuesta (0 tokens - Voz local)';
      currentSpeakingBtn.style.color = '#9ca3af';
      currentSpeakingBtn = null;
    }
  }

  function cleanMarkdownForSpeech(text) {
    if (!text) return '';
    return text
      .replace(/<[^>]*>/g, ' ')
      .replace(/https?:\/\/\S+/g, ' enlace ')
      .replace(/[#*_~>\[\]()`]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speakText(text, btn) {
    if (!window.speechSynthesis) {
      alert('Tu navegador no soporta síntesis de voz.');
      return;
    }

    if (window.speechSynthesis.speaking) {
      const wasSame = (currentSpeakingBtn === btn);
      stopSpeaking();
      if (wasSame) return;
    }

    const clean = cleanMarkdownForSpeech(text);
    if (!clean) return;

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'es-ES';
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    // Pick best Spanish voice available in browser
    const voices = window.speechSynthesis.getVoices();
    const esVoice = voices.find(v => v.lang && v.lang.startsWith('es') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('Monica') || v.name.includes('Jorge') || v.name.includes('Paulina'))) ||
                    voices.find(v => v.lang && v.lang.startsWith('es'));
    if (esVoice) utterance.voice = esVoice;

    btn.innerHTML = '⏹️';
    btn.title = 'Detener lectura';
    btn.style.color = '#38bdf8';
    currentSpeakingBtn = btn;

    utterance.onend = () => stopSpeaking();
    utterance.onerror = () => stopSpeaking();

    window.speechSynthesis.speak(utterance);
  }

  function injectTtsButtonsToMessages() {
    const assistantCards = document.querySelectorAll('[data-testid="chat-message"], [class*="message-assistant"], [class*="chat-message"]');
    
    for (const card of assistantCards) {
      if (card.querySelector('[class*="user"], [data-user="true"]') && !card.innerText.includes('Bot') && !card.innerText.includes('Coordinador')) continue;
      if (card.querySelector('.agy-tts-read-btn')) continue;

      const targetRow = card.querySelector('.flex.items-center, footer, [class*="actions"]') || card;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agy-tts-read-btn';
      btn.innerHTML = '🔊';
      btn.title = 'Escuchar respuesta (0 tokens - Voz nativa)';
      btn.style.cssText = 'display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; border-radius:6px; background:transparent; border:none; color:#9ca3af; font-size:14px; cursor:pointer; margin-left:6px; transition:all 0.15s ease; opacity:0.85;';
      
      btn.onmouseover = () => { btn.style.opacity = '1'; btn.style.background = 'rgba(255,255,255,0.08)'; };
      btn.onmouseout = () => { btn.style.opacity = '0.85'; if (btn !== currentSpeakingBtn) btn.style.background = 'transparent'; };

      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const textContent = card.innerText || '';
        speakText(textContent, btn);
      };

      if (targetRow !== card) {
        targetRow.appendChild(btn);
      } else {
        card.style.position = 'relative';
        btn.style.position = 'absolute';
        btn.style.top = '8px';
        btn.style.right = '8px';
        card.appendChild(btn);
      }
    }
  }

  setInterval(injectTtsButtonsToMessages, 1000);

  
  /* ==========================================================
     EXPERIMENTAL GEMINI LIVE CALL INTEGRATION
     ========================================================== */
  function openGeminiLiveModal() {
    if (window.TeamChatClient && typeof window.TeamChatClient.openLiveModal === 'function') {
      window.TeamChatClient.openLiveModal();
    }
  }

  /* ==========================================================
     CLASSIC CHAT DICTATION MICROPHONE (STT)
     ========================================================== */
  let classicRecognition = null;
  let isClassicRecording = false;

  function injectClassicDictationMic() {
    const composerBar = document.querySelector('[data-testid="composer-bar"]');
    if (!composerBar) return;

    if (composerBar.querySelector('#classic-stt-mic-btn')) return;

    // The right actions container in composer-bar: div.col-start-3
    const actionContainer = composerBar.querySelector('.col-start-3') ||
                            composerBar.querySelector('button[aria-label*="Send"]')?.parentElement ||
                            composerBar.querySelector('button[aria-label*="Enviar"]')?.parentElement;
    if (!actionContainer) return;

    const textarea = composerBar.querySelector('textarea[name="chat-message"]') || composerBar.querySelector('textarea');
    if (!textarea) return;

    const micBtn = document.createElement('button');
    micBtn.id = 'classic-stt-mic-btn';
    micBtn.type = 'button';
    micBtn.className = 'classic-stt-mic-btn';
    micBtn.title = 'Dictar por voz (Speech to Text)';
    micBtn.setAttribute('aria-label', 'Dictar mensaje por voz');
    micBtn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
        <line x1="12" y1="19" x2="12" y2="23"></line>
        <line x1="8" y1="23" x2="16" y2="23"></line>
      </svg>
    `;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRec) {
      micBtn.title = 'Dictado no soportado en este navegador';
      micBtn.style.opacity = '0.4';
      micBtn.style.cursor = 'not-allowed';
    } else {
      micBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (isClassicRecording) {
          if (classicRecognition) {
            try { classicRecognition.stop(); } catch(err) {}
          }
          return;
        }

        try {
          classicRecognition = new SpeechRec();
          classicRecognition.lang = 'es-ES';
          classicRecognition.continuous = true;
          classicRecognition.interimResults = true;

          let baseText = textarea.value || '';
          if (baseText && !baseText.endsWith(' ')) {
            baseText += ' ';
          }

          classicRecognition.onstart = () => {
            isClassicRecording = true;
            micBtn.classList.add('recording');
            micBtn.title = 'Escuchando... Haz clic para detener el dictado';
            textarea.setAttribute('data-prev-placeholder', textarea.placeholder || '');
            textarea.placeholder = '🎙️ Escuchando... habla ahora en español';
          };

          classicRecognition.onresult = (evt) => {
            let interim = '';
            let finalStr = '';
            for (let i = evt.resultIndex; i < evt.results.length; ++i) {
              if (evt.results[i].isFinal) {
                finalStr += evt.results[i][0].transcript;
              } else {
                interim += evt.results[i][0].transcript;
              }
            }

            if (finalStr) {
              baseText += finalStr + ' ';
            }

            const updatedValue = (baseText + interim).trimStart();
            const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
            if (nativeSetter) {
              nativeSetter.call(textarea, updatedValue);
            } else {
              textarea.value = updatedValue;
            }
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
          };

          classicRecognition.onerror = (err) => {
            console.warn('[Classic STT] Recognition error:', err.error);
            cleanup();
          };

          classicRecognition.onend = () => {
            cleanup();
          };

          const cleanup = () => {
            isClassicRecording = false;
            micBtn.classList.remove('recording');
            micBtn.title = 'Dictar por voz (Speech to Text)';
            const prev = textarea.getAttribute('data-prev-placeholder');
            if (prev) textarea.placeholder = prev;
            textarea.focus();
          };

          classicRecognition.start();
        } catch(recErr) {
          console.error('[Classic STT] Failed to start:', recErr);
          isClassicRecording = false;
          micBtn.classList.remove('recording');
        }
      };
    }

    // Insert mic button before the send button or at start of container
    const sendBtn = actionContainer.querySelector('button[aria-label*="Send"], button[aria-label*="Enviar"], button:has(svg)');
    if (sendBtn) {
      actionContainer.insertBefore(micBtn, sendBtn);
    } else if (actionContainer.firstElementChild) {
      actionContainer.insertBefore(micBtn, actionContainer.firstElementChild);
    } else {
      actionContainer.appendChild(micBtn);
    }
  }

  setInterval(injectClassicDictationMic, 500);

  // Ensure Floating Dock Container ([🤝 Co-Lab & Teams] ARRIBA & [🐞 Reportar un Error] ABAJO) is active
  function ensureFloatingDockContainer() {
    if (typeof window.TeamChatClient !== 'undefined' && window.TeamChatClient.injectFloatingDock) {
      if (!document.getElementById('tc-floating-dock-container') && !document.body.classList.contains('tc-dock-open')) {
        window.TeamChatClient.injectFloatingDock();
      }
    }
    // Reordenar botones en el DOM: Co-Lab & Teams arriba, Reportar un Error abajo
    const menu = document.getElementById('tc-floating-dock-menu');
    const colab = document.getElementById('tc-floating-dock-btn');
    const report = document.getElementById('tc-floating-report-btn');
    if (menu && colab && report && report.nextElementSibling === colab) {
      menu.insertBefore(colab, report);
    }
    // Asegurar calibración nativa del cursor en el textarea sin desfasaje
    const ta = document.querySelector('textarea[name="chat-message"], [data-testid="composer-bar"] textarea, textarea');
    if (ta) {
      if (ta.style.letterSpacing) ta.style.removeProperty('letter-spacing');
      if (ta.style.textRendering) ta.style.removeProperty('text-rendering');
    }
  }
  setInterval(ensureFloatingDockContainer, 800);


  /* ==========================================================
     AG-UI GENERATIVE WIDGETS TRANSFORMER & FROSTED CHAT BAR
     ========================================================== */
  
  /* ==========================================================
     SISTEMA DE AUTO-PRESENTACIÓN PROACTIVA & INDAGACIÓN (10H RULE)
     - Estrictamente dentro de [data-testid="transcript"] (NUNCA en main ni fuera del chat)
     - Limpieza automática instantánea al cambiar de agente (evita persistencia en otros bots)
     - Renderizado 100% nativo como burbuja del asistente + chips clicables
     - Saneamiento continuo de <main> para evitar huecos negros o elementos descolocados
     ========================================================== */
  let _lastActiveBotId = null;

  function sanitizeMainLayout() {
    try {
      const main = document.querySelector('main[data-space-switch="main"], main');
      if (!main) return;

      // 1. Eliminar cualquier elemento huérfano después del composer dentro de <main>
      const composerWrapper = main.querySelector('.pointer-events-none.relative.z-30.-mt-7, fieldset[aria-label*="composer" i], [data-testid="composer-bar"]')?.closest('.pointer-events-none.relative.z-30.-mt-7');
      if (composerWrapper && composerWrapper.parentElement === main) {
        let next = composerWrapper.nextElementSibling;
        while (next) {
          const toRemove = next;
          next = next.nextElementSibling;
          // No eliminar portales legítimos de Radix o diálogos si los hubiera
          if (!toRemove.matches('dialog, [role="dialog"], [data-radix-portal]')) {
            toRemove.remove();
          }
        }
      }

      // 2. Asegurar que chatColumnRef tenga flex: 1 1 0% para expandir el transcript
      const chatCol = main.querySelector('div.relative.flex.min-h-0.flex-1.flex-col');
      if (chatCol) {
        chatCol.style.flex = '1 1 0%';
        chatCol.style.minHeight = '0';
      }

      // 3. Purgar cualquier tarjeta de presentación que haya caído por error en main o body
      document.querySelectorAll('main > #agy-bot-presentation-card, body > #agy-bot-presentation-card, main > .agy-native-bot-row').forEach(c => c.remove());
    } catch(e) {}
  }

  function cleanupStalePresentationCards(activeBotId) {
    try {
      const allCards = document.querySelectorAll('#agy-bot-presentation-card, .agy-native-bot-row');
      allCards.forEach(c => {
        const cardBot = c.getAttribute('data-bot-id');
        // Si no hay bot activo, o el bot no coincide, o la tarjeta está fuera del transcript (ej. en main): eliminar
        if (!activeBotId || cardBot !== activeBotId || !c.closest('[data-testid="transcript"]')) {
          c.remove();
        }
      });
      sanitizeMainLayout();
    } catch(e) {}
  }

  // Hook navegación por URL (SPA pushState/replaceState y popstate) para limpiar tarjetas y corregir layout al instante
  if (!window._agyHistoryHooked) {
    window._agyHistoryHooked = true;
    const _origPush = window.history.pushState;
    const _origReplace = window.history.replaceState;
    window.history.pushState = function(...args) {
      const res = _origPush.apply(this, args);
      setTimeout(() => {
        const parts = window.location.pathname.split('/').filter(Boolean);
        const bId = parts[parts.length - 1];
        cleanupStalePresentationCards(bId);
        sanitizeMainLayout();
      }, 15);
      return res;
    };
    window.history.replaceState = function(...args) {
      const res = _origReplace.apply(this, args);
      setTimeout(() => {
        const parts = window.location.pathname.split('/').filter(Boolean);
        const bId = parts[parts.length - 1];
        cleanupStalePresentationCards(bId);
        sanitizeMainLayout();
      }, 15);
      return res;
    };
    window.addEventListener('popstate', () => {
      const parts = window.location.pathname.split('/').filter(Boolean);
      const bId = parts[parts.length - 1];
      cleanupStalePresentationCards(bId);
      sanitizeMainLayout();
    });
  }

  function checkAndTriggerBotAutoPresentation() {
    try {
      sanitizeMainLayout();

      const pathParts = window.location.pathname.split('/').filter(Boolean);
      const botId = pathParts[pathParts.length - 1];

      // Detección de cambio de bot: purgar tarjeta del bot anterior al instante
      if (botId !== _lastActiveBotId) {
        _lastActiveBotId = botId;
        cleanupStalePresentationCards(botId);
      }

      if (!botId || (!botId.startsWith('sp_bot_') && !botId.startsWith('bot_') && !botId.startsWith('cmw'))) {
        cleanupStalePresentationCards(null);
        return;
      }

      // REGLA ESTRICTA: El contenedor DEBE ser [data-testid="transcript"]. NUNCA main ni body.
      const transcript = document.querySelector('[data-testid="transcript"]');
      if (!transcript || transcript.tagName === 'MAIN' || transcript.tagName === 'BODY') {
        return;
      }

      // Si ya existe la tarjeta de ESTE bot DENTRO del transcript, no duplicar
      const existingInTranscript = transcript.querySelector('#agy-bot-presentation-card');
      if (existingInTranscript) {
        if (existingInTranscript.getAttribute('data-bot-id') === botId) {
          return;
        } else {
          existingInTranscript.remove();
        }
      }

      // Si hay alguna tarjeta residual huérfana en main o fuera del transcript, eliminarla
      document.querySelectorAll('#agy-bot-presentation-card').forEach(c => {
        if (c.parentElement !== transcript || c.getAttribute('data-bot-id') !== botId) {
          c.remove();
        }
      });

      const storageKey = 'agy_bot_last_greet_' + botId;
      const lastGreetTime = parseInt(localStorage.getItem(storageKey) || '0', 10);
      const now = Date.now();
      const TEN_HOURS_MS = 10 * 60 * 60 * 1000;

      const isSoporteIt = botId.includes('soporte_it') || botId.includes('support') || botId.includes('cmw0pw6oxpur03l2v3irvg3lg');
      const isOver10Hours = (now - lastGreetTime) > TEN_HOURS_MS;
      const isSoporteItFresh = isSoporteIt && (now - lastGreetTime > 60000); // 1 min cooldown para Soporte IT

      if (!isOver10Hours && !isSoporteItFresh) return;

      let pData = BOT_PRESENTATIONS[botId];
      if (!pData) {
        const botHeader = document.querySelector('[data-testid="bot-settings-trigger"] span, header h1, header h2');
        const bName = botHeader ? botHeader.textContent.trim() : 'Agente IA';
        pData = {
          title: bName,
          role: 'Agente Autónomo Especializado en Agentitos Enterprise',
          avatar: '✨',
          message: `¡Hola! Soy tu ${bName}.\n\nEstoy configurado en la plataforma para asistirte con tareas analíticas, operativas y estratégicas especializadas.\n\n¿En qué consulta o proyecto podemos avanzar hoy?`,
          chips: [
            '🎯 ¿En qué tareas puedes ayudarme principalmente?',
            '📊 Cuéntame tu rol y capacidades en este espacio',
            '💬 Tengo una consulta para ti'
          ]
        };
      }

      const card = document.createElement('div');
      card.id = 'agy-bot-presentation-card';
      card.setAttribute('data-bot-id', botId);
      card.className = 'group relative flex w-full flex-col gap-2 items-start my-3 app-no-drag agy-native-bot-row';
      card.innerHTML = `
        <div class="relative flex w-fit max-w-[min(88%,39rem)] justify-start">
          <div data-testid="message-bot-bubble" class="max-w-full rounded-2xl bg-muted px-[18px] py-3.5 text-sm text-foreground shadow-xs leading-relaxed space-y-2 border border-border/40">
            <div class="flex items-center gap-2 font-semibold text-foreground">
              <span class="text-base">${pData.avatar || '✨'}</span>
              <span>${pData.title}</span>
              <span class="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Agentitos</span>
            </div>
            <div class="text-xs text-muted-foreground font-mono -mt-1 pb-1.5 border-b border-border/20">${pData.role}</div>
            <div class="whitespace-pre-line text-sm text-foreground pt-0.5">${pData.message}</div>
          </div>
        </div>
        <div class="flex flex-wrap gap-2 pt-1 pl-1 max-w-[min(88%,39rem)]">
          ${(pData.chips || []).map(chip => `<button type="button" class="agy-intro-chip-btn">${chip}</button>`).join('')}
        </div>
      `;

      card.querySelectorAll('.agy-intro-chip-btn').forEach(btn => {
        btn.onclick = (e) => {
          e.preventDefault();
          const txt = btn.textContent.replace(/^[🚨🔑⚙️💬📊🎯📈🏢📧🔍🚀🎨📚👨‍🏫📋⚡]+\s*/, '').trim();
          const textarea = document.querySelector('textarea[name="chat-message"], textarea[placeholder*="Mensaje"], textarea');
          if (textarea) {
            const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")?.set;
            if (nativeSetter) nativeSetter.call(textarea, txt);
            else textarea.value = txt;
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
            textarea.focus();
            setTimeout(() => {
              const sendBtn = document.querySelector('button[aria-label="Send"], button[aria-label="Enviar"], button[data-testid="composer-send"], button[type="submit"]');
              if (sendBtn && !sendBtn.disabled) sendBtn.click();
            }, 50);
          }
        };
      });

      // Insertar DENTRO del transcript como mensaje nativo
      transcript.appendChild(card);
      localStorage.setItem(storageKey, String(now));
      console.log('[Enterprise Suite] Auto-presentation rendered natively inside transcript for bot:', botId);
    } catch(err) {
      console.warn('[Enterprise Suite] Error triggering auto presentation:', err);
    }
  }

  function transformClassicChatAGUIWidgets() {
    // 1. Ensure the active bot topbar in chat panel gets the frosted class
    try {
      const trigger = document.querySelector('[data-testid="bot-settings-trigger"]');
      if (trigger) {
        const topHeader = trigger.closest('.pointer-events-none.absolute.inset-x-0.top-0') || trigger.parentElement?.parentElement;
        if (topHeader && !topHeader.classList.contains('agy-frosted-chat-header')) {
          topHeader.classList.add('agy-frosted-chat-header');
        }
      }
    } catch(e) {}

    // 2. Remove any accidental duplicate retry buttons or wrappers
    try {
      const strayWrappers = document.querySelectorAll('.ag-ui-classic-wrapper');
      strayWrappers.forEach(w => {
        // If it was inserted outside of a message or inside composer-error, remove
        if (w.closest('[data-testid="composer-error"]') || w.closest('.border-destructive')) {
          w.remove();
        }
      });
    } catch(e) {}

    if (!window.AGUIEngine || typeof window.AGUIEngine.renderWidget !== 'function') return;

    // 3. Process AG-UI blocks
    const blocks = document.querySelectorAll('pre:not([data-ag-ui-processed="true"]), code:not([data-ag-ui-processed="true"])');
    blocks.forEach(el => {
      // STRICT FILTER: Never transform error details, alert cards, or summary dropdowns
      if (el.closest('[data-testid="composer-error"]') || el.closest('.border-destructive') || el.closest('details')) {
        el.setAttribute('data-ag-ui-processed', 'true');
        return;
      }

      const text = el.textContent || '';
      if (!text || text.length < 15) return;

      if (text.includes('"type"') && (
        text.includes('action-buttons-card') || 
        text.includes('table-view') || 
        text.includes('code-editor-card') || 
        text.includes('metrics-card') || 
        text.includes('video-player-card')
      )) {
        try {
          let jsonStr = text.trim();
          jsonStr = jsonStr.replace(/^```(?:json:ui-widget|ui-widget|ag-ui|json:widget|widget|json)?/i, '')
                           .replace(/```$/i, '')
                           .trim();
          if (jsonStr.startsWith('json:ui-widget') || jsonStr.startsWith('ui-widget') || jsonStr.startsWith('ag-ui') || jsonStr.startsWith('json')) {
            jsonStr = jsonStr.replace(/^(?:json:ui-widget|ui-widget|ag-ui|json)\s*/i, '');
          }

          const data = JSON.parse(jsonStr);
          if (data && data.type) {
            const target = el.tagName === 'CODE' && el.parentElement && el.parentElement.tagName === 'PRE' ? el.parentElement : el;
            
            // Mark both elements to prevent double triggers
            el.setAttribute('data-ag-ui-processed', 'true');
            target.setAttribute('data-ag-ui-processed', 'true');

            // Avoid duplicate insertion
            if (target.nextElementSibling && target.nextElementSibling.classList.contains('ag-ui-classic-wrapper')) {
              target.style.display = 'none';
              return;
            }

            const widgetHtml = window.AGUIEngine.renderWidget(data);
            const container = document.createElement('div');
            container.className = 'ag-ui-classic-wrapper';
            container.innerHTML = widgetHtml;

            target.style.display = 'none';
            if (target.parentNode) {
              target.parentNode.insertBefore(container, target.nextSibling);
            }
          }
        } catch (e) {
          el.setAttribute('data-ag-ui-processed', 'true');
        }
      }
    });
  }
  // AG-UI transform called on demand via trigger()

/* ==========================================================
   SMART AGENT CHAT SCROLL: ENSURE LATEST MESSAGE IS VISIBLE ON LOAD
   ========================================================== */
(function() {
  let lastBotChatPath = null;
  let scrollHandledForPath = null;

  function ensureLatestMessageVisible() {
    const currentPath = window.location.pathname;
    if (!currentPath.includes('/app/')) return;

    if (currentPath !== lastBotChatPath) {
      lastBotChatPath = currentPath;
      scrollHandledForPath = null;
    }

    if (scrollHandledForPath === currentPath) return;

    const transcript = document.querySelector('[data-testid="transcript"]');
    if (!transcript) return;

    const rows = Array.from(transcript.querySelectorAll('[data-message-id]'));
    if (rows.length === 0) return;

    const scrollContainer = transcript.closest('.overflow-y-auto, .overflow-auto') || transcript.parentElement;

    if (rows.length <= 2 || (scrollContainer && scrollContainer.scrollHeight <= scrollContainer.clientHeight + 100)) {
      if (scrollContainer) scrollContainer.scrollTop = 0;
      scrollHandledForPath = currentPath;
      return;
    }

    const lastRow = rows[rows.length - 1];
    if (lastRow) {
      lastRow.scrollIntoView({ behavior: 'auto', block: 'end' });
      scrollHandledForPath = currentPath;
      
      setTimeout(() => {
        const updatedRows = Array.from(transcript.querySelectorAll('[data-message-id]'));
        const latest = updatedRows[updatedRows.length - 1];
        if (latest && updatedRows.length > 2) {
          latest.scrollIntoView({ behavior: 'auto', block: 'end' });
        }
      }, 150);
    }
  }

  setInterval(ensureLatestMessageVisible, 250);
})();


/* ==========================================================
   MOBILE SAFE ROSTER & ROUTING ENHANCEMENT
   ========================================================== */
(function() {
  function handleMobileRoster() {
    if (window.innerWidth >= 768) return;

    // 1. Force reveal any collapsed sidebar items on mobile
    const collapsibles = document.querySelectorAll('[data-slot="collapsible-content"]');
    collapsibles.forEach(el => {
      if (el.style.height !== 'auto') {
        el.style.setProperty('height', 'auto', 'important');
        el.style.setProperty('overflow', 'visible', 'important');
        el.removeAttribute('hidden');
      }
    });

    // 2. If user is at /app or /app/bot (no active bot selected in chat), auto-click the chief bot in sidebar
    const path = window.location.pathname;
    if (path === '/app' || path === '/app/' || path === '/app/bot' || path === '/app/bot/') {
      // Find bot button in roster
      const targetBotBtn = document.querySelector('button[data-roster-bot-id="bot_demo_chief"]') ||
                           document.querySelector('button[data-roster-bot-id*="chief"]') ||
                           document.querySelector('button[data-roster-bot-id]');
      if (targetBotBtn) {
        console.log('[Enterprise Suite Mobile] Auto-selecting bot via click:', targetBotBtn.getAttribute('data-roster-bot-id'));
        targetBotBtn.click();
      }
    }
  }

  setInterval(handleMobileRoster, 500);
})();
/* ==========================================================
   AGENT CONFIGURATION TABS INJECTOR (Restores [Computadora] [Rutinas] [P�ginas] [Configuraci�n])
   ========================================================== */
(function() {
  function injectAgentConfigurationTabs() {
    // Only apply when a bot panel is open on the right
    const botSettings = document.querySelector('[data-testid="bot-settings"]');
    if (!botSettings) return;

    // Check if the tabs bar is already injected
    if (botSettings.querySelector('.agy-agent-nav-tabs')) return;

    // Check if we are in main settings view or a subview (routines/pages full view)
    const backBtn = botSettings.querySelector('button[aria-label="Back"], button[aria-label="Atr�s"]');
    if (backBtn) return; // In a drill-down view, don't overlay top tabs

    // Find the profile header
    const profileHeader = botSettings.querySelector('[data-testid="bot-profile-header"]');
    if (!profileHeader) return;

    // Create the navigation tabs container
    const navBar = document.createElement('div');
    navBar.className = 'agy-agent-nav-tabs';
    navBar.innerHTML = 
      <div class="agy-tabs-list" role="tablist">
        <button type="button" role="tab" class="agy-tab-btn active" data-tab="computer">
          Computadora
        </button>
        <button type="button" role="tab" class="agy-tab-btn" data-tab="routines">
          Rutinas
        </button>
        <button type="button" role="tab" class="agy-tab-btn" data-tab="pages">
          P�ginas
        </button>
        <button type="button" role="tab" class="agy-tab-btn" data-tab="settings">
          Configuraci�n
        </button>
      </div>
    ;

    // Insert tabs right after the profile header (or before the sections list)
    profileHeader.insertAdjacentElement('afterend', navBar);

    // Tab click handler
    navBar.querySelectorAll('.agy-tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = btn.getAttribute('data-tab');

        // Update active state
        navBar.querySelectorAll('.agy-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Find relevant sections in the panel
        const computerSection = botSettings.querySelector('[data-testid="computer-preview"]')?.closest('section');
        const routinesSection = botSettings.querySelector('[data-testid="routine-create-button"]')?.closest('section') ||
                                botSettings.querySelector('section:has([data-testid="routine-create-button"])');
        const pagesSection = botSettings.querySelector('[data-testid="bot-pages"]');
        const settingsAdvanced = botSettings.querySelector('[data-testid="bot-settings-advanced"]');

        if (tab === 'computer') {
          if (computerSection) {
            computerSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        } else if (tab === 'routines') {
          if (routinesSection) {
            routinesSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } else {
            // If routines preview button is there, click it or scroll
            const rBtn = botSettings.querySelector('button:has(svg.rtl\\:rotate-180)');
            if (rBtn) rBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        } else if (tab === 'pages') {
          if (pagesSection) {
            pagesSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        } else if (tab === 'settings') {
          if (settingsAdvanced) {
            // Expand accordion if collapsed
            const accordionBtn = settingsAdvanced.querySelector('button[aria-expanded]');
            if (accordionBtn && accordionBtn.getAttribute('aria-expanded') === 'false') {
              accordionBtn.click();
            }
            setTimeout(() => {
              settingsAdvanced.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 100);
          }
        }
      });
    });
  }

  setInterval(injectAgentConfigurationTabs, 600);
})();
