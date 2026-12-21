#!/usr/bin/env bash
# Поднимает локальный Refkit, если он не запущен, и открывает холст или список холстов.
# Использование: refkit-open.sh [id-холста]   (id вида ref-123… или ссылка refkit:canvas/<id>)
# Переменные: REFKIT_HOME (по умолчанию ~/.refkit), REFKIT_LIBRARY, REFKIT_PORT (5173), REFKIT_APP_DIR (готовая папка app), REFKIT_REPO, REFKIT_BRANCH, REFKIT_LANG (en или ru, по умолчанию en)
set -euo pipefail

HOME_DIR="${REFKIT_HOME:-$HOME/.refkit}"
LIB="${REFKIT_LIBRARY:-$HOME_DIR/library}"
PORT="${REFKIT_PORT:-5173}"
REPO="${REFKIT_REPO:-https://github.com/niko-myshkin/refkit.git}"
BRANCH="${REFKIT_BRANCH:-main}"
LOG="$HOME_DIR/server.log"
URL="http://127.0.0.1:$PORT/"

canvas="${1:-}"
canvas="${canvas#refkit:canvas/}"; canvas="${canvas%%#*}"
[ -n "$canvas" ] && URL="${URL}#/card/${canvas}"

say() { printf '%s\n' "$*"; }
fail() { printf 'Refkit: %s\n' "$*" >&2; exit 1; }

up() { curl -fsS -o /dev/null --max-time 2 "http://127.0.0.1:$PORT/" 2>/dev/null; }

if ! up; then
  command -v node >/dev/null || fail "Node.js 20+ is required (https://nodejs.org)."
  node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 20 ? 0 : 1)' || fail "Node.js 20 or newer is required, found $(node -v)."
  command -v npm >/dev/null || fail "npm is required."
  mkdir -p "$HOME_DIR" "$LIB"
  APP="${REFKIT_APP_DIR:-}"
  if [ -z "$APP" ]; then
    APP="$HOME_DIR/src/app"
    if [ ! -d "$APP" ]; then
      command -v git >/dev/null || fail "git is required to download Refkit."
      say "Refkit: downloading the app to $HOME_DIR/src (once)…"
      git clone --depth 1 --branch "$BRANCH" "$REPO" "$HOME_DIR/src" >>"$LOG" 2>&1 || fail "could not clone $REPO (see $LOG)."
    fi
  fi
  [ -f "$APP/package.json" ] || fail "no app found in $APP."
  if [ ! -d "$APP/node_modules" ]; then
    say "Refkit: installing dependencies (first run only, a few minutes)…"
    (cd "$APP" && npm install --no-audit --no-fund >>"$LOG" 2>&1) || fail "npm install failed (see $LOG)."
  fi
  say "Refkit: starting the local server on port $PORT…"
  (cd "$APP" && REFKIT_LIBRARY="$LIB" REFKIT_NO_HOME_SOURCES=1 VITE_LANG="${REFKIT_LANG:-en}" PORT="$PORT" nohup npm run dev >>"$LOG" 2>&1 &)
  for _ in $(seq 1 90); do up && break; sleep 1; done
  up || fail "the server did not start within 90 seconds (see $LOG)."
fi

case "$(uname -s)" in
  Darwin) open "$URL" ;;
  Linux) xdg-open "$URL" >/dev/null 2>&1 || say "Open $URL in your browser." ;;
  *) say "Open $URL in your browser." ;;
esac
say "Refkit is open: $URL"
