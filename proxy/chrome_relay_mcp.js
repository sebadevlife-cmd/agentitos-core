/**
 * CHROME-RELAY-MCP: Secure WebSocket Relay for OpenCode Browse & Browser Automation
 * Connects Agentitos in Hetzner to OpenCode Browse running in User Chrome.
 * Includes Sensitive Boundary Detector: halts agent and triggers A2UI Human Approval.
 */

const crypto = require('crypto');
const EventEmitter = require('events');

class ChromeRelayMCP extends EventEmitter {
  constructor(options = {}) {
    super();
    this.token = options.token || process.env.CHROME_RELAY_TOKEN || '';
    this.connectedBrowsers = new Map(); // socketId -> metadata & socket
    this.pendingRequests = new Map();  // requestId -> { resolve, reject, timer }
    this.sensitiveSessions = new Map(); // sessionId -> sensitive state
  }

  /**
   * Sensitive Boundary Detector
   * Detects Login, 2FA, OTP, Bank / Payment gateways, Captchas
   */
  detectSensitiveBoundary(pageState = {}) {
    const { url = '', title = '', html = '', forms = [] } = pageState;
    const sensitiveRegex = /(login|signin|sign-in|autentica|two-factor|2fa|otp|password|contrase[ñn]a|checkout|payment|pago|tarjeta|credit-card|stripe|redsys|paypal|bizum|captcha|turnstile|recaptcha)/i;

    const matchedInUrl = sensitiveRegex.test(url);
    const matchedInTitle = sensitiveRegex.test(title);
    const matchedInHtml = sensitiveRegex.test(html.slice(0, 5000)); // check first 5k chars

    const hasPasswordField = Array.isArray(forms) && forms.some(f => 
      (f.inputs || []).some(inp => inp.type === 'password' || inp.name?.toLowerCase().includes('pass') || inp.name?.toLowerCase().includes('code'))
    );

    if (matchedInUrl || matchedInTitle || matchedInHtml || hasPasswordField) {
      return {
        isSensitive: true,
        reason: matchedInUrl ? 'URL_SENSITIVE_KEYWORD' : (hasPasswordField ? 'PASSWORD_OR_CODE_INPUT' : 'PAGE_CONTENT_SENSITIVE'),
        url,
        title
      };
    }

    return { isSensitive: false };
  }

