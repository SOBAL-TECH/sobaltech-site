#!/usr/bin/env bash
set -euo pipefail

umask 077

KEY_DIR="${1:-$(cd "$(dirname "$0")/.." && pwd)/secrets/licensing}"
PRIVATE_KEY="$KEY_DIR/license-private.pem"
PUBLIC_KEY="$KEY_DIR/license-public.pem"
PUBLIC_BASE64="$KEY_DIR/license-public.base64"

mkdir -p "$KEY_DIR"

if [ -e "$PRIVATE_KEY" ] || [ -e "$PUBLIC_KEY" ] || [ -e "$PUBLIC_BASE64" ]; then
  echo "License keys already exist. Refusing to overwrite." >&2
  exit 1
fi

openssl genpkey -algorithm Ed25519 -out "$PRIVATE_KEY"
openssl pkey -in "$PRIVATE_KEY" -pubout -out "$PUBLIC_KEY"

openssl pkey \
  -pubin \
  -in "$PUBLIC_KEY" \
  -outform DER |
  tail -c 32 |
  base64 |
  tr -d '\n' > "$PUBLIC_BASE64"

chmod 600 "$PRIVATE_KEY" "$PUBLIC_KEY" "$PUBLIC_BASE64"

printf 'License keys created in %s\n' "$KEY_DIR"
printf 'Private key: %s\n' "$PRIVATE_KEY"
printf 'Public key: %s\n' "$PUBLIC_KEY"
printf 'Shopee public-key value: %s\n' "$PUBLIC_BASE64"
