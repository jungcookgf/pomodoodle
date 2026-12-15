// Pomodoodle for Mac: the same page as the website, in a transparent floating window.
import AppKit

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
