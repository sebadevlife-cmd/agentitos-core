const fs = require('fs');
const file = '/data/proxy/server.js';
let content = fs.readFileSync(file, 'utf8');

// 1. Add requires at top if not present
if (!content.includes('handleCodeineMcp')) {
  const requires = `const { handleMcpRequest: handleCodeineMcp } = require('./codeine_mcp.js');
const { handleSlimllmMcpRequest } = require('./slimllm_mcp.js');
const { handleOpenAiAdsMcpRequest } = require('./openai_ads_mcp.js');
`;
  content = requires + content;
}

// 2. Add route handlers right after OPTIONS check
const targetOptions = `  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }`;

const replacementRoutes = `  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // MCP Streamable Endpoints
  if (req.url && req.url.startsWith('/mcp/codeine')) {
    handleCodeineMcp(req, res);
    return;
  }
  if (req.url && req.url.startsWith('/mcp/slimllm')) {
    handleSlimllmMcpRequest(req, res);
    return;
  }
  if (req.url && req.url.startsWith('/mcp/openai-ads')) {
    handleOpenAiAdsMcpRequest(req, res);
    return;
  }`;

if (!content.includes(targetOptions)) {
  console.error('targetOptions not found!');
  process.exit(1);
}
content = content.replace(targetOptions, replacementRoutes);

fs.writeFileSync(file, content, 'utf8');
console.log('Successfully patched /data/proxy/server.js with MCP endpoints!');
