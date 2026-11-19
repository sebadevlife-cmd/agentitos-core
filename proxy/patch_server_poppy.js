const fs = require('fs');

let s = fs.readFileSync('/data/proxy/server.js', 'utf8');
if (!s.includes('handlePoppyRequest')) {
  s = "const { handlePoppyRequest } = require('./poppy_server.js');\n" + s;
  const target = "if (req.url && req.url.startsWith('/mcp/concat')) {\n    handleConcatMcpRequest(req, res);\n    return;\n  }";
  const addition = target + "\n  if (req.url && (req.url.startsWith('/.well-known/poppy.json') || req.url.startsWith('/tenants/') || req.url.startsWith('/api/poppy'))) {\n    handlePoppyRequest(req, res);\n    return;\n  }";
  s = s.replace(target, addition);
  fs.writeFileSync('/data/proxy/server.js', s);
  console.log('Mounted Poppy endpoints successfully in server.js');
} else {
  console.log('Poppy endpoints already mounted');
}
