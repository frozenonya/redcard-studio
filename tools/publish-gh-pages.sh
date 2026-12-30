#!/usr/bin/env bash
set -euo pipefail

# Publish ONLY public static assets (.nojekyll, index.html, styles/, src/)
# to the orphan gh-pages branch. NEVER touches private/, tools/, tests/, or webhook-notifier/.

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REMOTE_URL="$(git -C "$REPO_ROOT" remote get-url origin)"
STAGE_DIR="/tmp/redcard-gh-pages-stage"

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR"

touch "$STAGE_DIR/.nojekyll"
cp "$REPO_ROOT/index.html" "$STAGE_DIR/"
cp -r "$REPO_ROOT/styles" "$STAGE_DIR/"
cp -r "$REPO_ROOT/src" "$STAGE_DIR/"

git -C "$STAGE_DIR" init -b gh-pages >/dev/null
git -C "$STAGE_DIR" add .
git -C "$STAGE_DIR" -c user.name="RedCard Maker" -c user.email="maker@redcard-studio.local" \
  commit -m "deploy: publish static RedCard Studio site to gh-pages" >/dev/null
git -C "$STAGE_DIR" remote add origin "$REMOTE_URL"
git -C "$STAGE_DIR" push --force origin gh-pages

rm -rf "$STAGE_DIR"
echo "Published static site (.nojekyll, index.html, styles/, src/) to gh-pages."
