#!/usr/bin/env bash
# Deploys the committed code (HEAD) to the live GiftWise server.
#
#   GIFTWISE_BUILDER=<ssh host> GIFTWISE_VPS=<ssh host> ./deploy.sh
#   GIFTWISE_VPS=<ssh host> ./deploy.sh --rollback     # back to the previous version
#
# The app is compiled on the builder, never on the VPS: a build there exhausts its memory
# and slows every site on it. The live .env is only read, and only its public values leave the VPS.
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

: "${GIFTWISE_BUILDER:?Set GIFTWISE_BUILDER to the SSH host that compiles the app}"
builder() { "${SSH[@]}" "$GIFTWISE_BUILDER" "$@"; }

cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain)" ] || { echo "Commit or stash your changes first."; exit 1; }
SHA=$(git rev-parse --short=12 HEAD)
NAME="gw-build-$SHA"
echo "Deploying $SHA ($(git log -1 --format=%s))"

# The [x] keeps pgrep from matching the remote shell that runs it.
busy=$(vps 'pgrep -f "[d]ocker compose .*(build|up)|[d]ocker build|[n]ext build" || true')
[ -z "$busy" ] || { echo "Another build or deployment is running on the VPS. Stop it first."; exit 1; }

DIR=$(builder 'mktemp -d /tmp/giftwise-build.XXXXXX')
case "$DIR" in /tmp/giftwise-build.??????) ;; *) echo "Unexpected build folder: $DIR"; exit 1;; esac
cleanup() {
  builder "docker rm -f $NAME >/dev/null 2>&1; docker rmi $IMAGE:$SHA >/dev/null 2>&1; rm -rf '$DIR'" || true
}
trap cleanup EXIT

echo "1/4 Copying the source to the builder"
git archive HEAD frontend Dockerfile.release | builder "tar xf - -C '$DIR'"
vps "grep -E '^NEXT_PUBLIC_(SUPABASE_URL|SUPABASE_ANON_KEY|APP_URL)=' $LIVE_DIR/.env" | tr -d '\r"' \
  | builder "umask 077; cat > '$DIR/build.env'; [ \$(wc -l < '$DIR/build.env') -eq 3 ]" \
  || { echo "Could not read the 3 public settings from the live .env"; exit 1; }

echo "2/4 Compiling and packaging (a few minutes)"
builder "docker run --name $NAME --cpus=6 --memory=5g -e NEXT_TELEMETRY_DISABLED=1 --env-file '$DIR/build.env' \
  -v '$DIR/frontend:/app' -w /app node:20-alpine sh -c 'npm ci --no-audit --no-fund && npm run build' >'$DIR/build.log' 2>&1 \
  || { tail -40 '$DIR/build.log'; exit 1; }
  printf 'node_modules\nsrc\n' > '$DIR/frontend/.dockerignore'
  docker build -q -f '$DIR/Dockerfile.release' -t $IMAGE:$SHA '$DIR/frontend' >/dev/null"

echo "3/4 Sending it to the VPS"
builder "docker save $IMAGE:$SHA | gzip -1" | vps 'gunzip | docker load >/dev/null'

echo "4/4 Switching the live site"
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
