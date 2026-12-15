import AppKit
import UserNotifications
import WebKit

/// A window with no frame: the drawn card on the page is the window.
final class CardWindow: NSWindow {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }
}

/// The strip under the drawn title: drag it to move the window.
final class DragStrip: NSView {
    override func mouseDown(with event: NSEvent) { window?.performDrag(with: event) }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var window: CardWindow!
    var web: WKWebView!
    var endTimer: Timer?
    var awake: NSObjectProtocol? // keeps macOS from napping the app while a timer runs
    var pending: (title: String, body: String)?

    func applicationDidFinishLaunching(_ note: Notification) {
        buildMenu()

        let size = NSSize(width: 392, height: 640)
        window = CardWindow(contentRect: NSRect(origin: .zero, size: size), styleMask: [.borderless, .miniaturizable], backing: .buffered, defer: false)
        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = false
        window.level = .floating
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        window.isReleasedWhenClosed = false
        window.title = "Pomodoodle"

        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "pd")
        config.mediaTypesRequiringUserActionForPlayback = []
        if let dir = Bundle.main.resourceURL?.appendingPathComponent("web") {
            config.setURLSchemeHandler(LocalFiles(root: dir), forURLScheme: LocalFiles.scheme)
        }
        web = WKWebView(frame: NSRect(origin: .zero, size: size), configuration: config)
        web.setValue(false, forKey: "drawsBackground")
        web.underPageBackgroundColor = .clear
        web.navigationDelegate = self
        web.autoresizingMask = [.width, .height]

        let content = NSView(frame: NSRect(origin: .zero, size: size))
        content.addSubview(web)
        // drag strip over the title, leaving room for the drawn — and × buttons on the right
        let strip = DragStrip(frame: NSRect(x: 12, y: size.height - 62, width: size.width - 112, height: 50))
        strip.autoresizingMask = [.minYMargin, .width]
        content.addSubview(strip)
        window.contentView = content

        web.load(URLRequest(url: URL(string: "\(LocalFiles.scheme)://app/index.html")!))

        // first time: top right of the screen, like a sticky note
        if !window.setFrameUsingName("Pomodoodle"), let screen = NSScreen.main?.visibleFrame {
            window.setFrameOrigin(NSPoint(x: screen.maxX - size.width - 30, y: screen.maxY - size.height - 20))
        }
        window.setFrameAutosaveName("Pomodoodle")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        // for checking the build:  Pomodoodle --snapshot /path/picture.png
        if let i = CommandLine.arguments.firstIndex(of: "--snapshot"), i + 1 < CommandLine.arguments.count {
            let path = CommandLine.arguments[i + 1]
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
                self.web.takeSnapshot(with: nil) { image, _ in
                    if let tiff = image?.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff),
                       let png = rep.representation(using: .png, properties: [:]) {
                        try? png.write(to: URL(fileURLWithPath: path))
                    }
                    print("window", self.window.frame.size)
                    NSApp.terminate(nil)
                }
            }
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if window.isMiniaturized { window.deminiaturize(nil) }
        window.makeKeyAndOrderFront(nil)
        return true
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    // ---------- messages from the page ----------

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let type = m["type"] as? String else { return }
        switch type {
        case "close":
            NSApp.terminate(nil)
        case "minimize":
            window.miniaturize(nil)
        case "pin":
            window.level = (m["on"] as? Bool ?? true) ? .floating : .normal
        case "size":
            if let w = m["w"] as? Double, let h = m["h"] as? Double { resize(to: NSSize(width: w, height: h)) }
        case "schedule":
            guard let ms = m["endsAt"] as? Double else { return }
            schedule(at: Date(timeIntervalSince1970: ms / 1000), title: m["title"] as? String ?? "Time's up!", body: m["body"] as? String ?? "")
        case "cancel":
            cancel()
        default:
            break
        }
    }

    func resize(to size: NSSize) {
        var f = window.frame
        let top = f.maxY
        f.size = size
        f.origin.y = top - size.height // keep the top where it is
        window.setFrame(f, display: true)
    }

    // ---------- the end of the timer ----------
    // the page in a hidden window can sleep, so the app keeps the time and wakes the page exactly at the end

    func schedule(at date: Date, title: String, body: String) {
        cancel()
        pending = (title, body)
        askForNotifications()
        awake = ProcessInfo.processInfo.beginActivity(options: [.userInitiatedAllowingIdleSystemSleep], reason: "Pomodoodle timer")
        let t = Timer(fire: date, interval: 0, repeats: false) { [weak self] _ in self?.timeUp() }
        t.tolerance = 0.05
        RunLoop.main.add(t, forMode: .common)
        endTimer = t
    }

    func cancel() {
        endTimer?.invalidate()
        endTimer = nil
        if let a = awake { ProcessInfo.processInfo.endActivity(a) }
        awake = nil
    }

    func timeUp() {
        web.evaluateJavaScript("window.pdNative && window.pdNative.tick()")
        if let p = pending, !NSApp.isActive || window.isMiniaturized || !window.isVisible {
            let c = UNMutableNotificationContent()
            c.title = p.title
            c.body = p.body
            UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: c, trigger: nil))
        }
        cancel()
    }

    var asked = false
    func askForNotifications() {
        guard !asked else { return }
        asked = true
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
    }

    // links (if any) open in the browser
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, url.scheme == "http" || url.scheme == "https" {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    // ---------- menu (Cmd+Q, Cmd+M, Cmd+W) ----------

    @objc func minimize() { window.miniaturize(nil) }

    func buildMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "About Pomodoodle", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide Pomodoodle", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "Quit Pomodoodle", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        main.addItem(appItem)

        let winItem = NSMenuItem()
        let winMenu = NSMenu(title: "Window")
        let mini = winMenu.addItem(withTitle: "Minimize", action: #selector(minimize), keyEquivalent: "m")
        mini.target = self
        winMenu.addItem(withTitle: "Close", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "w")
        winItem.submenu = winMenu
        main.addItem(winItem)
        NSApp.mainMenu = main
    }
}
