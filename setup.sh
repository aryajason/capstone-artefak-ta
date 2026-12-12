#!/usr/bin/env bash
# Menyiapkan dan menyalakan seluruh website (database, MinIO, Mailpit, backend, frontend) dengan Docker Compose.
# Jalan di Linux, dan di Windows lewat Git Bash atau WSL. Cara pakai: bash setup.sh
set -euo pipefail

REPO_URL="https://github.com/aryajason/capstone-artefak-ta.git"
REPO_DIR="capstone-artefak-ta"

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

# Jenis sistem: linux, wsl, windows (Git Bash) atau mac.
case "$(uname -s)" in
  Linux*)
    if grep -qi microsoft /proc/version 2>/dev/null; then OS="wsl"; else OS="linux"; fi
    ;;
  MINGW* | MSYS* | CYGWIN*) OS="windows" ;;
  Darwin*) OS="mac" ;;
  *) OS="other" ;;
esac

# 1. Cek git.
command -v git >/dev/null 2>&1 || fail "Git is not installed. Install it from https://git-scm.com/downloads and run this script again."

# 2. Cek Docker. Di Linux biasa, tawarkan install dengan script resmi dari get.docker.com.
if ! command -v docker >/dev/null 2>&1; then
  if [ "$OS" = "linux" ]; then
    read -r -p "Docker is not installed. Install it now with the official script from get.docker.com? [y/N] " answer
    case "$answer" in
      [yY]*) curl -fsSL https://get.docker.com | sudo sh ;;
      *) fail "Docker is required. Install Docker Engine with the Docker Compose plugin, then run this script again." ;;
    esac
  else
    fail "Docker is not installed. Install Docker Desktop from https://www.docker.com/products/docker-desktop/, start it, and run this script again."
  fi
fi

# Setelah install di Linux, user biasanya belum boleh memakai docker tanpa sudo.
DOCKER="docker"
if ! docker info >/dev/null 2>&1; then
  if [ "$OS" = "linux" ] && sudo docker info >/dev/null 2>&1; then
    DOCKER="sudo docker"
  else
    fail "Docker is installed but not running. Start Docker (Docker Desktop on Windows or Mac) and run this script again."
  fi
fi

$DOCKER compose version >/dev/null 2>&1 || fail "Docker Compose is not available. Install the Docker Compose plugin (it comes with Docker Desktop)."

# 3. Masuk ke folder repo. Kalau script dijalankan di luar repo, clone repo-nya dulu.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
is_repo() { [ -f "$1/docker-compose.yml" ] && [ -d "$1/backend" ] && [ -d "$1/frontend" ]; }

if is_repo "$SCRIPT_DIR"; then
  cd "$SCRIPT_DIR"
elif is_repo "$PWD"; then
  :
elif is_repo "$PWD/$REPO_DIR"; then
  cd "$REPO_DIR"
else
  echo "Cloning $REPO_URL ..."
  git clone "$REPO_URL" "$REPO_DIR"
  cd "$REPO_DIR"
fi

# 4. Buat .env dari contohnya kalau belum ada. Nilai di .env.example sudah cukup untuk demo.
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example."
fi

# 5. Build dan nyalakan semua service di background.
echo "Starting everything with Docker Compose. The first build can take a few minutes ..."
$DOCKER compose up --build -d

cat <<'EOF'

Done. Give the backend a few seconds to prepare the database, then open:

  Website (frontend)      http://localhost:5173
  Backend health check    http://localhost:3000/health
  Email inbox (Mailpit)   http://localhost:8025

Demo accounts (local only):

  Student          maya@mail.ugm.ac.id    maya-password-123
  Admin            rizky@ugm.ac.id        rizky-password-123
  Faculty admin    sari@ugm.ac.id         sari-password-123

More demo students (dimas, nadia, fajar, laras @mail.ugm.ac.id) use demo-password-123.

Logs: docker compose logs -f    Stop: docker compose down
EOF
