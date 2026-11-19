const http = require('http');
const crypto = require('crypto');

const secKey = crypto.randomBytes(16).toString('base64');

const req = http.request({
  host: '127.0.0.1',
  port: 4000,
  path: '/mcp/chrome-relay/ws?token=test-token&browserId=test_opencode_browser',
  headers: {
    'Connection': 'Upgrade',
    'Upgrade': 'websocket',
    'Sec-WebSocket-Version': 13,
    'Sec-WebSocket-Key': secKey
  }
});

req.on('upgrade', (res, socket, upgradeHead) => {
  console.log('WS UPGRADE SUCCESS: Status', res.statusCode);
  console.log('Headers Upgrade:', res.headers['upgrade']);
  console.log('Headers Sec-WebSocket-Accept:', res.headers['sec-websocket-accept']);
  
  // Clean close
  socket.end();
  process.exit(0);
});

req.on('error', (err) => {
  console.error('WS Upgrade Error:', err.message);
  process.exit(1);
});

req.end();
