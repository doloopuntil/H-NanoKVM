#!/bin/sh
# Application update metadata: the optional required_system_version field, and the signature.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
WORK=$(mktemp -d "${TMPDIR:-/tmp}/hnanokvm-app-meta.XXXXXX")
trap 'rm -rf "$WORK"' EXIT INT TERM
fail() { echo "FAIL: $*" >&2; exit 1; }

openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$WORK/key.pem" 2>/dev/null
openssl pkey -in "$WORK/key.pem" -pubout -out "$WORK/pub.pem"
head -c 4096 /dev/urandom > "$WORK/hnanokvm-kvmapp-1.0.1.tar.gz"
ARCHIVE="$WORK/hnanokvm-kvmapp-1.0.1.tar.gz"

make_metadata() {
	APP_UPDATE_SIGNING_KEY="$WORK/key.pem" APP_UPDATE_SIGNATURE_KEY_ID=hnanokvm-release-test \
		sh "$ROOT/scripts/create-application-update-metadata.sh" 1.0.1 hnanokvm-app-1.0.1 "$ARCHIVE" "$1" >/dev/null
}

# without the field: none in the metadata
make_metadata "$WORK/plain.json"
! grep -q required_system_version "$WORK/plain.json" || fail "unexpected field in plain metadata"
sh "$ROOT/scripts/verify-application-update-metadata.sh" "$WORK/plain.json" "$WORK/plain.json.sig" "$WORK/pub.pem" >/dev/null

# with the field: present, valid JSON, and signed together with the rest
APP_UPDATE_REQUIRED_SYSTEM_VERSION=1.0.5 make_metadata "$WORK/required.json"
grep -q '"required_system_version": "1.0.5",' "$WORK/required.json" || fail "field missing"
grep -q '^  "required_system_version": "1.0.5",$' "$WORK/required.json" || fail "field not on its own line"
grep -q '^  "signature_algorithm": ' "$WORK/required.json" || fail "signature_algorithm not on its own line"
grep -q '^  "signature_algorithm": ' "$WORK/plain.json" || fail "plain: signature_algorithm not on its own line"
grep -q '"url": "https://github.com/doloopuntil/H-NanoKVM/releases/download/hnanokvm-app-1.0.1/hnanokvm-kvmapp-1.0.1.tar.gz"' \
	"$WORK/required.json" || fail "url"
grep -q '"signature_key_id": "hnanokvm-release-test"' "$WORK/required.json" || fail "key id"
if command -v python3 >/dev/null 2>&1; then
	python3 -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["required_system_version"]=="1.0.5"' \
		"$WORK/required.json" || fail "not valid JSON"
fi
sh "$ROOT/scripts/verify-application-update-metadata.sh" "$WORK/required.json" "$WORK/required.json.sig" "$WORK/pub.pem" >/dev/null
# the signature does not cover another file
if sh "$ROOT/scripts/verify-application-update-metadata.sh" "$WORK/plain.json" "$WORK/required.json.sig" "$WORK/pub.pem" >/dev/null 2>&1; then
	fail "signature verified against other metadata"
fi

# a malformed value is refused
for bad in 1.0 1.x.0 1.0.5-raw.1; do
	if APP_UPDATE_REQUIRED_SYSTEM_VERSION=$bad make_metadata "$WORK/bad.json" 2>/dev/null; then
		fail "accepted required system version $bad"
	fi
done
echo "application update metadata tests passed"
