#!/usr/bin/env bash
# Deploys the committed code (HEAD) to the live GiftWise server.
#
#   GIFTWISE_VPS=<ssh host> ./deploy.sh
#   GIFTWISE_VPS=<ssh host> ./deploy.sh --rollback     # back to the previous version
#
# GitHub compiles the app (.github/workflows/release.yml); the VPS only downloads and runs it, because
# it doesn't have the memory for a build. The live .env is never read or written.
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

cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain)" ] || { echo "Commit or stash your changes first."; exit 1; }
SHA=$(git rev-parse --short=12 HEAD)
TAG="release-$SHA"
REPO=$(git config remote.origin.url | sed -E 's#^(https://github\.com/|git@github\.com:)##; s#\.git$##')
[[ "$REPO" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]] || { echo "origin is not a GitHub repository."; exit 1; }
FILE=giftwise-web.tar.gz
URL="https://github.com/$REPO/releases/download/$TAG"
published() { curl -fsIL -o /dev/null -m 20 "$URL/$FILE.sha256" 2>/dev/null; }
echo "Deploying $SHA ($(git log -1 --format=%s))"

# The [x] keeps pgrep from matching the remote shell that runs it.
busy=$(vps 'pgrep -f "[d]ocker compose .*(build|up)|[d]ocker build|[n]ext build" || true')
[ -z "$busy" ] || { echo "Another build or deployment is running on the VPS. Stop it first."; exit 1; }

echo "1/3 Building on GitHub"
if ! published; then
  git rev-parse -q --verify "refs/tags/$TAG" >/dev/null || git tag "$TAG"
  git push -q origin "refs/tags/$TAG"
  for i in $(seq 90); do
    published && break
    [ "$i" -lt 90 ] || { echo "No finished build after 15 minutes. See https://github.com/$REPO/actions. The live site was not changed."; exit 1; }
    sleep 10
  done
fi

echo "2/3 Downloading it to the VPS"
vps bash -s <<REMOTE || { echo "The download failed. The live site was not changed."; exit 1; }
set -euo pipefail
dir=\$(mktemp -d /var/tmp/giftwise-release.XXXXXX)
trap 'rm -rf "\$dir"' EXIT
cd "\$dir"
curl -fsSL --retry 3 -m 600 -O "$URL/$FILE" -O "$URL/$FILE.sha256"
sha256sum -c --quiet $FILE.sha256
gunzip -c $FILE | docker load >/dev/null
REMOTE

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
