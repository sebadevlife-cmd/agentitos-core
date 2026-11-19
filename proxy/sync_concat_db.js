const { Pool } = require('pg');

async function syncTenant(tenantName, connStr) {
  console.log(`\n=== SYNCING CONCAT MCP TO ${tenantName} ===`);
  const pool = new Pool({ connectionString: connStr });
  try {
    const spaces = await pool.query('SELECT id FROM spaces LIMIT 1');
    if (!spaces.rows.length) return;
    const spaceId = spaces.rows[0].id;

    const users = await pool.query('SELECT id FROM "user"');
    console.log(`Found ${users.rows.length} users in ${tenantName}`);

    for (const u of users.rows) {
      const uid = u.id;
      await pool.query(`
        INSERT INTO mcp_servers (
          id, "spaceId", "userId", slug, name, description,
          transport, endpoint, command, args, env, headers,
          "secretId", enabled, revision, "createdAt", "updatedAt",
          files, "healthStatus", "healthMessage", "healthToolCount",
          "healthCheckedAt", "installId", "allSpaces", "hasArgs",
          "allBots", "verbatimResults"
        ) VALUES (
          $1, $2, $3, 'concat-mcp', 'Concat Video MCP Engine',
          'Concat v1.0 Headless Video & Subtitle Engine: montaje de timelines, eliminacion de fondos, locucion neural, subtitulos palabra a palabra y exportacion 4K.',
          'streamable_http', 'https://proxy.agentitosai.com/mcp/concat',
          NULL, '[]'::jsonb, '{}'::jsonb, '{}'::jsonb, NULL,
          true, 1, NOW(), NOW(), '{}'::jsonb, 'ok', NULL, 5, NOW(),
          NULL, true, false, true, false
        )
        ON CONFLICT ("spaceId", "userId", slug) DO UPDATE SET
          name = EXCLUDED.name,
          endpoint = EXCLUDED.endpoint,
          description = EXCLUDED.description,
          enabled = true,
          "healthStatus" = 'ok',
          "healthMessage" = NULL,
          "healthToolCount" = 5,
          "healthCheckedAt" = NOW(),
          "allSpaces" = true,
          "allBots" = true,
          "updatedAt" = NOW()
      `, [`cmw_concat_${tenantName.toLowerCase()}_${uid.slice(0, 10)}`, spaceId, uid]);
    }

    const current = await pool.query('SELECT name, slug, "healthStatus", endpoint FROM mcp_servers WHERE slug = $1', ['concat-mcp']);
    console.log(`Updated mcp_servers in ${tenantName}:`, current.rows);
  } catch (err) {
    console.error(`Error in ${tenantName}:`, err.message);
  } finally {
    await pool.end();
  }
}

async function main() {
  await syncTenant('ISED', process.env.ISED_DATABASE_URL || '');
  await syncTenant('SMARTPROTECTION', process.env.SMARTPROTECTION_DATABASE_URL || '');
  await syncTenant('AGENTITOS', process.env.AGENTITOS_DATABASE_URL || '');
}

main().catch(console.error);
