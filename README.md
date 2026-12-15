# Pomodoodle 🍅✏️

A hand-drawn pomodoro timer. While you focus, the sun comes up and a little tomato plant grows,
from a sprout to a ripe tomato. Breaks get a pink evening with a cup of tea; the long break is a starry night
with the harvest in a basket.

- **Timer:** 25 min focus · 5 min short break · 15 min long break every 4 focus sessions (you can change all of them in **Options**)
- **Background sounds:** rain, lo-fi, forest, fireplace, all made in code, with their own volume
- **A kitchen-timer bell** when time's up (it rings on time even if the tab is in the background)
- Keys: **Space** start / pause · **R** restart · **N** next

## Use it

**Website:** open `index.html` from a web server (or the GitHub Pages link once it's published).
You can install it as an app from Chrome / Edge (install icon in the address bar) or Safari (File → Add to Dock).

**Mac app:** a floating window shaped like the drawing, always on top (📌 to turn that off).
Drag it by the title; — minimizes, × quits.

```bash
./macos/scripts/build-app.sh   # builds and installs ~/Applications/Pomodoodle.app (needs Xcode)
```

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

Inspired by the cozy hand-drawn pomodoro timers people share online; all drawings and sounds here are original.

## License

[MIT](LICENSE). The Gaegu font is under the SIL Open Font License.
