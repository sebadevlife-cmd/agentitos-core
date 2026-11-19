const fs = require('fs');

let s = fs.readFileSync('/data/proxy/server.js', 'utf8');

// 1. Add PYBOT host configuration
if (!s.includes('PYBOT_DAEMON_HOST')) {
  const targetConsts = "const BOAT_TIMEOUT_MS = 35000;";
  const pybotConsts = `const BOAT_TIMEOUT_MS = 35000;\nconst PYBOT_DAEMON_HOST = process.env.PYBOT_DAEMON_HOST || '10.0.1.1';\nconst PYBOT_DAEMON_PORT = parseInt(process.env.PYBOT_DAEMON_PORT || '8091', 10);`;
  s = s.replace(targetConsts, pybotConsts);
}

// 2. Add queryPyBotTriage helper
if (!s.includes('function queryPyBotTriage')) {
  const triageHelper = `
async function queryPyBotTriage(lastMessage, agentRole, hasFile, fileMeta) {
  return new Promise((resolve) => {
    const postData = JSON.stringify({
      message: lastMessage || '',
      agent_role: agentRole || 'Orchestrator',
      has_file: !!hasFile,
      file_meta: fileMeta || {}
    });

    const opt = {
      hostname: PYBOT_DAEMON_HOST,
      port: PYBOT_DAEMON_PORT,
      path: '/triage-and-reply',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: 1500
    };

    const req = http.request(opt, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve(parsed);
        } catch (e) {
          resolve(null);
        }
      });
    });

    req.on('error', () => resolve(null));
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });

    req.write(postData);
    req.end();
  });
}
`;
  const insertBeforeServer = "const server = http.createServer";
  s = s.replace(insertBeforeServer, triageHelper + "\n" + insertBeforeServer);
}

// 3. Hook PyBot in /v1/chat/completions before routing
if (!s.includes('await queryPyBotTriage')) {
  const targetRouteStart = "const profile = determineAgentProfile(req, rawPayload);\n        const startTime = Date.now();";
  const pybotHook = `// --- PYBOT FAST-TRIAGE & FAST-ACK ---
        const lastMsgObj = (rawPayload.messages && rawPayload.messages.length > 0) ? rawPayload.messages[rawPayload.messages.length - 1] : null;
        let lastUserText = '';
        let hasUploadedFile = false;
        let uploadedFileMeta = {};

        if (lastMsgObj) {
          if (typeof lastMsgObj.content === 'string') {
            lastUserText = lastMsgObj.content;
          } else if (Array.isArray(lastMsgObj.content)) {
            for (const part of lastMsgObj.content) {
              if (part.type === 'text') lastUserText += ' ' + part.text;
              if (part.type === 'file' || part.type === 'image_url') {
                hasUploadedFile = true;
                uploadedFileMeta = part.file || { name: 'archivo_adjunto' };
              }
            }
          }
        }

        const agentRoleHdr = (req.headers['x-agent-name'] || req.headers['x-agent-role'] || 'Orchestrator');
        const triageResult = await queryPyBotTriage(lastUserText.trim(), agentRoleHdr, hasUploadedFile, uploadedFileMeta);

        if (triageResult) {
          console.log(\`[PYBOT TRIAGE] Mode: \${triageResult.mode} (Profile: \${triageResult.target_profile || 'DEFAULT'}) in \${triageResult.elapsed_ms}ms\`);

          // Direct reply without burning tokens
          if (triageResult.mode === 'DIRECT_REPLY' && triageResult.reply) {
            const directMsg = triageResult.reply;
            if (rawPayload.stream === true) {
              res.writeHead(200, {
                'Content-Type': 'text/event-stream; charset=utf-8',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'x-resolved-tier': 'pybot-in-memory',
                'x-resolved-model': 'pybot-warm-daemon'
              });
              const chunk = {
                id: \`chatcmpl-\${Date.now()}\`,
                object: 'chat.completion.chunk',
                created: Math.floor(Date.now() / 1000),
                model: 'pybot-warm-daemon',
                choices: [{ index: 0, delta: { role: 'assistant', content: directMsg }, finish_reason: 'stop' }]
              };
              res.write(\`data: \${JSON.stringify(chunk)}\\n\\n\`);
              res.write('data: [DONE]\\n\\n');
              res.end();
              return;
            } else {
              res.writeHead(200, {
                'Content-Type': 'application/json',
                'x-resolved-tier': 'pybot-in-memory',
                'x-resolved-model': 'pybot-warm-daemon'
              });
              res.end(JSON.stringify({
                id: \`chatcmpl-\${Date.now()}\`,
                object: 'chat.completion',
                created: Math.floor(Date.now() / 1000),
                model: 'pybot-warm-daemon',
                choices: [{ index: 0, message: { role: 'assistant', content: directMsg }, finish_reason: 'stop' }]
              }));
              return;
            }
          }

          // Override agent profile header with PyBot deterministic decision
          if (triageResult.target_profile) {
            if (triageResult.target_profile === 'PROFILE_A') req.headers['x-agent-profile'] = 'A';
            else if (triageResult.target_profile === 'PROFILE_C') req.headers['x-agent-profile'] = 'C';
            else req.headers['x-agent-profile'] = 'B';
          }
        }

        const profile = determineAgentProfile(req, rawPayload);
        const startTime = Date.now();`;

  s = s.replace(targetRouteStart, pybotHook);
}

fs.writeFileSync('/data/proxy/server.js', s);
console.log('Successfully patched /data/proxy/server.js with PyBot In-Memory Triage Hook!');
