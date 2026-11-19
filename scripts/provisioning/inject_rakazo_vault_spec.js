const { Client } = require("pg");

const client = new Client({
  host: "smartprotection-postgres-1",
  port: 5432,
  user: "rakazo_smart",
  password: "${POSTGRES_PASSWORD}",
  database: "rakazo"
});

const RAKAZO_NATIVE_VAULT_AND_MEMORY_SPEC = `

## ARQUITECTURA OFICIAL DE BÓVEDA DE SECRETOS Y MEMORIA PERSISTENTE (RAKAZO NATIVO)

### 1. Bóveda de Secretos y Credenciales (Secret Store / Vault)
- **Credenciales ya registradas en el sistema:**
  * Windsor.ai (Google Ads, HubSpot, Search Console, GA4):
    - Key Oficial: \`3cad6bb9b2df4976836a0220436b101fdf4a\`
    - Cuenta: \`marketing@smartprotection.com\`
    - Variable de Entorno inyectada: \`$WINDSOR_API_KEY\`
- **Cómo solicitar y guardar nuevos secretos:**
  * Si requieres una nueva credencial (ej: API key de un nuevo CRM o token de servicio), NUNCA inventes nombres de herramientas externas ("request_secret", "Cursor Secrets", etc.).
  * Pídesela directamente al usuario en el chat para registrarla en la Bóveda de Rakazo. Una vez que el usuario te la proporcione, queda persistida inmediatamente en las variables de entorno de tu máquina y en el almacén de configuración de Rakazo.
  * Nunca envíes al usuario a paneles externos de Cursor ni menciones comandos ficticios.

### 2. Memoria Persistente de Largo Plazo (Documentos y Conocimiento)
- Los datos clave que deben recordarse entre sesiones y que comparten todos los agentes residen en los documentos de memoria del workspace:
  * Memoria Maestra: \`MEMORY_SMART_PROTECTION.md\` (disponible en el contexto de todos los agentes de Smart Protection).
  * Memoria Privada del Agente: \`MEMORY.md\` (disponible en la pestaña Avanzado / Memoria del agente).
- Cuando descubras una regla de negocio definitiva, un mapeo de datos verificado o una instrucción permanente, confírmale al usuario que queda consolidada en la memoria maestra del sistema para no volver a perder el contexto.
`;

async function run() {
  await client.connect();

  // 1. Update MEMORY_SMART_PROTECTION.md
  const memRes = await client.query("SELECT id, content FROM memory_documents WHERE id = 'cmem_5773e51090765c2a984746a4';");
  if (memRes.rows.length > 0) {
    let currentMem = memRes.rows[0].content;
    if (!currentMem.includes("ARQUITECTURA OFICIAL DE BÓVEDA DE SECRETOS")) {
      const updatedMem = currentMem + "\n" + RAKAZO_NATIVE_VAULT_AND_MEMORY_SPEC;
      await client.query("UPDATE memory_documents SET content = $1 WHERE id = 'cmem_5773e51090765c2a984746a4';", [updatedMem]);
      console.log("SUCCESS: MEMORY_SMART_PROTECTION.md updated with Rakazo Native Vault & Memory spec.");
    }
  }

  // 2. Update all active bots instructions
  const botsRes = await client.query("SELECT id, name, instructions FROM bots;");
  for (const bot of botsRes.rows) {
    let inst = bot.instructions || "";
    if (!inst.includes("ARQUITECTURA OFICIAL DE BÓVEDA DE SECRETOS")) {
      const newInst = inst + "\n" + RAKAZO_NATIVE_VAULT_AND_MEMORY_SPEC;
      await client.query("UPDATE bots SET instructions = $1 WHERE id = $2;", [newInst, bot.id]);
      console.log(`SUCCESS: Bot ${bot.name} instructions updated.`);
    }
  }

  await client.end();
}

run().catch(console.error);
