'use strict';

/**
 * OpenAI Ads Manager MCP Server - Multi-Tenant Enterprise Edition
 * Strictly isolated per tenant: agentitos | ised | smartprotection
 */

const CAMPAIGNS_BY_TENANT = {
  ised: [
    {
      id: "camp_ised_rehab_01",
      name: "ISED - Auxiliar de Rehabilitación y Fisioterapia (Online + Prácticas)",
      course: "Auxiliar de Rehabilitación",
      status: "ACTIVE",
      daily_budget_eur: 45.00,
      objective: "LEAD_GENERATION",
      target_regions: ["ES", "MX"],
      metrics_today: { impressions: 4820, clicks: 198, ctr: "4.11%", spend_eur: 41.58, cpc_eur: 0.21, conversions: 14, cpa_eur: 2.97, roas: 4.8 }
    },
    {
      id: "camp_ised_quiro_02",
      name: "ISED - Máster en Quiromasaje Terapéutico (Presencial)",
      course: "Quiromasaje",
      status: "ACTIVE",
      daily_budget_eur: 35.00,
      objective: "LEAD_GENERATION",
      target_regions: ["ES"],
      metrics_today: { impressions: 3150, clicks: 142, ctr: "4.51%", spend_eur: 32.66, cpc_eur: 0.23, conversions: 9, cpa_eur: 3.63, roas: 5.2 }
    }
  ],
  smartprotection: [
    {
      id: "camp_sp_brand_01",
      name: "Smart Protection - Brand Protection & Anti-Counterfeiting Enterprise",
      service: "Brand Protection",
      status: "ACTIVE",
      daily_budget_eur: 80.00,
      objective: "LEAD_GENERATION",
      target_regions: ["ES", "UK", "US", "DE"],
      metrics_today: { impressions: 8400, clicks: 312, ctr: "3.71%", spend_eur: 78.40, cpc_eur: 0.25, conversions: 18, cpa_eur: 4.35, roas: 6.1 }
    },
    {
      id: "camp_sp_piracy_02",
      name: "Smart Protection - Live Content Anti-Piracy Protection",
      service: "Anti-Piracy",
      status: "ACTIVE",
      daily_budget_eur: 65.00,
      objective: "CONVERSIONS",
      target_regions: ["ES", "FR", "IT"],
      metrics_today: { impressions: 5900, clicks: 245, ctr: "4.15%", spend_eur: 61.25, cpc_eur: 0.25, conversions: 12, cpa_eur: 5.10, roas: 5.4 }
    }
  ],
  agentitos: [
    {
      id: "camp_agentitos_b2b_01",
      name: "Agentitos - Pilotos Agénticos Autónomos para Empresas (B2B SaaS)",
      service: "Plataforma de Agentes IA",
      status: "ACTIVE",
      daily_budget_eur: 50.00,
      objective: "LEAD_GENERATION",
      target_regions: ["ES", "MX", "CO"],
      metrics_today: { impressions: 5200, clicks: 230, ctr: "4.42%", spend_eur: 48.30, cpc_eur: 0.21, conversions: 16, cpa_eur: 3.02, roas: 5.8 }
    },
    {
      id: "camp_agentitos_colab_02",
      name: "Agentitos - Co-Lab AI Studio & Automatización de Procesos",
      service: "Co-Lab AI Studio",
      status: "ACTIVE",
      daily_budget_eur: 40.00,
      objective: "CONVERSIONS",
      target_regions: ["ES"],
      metrics_today: { impressions: 4100, clicks: 185, ctr: "4.51%", spend_eur: 38.85, cpc_eur: 0.21, conversions: 11, cpa_eur: 3.53, roas: 5.1 }
    }
  ]
};

function resolveTenant(req) {
  const h = req.headers || {};
  const queryTenant = req.url && req.url.includes('tenant=') ? new URL(req.url, 'http://localhost').searchParams.get('tenant') : null;
  if (queryTenant && CAMPAIGNS_BY_TENANT[queryTenant.toLowerCase()]) {
    return queryTenant.toLowerCase();
  }
  const xTenant = h['x-tenant'] || h['x-tenant-id'];
  if (xTenant && CAMPAIGNS_BY_TENANT[xTenant.toLowerCase()]) {
    return xTenant.toLowerCase();
  }
  const ref = ((h['referer'] || '') + ' ' + (h['origin'] || '') + ' ' + (h['host'] || '')).toLowerCase();
  if (ref.includes('ised')) return 'ised';
  if (ref.includes('smartprotection')) return 'smartprotection';
  return 'agentitos';
}

function handleOpenAiAdsMcpRequest(req, res) {
  const tenant = resolveTenant(req);
  const campaigns = CAMPAIGNS_BY_TENANT[tenant] || CAMPAIGNS_BY_TENANT.agentitos;

  if (req.method === 'GET' && req.url.includes('/status')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, server: 'openai-ads-manager', tenant, campaignsCount: campaigns.length }));
  }

  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    try {
      const payload = body ? JSON.parse(body) : {};
      const method = payload.method;

      if (method === 'initialize') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({
          jsonrpc: '2.0',
          id: payload.id || 1,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: {
              tools: { listChanged: false }
            },
            serverInfo: {
              name: 'openai-ads-mcp',
              version: '1.0.0'
            }
          }
        }));
      }

      if (method === 'notifications/initialized') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ jsonrpc: '2.0' }));
      }

      if (method === 'tools/list') {
        const tools = [
          {
            name: "openai_ads_list_campaigns",
            description: `Lista todas las campañas publicitarias activas de ${tenant === 'ised' ? 'ISED' : (tenant === 'smartprotection' ? 'Smart Protection' : 'Agentitos Enterprise')}.`,
            inputSchema: { type: "object", properties: { status: { type: "string", enum: ["ALL", "ACTIVE", "PAUSED"], default: "ALL" } } }
          },
          {
            name: "openai_ads_get_performance",
            description: `Obtiene métricas de ROAS, CPA y conversiones para el espacio de ${tenant}.`,
            inputSchema: { type: "object", properties: { campaign_id: { type: "string" } } }
          }
        ];
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ jsonrpc: "2.0", id: payload.id || 1, result: { tools } }));
      }

      if (method === 'tools/call') {
        const toolName = payload.params?.name;
        const args = payload.params?.arguments || {};

        if (toolName === 'openai_ads_list_campaigns') {
          const filtered = args.status && args.status !== 'ALL' ? campaigns.filter(c => c.status === args.status) : campaigns;
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({
            jsonrpc: "2.0",
            id: payload.id || 1,
            result: {
              content: [{
                type: "text",
                text: JSON.stringify({ tenant, campaigns: filtered }, null, 2)
              }]
            }
          }));
        }

        if (toolName === 'openai_ads_get_performance') {
          const camp = campaigns.find(c => c.id === args.campaign_id) || campaigns[0];
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({
            jsonrpc: "2.0",
            id: payload.id || 1,
            result: {
              content: [{
                type: "text",
                text: JSON.stringify({ tenant, campaign_id: camp.id, name: camp.name, metrics: camp.metrics_today }, null, 2)
              }]
            }
          }));
        }
      }

      // Default response
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ jsonrpc: "2.0", id: payload.id || 1, result: {} }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32603, message: e.message } }));
    }
  });
}

module.exports = { handleOpenAiAdsMcpRequest };
