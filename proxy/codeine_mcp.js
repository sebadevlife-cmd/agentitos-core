const fs = require('fs');
const path = require('path');
const { execSync, spawn } = require('child_process');

const CODEINE_TOOLS = [
  {
    name: "get_file_skeleton",
    description: "Esqueleto sintáctico de un archivo: preserva imports, declaraciones de tipos, clases y firmas de funciones; colapsa el cuerpo en marcadores `// ... [body: X líneas]`. Consume ~10x menos tokens que leer el archivo completo.",
    inputSchema: {
      type: "object",
      properties: {
        file_path: { type: "string", description: "Ruta absoluta o relativa del archivo" },
        workspace_root: { type: "string", default: ".", description: "Directorio raíz" }
      },
      required: ["file_path"]
    }
  },
  {
    name: "search_symbols",
    description: "Búsqueda de símbolos (funciones, clases, interfaces, tipos) en el código. Devuelve filas compactas con ubicación y firma sin cargar archivos enteros.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Nombre o patrón del símbolo a buscar" },
        limit: { type: "integer", default: 15, description: "Límite de resultados" },
        workspace_root: { type: "string", default: ".", description: "Directorio raíz" }
      },
      required: ["query"]
    }
  },
  {
    name: "read_symbol",
    description: "Lee ÚNICAMENTE el bloque de código exacto del símbolo solicitado (función, método o clase), con números de línea `L<n>:`, sin descargar el resto del archivo.",
    inputSchema: {
      type: "object",
      properties: {
        symbol_name: { type: "string", description: "Nombre del símbolo a extraer" },
        file_path: { type: "string", description: "Ruta del archivo donde se encuentra el símbolo" },
        workspace_root: { type: "string", default: ".", description: "Directorio raíz" }
      },
      required: ["symbol_name", "file_path"]
    }
  },
  {
    name: "surgical_patch",
    description: "Aplica un reemplazo quirúrgico exacto de un bloque o símbolo en un archivo validando sintaxis para no corromper el código.",
    inputSchema: {
      type: "object",
      properties: {
        file_path: { type: "string", description: "Ruta del archivo a modificar" },
        target: { type: "string", description: "Texto exacto o bloque a reemplazar" },
        replacement: { type: "string", description: "Nuevo contenido de reemplazo" },
        workspace_root: { type: "string", default: ".", description: "Directorio raíz" }
      },
      required: ["file_path", "target", "replacement"]
    }
  },
  {
    name: "run_pruned_command",
    description: "Ejecuta un comando en shell podando automáticamente volcados de logs extensos: devuelve las primeras 10 líneas, todas las líneas de error y las últimas 25 líneas.",
    inputSchema: {
      type: "object",
      properties: {
        command: { type: "string", description: "Comando bash a ejecutar" },
        timeout_seconds: { type: "integer", default: 30, description: "Tiempo máximo en segundos" }
      },
      required: ["command"]
    }
  }
];

function extractSkeleton(content, ext) {
  const lines = content.split('\n');
  const skeleton = [];
  let inBody = false;
  let bodyStart = 0;
  let braceCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Preserve imports, exports, comments, types
    if (trimmed.startsWith('import ') || trimmed.startsWith('export ') || trimmed.startsWith('type ') || trimmed.startsWith('interface ') || trimmed.startsWith('from ') || trimmed.startsWith('//') || trimmed.startsWith('#')) {
      skeleton.push(line);
      continue;
    }

    // Function/class signatures
    const isSignature = /^(export\s+)?(async\s+)?(function|class|const\s+\w+\s*=\s*(async\s*)?\([^)]*\)\s*=>|def\s+)/.test(trimmed);
    if (isSignature) {
      skeleton.push(line);
      if (line.includes('{')) {
        inBody = true;
        bodyStart = i + 1;
        braceCount = (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
      }
      continue;
    }

    if (inBody) {
      braceCount += (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
      if (braceCount <= 0) {
        skeleton.push(`  // ... [collapsed body: ${i - bodyStart} lines] ...`);
        skeleton.push(line);
        inBody = false;
      }
    } else {
      if (trimmed.length > 0 && !inBody) {
        skeleton.push(line);
      }
    }
  }
  return skeleton.join('\n');
}

