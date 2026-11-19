/**
 * AG-UI Protocol & Generative UI Engine v2.0
 * Componentes Interactivos en Chat & Co-Lab para Agentitos / Rakazo
 * Tipos soportados:
 *  - action-buttons-card: Botones de decisión rápida ([Aprobar], [Modificar], [Rechazar]) con feedback visual y envío sin recarga.
 *  - table-view: Tablas interactivas con filtrado en tiempo real y descarga CSV UTF-8.
 *  - code-editor-card: Bloques de código con badge de lenguaje y botón de copiado rápido.
 *  - metrics-card: Cuadrícula responsive de KPIs con indicadores de tendencia (up / down).
 *  - video-player-card: Tarjeta de reproductor vertical 9:16 para Reels/Shorts con acciones de aprobación.
 */

(function (window) {
  if (window.AGUIEngine) return;

  const AGUI = {
    initialized: false,

    init() {
      if (this.initialized) return;
      this.initialized = true;
      this.injectStyles();
      this.setupGlobalEventDelegation();
      console.log('[AG-UI] Generative UI Engine v2.0 initialized');
    },

    injectStyles() {
      if (document.getElementById('ag-ui-styles')) return;
      const style = document.createElement('style');
      style.id = 'ag-ui-styles';
      style.textContent = `
        /* AG-UI Base Container */
        .ag-ui-widget {
          margin: 12px 0;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(24, 24, 27, 0.88);
          backdrop-filter: blur(12px);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.45);
          overflow: hidden;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          color: #f4f4f5;
          animation: ag-ui-fade-in 0.25s ease-out;
        }

        @keyframes ag-ui-fade-in {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .ag-ui-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 10px 14px;
          background: rgba(255, 255, 255, 0.04);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .ag-ui-title {
          font-size: 13.5px;
          font-weight: 700;
          color: #ffffff;
          display: flex;
          align-items: center;
          gap: 7px;
          letter-spacing: -0.01em;
        }

        .ag-ui-badge {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 2px 8px;
          border-radius: 9999px;
          background: rgba(99, 102, 241, 0.2);
          color: #a5b4fc;
          border: 1px solid rgba(99, 102, 241, 0.4);
        }

        .ag-ui-body {
          padding: 12px 14px;
          font-size: 13px;
          line-height: 1.55;
          color: #d4d4d8;
        }

        /* Action Buttons Card */
        .ag-ui-actions-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }

        .ag-ui-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 14px;
          border-radius: 8px;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          border: none;
          transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
          white-space: nowrap;
        }

        .ag-ui-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          pointer-events: none;
        }

        .ag-ui-btn-primary {
          background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.35);
        }
        .ag-ui-btn-primary:hover {
          background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%);
          transform: translateY(-1px);
        }

        .ag-ui-btn-secondary {
          background: rgba(255, 255, 255, 0.08);
          color: #e4e4e7;
          border: 1px solid rgba(255, 255, 255, 0.15);
        }
        .ag-ui-btn-secondary:hover {
          background: rgba(255, 255, 255, 0.14);
          color: #ffffff;
        }

        .ag-ui-btn-success {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
        }
        .ag-ui-btn-success:hover {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          transform: translateY(-1px);
        }

        .ag-ui-btn-danger {
          background: rgba(239, 68, 68, 0.15);
          color: #f87171;
          border: 1px solid rgba(239, 68, 68, 0.35);
        }
        .ag-ui-btn-danger:hover {
          background: #ef4444;
          color: #ffffff;
        }

        /* Table View */
        .ag-ui-table-tools {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
        }

        .ag-ui-table-search {
          flex: 1;
          background: rgba(0, 0, 0, 0.4);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 6px;
          padding: 6px 10px;
          color: #ffffff;
          font-size: 12px;
          outline: none;
        }
        .ag-ui-table-search:focus {
          border-color: #818cf8;
        }

        .ag-ui-table-wrap {
          max-height: 320px;
          overflow: auto;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .ag-ui-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
          text-align: left;
        }

        .ag-ui-table th {
          background: rgba(255, 255, 255, 0.06);
          padding: 8px 12px;
          font-weight: 700;
          color: #a1a1aa;
          text-transform: uppercase;
          font-size: 10.5px;
          letter-spacing: 0.04em;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          position: sticky;
          top: 0;
          z-index: 2;
        }

        .ag-ui-table td {
          padding: 8px 12px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.04);
          color: #e4e4e7;
        }

        .ag-ui-table tr:nth-child(even) td {
          background: rgba(255, 255, 255, 0.02);
        }

        .ag-ui-table tr:hover td {
          background: rgba(99, 102, 241, 0.08);
          color: #ffffff;
        }

        /* Metrics Grid */
        .ag-ui-metrics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
          gap: 10px;
        }

        .ag-ui-metric-tile {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 8px;
          padding: 10px 12px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .ag-ui-metric-value {
          font-size: 20px;
          font-weight: 800;
          color: #ffffff;
          line-height: 1.1;
        }

        .ag-ui-metric-label {
          font-size: 11px;
          color: #a1a1aa;
          font-weight: 500;
        }

        .ag-ui-metric-trend {
          font-size: 10.5px;
          font-weight: 600;
          margin-top: 2px;
        }
        .ag-ui-trend-up { color: #34d399; }
        .ag-ui-trend-down { color: #f87171; }
        .ag-ui-trend-neutral { color: #94a3b8; }

        /* Code Editor Card */
        .ag-ui-code-editor {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          background: #09090b;
          border-radius: 8px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .ag-ui-code-pre {
          margin: 0;
          padding: 12px 14px;
          max-height: 280px;
          overflow: auto;
          font-size: 12px;
          line-height: 1.5;
          color: #38bdf8;
          white-space: pre;
        }

        /* Video Player Card */
        .ag-ui-video-card {
          border-radius: 10px;
          overflow: hidden;
          background: #09090b;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .ag-ui-video-preview {
          position: relative;
          width: 100%;
          min-height: 180px;
          background: linear-gradient(135deg, #18181b 0%, #27272a 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: #e4e4e7;
        }

        .ag-ui-classic-wrapper {
          margin: 8px 0;
        }
      `;
      document.head.appendChild(style);
    },

    /**
     * Parses raw message text and converts AG-UI code blocks into interactive HTML
     */
    parseMessage(rawContent) {
      if (!rawContent || typeof rawContent !== 'string') return rawContent;

      const blockRegex = /```(?:json:ui-widget|ui-widget|ag-ui|json:widget|widget|json)\s*\n([\s\S]*?)```/g;

      return rawContent.replace(blockRegex, (match, jsonString) => {
        try {
          const data = JSON.parse(jsonString.trim());
          if (!data || !data.type) return match;
          return this.renderWidget(data);
        } catch (e) {
          return match;
        }
      });
    },

    /**
     * Widget Factory: Generates component HTML based on widget type
     */
    renderWidget(data) {
      const widgetId = 'ag-widget-' + Math.random().toString(36).substring(2, 9);

      switch (data.type) {
        case 'action-buttons-card':
          return this.renderActionButtonsCard(data, widgetId);
        case 'table-view':
          return this.renderTableView(data, widgetId);
        case 'code-editor-card':
          return this.renderCodeEditorCard(data, widgetId);
        case 'metrics-card':
          return this.renderMetricsCard(data, widgetId);
        case 'video-player-card':
          return this.renderVideoPlayerCard(data, widgetId);
        default:
          return `<pre class="ag-ui-widget" style="padding:12px;"><code>${this.escape(JSON.stringify(data, null, 2))}</code></pre>`;
      }
    },

    renderActionButtonsCard(data, widgetId) {
      const title = data.title || '⚡ Acción Requerida';
      const desc = data.description || data.message || '';
      const actions = data.actions || [];

      const actionsHtml = actions.map((act) => {
        const styleClass = act.style ? `ag-ui-btn-${act.style}` : 'ag-ui-btn-primary';
        const label = act.label || act.title || 'Ejecutar';
        const msg = act.message || act.prompt || label;
        const icon = act.icon ? `<span>${act.icon}</span> ` : '';

        return `
          <button type="button" class="ag-ui-btn ${styleClass}" data-ag-action="submit-response" data-ag-message="${this.escape(msg)}" data-widget-id="${widgetId}">
            ${icon}${this.escape(label)}
          </button>
        `;
      }).join('');

      return `
        <div id="${widgetId}" class="ag-ui-widget ag-ui-actions-card">
          <div class="ag-ui-header">
            <span class="ag-ui-title"><span>⚡</span> ${this.escape(title)}</span>
            <span class="ag-ui-badge">Interactivo</span>
          </div>
          <div class="ag-ui-body">
            ${desc ? `<p style="margin:0 0 10px 0; color:#e4e4e7;">${this.escape(desc)}</p>` : ''}
            <div class="ag-ui-actions-row">
              ${actionsHtml}
            </div>
          </div>
        </div>
      `;
    },

    renderTableView(data, widgetId) {
      const title = data.title || '📊 Datos Estructurados';
      const columns = data.columns || [];
      const rows = data.rows || [];

      const thHtml = columns.map(c => `<th>${this.escape(c)}</th>`).join('');
      const trHtml = rows.map(r => {
        const tds = Array.isArray(r) 
          ? r.map(cell => `<td>${this.escape(String(cell))}</td>`).join('')
          : columns.map(col => `<td>${this.escape(String(r[col] !== undefined ? r[col] : ''))}</td>`).join('');
        return `<tr>${tds}</tr>`;
      }).join('');

      // Build raw CSV string for client download
      const csvContent = [
        columns.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','),
        ...rows.map(r => {
          const rowArr = Array.isArray(r) ? r : columns.map(col => r[col] !== undefined ? r[col] : '');
          return rowArr.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',');
        })
      ].join('\n');

      return `
        <div id="${widgetId}" class="ag-ui-widget ag-ui-table-view">
          <div class="ag-ui-header">
            <span class="ag-ui-title"><span>📊</span> ${this.escape(title)}</span>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="ag-ui-badge">${rows.length} registros</span>
              <button type="button" class="ag-ui-btn ag-ui-btn-secondary" style="padding:4px 8px; font-size:11px;" data-ag-export-csv="${widgetId}" data-csv-filename="${this.escape(title.replace(/\s+/g, '_'))}.csv">
                📥 CSV
              </button>
            </div>
          </div>
          <div class="ag-ui-body">
            <div class="ag-ui-table-tools">
              <input type="text" class="ag-ui-table-search" placeholder="🔍 Filtrar registros en tiempo real..." data-ag-search="${widgetId}">
            </div>
            <div class="ag-ui-table-wrap">
              <table class="ag-ui-table">
                <thead><tr>${thHtml}</tr></thead>
                <tbody>${trHtml}</tbody>
              </table>
            </div>
          </div>
          <script type="text/plain" id="${widgetId}-csv-data">${csvContent}</script>
        </div>
      `;
    },

    renderCodeEditorCard(data, widgetId) {
      const title = data.filename || data.title || 'Script / Código';
      const lang = data.language || 'código';
      const code = data.code || '';

      return `
        <div id="${widgetId}" class="ag-ui-widget ag-ui-code-card">
          <div class="ag-ui-header">
            <span class="ag-ui-title"><span>💻</span> ${this.escape(title)}</span>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="ag-ui-badge">${this.escape(lang)}</span>
              <button type="button" class="ag-ui-btn ag-ui-btn-secondary" style="padding:4px 8px; font-size:11px;" data-ag-copy="${widgetId}">
                📋 Copiar
              </button>
            </div>
          </div>
          <div class="ag-ui-body" style="padding:0;">
            <div class="ag-ui-code-editor">
              <pre class="ag-ui-code-pre" id="${widgetId}-code">${this.escape(code)}</pre>
            </div>
          </div>
        </div>
      `;
    },

    renderMetricsCard(data, widgetId) {
      const title = data.title || '📈 Métricas en Vivo';
      const metrics = data.metrics || [];

      const tilesHtml = metrics.map(m => {
        let trendClass = 'ag-ui-trend-neutral';
        let trendArrow = '';
        if (m.trend && (m.trend.includes('+') || m.status === 'positive' || m.trend.includes('up'))) {
          trendClass = 'ag-ui-trend-up';
          trendArrow = '▲ ';
        } else if (m.trend && (m.trend.includes('-') || m.status === 'negative' || m.trend.includes('down'))) {
          trendClass = 'ag-ui-trend-down';
          trendArrow = '▼ ';
        }

        return `
          <div class="ag-ui-metric-tile">
            <div class="ag-ui-metric-value">${this.escape(m.value || '-')}</div>
            <div class="ag-ui-metric-label">${this.escape(m.label || m.name || '')}</div>
            ${m.trend ? `<div class="ag-ui-metric-trend ${trendClass}">${trendArrow}${this.escape(m.trend)}</div>` : ''}
          </div>
        `;
      }).join('');

      return `
        <div id="${widgetId}" class="ag-ui-widget ag-ui-metrics-card">
          <div class="ag-ui-header">
            <span class="ag-ui-title"><span>📈</span> ${this.escape(title)}</span>
            <span class="ag-ui-badge">KPIs</span>
          </div>
          <div class="ag-ui-body">
            <div class="ag-ui-metrics-grid">
              ${tilesHtml}
            </div>
          </div>
        </div>
      `;
    },

    renderVideoPlayerCard(data, widgetId) {
      const title = data.title || '🎬 Reel de Vídeo Generado';
      const duration = data.duration || '0:30';
      const resolution = data.resolution || '1080x1920 (9:16)';
      const videoUrl = data.videoUrl || data.url || '';
      const actions = data.actions || [
        { label: '✅ Aprobar y Publicar', style: 'success', message: 'Reel aprobado para publicar.' },
        { label: '✂️ Ajustar Ritmo / Subtítulos', style: 'secondary', message: 'Ajustar ritmo de corte y subtítulos.' }
      ];

      const actionsHtml = actions.map(act => `
        <button type="button" class="ag-ui-btn ag-ui-btn-${act.style || 'primary'}" data-ag-action="submit-response" data-ag-message="${this.escape(act.message || act.label)}" data-widget-id="${widgetId}">
          ${this.escape(act.label)}
        </button>
      `).join('');

      return `
        <div id="${widgetId}" class="ag-ui-widget ag-ui-video-card">
          <div class="ag-ui-header">
            <span class="ag-ui-title"><span>🎬</span> ${this.escape(title)}</span>
            <span class="ag-ui-badge">${this.escape(resolution)}</span>
          </div>
          <div class="ag-ui-body">
            <div class="ag-ui-video-preview" style="border-radius:8px; overflow:hidden; margin-bottom:12px;">
              ${videoUrl ? `
                <video src="${this.escape(videoUrl)}" controls style="width:100%; max-height:360px; border-radius:8px; background:#000;"></video>
              ` : `
                <div style="font-size:42px; margin-bottom:4px;">🎥</div>
                <div style="font-weight:700; font-size:14px; color:#fff;">Vídeo Renderizado con Concat 4K Engine</div>
                <div style="font-size:12px; color:#9ca3af;">Duración: ${this.escape(duration)} · Formato Reel 9:16</div>
              `}
            </div>
            <div class="ag-ui-actions-row">
              ${actionsHtml}
            </div>
          </div>
        </div>
      `;
    },

    setupGlobalEventDelegation() {
      // Handle button clicks in Generative UI widgets
      document.addEventListener('click', (e) => {
        // 1. Submit response button ([Aprobar], [Modificar], etc.)
        const actionBtn = e.target.closest('[data-ag-action="submit-response"]');
        if (actionBtn) {
          e.preventDefault();
          e.stopPropagation();

          const message = actionBtn.getAttribute('data-ag-message');
          const widgetId = actionBtn.getAttribute('data-widget-id');
          const widget = document.getElementById(widgetId);

          if (widget) {
            widget.querySelectorAll('button').forEach(b => b.disabled = true);
          }
          actionBtn.innerHTML = `<span>✓</span> Enviado`;
          actionBtn.style.background = '#10b981';
          actionBtn.style.color = '#ffffff';

          
          // Poppy Protocol and Concat Action Interceptor
          if (message.startsWith('/poppy-approve ') || message.startsWith('/poppy-reject ')) {
            const parts = message.split(' ');
            const action = parts[0].includes('approve') ? 'approve' : 'reject';
            const opId = parts[1];
            fetch('https://proxy.agentitosai.com/api/poppy/v1/operations/' + opId, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action })
            }).catch(e => console.warn('[PoppyAGUI] Error notifying operation resolution:', e));
          }
          this.dispatchChatMessage(message);
          return;
        }

        // 2. Copy Code button
        const copyBtn = e.target.closest('[data-ag-copy]');
        if (copyBtn) {
          e.preventDefault();
          e.stopPropagation();
          const widgetId = copyBtn.getAttribute('data-ag-copy');
          const codeEl = document.getElementById(widgetId + '-code');
          if (codeEl && navigator.clipboard) {
            navigator.clipboard.writeText(codeEl.innerText).then(() => {
              const originalText = copyBtn.innerHTML;
              copyBtn.innerHTML = '<span>✓</span> Copiado!';
              setTimeout(() => { copyBtn.innerHTML = originalText; }, 2000);
            });
          }
          return;
        }

        // 3. Export CSV button
        const csvBtn = e.target.closest('[data-ag-export-csv]');
        if (csvBtn) {
          e.preventDefault();
          e.stopPropagation();
          const widgetId = csvBtn.getAttribute('data-ag-export-csv');
          const filename = csvBtn.getAttribute('data-csv-filename') || 'export.csv';
          const csvDataEl = document.getElementById(widgetId + '-csv-data');
          if (csvDataEl) {
            const blob = new Blob(['\uFEFF' + csvDataEl.textContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }
          return;
        }
      });

      // Live search input filtering inside table-view widgets
      document.addEventListener('input', (e) => {
        const searchInput = e.target.closest('[data-ag-search]');
        if (searchInput) {
          const widgetId = searchInput.getAttribute('data-ag-search');
          const query = (searchInput.value || '').toLowerCase().trim();
          const widget = document.getElementById(widgetId);
          if (!widget) return;

          const rows = widget.querySelectorAll('.ag-ui-table tbody tr');
          rows.forEach(tr => {
            const text = (tr.textContent || '').toLowerCase();
            tr.style.display = text.includes(query) ? '' : 'none';
          });
        }
      });
    },

    /**
     * Seamlessly sends message to either active Co-Lab channel or Classic Chat without reload
     */
    dispatchChatMessage(text) {
      if (!text) return;

      const isCoLabOpen = document.body.classList.contains('tc-dock-open');

      // 1. Try Co-Lab & Teams first if active & open
      if (isCoLabOpen && window.TeamChatService && typeof window.TeamChatService.sendMessage === 'function') {
        const state = window.TeamChatClient?.state || window.teamChatState;
        const channelId = (state && state.activeChannelId) || 'ch_general';
        window.TeamChatService.sendMessage(channelId, text);
        if (window.TeamChatUI && typeof window.TeamChatUI.showToast === 'function') {
          window.TeamChatUI.showToast('🚀 Acción enviada: ' + text);
        }
        return;
      }

      // 2. Fallback to Classic Chat Composer
      const textarea = document.querySelector('[data-testid="composer-bar"] textarea, textarea[name="chat-message"]');
      if (textarea) {
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
        if (nativeSetter) {
          nativeSetter.call(textarea, text);
        } else {
          textarea.value = text;
        }
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));

        setTimeout(() => {
          const sendBtn = document.querySelector('[data-testid="composer-bar"] button[type="submit"], [data-testid="composer-bar"] button[aria-label*="Send"], [data-testid="composer-bar"] button[aria-label*="Enviar"]');
          if (sendBtn && !sendBtn.disabled) {
            sendBtn.click();
          }
        }, 120);
      }
    },

    escape(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }
  };

  window.AGUIEngine = AGUI;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => AGUI.init());
  } else {
    AGUI.init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
