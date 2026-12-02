#!/usr/bin/env bash
# =====================================================================
#  ESFERA NAVIDEÑA — iniciar.sh
#  Levanta la página en tu PC y abre el navegador:
#      bash scripts/iniciar.sh
#  Opcional:  bash scripts/iniciar.sh Rodríguez   (nombre de la familia)
# =====================================================================
set -euo pipefail
cd "$(dirname "$0")/../frontend"

PUERTO="${PUERTO:-8000}"
FAMILIA="${1:-}"
URL="http://localhost:${PUERTO}/"
if [ -n "$FAMILIA" ]; then
  URL="${URL}?familia=$(python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1]))' "$FAMILIA")"
fi

# genera los sonidos si faltan (necesita numpy y ffmpeg)
if [ ! -f "audio/cajita.mp3" ]; then
  echo "→ Generando sonidos..."
  python3 ../scripts/generar_sonidos.py
fi

echo ""
echo "  🎄 Esfera Navideña"
echo "  ✓ Abre: ${URL}"
echo "  (Ctrl + C para apagar)"
echo ""

( sleep 1 && (xdg-open "$URL" >/dev/null 2>&1 || open "$URL" >/dev/null 2>&1 || true) ) &
exec python3 -m http.server "$PUERTO"
