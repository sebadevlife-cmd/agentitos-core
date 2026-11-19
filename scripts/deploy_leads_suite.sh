#!/bin/bash
set -e

CONTAINERS=("ised-web-1" "agentitos-web-1")
VERSION="v113_leads_suite_$(date +%s)"

for c in "${CONTAINERS[@]}"; do
  echo ">>> Deploying leads_inbox_suite to $c"
  docker cp /data/team-chat/leads_inbox_suite.js "$c":/app/apps/web/dist/leads_inbox_suite.js

  docker exec -u 0 "$c" node -e '
    const fs = require("fs");
    const p = "/app/apps/web/dist/index.html";
    let html = fs.readFileSync(p, "utf8");

    // Remove any previous leads_inbox_suite scripts
    html = html.replace(/<script[^>]*leads_inbox_suite[^>]*><\/script>/g, "");

    // Insert clean script tag right before </head>
    const tag = "  <script defer src=\"/leads_inbox_suite.js?v=" + process.argv[1] + "\"></script>\n";
    html = html.replace("</head>", tag + "</head>");
    fs.writeFileSync(p, html, "utf8");
    console.log("Updated index.html in " + process.argv[2]);
  ' "$VERSION" "$c"

  docker exec -u 0 "$c" chmod 644 /app/apps/web/dist/leads_inbox_suite.js /app/apps/web/dist/index.html
done

echo "=== LEADS SUITE DEPLOYED SUCCESSFULLY ==="
