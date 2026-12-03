#!/usr/bin/env bash
# Builds the locked lite release of the Quotation Tool into a separate folder (its own git repo / GitHub Pages site).
#
#   tools/build_lite.sh [ref] [out-dir]
#     ref      git commit/tag/branch to build from (default HEAD). Uncommitted changes are never included.
#     out-dir  release folder (default ../QuotationTool-lite). Everything in it except .git is replaced.
#
# The release is the app as committed at <ref>, with LITE_LOCKED switched on, minus files the app doesn't load.
# Never edit the release folder by hand: fix things here, commit, and rebuild.
set -euo pipefail

SRC=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
REF=${1:-HEAD}
OUT=${2:-"$SRC/../QuotationTool-lite"}
# Not needed at runtime: the standalone risk profiler and portfolio builder pages, risk-data build inputs/scripts, and this tooling
EXCLUDE=(risk_profiler.html portfolio_builder.html js/RISK_PROFILER.md data tools .gitignore)

COMMIT=$(git -C "$SRC" rev-parse --verify "$REF^{commit}")
mkdir -p "$OUT"
OUT=$(cd "$OUT" && pwd)
[ "$OUT" = "$SRC" ] && { echo "Refusing to build into the source repo" >&2; exit 1; }

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
git -C "$SRC" archive "$COMMIT" | tar -x -C "$TMP"
for p in "${EXCLUDE[@]}"; do rm -rf "${TMP:?}/$p"; done

# Lock lite mode. The line must match exactly once, or the release would silently ship the full tool.
F="$TMP/quotation_tool.html"
n=$(grep -c '^var LITE_LOCKED = false;$' "$F" || true)
[ "$n" = 1 ] || { echo "Expected one 'var LITE_LOCKED = false;' line in quotation_tool.html at $REF, found $n (is the lock change committed?)" >&2; exit 1; }
sed -i 's/^var LITE_LOCKED = false;$/var LITE_LOCKED = true;/' "$F"
grep -q '^var LITE_LOCKED = true;$' "$F" || { echo "Failed to set LITE_LOCKED" >&2; exit 1; }

cat > "$TMP/BUILD_INFO.txt" <<EOF
Quotation Tool - lite release (generated, do not edit)
Source: $(git -C "$SRC" remote get-url origin 2>/dev/null || echo "$SRC")
Commit: $COMMIT
Built:  $(date -u +%Y-%m-%dT%H:%M:%SZ)
EOF

# Replace the release contents, keeping its git history
find "$OUT" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -a "$TMP"/. "$OUT"/

echo "Lite release built from ${COMMIT:0:7} into $OUT"
