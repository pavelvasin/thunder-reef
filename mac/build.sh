#!/bin/bash
# Local build for the current Mac. Uses Apple's Command Line Tools only.
set -euo pipefail

app="${1:-}"
if [[ "$#" != 1 || "$app" != /*.app ]]; then
    echo "Usage: $0 /absolute/path/ThunderReef.app" >&2
    exit 2
fi
if [[ -e "$app" || -L "$app" ]]; then
    echo "Choose a new destination. An item already exists at $app" >&2
    exit 1
fi

cd "$(dirname "$0")/.."
for input in index.html style.css assets src; do
    if [[ ! -e "$input" ]]; then
        echo "Missing game resource: $input" >&2
        exit 1
    fi
done

# Stage privately until the signature verifies.
stage="$(mktemp -d "${TMPDIR:-/tmp}/ThunderReef.XXXXXXXX")"
trap 'rm -rf -- "$stage"' EXIT
bundle="$stage/ThunderReef.app"
resources="$bundle/Contents/Resources"
mkdir -p "$resources/Game" "$bundle/Contents/MacOS"
xcrun swiftc -O -parse-as-library -target "$(uname -m)-apple-macosx13.0" \
    -module-cache-path "${SWIFT_MODULE_CACHE_PATH:-$stage/cache}" -module-name ThunderReef mac/Main.swift \
    -o "$bundle/Contents/MacOS/ThunderReef"
export COPYFILE_DISABLE=1
cp mac/Info.plist "$bundle/Contents/"
rsync -r --exclude='.*' --exclude='AppIcon.icns' index.html style.css src assets "$resources/Game/"
if [[ -f assets/AppIcon.icns ]]; then
    cp assets/AppIcon.icns "$resources/"
    plutil -insert CFBundleIconFile -string AppIcon.icns "$bundle/Contents/Info.plist"
fi
codesign --force --sign - --timestamp=none "$bundle"
codesign --verify --strict "$bundle"
mkdir -p "$(dirname "$app")"
mv "$bundle" "$app"
printf 'Built %s\n' "$app"
