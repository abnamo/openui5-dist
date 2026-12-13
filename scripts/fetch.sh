#!/bin/sh
# Fetches SAP's OpenUI5 runtime of one version (the GitHub release of SAP/openui5) into a folder: resources/
# as SAP builds it (library and component preloads, compiled themes), without the debug sources and source
# maps (-dbg files, *.map: only sap-ui-debug=true loads them). Needs gh (GH_TOKEN in CI).
# Usage: scripts/fetch.sh <version> <folder>
set -eu
version="$1"
out="$2"
tmp="$(mktemp -d)"
trap 'rm -rf "${tmp:?}"' EXIT
gh release download "$version" -R SAP/openui5 -p "openui5-runtime-$version.zip" -D "$tmp"
rm -rf "${out:?}"
mkdir -p "$out"
unzip -q "$tmp/openui5-runtime-$version.zip" 'resources/*' LICENSE.txt NOTICE.txt THIRDPARTY.txt -d "$out"
find "$out/resources" -type f \( -name '*-dbg.*' -o -name '*.map' \) -delete

# what it is: the version SAP built, its preloads
built="$(node -p 'require(process.argv[1]).version' "$(cd "$out" && pwd)/resources/sap-ui-version.json")"
[ "$built" = "$version" ] || { echo "the runtime says $built, not $version" >&2; exit 1; }
for file in sap-ui-core.js sap/ui/core/library-preload.js sap/m/library-preload.js sap/m/themes/sap_horizon/library.css; do
	[ -s "$out/resources/$file" ] || { echo "missing: resources/$file" >&2; exit 1; }
done
echo "OpenUI5 $version: $(find "$out/resources" -type f | wc -l | tr -d ' ') files, $(du -sh "$out/resources" | cut -f1)"
