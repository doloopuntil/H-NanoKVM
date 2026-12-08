#!/bin/sh
# The application artifact: packaging, and signing it into an upload bundle with a local key.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
WORK=$(mktemp -d "${TMPDIR:-/tmp}/hnanokvm-local-app.XXXXXX")
trap 'rm -rf "$WORK"' EXIT INT TERM
fail() { echo "FAIL: $*" >&2; exit 1; }

mkdir -p "$WORK/src/kvmapp"
printf '1.2.3' > "$WORK/src/kvmapp/version"
tar -C "$WORK/src" -czf "$WORK/hnanokvm-kvmapp-1.2.3.tar.gz" kvmapp
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$WORK/key.pem" 2>/dev/null
openssl pkey -in "$WORK/key.pem" -pubout -out "$WORK/pub.pem"

sh "$ROOT/scripts/package-local-application-update.sh" "$WORK/hnanokvm-kvmapp-1.2.3.tar.gz" "$WORK/artifact" >/dev/null
grep -q '^VERSION=1.2.3$' "$WORK/artifact/update-info.env" || fail "VERSION"
grep -q '^NATIVE_ABI=.' "$WORK/artifact/update-info.env" || fail "NATIVE_ABI"
[ -f "$WORK/artifact/README.txt" ] || fail "README"

# a refusal: the archive name must match its version, and an output folder is not overwritten
cp "$WORK/hnanokvm-kvmapp-1.2.3.tar.gz" "$WORK/hnanokvm-kvmapp-9.9.9.tar.gz"
if sh "$ROOT/scripts/package-local-application-update.sh" "$WORK/hnanokvm-kvmapp-9.9.9.tar.gz" "$WORK/other" >/dev/null 2>&1; then
	fail "accepted a mismatched archive name"
fi
if sh "$ROOT/scripts/package-local-application-update.sh" "$WORK/hnanokvm-kvmapp-1.2.3.tar.gz" "$WORK/artifact" >/dev/null 2>&1; then
	fail "overwrote an output folder"
fi

# the unpacked artifact signs by itself
sh "$WORK/artifact/sign-local-application-update.sh" "$WORK/key.pem" "$WORK/out" >/dev/null
BUNDLE="$WORK/out/hnanokvm-application-1.2.3.bundle.tar"
[ -f "$BUNDLE" ] || fail "no bundle"
mkdir "$WORK/unpacked"
tar -tf "$BUNDLE" | sort > "$WORK/names"
printf 'hnanokvm-kvmapp-1.2.3.tar.gz\nlatest.json\nlatest.json.sig\n' | sort | cmp - "$WORK/names" || fail "bundle entries"
tar -xf "$BUNDLE" -C "$WORK/unpacked"
grep -q '"signature_key_id": "local"' "$WORK/unpacked/latest.json" || fail "key id"
sh "$ROOT/scripts/verify-application-update-metadata.sh" "$WORK/unpacked/latest.json" "$WORK/unpacked/latest.json.sig" "$WORK/pub.pem" >/dev/null || fail "signature"
echo "local application update tests passed"
