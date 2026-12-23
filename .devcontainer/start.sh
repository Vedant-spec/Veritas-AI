#!/usr/bin/env bash
# Starts the whole app with Docker and prints its address. Used by GitHub Codespaces and by CI.
# Set MODEL_MODE=demo to skip the model download (scores are then placeholders).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  umask 077
  cat > .env <<SETTINGS
POSTGRES_PASSWORD=$(openssl rand -hex 16)
DATA_ENCRYPTION_KEY=$(openssl rand -base64 32)
AI_SERVICE_TOKEN=$(openssl rand -hex 32)
MODEL_MODE=${MODEL_MODE:-research}
SMTP_USER=
SMTP_PASS=
SETTINGS
  umask 022
fi

if [ -n "${CODESPACE_NAME:-}" ]; then
  url="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
else
  url="http://localhost:3000"
fi
# Codespaces rewrites the Origin header, so the app must also accept the browser's Sec-Fetch-Site mark there.
trust=false
if [ -n "${CODESPACE_NAME:-}" ]; then trust=true; fi
sed -i '/^APP_URL=/d; /^TRUST_FETCH_SITE=/d' .env
printf 'APP_URL=%s\nTRUST_FETCH_SITE=%s\n' "$url" "$trust" >> .env

if grep -qx 'MODEL_MODE=research' .env; then
  # Skips files that are already present and match their checksums.
  docker compose build ai
  docker compose run --rm --no-deps --user root -v "$PWD/ai-service/models:/out" -e MODEL_DIR=/out ai \
    sh -c 'python -m app.fetch_models && chmod -R a+rX /out'
fi

docker compose up -d --build
echo "Waiting for the app to become healthy..."
timeout 300 bash -c 'until curl -sf http://localhost:3000/api/health | grep -q "\"analysis\":\"up\""; do sleep 3; done'

if [ -n "${CODESPACE_NAME:-}" ]; then
  gh codespace ports visibility 3000:public -c "$CODESPACE_NAME" \
    || echo "Make the link public yourself: PORTS tab, right-click 3000, Port Visibility, Public."
fi

echo
echo "VERITAS AI is running: ${url}"
echo 'Create an administrator: docker compose run --rm web npm run admin:create -- you@example.com "Your Name"'
