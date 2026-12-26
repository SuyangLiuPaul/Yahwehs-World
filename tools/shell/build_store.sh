#!/usr/bin/env bash
# Store builds of Yahweh's World (雅偉之界 in Chinese), one command: iOS .ipa and Mac App Store .pkg, validated (never uploaded).
#
#   BUILD=4 tools/shell/build_store.sh [ios|mac|all]      (default: all; output: $OUT, default ../cl-world-native-out)
#
# Before it: the web build inputs must exist (docs/gallery-release-runbook.md step 2): `npm ci`, `npm run pictures` (needs T7),
# `npm run reader:data` against the Words checkout at the commit in src/reader/sources.lock.json (git archive of that commit
# works when the newest Words differs). Needs the signing keychain (docs/signing-setup.md): this script unlocks it from the
# login-keychain item and never prints a secret. It never uploads: altool is called with --validate-app only.
# Run one heavy step at a time on a shared Mac (check `uptime` and `sysctl vm.swapusage` first).
set -euo pipefail

PROJECT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$PROJECT"
export PATH="$HOME/.cargo/bin:$PATH"
WHAT="${1:-all}"
BUILD="${BUILD:?set BUILD=<build number>, e.g. BUILD=4}"
TEAM="${APPLE_DEVELOPMENT_TEAM:?set APPLE_DEVELOPMENT_TEAM}"
if [[ "$WHAT" == mac || "$WHAT" == all ]]; then
  NAME="${APPLE_SIGNING_NAME:?set APPLE_SIGNING_NAME}"
fi
VERSION="$(awk -F'"' '/^[[:space:]]*"version":/ {print $4; exit}' src-tauri/tauri.conf.json)"
OUT="${OUT:-$PROJECT/../cl-world-native-out}"; mkdir -p "$OUT"
ASC_KEY_ID="${ASC_KEY_ID:?set ASC_KEY_ID}"
ASC_ISSUER_ID="${ASC_ISSUER_ID:?set ASC_ISSUER_ID}"
export API_PRIVATE_KEYS_DIR="$HOME/.appstoreconnect/private_keys"
export VITE_SHELL_CHANNEL=store      # a store build never offers a download outside the store

echo "==> every page loads under the app's own CSP (build 6 shipped walks that could not load)"
VITE_SHELL_CHANNEL=store npm run app:dist >/dev/null
node scripts/check-shell-csp.mjs

echo "==> unlocking the signing keychain"
KC="$HOME/Library/Keychains/yw-signing.keychain-db"
security unlock-keychain -p "$(security find-generic-password -a yw-signing -s yahwehs-world-signing-keychain -w)" "$KC"

echo "==> build number $BUILD (tauri.ios.conf.json, tauri.macos-appstore.conf.json)"
sed -i '' -E "s/\"bundleVersion\": \"[0-9]+\"/\"bundleVersion\": \"$BUILD\"/" src-tauri/tauri.ios.conf.json src-tauri/tauri.macos-appstore.conf.json

CONFIG_DIR="$(mktemp -d)"
trap 'rm -f "$CONFIG_DIR/store.json" "$CONFIG_DIR/Entitlements.plist" "$CONFIG_DIR/ExportOptions.plist"; rmdir "$CONFIG_DIR"' EXIT
python3 -I tools/shell/store_config.py "$WHAT" "$CONFIG_DIR"

validate() { # <file> <ios|macos>
  xcrun altool --validate-app -f "$1" --type "$2" --apiKey "$ASC_KEY_ID" --apiIssuer "$ASC_ISSUER_ID"
}

if [[ "$WHAT" == ios || "$WHAT" == all ]]; then
  echo "==> iOS: regenerate the Xcode project, patch, archive"
  APPLE_DEVELOPMENT_TEAM="$TEAM" cargo tauri ios init --ci
  YW_IOS_MANUAL_SIGNING=1 python3 tools/shell/ios_patch.py src-tauri/gen/apple
  rm -rf src-tauri/gen/apple/build
  # Tauri's own export step always fails ("requires a profile with Associated Domains"); the archive it leaves is what we need.
  APPLE_DEVELOPMENT_TEAM="$TEAM" cargo tauri ios build --export-method app-store-connect || echo "   (Tauri's export failed as expected; exporting by hand)"
  ARCHIVE="src-tauri/gen/apple/build/app_iOS.xcarchive"
  [ -d "$ARCHIVE" ] || { echo "no archive at $ARCHIVE" >&2; exit 1; }
  rm -rf "$OUT/ios"
  xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportOptionsPlist "$CONFIG_DIR/ExportOptions.plist" -exportPath "$OUT/ios"
  mv "$OUT/ios/Yahweh's World.ipa" "$OUT/ios/YahwehsWorld-$VERSION-$BUILD.ipa"
  validate "$OUT/ios/YahwehsWorld-$VERSION-$BUILD.ipa" ios
fi

if [[ "$WHAT" == mac || "$WHAT" == all ]]; then
  echo "==> macOS: App Store .app, then .pkg"
  APPLE_SIGNING_IDENTITY="Apple Distribution: $NAME ($TEAM)" cargo tauri build --config "$CONFIG_DIR/store.json" --bundles app
  APP="$(find src-tauri/target/release/bundle/macos -maxdepth 1 -name '*.app' | head -1)"
  [ -n "$APP" ] || { echo "no .app under src-tauri/target/release/bundle/macos" >&2; exit 1; }
  rm -rf "$OUT/mac"; mkdir -p "$OUT/mac"
  PKG="$OUT/mac/YahwehsWorld-$VERSION-$BUILD.pkg"
  productbuild --component "$APP" /Applications --sign "3rd Party Mac Developer Installer: $NAME ($TEAM)" "$PKG"
  validate "$PKG" macos
fi
echo "done (nothing uploaded): $OUT"
