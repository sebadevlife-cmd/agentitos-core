const { chromeRelayMcp } = require('/data/proxy/chrome_relay_mcp.js');
console.log('Tools:', chromeRelayMcp.getMcpTools().map(t => t.name));

const test1 = chromeRelayMcp.detectSensitiveBoundary({ url: 'https://accounts.google.com/signin/v2' });
console.log('Sensitive test Google:', test1.isSensitive, test1.reason);

const test2 = chromeRelayMcp.detectSensitiveBoundary({ url: 'https://news.ycombinator.com' });
console.log('Sensitive test HN:', test2.isSensitive);

const test3 = chromeRelayMcp.detectSensitiveBoundary({ 
  url: 'https://tienda.example.com/checkout',
  forms: [{ inputs: [{ type: 'password', name: 'user_pass' }] }]
});
console.log('Sensitive test Checkout:', test3.isSensitive, test3.reason);
