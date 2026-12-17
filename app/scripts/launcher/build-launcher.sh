#!/bin/zsh
# Refkit как приложение на Mac. Запуск: zsh app/scripts/launcher/build-launcher.sh
#  1) служба автозапуска сервера (LaunchAgent): сервер с личной библиотекой поднимается при входе в систему
#     и перезапускается, если упал;
#  2) ~/Applications/Refkit.app — окно Electron (app/desktop/main.cjs) с иконкой из favicon.svg.
# Выключить службу: launchctl bootout gui/$(id -u)/local.refkit.server
set -e
HERE="${0:A:h}"
APP_DIR="${HERE:h:h}"
DESKTOP="$APP_DIR/desktop"
TMP="$(mktemp -d)"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
LABEL="local.refkit.server"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"

# 1. Служба. zsh -l — login-оболочка, чтобы серверу достался PATH с node, ffmpeg, claude, codex
cat >"$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array>
    <string>/bin/zsh</string><string>-lc</string><string>exec npm run dev</string>
  </array>
  <key>WorkingDirectory</key><string>$APP_DIR</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/Refkit.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/Refkit.log</string>
</dict></plist>
EOF
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
# bootout выгружает не мгновенно — ждём, пока служба исчезнет
for i in {1..20}; do launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1 || break; sleep 0.5; done
launchctl bootstrap "gui/$(id -u)" "$PLIST"

# 2. Иконка: favicon.svg → PNG 1024 headless-Хромом (знак 824 из 1024 — сетка иконок macOS) → .icns
cat >"$TMP/icon.html" <<EOF
<html><body style="margin:0;background:transparent">
<img src="file://$APP_DIR/public/favicon.svg" style="position:absolute;left:100px;top:100px;width:824px;height:824px">
</body></html>
EOF
"$CHROME" --headless --disable-gpu --hide-scrollbars --default-background-color=00000000 \
  --window-size=1024,1024 --screenshot="$TMP/icon.png" "file://$TMP/icon.html" >/dev/null 2>&1
mkdir "$TMP/Refkit.iconset"
for s in 16 32 128 256 512; do
  sips -z $s $s "$TMP/icon.png" --out "$TMP/Refkit.iconset/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$TMP/icon.png" --out "$TMP/Refkit.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$TMP/Refkit.iconset" -o "$TMP/Refkit.icns"

# 3. Окно: упаковать Electron в .app и положить в ~/Applications
cd "$APP_DIR"
npx electron-packager "$DESKTOP" Refkit --platform=darwin --arch=$(uname -m | sed 's/x86_64/x64/') \
  --electron-version=$(node -p "require('electron/package.json').version") \
  --icon="$TMP/Refkit.icns" --app-bundle-id=local.refkit --out="$TMP/out" --overwrite --quiet
rm -rf "$HOME/Applications/Refkit.app"
mv "$TMP"/out/Refkit-darwin-*/Refkit.app "$HOME/Applications/"
rm -rf "$TMP"
echo "Готово: ~/Applications/Refkit.app, служба $LABEL, лог ~/Library/Logs/Refkit.log"
