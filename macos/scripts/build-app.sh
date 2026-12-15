#!/bin/bash
# Builds "Pomodoodle.app" with the website inside (works offline) and installs it in ~/Applications.
# Run from anywhere:  ./macos/scripts/build-app.sh
set -euo pipefail
cd "$(dirname "$0")/.."
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
mkdir -p .build && xattr -w 'com.apple.fileprovider.ignore#P' 1 .build 2>/dev/null || true
swift build -c release --arch arm64 --arch x86_64
BIN=.build/apple/Products/Release/Pomodoodle

STAGE=$(mktemp -d)
APP="$STAGE/Pomodoodle.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web"
cp "$BIN" "$APP/Contents/MacOS/Pomodoodle"

# the website files
WEB=..
cp "$WEB/index.html" "$WEB/style.css" "$WEB/manifest.webmanifest" "$WEB/icon.svg" "$WEB"/icon-*.png "$APP/Contents/Resources/web/"
cp -R "$WEB/js" "$WEB/fonts" "$APP/Contents/Resources/web/"

# icon
TMP=$(mktemp -d)
mkdir "$TMP/AppIcon.iconset"
for s in 16 32 128 256 512; do
  sips -z $s $s "$WEB/icon-1024.png" --out "$TMP/AppIcon.iconset/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$WEB/icon-1024.png" --out "$TMP/AppIcon.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$TMP/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
rm -rf "$TMP"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Pomodoodle</string>
  <key>CFBundleDisplayName</key><string>Pomodoodle</string>
  <key>CFBundleIdentifier</key><string>io.github.jungcookgf.pomodoodle</string>
  <key>CFBundleExecutable</key><string>Pomodoodle</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSHumanReadableCopyright</key><string>A hand-drawn pomodoro timer by jungcookgf</string>
</dict>
</plist>
PLIST

xattr -cr "$APP"
if security find-identity -p codesigning 2>/dev/null | grep -q "Keypop Local Signing"; then
  codesign --force --deep --sign "Keypop Local Signing" "$APP"
else
  codesign --force --deep --sign - "$APP"
fi

pkill -x Pomodoodle 2>/dev/null || true
mkdir -p "$HOME/Applications"
rm -rf "$HOME/Applications/Pomodoodle.app"
ditto "$APP" "$HOME/Applications/Pomodoodle.app"

mkdir -p build && xattr -w 'com.apple.fileprovider.ignore#P' 1 build 2>/dev/null || true
rm -f build/Pomodoodle-Mac.zip
ditto -c -k --keepParent "$APP" build/Pomodoodle-Mac.zip
rm -rf "$STAGE"
echo "Installed ~/Applications/Pomodoodle.app (and macos/build/Pomodoodle-Mac.zip)"
