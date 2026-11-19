const fs = require('fs');

let s = fs.readFileSync('/data/proxy/server.js', 'utf8');
if (!s.includes('handleConcatMcpRequest')) {
  s = "const { handleConcatMcpRequest } = require('./concat_mcp.js');\n" + s;
  const target = "if (req.url && req.url.startsWith('/mcp/openai-ads')) {\n    handleOpenAiAdsMcpRequest(req, res);\n    return;\n  }";
  const addition = target + "\n  if (req.url && req.url.startsWith('/mcp/concat')) {\n    handleConcatMcpRequest(req, res);\n    return;\n  }";
  s = s.replace(target, addition);
  fs.writeFileSync('/data/proxy/server.js', s);
  console.log('Mounted /mcp/concat successfully in server.js');
} else {
  console.log('/mcp/concat already mounted');
}
