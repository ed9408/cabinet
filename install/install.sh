#!/bin/sh
# Instalador de cabinet para macOS y Linux.
#   curl -fsSL https://raw.githubusercontent.com/ed9408/cabinet/main/install/install.sh | sh
# Variables opcionales:
#   CABINET_VERSION      versión a instalar (p. ej. v0.1.0). Por defecto: la última.
#   CABINET_INSTALL_DIR  carpeta destino. Por defecto: ~/.local/bin
#   CABINET_REPO         repositorio de GitHub (usuario/repositorio). Por defecto: ed9408/cabinet
#   CABINET_BASE_URL     URL base de los binarios (para mirrors o pruebas locales).
set -eu

REPO="${CABINET_REPO:-ed9408/cabinet}"
VERSION="${CABINET_VERSION:-latest}"
INSTALL_DIR="${CABINET_INSTALL_DIR:-$HOME/.local/bin}"

fail() { echo "✖ $*" >&2; exit 1; }

case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) fail "Sistema operativo no soportado: $(uname -s). En Windows usa install.ps1." ;;
esac
case "$(uname -m)" in
  x86_64 | amd64) arch=x64 ;;
  arm64 | aarch64) arch=arm64 ;;
  *) fail "Arquitectura no soportada: $(uname -m)" ;;
esac
# Terminal x64 bajo Rosetta en un Mac Apple Silicon: usar el binario nativo.
if [ "$os" = darwin ] && [ "$arch" = x64 ] && [ "$(sysctl -n sysctl.proc_translated 2>/dev/null || echo 0)" = 1 ]; then
  arch=arm64
fi

asset="cabinet-$os-$arch"
if [ -n "${CABINET_BASE_URL:-}" ]; then
  base="$CABINET_BASE_URL"
elif [ "$VERSION" = latest ]; then
  base="https://github.com/$REPO/releases/latest/download"
else
  base="https://github.com/$REPO/releases/download/$VERSION"
fi

command -v curl >/dev/null 2>&1 || fail "Se necesita curl."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT INT TERM

echo "→ Descargando $asset ($VERSION)"
curl -fsSL "$base/$asset" -o "$tmp/$asset" || fail "No se pudo descargar $base/$asset"
curl -fsSL "$base/checksums.txt" -o "$tmp/checksums.txt" || fail "No se pudo descargar checksums.txt"

expected="$(grep " $asset\$" "$tmp/checksums.txt" | cut -d' ' -f1)"
if command -v sha256sum >/dev/null 2>&1; then
  actual="$(sha256sum "$tmp/$asset" | cut -d' ' -f1)"
else
  actual="$(shasum -a 256 "$tmp/$asset" | cut -d' ' -f1)"
fi
[ -n "$expected" ] && [ "$expected" = "$actual" ] || fail "El checksum de $asset no coincide."

mkdir -p "$INSTALL_DIR"
install -m 755 "$tmp/$asset" "$INSTALL_DIR/cabinet"
echo "✔ cabinet $("$INSTALL_DIR/cabinet" --version) instalado en $INSTALL_DIR/cabinet"

case ":$PATH:" in
  *":$INSTALL_DIR:"*) ;;
  *) echo "  Añade la carpeta a tu PATH (en ~/.zshrc o ~/.bashrc):"
     echo "    export PATH=\"$INSTALL_DIR:\$PATH\"" ;;
esac
