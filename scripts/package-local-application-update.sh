#!/bin/sh
# CI step: puts the application archive, the signing helper and the build facts in one folder
# that the workflow uploads as an artifact. release.yml reads VERSION and NATIVE_ABI.
set -eu

if [ "$#" -ne 2 ]; then
  echo "usage: $0 <hnanokvm-kvmapp-VERSION.tar.gz> <output-dir>" >&2
  exit 1
fi

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
ARCHIVE="$1"
OUT_DIR="$2"

[ -f "$ARCHIVE" ] || { echo "missing archive: $ARCHIVE" >&2; exit 1; }
[ ! -e "$OUT_DIR" ] || { echo "refusing to overwrite: $OUT_DIR" >&2; exit 1; }

VERSION=$(tar -xzOf "$ARCHIVE" kvmapp/version)
[ "$(basename "$ARCHIVE")" = "hnanokvm-kvmapp-$VERSION.tar.gz" ] || {
  echo "the archive name does not match its version $VERSION" >&2
  exit 1
}

mkdir -p "$OUT_DIR"
cp "$ARCHIVE" "$OUT_DIR/"
cp "$ROOT/scripts/sign-local-application-update.sh" \
  "$ROOT/scripts/create-application-update-metadata.sh" \
  "$ROOT/scripts/create-application-update-bundle.sh" "$OUT_DIR/"

printf 'VERSION=%s\nNATIVE_ABI=%s\n' "$VERSION" "$(sh "$ROOT/scripts/native-abi.sh")" \
  > "$OUT_DIR/update-info.env"

cat > "$OUT_DIR/README.txt" <<EOT
Unsigned H-NanoKVM application update $VERSION.

Sign it with the private key whose public half you set under Settings > System > Updates >
Local updates, then upload the result with "Upload" on "Application bundle":

  sh sign-local-application-update.sh /path/to/local.pem

This writes hnanokvm-application-$VERSION.bundle.tar next to the script. It needs only sh, openssl and tar.
EOT

ls -l "$OUT_DIR"
