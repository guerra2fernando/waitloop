#!/usr/bin/env bash
# Pull the latest main and rebuild the stack in place.
set -euo pipefail

cd /opt/waitloop
git fetch --all --prune
git reset --hard origin/main
docker compose up -d --build --remove-orphans
docker compose ps

echo
echo "waitloop deployed: https://waitloop.lengrowth.com"
