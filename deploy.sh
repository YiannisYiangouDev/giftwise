#!/usr/bin/env bash
# Deploys the committed code (HEAD) to the live GiftWise server.
#
#   GIFTWISE_VPS=<ssh host> ./deploy.sh
#   GIFTWISE_VPS=<ssh host> ./deploy.sh --rollback     # back to the previous version
#
# Everything happens on the VPS. It is small and shared with other sites, so the build gets one CPU
# and a hard memory limit (GIFTWISE_BUILD_MB), and doesn't start unless that much memory is free.
# If the build hits the limit, only the build stops. The live .env is only read, never written.
set -euo pipefail

LIVE_DIR=/var/www/giftwise
IMAGE=giftwise-web
SSH=(ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=15)
: "${GIFTWISE_VPS:?Set GIFTWISE_VPS to the SSH host of the live server}"
vps() { "${SSH[@]}" "$GIFTWISE_VPS" "$@"; }

# Runs on the VPS: starts $IMAGE:latest and waits until the login page answers.
START_AND_CHECK='
start() { (cd '"$LIVE_DIR"' && docker compose up -d --no-build --no-deps web >/dev/null 2>&1); }
healthy() {
  for _ in $(seq 30); do
    [ "$(curl -s -o /dev/null -m 5 -w "%{http_code}" http://127.0.0.1:3030/login)" = 200 ] && return 0
    sleep 1
  done
  return 1
}'

if [ "${1:-}" = "--rollback" ]; then
  vps bash -s <<REMOTE
set -eu
$START_AND_CHECK
prev=\$(docker images -q $IMAGE:previous)
[ -n "\$prev" ] || { echo "No previous version to roll back to."; exit 1; }
current=\$(docker inspect -f '{{.Image}}' giftwise-web)
docker tag "\$prev" $IMAGE:latest
docker tag "\$current" $IMAGE:previous
start && healthy || { echo "The previous version did not start. Check: docker logs giftwise-web"; exit 1; }
echo "Rolled back. Run --rollback again to return to the newer version."
REMOTE
  exit 0
elif [ $# -gt 0 ]; then
  echo "Unknown option: $1"; exit 2
fi

BUILD_MB=${GIFTWISE_BUILD_MB:-2600}
[[ "$BUILD_MB" =~ ^[0-9]+$ ]] || { echo "GIFTWISE_BUILD_MB must be a number of megabytes."; exit 2; }

cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain)" ] || { echo "Commit or stash your changes first."; exit 1; }
SHA=$(git rev-parse --short=12 HEAD)
NAME="gw-build-$SHA"
echo "Deploying $SHA ($(git log -1 --format=%s))"

# The [x] keeps pgrep from matching the remote shell that runs it.
busy=$(vps 'pgrep -f "[d]ocker compose .*(build|up)|[d]ocker build|[n]ext build" || true')
[ -z "$busy" ] || { echo "Another build or deployment is running on the VPS. Stop it first."; exit 1; }

free_mb=$(vps "awk '/^MemAvailable:/{print int(\$2/1024)}' /proc/meminfo")
if [ "$free_mb" -lt $((BUILD_MB + 200)) ]; then
  echo "Not enough free memory on the VPS: $free_mb MB free, $((BUILD_MB + 200)) MB needed. Nothing was changed."; exit 1
fi

DIR=$(vps 'mktemp -d /var/tmp/giftwise-build.XXXXXX')
case "$DIR" in /var/tmp/giftwise-build.??????) ;; *) echo "Unexpected build folder: $DIR"; exit 1;; esac
cleanup() { vps "docker rm -f $NAME >/dev/null 2>&1; rm -rf '$DIR'" || true; }
trap cleanup EXIT
trap 'exit 130' INT TERM HUP

echo "1/3 Copying the source"
git -c core.autocrlf=false archive HEAD frontend Dockerfile.release | vps "tar xf - -C '$DIR'"
vps "umask 077; grep -E '^NEXT_PUBLIC_(SUPABASE_URL|SUPABASE_ANON_KEY|APP_URL)=' $LIVE_DIR/.env | tr -d '\r\"' > '$DIR/build.env'; [ \$(wc -l < '$DIR/build.env') -eq 3 ]" \
  || { echo "Could not read the 3 public settings from the live .env"; exit 1; }

echo "2/3 Compiling and packaging (several minutes)"
vps "docker run --name $NAME --cpus=1 --cpu-shares=128 --memory=${BUILD_MB}m --memory-swap=${BUILD_MB}m --oom-score-adj=1000 \
  -e NEXT_TELEMETRY_DISABLED=1 --env-file '$DIR/build.env' \
  -v '$DIR/frontend:/app' -w /app node:20-alpine sh -c 'npm ci --no-audit --no-fund && npm run build' >'$DIR/build.log' 2>&1 \
  || { tail -40 '$DIR/build.log'; echo 'The build failed. The live site was not changed.'; exit 1; }
  printf 'node_modules\nsrc\n' > '$DIR/frontend/.dockerignore'
  docker build -q -f '$DIR/Dockerfile.release' -t $IMAGE:$SHA '$DIR/frontend' >/dev/null"

echo "3/3 Switching the live site"
vps bash -s <<REMOTE
set -eu
$START_AND_CHECK
old=\$(docker inspect -f '{{.Image}}' giftwise-web)
new=\$(docker image inspect -f '{{.Id}}' $IMAGE:$SHA)
[ "\$old" = "\$new" ] && { echo "This version is already live."; exit 0; }
docker tag "\$old" $IMAGE:rollback-\$(date +%Y%m%d-%H%M%S)
docker tag "\$new" $IMAGE:latest
if start && healthy; then
  docker tag "\$old" $IMAGE:previous
  echo "Live: $SHA"
else
  echo "The new version is not healthy. Restoring the old one."
  docker logs --tail 20 giftwise-web 2>&1 || true
  docker tag "\$old" $IMAGE:latest
  start || true
  healthy && echo "Old version restored." || echo "THE SITE IS DOWN. Check: docker logs giftwise-web"
  exit 1
fi
REMOTE
