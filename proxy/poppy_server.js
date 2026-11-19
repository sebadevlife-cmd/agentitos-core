/**
 * POPPY PROTOCOL v1.0 GATEWAY & SERVER
 * Multi-tenant Personal Agent Protocol Manifests, DPoP/Session Auth & Operations Governance
 */

const fs = require('fs');
const path = require('path');

// In-memory pending operations store
const pendingOperations = new Map();

function getPoppyManifest(tenantSlug = 'default', host = 'agentitosai.com') {
  let tenantName = 'Agentitos Enterprise Platform';
  let issuer = `https://${host}`;
  let desc = 'Multi-tenant Agentic Ecosystem with Argus Memory & AG-UI Governance';

  if (tenantSlug === 'ised' || host.includes('ised')) {
    tenantName = 'ISED Formacion AI Platform';
    desc = 'Ecosistema de Formacion Profesional y Servicios Educativos Inteligentes';
  } else if (tenantSlug === 'smartprotection' || host.includes('smartprotection')) {
    tenantName = 'Smart Protection Brand & Distribution Intelligence';
    desc = 'Proteccion de Propiedad Intelectual, Marca y Monitorizacion contra Infracciones';
  }

  return {
    "$schema": "https://personalagentprotocol.org/schemas/v1.0/manifest.json",
    "poppy_version": "1.0",
    "issuer": issuer,
    "tenant": tenantSlug,
    "name": tenantName,
    "description": desc,
    "auth": {
      "supported_types": ["dpop_bearer", "oauth2_client_credentials"],
      "token_endpoint": "https://proxy.agentitosai.com/api/poppy/oauth/token",
      "jwks_uri": "https://proxy.agentitosai.com/api/poppy/.well-known/jwks.json"
    },
    "channels": {
      "mcp": [
        {
          "name": "Agentitos Core Catalog",
          "url": "https://proxy.agentitosai.com/mcp/core-catalog",
          "transport": "sse"
        },
        {
          "name": "Booking & Appointments",
          "url": "https://proxy.agentitosai.com/mcp/booking-service",
          "transport": "sse"
        },
        {
          "name": "Concat Video MCP Engine",
          "url": "https://proxy.agentitosai.com/mcp/concat",
          "transport": "streamable_http"
        }
      ],
      "openapi": [
        {
          "name": "Tenant Public API",
          "url": `https://${host}/api/v1/openapi.json`
        }
      ],
      "agent_endpoint": {
        "url": "https://proxy.agentitosai.com/api/poppy/v1/agent/ask",
        "protocol": "ucp",
        "models": ["gemini-2.5-flash", "glm-4-9b-chat"]
      }
    },
    "extensions": {
      "operations_governance": {
        "approval_required": true,
        "approval_mechanism": "ag_ui_action_card",
        "timeout_seconds": 300
      }
    }
  };
}

// Poppy Request Handler
function handlePoppyRequest(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, DPoP, Poppy-Session, x-api-key');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const urlObj = new URL(req.url, 'http://127.0.0.1');
  const hostHeader = req.headers.host || 'agentitosai.com';

  // 1. /.well-known/poppy.json
  if (urlObj.pathname === '/.well-known/poppy.json') {
    let slug = 'default';
    if (hostHeader.includes('ised')) slug = 'ised';
    if (hostHeader.includes('smartprotection')) slug = 'smartprotection';
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getPoppyManifest(slug, hostHeader), null, 2));
    return;
  }

  // 2. /tenants/:slug/.well-known/poppy.json
  const tenantMatch = urlObj.pathname.match(/^\/tenants\/([a-zA-Z0-9_-]+)\/\.well-known\/poppy\.json/);
  if (tenantMatch) {
    const slug = tenantMatch[1];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getPoppyManifest(slug, hostHeader), null, 2));
    return;
  }

  // 3. JWKS endpoint
  if (urlObj.pathname === '/api/poppy/.well-known/jwks.json') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      keys: [
        {
          kty: "RSA",
          use: "sig",
          alg: "RS256",
          kid: "agentitos-poppy-2026",
          n: "u1Poppy2026PublicKeyMockAgentitosFederationNetworkKeyCertBase64",
          e: "AQAB"
        }
      ]
    }));
    return;
  }

  // 4. Token endpoint
  if (urlObj.pathname === '/api/poppy/oauth/token') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      access_token: "dpop_tok_" + Date.now().toString(36),
      token_type: "DPoP",
      expires_in: 3600,
      scope: "agent:read agent:write operations:governed"
    }));
    return;
  }

  // 5. Agent Ask Endpoint (UCP Protocol)
  if (urlObj.pathname === '/api/poppy/v1/agent/ask') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const isMutation = payload.is_mutation || payload.type === 'action' || req.method === 'POST' && (payload.action === 'checkout' || payload.action === 'book' || payload.action === 'transfer');

        if (isMutation) {
          const opId = 'op_' + Date.now().toString(36);
          const opData = {
            op_id: opId,
            status: 'pending_approval',
            requested_by: req.headers['poppy-session'] || 'external_agent',
            details: payload.details || payload.message || 'Operacion sensible solicitada por agente externo',
            created_at: new Date().toISOString()
          };
          pendingOperations.set(opId, opData);

          // Return 202 Accepted with operation card and status polling
          res.writeHead(202, { 
            'Content-Type': 'application/json',
            'Poppy-Operation-Id': opId,
            'Poppy-Operation-Status': `https://proxy.agentitosai.com/api/poppy/v1/operations/${opId}`
          });
          res.end(JSON.stringify({
            status: 'pending_approval',
            operation_id: opId,
            message: 'La operacion requiere aprobacion del operador humano en Co-Lab AI Studio.',
            ag_ui_card: {
              type: "action-buttons-card",
              title: "🔒 Autorización de Operación Externa (Poppy v1.0)",
              description: `El agente externo solicita: ${opData.details}. ¿Autorizas la transacción?`,
              actions: [
                { label: "✅ Aprobar Transacción", style: "success", message: `/poppy-approve ${opId}` },
                { label: "❌ Rechazar", style: "danger", message: `/poppy-reject ${opId}` }
              ]
            }
          }));
          return;
        }

        // Read query response
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'success',
          response: `[Poppy v1.0 UCP Router] Consulta procesada para: "${payload.query || payload.message || 'info'}"`,
          tenant: hostHeader
        }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: e.message }));
      }
    });
    return;
  }

  // 6. Operation Status & Approval Check
  const opMatch = urlObj.pathname.match(/^\/api\/poppy\/v1\/operations\/([a-zA-Z0-9_-]+)/);
  if (opMatch) {
    const opId = opMatch[1];
    const op = pendingOperations.get(opId);
    if (!op) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Operacion no encontrada o expirada' }));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        const p = JSON.parse(body || '{}');
        if (p.action === 'approve') {
          op.status = 'approved';
          op.resolved_at = new Date().toISOString();
        } else if (p.action === 'reject') {
          op.status = 'rejected';
          op.resolved_at = new Date().toISOString();
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(op));
      });
      return;
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(op));
    return;
  }

  // Fallback 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint Poppy no encontrado' }));
}

module.exports = {
  getPoppyManifest,
  handlePoppyRequest,
  pendingOperations
};
