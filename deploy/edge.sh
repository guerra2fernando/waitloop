#!/usr/bin/env bash
# Deploy the Cloudflare edge proxy.
# Usage: ORIGIN_IP=1.2.3.4 EDGE_SECRET=... ./deploy/edge.sh
set -euo pipefail

: "${ORIGIN_IP:?set ORIGIN_IP}"
: "${EDGE_SECRET:?set EDGE_SECRET}"

cd "$(dirname "$0")/../edge"

python3 - "$ORIGIN_IP" <<'PY'
import json, sys
path = "wrangler.jsonc"
with open(path) as f:
    raw = f.read()
raw = raw.replace("http://ORIGIN_IP:8080", f"http://{sys.argv[1]}:8080")
with open(path, "w") as f:
    f.write(raw)
PY

npx --yes wrangler@4.162.0 deploy

echo "$EDGE_SECRET" | npx --yes wrangler@4.162.0 secret put EDGE_SECRET
npx --yes wrangler@4.162.0 deploy

echo "edge deployed: https://waitloop.lengrowth.com"
