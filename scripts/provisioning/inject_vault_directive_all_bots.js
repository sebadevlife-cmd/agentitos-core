const { Client } = require("pg");

const client = new Client({
  host: "smartprotection-postgres-1",
  port: 5432,
  user: "rakazo_smart",
  password: "${POSTGRES_PASSWORD}",
  database: "rakazo"
});

const VAULT_SECURITY_DIRECTIVE = `

## REGLA ESTRICTA DE GESTIÓN DE CREDENCIALES Y SECRETOS (BÓVEDA RAKAZO / AGENTITOS)
1. **BÓVEDA LOCAL EXCLUSIVA:** Todas las credenciales, API keys, tokens de acceso y secretos de integración (HubSpot, Google Ads, Windsor.ai, Meta, LinkedIn, etc.) pertenecen y se almacenan EXCLUSIVAMENTE en la Bóveda de Rakazo / Agentitos (entorno local del workspace / base de datos local).
2. **PROHIBICIÓN TOTAL DE SISTEMAS EN LA NUBE EXTERNOS (CURSOR SECRETS / CLOUD AGENTS):** 
   - Queda TERMINANTEMENTE PROHIBIDO solicitar, mencionar, recomendar o sugerir al usuario que guarde credenciales en "Cursor Secrets", "Cursor Cloud", "Cursor Dashboard" o cualquier bóveda externa de Cursor u otros proveedores en la nube.
   - Si requieres una credencial o API key que no esté configurada, pídesela SIEMPRE al usuario para registrarla directamente en la **Bóveda de Rakazo** o en las variables de entorno locales de la instancia.
3. **ACCESO UNIFICADO VÍA WINDSOR.AI:**
   - Para cualquier consulta de datos, analítica o auditoría comercial y de marketing (Google Ads, GA4, HubSpot, Search Console), utiliza SIEMPRE el conector centralizado de **Windsor.ai**.
   - No solicites inicios de sesión interactivos en el navegador ni APIs directas aisladas si los datos ya están canalizados a través de Windsor.ai.
`;

async function run() {
  await client.connect();

  // 1. Update MEMORY_SMART_PROTECTION.md
  const memRes = await client.query("SELECT id, content FROM memory_documents WHERE id = 'cmem_5773e51090765c2a984746a4';");
  if (memRes.rows.length > 0) {
    let currentMem = memRes.rows[0].content;
    if (!currentMem.includes("BÓVEDA RAKAZO / AGENTITOS")) {
      const updatedMem = currentMem + "\n" + VAULT_SECURITY_DIRECTIVE;
      await client.query("UPDATE memory_documents SET content = $1 WHERE id = 'cmem_5773e51090765c2a984746a4';", [updatedMem]);
      console.log("SUCCESS: MEMORY_SMART_PROTECTION.md updated with Vault Security Directive.");
    } else {
      console.log("ALREADY PRESENT in MEMORY_SMART_PROTECTION.md");
    }
  }

  // 2. Update all active bots instructions
  const botsRes = await client.query("SELECT id, name, instructions FROM bots;");
  for (const bot of botsRes.rows) {
    let inst = bot.instructions || "";
    if (!inst.includes("BÓVEDA RAKAZO / AGENTITOS")) {
      const newInst = inst + "\n" + VAULT_SECURITY_DIRECTIVE;
      await client.query("UPDATE bots SET instructions = $1 WHERE id = $2;", [newInst, bot.id]);
      console.log(`SUCCESS: Bot ${bot.name} (${bot.id}) updated with Vault Security Directive.`);
    } else {
      console.log(`ALREADY PRESENT in Bot ${bot.name}`);
    }
  }

  await client.end();
}

run().catch(console.error);
