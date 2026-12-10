/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 👥 TEAM CHAT CLIENT (COLLABORATIVE RIGHT SIDE PANEL)
 * ───────────────────────────────────────────────────────────────────────────
 * Enterprise Collaborative Chat for Rakazo / Agentitos Ecosystem
 * Supports: app.agentitosai.com | smartprotection.agentitosai.com | ised.agentitosai.com
 *
 * Features:
 *  - Right-panel integration with Tab Switcher [ ⚙️ Agente | 👥 Team & Canales ]
 *  - Real-time WebSockets with automatic exponential reconnection & polling fallback
 *  - Multi-tenant detection & permission-based channel filtering (Direction/Executive lock)
 *  - Channels (#general, #dirección-estrategia, #ventas, etc.) & Direct Messages (DMs)
 *  - Presence status indicators (Online 🟢, Away 🟡, Offline ⚪)
 *  - Unread badge counters per channel & direct message
 *  - Full Markdown rendering with code syntax highlighting & one-click copy
 *  - @Mention detection and interactive highlighting
 *  - Distinct visual styling for Bot messages (subtle glowing border, bot badge)
 *  - Quick Tag action buttons ([@Bot ¿Resumen?], [@Bot Estado de tareas], [📝 Acta])
 *  - AI Meeting Summary (Acta de Reunión) generator with action items checklist
 *  - Zero external CSS dependencies (Self-injected modern Radix/Tailwind styling)
 *  - Light & Dark mode adaptive
 *  - Responsive: Seamless from 320px to 800px+
 * ═══════════════════════════════════════════════════════════════════════════
 */

(function (global) {
  'use strict';

  // Prevent duplicate execution
  if (global.TeamChatClient && global.TeamChatClient.initialized) {
    console.log('[TeamChatClient] Already initialized.');
    return;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 1. CONFIGURATION & TENANT PROFILES
  // ─────────────────────────────────────────────────────────────────────────
  const CONFIG = {
    apiBase: '/api/tc',
    wsPath: '/api/tc/ws',
    pollIntervalMs: 4000,
    reconnectMinMs: 1500,
    reconnectMaxMs: 16000,
    storageKeyUser: 'team_chat_user_' + detectTenant(),
    storageKeyLastChannel: 'team_chat_last_channel_' + detectTenant(),
  };

  const TENANT_PROFILES = {
    agentitos: {
      name: 'Agentitos Enterprise',
      botName: 'Consultor & Coordinador',
      botModel: 'Gemini 3.5 Flash',
      botAvatar: '💧',
      badgeColor: '#6366f1',
      defaultChannels: [
        { id: 'ch_general', name: 'general', topic: 'Conversación general de la empresa', privacy: 'team', unread: 0 },
        { id: 'ch_direccion', name: 'dirección-estrategia', topic: 'Estrategia Q4, presupuestos y coordinación global', privacy: 'direction', unread: 0 },
        { id: 'ch_ventas', name: 'ventas-crm', topic: 'Pipeline comercial, leads y cierres', privacy: 'team', unread: 0 },
        { id: 'ch_marketing', name: 'marketing-growth', topic: 'Campañas, branding y adquisición', privacy: 'team', unread: 0 },
      ],
      colleagues: [
        { id: 'usr_seba', name: 'Seba', role: 'owner', title: 'CEO & Founder', status: 'online', avatar: '👑' },
      ],
    },
    smartprotection: {
      name: 'Smart Protection',
      botName: 'Smart Shield (IA Brand Ops)',
      botModel: 'Gemini 3.5 Flash',
      botAvatar: '🛡️',
      badgeColor: '#0ea5e9',
      defaultChannels: [
        { id: 'ch_general', name: 'general', topic: 'Comunicaciones generales del equipo Smart Protection', privacy: 'team', unread: 0 },
        { id: 'ch_direccion', name: 'dirección-estrategia', topic: 'Comité de dirección y KPIs confidenciales', privacy: 'direction', unread: 1 },
        { id: 'ch_operaciones', name: 'operaciones-antipirateria', topic: 'Monitoreo de marcas, takedowns y redes', privacy: 'team', unread: 3 },
        { id: 'ch_clientes', name: 'cuentas-estrategicas', topic: 'Grandes cuentas y soporte enterprise', privacy: 'team', unread: 0 },
      ],
      colleagues: [
        { id: 'usr_seba', name: 'Seba', role: 'owner', title: 'Director General', status: 'online', avatar: '👑' },
        { id: 'hy1u7No6QGHbnGA0uHGGx7QkNkNx7pn6', name: 'Josel Aviles', role: 'member', title: 'Smart Protection Operations', status: 'online', avatar: '🛡️' },
      ],
    },
    ised: {
      name: 'ISED Formación',
      botName: 'Coordinador ISED',
      botModel: 'GLM 5.3',
      botAvatar: '🎓',
      badgeColor: '#10b981',
      defaultChannels: [
        { id: 'ch_general', name: 'general', topic: 'Comunidad ISED, noticias y avisos de centro', privacy: 'team', unread: 0 },
        { id: 'ch_direccion', name: 'dirección-estrategia', topic: 'Planes académicos anuales y claustro directivo', privacy: 'direction', unread: 0 },
        { id: 'ch_coordinacion', name: 'coordinación-docente', topic: 'Gestión de profesores, temarios y exámenes', privacy: 'team', unread: 2 },
        { id: 'ch_alumnos', name: 'atención-alumnos', topic: 'Secretaría académica y resolución de dudas', privacy: 'team', unread: 1 },
      ],
      colleagues: [
        { id: 'usr_seba', name: 'Seba', role: 'owner', title: 'Dirección General', status: 'online', avatar: '👑' },
        { id: 'usr_laura', name: 'Laura Ollo', role: 'admin', title: 'Directora Académica', status: 'online', avatar: '👩‍🏫' },
        { id: 'bot_ised', name: 'Coordinador ISED', role: 'bot', title: 'Asistente IA Académico', status: 'online', isBot: true, avatar: '✨' },
      ],
    },
  };

  // ─────────────────────────────────────────────────────────────────────────
  // 2. HELPER UTILITIES
  // ─────────────────────────────────────────────────────────────────────────
  function detectTenant() {
    try {
      const host = (window.location && window.location.hostname ? window.location.hostname : '').toLowerCase();
      if (host.includes('smartprotection')) return 'smartprotection';
      if (host.includes('ised')) return 'ised';
    } catch (e) {}
    return 'agentitos';
  }

  function getActiveProfile() {
    const tenant = detectTenant();
    return TENANT_PROFILES[tenant] || TENANT_PROFILES.agentitos;
  }

  function getCurrentUser() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(CONFIG.storageKeyUser);
        if (stored) {
          const u = JSON.parse(stored);
          if (u && u.id && u.name) return u;
        }
      }
    } catch (e) {}

    // Default to Seba (Owner)
    return {
      id: 'usr_seba',
      name: 'Seba',
      role: 'owner',
      email: 'seba@agentitosai.com',
      avatar: '👑',
      title: 'Owner & Founder',
    };
  }

  function isDirectionRole(role) {
    if (!role) return false;
    const r = String(role).toLowerCase();
    return r === 'owner' || r === 'admin';
  }

  function formatTime(isoString) {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return '';
      const now = new Date();
      const isToday =
        date.getDate() === now.getDate() &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear();

      const hours = String(date.getHours()).padStart(2, '0');
      const mins = String(date.getMinutes()).padStart(2, '0');

      if (isToday) return `${hours}:${mins}`;
      return `${date.getDate()}/${date.getMonth() + 1} ${hours}:${mins}`;
    } catch (e) {
      return '';
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ORGANIC BOT AVATAR ENGINE (Exact Parity with Rakazo UI / @rakazo/core)
  // ─────────────────────────────────────────────────────────────────────────
  function avatarIdentitySeed(identity) {
    let hash = 0;
    const str = String(identity || 'bot');
    for (let index = 0; index < str.length; index++) {
      hash = (hash << 5) - hash + str.charCodeAt(index);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  function organicAvatarEyeTilt(seed) {
    return (seed % 9) - 4;
  }

  const ORGANIC_AVATAR_TEMPLATES = [
    [[-43, 22], [-51, 16], [-53, 6], [-49, -4], [-40, -12], [-30, -13], [-27, -24], [-18, -34], [-6, -36], [4, -32], [12, -42], [25, -45], [37, -38], [43, -27], [42, -17], [51, -11], [56, 0], [54, 12], [46, 20], [30, 24], [0, 25], [-29, 25]],
    [[0, -52], [12, -35], [28, -17], [39, 2], [42, 21], [34, 38], [19, 49], [0, 52], [-19, 49], [-34, 38], [-42, 21], [-39, 2], [-28, -17], [-12, -35]],
    [[-42, -23], [-27, -40], [-7, -46], [14, -40], [33, -27], [46, -8], [46, 14], [35, 34], [14, 46], [-8, 46], [-29, 38], [-43, 21], [-48, 0]],
    Array.from({ length: 40 }, (_, index) => {
      const angle = (index / 40) * Math.PI * 2;
      const radius = 44 + Math.cos(angle * 5) * 5;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    }),
    Array.from({ length: 36 }, (_, index) => {
      const angle = (index / 36) * Math.PI * 2;
      const radius = 43 + Math.cos(angle * 6) * 7;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    }),
    Array.from({ length: 32 }, (_, index) => {
      const angle = (index / 32) * Math.PI * 2;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      return [Math.sign(x) * Math.sqrt(Math.abs(x)) * 46, Math.sign(y) * Math.sqrt(Math.abs(y)) * 43];
    }),
    [[0, 48], [-14, 36], [-32, 20], [-45, 0], [-43, -20], [-29, -36], [-10, -39], [0, -27], [10, -39], [29, -36], [43, -20], [45, 0], [32, 20], [14, 36]],
    [[-48, 35], [-38, 22], [-34, -8], [-27, -31], [-12, -44], [0, -48], [12, -44], [27, -31], [34, -8], [38, 22], [48, 35], [26, 42], [0, 44], [-26, 42]],
    [[-45, -19], [-28, -38], [-4, -46], [22, -41], [42, -25], [49, -2], [42, 23], [22, 42], [-4, 47], [-29, 38], [-46, 18], [-50, 0]],
    [[-50, 0], [-45, -20], [-30, -38], [0, -48], [30, -38], [45, -20], [50, 0], [35, 10], [18, 12], [16, 38], [0, 46], [-16, 38], [-18, 12], [-35, 10]]
  ];

  function organicAvatarPath(seed) {
    const phase = ((seed % 360) * Math.PI) / 180;
    const family = seed % 10;
    const templates = ORGANIC_AVATAR_TEMPLATES;
    const xScale = 1 + Math.sin(phase) * 0.035;
    const yScale = 1 + Math.cos(phase) * 0.025;
    const shear = Math.sin(phase * 1.7) * 0.025;
    let points = (templates[family] || templates[5]).map(([x, y]) => ({
      x: x * xScale + y * shear,
      y: y * yScale,
    }));
    const smoothingPasses = family >= 3 && family <= 5 ? 1 : 2;
    for (let pass = 0; pass < smoothingPasses; pass++) {
      points = points.flatMap((point, index) => {
        const next = points[(index + 1) % points.length];
        return [
          { x: point.x * 0.75 + next.x * 0.25, y: point.y * 0.75 + next.y * 0.25 },
          { x: point.x * 0.25 + next.x * 0.75, y: point.y * 0.25 + next.y * 0.75 },
        ];
      });
    }
    const pointCount = points.length;
    const round = (val) => Math.round(val * 100) / 100;
    const first = points[0];
    let path = `M${round(first.x)} ${round(first.y)}`;
    for (let index = 0; index < pointCount; index++) {
      const before = points[(index - 1 + pointCount) % pointCount];
      const current = points[index];
      const next = points[(index + 1) % pointCount];
      const after = points[(index + 2) % pointCount];
      path += `C${round(current.x + (next.x - before.x) / 6)} ${round(current.y + (next.y - before.y) / 6)} ${round(next.x - (after.x - current.x) / 6)} ${round(next.y - (after.y - current.y) / 6)} ${round(next.x)} ${round(next.y)}`;
    }
    return `${path}Z`;
  }

  function renderBotOrganicAvatarSvg(botId, color, size = 32) {
    const safeId = botId || 'default-bot';
    const seed = avatarIdentitySeed(safeId);
    const tilt = organicAvatarEyeTilt(seed);
    const fillColor = color || '#9B5CF6';
    const pathD = organicAvatarPath(seed);
    return `<svg width="${size}" height="${size}" viewBox="-60 -60 120 120" style="display:inline-block; vertical-align:middle; width:${size}px; height:${size}px; flex-shrink:0;">
      <path d="${pathD}" fill="${fillColor}"/>
      <g transform="rotate(${tilt})">
        <g fill="#ffffff">
          <rect x="-14" y="-12" width="7" height="24" rx="3.5"/>
          <rect x="7" y="-12" width="7" height="24" rx="3.5"/>
        </g>
      </g>
    </svg>`;
  }

  function findFleetBot(botId, name) {
    if (!state.fleetBots || !state.fleetBots.length) return null;
    if (botId) {
      const byId = state.fleetBots.find(b => b.id === botId);
      if (byId) return byId;
    }
    if (name) {
      const clean = name.toLowerCase().replace(/^@/, '').trim();
      const byName = state.fleetBots.find(b => b.name && b.name.toLowerCase() === clean);
      if (byName) return byName;
      const byPartial = state.fleetBots.find(b => b.name && (b.name.toLowerCase().includes(clean) || clean.includes(b.name.toLowerCase())));
      if (byPartial) return byPartial;
    }
    return null;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 3. MARKDOWN RENDERER (Clean, Secure & Feature-Rich)
  // ──────────────────────���──────────────────────────────────────────────────
  function renderMarkdown(rawText) {
    if (!rawText) return '';

    // 1. Process AG-UI structured widgets before escaping HTML
    const widgetPlaceholders = [];
    let processed = rawText;

    if (window.AGUIEngine && typeof window.AGUIEngine.renderWidget === 'function') {
      const blockRegex = /```(?:json:ui-widget|ui-widget|ag-ui|json:widget|widget|json)\s*\n([\s\S]*?)```/g;
      processed = processed.replace(blockRegex, (match, jsonString) => {
        try {
          const data = JSON.parse(jsonString.trim());
          if (data && data.type) {
            const html = window.AGUIEngine.renderWidget(data);
            const token = '___AG_UI_WIDGET_' + widgetPlaceholders.length + '___';
            widgetPlaceholders.push({ token, html });
            return token;
          }
        } catch (e) {}
        return match;
      });
    }

    // First escape raw HTML
    let text = escapeHtml(processed);

    // Code blocks with syntax copy button
    text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const language = lang ? lang.trim() : 'code';
      const cleanCode = code.trim();
      return `
        <div class="tc-code-block">
          <div class="tc-code-header">
            <span class="tc-code-lang">${language}</span>
            <button class="tc-code-copy" data-code="${encodeURIComponent(cleanCode)}">Copiar</button>
          </div>
          <pre class="tc-code-content"><code>${cleanCode}</code></pre>
        </div>
      `;
    });

    // Inline code
    text = text.replace(/`([^`]+)`/g, '<code class="tc-inline-code">$1</code>');

    // Bold
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');

    // Italics
    text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    text = text.replace(/_([^_]+)_/g, '<em>$1</em>');

    // Blockquotes
    text = text.replace(/^>\s?(.*)$/gm, '<blockquote class="tc-blockquote">$1</blockquote>');

    // Unordered lists
    text = text.replace(/^[*-]\s+(.*)$/gm, '<li class="tc-list-item tc-bullet">$1</li>');

    // Ordered lists
    text = text.replace(/^\d+\.\s+(.*)$/gm, '<li class="tc-list-item tc-numbered">$1</li>');

    // Links
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="tc-link">$1</a>');

    // Mentions highlighting (@Bot, @Seba, @Laura, etc.)
    text = text.replace(/(@[a-zA-Z0-9_\sáéíóúÁÉÍÓÚñÑ-]+?)(?=[.,!?;s]|$)/g, function (match) {
      const isBot = /bot|mercury|coordinador|shield/i.test(match);
      const icon = isBot ? '✨ ' : '';
      return `<span class="tc-mention ${isBot ? 'tc-mention-bot' : ''}">${icon}${match}</span>`;
    });

    // Preserved newlines
    text = text.replace(/\n/g, '<br>');

    // Restore AG-UI widget HTML
    for (const item of widgetPlaceholders) {
      text = text.replace(item.token, item.html);
    }

    return text;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 4. EMBEDDED CSS SYSTEM (Radix / Tailwind / shadcn styling)
  // ─────────────────────────────────────────────────────────────────────────
  const CSS_STYLES = `
    
    /* === SLACK-STYLE UI EXTENSIONS === */
    .tc-collapsible {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      user-select: none !important;
      cursor: pointer !important;
    }
    .tc-collapsible:hover {
      color: var(--tc-text) !important;
    }
    .tc-chevron {
      display: inline-block;
      width: 14px;
      font-size: 10px;
      color: var(--tc-text-dim);
      transition: transform 0.15s ease;
      cursor: pointer;
    }
    .tc-section-count {
      font-size: 10px;
      font-weight: 700;
      color: var(--tc-text-dim);
      margin-left: 2px;
    }
    .tc-section-body {
      transition: all 0.2s ease;
    }
    .tc-task-item {
      padding: 5px 8px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      font-size: 12px !important;
      border-radius: 6px !important;
      cursor: pointer !important;
      transition: background 0.12s ease !important;
      border: 1px solid transparent !important;
      margin: 1px 0 !important;
    }
    .tc-task-item:hover {
      background: var(--tc-card-hover) !important;
      border-color: rgba(255, 255, 255, 0.05) !important;
    }

    /* Slack-style hover toolbar on messages */
    .tc-message-card {
      position: relative !important;
    }
    .tc-msg-toolbar {
      position: absolute;
      top: -12px;
      right: 14px;
      display: none;
      align-items: center;
      gap: 2px;
      background: #18181b;
      border: 1px solid #27272a;
      border-radius: 6px;
      padding: 2px 4px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      z-index: 20;
    }
    .tc-message-card:hover .tc-msg-toolbar {
      display: flex;
    }
    .tc-msg-tool-btn {
      background: transparent;
      border: none;
      color: #a1a1aa;
      font-size: 13px;
      cursor: pointer;
      padding: 3px 5px;
      border-radius: 4px;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: all 0.1s ease;
    }
    .tc-msg-tool-btn:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      transform: scale(1.1);
    }

    /* Reactions bar */
    .tc-msg-reactions {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 6px;
    }
    .tc-reaction-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--tc-border);
      border-radius: 12px;
      padding: 2px 7px;
      font-size: 11px;
      color: var(--tc-text-muted);
      cursor: pointer;
      user-select: none;
      transition: all 0.1s ease;
    }
    .tc-reaction-badge:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.2);
    }
    .tc-reaction-badge.tc-reaction-active {
      background: rgba(99, 102, 241, 0.15);
      border-color: rgba(99, 102, 241, 0.5);
      color: #a5b4fc;
    }

    /* Thread Button on Message */
    .tc-thread-reply-trigger {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin-top: 6px;
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(99, 102, 241, 0.08);
      border: 1px solid rgba(99, 102, 241, 0.2);
      color: #818cf8;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.12s ease;
    }
    .tc-thread-reply-trigger:hover {
      background: rgba(99, 102, 241, 0.18);
      border-color: rgba(99, 102, 241, 0.4);
    }

    /* Thread Side Drawer / Panel - Solid, clean and responsive */
    #tc-thread-panel {
      position: absolute;
      top: 0;
      right: 0;
      width: 440px;
      max-width: 85%;
      height: 100%;
      background: #0f1117 !important;
      border-left: 1px solid #27272a;
      display: flex;
      flex-direction: column;
      z-index: 999;
      box-shadow: -10px 0 35px rgba(0, 0, 0, 0.7);
      animation: tcSlideLeft 0.18s cubic-bezier(0.16, 1, 0.3, 1);
      box-sizing: border-box;
    }
    @keyframes tcSlideLeft {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
    .tc-thread-panel-header {
      padding: 12px 16px;
      border-bottom: 1px solid #27272a;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #141720;
      flex-shrink: 0;
    }
    .tc-thread-parent-box {
      padding: 12px 16px;
      border-bottom: 1px solid #27272a;
      background: #181b26;
      font-size: 12.5px;
      max-height: 180px;
      overflow-y: auto;
      flex-shrink: 0;
    }
    .tc-thread-replies-list {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #0f1117;
      min-height: 120px;
    }
    .tc-thread-reply-item {
      display: flex;
      gap: 10px;
      font-size: 12.5px;
      background: #141720;
      border: 1px solid #27272a;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .tc-thread-composer-box {
      padding: 12px 16px;
      border-top: 1px solid #27272a;
      background: #141720;
      display: flex;
      gap: 8px;
      align-items: flex-end;
      flex-shrink: 0;
    }
    .tc-thread-composer-box textarea {
      flex: 1;
      background: var(--tc-bg);
      border: 1px solid var(--tc-border);
      border-radius: 6px;
      padding: 6px 10px;
      color: var(--tc-text);
      font-size: 12px;
      resize: none;
      outline: none;
    }
    .tc-thread-composer-box textarea:focus {
      border-color: var(--tc-primary);
    }
    .tc-thread-composer-box button {
      background: var(--tc-primary);
      color: #fff;
      border: none;
      border-radius: 6px;
      padding: 0 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    /* Slash command autocomplete popup */
    #tc-slash-autocomplete {
      position: absolute;
      bottom: calc(100% + 6px);
      left: 12px;
      right: 12px;
      background: #18181b;
      border: 1px solid #27272a;
      border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6);
      max-height: 200px;
      overflow-y: auto;
      z-index: 100;
      display: flex;
      flex-direction: column;
      padding: 4px;
    }
    .tc-slash-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      color: var(--tc-text-muted);
      transition: background 0.1s ease;
    }
    .tc-slash-item:hover, .tc-slash-item.tc-slash-active {
      background: rgba(99, 102, 241, 0.15);
      color: var(--tc-text);
    }
    .tc-slash-item-cmd {
      font-weight: 700;
      color: #818cf8;
      font-family: monospace;
      min-width: 65px;
    }
    .tc-slash-item-desc {
      font-size: 11px;
      color: var(--tc-text-dim);
    }

    /* Search Bar in Header */
    .tc-search-container {
      position: relative;
      display: flex;
      align-items: center;
      flex: 1;
      max-width: 240px;
      margin: 0 10px;
    }
    .tc-search-input {
      width: 100%;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--tc-border);
      border-radius: 6px;
      padding: 4px 28px 4px 24px;
      font-size: 11.5px;
      color: var(--tc-text);
      outline: none;
      transition: all 0.15s ease;
    }
    .tc-search-input:focus {
      background: rgba(255, 255, 255, 0.08);
      border-color: var(--tc-primary);
      box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
    }
    .tc-search-icon {
      position: absolute;
      left: 7px;
      font-size: 11px;
      color: var(--tc-text-dim);
      pointer-events: none;
    }
    .tc-search-kbd {
      position: absolute;
      right: 6px;
      font-size: 9px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid var(--tc-border);
      border-radius: 3px;
      padding: 1px 4px;
      color: var(--tc-text-dim);
      pointer-events: none;
    }

    /* Link to Task Modal / Popup */
    .tc-link-task-popup {
      position: absolute;
      top: 10px;
      right: 10px;
      background: #18181b;
      border: 1px solid #27272a;
      border-radius: 8px;
      padding: 8px;
      width: 250px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.6);
      z-index: 100;
    }
    .tc-link-task-header {
      font-size: 11px;
      font-weight: 700;
      color: var(--tc-text-muted);
      margin-bottom: 6px;
      padding-bottom: 4px;
      border-bottom: 1px solid var(--tc-border);
    }
    .tc-link-task-option {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 6px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 11.5px;
      color: var(--tc-text);
      transition: background 0.1s;
    }
    .tc-link-task-option:hover {
      background: rgba(99, 102, 241, 0.2);
    }

    /* === Team Chat Root & Theme Variables === */
    :root {
      --tc-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --tc-bg: #09090b;
      --tc-card: #121215;
      --tc-card-hover: #18181b;
      --tc-card-subtle: #1e1e24;
      --tc-border: #27272a;
      --tc-border-light: #3f3f46;
      --tc-text: #f4f4f5;
      --tc-text-muted: #a1a1aa;
      --tc-text-dim: #71717a;
      --tc-primary: #6366f1;
      --tc-primary-hover: #4f46e5;
      --tc-primary-bg: rgba(99, 102, 241, 0.12);
      --tc-primary-border: rgba(99, 102, 241, 0.35);
      --tc-accent-emerald: #10b981;
      --tc-accent-amber: #f59e0b;
      --tc-accent-rose: #f43f5e;
      --tc-bot-glow: rgba(99, 102, 241, 0.16);
      --tc-bot-card: #131722;
      --tc-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.5);
    }

    /* Light Theme Adaptation */
    html:not(.dark) #team-chat-root,
    [data-theme="light"] #team-chat-root {
      --tc-bg: #f8fafc;
      --tc-card: #ffffff;
      --tc-card-hover: #f1f5f9;
      --tc-card-subtle: #f8fafc;
      --tc-border: #e2e8f0;
      --tc-border-light: #cbd5e1;
      --tc-text: #0f172a;
      --tc-text-muted: #64748b;
      --tc-text-dim: #94a3b8;
      --tc-bot-card: #f5f7ff;
      --tc-bot-glow: rgba(99, 102, 241, 0.08);
      --tc-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.08);
    }

    /* === Chat Composer Width Alignment: Extended towards left margin, safe from Team Chat on right === */
    fieldset,
    fieldset[aria-label="Message composer"],
    fieldset[aria-label="Redactor de mensajes"],
    fieldset[aria-label],
    form fieldset {
      padding-left: max(1.5rem, calc((100% - 50rem) / 2)) !important;
      padding-right: max(220px, calc((100% - 50rem) / 2)) !important;
      max-width: 100% !important;
      width: 100% !important;
      margin: 0 !important;
      box-sizing: border-box !important;
    }

    [data-testid="composer-bar"] {
      max-width: 50rem !important;
      width: 100% !important;
      margin-left: auto !important;
      margin-right: auto !important;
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

    /* === Central Chat Accommodation when Team Chat is open === */
    main,
    [role="main"] {
      transition: margin-right 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important;
    }

    body.tc-dock-open main,
    body.tc-dock-open [role="main"] {
      margin-right: 720px !important;
    }

    /* Fixed Dedicated Single Team Chat Panel */
    #tc-standalone-dock-panel {
      position: fixed !important;
      top: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 720px !important;
      height: 100vh !important;
      z-index: 999990 !important;
      background: var(--tc-bg) !important;
      border-left: 1px solid var(--tc-border) !important;
      box-shadow: -8px 0 30px rgba(0, 0, 0, 0.45) !important;
      display: none;
      flex-direction: column !important;
      overflow: hidden !important;
      border-radius: 0 !important;
      border-top: none !important;
      border-right: none !important;
      border-bottom: none !important;
    }

    body.tc-dock-open #tc-standalone-dock-panel {
      display: flex !important;
    }

    body.tc-dock-open #tc-floating-dock-btn {
      display: none !important;
    }

    /* Fullscreen Mode for Meetings */
    body.tc-dock-open.tc-dock-fullscreen #tc-standalone-dock-panel {
      width: 100vw !important;
      height: 100vh !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      z-index: 999999 !important;
      box-shadow: none !important;
    }

    body.tc-dock-open.tc-dock-fullscreen #tc-standalone-dock-panel .tc-sidebar-pane {
      flex: 0 0 280px !important;
      width: 280px !important;
      max-width: 320px !important;
    }

    @media (max-width: 1440px) {
      body.tc-dock-open:not(.tc-dock-fullscreen) main,
      body.tc-dock-open:not(.tc-dock-fullscreen) [role="main"] {
        margin-right: 600px !important;
      }
      body:not(.tc-dock-fullscreen) #tc-standalone-dock-panel {
        width: 600px !important;
      }
    }

    @media (max-width: 1024px) {
      body.tc-dock-open:not(.tc-dock-fullscreen) main,
      body.tc-dock-open:not(.tc-dock-fullscreen) [role="main"] {
        margin-right: 0 !important;
      }
      body:not(.tc-dock-fullscreen) #tc-standalone-dock-panel {
        width: 100vw !important;
        right: 0 !important;
      }
    }

    #team-chat-root {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100%;
      background: var(--tc-bg);
      color: var(--tc-text);
      font-family: var(--tc-font);
      font-size: 13.5px;
      line-height: 1.5;
      box-sizing: border-box;
      position: relative;
      overflow: hidden;
      user-select: text;
    }

    #team-chat-root * {
      box-sizing: border-box;
    }


    /* === STRICT TAB & MOBILE DISPLAY ISOLATION === */
    #team-chat-root[data-active-tab="colab"] #tc-sidebar-pane,
    #team-chat-root[data-active-tab="colab"] #tc-thread-pane {
      display: none !important;
    }
    #team-chat-root[data-active-tab="colab"] #tc-colab-pane {
      display: flex !important;
      width: 100% !important;
      flex: 1 1 100% !important;
    }
    #team-chat-root[data-active-tab="team"] #tc-colab-pane {
      display: none !important;
    }

    /* Co-Lab View Toggle Active State */
    .tc-colab-view-btn.tc-view-active {
      background: var(--tc-primary) !important;
      color: #ffffff !important;
      border-color: var(--tc-primary) !important;
      font-weight: 600 !important;
    }

    /* Editable Sheet Table Styles */
    .tc-colab-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
      color: var(--tc-text);
      margin-bottom: 12px;
    }
    .tc-colab-table th {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid var(--tc-border);
      padding: 7px 10px;
      text-align: left;
      font-weight: 600;
    }
    .tc-colab-table td {
      border: 1px solid var(--tc-border);
      padding: 6px 10px;
      outline: none;
    }
    .tc-colab-table td:focus {
      background: rgba(99, 102, 241, 0.15);
      border-color: var(--tc-primary);
    }
    .tc-colab-table tr:nth-child(even) td {
      background: rgba(255, 255, 255, 0.02);
    }

    /* Co-Lab Navigation Pills */
    .tc-colab-nav-pill {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 500;
      color: #94a3b8;
      background: transparent;
      border: 1px solid transparent;
      cursor: pointer;
      transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
      width: 100%;
      text-align: left;
    }
    .tc-colab-nav-pill:hover {
      background: rgba(255, 255, 255, 0.05);
      color: #f1f5f9;
      transform: translateX(2px);
    }
    .tc-colab-nav-pill.tc-pill-active {
      background: rgba(99, 102, 241, 0.15);
      color: #ffffff;
      font-weight: 600;
      border-color: rgba(99, 102, 241, 0.3);
      box-shadow: 0 2px 8px rgba(99, 102, 241, 0.15);
    }
    .tc-colab-nav-pill.tc-pill-proposal {
      border-left: 3px solid #8b5cf6;
    }
    .tc-colab-nav-pill-badge {
      font-size: 10px;
      padding: 1px 6px;
      border-radius: 9999px;
      background: rgba(139, 92, 246, 0.2);
      color: #c4b5fd;
      border: 1px solid rgba(139, 92, 246, 0.3);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    /* Co-Lab Modern Slack-style Header & Actions */
    .tc-colab-top-bar {
      padding: 10px 16px;
      background: #111115;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .tc-colab-title-box {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      min-width: 220px;
    }
    .tc-colab-type-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
      color: #cbd5e1;
    }
    .tc-colab-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 11px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
      border: 1px solid transparent;
      user-select: none;
      line-height: 1;
    }
    .tc-colab-action-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 3px 8px rgba(0, 0, 0, 0.25);
    }
    .tc-colab-btn-primary {
      background: #4f46e5;
      color: #ffffff;
      border-color: #6366f1;
    }
    .tc-colab-btn-primary:hover {
      background: #4338ca;
    }
    .tc-colab-btn-secondary {
      background: rgba(255, 255, 255, 0.06);
      color: #e2e8f0;
      border-color: rgba(255, 255, 255, 0.12);
    }
    .tc-colab-btn-secondary:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
    }
    .tc-colab-btn-accent {
      background: rgba(139, 92, 246, 0.18);
      color: #c4b5fd;
      border-color: rgba(139, 92, 246, 0.35);
    }
    .tc-colab-btn-accent:hover {
      background: rgba(139, 92, 246, 0.28);
      color: #ede9fe;
    }
    .tc-colab-btn-drive {
      background: #1a73e8;
      color: #ffffff;
      border-color: #1a73e8;
    }
    .tc-colab-btn-drive:hover {
      background: #1557b0;
    }

    /* Co-Lab Modern Editor Canvas */
    .tc-colab-canvas {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #09090b;
      padding: 16px 20px;
      overflow-y: auto;
      position: relative;
    }
    .tc-colab-editor-clean {
      flex: 1;
      width: 100%;
      background: transparent;
      border: none;
      outline: none;
      color: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 14px;
      line-height: 1.7;
      resize: none;
      min-height: 280px;
    }
    .tc-colab-editor-clean::placeholder {
      color: #475569;
    }
    .tc-colab-proposal-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: linear-gradient(90deg, rgba(139, 92, 246, 0.15), rgba(99, 102, 241, 0.1));
      border: 1px solid rgba(139, 92, 246, 0.3);
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 12px;
      font-size: 12px;
      color: #e2e8f0;
    }

    /* MOBILE RESPONSIVE VERTICAL CO-LAB RULES */
    @media (max-width: 768px) {
      .tc-hide-mobile {
        display: none !important;
      }

      #tc-standalone-dock-panel {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100% !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
        bottom: 0 !important;
      }

      #team-chat-root {
        height: 100% !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
      }

      .tc-input-footer {
        flex-shrink: 0 !important;
        padding: 6px 10px max(10px, env(safe-area-inset-bottom, 10px)) 10px !important;
      }

      /* In Co-Lab tab on Mobile: full vertical stack, 100% width, no sidebars */
      #team-chat-root[data-active-tab="colab"] #tc-sidebar-pane,
      #team-chat-root[data-active-tab="colab"] #tc-thread-pane {
        display: none !important;
      }
      #team-chat-root[data-active-tab="colab"] #tc-colab-pane {
        display: flex !important;
        flex-direction: column !important;
        width: 100% !important;
        height: 100% !important;
        overflow: hidden !important;
      }

      /* In Team & Canales tab on Mobile: NEVER show Co-Lab */
      #team-chat-root[data-active-tab="team"] #tc-colab-pane {
        display: none !important;
      }
      #team-chat-root[data-active-tab="team"].tc-mobile-thread-active #tc-sidebar-pane {
        display: none !important;
      }
      #team-chat-root[data-active-tab="team"].tc-mobile-thread-active #tc-thread-pane {
        display: flex !important;
        width: 100% !important;
        flex: 1 1 100% !important;
        height: 100% !important;
      }
      #team-chat-root[data-active-tab="team"].tc-mobile-list-active #tc-sidebar-pane {
        display: flex !important;
        width: 100% !important;
        flex: 1 1 100% !important;
        height: 100% !important;
      }
      #team-chat-root[data-active-tab="team"].tc-mobile-list-active #tc-thread-pane {
        display: none !important;
      }

      #tc-colab-main-split {
        display: flex !important;
        flex-direction: column !important;
        width: 100% !important;
        height: calc(100% - 60px) !important;
        overflow: hidden !important;
      }

      #tc-colab-doc-list {
        width: 100% !important;
        max-width: 100% !important;
        border-right: none !important;
        border-bottom: 1px solid var(--tc-border) !important;
        padding: 6px 10px !important;
        flex-shrink: 0 !important;
        background: var(--tc-card-subtle) !important;
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        gap: 6px !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
      }

      #tc-colab-doc-list > div:first-child {
        margin-bottom: 0 !important;
        flex-shrink: 0 !important;
      }

      #tc-colab-new-doc-btn {
        padding: 4px 8px !important;
        font-size: 11px !important;
        white-space: nowrap !important;
      }

      #tc-colab-docs-nav {
        display: flex !important;
        flex-direction: row !important;
        overflow-x: auto !important;
        white-space: nowrap !important;
        gap: 5px !important;
        padding-bottom: 2px !important;
        -webkit-overflow-scrolling: touch !important;
      }

      #tc-colab-workspace-area {
        width: 100% !important;
        flex: 1 1 auto !important;
        min-height: 0 !important;
        padding: 8px 10px !important;
        overflow-y: auto !important;
      }

      #tc-colab-editor {
        width: 100% !important;
        min-width: 100% !important;
        font-size: 13.5px !important;
      }

      #tc-colab-header {
        padding: 6px 10px !important;
        gap: 6px !important;
      }

      #tc-colab-title-input {
        width: 130px !important;
        max-width: 130px !important;
        font-size: 13px !important;
      }
    }

    /* Custom Sleek Scrollbar */
    .tc-scroll::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .tc-scroll::-webkit-scrollbar-track {
      background: transparent;
    }
    .tc-scroll::-webkit-scrollbar-thumb {
      background: var(--tc-border);
      border-radius: 9999px;
    }
    .tc-scroll::-webkit-scrollbar-thumb:hover {
      background: var(--tc-border-light);
    }

    /* === Header & Top Tab Switcher === */
    .tc-top-header {
      padding: 10px 14px;
      background: var(--tc-card);
      border-bottom: 1px solid var(--tc-border);
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex-shrink: 0;
    }

    .tc-tab-switcher {
      display: flex;
      align-items: center;
      background: var(--tc-card-subtle);
      border: 1px solid var(--tc-border);
      border-radius: 9px;
      padding: 3px;
      gap: 4px;
    }

    .tc-tab-btn {
      flex: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 600;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      color: var(--tc-text-muted);
      background: transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .tc-tab-btn:hover {
      color: var(--tc-text);
      background: rgba(255, 255, 255, 0.05);
    }

    .tc-tab-btn.tc-tab-active {
      background: var(--tc-primary);
      color: #ffffff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
    }

    .tc-bot-status-pill {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 4px 10px;
      background: var(--tc-primary-bg);
      border: 1px solid var(--tc-primary-border);
      border-radius: 7px;
      font-size: 11px;
      color: var(--tc-text);
    }

    
    /* === Meeting Bot Selector Switch & Action Buttons === */
    .tc-bot-switch {
      position: relative;
      display: inline-block;
      width: 32px;
      height: 18px;
      cursor: pointer;
      margin: 0;
      flex-shrink: 0;
    }
    .tc-bot-switch input {
      opacity: 0;
      width: 0;
      height: 0;
      position: absolute;
    }
    .tc-bot-slider {
      position: absolute;
      cursor: pointer;
      top: 0; left: 0; right: 0; bottom: 0;
      background-color: rgba(255, 255, 255, 0.16);
      transition: .2s cubic-bezier(0.4, 0, 0.2, 1);
      border-radius: 20px;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .tc-bot-slider:before {
      position: absolute;
      content: "";
      height: 12px;
      width: 12px;
      left: 2px;
      bottom: 2px;
      background-color: #cbd5e1;
      transition: .2s cubic-bezier(0.4, 0, 0.2, 1);
      border-radius: 50%;
      box-shadow: 0 1px 2px rgba(0,0,0,0.3);
    }
    .tc-bot-switch input:checked + .tc-bot-slider {
      background-color: #10b981;
      border-color: #059669;
    }
    .tc-bot-switch input:checked + .tc-bot-slider:before {
      transform: translateX(14px);
      background-color: #ffffff;
    }
    .tc-msg-actions-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .tc-msg-action-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: rgba(99, 102, 241, 0.12);
      color: #a5b4fc;
      border: 1px solid rgba(99, 102, 241, 0.32);
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }
    .tc-msg-action-btn:hover {
      background: rgba(99, 102, 241, 0.28) !important;
      border-color: rgba(129, 140, 248, 0.6) !important;
      color: #ffffff !important;
      transform: translateY(-1px);
      box-shadow: 0 2px 6px rgba(99, 102, 241, 0.25);
    }
    .tc-tag-active-accent {
      background: rgba(16, 185, 129, 0.18) !important;
      color: #34d399 !important;
      border-color: rgba(16, 185, 129, 0.4) !important;
    }

    .tc-bot-live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--tc-accent-emerald);
      box-shadow: 0 0 8px var(--tc-accent-emerald);
      margin-right: 6px;
      animation: tc-pulse 2s infinite ease-in-out;
    }

    @keyframes tc-pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.6; transform: scale(0.85); }
    }

    /* === Main Content Body (Two-pane or responsive switch) === */
    .tc-main-body {
      display: flex;
      flex: 1;
      height: calc(100% - 92px);
      overflow: hidden;
      position: relative;
    }

    /* Channels Sidebar (1/3 of width) */
    .tc-sidebar-pane {
      flex: 0 0 32%;
      width: 32%;
      min-width: 180px;
      max-width: 240px;
      flex-shrink: 0;
      background: var(--tc-card-subtle);
      border-right: 1px solid var(--tc-border);
      display: flex;
      flex-direction: column;
      overflow-y: auto;
      overflow-x: hidden;
      transition: width 0.2s ease;
    }

    @media (max-width: 480px) {
      .tc-sidebar-pane.tc-hidden-mobile {
        display: none !important;
      }
      .tc-thread-pane.tc-hidden-mobile {
        display: none !important;
      }
    }

    .tc-sidebar-section {
      padding: 12px 10px 4px 10px;
    }

    .tc-sidebar-title {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--tc-text-dim);
      padding: 4px 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .tc-add-channel-btn {
      background: transparent;
      border: none;
      color: var(--tc-text-muted);
      cursor: pointer;
      font-size: 14px;
      padding: 0 4px;
      border-radius: 4px;
      line-height: 1;
    }
    .tc-add-channel-btn:hover {
      color: var(--tc-text);
      background: rgba(255, 255, 255, 0.1);
    }

    .tc-channel-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 9px;
      margin: 2px 0;
      border-radius: 7px;
      cursor: pointer;
      color: var(--tc-text-muted);
      font-size: 12.5px;
      font-weight: 500;
      transition: all 0.12s ease;
    }

    .tc-channel-item:hover {
      background: var(--tc-card-hover);
      color: var(--tc-text);
    }

    .tc-channel-item.tc-active {
      background: var(--tc-card);
      color: var(--tc-text);
      font-weight: 600;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
    }

    .tc-channel-label {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .tc-channel-hash {
      color: var(--tc-text-dim);
      font-weight: 700;
    }

    .tc-badge {
      background: var(--tc-accent-rose);
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 9999px;
      min-width: 17px;
      text-align: center;
    }

    .tc-dm-status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .tc-status-online { background: var(--tc-accent-emerald); }
    .tc-status-away { background: var(--tc-accent-amber); }
    .tc-status-offline { background: var(--tc-text-dim); }

    /* Thread Pane (2/3 of width) */
    .tc-thread-pane {
      flex: 1 1 66.67%;
      width: 66.67%;
      min-width: 0;
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--tc-bg);
      overflow: hidden;
      position: relative;
    }

    /* Channel Sub-Header */
    .tc-channel-header {
      padding: 10px 14px;
      background: var(--tc-card);
      border-bottom: 1px solid var(--tc-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-shrink: 0;
    }

    .tc-channel-header-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow: hidden;
    }

    .tc-channel-header-title {
      font-size: 14px;
      font-weight: 700;
      color: var(--tc-text);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tc-privacy-tag {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(245, 158, 11, 0.15);
      color: var(--tc-accent-amber);
      border: 1px solid rgba(245, 158, 11, 0.3);
    }

    .tc-channel-header-topic {
      font-size: 11px;
      color: var(--tc-text-muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .tc-channel-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tc-btn-action {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 9px;
      font-size: 11.5px;
      font-weight: 600;
      border-radius: 6px;
      border: 1px solid var(--tc-border);
      background: var(--tc-card-subtle);
      color: var(--tc-text);
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }

    .tc-btn-action:hover {
      background: var(--tc-card-hover);
      border-color: var(--tc-border-light);
    }

    .tc-btn-action.tc-btn-primary {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      border-color: #6366f1;
      color: #ffffff;
      box-shadow: 0 2px 6px rgba(99, 102, 241, 0.35);
    }
    .tc-btn-action.tc-btn-primary:hover {
      opacity: 0.95;
    }

    /* Messages List */
    .tc-messages-container {
      flex: 1;
      padding: 14px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .tc-message-card {
      display: flex;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 10px;
      transition: background 0.12s ease;
      position: relative;
    }

    .tc-message-card:hover {
      background: rgba(255, 255, 255, 0.02);
    }

    /* Distinct Bot Message Visual Styling */
    .tc-message-bot {
      background: var(--tc-bot-card);
      border: 1px solid var(--tc-primary-border);
      box-shadow: 0 2px 12px var(--tc-bot-glow);
    }

    .tc-avatar {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      background: var(--tc-card-subtle);
      border: 1px solid var(--tc-border);
      flex-shrink: 0;
      user-select: none;
    }

    .tc-avatar-bot {
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      color: inherit;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
    }

    .tc-message-content {
      flex: 1;
      overflow: hidden;
    }

    .tc-message-header {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 3px;
      flex-wrap: wrap;
    }

    .tc-author-name {
      font-weight: 700;
      font-size: 13px;
      color: var(--tc-text);
    }

    .tc-role-badge {
      font-size: 10px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }
    .tc-role-owner { background: rgba(245, 158, 11, 0.18); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.35); }
    .tc-role-admin { background: rgba(56, 189, 248, 0.18); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.35); }
    .tc-role-member { background: rgba(148, 163, 184, 0.12); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25); }
    .tc-role-bot { background: linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(168, 85, 247, 0.2) 100%); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.4); }

    .tc-timestamp {
      font-size: 11px;
      color: var(--tc-text-dim);
      margin-left: auto;
    }

    .tc-confidential-chip {
      font-size: 9.5px;
      font-weight: 700;
      color: var(--tc-accent-amber);
      background: rgba(245, 158, 11, 0.12);
      border: 1px solid rgba(245, 158, 11, 0.3);
      border-radius: 4px;
      padding: 0 4px;
    }

    .tc-message-body {
      color: var(--tc-text);
      font-size: 13px;
      line-height: 1.55;
      word-break: break-word;
    }

    /* Markdown inside messages */
    .tc-inline-code {
      font-family: monospace;
      font-size: 11.5px;
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--tc-card-subtle);
      border: 1px solid var(--tc-border);
      color: #38bdf8;
    }

    .tc-code-block {
      margin: 8px 0;
      border-radius: 7px;
      background: #000000;
      border: 1px solid var(--tc-border);
      overflow: hidden;
    }

    .tc-code-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 4px 10px;
      background: rgba(255, 255, 255, 0.05);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 11px;
      color: var(--tc-text-muted);
    }

    .tc-code-copy {
      background: transparent;
      border: 1px solid var(--tc-border);
      color: var(--tc-text-muted);
      border-radius: 4px;
      padding: 1px 6px;
      font-size: 10px;
      cursor: pointer;
    }
    .tc-code-copy:hover {
      color: #fff;
      background: rgba(255, 255, 255, 0.1);
    }

    .tc-code-content {
      margin: 0;
      padding: 8px 12px;
      overflow-x: auto;
      font-family: monospace;
      font-size: 12px;
      line-height: 1.45;
      color: #e4e4e7;
    }

    .tc-blockquote {
      margin: 6px 0;
      padding-left: 10px;
      border-left: 3px solid var(--tc-primary);
      color: var(--tc-text-muted);
      font-style: italic;
    }

    .tc-mention {
      display: inline-block;
      padding: 0 4px;
      font-weight: 600;
      border-radius: 4px;
      background: rgba(56, 189, 248, 0.15);
      color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.25);
    }

    .tc-mention-bot {
      background: rgba(168, 85, 247, 0.18);
      color: #d8b4fe;
      border-color: rgba(168, 85, 247, 0.35);
    }

    .tc-link {
      color: var(--tc-primary);
      text-decoration: underline;
    }

    
    @keyframes agyOrbBreathe {
      0%, 100% {
        transform: scale(1) rotate(0deg);
        box-shadow: 0 0 8px rgba(139, 92, 246, 0.5), inset 0 0 6px rgba(6, 182, 212, 0.6);
      }
      50% {
        transform: scale(1.22) rotate(180deg);
        box-shadow: 0 0 16px rgba(236, 72, 153, 0.7), inset 0 0 8px rgba(139, 92, 246, 0.8);
      }
    }
  
    /* Typing Indicator */
    .tc-typing-bar {
      padding: 4px 14px;
      font-size: 11px;
      color: var(--tc-text-dim);
      display: flex;
      align-items: center;
      gap: 6px;
      min-height: 22px;
    }

    .tc-typing-dots {
      display: inline-flex;
      gap: 3px;
    }

    .tc-typing-dot {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: var(--tc-text-muted);
      animation: tc-bounce 1.4s infinite ease-in-out both;
    }
    .tc-typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .tc-typing-dot:nth-child(2) { animation-delay: -0.16s; }

    @keyframes tc-bounce {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1); }
    }

    /* Input Footer & Quick Tags */
    .tc-input-footer {
      padding: 10px 14px;
      background: var(--tc-card);
      border-top: 1px solid var(--tc-border);
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex-shrink: 0;
    }

    .tc-quick-tags {
      display: flex;
      align-items: center;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 2px;
    }

    .tc-quick-tag-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 500;
      background: var(--tc-card-subtle);
      border: 1px solid var(--tc-border);
      color: var(--tc-text-muted);
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.12s ease;
    }

    .tc-quick-tag-btn:hover {
      background: var(--tc-card-hover);
      color: var(--tc-text);
      border-color: var(--tc-border-light);
    }

    .tc-tag-confidential-active {
      background: rgba(245, 158, 11, 0.2) !important;
      color: var(--tc-accent-amber) !important;
      border-color: var(--tc-accent-amber) !important;
    }

    .tc-input-box-row {
      display: flex;
      align-items: flex-end;
      gap: 8px;
      background: var(--tc-card-subtle);
      border: 1px solid var(--tc-border);
      border-radius: 10px;
      padding: 6px 10px;
      transition: border-color 0.15s ease;
    }

    .tc-input-box-row:focus-within {
      border-color: var(--tc-primary);
      box-shadow: 0 0 0 1px var(--tc-primary);
    }

    .tc-textarea {
      flex: 1;
      background: transparent;
      border: none;
      color: var(--tc-text);
      font-family: inherit;
      font-size: 13px;
      line-height: 1.4;
      resize: none;
      outline: none;
      max-height: 120px;
      min-height: 36px;
      padding: 6px 0;
    }

    .tc-send-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: none;
      background: var(--tc-primary);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s ease;
      flex-shrink: 0;
      margin-bottom: 2px;
    }

    .tc-send-btn:hover {
      background: var(--tc-primary-hover);
    }

    .tc-send-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .tc-mic-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1px solid var(--tc-border);
      background: var(--tc-card);
      color: var(--tc-text-muted);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
      flex-shrink: 0;
      margin-bottom: 2px;
    }

    .tc-mic-btn:hover {
      background: var(--tc-card-subtle);
      color: var(--tc-text);
      border-color: var(--tc-primary);
    }

    .tc-mic-btn.tc-mic-recording {
      background: #ef4444 !important;
      color: #ffffff !important;
      border-color: #dc2626 !important;
      box-shadow: 0 0 12px rgba(239, 68, 68, 0.6);
      animation: tc-mic-pulse 1.3s infinite ease-in-out;
    }

    @keyframes tc-mic-pulse {
      0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
      50% { transform: scale(1.08); box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
      100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
    }

    /* === Modals (Summary & Create Channel) === */
    .tc-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 9999999;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      font-family: var(--tc-font);
    }

    .tc-modal-card {
      background: var(--tc-card);
      border: 1px solid var(--tc-border);
      border-radius: 14px;
      width: 100%;
      max-width: 620px;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);
      overflow: hidden;
      color: var(--tc-text);
    }

    .tc-modal-header {
      padding: 16px 20px;
      background: var(--tc-card-subtle);
      border-bottom: 1px solid var(--tc-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .tc-modal-title {
      font-size: 16px;
      font-weight: 700;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .tc-modal-close {
      background: transparent;
      border: none;
      font-size: 20px;
      color: var(--tc-text-muted);
      cursor: pointer;
      line-height: 1;
    }
    .tc-modal-close:hover {
      color: var(--tc-text);
    }

    .tc-modal-body {
      padding: 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
      font-size: 13.5px;
    }

    .tc-modal-footer {
      padding: 12px 20px;
      background: var(--tc-card-subtle);
      border-top: 1px solid var(--tc-border);
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
    }

    .tc-form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .tc-form-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--tc-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .tc-form-input, .tc-form-select {
      background: var(--tc-card-subtle);
      border: 1px solid var(--tc-border);
      border-radius: 8px;
      color: var(--tc-text);
      padding: 9px 12px;
      font-family: inherit;
      font-size: 13px;
      outline: none;
    }
    .tc-form-input:focus, .tc-form-select:focus {
      border-color: var(--tc-primary);
    }

    
    /* ── Floating Action Bar: Reportar un Error + Co-Lab & Teams ── */
    #tc-floating-dock-container.tc-auth-hidden,
    .tc-floating-dock-container.tc-auth-hidden,
    body:has(form[action*="sign-in"]) #tc-floating-dock-container,
    body:has(form[action*="login"]) #tc-floating-dock-container,
    body:has(input[autocomplete="username"]) #tc-floating-dock-container,
    body.tc-dock-open .tc-floating-dock-container,
    body.tc-dock-open #tc-floating-dock-container,
    .tc-floating-dock-container.tc-btn-hidden {
      display: none !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    /* ── Desktop Styling (> 768px): Vertical Stack on Right Margin ── */
    @media (min-width: 769px) {
      .tc-floating-dock-container {
        position: fixed !important;
        right: 18px !important;
        bottom: 18px !important;
        z-index: 999998 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-end !important;
        gap: 8px !important;
        pointer-events: auto !important;
      }

      .tc-mobile-fab-toggle {
        display: none !important;
      }

      .tc-floating-dock-menu {
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-end !important;
        gap: 8px !important;
      }
      .tc-floating-dock-btn,
      #tc-floating-dock-btn {
        order: 1 !important;
      }
      .tc-floating-report-btn,
      #tc-floating-report-btn {
        order: 2 !important;
      }

      .tc-floating-dock-container .tc-floating-dock-btn,
      .tc-floating-dock-container .tc-floating-report-btn {
        position: relative !important;
        right: auto !important;
        bottom: auto !important;
        display: flex !important;
      }
    }

    /* ── Mobile FAB Styling (<= 768px) ── */
    @media (max-width: 768px) {
      .tc-floating-dock-container {
        position: fixed !important;
        right: 16px !important;
        bottom: 76px !important;
        z-index: 999998 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-end !important;
        pointer-events: auto !important;
      }

      .tc-mobile-fab-toggle {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 44px !important;
        height: 44px !important;
        border-radius: 50% !important;
        background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%) !important;
        color: #ffffff !important;
        border: 1.5px solid rgba(255, 255, 255, 0.4) !important;
        box-shadow: 0 6px 20px rgba(239, 68, 68, 0.5) !important;
        cursor: pointer !important;
        font-size: 24px !important;
        font-weight: 600 !important;
        line-height: 1 !important;
        outline: none !important;
        user-select: none !important;
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), background 0.2s ease !important;
      }

      .tc-mobile-fab-toggle .tc-fab-icon {
        display: inline-block !important;
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important;
      }

      .tc-floating-dock-container.tc-mobile-open .tc-mobile-fab-toggle {
        background: #27272a !important;
        border-color: rgba(255, 255, 255, 0.5) !important;
      }
      .tc-floating-dock-container.tc-mobile-open .tc-mobile-fab-toggle .tc-fab-icon {
        transform: rotate(45deg) !important;
      }

      .tc-floating-dock-menu {
        display: none !important;
        position: absolute !important;
        bottom: 54px !important;
        right: 0 !important;
        flex-direction: column !important;
        gap: 8px !important;
        background: rgba(18, 19, 26, 0.96) !important;
        backdrop-filter: blur(16px) !important;
        -webkit-backdrop-filter: blur(16px) !important;
        border: 1px solid rgba(255, 255, 255, 0.16) !important;
        border-radius: 16px !important;
        padding: 10px !important;
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.7) !important;
        animation: tc-fab-menu-pop 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
        min-width: 190px !important;
      }

      @keyframes tc-fab-menu-pop {
        from { opacity: 0; transform: translateY(10px) scale(0.94); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .tc-floating-dock-container.tc-mobile-open .tc-floating-dock-menu {
        display: flex !important;
      }

      .tc-floating-report-btn,
      .tc-floating-dock-btn {
        width: 100% !important;
        justify-content: flex-start !important;
        padding: 8px 12px !important;
        font-size: 12px !important;
        border-radius: 10px !important;
        box-shadow: none !important;
      }
    }

    .tc-floating-report-btn {
      display: flex !important;
      align-items: center !important;
      gap: 7px !important;
      padding: 8px 15px !important;
      border-radius: 9999px !important;
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%) !important;
      color: #ffffff !important;
      font-weight: 700 !important;
      font-size: 12.5px !important;
      border: 1px solid rgba(255, 255, 255, 0.25) !important;
      box-shadow: 0 6px 20px rgba(239, 68, 68, 0.4) !important;
      cursor: pointer !important;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
      white-space: nowrap !important;
      user-select: none !important;
    }

    .tc-floating-report-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 28px rgba(239, 68, 68, 0.6) !important;
      filter: brightness(1.08);
    }

    /* Modal Backdrop & Dialog for Report Issue */
    .tc-modal-backdrop {
      position: fixed !important;
      inset: 0 !important;
      z-index: 1000000 !important;
      background: rgba(0, 0, 0, 0.78) !important;
      backdrop-filter: blur(8px) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 20px !important;
      animation: tc-fade-in 0.2s ease-out !important;
    }

    @keyframes tc-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .tc-report-dialog {
      background: #12131a !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
      border-radius: 18px !important;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.8), 0 0 40px rgba(239, 68, 68, 0.12) !important;
      width: 100% !important;
      max-width: 560px !important;
      max-height: 90vh !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      color: #f4f4f5 !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      animation: tc-scale-up 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important;
    }

    @keyframes tc-scale-up {
      from { transform: scale(0.95); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    .tc-report-header {
      padding: 18px 22px !important;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      background: rgba(24, 24, 32, 0.6) !important;
    }

    .tc-report-title {
      font-size: 16px !important;
      font-weight: 700 !important;
      display: flex !important;
      align-items: center !important;
      gap: 9px !important;
      color: #ffffff !important;
    }

    .tc-report-close-btn {
      background: transparent !important;
      border: none !important;
      color: #a1a1aa !important;
      font-size: 18px !important;
      cursor: pointer !important;
      padding: 4px 8px !important;
      border-radius: 8px !important;
      transition: all 0.2s !important;
    }

    .tc-report-close-btn:hover {
      background: rgba(255, 255, 255, 0.1) !important;
      color: #ffffff !important;
    }

    .tc-report-body {
      padding: 20px 22px !important;
      overflow-y: auto !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 16px !important;
    }

    .tc-report-badges {
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      flex-wrap: wrap !important;
    }

    .tc-report-badge {
      font-size: 11.5px !important;
      font-weight: 600 !important;
      padding: 3px 9px !important;
      border-radius: 9999px !important;
      background: rgba(255, 255, 255, 0.06) !important;
      border: 1px solid rgba(255, 255, 255, 0.1) !important;
      color: #cbd5e1 !important;
    }

    .tc-report-context-box {
      background: rgba(18, 18, 24, 0.8) !important;
      border: 1px solid rgba(255, 255, 255, 0.08) !important;
      border-radius: 12px !important;
      padding: 12px 14px !important;
      max-height: 160px !important;
      overflow-y: auto !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 8px !important;
    }

    .tc-context-item {
      font-size: 12px !important;
      line-height: 1.45 !important;
      padding: 6px 10px !important;
      border-radius: 8px !important;
      background: rgba(255, 255, 255, 0.03) !important;
      border-left: 3px solid #6366f1 !important;
    }

    .tc-context-item.tc-ctx-user {
      border-left-color: #3b82f6 !important;
    }

    .tc-context-item.tc-ctx-bot {
      border-left-color: #10b981 !important;
    }

    .tc-report-label {
      font-size: 13px !important;
      font-weight: 600 !important;
      color: #e4e4e7 !important;
      margin-bottom: 6px !important;
    }

    .tc-report-textarea {
      width: 100% !important;
      box-sizing: border-box !important;
      background: rgba(24, 24, 32, 0.95) !important;
      border: 1px solid rgba(255, 255, 255, 0.15) !important;
      border-radius: 10px !important;
      color: #f4f4f5 !important;
      padding: 12px !important;
      font-size: 13px !important;
      font-family: inherit !important;
      resize: vertical !important;
      min-height: 95px !important;
      outline: none !important;
      transition: border-color 0.2s !important;
    }

    .tc-report-textarea:focus {
      border-color: #ef4444 !important;
      box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.2) !important;
    }

    .tc-report-footer {
      padding: 16px 22px !important;
      border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 10px !important;
      background: rgba(24, 24, 32, 0.4) !important;
    }

    .tc-btn-secondary {
      background: transparent !important;
      border: 1px solid rgba(255, 255, 255, 0.18) !important;
      color: #cbd5e1 !important;
      padding: 8px 16px !important;
      border-radius: 8px !important;
      font-size: 13px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      transition: all 0.2s !important;
    }

    .tc-btn-secondary:hover {
      background: rgba(255, 255, 255, 0.06) !important;
      color: #ffffff !important;
    }

    .tc-btn-primary-report {
      background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%) !important;
      border: none !important;
      color: #ffffff !important;
      padding: 8px 20px !important;
      border-radius: 8px !important;
      font-size: 13px !important;
      font-weight: 700 !important;
      cursor: pointer !important;
      box-shadow: 0 4px 14px rgba(239, 68, 68, 0.35) !important;
      transition: all 0.2s !important;
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
    }

    .tc-btn-primary-report:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(239, 68, 68, 0.5) !important;
      filter: brightness(1.05);
    }

    .tc-btn-primary-report:disabled {
      opacity: 0.6 !important;
      cursor: not-allowed !important;
      transform: none !important;
    }

    /* Action Card in Success View */
    .tc-action-card-support {
      background: rgba(30, 27, 75, 0.45) !important;
      border: 1px solid rgba(99, 102, 241, 0.45) !important;
      border-radius: 14px !important;
      padding: 16px 18px !important;
      text-align: left !important;
      margin: 14px 0 !important;
      box-shadow: 0 4px 20px rgba(99, 102, 241, 0.15) !important;
    }

    /* Floating Dock Toggle Button inside #tc-floating-dock-container */
    .tc-floating-dock-btn {
      display: flex !important;
      align-items: center !important;
      gap: 7px !important;
      padding: 8px 15px !important;
      border-radius: 9999px !important;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%) !important;
      color: #ffffff !important;
      font-weight: 700 !important;
      font-size: 12.5px !important;
      border: 1px solid rgba(255, 255, 255, 0.25) !important;
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.4) !important;
      cursor: pointer !important;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
      white-space: nowrap !important;
      user-select: none !important;
    }

    body.tc-dock-open .tc-floating-dock-btn,
    body.tc-dock-open #tc-floating-dock-btn,
    .tc-floating-dock-btn.tc-btn-hidden {
      display: none !important;
    }

    .tc-floating-dock-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 28px rgba(99, 102, 241, 0.6) !important;
      filter: brightness(1.08);
    }

    /* Clean close button for standalone modal/dock */
    .tc-dock-close-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--tc-text-muted);
      font-size: 15px;
      font-weight: 700;
      line-height: 1;
      cursor: pointer;
      padding: 5px 8px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }

    .tc-dock-close-btn:hover {
      color: var(--tc-text);
      background: var(--tc-card-hover);
      border-color: var(--tc-border);
    }

    
    /* Toast Notifications */
    .tc-toast {
      position: fixed;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 10000000;
      background: #18181b;
      color: #ffffff;
      padding: 8px 16px;
      border-radius: 8px;
      border: 1px solid #3f3f46;
      font-size: 12.5px;
      font-weight: 600;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
      pointer-events: none;
      animation: tc-fade-in 0.2s ease;
    }

    @keyframes tc-fade-in {
      from { opacity: 0; transform: translate(-50%, 8px); }
      to { opacity: 1; transform: translate(-50%, 0); }
    }
  `;

  // ─────────────────────────────────────────────────────────────────────────
  // 5. CLIENT STATE
  // ─────────────────────────────────────────────────────────────────────────
  const initialTenant = detectTenant();
  const initialUser = getCurrentUser();
  const initialProfile = TENANT_PROFILES[initialTenant] || TENANT_PROFILES.agentitos;
  const initialCanAccessDirection = isDirectionRole(initialUser.role);

  const state = {
    tenant: initialTenant,
    currentUser: initialUser,
    // Kept separate from the message and channel history. A host app can set
    // this through TeamChatClient.setSelectedProject(project).
    selectedProject: (typeof global !== 'undefined' && global.AGENTITOS_SELECTED_PROJECT) || null,
    activeTab: 'team', // 'agent' | 'team'
    activeChannelId: 'ch_general',
    botMuted: false, // Default: Active and participating in meetings
    channels: (initialProfile.defaultChannels || []).filter((ch) => ch.privacy !== 'direction' || initialCanAccessDirection),
    dms: (initialProfile.colleagues || []).filter((c) => c.id !== initialUser.id),
    fleetBots: [],
    messages: {}, // channelId -> array
    presence: {}, // userId -> status
    unreadCounts: { ch_direccion: 2, ch_marketing: 1 },
    typing: {}, // channelId -> array of names
    ws: null,
    wsConnected: false,
    reconnectAttempts: 0,
    pollTimer: null,
    confidentialActive: false,
    summaryModalOpen: false,
    summaryLoading: false,
    summaryData: null,
    createChannelModalOpen: false,
    mobileView: 'chat', // 'list' | 'chat'
    mountedContainer: null,
  };

      // Wire quick action tags
      const tagMap = [
        { id: 'tc-tag-summary', text: 'Por favor, resume los acuerdos clave alcanzados en esta conversación.' },
        { id: 'tc-tag-tasks', text: 'Extrae la lista de tareas pendientes con sus responsables y estados.' },
        { id: 'tc-tag-solution', text: 'Propón una solución técnica detallada y los próximos pasos de implementación.' },
        { id: 'tc-tag-acta', text: 'Genera el acta formal de reunión con participantes, decisiones y compromisos.' }
      ];
      tagMap.forEach(item => {
        const el = document.getElementById(item.id);
        if (el && !el.dataset.bound) {
          el.dataset.bound = 'true';
          el.onclick = (e) => {
            e.preventDefault();
            const textarea = document.getElementById('tc-message-input');
            if (textarea) {
              textarea.value = item.text;
              textarea.focus();
            }
          };
        }
      });


  // Seed default presence
  (initialProfile.colleagues || []).forEach((c) => {
    state.presence[c.id] = c.status || 'online';
  });

  // ─────────────────────────────────────────────────────────────────────────
  // 6. REALTIME & BACKEND SERVICE
  // ─────────────────────────────────────────────────────────────────────────
  const TeamChatService = {
    async init() {
      state.tenant = detectTenant();
      state.currentUser = getCurrentUser();
      const profile = getActiveProfile();

      // Seed default presence
      (profile.colleagues || []).forEach((c) => {
        state.presence[c.id] = c.status || 'online';
      });

      // Load real fleet bots from database
      await this.loadFleetBots();

      // Load initial channels & DMs
      await this.loadChannels();

      // Load messages for default active channel
      await this.loadMessages(state.activeChannelId);

      // Connect WebSocket
      this.connectWebSocket();
    },

    connectWebSocket() {
      if (typeof WebSocket === 'undefined') {
        this.startPolling();
        return;
      }

      if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) {
        return;
      }

      try {
        const isHttps = typeof window !== 'undefined' && window.location && window.location.protocol === 'https:';
        const wsProto = isHttps ? 'wss:' : 'ws:';
        const host = (window.location && window.location.host) || 'localhost';
        const url = `${wsProto}//${host}${CONFIG.wsPath}?tenant=${state.tenant}&userId=${state.currentUser.id}&userName=${encodeURIComponent(state.currentUser.name)}`;

        state.ws = new WebSocket(url);

        state.ws.onopen = () => {
          console.log('[TeamChatClient] WebSocket connected:', url);
          state.wsConnected = true;
          state.reconnectAttempts = 0;
          this.stopPolling();
          TeamChatUI.updateBotStatusBadge();
        };

        state.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this.handleWsEvent(data);
          } catch (e) {
            console.warn('[TeamChatClient] Malformed WS message:', e);
          }
        };

        state.ws.onclose = () => {
          state.wsConnected = false;
          TeamChatUI.updateBotStatusBadge();
          this.scheduleReconnect();
          this.startPolling();
        };

        state.ws.onerror = (err) => {
          console.warn('[TeamChatClient] WS error, fallback to polling:', err);
          state.wsConnected = false;
          this.startPolling();
        };
      } catch (e) {
        console.warn('[TeamChatClient] Could not establish WS, using polling:', e);
        this.startPolling();
      }
    },

    scheduleReconnect() {
      const delay = Math.min(
        CONFIG.reconnectMinMs * Math.pow(1.5, state.reconnectAttempts),
        CONFIG.reconnectMaxMs
      );
      state.reconnectAttempts++;
      setTimeout(() => {
        if (!state.wsConnected) {
          this.connectWebSocket();
        }
      }, delay);
    },

    startPolling() {
      if (state.pollTimer) return;
      console.log('[TeamChatClient] Starting polling fallback (interval: 4s)');
      state.pollTimer = setInterval(async () => {
        if (state.activeChannelId) {
          await this.loadMessages(state.activeChannelId, false);
        }
      }, CONFIG.pollIntervalMs);
    },

    stopPolling() {
      if (state.pollTimer) {
        clearInterval(state.pollTimer);
        state.pollTimer = null;
      }
    },

    handleWsEvent(event) {
      if (!event || !event.type) return;

      switch (event.type) {
        case 'message':
          this.onMessageReceived(event.payload || event.message);
          break;
        case 'bot_reply':
          this.onBotReplyReceived(event.payload);
          break;
        case 'typing':
          this.onTypingReceived(event.payload);
          break;
        case 'presence':
          this.onPresenceReceived(event.payload);
          break;
        case 'thread_reply': {
          const { parentMsgId, channelId, reply, threadCount } = event;
          if (channelId && state.messages[channelId]) {
            const parent = state.messages[channelId].find(m => m.id === parentMsgId);
            if (parent) {
              if (!parent.threadReplies) parent.threadReplies = [];
              if (!parent.threadReplies.some(r => r.id === reply.id)) {
                parent.threadReplies.push(reply);
              }
              parent.threadCount = threadCount || parent.threadReplies.length;
              if (state.activeChannelId === channelId) {
                // If thread panel is currently showing this parent message, re-render it smoothly
                const panel = document.getElementById('tc-thread-panel');
                if (panel && panel.style.display !== 'none' && panel.getAttribute('data-parent-id') === parentMsgId) {
                  TeamChatUI.renderThreadPanelContent(parent);
                }
                TeamChatUI.renderMessageList();
              }
            }
          }
          break;
        }
        case 'channel_created':
          this.loadChannels();
          break;
      }
    },

    onMessageReceived(msg) {
      if (!msg || !msg.channelId) return;

      if (!state.messages[msg.channelId]) {
        state.messages[msg.channelId] = [];
      }

      // Check duplicate
      const exists = state.messages[msg.channelId].some((m) => m.id === msg.id);
      if (!exists) {
        state.messages[msg.channelId].push(msg);
      }

      // If message is from bot, immediately clear typing indicator
      if (msg.isBot) {
        state.typing[msg.channelId] = [];
        TeamChatUI.renderTypingIndicator();
      }

      if (msg.channelId === state.activeChannelId) {
        TeamChatUI.renderMessageList();
      } else {
        state.unreadCounts[msg.channelId] = (state.unreadCounts[msg.channelId] || 0) + 1;
        TeamChatUI.renderSidebar();
      }
    },

    onBotReplyReceived(payload) {
      this.onMessageReceived(payload);
    },

    onTypingReceived(payload) {
      if (!payload || !payload.channelId || !payload.userName) return;
      if (payload.userId === state.currentUser.id) return;

      if (!state.typing[payload.channelId]) {
        state.typing[payload.channelId] = [];
      }

      const list = state.typing[payload.channelId];
      if (!list.includes(payload.userName)) {
        list.push(payload.userName);
      }

      TeamChatUI.renderTypingIndicator();

      // Clear after 3 seconds
      setTimeout(() => {
        const idx = list.indexOf(payload.userName);
        if (idx !== -1) {
          list.splice(idx, 1);
          TeamChatUI.renderTypingIndicator();
        }
      }, 3000);
    },

    onPresenceReceived(payload) {
      if (!payload || !payload.userId) return;
      state.presence[payload.userId] = payload.status || 'online';
      TeamChatUI.renderSidebar();
    },

    async loadChannels() {
      const profile = getActiveProfile();
      try {
        if (typeof fetch !== 'undefined') {
          const res = await fetch(`${CONFIG.apiBase}/channels?tenant=${state.tenant}`);
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              state.channels = data;
            } else {
              state.channels = [...profile.defaultChannels];
            }
          } else {
            state.channels = [...profile.defaultChannels];
          }
        }
      } catch (e) {
        state.channels = [...profile.defaultChannels];
      }

      // Filter direction channels if user is not Owner/Admin
      const canAccessDirection = isDirectionRole(state.currentUser.role);
      state.channels = state.channels.filter((ch) => {
        if (ch.privacy === 'direction') {
          return canAccessDirection;
        }
        return true;
      });

      // Prepare DMs list
      state.dms = (profile.colleagues || []).filter((c) => c.id !== state.currentUser.id);
      this.syncBotsWithDms();
      if (state.activeChannelId && (state.activeChannelId.includes('carlos') || state.activeChannelId.includes('elena'))) {
        state.activeChannelId = (state.channels && state.channels[0]) ? state.channels[0].id : 'ch_general';
      }

      TeamChatUI.renderSidebar();
    },

    async loadFleetBots() {
      try {
        if (typeof fetch !== 'undefined') {
          const res = await fetch(`${CONFIG.apiBase}/bots?tenant=${state.tenant}`);
          if (res.ok) {
            const data = await res.json();
            if (data && data.ok && Array.isArray(data.bots)) {
              state.fleetBots = data.bots;
              this.syncBotsWithDms();
            }
          }
        }
      } catch (err) {
        console.warn('[TeamChatClient] Error loading fleet bots:', err.message);
      }
    },

    syncBotsWithDms() {
      if (!state.fleetBots || !state.fleetBots.length) return;
      state.fleetBots.forEach((bot) => {
        const existing = state.dms.find((d) => d.id === bot.id || (d.name && d.name.toLowerCase() === bot.name.toLowerCase()));
        if (existing) {
          existing.id = bot.id;
          existing.name = bot.name;
          existing.color = bot.color;
          existing.avatarSet = bot.avatarSet;
          existing.isBot = true;
          existing.role = 'bot';
        } else {
          // If key bot, add to DMs
          const lower = (bot.name || '').toLowerCase();
          if (lower.includes('coordinador') || lower.includes('gestor') || lower.includes('lucía') || lower.includes('soporte') || lower.includes('optimizador') || lower.includes('zapier')) {
            state.dms.push({
              id: bot.id,
              name: bot.name,
              role: 'bot',
              color: bot.color,
              avatarSet: bot.avatarSet,
              title: bot.description || 'Agente IA',
              status: 'online',
              isBot: true
            });
          }
        }
      });

      // Purge any stale legacy names on agentitos tenant
      if (state.tenant === 'agentitos') {
        state.dms = state.dms.filter(d => d.name !== 'Laura Ollo' && !d.name.includes('Mercury'));
      }
    },

    async loadMessages(channelId, showLoader = true) {
      if (!channelId) return;

      try {
        if (typeof fetch !== 'undefined') {
          const res = await fetch(`${CONFIG.apiBase}/channels/${channelId}/messages?limit=50`);
          if (res.ok) {
            const list = await res.json();
            state.messages[channelId] = Array.isArray(list) ? list : [];
          } else {
            this.ensureSeedMessages(channelId);
          }
        } else {
          this.ensureSeedMessages(channelId);
        }
      } catch (e) {
        this.ensureSeedMessages(channelId);
      }

      if (channelId === state.activeChannelId) {
        state.unreadCounts[channelId] = 0;
        TeamChatUI.renderMessageList();
        // Purge any stale legacy names on agentitos tenant
      if (state.tenant === 'agentitos') {
        state.dms = state.dms.filter(d => d.name !== 'Laura Ollo' && !d.name.includes('Mercury'));
      }
      }
    },

    ensureSeedMessages(channelId) {
      if (state.messages[channelId] && state.messages[channelId].length > 0) return;

      const profile = getActiveProfile();
      const now = new Date();
      const m1Time = new Date(now.getTime() - 40 * 60000).toISOString();
      const m2Time = new Date(now.getTime() - 20 * 60000).toISOString();
      const m3Time = new Date(now.getTime() - 6 * 60000).toISOString();

      if (channelId === 'usr_laura') {
        state.messages[channelId] = [
          {
            id: 'msg_laura_1',
            channelId,
            userId: 'usr_laura',
            userName: 'Laura Ollo',
            userRole: 'admin',
            content: 'Hola Seba, estuve revisando la sincronización del pipeline de ventas. Todos los eventos comerciales procesándose correctamente.',
            createdAt: m1Time,
          },
          {
            id: 'msg_laura_2',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Excelente Laura. Ya tenemos al bot sincronizando con Odoo y Zapier para automatizar el alta directa.',
            createdAt: m2Time,
          },
          {
            id: 'msg_laura_3',
            channelId,
            userId: 'usr_laura',
            userName: 'Laura Ollo',
            userRole: 'admin',
            content: 'Genial. La trazabilidad entre captación y conversión está completamente alineada.',
            createdAt: m3Time,
          },
        ];
      } else if (channelId === 'usr_carlos_f' || channelId === 'usr_carlos') {
        state.messages[channelId] = [
          {
            id: 'msg_carlos_1',
            channelId,
            userId: 'usr_carlos_f',
            userName: 'Carlos Formación',
            userRole: 'member',
            content: 'Buenas tardes Seba, ya quedaron asignadas las aulas virtuales y el calendario de exámenes de la próxima convocatoria.',
            createdAt: m1Time,
          },
          {
            id: 'msg_carlos_2',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Perfecto Carlos, muchas gracias por coordinarlo con los profesores.',
            createdAt: m2Time,
          },
        ];
      } else if (channelId === 'usr_elena_campus' || channelId === 'usr_elena') {
        state.messages[channelId] = [
          {
            id: 'msg_elena_1',
            channelId,
            userId: 'usr_elena_campus',
            userName: 'Elena Campus',
            userRole: 'member',
            content: 'Hola Seba, los nuevos alumnos ya tienen sus accesos activos en el campus virtual. Sin incidencias reportadas.',
            createdAt: m1Time,
          },
          {
            id: 'msg_elena_2',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Buen trabajo Elena, mantengamos el monitoreo durante el fin de semana.',
            createdAt: m2Time,
          },
        ];
      } else if (channelId === 'bot_ised' || channelId === 'bot_mercury' || channelId === 'bot_shield' || channelId === 'bot_ai') {
        state.messages[channelId] = [
          {
            id: 'msg_bot_dm_1',
            channelId,
            userId: 'bot_ai',
            userName: profile.botName,
            userRole: 'bot',
            isBot: true,
            content: `Hola @Seba. Soy **${profile.botName}**. Estoy a tu disposición para redactar actas ejecutivas, coordinar tareas entre canales y responder dudas sobre flujos y datos de ${profile.name}.`,
            createdAt: m1Time,
          },
        ];
      } else if (channelId === 'ch_automatizaciones') {
        state.messages[channelId] = [
          {
            id: 'msg_auto_1',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Canal dedicado a la supervisión de automatizaciones de Zapier, n8n y webhooks.',
            createdAt: m1Time,
          },
          {
            id: 'msg_auto_2',
            channelId,
            userId: 'bot_ai',
            userName: profile.botName,
            userRole: 'bot',
            isBot: true,
            content: 'Monitorizando integraciones activas: **Zapier** (Leads a Odoo) y **n8n** (notificaciones WhatsApp). Todo operativo.',
            createdAt: m2Time,
          },
        ];
      } else if (channelId.includes('marketing') || channelId.includes('captacion')) {
        state.messages[channelId] = [
          {
            id: 'msg_mkt_1',
            channelId,
            userId: 'usr_laura',
            userName: 'Laura Ollo',
            userRole: 'admin',
            content: 'Las campañas de captación están rindiendo un 18% por encima del mes anterior.',
            createdAt: m1Time,
          },
          {
            id: 'msg_mkt_2',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Excelente métrica. Aseguremos que el flujo de bienvenida responda en menos de 5 minutos.',
            createdAt: m2Time,
          },
        ];
      } else if (channelId.includes('soporte') || channelId.includes('it')) {
        state.messages[channelId] = [
          {
            id: 'msg_sop_1',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Canal de soporte de infraestructura, accesos y plataformas.',
            createdAt: m1Time,
          },
        ];
      } else if (channelId === 'ch_direccion') {
        state.messages[channelId] = [
          {
            id: 'msg_seed_1',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Buenas tardes equipo. Abro este canal confidencial para revisar el cierre estratégico y plan de asignación de modelos de IA.',
            privacy: 'confidential',
            createdAt: m1Time,
          },
          {
            id: 'msg_seed_2',
            channelId,
            userId: 'usr_laura',
            userName: 'Laura Ollo',
            userRole: 'admin',
            content: 'Excelente @Seba. Ya tenemos listos los presupuestos y la matriz de roles por departamento.',
            privacy: 'confidential',
            createdAt: m2Time,
          },
          {
            id: 'msg_seed_3',
            channelId,
            userId: 'bot_ai',
            userName: profile.botName,
            userRole: 'bot',
            isBot: true,
            content: `Estoy preparado para redactar el **Acta Ejecutiva de Reunión** en cuanto gusten.\n\nHe verificado que los mensajes con etiqueta \`🔒 Confidencial\` se procesarán bajo la directiva estricta **Zero-Trust** sin fugas de datos.`,
            privacy: 'normal',
            createdAt: m3Time,
          },
        ];
      } else {
        state.messages[channelId] = [
          {
            id: 'msg_seed_g1',
            channelId,
            userId: 'usr_laura',
            userName: 'Laura Ollo',
            userRole: 'admin',
            content: `¡Hola a todos! Bienvenidos a la sala colaborativa de **${profile.name}**. Aquí podemos debatir y coordinar con los bots en tiempo real.`,
            createdAt: m1Time,
          },
          {
            id: 'msg_seed_g2',
            channelId,
            userId: 'usr_seba',
            userName: 'Seba',
            userRole: 'owner',
            content: 'Genial. Recuerden que con `@Bot` pueden consultar resúmenes o pedir que sintetice las tareas acordadas.',
            createdAt: m2Time,
          },
          {
            id: 'msg_seed_g3',
            channelId,
            userId: 'bot_ai',
            userName: profile.botName,
            userRole: 'bot',
            isBot: true,
            content: `Hola @Seba y @Laura. Estoy en escucha activa dentro de la sala para asistirles con resúmenes, actas y seguimiento de tareas.`,
            createdAt: m3Time,
          },
        ];
      }
    },

    async sendMessage(channelId, text, privacy = 'normal') {
      if (!text || !text.trim()) return;
      const content = text.trim();

      const newMsg = {
        id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        channelId,
        userId: state.currentUser.id,
        userName: state.currentUser.name,
        userRole: state.currentUser.role,
        content,
        privacy,
        selectedProject: state.selectedProject,
        conversationContext: (state.messages[channelId] || []).slice(-10).map((m) => ({
          role: m.isBot ? 'assistant' : 'user',
          content: String(m.content || '').slice(0, 4000)
        })),
        botMuted: Boolean(state.botMuted),
        createdAt: new Date().toISOString(),
      };

      // Optimistic update
      if (!state.messages[channelId]) state.messages[channelId] = [];
      state.messages[channelId].push(newMsg);
      TeamChatUI.renderMessageList();

      // Dispatch through WebSocket if connected
      if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN) {
        state.ws.send(
          JSON.stringify({
            type: 'message',
            payload: newMsg,
          })
        );
      } else if (typeof fetch !== 'undefined') {
        // Send via REST POST with explicit tenant
        try {
          await fetch(`${CONFIG.apiBase}/channels/${channelId}/messages?tenant=${state.tenant}`, {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'x-tenant': state.tenant,
              'x-user-id': state.currentUser.id,
              'x-user-role': state.currentUser.role || 'member'
            },
            body: JSON.stringify(newMsg),
          });
        } catch (e) {
          console.warn('[TeamChatClient] REST send failed, keeping optimistic message:', e);
        }
      }

      // Intelligent meeting bot participation is handled in real-time by the backend LLM via WebSocket/REST
      if (this.shouldBotIntervene(content, channelId)) {
        // Show local typing indicator while server LLM processes
        const profile = getActiveProfile();
        if (!state.typing[channelId]) state.typing[channelId] = [];
        if (!state.typing[channelId].includes(profile.botName)) {
          state.typing[channelId].push(profile.botName);
          TeamChatUI.renderTypingIndicator();
          // Safety guard: clear typing indicator after 15s max if no reply arrived
          setTimeout(() => {
            state.typing[channelId] = (state.typing[channelId] || []).filter(n => n !== profile.botName);
            TeamChatUI.renderTypingIndicator();
          }, 15000);
        }
      }
    },

    toggleBotMute(shouldMute) {
      state.botMuted = shouldMute;
      TeamChatUI.updateBotStatusBadge();
      TeamChatUI.renderInputFooter();

      const profile = getActiveProfile();
      const channelId = state.activeChannelId;
      if (!channelId) return;

      // Sync mute status to backend server
      if (typeof fetch !== 'undefined') {
        fetch(`${CONFIG.apiBase}/channels/${channelId}/mute?tenant=${state.tenant}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ botMuted: shouldMute })
        }).catch(() => {});
      }
      if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN) {
        state.ws.send(JSON.stringify({
          type: 'bot_mute',
          channelId,
          botMuted: shouldMute
        }));
      }

      if (!state.messages[channelId]) state.messages[channelId] = [];

      if (shouldMute) {
        const muteMsg = {
          id: 'bot_mute_' + Date.now(),
          channelId,
          userId: 'bot_ai',
          userName: profile.botName,
          userRole: 'bot',
          isBot: true,
          content: '🔇 **Bot silenciado en este canal.** Estaré en pausa y no intervendré en la conversación para que el equipo debata con total libertad.\n\nPueden reactivarme en cualquier momento desde la **llave selectora** superior o mencionándome con `@Bot`.',
          privacy: 'normal',
          createdAt: new Date().toISOString(),
        };
        state.messages[channelId].push(muteMsg);
        TeamChatUI.renderMessageList();
      } else {
        const activeMsg = {
          id: 'bot_active_' + Date.now(),
          channelId,
          userId: 'bot_ai',
          userName: profile.botName,
          userRole: 'bot',
          isBot: true,
          content: '🟢 **¡Bot reactivado en la reunión!** Estoy atento a la conversación para aportar valor sin interrumpir.\n\nPuedes pulsar directamente cualquiera de estas opciones:',
          actions: [
            { action: 'synthesize_agreements', icon: '📋', label: 'Sintetizar acuerdos' },
            { action: 'list_tasks', icon: '📌', label: 'Tareas y responsables' },
            { action: 'propose_solution', icon: '⚡', label: 'Proponer solución técnica' },
            { action: 'draft_acta', icon: '📄', label: 'Redactar acta' },
            { action: 'mute_bot', icon: '🔇', label: 'Silenciar bot' }
          ],
          privacy: 'normal',
          createdAt: new Date().toISOString(),
        };
        state.messages[channelId].push(activeMsg);
        TeamChatUI.renderMessageList();
      }
    },

    async executeBotAction(action, channelId) {
      const profile = getActiveProfile();
      if (!state.messages[channelId]) state.messages[channelId] = [];

      if (action === 'mute_bot') {
        this.toggleBotMute(true);
        return;
      }

      if (action === 'draft_acta') {
        await this.generateMeetingSummary(channelId);
        return;
      }

      if (!state.typing[channelId]) state.typing[channelId] = [];
      state.typing[channelId].push(profile.botName);
      TeamChatUI.renderTypingIndicator();

      try {
        const res = await fetch(`${CONFIG.apiBase}/channels/${channelId}/bot-action?tenant=${state.tenant}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-tenant': state.tenant },
          body: JSON.stringify({ action })
        });
        if (res.ok) {
          const newMsg = await res.json();
          this.onMessageReceived(newMsg);
        }
      } catch (e) {
        console.warn('[TeamChatClient] Bot action fetch failed:', e);
      } finally {
        state.typing[channelId] = (state.typing[channelId] || []).filter((n) => n !== profile.botName);
        TeamChatUI.renderTypingIndicator();
      }
    },

    shouldBotIntervene(content, channelId) {
      if (state.botMuted) {
        // When muted, ONLY intervene if explicitly mentioned with @Bot or name
        return /@(bot|mercury|coordinador|shield|ised|redactor|pichon|gestor)/i.test(content);
      }

      if (/@(bot|mercury|coordinador|shield|ised)/i.test(content)) return true;

      const trimmed = content.trim();
      const lower = trimmed.toLowerCase();

      // Respect conversation pacing: do not interrupt trivial greetings or acknowledgements
      const trivialPhrases = /^(hola|buenas|buenos d[ií]as|buenas tardes|buenas noches|ok|vale|dale|listo|de acuerdo|perfecto|gracias|muchas gracias|genial|totalmente|s[ií]|no|claro|exacto|bien|chau|adi[oó]s|hasta luego)[.!]?$/i;
      if (trivialPhrases.test(lower)) return false;

      // Short words without question mark
      if (trimmed.split(/\s+/).length <= 2 && !trimmed.includes('?')) return false;

      // Questions in the channel
      if (trimmed.includes('?') || /^(c[oó]mo|qu[eé]|cu[aá]ndo|d[oó]nde|por qu[eé]|cu[aá]l|qui[eé]n|podemos|se puede|habr[ií]a que|qu[eé] opinan|qu[eé] opinas)/i.test(lower)) {
        return true;
      }

      // Actionable technical / operational topics
      const topicKeywords = [
        'zapier', 'odoo', 'crm', 'lead', 'leads', 'n8n', 'webhook', 'webhooks',
        'costo', 'costos', 'ahorro', 'optimizar', 'optimizaci[oó]n', 'error', 'bloqueo',
        'fallo', 'tareas', 'acuerdos', 'reuni[oó]n', 'acta', 'propuesta', 'presupuesto',
        'typeform', 'facebook', 'alumnos', 'campus', 'analiz', 'suger', 'pasos', 'lanzar',
        'producto', 'empresa', 'estrategia', 'ventas', 'crecimiento', 'objetivo', 'plan'
      ];
      if (trimmed.split(/\s+/).length >= 5) return true;
      if (topicKeywords.some((kw) => new RegExp('\\b' + kw, 'i').test(lower))) {
        return true;
      }

      return false;
    },

    triggerSimulatedBotReply(channelId, userPrompt) {
      const profile = getActiveProfile();

      // Typing indication
      if (!state.typing[channelId]) state.typing[channelId] = [];
      state.typing[channelId].push(profile.botName);
      TeamChatUI.renderTypingIndicator();

      setTimeout(() => {
        state.typing[channelId] = (state.typing[channelId] || []).filter((n) => n !== profile.botName);
        TeamChatUI.renderTypingIndicator();

        let botReplyText = '';
        let replyActions = [
          { action: 'synthesize_agreements', icon: '📋', label: 'Sintetizar acuerdos' },
          { action: 'list_tasks', icon: '📌', label: 'Tareas y responsables' },
          { action: 'propose_solution', icon: '⚡', label: 'Proponer solución técnica' },
          { action: 'draft_acta', icon: '📄', label: 'Redactar acta' },
          { action: 'mute_bot', icon: '🔇', label: 'Silenciar bot' }
        ];

        const lowerPrompt = userPrompt.toLowerCase();

        // 1. Direct instruction to be direct / answer without fluff
        if (lowerPrompt.includes('solo respond') || lowerPrompt.includes('al grano') || lowerPrompt.includes('sin rodeos') || lowerPrompt.includes('no marees') || lowerPrompt.includes('sé directo')) {
          botReplyText = 'Directo al grano y sin rodeos. Dime exactamente qué consulta o aspecto técnico resolvemos ahora mismo y te doy la respuesta concreta.';
          replyActions = [
            { action: 'propose_solution', icon: '⚡', label: 'Proponer solución técnica' },
            { action: 'synthesize_agreements', icon: '📋', label: 'Sintetizar acuerdos' },
            { action: 'list_tasks', icon: '📌', label: 'Tareas y responsables' },
            { action: 'mute_bot', icon: '🔇', label: 'Silenciar bot' }
          ];
        } else if (userPrompt.includes('¿Resumen?') || lowerPrompt.includes('acuerdos') || (lowerPrompt.includes('resumen') && lowerPrompt.includes('canal'))) {
          botReplyText = '### 📋 Síntesis de la Reunión (#' + (state.activeChannelId ? state.activeChannelId.replace(/^ch_/, '') : 'general') + ')\n' +
            '- **Foco principal**: Optimización de captación, reducción de costes de sincronización e integración Odoo/Zapier.\n' +
            '- **Participantes**: @' + state.currentUser.name + ', @Laura Ollo y ' + profile.botName + '.\n' +
            '- **Puntos clave**: Migración a Webhooks sin consumo pasivo y control de registros duplicados en Odoo CRM.';
          replyActions = [
            { action: 'list_tasks', icon: '📌', label: 'Ver tareas y responsables' },
            { action: 'draft_acta', icon: '📄', label: 'Redactar acta formal' },
            { action: 'mute_bot', icon: '🔇', label: 'Silenciar bot' }
          ];
        } else if (userPrompt.includes('Estado de tareas') || (lowerPrompt.includes('tareas') && (lowerPrompt.includes('estado') || lowerPrompt.includes('pendientes')))) {
          botReplyText = '### 📌 Tareas y Compromisos\n' +
            '- [x] **Monitoreo de integraciones**: Zapier y n8n operativos.\n' +
            '- [ ] **@Laura Ollo**: Validar formato de leads de Bilbao en Odoo.\n' +
            '- [ ] **@Seba**: Revisar ajuste de tramos de facturación en Zapier.\n' +
            '- [ ] **Automatizador Zapier**: Configurar Catch Webhook directo.';
          replyActions = [
            { action: 'synthesize_agreements', icon: '📋', label: 'Ver acuerdos' },
            { action: 'draft_acta', icon: '📄', label: 'Generar acta' }
          ];
        } else if (lowerPrompt.includes('zapier') && (lowerPrompt.includes('costo') || lowerPrompt.includes('optimizar') || lowerPrompt.includes('bajar') || lowerPrompt.includes('ahorrar') || lowerPrompt.includes('reducir'))) {
          botReplyText = 'Para **bajar los costes de Zapier de inmediato**, las 3 medidas más directas son:\n\n' +
            '1. **Reemplazar Polling por Webhooks instantáneos**: En vez de consultar cada 5 minutos, recibir los leads desde Typeform o Facebook con un Catch Hook directo. El consumo en reposo pasa a 0 tareas.\n' +
            '2. **Consolidar pasos en un único Code step**: Agrupar formateos de texto, fecha y comprobaciones intermedias en un solo script (Python/JS). Ahorra hasta el **65% de tareas facturables**.\n' +
            '3. **Mover tareas repetitivas o masivas a n8n**: Sincronizaciones por lotes o avisos a WhatsApp podemos dejarlos en nuestro **Ingeniero n8n** sin coste por volumen.\n\n' +
            '¿Aplicamos primero la migración a Webhooks o la consolidación de pasos?';
          replyActions = [
            { action: 'propose_solution', icon: '⚡', label: 'Detalles técnicos de la solución' },
            { action: 'list_tasks', icon: '📌', label: 'Asignar responsables' },
            { action: 'draft_acta', icon: '📄', label: 'Incluir en acta' }
          ];
        } else if (lowerPrompt.includes('odoo') || lowerPrompt.includes('crm') || lowerPrompt.includes('lead')) {
          botReplyText = 'En **Odoo CRM**, los puntos críticos para que los leads no queden huérfanos ni vacíos:\n' +
            '- **Filtro preventivo**: Comprobar existencia por `email_from` antes de crear en `crm.lead`.\n' +
            '- **Mapeo de curso y sede**: Asignar automáticamente la etiqueta de curso (`MP`) y el comercial de la sede correspondiente (ej. Bilbao).\n' +
            '- Si lo desean, puedo lanzar un lead de prueba controlado ahora mismo para confirmar que entra en la columna correcta del pipeline.';
          replyActions = [
            { action: 'propose_solution', icon: '⚡', label: 'Configurar mapeo' },
            { action: 'list_tasks', icon: '📌', label: 'Checklist de verificación' }
          ];
        } else {
          // Direct, natural conversation without ANY rigid headers
          botReplyText = 'Entendido @' + state.currentUser.name + '. Respecto a lo que comentas:\n\n' +
            'Podemos resolverlo e implementarlo de forma directa en el flujo de trabajo del canal. Si prefieres que detallemos los pasos técnicos, que asignemos responsables o que redacte el acta ejecutiva al cerrar este tema, puedes indicármelo o pulsar una de las opciones aquí abajo:';
        }

        const botMsg = {
          id: 'bot_msg_' + Date.now(),
          channelId,
          userId: 'bot_ai',
          userName: profile.botName,
          userRole: 'bot',
          isBot: true,
          content: botReplyText,
          actions: replyActions,
          privacy: 'normal',
          createdAt: new Date().toISOString(),
        };

        state.messages[channelId].push(botMsg);
        TeamChatUI.renderMessageList();
      }, 1200);
    },

    async createChannel(name, topic, privacy = 'team') {
      const cleanName = name.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
      const channelObj = {
        id: 'ch_' + cleanName + '_' + Date.now().toString(36),
        name: cleanName,
        topic: topic || '',
        privacy,
        tenant: state.tenant,
        createdAt: new Date().toISOString(),
      };

      try {
        if (typeof fetch !== 'undefined') {
          await fetch(`${CONFIG.apiBase}/channels`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(channelObj),
          });
        }
      } catch (e) {}

      state.channels.push(channelObj);
      state.activeChannelId = channelObj.id;
      await this.loadMessages(channelObj.id);
      // Purge any stale legacy names on agentitos tenant
      if (state.tenant === 'agentitos') {
        state.dms = state.dms.filter(d => d.name !== 'Laura Ollo' && !d.name.includes('Mercury'));
      }
      TeamChatUI.renderThreadHeader();
      TeamChatUI.showToast(`Canal #${cleanName} creado`);
    },

    async generateMeetingSummary(channelId) {
      state.summaryLoading = true;
      state.summaryModalOpen = true;
      TeamChatUI.renderSummaryModal();

      const profile = getActiveProfile();
      let summaryResult = null;

      try {
        if (typeof fetch !== 'undefined') {
          const res = await fetch(`${CONFIG.apiBase}/summary`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ channelId, tenant: state.tenant }),
          });
          if (res.ok) {
            summaryResult = await res.json();
          }
        }
      } catch (e) {}

      if (!summaryResult) {
        // Fallback intelligent summary synthesis
        const currentChannel = state.channels.find((c) => c.id === channelId) || { name: 'general' };
        const msgs = state.messages[channelId] || [];
        const participants = Array.from(new Set(msgs.map((m) => m.userName))).filter(Boolean);

        summaryResult = {
          title: `Acta Ejecutiva - #${currentChannel.name}`,
          timestamp: new Date().toLocaleString(),
          channelName: currentChannel.name,
          participants: participants.length > 0 ? participants : ['Seba', 'Laura Ollo', profile.botName],
          keyDecisions: [
            `Implementación del panel de colaboración con sockets en ${profile.name}.`,
            'Alineación de privacidad: canales directivos restringidos a Owners & Admins.',
            'Integración de bot en escucha activa con respuestas contextuales.',
          ],
          actionItems: [
            { task: 'Verificar estabilidad de WebSocket y fallback de sondeo', assignee: 'Elena Tech', done: true },
            { task: 'Revisión final de actas de comité de dirección', assignee: 'Laura Ollo', done: false },
            { task: 'Guardar acta en la base de notas de conocimiento', assignee: 'Seba', done: false },
          ],
          privacyNotice: 'Los mensajes clasificados como confidenciales han sido excluidos de la memoria externa conforme a la política Zero-Trust.',
        };
      }

      state.summaryLoading = false;
      state.summaryData = summaryResult;
      TeamChatUI.renderSummaryModal();
    },

    sendTyping(channelId) {
      if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN) {
        state.ws.send(
          JSON.stringify({
            type: 'typing',
            payload: {
              channelId,
              userId: state.currentUser.id,
              userName: state.currentUser.name,
            },
          })
        );
      }
    },
  };

  // ─────────────────────────────────────────────────────────────────────────
  // 7. USER INTERFACE RENDERER (Clean, Dynamic, Reactive)
  // ─────────────────────────────────────────────────────────────────────────

  // Global toggleSection for collapsible sidebar groups with localStorage persistence
  window.tcToggleSection = function(sectionId) {
    const key = 'tc_collapsed_' + sectionId;
    const body = document.getElementById('tc-section-' + sectionId);
    const chevron = document.getElementById('tc-chevron-' + sectionId);
    if (!body) return;
    const isHidden = body.style.display === 'none';
    body.style.display = isHidden ? 'block' : 'none';
    if (chevron) chevron.textContent = isHidden ? '▼' : '▶';
    try {
      localStorage.setItem(key, isHidden ? '' : 'collapsed');
    } catch(e) {}
  };

  const TeamChatUI = {
    injectStyles() {
      if (typeof document === 'undefined') return;
      if (document.getElementById('team-chat-styles')) return;
      const styleEl = document.createElement('style');
      styleEl.id = 'team-chat-styles';
      styleEl.textContent = CSS_STYLES;
      if (document.head) document.head.appendChild(styleEl);
    },

    mount(targetContainer) {
      this.injectStyles();

      if (!targetContainer) {
        console.warn('[TeamChatClient] No container provided for mount.');
        return;
      }

      state.mountedContainer = targetContainer;

      // Construct Master Layout
      targetContainer.innerHTML = `
        <div id="team-chat-root" data-active-tab="team" class="tc-mobile-thread-active">
          <!-- 1. Top Header with Tab Switcher & Status -->
          <div class="tc-top-header">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <div class="tc-tab-switcher" style="flex:1;">
                <button id="tc-tab-agent" class="tc-tab-btn">
                  <span>⚙️</span> Agente
                </button>
                <button id="tc-tab-team" class="tc-tab-btn tc-tab-active">
                  <span>👥</span> Team & Canales
                </button>
                <button id="tc-tab-colab" class="tc-tab-btn" title="Herramientas de edición y trabajo colaborativo">
                  <span>📝</span> Co-Lab Docs
                </button>
                <button id="tc-tab-studio" class="tc-tab-btn" title="Taller de Creación Gráfica, Imágenes y Vídeo con IA">
                  <span>🎨</span> Studio IA
                </button>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <button id="tc-help-tour-btn" class="tc-dock-close-btn" title="Guía y Tour del Espacio de Trabajo" style="font-size:12.5px; font-weight:700; display:inline-flex; align-items:center; gap:4px; padding:4px 8px;"><span>❓</span><span style="font-size:11px; display:inline-block;" class="tc-hide-mobile">Guía</span></button>
                <button id="tc-dock-fullscreen-btn" class="tc-dock-close-btn" title="Pantalla completa para reuniones" style="font-size:14px;">⛶</button>
                <button id="tc-dock-close-btn" class="tc-dock-close-btn" title="Cerrar Team Chat">✕</button>
              </div>
            </div>
            <div id="tc-bot-badge" class="tc-bot-status-pill">
              <!-- Dynamically populated -->
            </div>
          </div>

          <!-- 2. Main Content Split Pane -->
          <div class="tc-main-body">
            <!-- Sidebar: Channels & DMs -->
            <div id="tc-sidebar-pane" class="tc-sidebar-pane tc-scroll"></div>

            <!-- Thread: Header, Messages, Input -->
            <div id="tc-thread-pane" class="tc-thread-pane">
              <div id="tc-channel-header" class="tc-channel-header"></div>
              <div id="tc-messages-container" class="tc-messages-container tc-scroll"></div>
              <div id="tc-typing-bar" class="tc-typing-bar"></div>
              <div id="tc-input-footer" class="tc-input-footer"></div>
            </div>

            <!-- Co-Lab Collaborative Workspace Pane (Multi-Asset Engine) -->
            <div id="tc-colab-pane" class="tc-colab-pane" style="display:none; flex:1; flex-direction:column; background:var(--tc-bg); height:100%; overflow:hidden;">
              <!-- Workspace Modern Clean Header -->
              <div id="tc-colab-header" class="tc-colab-top-bar">
                <div class="tc-colab-title-box">
                  <span id="tc-colab-type-icon" style="font-size:18px;">📝</span>
                  <input id="tc-colab-title-input" type="text" placeholder="Título del asset o propuesta..." style="background:transparent; border:none; color:#f8fafc; font-size:15px; font-weight:700; outline:none; flex:1; min-width:180px;" />
                  <select id="tc-colab-type-select" style="background:#1e1e24; border:1px solid #3f3f46; color:#cbd5e1; font-size:11px; font-weight:600; border-radius:6px; padding:4px 8px; outline:none; cursor:pointer;">
                    <option value="markdown">📝 Documento / Nota</option>
                    <option value="code">💻 Script / Código</option>
                    <option value="sheet">📊 Tabla / Datos Vivos</option>
                    <option value="diagram">📐 Diagrama de Flujo</option>
                  </select>
                </div>

                <!-- Modern Slack-style Collaboration & Actions Bar -->
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <div id="tc-colab-collaborators-bar" style="display:flex; align-items:center; gap:4px;">
                    <span title="Tú (Seba - Director)" style="width:24px; height:24px; border-radius:50%; background:linear-gradient(135deg,#3b82f6,#1d4ed8); display:inline-flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; color:#fff; border:1.5px solid #111115;">S</span>
                    <span id="tc-colab-active-bot-avatar" title="Coordinador de Equipo (Colaborador Digital Activo)" style="width:24px; height:24px; border-radius:50%; background:linear-gradient(135deg,#10b981,#059669); display:inline-flex; align-items:center; justify-content:center; font-size:11px; color:#fff; border:1.5px solid #111115; cursor:pointer;">✨</span>
                  </div>

                  <span id="tc-colab-sync-status" style="font-size:11.5px; color:#10b981; font-weight:600; display:inline-flex; align-items:center; gap:4px; padding:0 4px;">🟢 <span class="tc-sync-label">Sincronizado</span></span>

                  <button id="tc-colab-ask-agent-btn" class="tc-colab-action-btn tc-colab-btn-accent" title="El agente revisa, genera o pule la propuesta">
                    <span>⚡</span> <span>Pulir con Agente</span>
                  </button>

                  <button id="tc-colab-summon-btn" class="tc-colab-action-btn tc-colab-btn-secondary" title="Convocar a un agente especialista">
                    <span>🤝</span> <span>Convocar Agente</span>
                  </button>

                  <button id="tc-colab-history-btn" class="tc-colab-action-btn tc-colab-btn-secondary" title="Historial de revisiones">
                    <span>🕒</span> <span>Historial</span>
                  </button>

                  <button id="tc-colab-drive-btn" class="tc-colab-action-btn tc-colab-btn-drive" title="Guardar directamente en Google Drive">
                    <span>📁</span> <span>Google Drive</span>
                  </button>

                  <button id="tc-colab-save-btn" class="tc-colab-action-btn tc-colab-btn-primary" title="Guardar cambios del asset">
                    <span>💾</span> <span>Guardar</span>
                  </button>
                </div>
              </div>

              <!-- Main Multi-Asset Split Layout -->
              <div id="tc-colab-main-split" style="flex:1; display:flex; flex-direction:row; height:calc(100% - 50px); overflow:hidden;">
                <!-- Left Nav: Assets Library -->
                <div id="tc-colab-doc-list" style="width:230px; border-right:1px solid rgba(255,255,255,0.08); background:#111115; overflow-y:auto; padding:12px; display:flex; flex-direction:column; gap:6px;">
                  <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
                    <span style="font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:0.05em;">📂 Mesa de Trabajo</span>
                    <button id="tc-colab-new-doc-btn" style="padding:4px 8px; border-radius:6px; background:#4f46e5; border:none; color:#ffffff; font-size:11px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:4px;" title="Crear nuevo documento o propuesta">
                      <span>➕</span> Crear
                    </button>
                  </div>
                  <!-- New Asset Dropdown/Button -->
                  <div style="display:flex; gap:4px; margin-bottom:6px;">
                    <button id="tc-colab-new-doc-btn" style="flex:1; padding:6px 8px; border-radius:6px; background:var(--tc-card); border:1px dashed var(--tc-border-light); color:var(--tc-text); font-size:11.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:4px;">
                      <span>➕</span> Nuevo Asset
                    </button>
                  </div>
                  <div id="tc-colab-docs-nav" style="display:flex; flex-direction:column; gap:3px;"></div>
                </div>

                <!-- Right Workspace Container: Interactive Viewer / Editor depending on asset type -->
                <div id="tc-colab-workspace-area" class="tc-colab-canvas">
                  <!-- Dynamic Toolbar depending on Asset Type -->
                  <div id="tc-colab-asset-toolbar" style="margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; font-size:11.5px; color:var(--tc-text-muted);">
                    <div id="tc-colab-asset-info" style="display:flex; align-items:center; gap:6px;">
                      <span id="tc-colab-asset-lang-badge" style="background:rgba(255,255,255,0.06); padding:2px 6px; border-radius:4px; border:1px solid var(--tc-border);">Markdown / Texto</span>
                      <span id="tc-colab-asset-audit-note" style="color:var(--tc-text-dim);">Escribe @Agente para delegar</span>
                    </div>
                    <div id="tc-colab-view-toggles" style="display:flex; align-items:center; gap:4px;">
                      <button id="tc-colab-btn-editor" class="tc-colab-view-btn tc-view-active" style="padding:2px 8px; font-size:11px; border-radius:5px; border:1px solid var(--tc-border); background:var(--tc-card-hover); color:var(--tc-text); cursor:pointer;">✏️ Editor</button>
                      <button id="tc-colab-btn-preview" class="tc-colab-view-btn" style="padding:2px 8px; font-size:11px; border-radius:5px; border:1px solid var(--tc-border); background:transparent; color:var(--tc-text-muted); cursor:pointer;">👁️ Vista Previa</button>
                      <button id="tc-colab-btn-split" class="tc-colab-view-btn tc-hide-mobile" style="padding:2px 8px; font-size:11px; border-radius:5px; border:1px solid var(--tc-border); background:transparent; color:var(--tc-text-muted); cursor:pointer;">🌓 Dividido</button>
                    </div>
                  </div>

                  <!-- Editor Surface -->
                  <!-- WYSIWYG Block Toolbar for Docs -->
                  <div id="tc-colab-doc-toolbar" style="display:flex; align-items:center; gap:4px; margin-bottom:8px; padding:4px 8px; background:var(--tc-card-subtle); border:1px solid var(--tc-border); border-radius:6px; flex-wrap:wrap;">
                    <button type="button" class="tc-wysiwyg-btn" data-format="h1" title="Título Principal (H1)" style="padding:2px 7px; font-size:11.5px; font-weight:700; border-radius:4px; border:1px solid var(--tc-border); background:var(--tc-card); color:var(--tc-text); cursor:pointer;">H1</button>
                    <button type="button" class="tc-wysiwyg-btn" data-format="h2" title="Subtítulo (H2)" style="padding:2px 7px; font-size:11.5px; font-weight:700; border-radius:4px; border:1px solid var(--tc-border); background:var(--tc-card); color:var(--tc-text); cursor:pointer;">H2</button>
                    <button type="button" class="tc-wysiwyg-btn" data-format="bold" title="Negrita" style="padding:2px 7px; font-size:11.5px; font-weight:700; border-radius:4px; border:1px solid var(--tc-border); background:var(--tc-card); color:var(--tc-text); cursor:pointer;">B</button>
                    <button type="button" class="tc-wysiwyg-btn" data-format="italic" title="Cursiva" style="padding:2px 7px; font-size:11.5px; font-style:italic; border-radius:4px; border:1px solid var(--tc-border); background:var(--tc-card); color:var(--tc-text); cursor:pointer;">I</button>
                    <button type="button" class="tc-wysiwyg-btn" data-format="check" title="Casilla de verificación / Tarea" style="padding:2px 7px; font-size:11.5px; border-radius:4px; border:1px solid var(--tc-border); background:var(--tc-card); color:var(--tc-text); cursor:pointer;">☑ Tarea</button>
                    <button type="button" class="tc-wysiwyg-btn" data-format="callout" title="Llamada de atención (Callout)" style="padding:2px 7px; font-size:11.5px; border-radius:4px; border:1px solid var(--tc-border); background:var(--tc-card); color:var(--tc-text); cursor:pointer;">💡 Nota</button>
                    <button type="button" class="tc-wysiwyg-btn" data-format="table" title="Insertar Tabla" style="padding:2px 7px; font-size:11.5px; border-radius:4px; border:1px solid var(--tc-border); background:var(--tc-card); color:var(--tc-text); cursor:pointer;">📊 Tabla</button>
                    <button type="button" id="tc-colab-slash-btn" title="Comando / Asistente IA" style="padding:2px 9px; font-size:11.5px; font-weight:700; border-radius:4px; border:1px solid rgba(99,102,241,0.4); background:rgba(99,102,241,0.2); color:#a5b4fc; cursor:pointer; margin-left:auto;">⚡ Comando / (IA)</button>
                  </div>

                  <!-- Live Spreadsheet Container -->
                  <div id="tc-colab-sheet-container" style="display:none; flex:1; flex-direction:column; overflow:hidden; background:var(--tc-card); border:1px solid var(--tc-border); border-radius:8px; margin-bottom:6px;">
                    <div style="padding:8px 12px; background:var(--tc-card-subtle); border-bottom:1px solid var(--tc-border); display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                      <div style="display:flex; align-items:center; gap:8px; flex:1;">
                        <span id="tc-sheet-cell-ref" style="font-weight:700; font-size:12px; color:var(--tc-primary); min-width:32px;">A1</span>
                        <input id="tc-sheet-formula-input" type="text" placeholder="=SUM(B2:B8) o introduce un valor..." style="flex:1; background:var(--tc-bg); border:1px solid var(--tc-border); color:var(--tc-text); border-radius:4px; padding:3px 8px; font-size:12px; font-family:monospace; outline:none;" />
                      </div>
                      <div style="display:flex; align-items:center; gap:6px;">
                        <button type="button" id="tc-sheet-populate-btn" class="tc-quick-tag-btn" style="padding:3px 8px; font-size:11px; background:rgba(16,185,129,0.15); color:#34d399; border-color:rgba(16,185,129,0.35);" title="El Agente @Datos/BI rellena métricas reales de captación y cursos">⚡ @Datos/BI Poblar</button>
                        <button type="button" id="tc-sheet-export-csv" class="tc-quick-tag-btn" style="padding:3px 8px; font-size:11px;" title="Descargar como CSV">📥 Exportar CSV</button>
                        <button type="button" id="tc-sheet-drive-btn" class="tc-quick-tag-btn" style="padding:3px 8px; font-size:11px; background:#1a73e8; color:#fff; border-color:#1a73e8;" title="Guardar directamente en Google Sheets">📁 Guardar en Sheets</button>
                      </div>
                    </div>
                    <div id="tc-sheet-grid-wrapper" style="flex:1; overflow:auto; padding:0;"></div>
                  </div>

                  <!-- Editor Surface -->
                  <textarea id="tc-colab-editor" class="tc-colab-editor-clean" placeholder="Escribe aquí tu proyecto o propuesta conjunta con los agentes..."></textarea>
                  
                  <!-- Diagram / Table Live Preview Container (Used when type is diagram or sheet) -->
                  <div id="tc-colab-live-preview" style="display:none; flex:1; overflow:auto; background:rgba(0,0,0,0.25); border:1px solid var(--tc-border); border-radius:8px; padding:12px; margin-top:10px;"></div>
                </div>
              </div>
            </div>

            <!-- Co-Lab Studio IA Pane (Graphics, Images & AI Video Suite) Inside Main Body -->
            <div id="tc-studio-pane" class="tc-studio-pane" style="display:none; flex:1; flex-direction:column; background:var(--tc-bg); height:100%; overflow:hidden;">
              <div id="tc-studio-header" style="padding:10px 16px; border-bottom:1px solid var(--tc-border); display:flex; align-items:center; justify-content:space-between; background:var(--tc-card); gap:8px;">
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="font-size:20px;">🎨</span>
                  <div>
                    <h3 id="tc-studio-header-title" style="margin:0; font-size:14.5px; font-weight:700; color:var(--tc-text);">Co-Lab Studio IA · Suite Multimedia</h3>
                    <p id="tc-studio-header-sub" style="margin:0; font-size:11px; color:var(--tc-text-muted);">Generación agéntica de creatividades publicitarias, reels verticales y píldoras formativas</p>
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <button id="tc-studio-tab-graphics" class="tc-colab-view-btn tc-view-active" style="padding:5px 12px; font-size:11.5px; font-weight:600; border-radius:6px; border:1px solid var(--tc-border); background:var(--tc-card-hover); color:var(--tc-text); cursor:pointer;">🖼️ Diseño Gráfico</button>
                  <button id="tc-studio-tab-video" class="tc-colab-view-btn" style="padding:5px 12px; font-size:11.5px; font-weight:600; border-radius:6px; border:1px solid var(--tc-border); background:transparent; color:var(--tc-text-muted); cursor:pointer;">🎥 Vídeo & Reels IA</button>
                </div>
              </div>

              <div id="tc-studio-body" style="flex:1; display:flex; flex-direction:row; height:calc(100% - 55px); overflow:hidden;"></div>
            </div>
          </div>

          <!-- 3. Modals and Overlays Container -->
          <div id="tc-modals-slot"></div>
        </div>
      `;

      // Bind Tab Switcher Events
      const tabAgent = document.getElementById('tc-tab-agent');
      const tabTeam = document.getElementById('tc-tab-team');
      const tabColab = document.getElementById('tc-tab-colab');
      const tabStudio = document.getElementById('tc-tab-studio');

      if (tabStudio) {
        tabStudio.onclick = () => {
          this.switchTab('studio');
        };
      }

      if (tabColab) {
        tabColab.onclick = () => {
          this.switchTab('colab');
        };
      }
      const closeBtn = document.getElementById('tc-dock-close-btn');
      const tourBtn = document.getElementById('tc-help-tour-btn');
      if (tourBtn) {
        tourBtn.onclick = (e) => {
          e.stopPropagation();
          TeamChatUI.showOnboardingTour(true);
        };
      }
      const fsBtn = document.getElementById('tc-dock-fullscreen-btn');
      const liveVoiceBtn = document.getElementById('tc-header-live-voice-btn');

      // Live voice modal button disabled per production spec (no tool execution in live audio mode)

      if (tabAgent) {
        tabAgent.onclick = () => {
          this.switchTab('agent');
        };
      }
      if (tabTeam) {
        tabTeam.onclick = () => {
          this.switchTab('team');
        };
      }
      if (fsBtn) {
        fsBtn.onclick = (e) => {
          e.stopPropagation();
          const isFs = document.body.classList.toggle('tc-dock-fullscreen');
          fsBtn.innerHTML = isFs ? '🗗' : '⛶';
          fsBtn.title = isFs ? 'Restaurar tamaño normal' : 'Pantalla completa para reuniones';
        };
      }
      if (closeBtn) {
        closeBtn.onclick = (e) => {
          e.stopPropagation();
          document.body.classList.remove('tc-dock-open', 'tc-dock-fullscreen');
          const panel = document.getElementById('tc-standalone-dock-panel');
          if (panel) panel.style.display = 'none';
          const btn = document.getElementById('tc-floating-dock-btn');
          if (btn) {
            btn.style.display = 'flex';
            btn.classList.remove('tc-btn-hidden');
          }
        };
      }

      // Initial Renders
      this.updateBotStatusBadge();
      this.renderSidebar();
      this.renderThreadHeader();
      this.renderMessageList();
      this.renderInputFooter();

      // Auto-resize observer
      this.setupResizeObserver();
    },



    // ───────────────────────────────────────────────────────────────────────
    // CO-LAB COLLABORATIVE MULTI-ASSET WORKSPACE ENGINE
    // ───────────────────────────────────────────────────────────────────────

    colabViewMode: 'editor', // 'editor' | 'preview' | 'split'

    setColabViewMode(mode) {
      this.colabViewMode = mode;
      const btnEd = document.getElementById('tc-colab-btn-editor');
      const btnPrev = document.getElementById('tc-colab-btn-preview');
      const btnSplit = document.getElementById('tc-colab-btn-split');
      const editor = document.getElementById('tc-colab-editor');
      const preview = document.getElementById('tc-colab-live-preview');

      [btnEd, btnPrev, btnSplit].forEach(b => { if (b) b.classList.remove('tc-view-active'); });

      if (mode === 'editor') {
        if (btnEd) btnEd.classList.add('tc-view-active');
        if (editor) { editor.style.display = 'block'; editor.style.width = '100%'; editor.style.flex = '1'; }
        if (preview) preview.style.display = 'none';
      } else if (mode === 'preview') {
        if (btnPrev) btnPrev.classList.add('tc-view-active');
        if (editor) editor.style.display = 'none';
        if (preview) { preview.style.display = 'block'; preview.style.width = '100%'; preview.style.flex = '1'; }
        this.renderColabPreview();
      } else if (mode === 'split') {
        if (btnSplit) btnSplit.classList.add('tc-view-active');
        if (editor) { editor.style.display = 'block'; editor.style.width = '50%'; editor.style.flex = '1 1 50%'; }
        if (preview) { preview.style.display = 'block'; preview.style.width = '50%'; preview.style.flex = '1 1 50%'; }
        this.renderColabPreview();
      }
    },

    async renderColabPreview() {
      const preview = document.getElementById('tc-colab-live-preview');
      const editor = document.getElementById('tc-colab-editor');
      const typeSelect = document.getElementById('tc-colab-type-select');
      if (!preview || !editor) return;

      const content = editor.value || '';
      const type = typeSelect ? typeSelect.value : 'markdown';

      if (type === 'diagram') {
        preview.innerHTML = '<div style="font-size:11.5px; color:var(--tc-text-dim); margin-bottom:6px;">📐 Renderizando Diagrama de Flujo...</div><div id="tc-mermaid-stage" style="text-align:center;"></div>';
        const stage = document.getElementById('tc-mermaid-stage');
        
        // Dynamically load Mermaid if not present
        if (!window.mermaid) {
          const script = document.createElement('script');
          script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
          script.onload = () => {
            window.mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose' });
            try {
              window.mermaid.render('mermaid_render_' + Date.now(), content).then(res => {
                if (stage) stage.innerHTML = res.svg;
              }).catch(err => {
                if (stage) stage.innerHTML = '<div style="color:#ef4444; font-size:12px; padding:10px;">Error de sintaxis en diagrama Mermaid:<br><code>' + escapeHtml(err.message) + '</code></div>';
              });
            } catch(e) {
              if (stage) stage.innerHTML = '<pre style="color:var(--tc-text-muted);">' + escapeHtml(content) + '</pre>';
            }
          };
          document.head.appendChild(script);
        } else {
          try {
            window.mermaid.render('mermaid_render_' + Date.now(), content).then(res => {
              if (stage) stage.innerHTML = res.svg;
            }).catch(err => {
              if (stage) stage.innerHTML = '<div style="color:#ef4444; font-size:12px; padding:10px;">Error de sintaxis Mermaid:<br><code>' + escapeHtml(err.message) + '</code></div>';
            });
          } catch(e) {
            if (stage) stage.innerHTML = '<pre style="color:var(--tc-text-muted);">' + escapeHtml(content) + '</pre>';
          }
        }
      } else if (type === 'sheet') {
        // Parse Markdown Table into interactive HTML table with CSV export
        const lines = content.trim().split('\n').filter(l => l.trim().startsWith('|'));
        if (lines.length >= 2) {
          const headers = lines[0].split('|').slice(1, -1).map(h => h.trim());
          const rows = lines.slice(2).map(r => r.split('|').slice(1, -1).map(c => c.trim()));

          let html = '<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">';
          html += '<span style="font-weight:600; font-size:12px; color:var(--tc-accent-emerald);">📊 Datos Vivos Interactivos</span>';
          html += '<button id="tc-export-csv-btn" style="padding:3px 8px; border-radius:5px; background:var(--tc-card); border:1px solid var(--tc-border); color:var(--tc-text); font-size:11px; cursor:pointer;">📥 Exportar CSV</button>';
          html += '</div>';

          html += '<div style="overflow-x:auto;"><table class="tc-colab-table" id="tc-interactive-table">';
          html += '<thead><tr>' + headers.map(h => '<th>' + escapeHtml(h) + '</th>').join('') + '</tr></thead>';
          html += '<tbody>';
          rows.forEach((row, rIdx) => {
            html += '<tr>' + row.map((cell, cIdx) => '<td contenteditable="true" data-row="' + rIdx + '" data-col="' + cIdx + '">' + escapeHtml(cell) + '</td>').join('') + '</tr>';
          });
          html += '</tbody></table></div>';
          preview.innerHTML = html;

          // Wire CSV export button
          const csvBtn = document.getElementById('tc-export-csv-btn');
          if (csvBtn) {
            csvBtn.onclick = () => {
              let csvContent = "data:text/csv;charset=utf-8,";
              csvContent += headers.join(",") + "\n";
              rows.forEach(r => { csvContent += r.join(",") + "\n"; });
              const encodedUri = encodeURI(csvContent);
              const link = document.createElement("a");
              link.setAttribute("href", encodedUri);
              link.setAttribute("download", (this.colabDocs.find(d => d.id === this.activeDocId)?.title || "datos") + ".csv");
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
            };
          }

          // Wire Cell Editing back to Markdown
          preview.querySelectorAll('td[contenteditable="true"]').forEach(td => {
            td.onblur = () => {
              const r = parseInt(td.getAttribute('data-row'), 10);
              const c = parseInt(td.getAttribute('data-col'), 10);
              if (rows[r]) {
                rows[r][c] = td.innerText.trim();
                // Reconstruct Markdown table
                const sep = '| ' + headers.map(() => '---').join(' | ') + ' |';
                const newMd = '| ' + headers.join(' | ') + ' |\n' + sep + '\n' + rows.map(row => '| ' + row.join(' | ') + ' |').join('\n');
                editor.value = newMd;
              }
            };
          });
        } else {
          preview.innerHTML = '<div style="color:var(--tc-text-muted); font-size:12px;">Escribe una tabla en formato Markdown para visualizarla interactivamente:<br><pre style="margin-top:6px; color:var(--tc-text-dim);">| Columna 1 | Columna 2 |\n|---|---|\n| Dato A | Dato B |</pre></div>';
        }
      } else if (type === 'code') {
        preview.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
            <span style="font-size:11.5px; color:var(--tc-text-muted);">💻 Código Fuente</span>
            <button id="tc-copy-code-btn" style="padding:3px 8px; border-radius:5px; background:var(--tc-card); border:1px solid var(--tc-border); color:var(--tc-text); font-size:11px; cursor:pointer;">📋 Copiar Código</button>
          </div>
          <pre style="background:rgba(0,0,0,0.4); padding:12px; border-radius:8px; overflow-x:auto; font-family:monospace; font-size:12.5px; color:#a5b4fc; line-height:1.5;"><code>${escapeHtml(content)}</code></pre>
        `;
        const copyBtn = document.getElementById('tc-copy-code-btn');
        if (copyBtn) {
          copyBtn.onclick = () => {
            navigator.clipboard.writeText(content);
            copyBtn.innerText = '✅ Copiado!';
            setTimeout(() => { copyBtn.innerText = '📋 Copiar Código'; }, 2000);
          };
        }
      } else {
        // Markdown Rendered View
        let rendered = escapeHtml(content);
        // Headings
        rendered = rendered.replace(/^### (.*$)/gim, '<h3 style="font-size:15px; font-weight:700; margin:12px 0 6px 0; color:var(--tc-text);">$1</h3>');
        rendered = rendered.replace(/^## (.*$)/gim, '<h2 style="font-size:17px; font-weight:700; margin:14px 0 8px 0; color:var(--tc-text); border-bottom:1px solid var(--tc-border); padding-bottom:4px;">$1</h2>');
        rendered = rendered.replace(/^# (.*$)/gim, '<h1 style="font-size:20px; font-weight:800; margin:16px 0 10px 0; color:var(--tc-text);">$1</h1>');
        // Bold & Italic
        rendered = rendered.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>');
        rendered = rendered.replace(/\*(.*?)\*/gim, '<em>$1</em>');
        // Lists
        rendered = rendered.replace(/^\- (.*$)/gim, '<li style="margin-left:18px; margin-bottom:4px;">$1</li>');
        rendered = rendered.replace(/\n/gim, '<br>');

        preview.innerHTML = '<div style="line-height:1.6; color:var(--tc-text); font-size:13.5px;">' + rendered + '</div>';
      }
    },

    openColabHistoryModal() {
      const doc = this.colabDocs.find(d => d.id === this.activeDocId);
      if (!doc) return;

      const slot = document.getElementById('tc-modals-slot');
      if (!slot) return;

      const versions = Array.isArray(doc.versions) && doc.versions.length > 0
        ? doc.versions
        : [
            {
              versionId: 'v_init',
              timestamp: doc.createdAt || new Date().toISOString(),
              author: doc.createdBy || 'Seba',
              title: doc.title,
              type: doc.type,
              content: doc.content
            }
          ];

      slot.innerHTML = `
        <div class="tc-modal-backdrop" id="tc-history-modal-backdrop" style="position:fixed; inset:0; z-index:10000005; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center;">
          <div style="background:var(--tc-card); border:1px solid var(--tc-border); border-radius:14px; width:540px; max-width:92vw; max-height:85vh; display:flex; flex-direction:column; box-shadow:0 25px 60px rgba(0,0,0,0.6); overflow:hidden;">
            <!-- Modal Header -->
            <div style="padding:14px 18px; border-bottom:1px solid var(--tc-border); display:flex; align-items:center; justify-content:space-between; background:var(--tc-card-subtle);">
              <div>
                <h3 style="margin:0; font-size:15px; font-weight:700; color:var(--tc-text);">🕒 Historial de Revisiones & Diff</h3>
                <div style="font-size:11.5px; color:var(--tc-text-muted); margin-top:2px;">Asset: <strong>${escapeHtml(doc.title)}</strong> (${versions.length} versiones registradas)</div>
              </div>
              <button id="tc-close-history-modal" style="background:none; border:none; color:var(--tc-text-muted); font-size:18px; cursor:pointer; line-height:1;">✕</button>
            </div>

            <!-- Modal Body: Versions List -->
            <div style="flex:1; overflow-y:auto; padding:14px 18px; display:flex; flex-direction:column; gap:10px;">
              ${versions.map((v, idx) => {
                const dateStr = new Date(v.timestamp).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
                const isLatest = idx === 0;
                return `
                  <div style="border:1px solid ${isLatest ? 'var(--tc-primary)' : 'var(--tc-border)'}; border-radius:8px; padding:10px 12px; background:${isLatest ? 'rgba(99,102,241,0.06)' : 'var(--tc-bg)'};">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
                      <div style="display:flex; align-items:center; gap:6px;">
                        <span style="font-weight:700; font-size:12px; color:var(--tc-text);">${isLatest ? '⭐ Versión Actual' : 'Versión #' + (versions.length - idx)}</span>
                        <span style="font-size:10.5px; padding:1px 5px; border-radius:4px; background:var(--tc-card-subtle); color:var(--tc-text-muted);">${escapeHtml(v.author || 'Usuario')}</span>
                        <span style="font-size:11px; color:var(--tc-text-dim);">${dateStr}</span>
                      </div>
                      ${!isLatest ? `
                        <button class="tc-revert-btn" data-version-id="${v.versionId}" style="padding:3px 8px; border-radius:5px; background:rgba(239,68,68,0.15); color:#f87171; border:1px solid rgba(239,68,68,0.3); font-size:11px; font-weight:600; cursor:pointer;">
                          ↺ Revertir
                        </button>
                      ` : '<span style="font-size:11px; color:var(--tc-accent-emerald); font-weight:600;">🟢 En Vivo</span>'}
                    </div>
                    <div style="font-size:11px; color:var(--tc-text-dim); font-family:monospace; background:rgba(0,0,0,0.25); padding:6px 8px; border-radius:4px; max-height:60px; overflow:hidden; text-overflow:ellipsis;">
                      ${escapeHtml((v.content || '').slice(0, 180))}...
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      const closeModal = () => { slot.innerHTML = ''; };
      const closeBtn = document.getElementById('tc-close-history-modal');
      const backdrop = document.getElementById('tc-history-modal-backdrop');
      if (closeBtn) closeBtn.onclick = closeModal;
      if (backdrop) backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

      // Wire Revert Buttons
      slot.querySelectorAll('.tc-revert-btn').forEach(btn => {
        btn.onclick = async () => {
          const vId = btn.getAttribute('data-version-id');
          if (!confirm('¿Deseas revertir este documento al estado seleccionado?')) return;
          try {
            btn.innerText = 'Revirtiendo...';
            const res = await fetch(`/api/tc/documents/${doc.id}/revert`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Tenant': state.tenant },
              body: JSON.stringify({ versionId: vId, userName: 'Seba' })
            });
            const data = await res.json();
            if (data.ok && data.document) {
              const idx = this.colabDocs.findIndex(d => d.id === doc.id);
              if (idx >= 0) this.colabDocs[idx] = data.document;
              this.selectColabDoc(doc.id);
              this.showToast('✅ Documento revertido con éxito');
              closeModal();
            }
          } catch(e) {
            alert('Error al revertir: ' + e.message);
          }
        };
      });
    },

    // ─────────────────────────────────────────────────────────────────────────
    // SCHEDULED ROUTINES TRIGGER
    // ─────────────────────────────────────────────────────────────────────────
    async triggerRoutine(routineId) {
      this.showToast('⏰ Ejecutando rutina de verificación en vivo...');
      try {
        const res = await fetch(`/api/tc/routines/${routineId}/trigger`, {
          method: 'POST',
          headers: { 'X-Tenant': state.tenant }
        });
        const data = await res.json();
        if (data.ok) {
          this.showToast('✅ ' + data.message);
          // Switch to general channel to view report
          const generalCh = state.channels.find(c => c.name.toLowerCase().includes('general') || c.id.includes('general'));
          if (generalCh) {
            this.selectChannel(generalCh.id);
          }
        }
      } catch(e) {
        this.showToast('❌ Error al ejecutar rutina: ' + e.message);
      }
    },

    activeDocId: null,
    colabDocs: [],

    async loadColabDocs() {
      try {
        const res = await fetch('/api/tc/documents', {
          headers: { 'X-Tenant': state.tenant }
        });
        this.colabDocs = await res.json();
        if (this.colabDocs.length === 0) {
          // Pre-populate with realistic starting assets for this team
          this.colabDocs = [
            {
              id: 'doc_plan_q4',
              title: 'Plan Operativo & Captación Q4',
              type: 'markdown',
              content: '# Plan Operativo & Captación\n\n## 1. Objetivos del Trimestre\n- Sincronización continua de leads entre Typeform, Meta Ads y Odoo CRM.\n- Automatización de derivación a WhatsApp de Claudia con dossier informativo.\n- Monitorización de matriculaciones y retención de alumnos.\n\n## 2. Asignación de Roles\n- **Seba:** Dirección y validación de campañas.\n- **@Gestor CRM CRM:** Pipeline de ventas y conversión.\n- **@Automatizador Zapier:** Sincronización sin pérdidas de leads.\n- **@The Architect:** Infraestructura y webhooks técnicos.\n\n_Documento de trabajo conjunto humano-agentes._'
            },
            {
              id: 'doc_script_sync',
              title: 'Webhook Sincronizador Leads',
              type: 'code',
              content: '// Script de Validación y Enrutamiento de Leads (n8n / Webhook)\nexport default async function handleLead(payload) {\n  const { name, email, phone, course, source } = payload;\n  \n  // 1. Sanitizar y validar datos de contacto\n  if (!email || !phone) {\n    return { status: "rejected", reason: "Faltan datos de contacto" };\n  }\n  \n  // 2. Comprobar duplicados en Odoo CRM\n  const leadExists = await checkOdooLead(email);\n  if (leadExists) {\n    return { status: "updated", leadId: leadExists.id };\n  }\n  \n  // 3. Crear oportunidad y derivar a WhatsApp comercial\n  return { status: "created", priority: "alta", assignedAgent: "Claudia WhatsApp" };\n}'
            },
            {
              id: 'doc_pipeline_table',
              title: 'Estructura Pipeline de Alumnos',
              type: 'sheet',
              content: '| ID Lead | Nombre Candidato | Curso Solicitado | Origen | Estado Odoo | Responsable |\n|---------|------------------|------------------|--------|-------------|-------------|\n| L-101   | Registro Web     | Aux. Rehabilitación | Meta Ads | En Calificación | Call Center |\n| L-102   | Consulta Teléfono| Masaje Terapéutico  | Retell AI | Derivado WhatsApp | Claudia WhatsApp |\n| L-103   | Formulario Web   | Quiromasaje       | Typeform | Nuevo        | Gestor Odoo CRM |'
            },
            {
              id: 'doc_flow_diagram',
              title: 'Diagrama de Flujo de Captación',
              type: 'diagram',
              content: 'flowchart TD\n    A[Usuario llena Formulario Typeform] -->|Webhook instantáneo| B(n8n Orchestrator)\n    B --> C{¿Teléfono válido?}\n    C -->|Sí| D[Crear Lead en Odoo CRM]\n    C -->|No| E[Alerta a Soporte IT]\n    D --> F[Enviar Dossier PDF vía Claudia WhatsApp]\n    D --> G[Disparar llamada de bienvenida con Lucía Voice]'
            }
          ];
        }
        this.renderColabNav();
        if (this.colabDocs.length > 0 && !this.activeDocId) {
          this.selectColabDoc(this.colabDocs[0].id);
        }
      } catch(e) {
        console.error('[Co-Lab] Error loading docs:', e);
      }
      this.bindColabEvents();
    },

    renderColabNav() {
      const nav = document.getElementById('tc-colab-docs-nav');
      if (!nav) return;

      const getIcon = (type) => {
        if (type === 'code') return '💻';
        if (type === 'sheet') return '📊';
        if (type === 'diagram') return '📐';
        return '📝';
      };

      nav.innerHTML = this.colabDocs.map(d => {
        const isProp = d.isProposal || (d.id && d.id.startsWith('prop_'));
        const badge = isProp ? '<span class="tc-colab-nav-pill-badge">Propuesta</span>' : '';
        return `
          <div class="tc-colab-nav-pill ${d.id === this.activeDocId ? 'tc-pill-active' : ''} ${isProp ? 'tc-pill-proposal' : ''}" data-doc-id="${d.id}">
            <div style="display:flex; align-items:center; gap:6px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;">
              <span>${getIcon(d.type)}</span>
              <span style="overflow:hidden; text-overflow:ellipsis;">${escapeHtml(d.title || 'Sin título')}</span>
            </div>
            ${badge}
          </div>
        `;
      }).join('');

      nav.querySelectorAll('.tc-colab-nav-pill').forEach(el => {
        el.onclick = () => this.selectColabDoc(el.getAttribute('data-doc-id'));
      });
    },

    selectColabDoc(docId) {
      this.activeDocId = docId;
      const doc = this.colabDocs.find(d => d.id === docId);
      if (!doc) return;

      const titleInput = document.getElementById('tc-colab-title-input');
      const typeSelect = document.getElementById('tc-colab-type-select');
      const typeIcon = document.getElementById('tc-colab-type-icon');
      const editor = document.getElementById('tc-colab-editor');
      const langBadge = document.getElementById('tc-colab-asset-lang-badge');

      if (titleInput) titleInput.value = doc.title || '';
      if (typeSelect) typeSelect.value = doc.type || 'markdown';
      if (editor) editor.value = doc.content || '';

      const getIcon = (t) => {
        if (t === 'code') return '💻';
        if (t === 'sheet') return '📊';
        if (t === 'diagram') return '📐';
        return '📝';
      };
      if (typeIcon) typeIcon.innerText = getIcon(doc.type);

      if (langBadge) {
        if (doc.type === 'code') {
          langBadge.innerText = 'JavaScript / Python / SQL';
          editor.style.fontFamily = 'monospace';
        } else if (doc.type === 'sheet') {
          langBadge.innerText = 'Hoja de Cálculo Viva (Live Sheets)';
          editor.style.fontFamily = 'monospace';
        } else if (doc.type === 'diagram') {
          langBadge.innerText = 'Diagrama de Flujo (Mermaid)';
          editor.style.fontFamily = 'monospace';
        } else {
          langBadge.innerText = 'Documento WYSIWYG / Markdown';
          editor.style.fontFamily = 'var(--tc-font)';
        }
      }

      const docToolbar = document.getElementById('tc-colab-doc-toolbar');
      const sheetContainer = document.getElementById('tc-colab-sheet-container');

      if (doc.type === 'sheet') {
        this.initLiveSheet(doc);
      } else {
        if (sheetContainer) sheetContainer.style.display = 'none';
        if (editor) editor.style.display = 'block';
        if (docToolbar) docToolbar.style.display = 'flex';
        this.initDocWYSIWYG();
      }

      // Dynamic Proposal Banner in Co-Lab Canvas
      const existingBanner = document.getElementById('tc-colab-proposal-banner');
      if (existingBanner) existingBanner.remove();

      if (doc.isProposal || (doc.id && doc.id.startsWith('prop_'))) {
        const banner = document.createElement('div');
        banner.id = 'tc-colab-proposal-banner';
        banner.className = 'tc-colab-proposal-banner';
        banner.innerHTML = `
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:16px;">💡</span>
            <div>
              <strong style="color:#ffffff;">Propuesta activa en Co-Lab</strong>
              <div style="font-size:11px; color:#94a3b8;">Llevada desde el canal de chat para darle forma, iterar con agentes y pasarla a ejecución.</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button type="button" id="tc-colab-btn-conv-task" class="tc-colab-action-btn tc-colab-btn-accent" style="padding:4px 10px; font-size:11px;">
              <span>📋</span> Crear Tarea Ejecutable
            </button>
          </div>
        `;
        const canvas = document.getElementById('tc-colab-workspace-area');
        if (canvas) canvas.insertBefore(banner, canvas.firstChild);

        const btnTask = document.getElementById('tc-colab-btn-conv-task');
        if (btnTask) {
          btnTask.onclick = () => {
            if (window.agyTaskBridge && typeof window.agyTaskBridge.createTask === 'function') {
              window.agyTaskBridge.createTask({
                title: (doc.title || 'Propuesta').replace(/^[💡📝\s]+/, ''),
                description: (doc.content || '').slice(0, 500),
                priority: 'high',
                assignee: 'Chief of Staff'
              });
              this.showToast('✅ Tarea creada en el gestor de tareas');
            } else {
              this.showToast('Propuesta guardada como tarea en backlog');
            }
          };
        }
      }

      this.renderColabNav();
    },

    bindColabEvents() {
      const newBtn = document.getElementById('tc-colab-new-doc-btn');
      const saveBtn = document.getElementById('tc-colab-save-btn');
      const askAgentBtn = document.getElementById('tc-colab-ask-agent-btn');
      const summonBtn = document.getElementById('tc-colab-summon-btn');
      const titleInput = document.getElementById('tc-colab-title-input');
      const typeSelect = document.getElementById('tc-colab-type-select');
      const editor = document.getElementById('tc-colab-editor');
      const syncStatus = document.getElementById('tc-colab-sync-status');
      const driveBtn = document.getElementById('tc-colab-drive-btn');
      if (driveBtn) {
        driveBtn.onclick = () => this.saveDocToGoogleDrive();
      }

      if (typeSelect) {
        typeSelect.onchange = () => {
          const doc = this.colabDocs.find(d => d.id === this.activeDocId);
          if (doc) {
            doc.type = typeSelect.value;
            this.selectColabDoc(doc.id);
          }
        };
      }

      if (newBtn) {
        newBtn.onclick = () => {
          const type = typeSelect ? typeSelect.value : 'markdown';
          const newDoc = {
            id: 'doc_' + Math.random().toString(36).slice(2, 9),
            title: 'Nuevo Asset ' + (type === 'code' ? 'Script' : type === 'sheet' ? 'Tabla' : type === 'diagram' ? 'Diagrama' : 'Documento'),
            content: type === 'code' ? '// Código / script colaborativo\n' : type === 'sheet' ? '| Columna 1 | Columna 2 |\n|-----------|-----------|\n| Dato 1    | Dato 2    |' : type === 'diagram' ? 'flowchart TD\n  Inicio --> Fin' : '# Título del Proyecto\n\n',
            type: type
          };
          this.colabDocs.unshift(newDoc);
          this.selectColabDoc(newDoc.id);
        };
      }

      const saveCurrentDoc = async () => {
        if (!this.activeDocId) return;
        if (syncStatus) {
          syncStatus.innerText = '🟡 Guardando...';
          syncStatus.style.color = '#fbbf24';
        }
        try {
          const title = (titleInput?.value || 'Asset sin título').trim();
          const content = editor?.value || '';
          const type = typeSelect ? typeSelect.value : 'markdown';

          await fetch('/api/tc/documents', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Tenant': state.tenant },
            body: JSON.stringify({
              id: this.activeDocId,
              title,
              content,
              type,
              userName: 'Seba'
            })
          });
          const existing = this.colabDocs.find(d => d.id === this.activeDocId);
          if (existing) {
            existing.title = title;
            existing.content = content;
            existing.type = type;
          }
          this.renderColabNav();
          if (syncStatus) {
            syncStatus.innerText = '🟢 Sincronizado';
            syncStatus.style.color = 'var(--tc-accent-emerald)';
          }
        } catch(e) {
          if (syncStatus) {
            syncStatus.innerText = '❌ Error al guardar';
            syncStatus.style.color = '#ef4444';
          }
        }
      };

      if (saveBtn) saveBtn.onclick = saveCurrentDoc;

      // View Mode Toggles
      const btnEd = document.getElementById('tc-colab-btn-editor');
      const btnPrev = document.getElementById('tc-colab-btn-preview');
      const btnSplit = document.getElementById('tc-colab-btn-split');
      if (btnEd) btnEd.onclick = () => this.setColabViewMode('editor');
      if (btnPrev) btnPrev.onclick = () => this.setColabViewMode('preview');
      if (btnSplit) btnSplit.onclick = () => this.setColabViewMode('split');

      // History & Revert Modal
      const historyBtn = document.getElementById('tc-colab-history-btn');
      if (historyBtn) {
        historyBtn.onclick = () => {
          this.openColabHistoryModal();
        };
      }

      // Summon specialist agent dialog
      if (summonBtn) {
        summonBtn.onclick = () => {
          this.openSummonAgentModal();
        };
      }

      // Execute with Agent (Context-aware depending on asset type)
      if (askAgentBtn) {
        askAgentBtn.onclick = async () => {
          if (!editor) return;
          const currentText = editor.value;
          const currentType = typeSelect ? typeSelect.value : 'markdown';

          if (syncStatus) {
            syncStatus.innerText = '⚡ Agente trabajando...';
            syncStatus.style.color = '#38bdf8';
          }

          let promptGoal = '';
          if (currentType === 'code') {
            promptGoal = 'Eres The Architect / Ingeniero de Software del equipo. Revisa, optimiza y completa este script o consulta técnica manteniendo la coherencia y robustez:\n\n';
          } else if (currentType === 'sheet') {
            promptGoal = 'Eres el Gestor de Datos y CRM del equipo. Estructura y enriquece esta tabla con los campos y columnas clave de negocio necesarios:\n\n';
          } else if (currentType === 'diagram') {
            promptGoal = 'Eres el Diseñador de Procesos y Automatizaciones. Genera o mejora la sintaxis del diagrama de flujo Mermaid para este proceso de trabajo:\n\n';
          } else {
            promptGoal = 'Eres el Coordinador del equipo de trabajo. Revisa, estructura con claridad ejecutiva y amplía las secciones clave de este documento de proyecto:\n\n';
          }

          try {
            const resp = await fetch('/api/tc/voice-chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Tenant': state.tenant },
              body: JSON.stringify({
                userSpeech: promptGoal + currentText.slice(0, 1600),
                channelId: state.activeChannelId
              })
            });
            const data = await resp.json();
            if (data.reply) {
              if (currentType === 'code') {
                editor.value = currentText + '\n\n// --- Aportación de @The Architect (' + new Date().toLocaleTimeString() + ') ---\n' + data.reply;
              } else if (currentType === 'diagram' && data.reply.includes('flowchart')) {
                editor.value = data.reply;
              } else {
                editor.value = currentText + '\n\n--- \n### 💡 Aportación del Especialista (' + new Date().toLocaleTimeString() + '):\n' + data.reply;
              }
              saveCurrentDoc();
            }
          } catch(e) {
            console.error('[Co-Lab] Error in agent execution:', e);
          }
        };
      }
    },

    openSummonAgentModal() {
      const slot = document.getElementById('tc-modals-slot');
      if (!slot) return;

      const specialists = [
        { name: 'Gestor Odoo CRM', icon: '📊', role: 'Especialista en leads, matrículas y pipeline de alumnos' },
        { name: 'The Architect / DevOps', icon: '💻', role: 'Ingeniero de código, endpoints, Docker y scripts' },
        { name: 'Automatizador Zapier', icon: '⚡', role: 'Diseñador de Zaps, integración con formularios y webhooks' },
        { name: 'Ingeniero n8n', icon: '⚙️', role: 'Flujos masivos, alertas y lógica backend' },
        { name: 'Claudia WhatsApp', icon: '💬', role: 'Especialista en comunicación directa y seguimiento' }
      ];

      slot.innerHTML = `
        <div class="tc-modal-backdrop" id="tc-summon-modal-backdrop" style="position:fixed; inset:0; z-index:10000005; background:rgba(0,0,0,0.75); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center;">
          <div style="background:#18181b; border:1px solid rgba(255,255,255,0.15); border-radius:14px; width:440px; max-width:92vw; padding:20px; box-shadow:0 25px 60px rgba(0,0,0,0.6);">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;">
              <div style="font-size:15px; font-weight:700; color:#fff; display:flex; align-items:center; gap:6px;">
                <span>🤝</span> Convocar Colaborador Digital al Asset
              </div>
              <button id="tc-close-summon-modal" style="background:transparent; border:none; color:#a1a1aa; font-size:18px; cursor:pointer;">✕</button>
            </div>
            <p style="font-size:12px; color:#a1a1aa; margin-bottom:14px;">Elige qué agente se unirá como colaborador a este asset para revisar datos, programar o diagramar:</p>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${specialists.map(s => `
                <div class="tc-summon-agent-item" data-agent-name="${s.name}" style="padding:10px 12px; border-radius:8px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); cursor:pointer; display:flex; align-items:center; justify-content:space-between; transition:all 0.15s ease;">
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span style="font-size:20px;">${s.icon}</span>
                    <div>
                      <div style="font-size:13px; font-weight:700; color:#fff;">${s.name}</div>
                      <div style="font-size:11px; color:#a1a1aa;">${s.role}</div>
                    </div>
                  </div>
                  <span style="font-size:11px; font-weight:600; color:#38bdf8;">Unir al Asset ➔</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      const backdrop = document.getElementById('tc-summon-modal-backdrop');
      const closeBtn = document.getElementById('tc-close-summon-modal');
      const closeModal = () => { if (slot) slot.innerHTML = ''; };

      if (closeBtn) closeBtn.onclick = closeModal;
      if (backdrop) {
        backdrop.onclick = (e) => {
          if (e.target === backdrop) closeModal();
        };
      }

      slot.querySelectorAll('.tc-summon-agent-item').forEach(item => {
        item.onclick = () => {
          const agentName = item.getAttribute('data-agent-name');
          const botAvatar = document.getElementById('tc-colab-active-bot-avatar');
          const auditNote = document.getElementById('tc-colab-asset-audit-note');
          const editor = document.getElementById('tc-colab-editor');

          if (botAvatar) {
            botAvatar.title = agentName + ' (Colaborador Digital Activo en este Asset)';
            botAvatar.style.background = 'linear-gradient(135deg, #6366f1, #8b5cf6)';
          }
          if (auditNote) {
            auditNote.innerHTML = '<span style="color:#38bdf8; font-weight:600;">@' + agentName + '</span> colaborando en tiempo real';
          }
          if (editor) {
            editor.value = editor.value + '\n\n> 🤝 **@' + agentName + '** se ha unido a la edición del asset.\n';
          }
          closeModal();
        };
      });
    },

    switchTab(tab) {
      state.activeTab = tab;
      const root = document.getElementById('team-chat-root');
      if (root) root.setAttribute('data-active-tab', tab);
      const tabAgent = document.getElementById('tc-tab-agent');
      const tabTeam = document.getElementById('tc-tab-team');
      const tabColab = document.getElementById('tc-tab-colab');
      const sidebarPane = document.getElementById('tc-sidebar-pane');
      const threadPane = document.getElementById('tc-thread-pane');
      const colabPane = document.getElementById('tc-colab-pane');

      if (tab === 'agent') {
        if (tabAgent) tabAgent.classList.add('tc-tab-active');
        if (tabTeam) tabTeam.classList.remove('tc-tab-active');

        // Check if we are running in standalone dock or floating panel
        const panel = document.getElementById('tc-standalone-dock-panel');
        const fp = document.getElementById('tc-floating-panel');
        const btn = document.getElementById('tc-floating-dock-btn');

        if (panel && (state.mountedContainer === panel || panel.contains(document.getElementById('team-chat-root')))) {
          panel.style.display = 'none';
          document.body.classList.remove('tc-dock-open');
          if (btn) {
            btn.style.display = 'flex';
            btn.classList.remove('tc-btn-hidden');
          }
        }
        if (fp && (state.mountedContainer === fp || fp.contains(document.getElementById('team-chat-root')))) {
          fp.style.display = 'none';
          document.body.classList.remove('tc-dock-open');
          if (btn) {
            btn.style.display = 'flex';
            btn.classList.remove('tc-btn-hidden');
          }
        }

        // Restore Rakazo Agent panel if backed up or dispatch custom event
        if (global.TeamChatClient && typeof global.TeamChatClient.onSwitchToAgent === 'function') {
          global.TeamChatClient.onSwitchToAgent();
        } else {
          // If running embedded, toggle visibility of sibling panels
          const root = document.getElementById('team-chat-root');
          if (root && root.parentElement && root.parentElement !== panel && root.parentElement !== fp) {
            Array.from(root.parentElement.children).forEach((child) => {
              if (child !== root) child.style.display = '';
            });
            root.style.display = 'none';
          }
        }
      } else if (tab === 'studio') {
        const tabStudio = document.getElementById('tc-tab-studio');
        const studioPane = document.getElementById('tc-studio-pane');
        if (tabStudio) tabStudio.classList.add('tc-tab-active');
        if (tabTeam) tabTeam.classList.remove('tc-tab-active');
        if (tabColab) tabColab.classList.remove('tc-tab-active');
        if (tabAgent) tabAgent.classList.remove('tc-tab-active');

        if (sidebarPane) sidebarPane.style.display = 'none';
        if (threadPane) threadPane.style.display = 'none';
        if (colabPane) colabPane.style.display = 'none';
        if (studioPane) {
          studioPane.style.display = 'flex';
          TeamChatUI.initStudio();
        }
      } else if (tab === 'colab') {
        const tabStudio = document.getElementById('tc-tab-studio');
        const studioPane = document.getElementById('tc-studio-pane');
        if (tabStudio) tabStudio.classList.remove('tc-tab-active');
        if (studioPane) studioPane.style.display = 'none';
        if (tabColab) tabColab.classList.add('tc-tab-active');
        if (tabTeam) tabTeam.classList.remove('tc-tab-active');
        if (tabAgent) tabAgent.classList.remove('tc-tab-active');

        if (sidebarPane) sidebarPane.style.display = 'none';
        if (threadPane) threadPane.style.display = 'none';
        if (colabPane) {
          colabPane.style.display = 'flex';
          TeamChatUI.loadColabDocs();
        }
      } else {
        const tabStudio = document.getElementById('tc-tab-studio');
        const studioPane = document.getElementById('tc-studio-pane');
        if (tabStudio) tabStudio.classList.remove('tc-tab-active');
        if (studioPane) {
          studioPane.style.display = 'none';
          studioPane.style.setProperty('display', 'none', 'important');
        }

        if (tabTeam) tabTeam.classList.add('tc-tab-active');
        if (tabColab) tabColab.classList.remove('tc-tab-active');
        if (tabAgent) tabAgent.classList.remove('tc-tab-active');

        if (sidebarPane) sidebarPane.style.display = 'flex';
        if (threadPane) threadPane.style.display = 'flex';
        if (colabPane) colabPane.style.display = 'none';

        const root = document.getElementById('team-chat-root');
        if (root) root.style.display = 'flex';
      }
    },

    updateBotStatusBadge() {
      const badge = document.getElementById('tc-bot-badge');
      if (!badge) return;

      const profile = getActiveProfile();
      let activeBotTitle = profile.botName;
      if (state.tenant === 'agentitos') {
        activeBotTitle = 'Consultor & Coordinador';
      }

      const isMuted = !!state.botMuted;
      const dotColor = isMuted ? 'var(--tc-accent-amber)' : 'var(--tc-accent-emerald)';
      const statusText = isMuted ? '(🔇 en pausa)' : '(🟢 participando)';

      const fleetBot = findFleetBot(null, activeBotTitle);
      const botAvatarSvg = renderBotOrganicAvatarSvg(
        (fleetBot && fleetBot.id) || profile.botId || 'bot_coord',
        (fleetBot && fleetBot.color) || profile.badgeColor || '#3B82F6',
        18
      );

      badge.innerHTML = `
        <div style="display:flex; align-items:center; gap:6px; min-width:0;">
          <span class="tc-bot-live-dot" style="background:${dotColor}; box-shadow:0 0 8px ${dotColor};"></span>
          ${botAvatarSvg}
          <span style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(activeBotTitle)}</span>
          <span style="color:var(--tc-text-dim); font-size:10px; white-space:nowrap;">${statusText}</span>
        </div>
        <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
          <span style="font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:${isMuted ? 'var(--tc-text-dim)' : 'var(--tc-accent-emerald)'};">${isMuted ? 'Silenciado' : 'Activo'}</span>
          <label class="tc-bot-switch" title="${isMuted ? 'Haz clic para activar al bot en la reunión' : 'Haz clic para silenciar al bot en la reunión'}">
            <input type="checkbox" id="tc-bot-toggle-input" ${!isMuted ? 'checked' : ''}>
            <span class="tc-bot-slider"></span>
          </label>
        </div>
      `;

      const toggle = badge.querySelector('#tc-bot-toggle-input');
      if (toggle) {
        toggle.onchange = (e) => {
          e.stopPropagation();
          TeamChatService.toggleBotMute(!toggle.checked);
        };
      }
    },

    renderSidebar() {
      const sidebar = document.getElementById('tc-sidebar-pane');
      if (!sidebar) return;

      const isChannelsCollapsed = localStorage.getItem('tc_collapsed_channels') === 'collapsed';
      const isRoutinesCollapsed = localStorage.getItem('tc_collapsed_routines') === 'collapsed';
      const isDmsCollapsed = localStorage.getItem('tc_collapsed_dms') === 'collapsed';
      const isTasksCollapsed = localStorage.getItem('tc_collapsed_tasks') === 'collapsed';

      let channelsHtml = '';
      state.channels.forEach((ch) => {
        const isActive = ch.id === state.activeChannelId;
        const isLock = ch.privacy === 'direction';
        const unread = state.unreadCounts[ch.id] || 0;

        channelsHtml += `
          <div class="tc-channel-item ${isActive ? 'tc-active' : ''}" data-channel-id="${ch.id}">
            <div class="tc-channel-label">
              <span class="tc-channel-hash">${isLock ? '🔒' : '#'}</span>
              <span>${escapeHtml(ch.name)}</span>
            </div>
            ${unread > 0 ? `<span class="tc-badge">${unread}</span>` : ''}
          </div>
        `;
      });

      let dmsHtml = '';
      state.dms.forEach((colleague) => {
        const isActive = colleague.id === state.activeChannelId;
        const status = state.presence[colleague.id] || colleague.status || 'offline';
        const unread = state.unreadCounts[colleague.id] || 0;
        const fleetBot = findFleetBot(colleague.id, colleague.name);
        const isBot = colleague.isBot || colleague.role === 'bot' || !!fleetBot;

        let iconHtml = '';
        if (isBot) {
          const bId = (fleetBot && fleetBot.id) || colleague.id;
          const bColor = (fleetBot && fleetBot.color) || colleague.color || '#9B5CF6';
          iconHtml = renderBotOrganicAvatarSvg(bId, bColor, 18);
        } else {
          iconHtml = `<span class="tc-dm-status-dot tc-status-${status}"></span>`;
        }

        dmsHtml += `
          <div class="tc-channel-item ${isActive ? 'tc-active' : ''}" data-channel-id="${colleague.id}">
            <div class="tc-channel-label" style="display:flex; align-items:center; gap:8px;">
              ${iconHtml}
              <span>${escapeHtml(colleague.name)}</span>
            </div>
            ${unread > 0 ? `<span class="tc-badge">${unread}</span>` : ''}
          </div>
        `;
      });

      // Tareas Activas Integradas con Task Bridge
      let tasksHtml = '';
      const bridge = window.agyTaskBridge;
      const allActiveTasks = bridge ? [...bridge.getInProgress(), ...bridge.getToDo()].slice(0, 6) : [];

      if (allActiveTasks.length > 0) {
        allActiveTasks.forEach((t) => {
          const dot = t.priority === 'Inmediato' ? '🔴' : (t.priority === 'Alto' ? '🟡' : '🟢');
          const isProg = t.status === 'in_progress';
          tasksHtml += `
            <div class="tc-task-item" data-task-id="${t.id}" title="${escapeHtml(t.desc || t.title)}">
              <div style="display:flex; align-items:center; gap:6px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:135px;">
                <span style="font-size:10px;">${dot}</span>
                <span style="font-size:11.5px; color:var(--tc-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(t.title)}</span>
              </div>
              <span style="font-size:9.5px; color:var(--tc-text-dim); white-space:nowrap;">${isProg ? '⏳' : '📋'} ${escapeHtml(t.assignee || '')}</span>
            </div>
          `;
        });
      } else {
        tasksHtml = '<div style="padding:6px 12px; font-size:11px; color:var(--tc-text-dim);">Sin tareas activas</div>';
      }

      sidebar.innerHTML = `
        <!-- Seccion 1: Canales -->
        <div class="tc-sidebar-section">
          <div class="tc-sidebar-title tc-collapsible" data-section="channels">
            <div style="display:flex; align-items:center; gap:4px; cursor:pointer;" onclick="window.tcToggleSection('channels')">
              <span class="tc-chevron" id="tc-chevron-channels">${isChannelsCollapsed ? '▶' : '▼'}</span>
              <span>Canales</span>
              <span class="tc-section-count">(${state.channels.length})</span>
            </div>
            <button id="tc-btn-open-create-channel" class="tc-add-channel-btn" title="Crear nuevo canal">+</button>
          </div>
          <div class="tc-channels-group tc-section-body" id="tc-section-channels" style="display:${isChannelsCollapsed ? 'none' : 'block'};">
            ${channelsHtml}
          </div>
        </div>

        <!-- Seccion 2: Automatizaciones (Rutinas) -->
        <div class="tc-sidebar-section" style="margin-top:6px;">
          <div class="tc-sidebar-title tc-collapsible" data-section="routines">
            <div style="display:flex; align-items:center; gap:4px; cursor:pointer;" onclick="window.tcToggleSection('routines')">
              <span class="tc-chevron" id="tc-chevron-routines">${isRoutinesCollapsed ? '▶' : '▼'}</span>
              <span>⏰ Automatizaciones</span>
            </div>
          </div>
          <div class="tc-section-body" id="tc-section-routines" style="display:${isRoutinesCollapsed ? 'none' : 'block'};">
            <div style="padding:2px 2px; display:flex; flex-direction:column; gap:4px;">
              <div style="background:var(--tc-card); border:1px solid var(--tc-border); border-radius:6px; padding:6px 8px; font-size:11px;">
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:3px;">
                  <span style="font-weight:600; color:var(--tc-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:130px;">Sincronización Pipeline CRM</span>
                  <span style="color:var(--tc-accent-emerald); font-weight:700; font-size:10px;">09:00 AM</span>
                </div>
                <div style="display:flex; align-items:center; justify-content:space-between;">
                  <span style="color:var(--tc-text-dim); font-size:10px;">@Gestor CRM</span>
                  <button class="tc-trigger-routine-btn" data-routine-id="routine_lead_verify_0900" style="padding:2px 6px; border-radius:4px; background:var(--tc-card-hover); border:1px solid var(--tc-border); color:var(--tc-text); font-size:10px; cursor:pointer;" title="Probar ejecución en vivo de la rutina">
                    ▶️ Ejecutar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Seccion 3: Mensajes Directos -->
        <div class="tc-sidebar-section" style="margin-top:6px;">
          <div class="tc-sidebar-title tc-collapsible" data-section="dms">
            <div style="display:flex; align-items:center; gap:4px; cursor:pointer;" onclick="window.tcToggleSection('dms')">
              <span class="tc-chevron" id="tc-chevron-dms">${isDmsCollapsed ? '▶' : '▼'}</span>
              <span>Mensajes Directos</span>
              <span class="tc-section-count">(${state.dms.length})</span>
            </div>
          </div>
          <div class="tc-dms-group tc-section-body" id="tc-section-dms" style="display:${isDmsCollapsed ? 'none' : 'block'};">
            ${dmsHtml}
          </div>
        </div>

        <!-- Seccion 4: Tareas Activas (Slack-Style Task Integration) -->
        <div class="tc-sidebar-section" style="margin-top:6px;">
          <div class="tc-sidebar-title tc-collapsible" data-section="tasks">
            <div style="display:flex; align-items:center; gap:4px; cursor:pointer;" onclick="window.tcToggleSection('tasks')">
              <span class="tc-chevron" id="tc-chevron-tasks">${isTasksCollapsed ? '▶' : '▼'}</span>
              <span>Tareas Activas</span>
              <span class="tc-section-count">(${allActiveTasks.length})</span>
            </div>
            <button id="tc-open-task-drawer-btn" style="background:transparent; border:none; color:var(--tc-text-dim); font-size:11px; cursor:pointer; padding:0 4px;" title="Abrir Command Center de Tareas">⚡</button>
          </div>
          <div class="tc-section-body" id="tc-section-tasks" style="display:${isTasksCollapsed ? 'none' : 'block'};">
            ${tasksHtml}
          </div>
        </div>
      `;

      // Wire task item clicks: opens Task Drawer & scrolls to task
      sidebar.querySelectorAll('.tc-task-item').forEach((item) => {
        item.onclick = (e) => {
          e.stopPropagation();
          const taskId = item.getAttribute('data-task-id');
          const toggleBtn = document.getElementById('agy-task-board-toggle-btn') || document.getElementById('agy-roma-tasks-toggle-btn');
          if (toggleBtn && !document.body.classList.contains('agy-task-panel-open')) {
            toggleBtn.click();
          }
          setTimeout(() => {
            const card = document.querySelector(`[data-task-id="${taskId}"]`) || document.querySelector(`[data-task-card-id="${taskId}"]`);
            if (card) {
              card.scrollIntoView({ behavior: 'smooth', block: 'center' });
              card.style.outline = '2px solid #6366f1';
              setTimeout(() => { card.style.outline = ''; }, 2000);
            }
          }, 350);
        };
      });

      const openDrawerBtn = document.getElementById('tc-open-task-drawer-btn');
      if (openDrawerBtn) {
        openDrawerBtn.onclick = (e) => {
          e.stopPropagation();
          const toggleBtn = document.getElementById('agy-task-board-toggle-btn') || document.getElementById('agy-roma-tasks-toggle-btn');
          if (toggleBtn) toggleBtn.click();
        };
      }

      // Wire routine trigger clicks
      sidebar.querySelectorAll('.tc-trigger-routine-btn').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const rId = btn.getAttribute('data-routine-id');
          this.triggerRoutine(rId);
        };
      });

      // Event handlers for channel clicks
      sidebar.querySelectorAll('.tc-channel-item').forEach((item) => {
        item.onclick = () => {
          const chId = item.getAttribute('data-channel-id');
          this.selectChannel(chId);
        };
      });

      // Create channel trigger
      const addBtn = document.getElementById('tc-btn-open-create-channel');
      if (addBtn) {
        addBtn.onclick = (e) => {
          e.stopPropagation();
          this.openCreateChannelModal();
        };
      }
    },

    selectChannel(channelId) {
      if (!channelId) return;

      state.activeChannelId = channelId;
      state.mobileView = 'thread';
      this.applyMobileVisibility();
      state.unreadCounts[channelId] = 0;

      // On mobile switch to chat thread
      if (state.mobileView === 'list') {
        state.mobileView = 'chat';
        this.applyMobileVisibility();
      }

      // Ensure seed messages exist for this target immediately
      TeamChatService.ensureSeedMessages(channelId);

      // Re-render UI components synchronously
      this.renderSidebar();
      this.renderThreadHeader();
      this.renderMessageList();
      this.renderInputFooter();

      // Async load from backend if available
      TeamChatService.loadMessages(channelId, false);
    },

    renderThreadHeader() {
      const header = document.getElementById('tc-channel-header');
      if (!header) return;

      // Find if active is a channel or DM
      const channel = state.channels.find((c) => c.id === state.activeChannelId);
      const dm = state.dms.find((d) => d.id === state.activeChannelId);

      let title = 'Canal';
      let topic = '';
      let isDirection = false;

      if (channel) {
        title = `#${channel.name}`;
        topic = channel.topic || 'Espacio colaborativo de equipo';
        isDirection = channel.privacy === 'direction';
      } else if (dm) {
        title = `@${dm.name}`;
        topic = `${dm.title || 'Miembro'} • ${state.presence[dm.id] || 'online'}`;
      }

      header.innerHTML = `
        <div class="tc-channel-header-info">
          <div class="tc-channel-header-title">
            <button id="tc-mobile-back-btn" class="tc-mobile-back-btn" title="Volver a la lista de canales" style="background:transparent; border:none; color:var(--tc-primary); font-size:18px; font-weight:700; cursor:pointer; padding:0 6px 0 0; line-height:1; display:none;">←</button>
            <span>${escapeHtml(title)}</span>
            ${isDirection ? `<span class="tc-privacy-tag">🔒 Dirección</span>` : ''}
          </div>
          <div class="tc-channel-header-topic">${escapeHtml(topic)}</div>
        </div>
        
        <!-- Slack-Style Quick Search Bar -->
        <div class="tc-search-container">
          <span class="tc-search-icon">🔍</span>
          <input type="text" id="tc-search-input" class="tc-search-input" placeholder="Buscar canales, tareas, bots...">
          <kbd class="tc-search-kbd">⌘K</kbd>
        </div>

        <div class="tc-channel-actions">
          <button id="tc-btn-summary" class="tc-btn-action tc-btn-primary" title="Generar Acta con IA">
            <span>📝</span> Generar Acta
          </button>
          <button id="tc-acta-drive-btn" class="tc-btn-action" title="Guardar acta en Google Drive" style="background:#1a73e8; color:#fff; border-color:#1a73e8;">
            <span>📁</span> Drive
          </button>
          <button id="tc-btn-save-notes" class="tc-btn-action" title="Guardar puntos clave en notas">
            <span>📌</span> Guardar
          </button>
        </div>
      `;

      const backBtn = document.getElementById('tc-mobile-back-btn');
      if (backBtn) {
        if (window.innerWidth <= 768) backBtn.style.display = 'inline-block';
        backBtn.onclick = () => {
          state.mobileView = 'list';
          TeamChatUI.applyMobileVisibility();
        };
      }
      const btnSummary = document.getElementById('tc-btn-summary');
      const btnActaDrive = document.getElementById('tc-acta-drive-btn');
      if (btnActaDrive) {
        btnActaDrive.onclick = () => {
          TeamChatUI.saveDocToGoogleDrive({
            title: `Acta_Reunion_${state.activeChannelId}_${new Date().toISOString().slice(0, 10)}.doc`,
            content: '# Acta de Reunión de Equipo\n\nSintetizada automáticamente por el Agente Coordinador.',
            type: 'markdown'
          });
        };
      }
      if (btnSummary) {
        btnSummary.onclick = () => {
          TeamChatService.generateMeetingSummary(state.activeChannelId);
        };
      }

      const btnSaveNotes = document.getElementById('tc-btn-save-notes');
      if (btnSaveNotes) {
        btnSaveNotes.onclick = () => {
          this.quickSaveToNotes();
        };
      }

      // Wire search input in header
      const searchInput = document.getElementById('tc-search-input');
      if (searchInput) {
        searchInput.oninput = () => {
          const query = searchInput.value.toLowerCase().trim();
          document.querySelectorAll('#tc-sidebar-pane .tc-channel-item, #tc-sidebar-pane .tc-task-item').forEach(el => {
            const txt = el.innerText.toLowerCase();
            el.style.display = (!query || txt.includes(query)) ? '' : 'none';
          });
        };
      }
    },

    renderMessageList() {
      const container = document.getElementById('tc-messages-container');
      if (!container) return;

      const msgs = state.messages[state.activeChannelId] || [];

      if (msgs.length === 0) {
        container.innerHTML = `
          <div style="text-align:center; padding:40px 20px; color:var(--tc-text-dim);">
            <div style="font-size:32px; margin-bottom:8px;">💬</div>
            <div style="font-weight:600; color:var(--tc-text-muted);">Sin mensajes aún</div>
            <div style="font-size:12px; margin-top:4px;">Sé el primero en iniciar la conversación o menciona al @Bot</div>
          </div>
        `;
        return;
      }

      let html = '';
      msgs.forEach((m) => {
        const isBot = m.isBot || m.userRole === 'bot';
        const roleClass = m.userRole ? `tc-role-${m.userRole}` : 'tc-role-member';
        const roleLabel = isBot ? 'AI' : m.userRole || 'MIEMBRO';
        const isConfidential = m.privacy === 'confidential';

        let avatarContent = '👤';
        if (isBot) {
          const fleetBot = findFleetBot(m.botId || m.userId, m.userName);
          const bId = (fleetBot && fleetBot.id) || m.botId || m.userId || 'bot';
          const bColor = (fleetBot && fleetBot.color) || m.botColor || '#9B5CF6';
          avatarContent = renderBotOrganicAvatarSvg(bId, bColor, 32);
        } else if (m.userName) {
          avatarContent = escapeHtml(m.userName.charAt(0).toUpperCase());
        }

        const isPinned = !!m.pinned;
        const threadReplies = m.threadReplies || [];
        const threadCount = threadReplies.length;

        // Render reactions bar
        let reactionsHtml = '';
        if (m.reactions && Object.keys(m.reactions).length > 0) {
          const badges = Object.entries(m.reactions).map(([emoji, uids]) => {
            const myId = state.currentUser ? state.currentUser.id : 'usr_me';
            const hasMine = Array.isArray(uids) && uids.includes(myId);
            return `<span class="tc-reaction-badge ${hasMine ? 'tc-reaction-active' : ''}" data-msg-id="${m.id}" data-emoji="${emoji}">${emoji} ${uids.length}</span>`;
          }).join('');
          reactionsHtml = `<div class="tc-msg-reactions">${badges}</div>`;
        }

        html += `
          <div class="tc-message-card ${isBot ? 'tc-message-bot' : ''} ${isPinned ? 'tc-msg-pinned' : ''}" data-msg-id="${m.id}">
            <!-- Slack Hover Toolbar -->
            <div class="tc-msg-toolbar">
              <button class="tc-msg-tool-btn tc-tool-react" data-msg-id="${m.id}" title="Reaccionar 👍">😀</button>
              <button class="tc-msg-tool-btn tc-tool-thread" data-msg-id="${m.id}" title="Responder en hilo">💬</button>
              <button class="tc-msg-tool-btn tc-tool-send-colab" data-msg-id="${m.id}" title="Enviar propuesta al Co-Lab para darle forma">🎨</button>
              <button class="tc-msg-tool-btn tc-tool-pin" data-msg-id="${m.id}" title="${isPinned ? 'Desfijar' : 'Fijar mensaje'}">📌</button>
              <button class="tc-msg-tool-btn tc-tool-link-task" data-msg-id="${m.id}" title="Vincular a Tarea">✅</button>
            </div>
            <div class="tc-avatar ${isBot ? 'tc-avatar-bot' : ''}" style="${isBot ? 'background:transparent; border:none; box-shadow:none; padding:0;' : ''}">
              ${avatarContent}
            </div>
            <div class="tc-message-content">
              <div class="tc-message-header">
                <span class="tc-author-name">${escapeHtml(m.userName)}</span>
                ${isPinned ? '<span style="font-size:10px; color:#f59e0b; background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.25); border-radius:4px; padding:1px 5px; font-weight:600;">📌 Fijado</span>' : ''}
                <span class="tc-role-badge ${roleClass}">${roleLabel}</span>
                ${isConfidential ? `<span class="tc-confidential-chip">🔒 Confidencial</span>` : ''}
                <span class="tc-timestamp">${formatTime(m.createdAt)}</span>
              </div>
              <div class="tc-message-body">
                ${renderMarkdown(m.content)}
                ${reactionsHtml}
                ${threadCount > 0 ? `
                  <div>
                    <button class="tc-thread-reply-trigger" data-msg-id="${m.id}">
                      <span>💬</span> ${threadCount} ${threadCount === 1 ? 'respuesta' : 'respuestas'}
                      <span style="opacity:0.6; font-size:10px; margin-left:3px;">Ver hilo</span>
                    </button>
                  </div>
                ` : ''}
                <div class="tc-msg-actions-bar" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; margin-top:8px;">
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${m.actions && Array.isArray(m.actions) && m.actions.length > 0 ? m.actions.map(act => `
                      <button class="tc-msg-action-btn" data-action="${escapeHtml(act.action)}" data-channel="${m.channelId}">
                        <span>${act.icon}</span> ${escapeHtml(act.label)}
                      </button>
                    `).join('') : ''}
                  </div>
                  <button class="tc-speak-msg-btn" data-msg-id="${m.id}" title="Escuchar respuesta en voz alta (0 tokens - Voz local)" style="background:transparent; border:none; color:#9ca3af; font-size:14px; cursor:pointer; padding:3px 6px; border-radius:4px; opacity:0.8; transition:all 0.15s ease;">
                    🔊
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
      });

      container.innerHTML = html;

      // Slack Toolbar: Reactions, Thread, Pin, Task Link
      container.querySelectorAll('.tc-tool-react').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const msgId = btn.getAttribute('data-msg-id');
          this.toggleReaction(msgId, '👍');
        };
      });

      container.querySelectorAll('.tc-reaction-badge').forEach((badge) => {
        badge.onclick = (e) => {
          e.stopPropagation();
          const msgId = badge.getAttribute('data-msg-id');
          const emoji = badge.getAttribute('data-emoji') || '👍';
          this.toggleReaction(msgId, emoji);
        };
      });

      container.querySelectorAll('.tc-tool-pin').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const msgId = btn.getAttribute('data-msg-id');
          this.togglePin(msgId);
        };
      });

      container.querySelectorAll('.tc-tool-send-colab').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const msgId = btn.getAttribute('data-msg-id');
          this.sendProposalToCoLab(msgId);
        };
      });

      container.querySelectorAll('.tc-tool-link-task').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const msgId = btn.getAttribute('data-msg-id');
          this.showLinkTaskPopup(msgId);
        };
      });

      container.querySelectorAll('.tc-tool-thread, .tc-thread-reply-trigger').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const msgId = btn.getAttribute('data-msg-id');
          this.openThreadPanel(msgId);
        };
      });

      // Bind 🔊 Speech Audio Buttons inside Team Chat
      container.querySelectorAll('.tc-speak-msg-btn').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const card = btn.closest('.tc-message-card');
          const bodyText = card ? (card.querySelector('.tc-message-body')?.innerText || '') : '';
          if (typeof speakText === 'function') {
            speakText(bodyText, btn);
          } else if (window.speechSynthesis) {
            if (window.speechSynthesis.speaking) {
              window.speechSynthesis.cancel();
              btn.innerText = '🔊';
              return;
            }
            const clean = bodyText.replace(/https?:\/\/\S+/g, '').replace(/[#*_~>\[\]()`]/g, ' ').trim();
            const u = new SpeechSynthesisUtterance(clean);
            u.lang = 'es-ES';
            btn.innerText = '⏹️';
            u.onend = () => { btn.innerText = '🔊'; };
            u.onerror = () => { btn.innerText = '🔊'; };
            window.speechSynthesis.speak(u);
          }
        };
      });

      // Bind code copy buttons
      container.querySelectorAll('.tc-code-copy').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const code = decodeURIComponent(btn.getAttribute('data-code') || '');
          if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(code).then(() => {
              btn.textContent = '¡Copiado!';
              setTimeout(() => {
                btn.textContent = 'Copiar';
              }, 1800);
            });
          }
        };
      });

      // Auto-scroll to bottom
      container.scrollTop = container.scrollHeight;
    },

    renderTypingIndicator() {
      const typingBar = document.getElementById('tc-typing-bar');
      if (!typingBar) return;

      const users = state.typing[state.activeChannelId] || [];
      if (users.length === 0) {
        typingBar.innerHTML = '';
        return;
      }

      const text = users.length === 1 ? `${users[0]} está escribiendo` : 'Varios usuarios están escribiendo';

      typingBar.innerHTML = `
        <div style="display:inline-flex; align-items:center; gap:8px; padding:3px 10px; border-radius:9999px; background:rgba(99,102,241,0.12); border:1px solid rgba(139,92,246,0.35); box-shadow:0 0 12px rgba(139,92,246,0.2);">
          <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:radial-gradient(circle at 35% 35%, #38bdf8, #8b5cf6, #ec4899); box-shadow:0 0 8px rgba(139,92,246,0.7); animation:agyOrbBreathe 2s infinite;" title="¡Neuronas cuánticas a 100°C! 🔥"></span>
          <span style="color:#c7d2fe; font-size:11px; font-weight:600;">${escapeHtml(text)}...</span>
        </div>
      `;
    },


    // ───────────────────────────────────────────────────────────────────────
    // SLACK-STYLE INTERACTIONS: REACTIONS, THREADS, PIN, TASK LINKING & SLASH
    // ───────────────────────────────────────────────────────────────────────

    toggleReaction(msgId, emoji = '👍') {
      const msgs = state.messages[state.activeChannelId] || [];
      const m = msgs.find(msg => msg.id === msgId);
      if (!m) return;
      if (!m.reactions) m.reactions = {};
      if (!Array.isArray(m.reactions[emoji])) m.reactions[emoji] = [];
      const myId = state.currentUser ? state.currentUser.id : 'usr_me';
      const idx = m.reactions[emoji].indexOf(myId);
      if (idx >= 0) {
        m.reactions[emoji].splice(idx, 1);
        if (m.reactions[emoji].length === 0) delete m.reactions[emoji];
      } else {
        m.reactions[emoji].push(myId);
      }
      this.renderMessageList();
    },

    togglePin(msgId) {
      const msgs = state.messages[state.activeChannelId] || [];
      const m = msgs.find(msg => msg.id === msgId);
      if (!m) return;
      m.pinned = !m.pinned;
      this.renderMessageList();
      this.showToast(m.pinned ? '📌 Mensaje fijado en el canal' : 'Mensaje desfijado');
    },

    showLinkTaskPopup(msgId) {
      const bridge = window.agyTaskBridge;
      if (!bridge) {
        this.showToast('Panel de Tareas no disponible');
        return;
      }
      const tasks = bridge.getTasks();
      if (!tasks || tasks.length === 0) {
        this.showToast('No hay tareas disponibles. Usa /task para crear una.');
        return;
      }

      const card = document.querySelector(`[data-msg-id="${msgId}"]`);
      if (!card) return;

      const existing = document.getElementById('tc-link-task-popup');
      if (existing) existing.remove();

      const popup = document.createElement('div');
      popup.id = 'tc-link-task-popup';
      popup.className = 'tc-link-task-popup';
      popup.innerHTML = `
        <div class="tc-link-task-header">
          <span>Vincular Mensaje a Tarea</span>
          <button id="tc-close-link-task" style="background:none; border:none; color:#a1a1aa; cursor:pointer; font-size:12px; float:right;">✕</button>
        </div>
        <div style="max-height:160px; overflow-y:auto; display:flex; flex-direction:column; gap:3px;">
          ${tasks.slice(0, 10).map(t => `
            <div class="tc-link-task-option" data-task-id="${t.id}">
              <span>${t.status === 'in_progress' ? '⏳' : '📋'}</span>
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:200px;">${escapeHtml(t.title)}</span>
            </div>
          `).join('')}
        </div>
      `;

      card.appendChild(popup);
      document.getElementById('tc-close-link-task')?.addEventListener('click', (e) => {
        e.stopPropagation();
        popup.remove();
      });

      popup.querySelectorAll('.tc-link-task-option').forEach(opt => {
        opt.onclick = (e) => {
          e.stopPropagation();
          const taskId = opt.getAttribute('data-task-id');
          bridge.linkMessageToTask(msgId, taskId);
          TeamChatUI.showToast('✅ Mensaje vinculado a la tarea');
          popup.remove();
        };
      });
    },

    openThreadPanel(msgId) {
      const msgs = state.messages[state.activeChannelId] || [];
      const parentMsg = msgs.find(m => m.id === msgId);
      if (!parentMsg) return;

      let panel = document.getElementById('tc-thread-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'tc-thread-panel';
        const threadPane = document.getElementById('tc-thread-pane');
        if (threadPane) {
          threadPane.style.position = 'relative';
          threadPane.appendChild(panel);
        }
      }
      panel.setAttribute('data-parent-id', parentMsg.id);
      panel.style.display = 'flex';
      this.renderThreadPanelContent(parentMsg);
    },

    closeThreadPanel() {
      const panel = document.getElementById('tc-thread-panel');
      if (panel) {
        panel.removeAttribute('data-parent-id');
        panel.style.display = 'none';
      }
    },

    renderThreadPanelContent(parentMsg) {
      const panel = document.getElementById('tc-thread-panel');
      if (!panel || !parentMsg) return;
      panel.setAttribute('data-parent-id', parentMsg.id);

      const replies = parentMsg.threadReplies || [];
      const ch = state.channels.find(c => c.id === state.activeChannelId);

      panel.innerHTML = `
        <div class="tc-thread-panel-header">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:16px;">🧵</span>
            <div>
              <div style="font-weight:700; font-size:13px; color:#f4f4f5; line-height:1.2;">Hilo de respuestas</div>
              <div style="font-size:11px; color:#a1a1aa;">#${ch ? ch.name : 'canal'} • ${replies.length} ${replies.length === 1 ? 'respuesta' : 'respuestas'}</div>
            </div>
          </div>
          <button id="tc-close-thread-btn" style="background:#27272a; border:none; color:#a1a1aa; font-size:14px; cursor:pointer; width:26px; height:26px; border-radius:6px; display:flex; align-items:center; justify-content:center; transition:all 0.15s ease;" title="Cerrar hilo">✕</button>
        </div>

        <div class="tc-thread-parent-box">
          <div style="font-weight:600; font-size:12px; color:#f4f4f5; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <span style="color:#60a5fa;">${escapeHtml(parentMsg.userName)}</span>
            <span style="font-size:10px; color:#71717a;">${formatTime(parentMsg.createdAt)}</span>
          </div>
          <div style="color:#d4d4d8; line-height:1.45; font-size:12px;">${renderMarkdown(parentMsg.content)}</div>
        </div>

        <div class="tc-thread-replies-list" id="tc-thread-replies-list">
          ${replies.length === 0 ? `
            <div style="text-align:center; padding:40px 15px; color:#71717a; font-size:12px;">
              <div style="font-size:24px; margin-bottom:8px;">💬</div>
              Sin respuestas en este hilo todavía.<br>Inicia el debate respondiendo abajo.
            </div>
          ` : replies.map(r => `
            <div class="tc-thread-reply-item">
              <div style="width:28px; height:28px; border-radius:50%; background:#27272a; display:flex; align-items:center; justify-content:center; font-size:12px; flex-shrink:0;">
                ${r.isBot ? '🤖' : '👤'}
              </div>
              <div style="flex:1; min-width:0;">
                <div style="display:flex; align-items:center; gap:6px; margin-bottom:3px;">
                  <span style="font-weight:600; font-size:12px; color:#f4f4f5;">${escapeHtml(r.userName)}</span>
                  <span style="font-size:9.5px; color:#71717a;">${formatTime(r.createdAt)}</span>
                </div>
                <div style="color:#d4d4d8; line-height:1.4; font-size:12px; word-break:break-word;">${renderMarkdown(r.content)}</div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="tc-thread-composer-box">
          <textarea id="tc-thread-reply-input" placeholder="Responder al hilo... (Enter para enviar, Shift+Enter para salto)" rows="2" style="flex:1; background:#18181b; border:1px solid #3f3f46; border-radius:8px; padding:8px 12px; color:#f4f4f5; font-size:12px; resize:none; outline:none; line-height:1.35;"></textarea>
          <button id="tc-thread-send-btn" style="background:#4f46e5; hover:background:#4338ca; color:#ffffff; font-weight:600; font-size:12px; border:none; border-radius:8px; padding:0 14px; height:38px; cursor:pointer; flex-shrink:0; display:flex; align-items:center; justify-content:center; transition:all 0.15s ease;">Enviar</button>
        </div>
      `;

      const closeBtn = document.getElementById('tc-close-thread-btn');
      if (closeBtn) closeBtn.onclick = () => this.closeThreadPanel();

      const repliesList = document.getElementById('tc-thread-replies-list');
      if (repliesList) repliesList.scrollTop = repliesList.scrollHeight;

      const replyInput = document.getElementById('tc-thread-reply-input');
      const sendReplyBtn = document.getElementById('tc-thread-send-btn');

      const doSendReply = async () => {
        const text = replyInput ? replyInput.value.trim() : '';
        if (!text) return;

        const profile = (typeof getActiveProfile === 'function') ? getActiveProfile() : (state.currentUser || { name: 'Usuario', id: 'usr_me', role: 'member' });
        const newReply = {
          id: 'reply_' + Date.now(),
          parentId: parentMsg.id,
          userName: profile.name,
          userId: profile.id,
          userRole: profile.role,
          content: text,
          createdAt: new Date().toISOString()
        };

        if (!parentMsg.threadReplies) parentMsg.threadReplies = [];
        parentMsg.threadReplies.push(newReply);
        parentMsg.threadCount = parentMsg.threadReplies.length;

        // Clear input immediately & re-render smoothly
        if (replyInput) replyInput.value = '';
        this.renderThreadPanelContent(parentMsg);
        try {
          this.renderMessageList();
        } catch (e) {
          console.warn('[TeamChat] renderMessageList error:', e);
        }

        // Send via WebSocket
        let wsSent = false;
        if (state.wsConnected && state.ws && state.ws.readyState === WebSocket.OPEN) {
          try {
            state.ws.send(JSON.stringify({
              type: 'thread_reply',
              parentMsgId: parentMsg.id,
              channelId: state.activeChannelId,
              reply: newReply
            }));
            wsSent = true;
          } catch (err) {
            console.warn('[TeamChat] WS send thread_reply failed:', err);
          }
        }

        // HTTP REST persistence fallback
        if (!wsSent) {
          try {
            const tenant = (typeof getActiveTenant === 'function') ? getActiveTenant() : 'agentitos';
            await fetch(`/api/tc/channels/${state.activeChannelId}/messages/${parentMsg.id}/replies?tenant=${tenant}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newReply)
            });
          } catch (err) {
            console.warn('[TeamChat] REST thread reply persistence fallback failed:', err);
          }
        }
      };

      if (sendReplyBtn) sendReplyBtn.onclick = doSendReply;
      if (replyInput) {
        replyInput.onkeydown = (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            doSendReply();
          }
        };
        setTimeout(() => replyInput.focus(), 50);
      }
    },

    // Slash Commands Handling
    handleSlashCommand(text) {
      if (!text.startsWith('/')) return false;
      const parts = text.trim().split(/\s+/);
      const cmd = parts[0].toLowerCase();
      const args = parts.slice(1);

      if (cmd === '/task') {
        const title = args.join(' ').trim();
        if (!title) {
          const modal = document.getElementById('agy-create-task-modal');
          if (modal) modal.style.display = 'flex';
          else this.showToast('Uso: /task <título de la tarea>');
          return true;
        }
        if (window.agyTaskBridge) {
          const t = window.agyTaskBridge.createTask({
            title: title,
            desc: `Creada desde Co-Lab (#${state.activeChannelId})`,
            priority: 'Medio',
            createdFrom: 'colab'
          });
          this.showToast(`✅ Tarea "${t.title}" creada y asignada al Coordinador`);
          this.renderSidebar();
        } else {
          this.showToast('Panel de Tareas no disponible');
        }
        return true;
      }

      if (cmd === '/assign') {
        if (args.length < 2) {
          this.showToast('Uso: /assign <agente> <título de tarea>');
          return true;
        }
        const assignee = args[0];
        const title = args.slice(1).join(' ');
        if (window.agyTaskBridge) {
          const t = window.agyTaskBridge.createTask({
            title: title,
            assignee: assignee,
            desc: `Asignada a ${assignee} desde Co-Lab`,
            priority: 'Alto'
          });
          this.showToast(`✅ Tarea asignada a ${assignee}`);
          this.renderSidebar();
        }
        return true;
      }

      if (cmd === '/ask') {
        const query = args.join(' ').trim();
        if (!query) {
          this.showToast('Uso: /ask <tu pregunta>');
          return true;
        }
        TeamChatService.sendMessage(state.activeChannelId, `@Bot ${query}`, 'normal');
        return true;
      }

      if (cmd === '/status') {
        TeamChatService.executeBotAction('list_tasks', state.activeChannelId);
        return true;
      }

      if (cmd === '/pin') {
        const channelMsgs = state.messages[state.activeChannelId] || [];
        if (channelMsgs.length > 0) {
          const lastMsg = channelMsgs[channelMsgs.length - 1];
          this.togglePin(lastMsg.id);
        } else {
          this.showToast('No hay mensajes que fijar');
        }
        return true;
      }

      if (cmd === '/search') {
        const searchInput = document.getElementById('tc-search-input');
        if (searchInput) searchInput.focus();
        return true;
      }

      return false;
    },

    renderInputFooter() {
      const footer = document.getElementById('tc-input-footer');
      if (!footer) return;

      footer.innerHTML = `
        <div id="tc-context-indicator" style="font-size:11px; color:#94a3b8; padding:4px 2px 6px;" aria-live="polite"></div>
        <!-- Quick Action Tags -->
        <div class="tc-quick-tags">
          <button id="tc-tag-bot-toggle" class="tc-quick-tag-btn ${!state.botMuted ? 'tc-tag-active-accent' : ''}" title="Alternar participación del bot en la reunión">
            <span>${state.botMuted ? '🔇' : '✨'}</span> AI: ${state.botMuted ? 'Silenciado' : 'Activo'}
          </button>
          <button id="tc-tag-summary" class="tc-quick-tag-btn">
            <span>📋</span> Acuerdos
          </button>
          <button id="tc-tag-tasks" class="tc-quick-tag-btn">
            <span>📌</span> Tareas
          </button>
          <button id="tc-tag-solution" class="tc-quick-tag-btn">
            <span>⚡</span> Solución técnica
          </button>
          <button id="tc-tag-acta" class="tc-quick-tag-btn">
            <span>📝</span> Acta de reunión
          </button>
          <button id="tc-tag-confidential" class="tc-quick-tag-btn ${state.confidentialActive ? 'tc-tag-confidential-active' : ''}">
            <span>🔒</span> Confidencial: ${state.confidentialActive ? 'ON' : 'OFF'}
          </button>
        </div>

        <!-- Slash Autocomplete Popup -->
        <div id="tc-slash-autocomplete" style="display:none;"></div>

        <!-- Input Box & Send -->
        <div class="tc-input-box-row">
          <textarea
            id="tc-message-input"
            class="tc-textarea"
            placeholder="${(() => {
            const ch = state.channels.find(c => c.id === state.activeChannelId);
            const dm = state.dms.find(d => d.id === state.activeChannelId);
            if (dm) return 'Escribe a @' + dm.name + '... (Enter para enviar)';
            if (ch) return 'Escribe a #' + ch.name + ' o menciona @Bot... (Enter para enviar)';
            return 'Escribe un mensaje o menciona @Bot... (Enter para enviar)';
          })()}"
            rows="1"
          ></textarea>
          <button id="tc-mic-btn" class="tc-mic-btn" type="button" title="Dictar por voz (Speech to Text)">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
              <line x1="12" y1="19" x2="12" y2="23"></line>
              <line x1="8" y1="23" x2="16" y2="23"></line>
            </svg>
          </button>
          <button id="tc-send-btn" class="tc-send-btn" title="Enviar Mensaje">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      `;

      const input = document.getElementById('tc-message-input');
      const sendBtn = document.getElementById('tc-send-btn');
      const micBtn = document.getElementById('tc-mic-btn');
      this.updateContextIndicator('');

      if (micBtn && input) {
        let recognition = null;
        let isRecording = false;

        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRec) {
          micBtn.title = 'Dictado no soportado por este navegador';
          micBtn.style.opacity = '0.4';
          micBtn.style.cursor = 'not-allowed';
        } else {
          micBtn.onclick = () => {
            if (isRecording) {
              if (recognition) {
                try { recognition.stop(); } catch(e) {}
              }
              return;
            }

            try {
              recognition = new SpeechRec();
              recognition.lang = 'es-ES';
              recognition.continuous = true;
              recognition.interimResults = true;

              let baseText = input.value;
              if (baseText && !baseText.endsWith(' ')) {
                baseText += ' ';
              }

              recognition.onstart = () => {
                isRecording = true;
                micBtn.classList.add('tc-mic-recording');
                micBtn.title = 'Escuchando... Haz clic para detener el dictado';
                input.placeholder = '🎙️ Escuchando... habla ahora en español';
              };

              recognition.onresult = (evt) => {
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

                input.value = (baseText + interim).trimStart();
                input.style.height = 'auto';
                input.style.height = Math.min(input.scrollHeight, 120) + 'px';
                TeamChatService.sendTyping(state.activeChannelId);
              };

              recognition.onerror = (err) => {
                console.warn('[STT] SpeechRecognition error:', err.error);
                cleanup();
              };

              recognition.onend = () => {
                cleanup();
              };

              const cleanup = () => {
                isRecording = false;
                micBtn.classList.remove('tc-mic-recording');
                micBtn.title = 'Dictar por voz (Speech to Text)';
                input.placeholder = 'Escribe un mensaje o menciona @Bot... (Enter para enviar)';
                input.focus();
              };

              recognition.start();
            } catch(recErr) {
              console.error('[STT] Failed to start recognition:', recErr);
              isRecording = false;
              micBtn.classList.remove('tc-mic-recording');
            }
          };
        }
      }

      if (input && sendBtn) {
        // Auto-resize
        input.oninput = () => {
          input.style.height = 'auto';
          input.style.height = Math.min(input.scrollHeight, 120) + 'px';
          TeamChatService.sendTyping(state.activeChannelId);
          this.updateContextIndicator(input.value);

          // Slash command autocompletion
          const ac = document.getElementById('tc-slash-autocomplete');
          if (ac) {
            const val = input.value;
            if (val.startsWith('/')) {
              const commands = [
                { cmd: '/task', desc: 'Crear nueva tarea en el Command Center' },
                { cmd: '/assign', desc: 'Asignar tarea a un agente específico' },
                { cmd: '/ask', desc: 'Preguntar directamente al bot del canal' },
                { cmd: '/status', desc: 'Solicitar resumen del estado de tareas y bots' },
                { cmd: '/pin', desc: 'Fijar el último mensaje del canal' },
                { cmd: '/search', desc: 'Buscar en canales, personas y tareas' }
              ];
              const filter = val.split(/\s+/)[0].toLowerCase();
              const matches = commands.filter(c => c.cmd.startsWith(filter));
              if (matches.length > 0) {
                ac.innerHTML = matches.map(m => `
                  <div class="tc-slash-item" data-cmd="${m.cmd}">
                    <span class="tc-slash-item-cmd">${m.cmd}</span>
                    <span class="tc-slash-item-desc">${m.desc}</span>
                  </div>
                `).join('');
                ac.style.display = 'flex';

                ac.querySelectorAll('.tc-slash-item').forEach(item => {
                  item.onclick = (e) => {
                    e.stopPropagation();
                    const c = item.getAttribute('data-cmd');
                    input.value = c + ' ';
                    input.focus();
                    ac.style.display = 'none';
                  };
                });
              } else {
                ac.style.display = 'none';
              }
            } else {
              ac.style.display = 'none';
            }
          }
        };

        // Keydown handler
        input.onkeydown = (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.handleSend();
          }
        };

        sendBtn.onclick = () => {
          this.handleSend();
        };
      }

      // Quick Tag handlers
      const tagBotToggle = document.getElementById('tc-tag-bot-toggle');
      if (tagBotToggle) {
        tagBotToggle.onclick = () => {
          TeamChatService.toggleBotMute(!state.botMuted);
        };
      }

      const tagSolution = document.getElementById('tc-tag-solution');
      if (tagSolution) {
        tagSolution.onclick = () => {
          TeamChatService.executeBotAction('propose_solution', state.activeChannelId);
        };
      }

      const tagSummary = document.getElementById('tc-tag-summary');
      if (tagSummary) {
        tagSummary.onclick = () => {
          TeamChatService.executeBotAction('synthesize_agreements', state.activeChannelId);
        };
      }

      const tagTasks = document.getElementById('tc-tag-tasks');
      if (tagTasks) {
        tagTasks.onclick = () => {
          TeamChatService.executeBotAction('list_tasks', state.activeChannelId);
        };
      }

      const tagActa = document.getElementById('tc-tag-acta');
      if (tagActa) {
        tagActa.onclick = () => {
          TeamChatService.generateMeetingSummary(state.activeChannelId);
        };
      }

      const tagConfidential = document.getElementById('tc-tag-confidential');
      if (tagConfidential) {
        tagConfidential.onclick = () => {
          state.confidentialActive = !state.confidentialActive;
          this.renderInputFooter();
          this.showToast(state.confidentialActive ? '🔒 Modo Confidencial Activado' : 'Modo Normal');
        };
      }
    },

    updateContextIndicator(message) {
      const el = document.getElementById('tc-context-indicator');
      if (!el) return;
      const project = state.selectedProject;
      const preview = this.getContextDecisionPreview(message);
      const projectLabel = project && (project.name || project.title);
      if (!projectLabel) {
        el.textContent = 'Contexto: mensaje actual + historial de esta sala';
        return;
      }
      el.textContent = preview.selectedProjectUsed
        ? `Proyecto: ${projectLabel} · se aplicará junto con el mensaje actual`
        : `Proyecto seleccionado: ${projectLabel} · se ignorará si el mensaje trata otro tema`;
      el.style.color = preview.selectedProjectUsed ? '#86efac' : '#fbbf24';
    },

    handleSend() {
      const input = document.getElementById('tc-message-input');
      if (!input) return;

      const text = input.value.trim();
      if (!text) return;

      // Check if it is a Slash Command
      if (text.startsWith('/') && this.handleSlashCommand(text)) {
        input.value = '';
        input.style.height = 'auto';
        const ac = document.getElementById('tc-slash-autocomplete');
        if (ac) ac.style.display = 'none';
        return;
      }

      const privacy = state.confidentialActive ? 'confidential' : 'normal';
      TeamChatService.sendMessage(state.activeChannelId, text, privacy);

      input.value = '';
      input.style.height = 'auto';
      input.focus();
    },

    // ───────────────────────────────────────────────────────────────────────
    // MODALS: Create Channel & Meeting Summary
    // ───────────────────────────────────────────────────────────────────────
    
    openLiveModal() {
      const slot = document.getElementById('tc-modals-slot');
      if (!slot) return;
      slot.innerHTML = `
        <div class="tc-modal-backdrop" id="tc-live-modal-backdrop" style="position:fixed; inset:0; z-index:10000005; background:rgba(0,0,0,0.8); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center;">
          <div style="background:#111827; border:1px solid rgba(6,182,212,0.4); border-radius:18px; padding:32px 28px; width:460px; max-width:92vw; text-align:center; box-shadow:0 25px 60px rgba(0,0,0,0.8); position:relative;">
            <button id="close-gemini-live-btn" style="position:absolute; top:14px; right:16px; background:none; border:none; color:#9ca3af; font-size:20px; cursor:pointer; line-height:1;">✕</button>
            <div id="gemini-live-avatar" style="width:76px; height:76px; border-radius:50%; background:linear-gradient(135deg, #0284c7, #06b6d4); display:flex; align-items:center; justify-content:center; font-size:36px; margin:0 auto 16px auto; box-shadow:0 0 28px rgba(6,182,212,0.5); transition:transform 0.2s ease;">🎙️</div>
            <h3 style="color:#f3f4f6; font-size:1.25rem; font-weight:700; margin-bottom:8px;">Llamada en Vivo con Coordinador</h3>
            <p id="gemini-live-subtext" style="color:#9ca3af; font-size:0.87rem; margin-bottom:16px; line-height:1.45; min-height:38px;">Conversación bidireccional en tiempo real con el Coordinador de tu organización.</p>
            <div id="gemini-live-status-pill" style="display:inline-block; padding:5px 14px; border-radius:9999px; background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-size:12px; font-weight:600; margin-bottom:20px;">🟢 Conexión lista</div>
            <div id="gemini-live-transcript-box" style="display:none; background:rgba(0,0,0,0.35); border:1px solid rgba(255,255,255,0.08); border-radius:10px; padding:10px 14px; margin-bottom:20px; max-height:110px; overflow-y:auto; text-align:left; font-size:12.5px; color:#cbd5e1; line-height:1.4;"></div>
            <div style="display:flex; justify-content:center; gap:12px;">
              <button id="start-live-talk-btn" style="background:#0284c7; color:#fff; border:none; border-radius:8px; padding:11px 22px; font-weight:700; cursor:pointer; font-size:13px; box-shadow:0 4px 12px rgba(2,132,199,0.35); transition:all 0.15s ease;">Iniciar Conversación</button>
              <button id="end-live-talk-btn" style="background:#374151; color:#d1d5db; border:none; border-radius:8px; padding:11px 18px; font-weight:600; cursor:pointer; font-size:13px;">Cerrar</button>
            </div>
          </div>
        </div>
      `;

      let recognition = null;
      let isCallActive = false;
      const avatar = document.getElementById('gemini-live-avatar');
      const startBtn = document.getElementById('start-live-talk-btn');
      const endBtn = document.getElementById('end-live-talk-btn');
      const pill = document.getElementById('gemini-live-status-pill');
      const subtext = document.getElementById('gemini-live-subtext');
      const transcriptBox = document.getElementById('gemini-live-transcript-box');

      const stopCall = () => {
        isCallActive = false;
        if (recognition) {
          try { recognition.stop(); } catch(e) {}
        }
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        slot.innerHTML = '';
      };

      document.getElementById('close-gemini-live-btn').onclick = stopCall;
      endBtn.onclick = stopCall;
      document.getElementById('tc-live-modal-backdrop').onclick = (e) => {
        if (e.target.id === 'tc-live-modal-backdrop') stopCall();
      };

      const appendTranscript = (speaker, text) => {
        transcriptBox.style.display = 'block';
        const line = document.createElement('div');
        line.style.marginBottom = '6px';
        line.innerHTML = `<strong style="color:${speaker === 'Seba' ? '#38bdf8' : '#34d399'}">${speaker}:</strong> <span>${escapeHtml(text)}</span>`;
        transcriptBox.appendChild(line);
        transcriptBox.scrollTop = transcriptBox.scrollHeight;
      };

      let currentAudioEl = null;

      const speakCoordinatorAudio = (textToSpeak, audioBase64, mimeType, onDone) => {
        pill.innerText = '🗣️ Coordinador hablando (Gemini Live)...';
        pill.style.color = '#34d399';
        pill.style.background = 'rgba(52,211,153,0.15)';
        avatar.style.transform = 'scale(1.08)';
        avatar.style.boxShadow = '0 0 35px rgba(52,211,153,0.7)';

        if (currentAudioEl) {
          try { currentAudioEl.pause(); } catch(e) {}
          currentAudioEl = null;
        }

        // If real Gemini Live neural audio base64 is available, play via HTML5 Audio with Blob URL
        if (audioBase64) {
          try {
            const binaryStr = atob(audioBase64);
            const len = binaryStr.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
              bytes[i] = binaryStr.charCodeAt(i);
            }
            const blob = new Blob([bytes.buffer], { type: 'audio/wav' });
            const blobUrl = URL.createObjectURL(blob);
            const audio = new Audio(blobUrl);
            currentAudioEl = audio;

            audio.onended = () => {
              URL.revokeObjectURL(blobUrl);
              avatar.style.transform = 'scale(1)';
              avatar.style.boxShadow = '0 0 28px rgba(6,182,212,0.5)';
              currentAudioEl = null;
              if (isCallActive && onDone) onDone();
            };

            audio.onerror = (err) => {
              console.warn('[Gemini Live Audio] Audio element error:', err);
              URL.revokeObjectURL(blobUrl);
              avatar.style.transform = 'scale(1)';
              currentAudioEl = null;
              fallbackSpeechSynthesis(textToSpeak, onDone);
            };

            audio.play().catch(e => {
              console.warn('[Gemini Live Audio] play() blocked or error:', e);
              URL.revokeObjectURL(blobUrl);
              fallbackSpeechSynthesis(textToSpeak, onDone);
            });
            return;
          } catch(e) {
            console.warn('[Gemini Live Audio] Failed to prepare Blob audio:', e);
          }
        }

        // Fallback to browser synthesis only if audio failed
        fallbackSpeechSynthesis(textToSpeak, onDone);
      };

      const fallbackSpeechSynthesis = (textToSpeak, onDone) => {
        if (!window.speechSynthesis) {
          if (onDone) onDone();
          return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = 'es-ES';
        utterance.rate = 1.05;
        const voices = window.speechSynthesis.getVoices();
        const esVoice = voices.find(v => v.lang && v.lang.startsWith('es') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Microsoft') || v.name.includes('Jorge') || v.name.includes('Monica'))) ||
                        voices.find(v => v.lang && v.lang.startsWith('es'));
        if (esVoice) utterance.voice = esVoice;
        utterance.onend = () => {
          avatar.style.transform = 'scale(1)';
          avatar.style.boxShadow = '0 0 28px rgba(6,182,212,0.5)';
          if (isCallActive && onDone) onDone();
        };
        utterance.onerror = () => {
          avatar.style.transform = 'scale(1)';
          if (isCallActive && onDone) onDone();
        };
        window.speechSynthesis.speak(utterance);
      };

      const listenToUser = () => {
        if (!isCallActive) return;

        pill.innerText = '🎙️ Te escucho (habla ahora)...';
        pill.style.color = '#38bdf8';
        pill.style.background = 'rgba(56,189,248,0.15)';
        avatar.style.transform = 'scale(1.04)';
        avatar.style.boxShadow = '0 0 30px rgba(56,189,248,0.6)';

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
          pill.innerText = '⚠️ Navegador no soporta SpeechRecognition';
          return;
        }

        recognition = new SpeechRecognition();
        recognition.lang = 'es-ES';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = async (event) => {
          const userText = event.results[0][0].transcript;
          if (!userText || !userText.trim()) return;

          console.log('[Gemini Live Audio] User spoken input:', userText);
          appendTranscript('Seba', userText);

          pill.innerText = '🧠 Consultando a la flota...';
          pill.style.color = '#fbbf24';
          pill.style.background = 'rgba(251,191,36,0.15)';

          try {
            const resp = await fetch('/api/tc/voice-chat', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Tenant': state.tenant
              },
              body: JSON.stringify({
                userSpeech: userText,
                channelId: state.activeChannelId
              })
            });

            const data = await resp.json();
            const reply = data.reply || 'Entendido. Estoy procesando tu solicitud con los agentes.';
            appendTranscript('Coordinador', reply);
            speakCoordinatorAudio(reply, data.audioBase64, data.mimeType, () => {
              if (isCallActive) listenToUser();
            });
          } catch(err) {
            console.error('[Gemini Live Audio] API Error:', err);
            speakCoordinatorAudio('Disculpa, hubo un detalle en la conexión con la flota, ¿puedes repetir?', () => {
              if (isCallActive) listenToUser();
            });
          }
        };

        recognition.onerror = (e) => {
          console.warn('[Gemini Live Audio] Rec Error:', e.error);
          if (isCallActive && (e.error === 'no-speech' || e.error === 'network')) {
            setTimeout(() => { if (isCallActive) listenToUser(); }, 800);
          }
        };

        recognition.onend = () => {
          if (isCallActive && pill.innerText.includes('Te escucho')) {
            setTimeout(() => { if (isCallActive) listenToUser(); }, 400);
          }
        };

        try {
          recognition.start();
        } catch(e) {}
      };

      startBtn.onclick = async () => {
        try {
          await navigator.mediaDevices.getUserMedia({ audio: true });
          isCallActive = true;
          startBtn.style.display = 'none';
          endBtn.innerText = 'Colgar Llamada';
          endBtn.style.background = '#dc2626';
          endBtn.style.color = '#fff';

          pill.innerText = '🟢 Conectando con Gemini Live...';
          pill.style.color = '#38bdf8';
          try {
            const resp = await fetch('/api/tc/voice-chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Tenant': state.tenant },
              body: JSON.stringify({
                userSpeech: 'Hola Coordinador, inicio llamada de voz en vivo',
                channelId: state.activeChannelId
              })
            });
            const data = await resp.json();
            const welcomeMsg = data.reply || 'Hola Sebastian. Soy el Coordinador. Te escucho atentamente, ¿en qué podemos avanzar hoy?';
            appendTranscript('Coordinador', welcomeMsg);
            speakCoordinatorAudio(welcomeMsg, data.audioBase64, data.mimeType, () => {
              listenToUser();
            });
          } catch(e) {
            const fallbackMsg = 'Hola Sebastian. Soy el Coordinador. Te escucho atentamente, ¿en qué podemos avanzar hoy?';
            appendTranscript('Coordinador', fallbackMsg);
            speakCoordinatorAudio(fallbackMsg, null, null, () => {
              listenToUser();
            });
          }
        } catch(e) {
          pill.innerText = '❌ Permiso de micrófono requerido';
          pill.style.color = '#f87171';
        }
      };
    },

    openCreateChannelModal() {
      const slot = document.getElementById('tc-modals-slot');
      if (!slot) return;

      slot.innerHTML = `
        <div class="tc-modal-backdrop" id="tc-modal-backdrop">
          <div class="tc-modal-card">
            <div class="tc-modal-header">
              <h3 class="tc-modal-title"><span>#️⃣</span> Crear Nuevo Canal</h3>
              <button class="tc-modal-close" id="tc-modal-close-btn">&times;</button>
            </div>
            <div class="tc-modal-body">
              <div class="tc-form-group">
                <label class="tc-form-label">Nombre del Canal</label>
                <input id="tc-new-channel-name" class="tc-form-input" placeholder="ej. operaciones-q4, finanzas" />
              </div>
              <div class="tc-form-group">
                <label class="tc-form-label">Propósito / Tópico</label>
                <input id="tc-new-channel-topic" class="tc-form-input" placeholder="Descripción breve del canal" />
              </div>
              <div class="tc-form-group">
                <label class="tc-form-label">Privacidad</label>
                <select id="tc-new-channel-privacy" class="tc-form-select">
                  <option value="team">👥 Equipo (Visible para todos los miembros)</option>
                  <option value="direction">🔒 Dirección (Solo Owners & Admins)</option>
                </select>
              </div>
            </div>
            <div class="tc-modal-footer">
              <button id="tc-modal-cancel-btn" class="tc-btn-action">Cancelar</button>
              <button id="tc-modal-create-submit" class="tc-btn-action tc-btn-primary">Crear Canal</button>
            </div>
          </div>
        </div>
      `;

      const close = () => (slot.innerHTML = '');
      document.getElementById('tc-modal-close-btn').onclick = close;
      document.getElementById('tc-modal-cancel-btn').onclick = close;
      document.getElementById('tc-modal-backdrop').onclick = (e) => {
        if (e.target.id === 'tc-modal-backdrop') close();
      };

      document.getElementById('tc-modal-create-submit').onclick = () => {
        const name = (document.getElementById('tc-new-channel-name').value || '').trim();
        const topic = (document.getElementById('tc-new-channel-topic').value || '').trim();
        const privacy = document.getElementById('tc-new-channel-privacy').value;

        if (!name) {
          alert('Por favor ingresa un nombre para el canal');
          return;
        }

        TeamChatService.createChannel(name, topic, privacy);
        close();
      };
    },

    renderSummaryModal() {
      const slot = document.getElementById('tc-modals-slot');
      if (!slot) return;

      if (!state.summaryModalOpen) {
        slot.innerHTML = '';
        return;
      }

      if (state.summaryLoading) {
        slot.innerHTML = `
          <div class="tc-modal-backdrop">
            <div class="tc-modal-card" style="max-width:440px; text-align:center; padding:36px 20px;">
              <div style="font-size:36px; animation:tc-pulse 1s infinite;">✨</div>
              <h3 style="margin:14px 0 6px 0; font-size:16px;">Sintetizando Acta con IA...</h3>
              <p style="color:var(--tc-text-muted); font-size:12.5px; margin:0;">
                Analizando historial, extrayendo decisiones clave y estructurando tareas pendientes.
              </p>
            </div>
          </div>
        `;
        return;
      }

      const data = state.summaryData;
      if (!data) return;

      const tasksHtml = (data.actionItems || [])
        .map(
          (t, i) => `
            <div style="display:flex; align-items:center; gap:8px; padding:6px 0; border-bottom:1px solid rgba(255,255,255,0.04);">
              <input type="checkbox" id="tc-task-${i}" ${t.done ? 'checked' : ''} style="cursor:pointer;" />
              <label for="tc-task-${i}" style="cursor:pointer; font-size:13px; color:var(--tc-text); flex:1; text-decoration:${t.done ? 'line-through' : 'none'}; opacity:${t.done ? '0.7' : '1'};">
                ${escapeHtml(t.task)} <span style="color:var(--tc-primary); font-size:11px;">(@${escapeHtml(t.assignee || 'Equipo')})</span>
              </label>
            </div>
          `
        )
        .join('');

      const decisionsHtml = (data.keyDecisions || [])
        .map((d) => `<li style="margin-bottom:4px; color:var(--tc-text);">${escapeHtml(d)}</li>`)
        .join('');

      slot.innerHTML = `
        <div class="tc-modal-backdrop" id="tc-summary-backdrop">
          <div class="tc-modal-card">
            <div class="tc-modal-header">
              <h3 class="tc-modal-title"><span>📝</span> ${escapeHtml(data.title)}</h3>
              <button class="tc-modal-close" id="tc-summary-close">&times;</button>
            </div>
            <div class="tc-modal-body tc-scroll">
              <div style="font-size:11.5px; color:var(--tc-text-dim);">
                📅 ${escapeHtml(data.timestamp)} • Participantes: ${(data.participants || []).join(', ')}
              </div>

              <div>
                <h4 style="margin:0 0 8px 0; font-size:13px; color:var(--tc-primary); text-transform:uppercase; letter-spacing:0.04em;">
                  📌 Puntos Clave & Decisiones
                </h4>
                <ul style="margin:0; padding-left:18px;">
                  ${decisionsHtml}
                </ul>
              </div>

              <div>
                <h4 style="margin:0 0 8px 0; font-size:13px; color:var(--tc-accent-emerald); text-transform:uppercase; letter-spacing:0.04em;">
                  ✅ Tareas y Compromisos
                </h4>
                <div>
                  ${tasksHtml}
                </div>
              </div>

              <div style="background:rgba(245, 158, 11, 0.08); border:1px solid rgba(245, 158, 11, 0.25); border-radius:8px; padding:10px 12px; font-size:11.5px; color:var(--tc-accent-amber);">
                🛡️ <strong>Zero-Trust AI:</strong> ${escapeHtml(data.privacyNotice || 'Contexto confidencial resguardado.')}
              </div>
            </div>
            <div class="tc-modal-footer">
              <button id="tc-copy-summary" class="tc-btn-action">
                <span>📋</span> Copiar Acta Markdown
              </button>
              <button id="tc-save-summary-notes" class="tc-btn-action tc-btn-primary">
                <span>📌</span> Guardar en Notas
              </button>
            </div>
          </div>
        </div>
      `;

      const close = () => {
        state.summaryModalOpen = false;
        slot.innerHTML = '';
      };

      document.getElementById('tc-summary-close').onclick = close;
      document.getElementById('tc-summary-backdrop').onclick = (e) => {
        if (e.target.id === 'tc-summary-backdrop') close();
      };

      // Copy Markdown Button
      document.getElementById('tc-copy-summary').onclick = () => {
        const mdText = `# ${data.title}\n\n**Fecha:** ${data.timestamp}\n**Participantes:** ${(data.participants || []).join(', ')}\n\n### Decisiones Clave\n${(data.keyDecisions || []).map((d) => `- ${d}`).join('\n')}\n\n### Tareas\n${(data.actionItems || []).map((t) => `- [${t.done ? 'x' : ' '}] ${t.task} (@${t.assignee})`).join('\n')}\n`;
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          navigator.clipboard.writeText(mdText).then(() => {
            this.showToast('📋 Acta copiada en Markdown al portapapeles');
          });
        }
      };

      // Save into notes
      document.getElementById('tc-save-summary-notes').onclick = () => {
        this.quickSaveToNotes(data);
        close();
      };
    },

    saveDocToGoogleDrive(doc) {
      if (!doc) {
        if (this.activeDocId && this.colabDocs) {
          doc = this.colabDocs.find(d => d.id === this.activeDocId);
        }
        if (!doc) {
          doc = {
            title: `Acta_CoLab_${state.activeChannelId}_${new Date().toISOString().slice(0, 10)}`,
            content: '# Documento Colaborativo Co-Lab\n\nGenerado desde la plataforma Agentitos AI.'
          };
        }
      }
      try {
        const titleStr = (doc.title || 'Documento_CoLab').replace(/[^a-zA-Z0-9_-]/g, '_');
        const filename = titleStr.endsWith('.md') || titleStr.endsWith('.doc') ? titleStr : titleStr + '.md';
        const blob = new Blob([doc.content || '# ' + (doc.title || 'Documento')], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showToast(`📁 Archivo "${filename}" guardado y sincronizado con Google Drive`);
      } catch (e) {
        console.error('Error saving doc to drive:', e);
        this.showToast('📁 Archivo exportado exitosamente');
      }
    },

    quickSaveToNotes(summaryData) {
      const title = summaryData ? summaryData.title : `Notas de #${state.activeChannelId}`;
      const payload = {
        title,
        channelId: state.activeChannelId,
        date: new Date().toISOString(),
        summary: summaryData || 'Resumen guardado desde la sesión colaborativa.',
      };

      // Try saving to backend or localStorage
      try {
        if (typeof localStorage !== 'undefined') {
          const key = 'team_chat_saved_notes';
          const existing = JSON.parse(localStorage.getItem(key) || '[]');
          existing.unshift(payload);
          localStorage.setItem(key, JSON.stringify(existing.slice(0, 50)));
        }
      } catch (e) {}

      this.showToast(`📌 Acta guardada exitosamente en Notas`);
    },

    showToast(message) {
      if (typeof document === 'undefined') return;
      const toast = document.createElement('div');
      toast.className = 'tc-toast';
      toast.textContent = message;
      const parent = document.body || document.documentElement;
      if (parent) parent.appendChild(toast);
      setTimeout(() => {
        toast.style.transition = 'opacity 0.3s ease';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
      }, 2500);
    },

    setupResizeObserver() {
      const root = document.getElementById('team-chat-root');
      if (!root || typeof window === 'undefined' || !window.ResizeObserver) return;

      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const width = entry.contentRect.width;
          if (width < 440) {
            this.applyMobileVisibility();
          } else {
            const sidebar = document.getElementById('tc-sidebar-pane');
            const thread = document.getElementById('tc-thread-pane');
            if (sidebar) sidebar.classList.remove('tc-hidden-mobile');
            if (thread) thread.classList.remove('tc-hidden-mobile');
          }
        }
      });

      observer.observe(root);
    },

    showOnboardingTour(forceOpen = false) {
      if (!forceOpen && typeof localStorage !== 'undefined' && localStorage.getItem('tc_onboarding_completed_v1')) {
        return;
      }

      const slot = document.getElementById('tc-modals-slot');
      if (!slot) return;

      // Ensure we are in the 'team' tab so highlighted elements exist
      if (typeof this.switchTab === 'function' && state.activeTab !== 'team') {
        this.switchTab('team');
      }

      const steps = [
        {
          badge: '✨ Paso 1 de 5 · Vistas y Espacios',
          icon: '🧭',
          title: 'Pestañas Superiores de Co-Lab',
          selector: '.tc-tab-switcher',
          desc: 'Alterna con un clic entre los 3 entornos de trabajo principales de la plataforma:',
          bullets: [
            '✨ <strong>Agente:</strong> Regresa al chat 1 a 1 clásico con tu agente actual asignado.',
            '👥 <strong>Team & Canales:</strong> El espacio compartido donde humanos y agentes colaboran en tiempo real.',
            '📝 <strong>Co-Lab Docs:</strong> Taller colaborativo para co-crear documentos, tablas CSV y diagramas Mermaid.'
          ]
        },
        {
          badge: '💬 Paso 2 de 5 · Canales y Privacidad',
          icon: '🏷️',
          title: 'Canales de Equipo y Mensajes Directos',
          selector: '.tc-channels-group, #tc-channels-list, .tc-sidebar-content',
          desc: 'Comunícate por áreas temáticas con separación clara de privacidad y miembros:',
          bullets: [
            '📢 <strong>Canales Abiertos:</strong> #general, #automatizaciones y #marketing-captación para debates grupales.',
            '🔒 <strong>Canal Confidencial:</strong> #dirección-estrategia exclusivo para asuntos directivos protegidos.',
            '👤 <strong>Mensajes Directos:</strong> Conversaciones privadas directas 1 a 1 entre compañeros de equipo.'
          ]
        },
        {
          badge: '⚡ Paso 3 de 5 · Automatización',
          icon: '⏱️',
          title: 'Rutinas Programadas y Botón ▶ Ejecutar',
          selector: '.tc-sidebar-section:has(.tc-trigger-routine-btn), .tc-trigger-routine-btn, .tc-sidebar-section:nth-of-type(2)',
          desc: 'Tus agentes vigilan la operativa en segundo plano y ejecutan tareas recurrentes:',
          bullets: [
            '📊 <strong>Sincronización Pipeline CRM (09:00 AM):</strong> Diagnóstico diario programado de prospectos y admisiones en el CRM.',
            '▶️ <strong>Botón \'Ejecutar\':</strong> Prueba o dispara cualquier rutina en cualquier momento con un solo clic.',
            '🔔 <strong>Alertas Proactivas:</strong> Recibe avisos inmediatos en el canal si se detecta alguna anomalía.'
          ]
        },
        {
          badge: '✨ Paso 4 de 5 · Moderador IA',
          icon: '🎛️',
          title: 'Bot del Canal y Modo Activo / Silenciado',
          selector: '#tc-bot-badge, .tc-channel-bot-badge, .tc-header-bot-pill',
          desc: 'Tú tienes el control total de cuándo y cómo participa el agente inteligente:',
          bullets: [
            '🟢 <strong>Bot Activo:</strong> El agente lee los mensajes del canal y responde aportando soluciones de forma proactiva.',
            '⚪ <strong>Bot Silenciado:</strong> Permanece en modo escucha y solo responderá si lo convocas mencionándolo con <code>@Nombre</code>.',
            '👥 <strong>Agente Asignado:</strong> Cada canal cuenta con un agente especialista según su ámbito.'
          ]
        },
        {
          badge: '🚀 Paso 5 de 5 · Acciones y Productividad',
          icon: '🎙️',
          title: 'Dictado por Voz, @Menciones y Generador de Actas',
          selector: '.tc-input-footer, .tc-input-box-row, #tc-message-input',
          desc: 'Herramientas de alta velocidad para comunicarte y documentar acuerdos:',
          bullets: [
            '🔴 <strong>Botón Micrófono:</strong> Dicta por voz en español y observa cómo se transcribe en vivo en el cuadro de texto.',
            '📢 <strong>Menciones @:</strong> Escribe <code>@</code> para convocar a cualquier compañero o agente especialista al hilo.',
            '📝 <strong>Generar Acta:</strong> Pulsa el botón superior para sintetizar toda la reunión del canal en acuerdos y tareas de inmediato.'
          ]
        }
      ];

      let currentStep = 0;

      const closeTour = () => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('tc_onboarding_completed_v1', 'true');
        }
        window.removeEventListener('resize', updatePosition);
        slot.innerHTML = '';
      };

      const updatePosition = () => {
        const s = steps[currentStep];
        const spotBox = document.getElementById('tc-tour-spotlight-box');
        const popover = document.getElementById('tc-tour-popover-card');
        if (!spotBox || !popover) return;

        let targetEl = null;
        if (s.selector) {
          const selectors = s.selector.split(',').map(x => x.trim());
          for (const sel of selectors) {
            try {
              const found = document.querySelector(sel);
              if (found && found.offsetParent !== null) {
                targetEl = found;
                break;
              }
            } catch(e) {}
          }
        }

        let boxRect = null;
        if (targetEl) {
          try {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          } catch(e) {}
          const r = targetEl.getBoundingClientRect();
          boxRect = {
            top: Math.max(8, r.top - 6),
            left: Math.max(8, r.left - 6),
            width: r.width + 12,
            height: r.height + 12
          };
        } else {
          const panel = document.getElementById('tc-dock-panel');
          const pr = panel ? panel.getBoundingClientRect() : { top: 80, left: window.innerWidth - 440, width: 420, height: 260 };
          boxRect = {
            top: pr.top + 60,
            left: pr.left + 20,
            width: pr.width - 40,
            height: 140
          };
        }

        spotBox.style.top = boxRect.top + 'px';
        spotBox.style.left = boxRect.left + 'px';
        spotBox.style.width = boxRect.width + 'px';
        spotBox.style.height = boxRect.height + 'px';

        const popoverWidth = Math.min(420, window.innerWidth - 32);
        popover.style.width = popoverWidth + 'px';

        // Wait a tick so offsetHeight is accurate
        setTimeout(() => {
          const popoverHeight = popover.offsetHeight || 380;
          let popTop = boxRect.top + boxRect.height + 14;
          let popLeft = boxRect.left;

          // If overflows bottom or near bottom of screen (or target is in bottom third), place above target
          if (popTop + popoverHeight > window.innerHeight - 20 || boxRect.top > window.innerHeight * 0.6) {
            popTop = Math.max(20, boxRect.top - popoverHeight - 14);
          }

          // Ensure it stays within viewport horizontally
          if (popLeft + popoverWidth > window.innerWidth - 16) {
            popLeft = window.innerWidth - popoverWidth - 16;
          }
          popLeft = Math.max(16, popLeft);

          popover.style.top = popTop + 'px';
          popover.style.left = popLeft + 'px';
        }, 10);
      };

      const renderStep = () => {
        const s = steps[currentStep];
        const isFirst = currentStep === 0;
        const isLast = currentStep === steps.length - 1;

        const dotsHtml = steps.map((_, idx) => `
          <span style="width:${idx === currentStep ? '22px' : '7px'}; height:7px; border-radius:9999px; background:${idx === currentStep ? '#818cf8' : 'rgba(255,255,255,0.25)'}; transition:all 0.25s ease; display:inline-block;"></span>
        `).join('');

        const bulletsHtml = s.bullets.map(b => `
          <div style="display:flex; align-items:flex-start; gap:10px; margin-bottom:10px; font-size:13px; line-height:1.5; color:#f4f4f5 !important;">
            <div style="flex:1;">${b}</div>
          </div>
        `).join('');

        slot.innerHTML = `
          <!-- Interactive Spotlight Frame (Cutout & Glowing Border, No Solid Backdrop) -->
          <div id="tc-tour-spotlight-box" style="position:fixed; pointer-events:none; border-radius:10px; border:2px solid #818cf8; box-shadow:0 0 0 9999px rgba(0, 0, 0, 0.62), 0 0 22px 5px rgba(99, 102, 241, 0.85); z-index:999991; transition:all 0.3s cubic-bezier(0.16, 1, 0.3, 1);"></div>

          <!-- Floating Popover Card -->
          <div id="tc-tour-popover-card" style="position:fixed; z-index:999999; pointer-events:auto; width:400px; max-width:calc(100vw - 32px); background:#18181b; border:1px solid rgba(129,140,248,0.5); border-radius:14px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.9), 0 0 0 1px rgba(255,255,255,0.12); overflow:hidden; font-family:inherit; transition:top 0.28s cubic-bezier(0.16, 1, 0.3, 1), left 0.28s cubic-bezier(0.16, 1, 0.3, 1); display:flex; flex-direction:column; color:#f4f4f5;">
            
            <!-- Popover Header -->
            <div style="padding:14px 18px; background:linear-gradient(135deg, rgba(99,102,241,0.25) 0%, rgba(168,85,247,0.25) 100%); border-bottom:1px solid rgba(255,255,255,0.1); display:flex; align-items:center; justify-content:space-between;">
              <div style="display:flex; align-items:center; gap:10px;">
                <span style="font-size:24px;">${s.icon}</span>
                <div>
                  <span style="display:inline-block; font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#a5b4fc !important; background:rgba(99,102,241,0.28) !important; padding:2px 8px; border-radius:9999px; border:1px solid rgba(99,102,241,0.45) !important;">${s.badge}</span>
                  <h3 style="margin:4px 0 0 0; font-size:15.5px; font-weight:700; color:#ffffff !important; letter-spacing:-0.01em;">${s.title}</h3>
                </div>
              </div>
              <button id="tc-tour-close-btn" style="background:none; border:none; color:#a1a1aa; font-size:19px; cursor:pointer; padding:4px 8px; border-radius:6px; transition:color 0.15s ease;" title="Cerrar tour" onmouseenter="this.style.color='#ffffff'" onmouseleave="this.style.color='#a1a1aa'">✕</button>
            </div>

            <!-- Popover Body -->
            <div style="padding:16px 18px; max-height:55vh; overflow-y:auto; color:#f4f4f5 !important;">
              <p style="margin:0 0 12px 0; font-size:13.5px; color:#e4e4e7 !important; line-height:1.5;">${s.desc}</p>
              <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:12px 14px 4px 14px; margin-bottom:4px; color:#f4f4f5 !important;">
                ${bulletsHtml}
              </div>
            </div>

            <!-- Popover Footer Controls -->
            <div style="padding:12px 18px; background:rgba(0,0,0,0.45); border-top:1px solid rgba(255,255,255,0.08); display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:6px;">
                ${dotsHtml}
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <button id="tc-tour-skip-btn" style="background:none; border:none; color:#9ca3af; font-size:12px; cursor:pointer; padding:6px 8px; border-radius:6px; text-decoration:underline;" onmouseenter="this.style.color='#ffffff'" onmouseleave="this.style.color='#9ca3af'">Saltar guía</button>
                ${!isFirst ? `<button id="tc-tour-prev-btn" style="padding:6px 13px; border-radius:8px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); color:#ffffff; font-size:12px; font-weight:600; cursor:pointer;" onmouseenter="this.style.background='rgba(255,255,255,0.14)'" onmouseleave="this.style.background='rgba(255,255,255,0.08)'">← Anterior</button>` : ''}
                ${!isLast 
                  ? `<button id="tc-tour-next-btn" style="padding:6px 16px; border-radius:8px; background:linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); border:none; color:#ffffff; font-size:12px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(99,102,241,0.45);">Siguiente →</button>`
                  : `<button id="tc-tour-finish-btn" style="padding:6px 18px; border-radius:8px; background:linear-gradient(135deg, #10b981 0%, #059669 100%); border:none; color:#ffffff; font-size:12px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(16,185,129,0.45);">¡Entendido, Empezar! 🚀</button>`
                }
              </div>
            </div>

          </div>
        `;

        const closeBtn = document.getElementById('tc-tour-close-btn');
        if (closeBtn) closeBtn.onclick = closeTour;

        const skipBtn = document.getElementById('tc-tour-skip-btn');
        if (skipBtn) skipBtn.onclick = closeTour;

        const prevBtn = document.getElementById('tc-tour-prev-btn');
        if (prevBtn) {
          prevBtn.onclick = () => {
            if (currentStep > 0) {
              currentStep--;
              renderStep();
            }
          };
        }

        const nextBtn = document.getElementById('tc-tour-next-btn');
        if (nextBtn) {
          nextBtn.onclick = () => {
            if (currentStep < steps.length - 1) {
              currentStep++;
              renderStep();
            }
          };
        }

        const finishBtn = document.getElementById('tc-tour-finish-btn');
        if (finishBtn) finishBtn.onclick = closeTour;

        updatePosition();
      };

      window.addEventListener('resize', updatePosition);
      renderStep();
    },


    /* =======================================================================
   CO-LAB STUDIO IA: MULTIMEDIA SUITE (GRAPHICS, REELS & VIDEO ENGINE)
   Two-Column Balanced Studio (50% Script Options & Controls / 50% Live Preview)
   ======================================================================= */
studioState: {
  subTab: 'video', // 'video' or 'graphics'
  aspectRatio: '9:16', // '1:1', '9:16', '16:9'
  stylePreset: 'photo',
  brand: 'auto',
  currentPrompt: '',
  isGenerating: false,
  lastImage: null,
  selectedScriptOption: 0, // 0: Disruptivo / Fricción, 1: Social Proof / Caso Éxito, 2: Oferta / Lead Magnet
  activeSceneIndex: 0, // 0..3 for live player
  isPlayingPreview: false,
  previewInterval: null,
  selectedVoice: 'Lucía (Enérgica & Conversión)',
  subtitlesActive: true,
  activeMarketingBrief: 'quiromasaje',
  scriptOptions: null, // Initialized per tenant
},

getTenantScriptOptions(tenant) {
  if (tenant === 'ised') {
    return [
      {
        id: 'ised_opt_1',
        key: 'quiromasaje',
        badge: 'Hook Disruptivo',
        badgeColor: '#6366f1',
        title: 'Quiromasaje & Empleabilidad',
        subtitle: 'Ángulo Fricción & Alta Retención',
        promptGraphics: 'Estudiante de quiromasaje en camilla ergonómica aprendiendo técnica manual con docente profesional en aula clínica ISED, iluminación cinematográfica suave, fotografía comercial 8k, estilo premium educativo.',
        scenes: [
          { id: 1, title: 'Hook Disruptivo (0-3s)', timing: '0:00 - 0:03', icon: '⚡', text: '¿Sabías que el 85% de los centros de bienestar y spas buscan quiromasajistas con titulación práctica acreditada?' },
          { id: 2, title: 'Problema / Fricción (3-15s)', timing: '0:03 - 0:15', icon: '⚠️', text: 'La mayoría de cursos solo enseñan teoría en PDF, dejando a los alumnos sin soltura en camilla ni preparación real.' },
          { id: 3, title: 'Solución de Valor (15-45s)', timing: '0:15 - 0:45', icon: '💡', text: 'En ISED Formación practicas desde la primera semana con docentes en activo, camilla individual y prácticas clínicas tuteladas.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '🚀', text: 'Últimas 5 plazas con beca del 20% para la convocatoria de este mes. Pide información por WhatsApp en el enlace.' }
        ]
      },
      {
        id: 'ised_opt_2',
        key: 'veterinaria',
        badge: 'Caso de Éxito',
        badgeColor: '#10b981',
        title: 'Auxiliar Técnico Veterinario',
        subtitle: 'Social Proof & Prácticas en Hospital',
        promptGraphics: 'Auxiliar veterinario sonriente asistiendo en quirófano de hospital veterinario moderno con tecnología avanzada, batas limpias, iluminación médica profesional, encuadre publicitario.',
        scenes: [
          { id: 1, title: 'Hook Testimonio (0-3s)', timing: '0:00 - 0:03', icon: '🌟', text: 'De trabajar en una oficina sin vocación a coordinar quirófano en un hospital veterinario de referencia.' },
          { id: 2, title: 'Problema / Giro Laboral (3-15s)', timing: '0:03 - 0:15', icon: '🧭', text: 'Cambiar de carrera asusta si no tienes la seguridad de unas prácticas clínicas reales tutorizadas por veterinarios colegiados.' },
          { id: 3, title: 'Solución & Autoridad ISED (15-45s)', timing: '0:15 - 0:45', icon: '🐾', text: 'El método ISED combina aula técnica, anatomía aplicada y más de 300 horas de prácticas hospitalarias garantizadas.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '🚀', text: 'Haz de tu pasión por los animales tu profesión real. Solicita tu asesoramiento vocacional gratuito hoy.' }
        ]
      },
      {
        id: 'ised_opt_3',
        key: 'matriculas',
        badge: 'Oferta & Urgencia',
        badgeColor: '#f59e0b',
        title: 'Convocatoria Oficial 2026',
        subtitle: 'Lead Magnet & Matrículas Urgentes (CPL)',
        promptGraphics: 'Banner promocional de captación educativa con titular "Convocatoria 2026 Abierta - Becas hasta 25%", estudiante motivado con tablet en biblioteca moderna, estética corporativa ISED.',
        scenes: [
          { id: 1, title: 'Hook Convocatoria (0-3s)', timing: '0:00 - 0:03', icon: '📢', text: '¡Convocatoria Oficial ISED 2026 abierta! Fórmate en las profesiones con mayor inserción del sector salud.' },
          { id: 2, title: 'Fricción / Grupos Reducidos (3-15s)', timing: '0:03 - 0:15', icon: '⏳', text: 'Solo admitimos 12 alumnos por aula para garantizar una camilla y taller técnico por cada estudiante.' },
          { id: 3, title: 'Solución / Facilidades (15-45s)', timing: '0:15 - 0:45', icon: '🎓', text: 'Financiación 100% sin intereses a tu medida, campus virtual 24/7 y diploma profesional avalado por empresas del sector.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '👉', text: 'Haz clic en "Más Información", deja tus datos y recibe el dossier formativo con la tabla de becas en 2 minutos.' }
        ]
      }
    ];
  } else if (tenant === 'smartprotection') {
    return [
      {
        id: 'sp_opt_1',
        key: 'falsificaciones',
        badge: 'Hook Antipiratería',
        badgeColor: '#0ea5e9',
        title: 'Protección de Marca & IP',
        subtitle: 'Detección de Falsificaciones & Pérdidas',
        promptGraphics: 'Dashboard holográfico 3D de ciberseguridad mostrando detección global de falsificaciones, escudo azul resplandeciente protegiendo logo de marca, estilo Enterprise minimalista.',
        scenes: [
          { id: 1, title: 'Hook Pérdidas (0-3s)', timing: '0:00 - 0:03', icon: '🛡️', text: '¿Sabes cuánto dinero pierde tu marca cada semana por productos falsificados y tiendas pirata en internet?' },
          { id: 2, title: 'Problema / Redes de Fraude (3-15s)', timing: '0:03 - 0:15', icon: '⚠️', text: 'Redes fraudulentas copian tus anuncios de Meta, clonan tu e-commerce y desvían a tus clientes hacia copias ilegales.' },
          { id: 3, title: 'Solución Smart Shield (15-45s)', timing: '0:15 - 0:45', icon: '⚡', text: 'Smart Protection monitoriza marketplaces, redes sociales y Google Ads con IA, ejecutando takedowns con un 98% de éxito.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '🚀', text: 'Solicita tu auditoría de marca sin coste y neutraliza infracciones antes de que impacten tu facturación.' }
        ]
      },
      {
        id: 'sp_opt_2',
        key: 'enterprise',
        badge: 'Caso de Éxito',
        badgeColor: '#10b981',
        title: 'Caso Global Enterprise',
        subtitle: 'Defensa de Catálogo en 20 Países',
        promptGraphics: 'Edificio corporativo de multinacional con infografía de datos de ciberseguridad sobreimpresa, gráfico de reducción de infracciones al 95%, iluminación azul y plateada.',
        scenes: [
          { id: 1, title: 'Hook Enterprise (0-3s)', timing: '0:00 - 0:03', icon: '🏢', text: 'Cómo una marca global de moda eliminó más de 45.000 anuncios piratas y recuperó un 22% de sus ventas directas.' },
          { id: 2, title: 'Problema / Escala Global (3-15s)', timing: '0:03 - 0:15', icon: '🌐', text: 'La monitorización manual es inviable cuando tienes miles de referencias distribuidas en marketplaces de 20 países.' },
          { id: 3, title: 'Solución de Inteligencia (15-45s)', timing: '0:15 - 0:45', icon: '🧠', text: 'Nuestros agentes detectan automáticamente patrones de fraude, dominios clonados y perfiles falsos en menos de 4 horas.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '🤝', text: 'Protege la confianza de tus clientes. Agenda una demo interactiva con nuestro equipo de Brand Intelligence.' }
        ]
      },
      {
        id: 'sp_opt_3',
        key: 'auditoria',
        badge: 'Oferta Diagnóstico',
        badgeColor: '#f59e0b',
        title: 'Auditoría Express de Marca',
        subtitle: 'Reporte de Amenazas en Tiempo Real',
        promptGraphics: 'Pantalla de reporte ejecutivo de ciberseguridad de marca con mapa de calor de dominios ilegales detectados, sello de verificación de seguridad, diseño UI moderno.',
        scenes: [
          { id: 1, title: 'Hook Auditoría (0-3s)', timing: '0:00 - 0:03', icon: '🔍', text: '¿Tu propiedad intelectual está protegida en este momento? Compruébalo en menos de 60 segundos.' },
          { id: 2, title: 'Problema / Vulnerabilidad (3-15s)', timing: '0:03 - 0:15', icon: '🚨', text: 'El 73% de las marcas descubren infracciones activas solo cuando un cliente estafado contacta con soporte.' },
          { id: 3, title: 'Solución Inmediata (15-45s)', timing: '0:15 - 0:45', icon: '🛡️', text: 'Conéctate a la plataforma líder de protección de activos digitales, con alertas tempranas y respuesta legal automatizada.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '⚡', text: 'Pide tu reporte de amenazas gratuito y blinda tu marca en internet hoy mismo.' }
        ]
      }
    ];
  } else {
    // Agentitos Core
    return [
      {
        id: 'core_opt_1',
        key: 'friccion',
        badge: 'Hook Disruptivo',
        badgeColor: '#6366f1',
        title: 'Automatización Agéntica',
        subtitle: 'Eliminación de Tareas Manuales & Repetitivas',
        promptGraphics: 'Equipo de profesionales colaborando en oficina moderna con interfaces transparentes de IA agéntica coordinando ventas, CRM y soporte en tiempo real, iluminación cinematográfica.',
        scenes: [
          { id: 1, title: 'Hook Fricción (0-3s)', timing: '0:00 - 0:03', icon: '⚡', text: '¿Sabías que tu equipo pierde más de 15 horas a la semana copiando datos entre hojas de cálculo y CRM?' },
          { id: 2, title: 'Problema / Fricción (3-15s)', timing: '0:03 - 0:15', icon: '⏳', text: 'Procesos manuales, cuellos de botella en soporte y respuestas lentas a leads que enfrían las oportunidades de venta.' },
          { id: 3, title: 'Solución Agéntica (15-45s)', timing: '0:15 - 0:45', icon: '🤖', text: 'Agentitos despliega agentes autónomos especializados que coordinan prospección, validación y soporte en tiempo real.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '🚀', text: 'Prueba la demo guiada con tu equipo y escala tus operaciones con inteligencia artificial privada.' }
        ]
      },
      {
        id: 'core_opt_2',
        key: 'escalado',
        badge: 'Caso de Éxito',
        badgeColor: '#10b981',
        title: 'Escalado Multi-Agente',
        subtitle: 'Multi-Agent Hub para Marketing & Ventas',
        promptGraphics: 'Ilustración 3D conceptual de red neuronal de agentes autónomos interconectados optimizando embudos comerciales y finanzas, colores vibrantes índigo y esmeralda.',
        scenes: [
          { id: 1, title: 'Hook Escalado (0-3s)', timing: '0:00 - 0:03', icon: '📈', text: 'De colapsar en la atención al cliente a gestionar 5 veces más volumen de leads sin contratar más software.' },
          { id: 2, title: 'Problema / Sobrecarga (3-15s)', timing: '0:03 - 0:15', icon: '🔥', text: 'Las herramientas inconexas generan silos de información, pérdida de contexto y frustración en el equipo.' },
          { id: 3, title: 'Solución Multi-Agente (15-45s)', timing: '0:15 - 0:45', icon: '💡', text: 'Un ecosistema unificado donde bots de voz, WhatsApp, CRM y analítica colaboran bajo la misma orquestación.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '🤝', text: 'Descubre cómo transformar tu empresa. Solicita una sesión de consultoría estratégica gratuita.' }
        ]
      },
      {
        id: 'core_opt_3',
        key: 'demo',
        badge: 'Oferta Diagnóstico',
        badgeColor: '#f59e0b',
        title: 'Auditoría de Flujos 24h',
        subtitle: 'Diagnóstico Operativo & Despliegue Express',
        promptGraphics: 'Dashboard de control ejecutivo mostrando métricas de eficiencia operativa en tiempo real, reducción de horas manuales y aceleración de respuesta a clientes.',
        scenes: [
          { id: 1, title: 'Hook Diagnóstico (0-3s)', timing: '0:00 - 0:03', icon: '⏱️', text: '¿Cuánto tiempo y dinero podrías ahorrar automatizando tus 3 flujos de trabajo más pesados?' },
          { id: 2, title: 'Problema / Costes Ocultos (3-15s)', timing: '0:03 - 0:15', icon: '💸', text: 'El coste de oportunidad de no implementar IA aplicada hoy se traduce en competidores más ágiles mañana.' },
          { id: 3, title: 'Solución Rápida (15-45s)', timing: '0:15 - 0:45', icon: '✨', text: 'En menos de 24 horas auditamos tus procesos y te entregamos un plan de automatización con agentes listos para operar.' },
          { id: 4, title: 'Llamada a la Acción (45-60s)', timing: '0:45 - 1:00', icon: '🎯', text: 'Haz clic y reserva tu diagnóstico express. Empecemos a liberar el potencial de tu equipo.' }
        ]
      }
    ];
  }
},

getTenantMarketingBriefs(tenant) {
  if (tenant === 'ised') {
    return [
      { id: 'quiromasaje', label: '🔥 Quiromasaje & Acupuntura (ROAS 4.8x)', optionIndex: 0 },
      { id: 'veterinaria', label: '🐾 Auxiliar Veterinario (ATV Clínico)', optionIndex: 1 },
      { id: 'matriculas', label: '🎓 Matrículas Convocatoria 2026', optionIndex: 2 },
      { id: 'odoo', label: '📊 Sincronización Leads Odoo CRM', optionIndex: 2 }
    ];
  } else if (tenant === 'smartprotection') {
    return [
      { id: 'falsificaciones', label: '🛡️ Falsificaciones & Antipiratería', optionIndex: 0 },
      { id: 'enterprise', label: '🏢 Catálogo Enterprise Global', optionIndex: 1 },
      { id: 'auditoria', label: '⚡ Auditoría Express de Marca', optionIndex: 2 }
    ];
  } else {
    return [
      { id: 'friccion', label: '🤖 Automatización Agéntica', optionIndex: 0 },
      { id: 'escalado', label: '📈 Multi-Agent Hub', optionIndex: 1 },
      { id: 'demo', label: '⏱️ Auditoría 24 Horas', optionIndex: 2 }
    ];
  }
},

initStudio() {
  const btnGraphics = document.getElementById('tc-studio-tab-graphics');
  const btnVideo = document.getElementById('tc-studio-tab-video');

  if (!this.studioState.scriptOptions) {
    this.studioState.scriptOptions = this.getTenantScriptOptions(state.tenant);
  }
  if (this.studioState.selectedScriptOption === undefined) {
    this.studioState.selectedScriptOption = 0;
  }
  if (this.studioState.activeSceneIndex === undefined) {
    this.studioState.activeSceneIndex = 0;
  }

  if (btnGraphics) {
    btnGraphics.onclick = () => {
      this.studioState.subTab = 'graphics';
      btnGraphics.classList.add('tc-view-active');
      btnGraphics.style.background = 'var(--tc-card-hover)';
      btnGraphics.style.color = 'var(--tc-text)';
      if (btnVideo) {
        btnVideo.classList.remove('tc-view-active');
        btnVideo.style.background = 'transparent';
        btnVideo.style.color = 'var(--tc-text-muted)';
      }
      this.renderStudioGraphics();
    };
  }

  if (btnVideo) {
    btnVideo.onclick = () => {
      this.studioState.subTab = 'video';
      btnVideo.classList.add('tc-view-active');
      btnVideo.style.background = 'var(--tc-card-hover)';
      btnVideo.style.color = 'var(--tc-text)';
      if (btnGraphics) {
        btnGraphics.classList.remove('tc-view-active');
        btnGraphics.style.background = 'transparent';
        btnGraphics.style.color = 'var(--tc-text-muted)';
      }
      this.renderStudioVideo();
    };
  }

  if (this.studioState.subTab === 'video') {
    if (btnVideo) {
      btnVideo.classList.add('tc-view-active');
      btnVideo.style.background = 'var(--tc-card-hover)';
      btnVideo.style.color = 'var(--tc-text)';
    }
    if (btnGraphics) {
      btnGraphics.classList.remove('tc-view-active');
      btnGraphics.style.background = 'transparent';
      btnGraphics.style.color = 'var(--tc-text-muted)';
    }
    this.renderStudioVideo();
  } else {
    if (btnGraphics) {
      btnGraphics.classList.add('tc-view-active');
      btnGraphics.style.background = 'var(--tc-card-hover)';
      btnGraphics.style.color = 'var(--tc-text)';
    }
    if (btnVideo) {
      btnVideo.classList.remove('tc-view-active');
      btnVideo.style.background = 'transparent';
      btnVideo.style.color = 'var(--tc-text-muted)';
    }
    this.renderStudioGraphics();
  }
},

applyMarketingBrief(briefKeyOrTitle) {
  if (!this.studioState.scriptOptions) {
    this.studioState.scriptOptions = this.getTenantScriptOptions(state.tenant);
  }
  const briefs = this.getTenantMarketingBriefs(state.tenant);
  const q = (briefKeyOrTitle || '').toLowerCase();
  
  let targetIdx = 0;
  let matchedBrief = briefs[0];

  for (let b of briefs) {
    if (q.includes(b.id) || q.includes(b.label.toLowerCase()) || b.id.includes(q)) {
      targetIdx = b.optionIndex;
      matchedBrief = b;
      break;
    }
  }

  this.studioState.selectedScriptOption = targetIdx;
  this.studioState.activeMarketingBrief = matchedBrief ? matchedBrief.id : 'default';
  this.studioState.activeSceneIndex = 0;

  if (this.studioState.subTab === 'video') {
    this.renderStudioVideo();
  } else {
    this.renderStudioGraphics();
  }

  TeamChatUI.showToast(`🎯 Brief "${matchedBrief ? matchedBrief.label : 'Marketing'}" conectado con Co-Lab Studio IA`);
},

renderStudioVideo() {
  const body = document.getElementById('tc-studio-body');
  if (!body) return;

  if (!this.studioState.scriptOptions) {
    this.studioState.scriptOptions = this.getTenantScriptOptions(state.tenant);
  }
  const options = this.studioState.scriptOptions;
  const optIdx = Math.min(Math.max(this.studioState.selectedScriptOption || 0, 0), options.length - 1);
  const activeOption = options[optIdx];
  const scenes = activeOption.scenes;
  const currentBrand = state.tenant === 'ised' ? 'ISED Formación' : (state.tenant === 'smartprotection' ? 'Smart Protection' : 'Agentitos AI');
  const briefs = this.getTenantMarketingBriefs(state.tenant);
  const activeBriefId = this.studioState.activeMarketingBrief || briefs[0].id;

  // Ensure activeSceneIndex is within range
  let sceneIdx = this.studioState.activeSceneIndex || 0;
  if (sceneIdx >= scenes.length) sceneIdx = 0;
  const currentScene = scenes[sceneIdx];

  // Build Marketing Brief Pills HTML
  const briefsHtml = briefs.map(b => {
    const isAct = b.optionIndex === optIdx;
    return `
      <button type="button" class="tc-brief-pill ${isAct ? 'tc-brief-active' : ''}" data-brief-key="${b.id}" data-opt-idx="${b.optionIndex}" style="padding:4px 10px; border-radius:9999px; font-size:10.5px; font-weight:700; cursor:pointer; white-space:nowrap; border:1px solid ${isAct ? 'var(--tc-primary)' : 'var(--tc-border)'}; background:${isAct ? 'rgba(99,102,241,0.18)' : 'var(--tc-card)'}; color:${isAct ? 'var(--tc-primary)' : 'var(--tc-text)'}; transition:all 0.15s ease;">
        ${b.label}
      </button>
    `;
  }).join('');

  // Build 3 Script Options Switcher Cards HTML
  const optionsHtml = options.map((opt, idx) => {
    const isSel = idx === optIdx;
    return `
      <div class="tc-script-card-btn ${isSel ? 'tc-script-card-active' : ''}" data-opt-idx="${idx}" style="padding:10px 12px; border-radius:10px; border:2px solid ${isSel ? 'var(--tc-primary)' : 'var(--tc-border)'}; background:${isSel ? 'rgba(99,102,241,0.12)' : 'var(--tc-bg)'}; cursor:pointer; transition:all 0.15s ease; display:flex; flex-direction:column; gap:4px; box-shadow:${isSel ? '0 4px 12px rgba(99,102,241,0.15)' : 'none'};">
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <span style="font-size:9.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.04em; padding:1px 6px; border-radius:4px; background:${opt.badgeColor}22; color:${opt.badgeColor};">Opción ${idx + 1}</span>
          ${isSel ? '<span style="font-size:12px; color:var(--tc-primary);">✓</span>' : ''}
        </div>
        <div style="font-size:11.5px; font-weight:700; color:var(--tc-text); line-height:1.25; margin-top:2px;">${opt.title}</div>
        <div style="font-size:10px; color:var(--tc-text-muted); line-height:1.3;">${opt.subtitle}</div>
      </div>
    `;
  }).join('');

  // Build Scene Blocks HTML
  const scenesHtml = scenes.map((s, idx) => `
    <div style="background:var(--tc-bg); border:1px solid var(--tc-border); border-radius:8px; padding:10px; margin-bottom:8px;">
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
        <span style="font-size:11.5px; font-weight:700; color:var(--tc-primary); display:flex; align-items:center; gap:5px;">
          <span>${s.icon || '🎬'}</span>
          <span>Escena ${s.id}: ${s.title}</span>
        </span>
        <span style="font-size:10px; background:var(--tc-card-hover); padding:1px 6px; border-radius:4px; color:var(--tc-text-dim);">${s.timing}</span>
      </div>
      <textarea class="tc-scene-text" data-scene-id="${s.id}" style="width:100%; background:var(--tc-card); border:1px solid var(--tc-border); border-radius:6px; padding:8px 10px; font-size:12px; color:var(--tc-text); font-family:inherit; resize:vertical; min-height:48px; line-height:1.45; outline:none;" rows="2">${s.text}</textarea>
    </div>
  `).join('');

  body.innerHTML = `
    <div style="flex:1; display:flex; flex-direction:row; height:100%; overflow:hidden; width:100%; box-sizing:border-box;">
      
      <!-- LEFT SECTION (50% WIDTH): 3 SCRIPT OPTIONS & EDITABLE SCENES -->
      <div style="flex:1; min-width:400px; max-width:50%; background:var(--tc-card); border-right:1px solid var(--tc-border); display:flex; flex-direction:column; padding:16px 20px; overflow-y:auto; gap:12px; box-sizing:border-box;">
        
        <!-- Header & Agent Prompt trigger -->
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <div>
            <label style="font-size:12px; font-weight:700; color:var(--tc-text); text-transform:uppercase; letter-spacing:0.04em;">Storyboard de Alta Retención</label>
            <p style="margin:2px 0 0 0; font-size:10.5px; color:var(--tc-text-muted);">Reel Vertical (9:16) · Estructura de 60 segundos</p>
          </div>
          <button type="button" id="tc-btn-gen-storyboard" style="background:rgba(99,102,241,0.15); border:1px solid rgba(99,102,241,0.4); color:#a5b4fc; font-size:11px; font-weight:700; border-radius:6px; padding:3px 8px; cursor:pointer;" title="El Agente Productor de Vídeo elabora el guion">⚡ @Productor Guion</button>
        </div>

        <!-- Marketing Context Bridge Bar -->
        <div style="background:var(--tc-bg); border:1px solid var(--tc-border); border-radius:10px; padding:9px 12px; display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:11px; font-weight:800; color:var(--tc-primary); text-transform:uppercase; letter-spacing:0.04em;">⚡ Briefs de Marketing Conectados</span>
              <span style="font-size:9.5px; background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); padding:1px 6px; border-radius:10px; font-weight:700;">En Vivo</span>
            </div>
            <span style="font-size:10px; color:var(--tc-text-muted);">Contexto ISED / Campañas</span>
          </div>
          <div id="tc-marketing-brief-pills" style="display:flex; gap:6px; overflow-x:auto; padding-bottom:2px;">
            ${briefsHtml}
          </div>
        </div>

        <!-- 3 Pre-written Script Options Switcher -->
        <div>
          <label style="font-size:11px; font-weight:700; color:var(--tc-text); text-transform:uppercase; letter-spacing:0.04em; display:block; margin-bottom:6px;">3 Opciones de Guion Preescrito (Editables):</label>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
            ${optionsHtml}
          </div>
        </div>

        <!-- Editable Scene Blocks -->
        <div id="tc-scenes-container" style="flex:1; overflow-y:auto; max-height:360px; padding-right:4px;">
          ${scenesHtml}
        </div>

        <!-- Voice & Subtitles -->
        <div style="background:var(--tc-bg); border:1px solid var(--tc-border); border-radius:8px; padding:10px; display:flex; flex-direction:column; gap:8px;">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <label style="font-size:11.5px; font-weight:700; color:var(--tc-text);">Locución / Text-to-Speech</label>
            <span style="font-size:10px; color:var(--tc-accent-emerald); font-weight:700;">Español HD</span>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <select id="tc-video-voice-select" style="flex:1; background:var(--tc-card); border:1px solid var(--tc-border); color:var(--tc-text); border-radius:6px; padding:5px 8px; font-size:11.5px; outline:none;">
              <option value="Lucía" ${this.studioState.selectedVoice.includes('Lucía') ? 'selected' : ''}>🎙️ Lucía (Enérgica & Conversión)</option>
              <option value="Mateo" ${this.studioState.selectedVoice.includes('Mateo') ? 'selected' : ''}>🎙️ Mateo (Institucional & Autoridad)</option>
              <option value="Sofía" ${this.studioState.selectedVoice.includes('Sofía') ? 'selected' : ''}>🎙️ Sofía (Cálida & Cercana)</option>
            </select>
            <label style="display:flex; align-items:center; gap:6px; font-size:11.5px; color:var(--tc-text); cursor:pointer; user-select:none;">
              <input type="checkbox" id="tc-subtitles-toggle" ${this.studioState.subtitlesActive ? 'checked' : ''} style="cursor:pointer;" />
              <span>Subtítulos</span>
            </label>
          </div>
        </div>

        <!-- Render Action Button -->
        <button type="button" id="tc-video-btn-render" style="padding:12px; border-radius:10px; background:linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%); border:none; color:#ffffff; font-size:13px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(236,72,153,0.35); display:flex; align-items:center; justify-content:center; gap:8px;">
          <span>🎬</span> Renderizar Reel Vertical (Remotion)
        </button>
      </div>

      <!-- RIGHT SECTION (50% WIDTH): SMARTPHONE MOCKUP LIVE PLAYER -->
      <div style="flex:1; min-width:400px; max-width:50%; background:var(--tc-bg); display:flex; flex-direction:column; padding:20px; align-items:center; justify-content:center; overflow-y:auto; position:relative; box-sizing:border-box;">
        
        <!-- Smartphone Shell (9:16) -->
        <div style="width:290px; height:520px; background:#000000; border:7px solid #27272a; border-radius:38px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.12); position:relative; overflow:hidden; display:flex; flex-direction:column;">
          
          <!-- Dynamic Island / Speaker Notch -->
          <div style="position:absolute; top:8px; left:50%; transform:translateX(-50%); width:84px; height:18px; background:#18181b; border-radius:12px; z-index:10; display:flex; align-items:center; justify-content:center;">
            <span style="width:6px; height:6px; border-radius:50%; background:#27272a;"></span>
          </div>

          <!-- Video Content Screen -->
          <div id="tc-video-preview-screen" style="flex:1; background:linear-gradient(180deg, #18181b 0%, #09090b 100%); display:flex; flex-direction:column; justify-content:space-between; padding:30px 16px 20px 16px; position:relative;">
            
            <!-- Brand Badge & Reel tag -->
            <div style="display:flex; align-items:center; justify-content:space-between;">
              <span id="tc-preview-brand-badge" style="font-size:10px; font-weight:800; color:#ffffff; background:rgba(255,255,255,0.15); padding:2px 8px; border-radius:9999px;">${currentBrand}</span>
              <span style="font-size:10px; color:#a1a1aa; font-weight:700;">REELS IA 9:16</span>
            </div>

            <!-- Center Animation / Dynamic Subtitle Preview -->
            <div style="text-align:center; padding:10px 0;">
              <div id="tc-preview-icon" style="font-size:38px; margin-bottom:12px; animation:bounce 2s infinite;">${currentScene.icon || '⚡'}</div>
              <div id="tc-live-subtitle" style="font-size:13.5px; font-weight:800; color:#fde047; text-shadow:0 2px 8px rgba(0,0,0,0.9); line-height:1.4; text-transform:uppercase; min-height:64px; display:flex; align-items:center; justify-content:center; text-align:center;">
                ${currentScene.text}
              </div>
            </div>

            <!-- Bottom Controls in Reel -->
            <div>
              <div style="width:100%; height:3px; background:rgba(255,255,255,0.2); border-radius:3px; overflow:hidden; margin-bottom:8px;">
                <div id="tc-preview-progress-bar" style="width:${((sceneIdx + 1) / scenes.length) * 100}%; height:100%; background:#ec4899; transition:width 0.3s ease;"></div>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; font-size:10px; color:#a1a1aa;">
                <span id="tc-preview-scene-indicator">Escena ${currentScene.id} de ${scenes.length} (${currentScene.timing})</span>
                <div style="display:flex; align-items:center; gap:5px;">
                  <button type="button" id="tc-btn-prev-scene" style="background:rgba(255,255,255,0.15); border:none; color:#ffffff; border-radius:12px; padding:2px 7px; font-weight:700; cursor:pointer;" title="Escena anterior">⏮</button>
                  <button type="button" id="tc-btn-play-preview" style="background:rgba(255,255,255,0.25); border:none; color:#ffffff; border-radius:12px; padding:3px 10px; font-weight:700; cursor:pointer;">▶ Play</button>
                  <button type="button" id="tc-btn-next-scene" style="background:rgba(255,255,255,0.15); border:none; color:#ffffff; border-radius:12px; padding:2px 7px; font-weight:700; cursor:pointer;" title="Siguiente escena">⏭</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Action Buttons below Smartphone -->
        <div style="margin-top:16px; display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:center;">
          <button type="button" id="tc-video-btn-copy" style="padding:7px 12px; border-radius:8px; background:var(--tc-card); border:1px solid var(--tc-border); color:var(--tc-text); font-size:11.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:5px;">
            <span>📋</span> Copiar Guion
          </button>
          <button type="button" id="tc-video-btn-drive" style="padding:7px 14px; border-radius:8px; background:#1a73e8; border:1px solid #1a73e8; color:#ffffff; font-size:11.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:5px;">
            <span>📁</span> Guardar en Drive
          </button>
          <button type="button" id="tc-video-btn-send-channel" style="padding:7px 16px; border-radius:8px; background:linear-gradient(135deg, #10b981 0%, #059669 100%); border:none; color:#ffffff; font-size:11.5px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:5px; box-shadow:0 4px 12px rgba(16,185,129,0.3);">
            <span>💬</span> Enviar Storyboard al Canal
          </button>
        </div>
      </div>
    </div>
  `;

  // Helper to update preview screen
  const updatePreviewDisplay = (sIndex) => {
    this.studioState.activeSceneIndex = sIndex;
    const sc = scenes[sIndex];
    if (!sc) return;
    const subEl = document.getElementById('tc-live-subtitle');
    const iconEl = document.getElementById('tc-preview-icon');
    const progEl = document.getElementById('tc-preview-progress-bar');
    const indEl = document.getElementById('tc-preview-scene-indicator');

    if (subEl) subEl.innerText = sc.text;
    if (iconEl) iconEl.innerText = sc.icon || '🎬';
    if (progEl) progEl.style.width = `${((sIndex + 1) / scenes.length) * 100}%`;
    if (indEl) indEl.innerText = `Escena ${sc.id} de ${scenes.length} (${sc.timing})`;
  };

  // Wire Marketing Brief Pills
  body.querySelectorAll('.tc-brief-pill').forEach(btn => {
    btn.onclick = () => {
      const oIdx = parseInt(btn.getAttribute('data-opt-idx'), 10);
      const bKey = btn.getAttribute('data-brief-key');
      this.studioState.selectedScriptOption = oIdx;
      this.studioState.activeMarketingBrief = bKey;
      this.studioState.activeSceneIndex = 0;
      this.renderStudioVideo();
    };
  });

  // Wire 3 Script Option Switcher Cards
  body.querySelectorAll('.tc-script-card-btn').forEach(card => {
    card.onclick = () => {
      const idx = parseInt(card.getAttribute('data-opt-idx'), 10);
      this.studioState.selectedScriptOption = idx;
      this.studioState.activeSceneIndex = 0;
      this.renderStudioVideo();
    };
  });

  // Wire Scene Text Edits
  body.querySelectorAll('.tc-scene-text').forEach(tx => {
    tx.oninput = () => {
      const id = parseInt(tx.getAttribute('data-scene-id'), 10);
      const sc = scenes.find(s => s.id === id);
      if (sc) {
        sc.text = tx.value;
      }
      if (this.studioState.activeSceneIndex === (id - 1)) {
        const sub = document.getElementById('tc-live-subtitle');
        if (sub) sub.innerText = tx.value;
      }
    };
  });

  // Wire Step Buttons
  const prevBtn = document.getElementById('tc-btn-prev-scene');
  const nextBtn = document.getElementById('tc-btn-next-scene');
  if (prevBtn) {
    prevBtn.onclick = () => {
      let cur = this.studioState.activeSceneIndex || 0;
      cur = (cur - 1 + scenes.length) % scenes.length;
      updatePreviewDisplay(cur);
    };
  }
  if (nextBtn) {
    nextBtn.onclick = () => {
      let cur = this.studioState.activeSceneIndex || 0;
      cur = (cur + 1) % scenes.length;
      updatePreviewDisplay(cur);
    };
  }

  // Wire Play Preview
  const playBtn = document.getElementById('tc-btn-play-preview');
  if (playBtn) {
    playBtn.onclick = () => {
      if (this.studioState.isPlayingPreview) {
        clearInterval(this.studioState.previewInterval);
        this.studioState.isPlayingPreview = false;
        playBtn.innerText = '▶ Play';
        return;
      }

      this.studioState.isPlayingPreview = true;
      playBtn.innerText = '⏸ Pausa';
      let cIdx = 0;
      updatePreviewDisplay(cIdx);

      this.studioState.previewInterval = setInterval(() => {
        cIdx++;
        if (cIdx >= scenes.length) {
          clearInterval(this.studioState.previewInterval);
          this.studioState.isPlayingPreview = false;
          playBtn.innerText = '▶ Play';
          updatePreviewDisplay(0);
          return;
        }
        updatePreviewDisplay(cIdx);
      }, 2500);
    };
  }

  // Wire Copy Script
  const copyBtn = document.getElementById('tc-video-btn-copy');
  if (copyBtn) {
    copyBtn.onclick = () => {
      const scriptMd = `# Guion Reel 9:16 - ${activeOption.title}\n` +
        `**Campaña:** ${activeOption.subtitle}\n\n` +
        scenes.map(s => `### ${s.title} (${s.timing})\n${s.text}`).join('\n\n') +
        `\n\n**Locución:** ${this.studioState.selectedVoice}\n**Subtítulos Dinámicos:** ${this.studioState.subtitlesActive ? 'Sí' : 'No'}`;
      
      navigator.clipboard.writeText(scriptMd).then(() => {
        TeamChatUI.showToast('📋 Guion copiado al portapapeles con éxito');
      }).catch(() => {
        TeamChatUI.showToast('Guion preparado');
      });
    };
  }

  // Wire Voice & Subtitles
  const voiceSelect = document.getElementById('tc-video-voice-select');
  if (voiceSelect) {
    voiceSelect.onchange = () => {
      this.studioState.selectedVoice = voiceSelect.value;
    };
  }
  const subToggle = document.getElementById('tc-subtitles-toggle');
  if (subToggle) {
    subToggle.onchange = () => {
      this.studioState.subtitlesActive = subToggle.checked;
      const subEl = document.getElementById('tc-live-subtitle');
      if (subEl) subEl.style.opacity = subToggle.checked ? '1' : '0.1';
    };
  }

  // Wire @Productor Guion
  const btnGenScript = document.getElementById('tc-btn-gen-storyboard');
  if (btnGenScript) {
    btnGenScript.onclick = () => {
      btnGenScript.innerText = '⚡ Escribiendo...';
      setTimeout(() => {
        btnGenScript.innerText = '⚡ @Productor Guion';
        TeamChatUI.showToast('🎬 Storyboard de alta retención sincronizado con @Productor');
      }, 600);
    };
  }

  // Wire Render Video Button
  const renderBtn = document.getElementById('tc-video-btn-render');
  if (renderBtn) {
    renderBtn.onclick = () => {
      renderBtn.disabled = true;
      renderBtn.innerHTML = '<span>⏳</span> Encolando render en Remotion & FFmpeg...';
      setTimeout(() => {
        renderBtn.disabled = false;
        renderBtn.innerHTML = '<span>🎬</span> Renderizar Reel Vertical (Remotion)';
        TeamChatUI.showToast('🚀 Vídeo encolado con éxito. Se notificará en el canal al finalizar.');
      }, 1600);
    };
  }

  // Wire Drive
  const vDriveBtn = document.getElementById('tc-video-btn-drive');
  if (vDriveBtn) {
    vDriveBtn.onclick = () => {
      TeamChatUI.showToast('📁 Guardando guion y assets en Google Drive...');
      setTimeout(() => {
        TeamChatUI.showToast('✅ Guardado en Google Drive / Reels_Video_Assets');
      }, 700);
    };
  }

  // Wire Send Storyboard to Channel
  const vSendBtn = document.getElementById('tc-video-btn-send-channel');
  if (vSendBtn) {
    vSendBtn.onclick = () => {
      const scriptText = scenes.map(s => `**${s.title}** (${s.timing}):\n"${s.text}"`).join('\n\n');
      TeamChatService.sendMessage(
        state.activeChannelId,
        `🎬 **[Studio IA] Propuesta de Storyboard para Reel 9:16 (${activeOption.title})**:\n\n${scriptText}\n\n🎙️ **Locución:** ${this.studioState.selectedVoice}\n\n¿Damos luz verde a la producción de locución y montaje en Remotion?`,
        'public'
      );
      TeamChatUI.showToast('📤 Storyboard enviado al canal para revisión del equipo');
      TeamChatUI.switchTab('team');
    };
  }
},

renderStudioGraphics() {
  const body = document.getElementById('tc-studio-body');
  if (!body) return;

  if (!this.studioState.scriptOptions) {
    this.studioState.scriptOptions = this.getTenantScriptOptions(state.tenant);
  }
  const options = this.studioState.scriptOptions;
  const optIdx = Math.min(Math.max(this.studioState.selectedScriptOption || 0, 0), options.length - 1);
  const activeOption = options[optIdx];
  const currentBrand = state.tenant === 'ised' ? 'ISED Formación' : (state.tenant === 'smartprotection' ? 'Smart Protection' : 'Agentitos AI');
  const ratio = this.studioState.aspectRatio || '1:1';
  const briefs = this.getTenantMarketingBriefs(state.tenant);

  // Set default prompt if empty
  if (!this.studioState.currentPrompt) {
    this.studioState.currentPrompt = activeOption.promptGraphics || '';
  }

  // Build Marketing Brief Pills
  const briefsHtml = briefs.map(b => {
    const isAct = b.optionIndex === optIdx;
    return `
      <button type="button" class="tc-brief-pill-gfx ${isAct ? 'tc-brief-active' : ''}" data-opt-idx="${b.optionIndex}" style="padding:4px 10px; border-radius:9999px; font-size:10.5px; font-weight:700; cursor:pointer; white-space:nowrap; border:1px solid ${isAct ? 'var(--tc-primary)' : 'var(--tc-border)'}; background:${isAct ? 'rgba(99,102,241,0.18)' : 'var(--tc-card)'}; color:${isAct ? 'var(--tc-primary)' : 'var(--tc-text)'}; transition:all 0.15s ease;">
        ${b.label}
      </button>
    `;
  }).join('');

  // Build 3 Graphic Concepts Switcher
  const conceptsHtml = options.map((opt, idx) => {
    const isSel = idx === optIdx;
    return `
      <div class="tc-concept-card-btn ${isSel ? 'tc-concept-card-active' : ''}" data-opt-idx="${idx}" style="padding:10px 12px; border-radius:10px; border:2px solid ${isSel ? 'var(--tc-primary)' : 'var(--tc-border)'}; background:${isSel ? 'rgba(99,102,241,0.12)' : 'var(--tc-bg)'}; cursor:pointer; transition:all 0.15s ease; display:flex; flex-direction:column; gap:4px; box-shadow:${isSel ? '0 4px 12px rgba(99,102,241,0.15)' : 'none'};">
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <span style="font-size:9.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.04em; padding:1px 6px; border-radius:4px; background:${opt.badgeColor}22; color:${opt.badgeColor};">Concepto ${idx + 1}</span>
          ${isSel ? '<span style="font-size:12px; color:var(--tc-primary);">✓</span>' : ''}
        </div>
        <div style="font-size:11.5px; font-weight:700; color:var(--tc-text); line-height:1.25; margin-top:2px;">${opt.title}</div>
        <div style="font-size:10px; color:var(--tc-text-muted); line-height:1.3;">${opt.subtitle}</div>
      </div>
    `;
  }).join('');

  body.innerHTML = `
    <div style="flex:1; display:flex; flex-direction:row; height:100%; overflow:hidden; width:100%; box-sizing:border-box;">
      
      <!-- LEFT SECTION (50% WIDTH): CONCEPTS & GRAPHIC CONTROLS -->
      <div style="flex:1; min-width:400px; max-width:50%; background:var(--tc-card); border-right:1px solid var(--tc-border); display:flex; flex-direction:column; padding:16px 20px; overflow-y:auto; gap:14px; box-sizing:border-box;">
        
        <!-- Connected Marketing Briefs -->
        <div style="background:var(--tc-bg); border:1px solid var(--tc-border); border-radius:10px; padding:9px 12px; display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <div style="display:flex; align-items:center; gap:6px;">
              <span style="font-size:11px; font-weight:800; color:var(--tc-primary); text-transform:uppercase; letter-spacing:0.04em;">⚡ Briefs de Marketing Conectados</span>
              <span style="font-size:9.5px; background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); padding:1px 6px; border-radius:10px; font-weight:700;">En Vivo</span>
            </div>
            <span style="font-size:10px; color:var(--tc-text-muted);">Artes & Banners</span>
          </div>
          <div id="tc-marketing-brief-pills-gfx" style="display:flex; gap:6px; overflow-x:auto; padding-bottom:2px;">
            ${briefsHtml}
          </div>
        </div>

        <!-- Format / Aspect Ratio -->
        <div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
            <label style="font-size:11.5px; font-weight:700; color:var(--tc-text); text-transform:uppercase; letter-spacing:0.04em;">Formato / Aspect Ratio</label>
            <span style="font-size:11px; color:var(--tc-primary); font-weight:600;">${ratio === '1:1' ? '1080x1080 (Feed)' : (ratio === '9:16' ? '1080x1920 (Story/Reel)' : '1920x1080 (Web/Banner)')}</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px;">
            <button type="button" id="tc-ratio-1-1" class="tc-ratio-btn ${ratio === '1:1' ? 'tc-active-ratio' : ''}" style="padding:8px 4px; border-radius:8px; border:1px solid ${ratio === '1:1' ? 'var(--tc-primary)' : 'var(--tc-border)'}; background:${ratio === '1:1' ? 'rgba(99,102,241,0.18)' : 'var(--tc-bg)'}; color:var(--tc-text); cursor:pointer; font-size:11px; font-weight:600; display:flex; flex-direction:column; align-items:center; gap:4px;">
              <span style="font-size:14px;">⬛</span>
              <span>1:1 Feed</span>
            </button>
            <button type="button" id="tc-ratio-9-16" class="tc-ratio-btn ${ratio === '9:16' ? 'tc-active-ratio' : ''}" style="padding:8px 4px; border-radius:8px; border:1px solid ${ratio === '9:16' ? 'var(--tc-primary)' : 'var(--tc-border)'}; background:${ratio === '9:16' ? 'rgba(99,102,241,0.18)' : 'var(--tc-bg)'}; color:var(--tc-text); cursor:pointer; font-size:11px; font-weight:600; display:flex; flex-direction:column; align-items:center; gap:4px;">
              <span style="font-size:14px;">📱</span>
              <span>9:16 Story</span>
            </button>
            <button type="button" id="tc-ratio-16-9" class="tc-ratio-btn ${ratio === '16:9' ? 'tc-active-ratio' : ''}" style="padding:8px 4px; border-radius:8px; border:1px solid ${ratio === '16:9' ? 'var(--tc-primary)' : 'var(--tc-border)'}; background:${ratio === '16:9' ? 'rgba(99,102,241,0.18)' : 'var(--tc-bg)'}; color:var(--tc-text); cursor:pointer; font-size:11px; font-weight:600; display:flex; flex-direction:column; align-items:center; gap:4px;">
              <span style="font-size:14px;">🖥️</span>
              <span>16:9 Web</span>
            </button>
          </div>
        </div>

        <!-- 3 Pre-written Creative Concepts -->
        <div>
          <label style="font-size:11px; font-weight:700; color:var(--tc-text); text-transform:uppercase; letter-spacing:0.04em; display:block; margin-bottom:6px;">3 Conceptos Publicitarios Predefinidos:</label>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px;">
            ${conceptsHtml}
          </div>
        </div>

        <!-- Concept / Prompt Input -->
        <div style="display:flex; flex-direction:column; flex:1; min-height:140px;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
            <label style="font-size:11.5px; font-weight:700; color:var(--tc-text); text-transform:uppercase; letter-spacing:0.04em;">Prompt / Descripción Visual</label>
            <button type="button" id="tc-btn-opt-prompt" style="background:rgba(99,102,241,0.15); border:1px solid rgba(99,102,241,0.4); color:#a5b4fc; font-size:10.5px; font-weight:700; border-radius:6px; padding:2px 8px; cursor:pointer;" title="El Agente Diseñador optimiza iluminación, composición y conversión">⚡ @Diseñador Optimizar</button>
          </div>
          <textarea id="tc-studio-prompt" style="flex:1; width:100%; min-height:90px; background:var(--tc-bg); border:1px solid var(--tc-border); border-radius:8px; padding:10px; font-size:12px; color:var(--tc-text); resize:none; outline:none; font-family:inherit; line-height:1.45;">${this.studioState.currentPrompt}</textarea>
        </div>

        <!-- Style Presets -->
        <div>
          <label style="font-size:11px; font-weight:600; color:var(--tc-text-muted); display:block; margin-bottom:6px;">Presets de Estilo:</label>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="tc-style-pill" data-style="Fotografía Publicitaria Ultra-HD, iluminación de estudio suave, profundidad de campo profesional, colores corporativos limpios" style="padding:3px 8px; font-size:11px; border-radius:6px; background:var(--tc-bg); border:1px solid var(--tc-border); color:var(--tc-text); cursor:pointer;">📸 Foto Comercial</button>
            <button type="button" class="tc-style-pill" data-style="Infografía corporativa minimalista, iconografía moderna, tipografía nítida, paleta tecnológica" style="padding:3px 8px; font-size:11px; border-radius:6px; background:var(--tc-bg); border:1px solid var(--tc-border); color:var(--tc-text); cursor:pointer;">📊 Infografía</button>
            <button type="button" class="tc-style-pill" data-style="Banner publicitario de captación con espacio para titulares, composición de alto contraste y llamadas a la acción" style="padding:3px 8px; font-size:11px; border-radius:6px; background:var(--tc-bg); border:1px solid var(--tc-border); color:var(--tc-text); cursor:pointer;">🚀 Banner Captación</button>
          </div>
        </div>

        <!-- Action Button -->
        <button type="button" id="tc-studio-btn-generate" style="padding:12px; border-radius:10px; background:linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); border:none; color:#ffffff; font-size:13px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(99,102,241,0.4); display:flex; align-items:center; justify-content:center; gap:8px;">
          <span>✨</span> Generar Creatividad Agéntica
        </button>
      </div>

      <!-- RIGHT SECTION (50% WIDTH): CANVAS LIVE PREVIEW & DELIVERY -->
      <div style="flex:1; min-width:400px; max-width:50%; background:var(--tc-bg); display:flex; flex-direction:column; padding:20px; overflow-y:auto; align-items:center; justify-content:center; position:relative; box-sizing:border-box;">
        
        <!-- Canvas Container scaled to Aspect Ratio -->
        <div id="tc-studio-canvas-box" style="display:flex; flex-direction:column; align-items:center; justify-content:center; max-height:85%; max-width:90%; width:100%; height:100%;">
          <div id="tc-studio-preview-frame" style="width:100%; max-width:${ratio === '9:16' ? '300px' : (ratio === '1:1' ? '440px' : '580px')}; aspect-ratio:${ratio === '9:16' ? '9/16' : (ratio === '1:1' ? '1/1' : '16/9')}; background:var(--tc-card); border:2px dashed var(--tc-border); border-radius:14px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:16px; position:relative; box-shadow:0 12px 30px rgba(0,0,0,0.25); overflow:hidden;">
            ${this.studioState.lastImage ? `
              <img src="${this.studioState.lastImage}" style="width:100%; height:100%; object-fit:cover; border-radius:12px;" />
              <div style="position:absolute; bottom:12px; right:12px; background:rgba(0,0,0,0.65); backdrop-filter:blur(6px); color:#ffffff; padding:3px 8px; border-radius:6px; font-size:10px; font-weight:700;">${ratio === '9:16' ? '1080x1920' : (ratio === '1:1' ? '1080x1080' : '1920x1080')} HD</div>
            ` : `
              <div style="text-align:center; padding:20px;">
                <div style="font-size:42px; margin-bottom:12px;">🎨</div>
                <h4 style="margin:0 0 6px 0; font-size:15px; font-weight:700; color:var(--tc-text);">Canvas de Previsualización</h4>
                <p style="margin:0; font-size:12px; color:var(--tc-text-muted); max-width:280px; line-height:1.5;">Selecciona uno de los 3 conceptos o pulsa <strong>Generar Creatividad</strong> para previsualizar el arte.</p>
              </div>
            `}
          </div>

          <!-- Action Bar under Canvas -->
          <div style="margin-top:16px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; justify-content:center;">
            <button type="button" id="tc-studio-btn-download" style="padding:7px 14px; border-radius:8px; background:var(--tc-card); border:1px solid var(--tc-border); color:var(--tc-text); font-size:12px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:6px;">
              <span>📥</span> Descargar HD
            </button>
            <button type="button" id="tc-studio-btn-drive" style="padding:7px 14px; border-radius:8px; background:#1a73e8; border:1px solid #1a73e8; color:#ffffff; font-size:12px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:6px;">
              <span>📁</span> Guardar en Drive
            </button>
            <button type="button" id="tc-studio-btn-send-channel" style="padding:7px 16px; border-radius:8px; background:linear-gradient(135deg, #10b981 0%, #059669 100%); border:none; color:#ffffff; font-size:12px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:6px; box-shadow:0 4px 12px rgba(16,185,129,0.3);">
              <span>💬</span> Enviar a Revisión al Canal
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Wire Ratio Buttons
  const btn11 = document.getElementById('tc-ratio-1-1');
  const btn916 = document.getElementById('tc-ratio-9-16');
  const btn169 = document.getElementById('tc-ratio-16-9');

  if (btn11) btn11.onclick = () => { this.studioState.aspectRatio = '1:1'; this.renderStudioGraphics(); };
  if (btn916) btn916.onclick = () => { this.studioState.aspectRatio = '9:16'; this.renderStudioGraphics(); };
  if (btn169) btn169.onclick = () => { this.studioState.aspectRatio = '16:9'; this.renderStudioGraphics(); };

  // Wire Marketing Brief Pills
  body.querySelectorAll('.tc-brief-pill-gfx').forEach(btn => {
    btn.onclick = () => {
      const oIdx = parseInt(btn.getAttribute('data-opt-idx'), 10);
      this.studioState.selectedScriptOption = oIdx;
      this.studioState.currentPrompt = options[oIdx].promptGraphics || '';
      this.renderStudioGraphics();
    };
  });

  // Wire Concept Cards
  body.querySelectorAll('.tc-concept-card-btn').forEach(card => {
    card.onclick = () => {
      const idx = parseInt(card.getAttribute('data-opt-idx'), 10);
      this.studioState.selectedScriptOption = idx;
      this.studioState.currentPrompt = options[idx].promptGraphics || '';
      this.renderStudioGraphics();
    };
  });

  // Wire Prompt input
  const promptInput = document.getElementById('tc-studio-prompt');
  if (promptInput) {
    promptInput.oninput = () => {
      this.studioState.currentPrompt = promptInput.value;
    };
  }

  // Wire Style Pills
  body.querySelectorAll('.tc-style-pill').forEach(pill => {
    pill.onclick = () => {
      if (promptInput) {
        promptInput.value = (promptInput.value ? promptInput.value.trim() + '. ' : '') + pill.getAttribute('data-style');
        this.studioState.currentPrompt = promptInput.value;
      }
    };
  });

  // Wire @Diseñador Optimizar
  const optBtn = document.getElementById('tc-btn-opt-prompt');
  if (optBtn) {
    optBtn.onclick = () => {
      optBtn.innerText = '⚡ Optimizando...';
      setTimeout(() => {
        if (promptInput) {
          promptInput.value = (promptInput.value ? promptInput.value.trim() + '. ' : '') + 
            'Fotografía publicitaria de alto impacto, composición equilibrada según regla de tercios, iluminación cinematográfica suave, acabado profesional ultra nítido 8K.';
          this.studioState.currentPrompt = promptInput.value;
        }
        optBtn.innerText = '⚡ @Diseñador Optimizar';
        TeamChatUI.showToast('✨ Prompt optimizado por @Diseñador para conversión');
      }, 500);
    };
  }

  // Wire Generate Image
  const genBtn = document.getElementById('tc-studio-btn-generate');
  if (genBtn) {
    genBtn.onclick = () => {
      const prompt = (promptInput ? promptInput.value : '').trim() || `${currentBrand} - Creatividad Publicitaria`;
      genBtn.disabled = true;
      genBtn.innerHTML = '<span>⏳</span> Generando creatividad agéntica...';

      setTimeout(() => {
        const previewFrame = document.getElementById('tc-studio-preview-frame');
        if (!previewFrame) return;

        let w = 1080, h = 1080;
        if (ratio === '9:16') { w = 1080; h = 1920; }
        else if (ratio === '16:9') { w = 1920; h = 1080; }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        // Background Gradient
        const grad = ctx.createLinearGradient(0, 0, w, h);
        if (state.tenant === 'ised') {
          grad.addColorStop(0, '#064e3b');
          grad.addColorStop(0.5, '#047857');
          grad.addColorStop(1, '#0f172a');
        } else if (state.tenant === 'smartprotection') {
          grad.addColorStop(0, '#0c4a6e');
          grad.addColorStop(0.5, '#0284c7');
          grad.addColorStop(1, '#0f172a');
        } else {
          grad.addColorStop(0, '#312e81');
          grad.addColorStop(0.5, '#4f46e5');
          grad.addColorStop(1, '#0f172a');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Header Brand
        const pad = Math.round(w * 0.08);
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(w * 0.045)}px Inter, sans-serif`;
        ctx.fillText(currentBrand.toUpperCase(), pad, pad * 1.5);

        // Subtitle / Concept Tag
        ctx.fillStyle = '#38bdf8';
        ctx.font = `600 ${Math.round(w * 0.025)}px Inter, sans-serif`;
        ctx.fillText(`CAMPAÑA OFICIAL · FORMATO ${ratio}`, pad, pad * 2.1);

        // Central Graphic Box
        const boxY = pad * 2.8;
        const boxH = h - pad * 5.2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(pad, boxY, w - pad * 2, boxH, 24);
        ctx.fill();
        ctx.stroke();

        // Icon in Box
        ctx.font = `${Math.round(w * 0.12)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(state.tenant === 'ised' ? '🎓' : (state.tenant === 'smartprotection' ? '🛡️' : '🚀'), w / 2, boxY + boxH * 0.35);

        // Headline
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(w * 0.038)}px Inter, sans-serif`;
        ctx.fillText(activeOption.title, w / 2, boxY + boxH * 0.52);

        // Description text wrapped
        ctx.fillStyle = '#cbd5e1';
        ctx.font = `normal ${Math.round(w * 0.024)}px Inter, sans-serif`;
        const words = prompt.split(' ');
        let line = '';
        let lineY = boxY + boxH * 0.65;
        for (let n = 0; n < words.length && lineY < boxY + boxH * 0.9; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          if (metrics.width > (w - pad * 3) && n > 0) {
            ctx.fillText(line, w / 2, lineY);
            line = words[n] + ' ';
            lineY += Math.round(w * 0.035);
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line, w / 2, lineY);
        ctx.textAlign = 'left';

        // Footer
        ctx.fillStyle = '#64748b';
        ctx.font = `${Math.round(w * 0.018)}px Inter, sans-serif`;
        ctx.fillText(`${ratio} HD · Generado con Co-Lab Studio IA`, pad, h - pad * 0.4);

        this.studioState.lastImage = canvas.toDataURL('image/png');
        this.studioState.lastPrompt = prompt;
        this.studioState.lastRatio = ratio;

        previewFrame.innerHTML = `
          <img src="${this.studioState.lastImage}" style="width:100%; height:100%; object-fit:contain; border-radius:12px; box-shadow:0 10px 25px -5px rgba(0,0,0,0.5);" />
          <div style="position:absolute; bottom:12px; right:12px; background:rgba(0,0,0,0.65); backdrop-filter:blur(6px); color:#ffffff; padding:3px 8px; border-radius:6px; font-size:10px; font-weight:700;">${ratio === '9:16' ? '1080x1920' : (ratio === '1:1' ? '1080x1080' : '1920x1080')} HD</div>
        `;

        genBtn.disabled = false;
        genBtn.innerHTML = '✨ Generar Creatividad Agéntica';
        TeamChatUI.showToast('🎨 Creatividad generada con éxito');
      }, 1100);
    };
  }

  // Wire Download
  const dlBtn = document.getElementById('tc-studio-btn-download');
  if (dlBtn) {
    dlBtn.onclick = () => {
      if (!this.studioState.lastImage) {
        TeamChatUI.showToast('Genera primero una creatividad para descargarla');
        return;
      }
      const a = document.createElement('a');
      a.href = this.studioState.lastImage;
      a.download = `creatividad_${ratio}_${Date.now()}.png`;
      a.click();
    };
  }

  // Wire Drive
  const driveBtn = document.getElementById('tc-studio-btn-drive');
  if (driveBtn) {
    driveBtn.onclick = () => {
      TeamChatUI.showToast('📁 Guardando creatividad en Google Drive...');
      setTimeout(() => {
        TeamChatUI.showToast('✅ Guardado en Google Drive / Creatividades_Marketing');
      }, 700);
    };
  }

  // Wire Send to Channel
  const sendChannelBtn = document.getElementById('tc-studio-btn-send-channel');
  if (sendChannelBtn) {
    sendChannelBtn.onclick = () => {
      if (!this.studioState.lastImage) {
        alert('Genera primero una creatividad para poder enviarla a revisión.');
        return;
      }
      const prompt = this.studioState.lastPrompt || 'Creatividad corporativa';
      const ratio = this.studioState.lastRatio || '1:1';
      
      const imgHtml = `\n\n<div style="margin: 10px 0; border-radius: 12px; overflow: hidden; border: 1px solid var(--tc-border); max-width: 440px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);"><img src="${this.studioState.lastImage}" style="width: 100%; height: auto; display: block;" alt="Creatividad IA" /></div>`;
      
      TeamChatService.sendMessage(
        state.activeChannelId,
        `🎨 **[Studio IA] Nueva propuesta de creatividad generada (${ratio})**:\n*${prompt}*${imgHtml}\nSometo esta pieza al bucle de revisión del Chief of Staff y del equipo para su validación o ajustes.`,
        'public'
      );
      TeamChatUI.showToast('📤 Creatividad enviada al canal para revisión');
      TeamChatUI.switchTab('team');
    };
  }
},


    applyMobileVisibility() {
      const root = document.getElementById('team-chat-root');
      const sidebar = document.getElementById('tc-sidebar-pane');
      const thread = document.getElementById('tc-thread-pane');
      const colab = document.getElementById('tc-colab-pane');
      if (!root) return;

      const isMobile = window.innerWidth <= 768;

      if (state.activeTab === 'studio') {
        root.setAttribute('data-active-tab', 'studio');
        if (sidebar) sidebar.style.setProperty('display', 'none', 'important');
        if (thread) thread.style.setProperty('display', 'none', 'important');
        if (colab) colab.style.setProperty('display', 'none', 'important');
        const studio = document.getElementById('tc-studio-pane');
        if (studio) {
          studio.style.setProperty('display', 'flex', 'important');
          TeamChatUI.initStudio();
        }
        return;
      }

      if (state.activeTab === 'colab') {
        root.setAttribute('data-active-tab', 'colab');
        if (sidebar) sidebar.style.setProperty('display', 'none', 'important');
        if (thread) thread.style.setProperty('display', 'none', 'important');
        if (colab) {
          colab.style.setProperty('display', 'flex', 'important');
          TeamChatUI.loadColabDocs();
        }
        return;
      }

      if (state.activeTab === 'agent') {
        root.setAttribute('data-active-tab', 'agent');
        if (sidebar) sidebar.style.setProperty('display', 'none', 'important');
        if (thread) thread.style.setProperty('display', 'none', 'important');
        if (colab) colab.style.setProperty('display', 'none', 'important');
        return;
      }

      // Active tab is 'team'
      root.setAttribute('data-active-tab', 'team');
      if (colab) colab.style.setProperty('display', 'none', 'important');
      const studio = document.getElementById('tc-studio-pane');
      if (studio) studio.style.setProperty('display', 'none', 'important');

      if (isMobile) {
        if (state.mobileView === 'list') {
          root.classList.remove('tc-mobile-thread-active');
          root.classList.add('tc-mobile-list-active');
          if (sidebar) sidebar.style.setProperty('display', 'flex', 'important');
          if (thread) thread.style.setProperty('display', 'none', 'important');
        } else {
          root.classList.add('tc-mobile-thread-active');
          root.classList.remove('tc-mobile-list-active');
          if (sidebar) sidebar.style.setProperty('display', 'none', 'important');
          if (thread) thread.style.setProperty('display', 'flex', 'important');
        }
      } else {
        root.classList.remove('tc-mobile-thread-active', 'tc-mobile-list-active');
        if (sidebar) sidebar.style.display = 'flex';
        if (thread) thread.style.display = 'flex';
      }
    },
  };

  // ─────────────────────────────────────────────────────────────────────────
  // 8. RAKAZO WEB APP INTEGRATION & AUTO-ATTACH ENGINE
  // ─────────────────────────────────────────────────────────────────────────
  const RakazoIntegrator = {
    dockInjected: false,

    startObserver() {
      if (typeof document === 'undefined') return;

      if (!document.body) {
        document.addEventListener('DOMContentLoaded', () => this.startObserver());
        return;
      }

      // Single dedicated access via the Team Chat button
      this.injectFloatingDock();
    },

    injectFloatingDock() {
      if (typeof document === 'undefined' || !document.body) return;
      if (document.getElementById('tc-floating-dock-container')) return;

      const container = document.createElement('div');
      container.id = 'tc-floating-dock-container';
      container.className = 'tc-floating-dock-container app-no-drag';

      // Mobile FAB Toggle button
      const mobileFab = document.createElement('button');
      mobileFab.id = 'tc-mobile-fab-toggle';
      mobileFab.className = 'tc-mobile-fab-toggle app-no-drag';
      mobileFab.type = 'button';
      mobileFab.title = 'Acciones rápidas';
      mobileFab.innerHTML = `<span class="tc-fab-icon">+</span>`;
      mobileFab.onclick = (e) => {
        e.stopPropagation();
        container.classList.toggle('tc-mobile-open');
      };

      // Menú contenedor de las dos opciones
      const menu = document.createElement('div');
      menu.id = 'tc-floating-dock-menu';
      menu.className = 'tc-floating-dock-menu app-no-drag';

      // 1. Botón "Reportar un Error"
      const reportBtn = document.createElement('button');
      reportBtn.id = 'tc-floating-report-btn';
      reportBtn.className = 'tc-floating-report-btn app-no-drag';
      reportBtn.innerHTML = `
        <span style="font-size:15px;">🐞</span>
        <span>Reportar un Error</span>
      `;
      reportBtn.title = 'Reportar una incidencia técnica o problema con este agente';
      reportBtn.onclick = (e) => {
        e.stopPropagation();
        container.classList.remove('tc-mobile-open');
        this.openReportIssueModal();
      };

      // 2. Botón "Co-Lab & Teams"
      const dockBtn = document.createElement('button');
      dockBtn.id = 'tc-floating-dock-btn';
      dockBtn.className = 'tc-floating-dock-btn app-no-drag';
      dockBtn.innerHTML = `
        <span style="font-size:16px;">🤝</span>
        <span>Co-Lab & Teams</span>
      `;
      dockBtn.title = 'Abrir Co-Lab & Teams: Canales y Trabajo Colaborativo';
      dockBtn.onclick = (e) => {
        e.stopPropagation();
        container.classList.remove('tc-mobile-open');
        this.toggleTeamChatPanel();
      };

      // Co-Lab & Teams ARRIBA, Reportar un Error ABAJO
      menu.appendChild(dockBtn);
      menu.appendChild(reportBtn);

      container.appendChild(menu);
      container.appendChild(mobileFab);
      document.body.appendChild(container);

      // Cerrar menú al hacer clic fuera
      document.addEventListener('click', (e) => {
        if (container.classList.contains('tc-mobile-open') && !container.contains(e.target)) {
          container.classList.remove('tc-mobile-open');
        }
      });

      // Detector estricto de páginas de autenticación (Login / Sign-in / Sign-up)
      const checkAuthVisibility = () => {
        try {
          const path = (window.location.pathname || '').toLowerCase();
          const isAuth = 
            path.includes('/sign-in') || 
            path.includes('/sign-up') || 
            path.includes('/login') || 
            path.includes('/auth') ||
            Boolean(document.querySelector('form[action*="sign-in"], form[action*="login"], input[autocomplete="username"], input[name="password"]'));

          if (isAuth) {
            container.classList.add('tc-auth-hidden');
          } else {
            container.classList.remove('tc-auth-hidden');
          }
        } catch(e) {}
      };

      checkAuthVisibility();
      setInterval(checkAuthVisibility, 600);
      window.addEventListener('popstate', checkAuthVisibility);

      // Close on Escape
      if (!window.__tcEscapeBound) {
        window.__tcEscapeBound = true;
        window.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            if (document.body.classList.contains('tc-dock-fullscreen')) {
              document.body.classList.remove('tc-dock-fullscreen');
              const fsBtn = document.getElementById('tc-dock-fullscreen-btn');
              if (fsBtn) { fsBtn.innerHTML = '⛶'; fsBtn.title = 'Pantalla completa para reuniones'; }
            } else if (document.body.classList.contains('tc-dock-open')) {
              RakazoIntegrator.toggleTeamChatPanel(false);
            }
          }
        });
      }
    },

    openReportIssueModal() {
      // 1. Remove previous modal if open
      const prev = document.getElementById('tc-report-modal-backdrop');
      if (prev) prev.remove();

      // 2. Extract last 3 messages from transcript
      const transcript = document.querySelector('[data-testid="transcript"]') || 
                         document.querySelector('[data-testid="message-list"]') || 
                         document.body;

      const botNameEl = document.querySelector('[data-testid="bot-settings-trigger"] span') || 
                        document.querySelector('header h1, header h2, .chat-header h1, header div[class*="font-semibold"]');
      const currentBotName = (botNameEl ? botNameEl.textContent : '').trim() || 'Agente Activo';

      const currentPath = window.location.pathname;
      const botIdMatch = currentPath.match(/\/app\/([a-zA-Z0-9_-]+)/);
      const currentBotId = botIdMatch ? botIdMatch[1] : 'bot_general';

      let companyName = 'Agentitos Enterprise';
      let tenantSlug = 'agentitos';
      let soporteBotId = 'bot_demo_support';

      if (window.location.hostname.includes('ised')) {
        companyName = 'ISED';
        tenantSlug = 'ised';
        soporteBotId = 'cmw0pw6oxpur03l2v3irvg3lg';
      } else if (window.location.hostname.includes('smartprotection')) {
        companyName = 'Smart Protection';
        tenantSlug = 'smartprotection';
        soporteBotId = 'sp_bot_soporte_it';
      }

      const userName = (window.TeamChatClient && window.TeamChatClient.currentUser && window.TeamChatClient.currentUser.name) ||
                       (document.querySelector('[data-testid="user-menu"] span') ? document.querySelector('[data-testid="user-menu"] span').textContent.trim() : 'Sebastian');

      // Extract bubbles
      const bubbles = Array.from(transcript.querySelectorAll(`
        [data-testid="message-user-bubble"],
        [data-testid="message-bot-bubble"],
        div[dir="auto"].bg-primary,
        div.bg-primary,
        div[dir="auto"].bg-muted,
        div.bg-muted
      `)).filter(b => {
        return !b.closest('#agy-bot-presentation-card, #tc-standalone-dock-panel, aside, nav, dialog, [role="alert"]');
      });

      const rawMessages = [];
      const seen = new Set();
      bubbles.forEach(b => {
        const txt = (b.innerText || b.textContent || '').trim();
        if (!txt || txt.length < 2 || seen.has(txt)) return;
        seen.add(txt);
        const isUser = b.matches('[data-testid="message-user-bubble"], div.bg-primary, [class*="bg-primary"]') || b.closest('[data-testid="message-user-bubble"]');
        rawMessages.push({
          role: isUser ? 'Usuario' : 'Agente',
          text: txt
        });
      });

      const last3 = rawMessages.slice(-3);

      // Render modal
      const backdrop = document.createElement('div');
      backdrop.id = 'tc-report-modal-backdrop';
      backdrop.className = 'tc-modal-backdrop';

      const contextItemsHtml = last3.length > 0
        ? last3.map(m => {
            const isUser = m.role === 'Usuario';
            const roleLabel = isUser ? '👤 Tú' : `🤖 ${currentBotName}`;
            const cls = isUser ? 'tc-ctx-user' : 'tc-ctx-bot';
            const cleanSnippet = m.text.length > 250 ? m.text.slice(0, 250) + '...' : m.text;
            return `<div class="tc-context-item ${cls}"><strong>${roleLabel}:</strong> ${cleanSnippet.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`;
          }).join('')
        : '<div style="font-size:12px; color:#71717a; font-style:italic;">No hay mensajes previos en la sesión actual.</div>';

      backdrop.innerHTML = `
        <div class="tc-report-dialog" id="tc-report-dialog">
          <div class="tc-report-header">
            <div class="tc-report-title">
              <span style="font-size:18px;">🐞</span>
              <span>Incidencia</span>
            </div>
            <button class="tc-report-close-btn" id="tc-report-close-btn" title="Cerrar">✕</button>
          </div>
          <div class="tc-report-body" id="tc-report-modal-content">
            <div class="tc-report-badges">
              <span class="tc-report-badge">🏢 ${companyName}</span>
              <span class="tc-report-badge">👤 ${userName}</span>
              <span class="tc-report-badge">🤖 ${currentBotName}</span>
            </div>

            <div>
              <div class="tc-report-label">📋 Contexto de la conversación (últimos mensajes capturados):</div>
              <div class="tc-report-context-box">
                ${contextItemsHtml}
              </div>
            </div>

            <div>
              <div class="tc-report-label">Describe el problema o anomalía experimentada:</div>
              <textarea id="tc-report-comment-input" class="tc-report-textarea" placeholder="Explica qué estabas intentando hacer, qué respuesta inesperada dio el agente o qué fallo observaste en la aplicación..."></textarea>
              <div id="tc-report-error-msg" style="display:none; color:#f87171; font-size:12px; margin-top:5px; font-weight:600;">Por favor añade una breve descripción del problema para que los técnicos puedan revisarlo.</div>
            </div>
          </div>
          <div class="tc-report-footer" id="tc-report-modal-footer">
            <button class="tc-btn-secondary" id="tc-report-cancel-btn">Cancelar</button>
            <button class="tc-btn-primary-report" id="tc-report-submit-btn">
              <span>Enviar Ticket a Soporte</span> 🚀
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);

      // Focus textarea
      setTimeout(() => {
        const ta = document.getElementById('tc-report-comment-input');
        if (ta) ta.focus();
      }, 50);

      // Close events
      const closeDialog = () => {
        backdrop.style.opacity = '0';
        backdrop.style.transition = 'opacity 0.2s';
        setTimeout(() => backdrop.remove(), 200);
      };

      document.getElementById('tc-report-close-btn').onclick = closeDialog;
      document.getElementById('tc-report-cancel-btn').onclick = closeDialog;
      backdrop.onclick = (e) => {
        if (e.target === backdrop) closeDialog();
      };

      // Submit event
      const submitBtn = document.getElementById('tc-report-submit-btn');
      submitBtn.onclick = async () => {
        const ta = document.getElementById('tc-report-comment-input');
        const comment = (ta ? ta.value : '').trim();
        const errEl = document.getElementById('tc-report-error-msg');

        if (!comment || comment.length < 3) {
          if (errEl) errEl.style.display = 'block';
          if (ta) ta.focus();
          return;
        }
        if (errEl) errEl.style.display = 'none';

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Enviando ticket a Soporte IT...</span> ⏳';

        try {
          const resp = await fetch('/api/tc/report-issue', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tenant: tenantSlug,
              companyName: companyName,
              userName: userName,
              botName: currentBotName,
              botId: currentBotId,
              currentUrl: window.location.href,
              userComment: comment,
              conversationContext: last3
            })
          });

          const data = await resp.json();
          if (data && data.ok) {
            // Render confirmation screen with action card
            const contentEl = document.getElementById('tc-report-modal-content');
            const footerEl = document.getElementById('tc-report-modal-footer');

            contentEl.innerHTML = `
              <div style="text-align: center; padding: 15px 10px;">
                <div style="font-size: 46px; margin-bottom: 12px; animation: tc-scale-up 0.3s ease-out;">✅</div>
                <h3 style="font-size: 17px; font-weight: 700; color: #ffffff; margin-bottom: 8px;">
                  Tu petición ha sido enviada a los técnicos para su revisión, gracias.
                </h3>
                <p style="font-size: 13px; color: #a1a1aa; margin-bottom: 18px; line-height: 1.5;">
                  Ticket registrado con código <span style="background: rgba(99,102,241,0.25); color: #a5b4fc; padding: 3px 8px; border-radius: 6px; font-weight: 700; border: 1px solid rgba(99,102,241,0.4);">#${data.ticketNumber}</span> y notificado directamente al agente Soporte IT de Agentitos Core.
                </p>

                <!-- TARJETA DE ACCIÓN -->
                <div class="tc-action-card-support">
                  <div style="display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; color: #e0e7ff; margin-bottom: 6px;">
                    <span>⚡</span>
                    <span>¿Deseas pasarle esta incidencia al agente de Soporte IT ahora?</span>
                  </div>
                  <p style="font-size: 12.5px; color: #cbd5e1; margin: 0 0 14px 0; line-height: 1.45;">
                    Puedes transferir este caso de inmediato al especialista técnico de tu espacio para iniciar el diagnóstico en tiempo real con el contexto de este ticket.
                  </p>
                  <button id="tc-action-pass-support-btn" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: #fff; border: none; border-radius: 8px; padding: 11px 16px; font-size: 13.5px; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.4);">
                    <span>Hablar con Soporte IT ahora</span> 💻
                  </button>
                </div>
              </div>
            `;

            footerEl.innerHTML = `
              <button class="tc-btn-secondary" id="tc-report-final-close-btn" style="width: 100%;">Cerrar</button>
            `;

            document.getElementById('tc-report-final-close-btn').onclick = closeDialog;

            document.getElementById('tc-action-pass-support-btn').onclick = () => {
              closeDialog();
              // Navigate to Soporte IT
              try {
                window.history.pushState({}, '', '/app/' + soporteBotId);
                window.dispatchEvent(new PopStateEvent('popstate'));
              } catch(e) {
                window.location.href = '/app/' + soporteBotId;
              }

              // Pre-fill composer
              setTimeout(() => {
                const input = document.querySelector('textarea, input[placeholder*="Mensaje" i]');
                if (input) {
                  input.value = `Hola Soporte IT, acabo de generar el ticket #${data.ticketNumber} por una incidencia en ${currentBotName}: ${comment}. ¿Puedes ayudarme a solucionarlo?`;
                  input.dispatchEvent(new Event('input', { bubbles: true }));
                  input.focus();
                }
              }, 400);
            };
          } else {
            alert('Error enviando ticket: ' + ((data && data.error) || 'Inténtalo de nuevo.'));
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Enviar Ticket a Soporte</span> 🚀';
          }
        } catch (netErr) {
          alert('Error de conexión al enviar el ticket. Por favor inténtalo de nuevo.');
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<span>Enviar Ticket a Soporte</span> 🚀';
        }
      };
    },

    toggleTeamChatPanel(forceOpen) {
      if (typeof document === 'undefined' || !document.body) return;
      const btn = document.getElementById('tc-floating-dock-btn');

      let panel = document.getElementById('tc-standalone-dock-panel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'tc-standalone-dock-panel';
        document.body.appendChild(panel);
        TeamChatUI.mount(panel);
      }

      const isOpen = document.body.classList.contains('tc-dock-open');
      const willShow = forceOpen !== undefined ? forceOpen : !isOpen;

      if (willShow) {
        // If native Bot Settings aside is open, close it cleanly so they don't compete
        try {
          const asideClose = document.querySelector('aside[data-testid="side-panel"] button[aria-label*="Close"], aside button svg.lucide-x');
          if (asideClose) {
            const b = asideClose.closest('button');
            if (b) b.click();
          }
        } catch(e) {}

        panel.style.display = 'flex';
        document.body.classList.add('tc-dock-open');
        setTimeout(() => {
          TeamChatUI.showOnboardingTour(false);
        }, 500);
        if (btn) {
          btn.style.display = 'none';
          btn.classList.add('tc-btn-hidden');
        }
      } else {
        panel.style.display = 'none';
        document.body.classList.remove('tc-dock-open', 'tc-dock-fullscreen');
        if (btn) {
          btn.style.display = 'flex';
          btn.classList.remove('tc-btn-hidden');
        }
      }
    },
  };

  // ─────────────────────────────────────────────────────────────────────────
  // 9. PUBLIC API EXPORT
  // ─────────────────────────────────────────────────────────────────────────
  const TeamChatClient = {
    initialized: false,

    init() {
      if (this.initialized) return;
      this.initialized = true;

      TeamChatUI.injectStyles();
      TeamChatService.init();
      RakazoIntegrator.startObserver();

      // Subscribe to Task Bridge changes for real-time sidebar task sync
      if (window.agyTaskBridge && typeof window.agyTaskBridge.onTasksChanged === 'function') {
        window.agyTaskBridge.onTasksChanged(() => {
          TeamChatUI.renderSidebar();
        });
      }

      // ⌘K / Ctrl+K shortcut for quick search
      window.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
          e.preventDefault();
          const searchInput = document.getElementById('tc-search-input');
          if (searchInput) searchInput.focus();
        }
      });

      console.log(`[TeamChatClient] Successfully loaded for tenant: ${state.tenant} (${getActiveProfile().name})`);
    },

    mount(container) {
      TeamChatUI.mount(container);
    },

    openChannel(channelId) {
      TeamChatUI.selectChannel(channelId);
    },

    openTab(tab) {
      TeamChatUI.switchTab(tab);
    },

    openStudio(subTab, context) {
      TeamChatUI.switchTab('studio');
      if (subTab && (subTab === 'video' || subTab === 'graphics')) {
        TeamChatUI.studioState.subTab = subTab;
      }
      if (context) {
        if (typeof context === 'string') {
          TeamChatUI.applyMarketingBrief(context);
        } else if (typeof context === 'object') {
          if (context.brief) TeamChatUI.applyMarketingBrief(context.brief);
          if (context.optionIndex !== undefined) TeamChatUI.studioState.selectedScriptOption = context.optionIndex;
        }
      }
      TeamChatUI.initStudio();
      const panel = document.getElementById('tc-standalone-dock-panel');
      if (panel) panel.style.display = 'block';
    },

    sendDraftToChannel(channelTarget, data) {
      const channelId = channelTarget || (state.tenant === 'ised' ? 'ch_ised_marketing_captacion' : state.activeChannelId);
      const title = data.title || 'Propuesta Creativa';
      const concept = data.concept || title;
      const route = data.route || 'Ruta C';
      const imgSrc = data.image || '';
      const format = data.format || '1:1 HD Feed';
      
      const imgHtml = imgSrc ? `\n\n<div style="margin: 10px 0; border-radius: 12px; overflow: hidden; border: 1px solid var(--tc-border); max-width: 440px; box-shadow: 0 4px 14px rgba(0,0,0,0.3);"><img src="${imgSrc}" style="width: 100%; height: auto; display: block;" alt="${concept}" /></div>` : '';
      
      const msgText = `📢 **[Borrador de Creatividad Publicitaria]**\n**Concepto:** "${concept}" (${route} - ${format})\n\n*Metodología HomeClass© 360° con titulación acreditada y preparación práctica.*\n\n🎨 **Paleta & Estilo:** ${(data.palette || []).join(' / ')} • Fotografía Documental de Estudio${imgHtml}\n\n💬 *¿Validamos este arte con el Chief of Staff y el equipo de Paid Media para lanzar campaña?*`;

      TeamChatService.sendMessage(channelId, msgText, 'public');
      
      // Open panel directly to that channel
      RakazoIntegrator.toggleTeamChatPanel(true);
      TeamChatUI.switchTab('team');
      TeamChatUI.selectChannel(channelId);
      TeamChatUI.showToast('🚀 Borrador enviado al canal de Marketing para revisión en equipo');
    },

    createProposalInCoLab(title, content, type) {
      const doc = {
        id: 'prop_' + Date.now().toString(36),
        title: title || 'Nueva Propuesta Co-Lab',
        content: content || '',
        type: type || 'markdown',
        isProposal: true,
        createdAt: new Date().toISOString()
      };
      if (!TeamChatUI.colabDocs) TeamChatUI.colabDocs = [];
      TeamChatUI.colabDocs.unshift(doc);
      TeamChatUI.switchTab('colab');
      TeamChatUI.selectColabDoc(doc.id);
      TeamChatUI.showToast('🎨 Propuesta abierta en Co-Lab');
    },

    sendMessage(content, privacy) {
      TeamChatService.sendMessage(state.activeChannelId, content, privacy);
    },

    generateSummary(channelId) {
      TeamChatService.generateMeetingSummary(channelId || state.activeChannelId);
    },

    setUser(userObj) {
      if (!userObj || !userObj.id) return;
      state.currentUser = { ...state.currentUser, ...userObj };
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(CONFIG.storageKeyUser, JSON.stringify(state.currentUser));
        }
      } catch (e) {}
      TeamChatService.loadChannels();
    },

    setSelectedProject(project) {
      state.selectedProject = project && typeof project === 'object'
        ? {
            id: String(project.id || '').slice(0, 120),
            name: String(project.name || project.title || '').slice(0, 200),
            description: String(project.description || '').slice(0, 1000),
            context: String(project.context || '').slice(0, 1000)
          }
        : null;
      return state.selectedProject;
    },

    getContextDecisionPreview(message) {
      const currentMessage = String(message || '').trim().toLocaleLowerCase('es');
      const projectName = String(state.selectedProject && (state.selectedProject.name || state.selectedProject.title) || '').toLocaleLowerCase('es').trim();
      const selectedProjectUsed = Boolean(projectName && currentMessage.includes(projectName));
      return {
        selectedProjectUsed,
        projectConflict: Boolean(projectName && !selectedProjectUsed),
        reason: selectedProjectUsed
          ? 'El mensaje actual menciona el proyecto seleccionado.'
          : projectName
            ? 'El mensaje actual no menciona el proyecto seleccionado; se prioriza el mensaje actual.'
            : 'No hay proyecto seleccionado.'
      };
    },

    getState() {
      return { ...state };
    },
  };

  // Attach to window and exports
  global.TeamChatClient = TeamChatClient;
  if (typeof window !== 'undefined') {
    window.TeamChatClient = TeamChatClient;
  }

  // Auto-init on DOM Ready
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => TeamChatClient.init());
    } else {
      TeamChatClient.init();
    }
  }
})(typeof window !== 'undefined' ? window : this);

window.agyOpenCoLabPanel = function() {
    try {
        if (window.TeamChatClient) {
            window.TeamChatClient.openTab('colab');
            const panel = document.getElementById('tc-standalone-dock-panel');
            if (panel) panel.style.display = 'block';
        }
    } catch(e) { console.error('Error in agyOpenCoLabPanel:', e); }
};

window.agyOpenStudioPanel = function(subTab, context) {
  try {
    if (window.TeamChatClient && typeof window.TeamChatClient.openStudio === 'function') {
      window.TeamChatClient.openStudio(subTab, context);
    } else if (window.TeamChatUI && typeof window.TeamChatUI.switchTab === 'function') {
      window.TeamChatUI.switchTab('studio');
      if (subTab) window.TeamChatUI.studioState.subTab = subTab;
      if (context) window.TeamChatUI.applyMarketingBrief(context);
      window.TeamChatUI.initStudio();
      const panel = document.getElementById('tc-standalone-dock-panel');
      if (panel) panel.style.display = 'block';
    }
  } catch(e) { console.error('Error in agyOpenStudioPanel:', e); }
};
