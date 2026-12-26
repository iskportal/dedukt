#!/usr/bin/env sh
# Zero-Node.js 3-Stage Native Bootstrap Script for the DeduKt Self-Hosted Compiler (`dkc`).
# Requires only a C11 compiler (`gcc` or `cc`), `ar`, and `sha256sum`.
#
# Usage:
# ./scripts/bootstrap-native.sh [--dist] [--update-seed]

set -eu

ROOT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
CC="${CC:-gcc}"
BUILD_DIR="${BUILD_DIR:-$ROOT_DIR/build}"
DIST_DIR="${DIST_DIR:-$ROOT_DIR/dist/dedukt-native}"
SEED_C="$ROOT_DIR/selfhost/bootstrap/dkc_seed.c"
RUNTIME_INC="$ROOT_DIR/runtime/c"
SELFHOST_ROOT="$ROOT_DIR/selfhost"
DKC_ENTRY="$SELFHOST_ROOT/dedukt/dkc.dk"

DO_DIST=0
DO_UPDATE_SEED=0
for arg in "$@"; do
  case "$arg" in
    --dist) DO_DIST=1 ;;
    --update-seed) DO_UPDATE_SEED=1 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

mkdir -p "$BUILD_DIR"

echo "[Stage 0] Compiling C11 bootstrap seed -> $BUILD_DIR/dkc0"
"$CC" -std=c11 -pthread -O2 "-I$RUNTIME_INC" "$SEED_C" -o "$BUILD_DIR/dkc0" -lm -ldl

echo "[Stage 1] Bootstrapping selfhost/dedukt/dkc.dk with dkc0 -> $BUILD_DIR/dkc1"
"$BUILD_DIR/dkc0" build "$DKC_ENTRY" "$BUILD_DIR/dkc1" "$SELFHOST_ROOT" "$RUNTIME_INC"

echo "[Stage 2] Bootstrapping selfhost/dedukt/dkc.dk with dkc1 -> $BUILD_DIR/dkc"
"$BUILD_DIR/dkc1" build "$DKC_ENTRY" "$BUILD_DIR/dkc" "$SELFHOST_ROOT" "$RUNTIME_INC"

HASH1="$(sha256sum "$BUILD_DIR/dkc1.c" | awk '{print $1}')"
HASH2="$(sha256sum "$BUILD_DIR/dkc.c" | awk '{print $1}')"
echo "[Fixed Point] Stage 1 SHA-256: $HASH1"
echo "[Fixed Point] Stage 2 SHA-256: $HASH2"

if [ "$HASH1" != "$HASH2" ]; then
  echo "ERROR: Stage-1 and Stage-2 C outputs diverge!" >&2
  exit 1
fi
echo "[Fixed Point] Verified bit-for-byte identical self-compilation!"

echo "[LSP] Building native self-hosted language server -> $BUILD_DIR/dkc-lsp"
"$BUILD_DIR/dkc" build "$SELFHOST_ROOT/dedukt/lsp_main.dk" "$BUILD_DIR/dkc-lsp" "$SELFHOST_ROOT" "$RUNTIME_INC"

if [ "$DO_UPDATE_SEED" -eq 1 ]; then
  cp "$BUILD_DIR/dkc.c" "$SEED_C"
  echo "[Seed] Updated $SEED_C ($HASH2)"
fi

if [ "$DO_DIST" -eq 1 ]; then
  rm -rf "$DIST_DIR"
  mkdir -p "$DIST_DIR/bin" "$DIST_DIR/include" "$DIST_DIR/selfhost"
  cp "$BUILD_DIR/dkc" "$DIST_DIR/bin/dkc"
  chmod +x "$DIST_DIR/bin/dkc"
  cp "$BUILD_DIR/dkc-lsp" "$DIST_DIR/bin/dkc-lsp"
  chmod +x "$DIST_DIR/bin/dkc-lsp"
  cp "$RUNTIME_INC/dedukt_rt.h" "$DIST_DIR/include/dedukt_rt.h"
  cp -R "$SELFHOST_ROOT/dedukt" "$DIST_DIR/selfhost/dedukt"
  cp -R "$SELFHOST_ROOT/bootstrap" "$DIST_DIR/selfhost/bootstrap"

  cat > "$DIST_DIR/bin/dedukt" << 'WRAPPER'
#!/usr/bin/env sh
set -eu
BIN_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
PREFIX="$(CDPATH= cd -- "$BIN_DIR/.." && pwd)"
export DEDUKT_RUNTIME_INC="${DEDUKT_RUNTIME_INC:-$PREFIX/include}"
export DEDUKT_LSP_BIN="${DEDUKT_LSP_BIN:-$BIN_DIR/dkc-lsp}"
exec "$BIN_DIR/dkc" "$@"
WRAPPER
  chmod +x "$DIST_DIR/bin/dedukt"

  cat > "$DIST_DIR/README-NATIVE.md" << 'DOC'
# DeduKt Standalone Native Distribution (`dedukt` / `dkc`)

Zero Node.js or TypeScript required at build time or runtime.

## Quick Start
```sh
./bin/dedukt check my_program.dk
./bin/dedukt check --proof my_proofs.dk
./bin/dedukt run my_program.dk
./bin/dedukt build my_program.dk ./my_program --openmp --simd
./bin/dedukt build my_lib.dk ./libmy.so --lib --gpu=cuda
./bin/dedukt pkg init . my.app
./bin/dedukt lsp [--proof] # start zero-Node native LSP server over stdio
```
DOC
  echo "[Dist] Standalone native bundle written to $DIST_DIR"
fi
