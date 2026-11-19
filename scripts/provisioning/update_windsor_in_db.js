const { Client } = require("pg");

const client = new Client({
  host: "smartprotection-postgres-1",
  port: 5432,
  user: "rakazo_smart",
  password: "${POSTGRES_PASSWORD}",
  database: "rakazo"
});

async function run() {
  await client.connect();

  const windsorDirective = `

## INTEGRACIÓN OFICIAL WINDSOR.AI (GOOGLE ADS, HUBSPOT, SEARCH CONSOLE, GA4)
Todos los agentes tienen acceso garantizado a las estadísticas y métricas de marketing a través de la API oficial de Windsor.ai.
- **API Key Oficial:** \`3cad6bb9b2df4976836a0220436b101fdf4a\`
- **Usuario/Cuenta:** \`marketing@smartprotection.com\`
- **Variable de Entorno en Entorno de Ejecución:** \`WINDSOR_API_KEY\`
- **Endpoints y Conectores Activos:**
  * Vista General / Multicanal: \`https://connectors.windsor.ai/all?api_key=3cad6bb9b2df4976836a0220436b101fdf4a&date_preset=last_30d&fields=datasource,campaign,clicks,impressions,spend,conversions\`
  * Google Ads: \`https://connectors.windsor.ai/google_ads?api_key=3cad6bb9b2df4976836a0220436b101fdf4a&fields=campaign,clicks,impressions,spend,conversions\`
  * HubSpot CRM: \`https://connectors.windsor.ai/hubspot?api_key=3cad6bb9b2df4976836a0220436b101fdf4a&fields=email,lifecyclestage,original_source\`
  * Google Search Console: \`https://connectors.windsor.ai/searchconsole?api_key=3cad6bb9b2df4976836a0220436b101fdf4a&fields=query,clicks,impressions,ctr,position\`
Cualquier agente que requiera consultar estadísticas, auditar campañas o sincronizar leads debe utilizar directamente esta credencial o invocar los scripts de extracción rápida.
`;

  // 1. Update MEMORY_SMART_PROTECTION.md in memory_documents
  const memRes = await client.query("SELECT id, content FROM memory_documents WHERE id = 'cmem_5773e51090765c2a984746a4';");
  if (memRes.rows.length > 0) {
    let currentMem = memRes.rows[0].content;
    if (!currentMem.includes("3cad6bb9b2df4976836a0220436b101fdf4a")) {
      const updatedMem = currentMem + "\n" + windsorDirective;
      await client.query("UPDATE memory_documents SET content = $1 WHERE id = 'cmem_5773e51090765c2a984746a4';", [updatedMem]);
      console.log("SUCCESS: MEMORY_SMART_PROTECTION.md updated with Windsor.ai API credentials.");
    } else {
      console.log("ALREADY PRESENT in MEMORY_SMART_PROTECTION.md");
    }
  }

  // 2. Update bots instructions for Chief, HubSpot Lead Manager, and Google Ads specialist
  const botsToUpdate = [
    'cmwb6tsza40ttrmxik08jzmvn', // Chief
    'sp_bot_hubspot_lead_mgr_001', // HubSpot Smart Lead Manager
    'sp_bot_17a437a5307e02e30babd46a' // Especialista Google Ads
  ];

  for (const botId of botsToUpdate) {
    const bRes = await client.query("SELECT id, name, instructions FROM bots WHERE id = $1;", [botId]);
    if (bRes.rows.length > 0) {
      let inst = bRes.rows[0].instructions || "";
      if (!inst.includes("3cad6bb9b2df4976836a0220436b101fdf4a")) {
        const newInst = inst + "\n" + windsorDirective;
        await client.query("UPDATE bots SET instructions = $1 WHERE id = $2;", [newInst, botId]);
        console.log(`SUCCESS: Bot ${bRes.rows[0].name} (${botId}) instructions updated.`);
      } else {
        console.log(`ALREADY PRESENT in Bot ${bRes.rows[0].name}`);
      }
    }
  }

  await client.end();
}

run().catch(console.error);
