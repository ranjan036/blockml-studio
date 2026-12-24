#!/bin/bash
# CODE AI toolkit for the Raspberry Pi (CODE AI Level 3). Part of BlockML Studio, GPL-3.0.
#
#   curl -sSL https://studio.blockml.codeai.ltd/pi/setup.sh | bash
#
# Installs the Python libraries from Raspberry Pi OS (apt), and the CODE AI toolkit, its AI
# models and practice photos into ~/codeai. Thonny's Python can then "import codeai".
# Safe to run again (it updates). Needs Raspberry Pi OS (64-bit) based on Debian 13 "Trixie"
# or newer, and the internet once; everything then works offline.
set -euo pipefail

SITE="${CODEAI_SITE:-https://studio.blockml.codeai.ltd/pi}"
HOME_DIR="$HOME/codeai"

say() { printf '\n\033[1;34m== %s\033[0m\n' "$*"; }
fail() { printf '\n\033[1;31mSTOP: %s\033[0m\n' "$*"; exit 1; }

say "CODE AI set-up"
. "${CODEAI_OS_RELEASE:-/etc/os-release}"   # (tests point this at a fake file)
if [ "${VERSION_ID%%.*}" -lt 13 ] 2>/dev/null; then
  fail "This card has ${PRETTY_NAME}. CODE AI needs Raspberry Pi OS (64-bit) based on Debian 13 'Trixie' or newer: write a new card with Raspberry Pi Imager (see the Set Up lesson)."
fi
# A 32-bit system can run on a 64-bit kernel ("uname -m" says aarch64): ask the package system.
[ "$(dpkg --print-architecture)" = "arm64" ] || fail "This is a 32-bit system. Write the card again with Raspberry Pi OS (64-bit)."

say "1/4 Python libraries (from Raspberry Pi OS; this can take 10 minutes the first time)"
sudo apt-get update
sudo apt-get install -y python3-opencv python3-picamera2 python3-gpiozero python3-lgpio python3-serial \
  python3-flask python3-numpy python3-pandas python3-matplotlib python3-sklearn thonny curl

say "2/4 Permission to use the GPIO pins and the Uno"
ME="${USER:-$(id -un)}"
for group in gpio dialout video; do
  if getent group "$group" >/dev/null && ! id -nG "$ME" | grep -qw "$group"; then
    sudo usermod -aG "$group" "$ME"
    echo "Added $ME to $group (restart the Pi once for this to work)"
  fi
done

say "3/4 The CODE AI toolkit, AI models and practice photos into $HOME_DIR"
mkdir -p "$HOME_DIR"
download() { # path sha256
  local target="$HOME_DIR/$1"
  if [ -f "$target" ] && echo "$2  $target" | sha256sum -c --status; then return; fi
  mkdir -p "$(dirname "$target")"
  curl -fsSL --retry 3 -o "$target.part" "$SITE/$1" || fail "Could not download $1. Is the Pi on the internet?"
  echo "$2  $target.part" | sha256sum -c --status || fail "$1 did not download correctly: run the set-up again."
  mv "$target.part" "$target"
  echo "  $1"
}
# FILES (written by build-stage3a.mjs)
mkdir -p "$HOME_DIR/projects"

# "import codeai" works in every Python program (Thonny too).
SITE_DIR="$(python3 -c 'import site; print(site.getusersitepackages())')"
mkdir -p "$SITE_DIR"
echo "$HOME_DIR/lib" > "$SITE_DIR/codeai.pth"

say "4/4 Check"
python3 -m codeai || true
echo
echo "Your programs go in $HOME_DIR/projects. Open Thonny from the menu (Programming > Thonny)."
