#!/usr/bin/env bash
set -euo pipefail

IMAGE="${1:?Missing image}"
RELEASE="${2:?Missing release SHA}"

[[ "$RELEASE" =~ ^[0-9a-f]{40}$ ]] || {
  echo "Invalid release SHA"
  exit 1
}

ROOT=/srv/web-admin/dist
RELEASE_DIR="/srv/web-admin/releases/$RELEASE"

# Không cho hai lần deploy cùng ghi file.
exec 9>/var/lock/deploy-web-admin.lock
flock -n 9 || {
  echo "Another frontend deployment is running"
  exit 1
}

mkdir -p "$ROOT" "$RELEASE_DIR"

docker pull "$IMAGE"

CID=$(docker create "$IMAGE")
trap 'docker rm "$CID" >/dev/null 2>&1 || true' EXIT

docker cp "$CID:/site/." "$RELEASE_DIR/"
test -s "$RELEASE_DIR/index.html"

# Giữ index cũ để có thể khôi phục.
if [ -f "$ROOT/index.html" ]; then
  cp "$ROOT/index.html" /srv/web-admin/previous-index.html
fi

# Chép assets trước, thay index sau.
# Giữ assets cũ để các tab đang mở vẫn tải được file.
tar -C "$RELEASE_DIR" --exclude='./index.html' -cf - . |
  tar -C "$ROOT" -xf -

cp "$RELEASE_DIR/index.html" "$ROOT/.index.html.next"
chmod -R a+rX "$ROOT"

# Thay file trong cùng thư mục, không thay bind mount của Caddy.
mv -f "$ROOT/.index.html.next" "$ROOT/index.html"

echo "Frontend deployed: $RELEASE"