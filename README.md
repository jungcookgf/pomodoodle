# Pomodoodle 🍅✏️

A hand-drawn pomodoro timer. While you focus, the sun comes up and a little tomato plant grows,
from a sprout to a ripe tomato. Breaks get a pink evening with a cup of tea; the long break is a starry night
with the harvest in a basket.

- **Timer:** 25 min focus · 5 min short break · 15 min long break every 4 focus sessions (you can change all of them in **Options**)
- **Background sounds:** rain, lo-fi, forest, fireplace, all made in code, with their own volume
- **A kitchen-timer bell** when time's up (it rings on time even if the tab is in the background)
- Keys: **Space** start / pause · **R** restart · **N** next

## Use it

**Website (any computer, tablet or phone):** **https://jungcookgf.github.io/pomodoodle/**
- Install it as an app: Chrome / Edge → the install icon in the address bar · Safari on Mac → File → Add to Dock ·
  iPhone → Share → Add to Home Screen.
- The first click turns the sound on (browsers don't play sound before you click).

**Mac app:** download **[Pomodoodle-Mac.zip](https://github.com/jungcookgf/pomodoodle/releases/latest/download/Pomodoodle-Mac.zip)**.
A floating window shaped like the drawing, on top of your other windows (📌 to turn that off).
Drag it by the title; — minimizes, × quits. It works offline.
1. Unzip it and drag **Pomodoodle** to your **Applications** folder, then open it.
2. The first time, macOS may say it can't check the app (it isn't from the App Store). Go to
   **System Settings → Privacy & Security**, scroll down and click **Open Anyway**.
3. Allow **notifications** when asked, so you know when time's up even if the window is hidden.

Works on macOS 13 Ventura or newer, Apple Silicon and Intel.

**Windows app:** download **[Pomodoodle-Windows.zip](https://github.com/jungcookgf/pomodoodle/releases/latest/download/Pomodoodle-Windows.zip)**.
A small pink window with the timer, on top of your other windows (📌 to turn that off). Drag it by the title; — minimizes, × quits. It works offline.
1. Unzip it and put **Pomodoodle.exe** anywhere you like (for example in Documents), then open it. Nothing to install.
2. Windows may say *"Windows protected your PC"* (the app isn't signed by a company): click **More info → Run anyway**.

Works on Windows 10 and 11 (64-bit). When time's up and the window is hidden, its taskbar button blinks.

To build the Mac app yourself (needs Xcode): `./macos/scripts/build-app.sh` · the Windows app (`windows/`) is built by GitHub Actions.

## How it's made

Plain HTML, CSS and JavaScript (no build step):

| File | What it does |
|---|---|
| `index.html` | the page: window, clock, buttons, panels |
| `style.css` | the look (font: [Gaegu](https://fonts.google.com/specimen/Gaegu), SIL Open Font License) |
| `js/app.js` | the timer, sessions, settings, keyboard |
| `js/sketch.js` | draws the wobbly hand-drawn boxes around everything |
| `js/scene.js` | the picture that changes (SVG drawings) |
| `js/sound.js` | the bell and the background sounds (Web Audio) |
| `macos/` | the Mac app (SwiftUI/AppKit + WebKit) that shows the same page |
| `windows/` | the Windows app (C# + WebView2) that shows the same page |

Inspired by the cozy hand-drawn pomodoro timers people share online; all drawings and sounds here are original.

## License

[MIT](LICENSE). The Gaegu font is under the SIL Open Font License.
