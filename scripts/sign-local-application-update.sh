#!/bin/sh
# Signs an application-update archive with your own key and wraps it into the one file that
# Settings > System > Updates > Upload application bundle takes. Needs only sh, openssl and tar,
# so it runs on macOS and Linux. Run it from the folder the CI artifact was unpacked into.
set -eu

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  echo "usage: sh $0 <private-key.pem> [output-dir]" >&2
  exit 1
fi

KEY="$1"
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
OUT_DIR="${2:-$DIR}"
INFO="$DIR/update-info.env"

[ -f "$KEY" ] || { echo "error: key does not exist: $KEY" >&2; exit 1; }
[ -f "$INFO" ] || { echo "error: update-info.env is missing next to this script" >&2; exit 1; }
command -v openssl >/dev/null 2>&1 || { echo "error: openssl is required" >&2; exit 1; }
openssl pkey -in "$KEY" -noout >/dev/null 2>&1 || {
  echo "error: $KEY is not a readable private key" >&2
  exit 1
}

VERSION=$(sed -n 's/^VERSION=//p' "$INFO" | head -n 1)
[ -n "$VERSION" ] || { echo "error: update-info.env is incomplete" >&2; exit 1; }

ARCHIVE="$DIR/hnanokvm-kvmapp-$VERSION.tar.gz"
[ -f "$ARCHIVE" ] || { echo "error: missing $ARCHIVE" >&2; exit 1; }

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT INT TERM
mkdir -p "$OUT_DIR"

# the device accepts uploads signed with the local key only under this key id
APP_UPDATE_SIGNING_KEY="$KEY" \
APP_UPDATE_SIGNATURE_KEY_ID=local \
  sh "$DIR/create-application-update-metadata.sh" \
  "$VERSION" "hnanokvm-app-$VERSION" "$ARCHIVE" "$WORK/latest.json" >/dev/null

sh "$DIR/create-application-update-bundle.sh" \
  "$ARCHIVE" "$WORK/latest.json" "$WORK/latest.json.sig" \
  "$OUT_DIR/hnanokvm-application-$VERSION.bundle.tar"
