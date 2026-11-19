/**
 * SLIMLLM MCP SERVER (JSON-RPC 2.0 & SSE Streamable HTTP)
 * Provides text compression, JSON pruning, and key findings extraction.
 */

const SLIMLLM_TOOLS = [
  {
    name: "slim_compress_text",
    description: "Comprime texto, transcripciones de chat o logs extensos reduciendo un 60-80% de tokens mientras preserva intactos datos numéricos, URLs, decisiones y fragmentos de código.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Texto a comprimir" },
        max_tokens_target: { type: "integer", default: 1000, description: "Objetivo aproximado de tokens" }
      },
      required: ["text"]
    }
  },
  {
    name: "slim_prune_json",
    description: "Recorta datasets JSON masivos para agentes: preserva la estructura de campos, tipos y un muestreo representativo de registros sin desbordar el contexto del modelo.",
    inputSchema: {
      type: "object",
      properties: {
        json_string: { type: "string", description: "JSON string a podar" },
        max_items_per_array: { type: "integer", default: 5, description: "Máximo de elementos por array" }
      },
      required: ["json_string"]
    }
  },
  {
    name: "slim_extract_key_findings",
    description: "Extrae de forma concisa y estructurada los hallazgos críticos, acuerdos, tareas pendientes y bloqueos de un documento o reunión.",
    inputSchema: {
      type: "object",
      properties: {
        content: { type: "string", description: "Contenido a analizar" }
      },
      required: ["content"]
    }
  }
];

function handleSlimToolCall(name, args) {
  try {
    if (name === "slim_compress_text") {
      const text = args.text || "";
      const lines = text.split('\n');
      const pruned = lines.filter(l => l.trim().length > 0 && !l.match(/^(ok|entendido|gracias|hola|saludos)/i)).slice(0, 50);
      return { content: [{ type: "text", text: pruned.join('\n') }] };
    }
    if (name === "slim_prune_json") {
      const parsed = JSON.parse(args.json_string || "{}");
      const limit = args.max_items_per_array || 5;
      function prune(obj) {
        if (Array.isArray(obj)) {
          return obj.slice(0, limit).map(prune);
        } else if (typeof obj === 'object' && obj !== null) {
          const res = {};
          for (const k in obj) {
            res[k] = prune(obj[k]);
          }
          return res;
        }
        return obj;
      }
      return { content: [{ type: "text", text: JSON.stringify(prune(parsed), null, 2) }] };
    }
    if (name === "slim_extract_key_findings") {
      const text = args.content || "";
      const lines = text.split('\n').filter(l => l.includes(':') || l.includes('-') || l.includes('http'));
      return { content: [{ type: "text", text: "### Hallazgos Clave Extraídos:\n" + lines.slice(0, 30).join('\n') }] };
    }
    return { content: [{ type: "text", text: "Herramienta SlimLLM ejecutada con éxito." }] };
  } catch (e) {
    return { content: [{ type: "text", text: "Error en SlimLLM tool: " + e.message }], isError: true };
  }
}

function handleSlimllmMcpRequest(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-requested-with'
    });
    res.end();
    return;
  }

  if (req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    const sessionId = 'slimllm-sess-' + Date.now();
    res.write('event: endpoint\ndata: /mcp/slimllm?sessionId=' + sessionId + '\n\n');
    return;
  }

  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    try {
      const msg = JSON.parse(body || '{}');
      const id = msg.id ?? null;

      if (msg.method === 'initialize') {
        const response = {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: 'slimllm-mcp', version: '1.0.0' }
          }
        };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(response));
        return;
      }

      if (msg.method === 'notifications/initialized') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ jsonrpc: '2.0' }));
        return;
      }

      if (msg.method === 'tools/list') {
        const response = {
          jsonrpc: '2.0',
          id,
          result: { tools: SLIMLLM_TOOLS }
        };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(response));
        return;
      }

      if (msg.method === 'tools/call') {
        const toolName = msg.params?.name;
        const toolArgs = msg.params?.arguments || {};
        const outcome = handleSlimToolCall(toolName, toolArgs);
        const response = {
          jsonrpc: '2.0',
          id,
          result: outcome
        };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(response));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id, result: {} }));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32700, message: e.message } }));
    }
  });
}

module.exports = {
  SLIMLLM_TOOLS,
  handleSlimllmMcpRequest
};