  /**
   * Handle RFC 6455 WebSocket Upgrade for /mcp/chrome-relay/ws
   */
  handleUpgrade(req, socket, head) {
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
    const token = urlObj.searchParams.get('token') || req.headers['x-relay-token'];

    if (token !== this.token) {
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }

    const browserId = urlObj.searchParams.get('browserId') || 'browser_' + crypto.randomUUID().slice(0, 8);

    // Handshake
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

    const clientInfo = {
      browserId,
      socket,
      connectedAt: new Date().toISOString(),
      activeTab: null
    };

    this.connectedBrowsers.set(browserId, clientInfo);
    console.log(`[ChromeRelayMCP] OpenCode Browser connected: ${browserId}`);

    // Parse incoming frames
    let buffer = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      buffer = this._processFrames(browserId, buffer);
    });

    socket.on('close', () => {
      this.connectedBrowsers.delete(browserId);
      console.log(`[ChromeRelayMCP] Browser disconnected: ${browserId}`);
    });

    socket.on('error', (err) => {
      console.warn(`[ChromeRelayMCP] Socket error on ${browserId}:`, err.message);
      this.connectedBrowsers.delete(browserId);
    });
  }

  _processFrames(browserId, buffer) {
    while (buffer.length >= 2) {
      const byte1 = buffer[0];
      const byte2 = buffer[1];
      const opcode = byte1 & 0x0f;
      const isMasked = (byte2 & 0x80) !== 0;
      let payloadLen = byte2 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buffer.length < 4) break;
        payloadLen = buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buffer.length < 10) break;
        payloadLen = Number(buffer.readBigUInt64BE(2));
        offset = 10;
      }

      let maskKey = null;
      if (isMasked) {
        if (buffer.length < offset + 4) break;
        maskKey = buffer.slice(offset, offset + 4);
        offset += 4;
      }

      if (buffer.length < offset + payloadLen) break;

      const payload = buffer.slice(offset, offset + payloadLen);
      buffer = buffer.slice(offset + payloadLen);

      if (isMasked && maskKey) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= maskKey[i % 4];
        }
      }

      // Text frame
      if (opcode === 1) {
        try {
          const msg = JSON.parse(payload.toString('utf8'));
          this._handleBrowserMessage(browserId, msg);
        } catch (e) {
          console.error('[ChromeRelayMCP] Error parsing frame JSON:', e.message);
        }
      } else if (opcode === 8) {
        // Close frame
        const client = this.connectedBrowsers.get(browserId);
        if (client) client.socket.end();
      } else if (opcode === 9) {
        // Ping -> Pong
        this._sendFrame(browserId, 10, payload);
      }
    }
    return buffer;
  }

  _sendFrame(browserId, opcode, data) {
    const client = this.connectedBrowsers.get(browserId);
    if (!client || client.socket.destroyed) return;

    let payload = Buffer.isBuffer(data) ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data));
    let frame;
    const len = payload.length;

    if (len <= 125) {
      frame = Buffer.alloc(2 + len);
      frame[0] = 0x80 | opcode;
      frame[1] = len;
      payload.copy(frame, 2);
    } else if (len <= 65535) {
      frame = Buffer.alloc(4 + len);
      frame[0] = 0x80 | opcode;
      frame[1] = 126;
      frame.writeUInt16BE(len, 2);
      payload.copy(frame, 4);
    } else {
      frame = Buffer.alloc(10 + len);
      frame[0] = 0x80 | opcode;
      frame[1] = 127;
      frame.writeBigUInt64BE(BigInt(len), 2);
      payload.copy(frame, 10);
    }

    try {
      client.socket.write(frame);
    } catch (e) {
      console.warn(`[ChromeRelayMCP] Failed to send frame to ${browserId}:`, e.message);
    }
  }

  _handleBrowserMessage(browserId, msg) {
    if (msg.requestId && this.pendingRequests.has(msg.requestId)) {
      const { resolve, timer } = this.pendingRequests.get(msg.requestId);
      clearTimeout(timer);
      this.pendingRequests.delete(msg.requestId);
      resolve(msg.result);
      return;
    }

    if (msg.type === 'page_navigated') {
      const boundary = this.detectSensitiveBoundary(msg.pageState);
      if (boundary.isSensitive) {
        this.emit('sensitive_boundary_detected', {
          browserId,
          boundary,
          pageState: msg.pageState
        });
      }
    }
  }

  /**
   * Send command to connected browser with timeout
   */
  async sendBrowserCommand(command, params = {}, timeoutMs = 15000) {
    const available = Array.from(this.connectedBrowsers.keys());
    if (available.length === 0) {
      return {
        error: 'NO_BROWSER_CONNECTED',
        message: 'No hay instancias de OpenCode Browse conectadas actualmente mediante WebSocket.'
      };
    }

    const browserId = available[0];
    const requestId = 'req_' + crypto.randomUUID().slice(0, 8);

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        resolve({ error: 'TIMEOUT', message: 'Tiempo de espera agotado al consultar navegador.' });
      }, timeoutMs);

      this.pendingRequests.set(requestId, { resolve, timer });

      this._sendFrame(browserId, 1, {
        requestId,
        command,
        params
      });
    });
  }

  /**
   * MCP Tools Declaration
   */
  getMcpTools() {
    return [
      {
        name: "chrome_relay_status",
        description: "Comprueba el estado del túnel WebSocket hacia OpenCode Browse en el navegador del usuario.",
        inputSchema: {
          type: "object",
          properties: {}
        }
      },
      {
        name: "chrome_browse_url",
        description: "Navega a una URL usando la sesión de Chrome activa del usuario a través de OpenCode Browse.",
        inputSchema: {
          type: "object",
          properties: {
            url: { type: "string", description: "URL destino a navegar" },
            wait_until: { type: "string", enum: ["load", "networkidle"], default: "networkidle" }
          },
          required: ["url"]
        }
      },
      {
        name: "chrome_extract_page",
        description: "Extrae el texto, títulos y formulario de la pestaña activa en Chrome del usuario.",
        inputSchema: {
          type: "object",
          properties: {
            selector: { type: "string", description: "Selector CSS opcional para limitar la extracción" }
          }
        }
      },
      {
        name: "chrome_resume_session",
        description: "Reanuda la ejecución del agente tras la intervención humana en un login, 2FA o pasarela de pago.",
        inputSchema: {
          type: "object",
          properties: {
            session_id: { type: "string", description: "ID de la sesión pausada" }
          },
          required: ["session_id"]
        }
      }
    ];
  }

  /**
   * Handle MCP JSON-RPC Request over HTTP POST
   */
  async handleMcpHttpRequest(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key');

    if (req.method === 'OPTIONS') {
      res.writeHead(200);
      res.end();
      return;
    }

    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        name: "Chrome Relay MCP (OpenCode Browse)",
        status: "online",
        connected_browsers: this.connectedBrowsers.size,
        tools: this.getMcpTools()
      }, null, 2));
      return;
    }

    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const msg = JSON.parse(body || '{}');
        const id = msg.id || 1;

        if (msg.method === 'tools/list') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: { tools: this.getMcpTools() }
          }));
          return;
        }

        if (msg.method === 'tools/call') {
          const name = msg.params?.name;
          const args = msg.params?.arguments || {};
          let result = {};

          if (name === 'chrome_relay_status') {
            result = {
              connected_browsers: this.connectedBrowsers.size,
              browser_ids: Array.from(this.connectedBrowsers.keys()),
              active: this.connectedBrowsers.size > 0
            };
          } else if (name === 'chrome_browse_url') {
            // Check sensitive boundary before navigating
            const boundary = this.detectSensitiveBoundary({ url: args.url });
            if (boundary.isSensitive) {
              const sessionId = 'sens_' + Date.now().toString(36);
              this.sensitiveSessions.set(sessionId, { url: args.url, status: 'paused_for_human' });
              result = {
                status: 'PAUSED_SENSITIVE_BOUNDARY',
                session_id: sessionId,
                reason: boundary.reason,
                message: `Pausa de seguridad detectada: la URL ${args.url} contiene autenticación, 2FA o pagos. Control devuelto al usuario en Co-Lab AI Studio.`,
                a2ui_card: {
                  type: 'app-human-takeover-gate',
                  title: '🔒 Control Humano Requerido (Login / Pago / 2FA)',
                  description: `El navegador ha alcanzado: ${args.url}. Completa la acción en tu Chrome y pulsa Reanudar.`,
                  action: `/resume-chrome ${sessionId}`
                }
              };
            } else {
              result = await this.sendBrowserCommand('navigate', { url: args.url });
            }
          } else if (name === 'chrome_extract_page') {
            result = await this.sendBrowserCommand('extract', args);
          } else if (name === 'chrome_resume_session') {
            const sess = this.sensitiveSessions.get(args.session_id);
            if (sess) {
              sess.status = 'resumed';
              result = { status: 'RESUMED', session_id: args.session_id, message: 'Sesión reanudada con éxito por el operador humano.' };
            } else {
              result = { status: 'NOT_FOUND', message: 'Sesión no encontrada o ya expirada.' };
            }
          } else {
            result = { error: `Tool ${name} no encontrada` };
          }

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
              isError: !!result.error
            }
          }));
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ jsonrpc: '2.0', id, result: {} }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32700, message: err.message } }));
      }
    });
  }
}

const chromeRelayMcp = new ChromeRelayMCP();

module.exports = {
  ChromeRelayMCP,
  chromeRelayMcp
};
