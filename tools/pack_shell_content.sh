#!/usr/bin/env bash
# Run once per channel from clean source. Review and commit both pins together,
# tag that approval commit, and attach only the two named archives to the tag.
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in direct|store) export VITE_SHELL_CHANNEL="$1";; *) echo 'Choose direct or store' >&2; exit 1;; esac
test -z "$(git status --porcelain -- . ':!packaging/shell-direct.json' ':!packaging/shell-store.json')"
revision=$(git rev-parse HEAD)
version=$(node -p 'require("./package.json").version')
zip="$PWD/dist-app/dist-shell-$version-$1.zip"
mkdir -p dist-app
test ! -e "$zip"
# The generators rewrite tracked HTML. Build in a fresh tree of the exact
# revision, with only the two untracked content inputs and installed tools.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
git archive "$revision" -- '*.html' src scripts public data/gallery data/events/all-events.json package.json package-lock.json tsconfig.json vite.config.ts | tar -xf - -C "$stage"
cp -R public/pictures "$stage/public/"
cp -R public/data/reader "$stage/public/data/"
ln -s "$PWD/node_modules" "$stage/node_modules"
export VITE_OUT_DIR=dist-shell GALLERY_REQUIRE_PICTURES=1
(cd "$stage" && npm run app:dist)
(cd "$stage/dist-shell" && zip -qrX "$zip" .)
test "$(git rev-parse HEAD)" = "$revision"
node tools/shell/release.mjs pin "$1" "$zip" "$revision"