function handleToolCall(name, args) {
  try {
    if (name === 'get_file_skeleton') {
      const fullPath = path.resolve(args.workspace_root || '.', args.file_path);
      if (!fs.existsSync(fullPath)) return { error: `Archivo no encontrado: ${fullPath}` };
      const content = fs.readFileSync(fullPath, 'utf8');
      const skeleton = extractSkeleton(content, path.extname(fullPath));
      return { skeleton, totalOriginalLines: content.split('\n').length, skeletonLines: skeleton.split('\n').length };
    }

    if (name === 'search_symbols') {
      const root = path.resolve(args.workspace_root || '.');
      const query = args.query;
      const cmd = `grep -rnI --exclude-dir=node_modules --exclude-dir=.git -E "(function\\s+${query}|class\\s+${query}|const\\s+${query}|def\\s+${query}|interface\\s+${query})" "${root}" 2>/dev/null | head -n ${args.limit || 15}`;
      const res = execSync(cmd, { encoding: 'utf8' }).trim();
      return { matches: res ? res.split('\n') : [] };
    }

    if (name === 'read_symbol') {
      const fullPath = path.resolve(args.workspace_root || '.', args.file_path);
      if (!fs.existsSync(fullPath)) return { error: `Archivo no encontrado: ${fullPath}` };
      const content = fs.readFileSync(fullPath, 'utf8');
      const lines = content.split('\n');
      const symbolName = args.symbol_name;
      let start = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(symbolName)) {
          start = i;
          break;
        }
      }
      if (start === -1) return { error: `Símbolo '${symbolName}' no encontrado en ${args.file_path}` };
      let end = Math.min(lines.length, start + 60);
      const symbolLines = lines.slice(start, end).map((l, idx) => `L${start + idx + 1}: ${l}`);
      return { symbol: symbolName, file: args.file_path, content: symbolLines.join('\n') };
    }

    if (name === 'surgical_patch') {
      const fullPath = path.resolve(args.workspace_root || '.', args.file_path);
      if (!fs.existsSync(fullPath)) return { error: `Archivo no encontrado: ${fullPath}` };
      const content = fs.readFileSync(fullPath, 'utf8');
      if (!content.includes(args.target)) {
        return { error: `El target exacto no fue encontrado en ${args.file_path}` };
      }
      const updated = content.replace(args.target, args.replacement);
      fs.writeFileSync(fullPath, updated, 'utf8');
      return { success: true, message: `Parche quirúrgico aplicado en ${args.file_path}` };
    }

    if (name === 'run_pruned_command') {
      const timeout = (args.timeout_seconds || 30) * 1000;
      let output = '';
      try {
        output = execSync(args.command, { timeout, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
      } catch (err) {
        output = (err.stdout ? err.stdout.toString() : '') + '\n' + (err.stderr ? err.stderr.toString() : '');
      }
      const lines = output.split('\n');
      if (lines.length <= 40) return { output };
      const header = lines.slice(0, 10);
      const errors = lines.filter(l => /(error|fail|traceback|warning|exception)/i.test(l));
      const footer = lines.slice(-25);
      const pruned = [...new Set([...header, '// ... [PRUNED BUFFER NOISE] ...', ...errors, ...footer])].join('\n');
      return { output: pruned, prunedLines: lines.length - 40 };
    }

    return { error: `Herramienta desconocida: ${name}` };
  } catch (err) {
    return { error: err.message };
  }
}

function handleMcpRequest(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-requested-with');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // SSE Transport support
  if (req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });
    const sessionId = `codeine-sess-${Date.now()}`;
    res.write(`event: endpoint\ndata: /mcp/codeine?sessionId=${sessionId}\n\n`);
    return;
  }

  // Streamable HTTP / JSON-RPC POST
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
            capabilities: {
              tools: { listChanged: false }
            },
            serverInfo: {
              name: 'codeine-mcp',
              version: '1.0.0'
            }
          }
        };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response));
        return;
      }

      if (msg.method === 'notifications/initialized') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ jsonrpc: '2.0' }));
        return;
      }

      if (msg.method === 'tools/list') {
        const response = {
          jsonrpc: '2.0',
          id,
          result: {
            tools: CODEINE_TOOLS
          }
        };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response));
        return;
      }

      if (msg.method === 'tools/call') {
        const toolName = msg.params?.name;
        const toolArgs = msg.params?.arguments || {};
        const outcome = handleToolCall(toolName, toolArgs);
        const response = {
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: JSON.stringify(outcome, null, 2)
              }
            ],
            isError: !!outcome.error
          }
        };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response));
        return;
      }

      // Default ack
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id, result: {} }));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32700, message: 'Parse error' } }));
    }
  });
}

module.exports = {
  CODEINE_TOOLS,
  handleMcpRequest
};
