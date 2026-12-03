#!/bin/bash
# Pasang perintah 'sunda' sangkan bisa dipaké ti mana waé.
# Jalankeun sakali: ./install.sh
# Terus: sunda bahasa.snd
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
chmod +x "$DIR/sunda" "$DIR/sunda.js"
ln -sf "$DIR/sunda" /usr/local/bin/sunda
echo "Beres, euy! Coba:"
echo "  sunda $DIR/bahasa.snd"
