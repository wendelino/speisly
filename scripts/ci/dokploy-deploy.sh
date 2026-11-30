#!/usr/bin/env bash
# Deployt ein festes Image-Tag über die Dokploy-API (CI und Rollback-Workflow).
#
#   scripts/ci/dokploy-deploy.sh <image-tag> [erwartete-version]
#
# 1. setzt IMAGE_TAG=<image-tag> in der Environment des Compose-Dienstes
#    (alle anderen Zeilen bleiben unverändert, nichts davon landet im Log),
# 2. löst den Deploy aus (docker-compose.yml: image …:${IMAGE_TAG}),
# 3. wartet, bis $SITE_URL/api/health genau <erwartete-version> meldet.
#    Läuft nach dem Deploy noch eine andere Version, schlägt der Lauf fehl,
#    statt still Erfolg zu melden. Ohne SITE_URL oder Version: nur Warnung.
#
# Braucht DOKPLOY_URL, DOKPLOY_API_KEY, DOKPLOY_COMPOSE_ID, optional SITE_URL.
set -euo pipefail

tag="${1:?Aufruf: dokploy-deploy.sh <image-tag> [erwartete-version]}"
expect="${2:-}"
: "${DOKPLOY_URL:?DOKPLOY_URL fehlt}"
: "${DOKPLOY_API_KEY:?DOKPLOY_API_KEY fehlt}"
: "${DOKPLOY_COMPOSE_ID:?DOKPLOY_COMPOSE_ID fehlt}"

api="${DOKPLOY_URL%/}/api"
auth="x-api-key: $DOKPLOY_API_KEY"

echo "IMAGE_TAG=$tag setzen"
current=$(curl -sS --fail-with-body -H "$auth" --get \
  --data-urlencode "composeId=$DOKPLOY_COMPOSE_ID" "$api/compose.one")
printf '%s' "$current" |
  jq -c --arg id "$DOKPLOY_COMPOSE_ID" --arg tag "$tag" '{
    composeId: $id,
    env: (((.env // "") | rtrimstr("\n") | split("\n")
           | map(select(startswith("IMAGE_TAG=") | not)))
          + ["IMAGE_TAG=" + $tag] | join("\n"))
  }' |
  curl -sS --fail-with-body -o /dev/null -X POST "$api/compose.update" \
    -H "$auth" -H "Content-Type: application/json" -d @-

echo "Deploy auslösen"
curl -sS --fail-with-body -o /dev/null -X POST "$api/compose.deploy" \
  -H "$auth" -H "Content-Type: application/json" \
  -d "$(jq -cn --arg id "$DOKPLOY_COMPOSE_ID" '{composeId: $id}')"

if [ -z "${SITE_URL:-}" ] || [ -z "$expect" ]; then
  echo "::warning::Ohne SITE_URL oder erwartete Version keine Prüfung der Live-Version"
  exit 0
fi

health="${SITE_URL%/}/api/health"
echo "Warten, bis $health Version $expect meldet"
live=""
# Pull, Migration und Start: bis zu 6 Minuten
for _ in $(seq 72); do
  live=$(curl -sS --max-time 5 "$health" 2>/dev/null | jq -r '.version // empty' 2>/dev/null || true)
  if [ "$live" = "$expect" ]; then
    echo "Live: $live"
    exit 0
  fi
  sleep 5
done
echo "::error::Nach dem Deploy meldet $health Version '${live:-keine Antwort}', erwartet $expect (Log in Dokploy prüfen)"
exit 1
