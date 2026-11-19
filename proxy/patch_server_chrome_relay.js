const fs = require('fs');

let s = fs.readFileSync('/data/proxy/server.js', 'utf8');

// 1. Add import
if (!s.includes('chrome_relay_mcp.js')) {
  s = "const { chromeRelayMcp } = require('./chrome_relay_mcp.js');\n" + s;
}

// 2. Add HTTP handler for /mcp/chrome-relay
const targetHttp = "if (req.url && req.url.startsWith('/mcp/concat')) {\n    handleConcatMcpRequest(req, res);\n    return;\n  }";
const relayHttp = `if (req.url && req.url.startsWith('/mcp/chrome-relay')) {
    chromeRelayMcp.handleMcpHttpRequest(req, res);
    return;
  }
  ` + targetHttp;

if (!s.includes("req.url.startsWith('/mcp/chrome-relay')")) {
  s = s.replace(targetHttp, relayHttp);
}

// 3. Add WebSocket upgrade handler
if (!s.includes("server.on('upgrade'")) {
  const targetServerListen = "server.listen(PORT, '0.0.0.0', () => {";
  const upgradeHandler = `server.on('upgrade', (req, socket, head) => {
  if (req.url && (req.url.startsWith('/mcp/chrome-relay/ws') || req.url.startsWith('/chrome-relay/ws') || req.url.startsWith('/ws/chrome-relay'))) {
    chromeRelayMcp.handleUpgrade(req, socket, head);
  } else {
    socket.destroy();
  }
});

` + targetServerListen;

  s = s.replace(targetServerListen, upgradeHandler);
}

fs.writeFileSync('/data/proxy/server.js', s);
console.log('Successfully patched server.js with Chrome Relay MCP HTTP & WebSocket upgrade!');
