import AppKit
import WebKit

private enum Language: String {
    case en, ru

    var gameName: String { self == .ru ? "Громовой риф" : "Thunder Reef" }
    var windowMenu: String { self == .ru ? "Окно" : "Window" }
    var hide: String { self == .ru ? "Скрыть «\(gameName)»" : "Hide \(gameName)" }
    var quit: String { self == .ru ? "Завершить «\(gameName)»" : "Quit \(gameName)" }
    var minimize: String { self == .ru ? "Свернуть" : "Minimize" }
    var zoom: String { self == .ru ? "Изменить масштаб окна" : "Zoom" }
    var close: String { self == .ru ? "Закрыть" : "Close" }

    func fullScreen(_ active: Bool) -> String {
        if active { return self == .ru ? "Выйти из полноэкранного режима" : "Exit Full Screen" }
        return self == .ru ? "Перейти в полноэкранный режим" : "Enter Full Screen"
    }
}

/// The web build owns the playfield, saves, sound, and shortcuts.
@MainActor
private final class GameView: WKWebView {
    override func menu(for event: NSEvent) -> NSMenu? { nil }
}

@MainActor
private final class GameApp: NSObject, NSApplicationDelegate, NSWindowDelegate,
                             WKNavigationDelegate, WKScriptMessageHandler {
    private var window: NSWindow!
    private var game: GameView!
    private var startPage: URL!
    private var language: Language = .en
    private var fullScreenItem: NSMenuItem!

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html",
                                         subdirectory: "Game") else {
            let alert = NSAlert()
            alert.messageText = "Game files are missing"
            alert.informativeText = "Please reinstall Thunder Reef."
            alert.runModal()
            NSApp.terminate(nil)
            return
        }
        startPage = page.resolvingSymlinksInPath()
        let screen = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        let width = floor(min(screen.width * 0.91, (screen.height - 44) * 16 / 9 * 0.94))
        let size = NSRect(x: 0, y: 0, width: width, height: round(width * 9 / 16))
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.add(self, name: "fullscreen")
        configuration.userContentController.add(self, name: "language")
        game = GameView(frame: size, configuration: configuration)
        game.navigationDelegate = self
        game.underPageBackgroundColor = NSColor(srgbRed: 0.03, green: 0.08, blue: 0.12, alpha: 1)
        game.allowsMagnification = false

        window = NSWindow(contentRect: size, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = game.underPageBackgroundColor
        window.contentMinSize = NSSize(width: 800, height: 450)
        window.collectionBehavior = [.fullScreenPrimary]
        window.isReleasedWhenClosed = false
        window.contentView = game
        window.delegate = self
        window.center()
        window.setFrameAutosaveName("ThunderReef")
        installMenus()
        game.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(game)
        NSApp.activate(ignoringOtherApps: true)
    }

    private func installMenus() {
        window.title = language.gameName
        let bar = NSMenu()
        let application = NSMenu(title: language.gameName)
        bar.addItem(withTitle: language.gameName, action: nil, keyEquivalent: "").submenu = application
        application.addItem(withTitle: language.hide, action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        application.addItem(.separator())
        application.addItem(withTitle: language.quit, action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let windows = NSMenu(title: language.windowMenu)
        bar.addItem(withTitle: language.windowMenu, action: nil, keyEquivalent: "").submenu = windows
        windows.addItem(withTitle: language.minimize, action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windows.addItem(withTitle: language.zoom, action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        fullScreenItem = windows.addItem(withTitle: language.fullScreen(window.styleMask.contains(.fullScreen)),
                                         action: #selector(toggleGameFullScreen(_:)), keyEquivalent: "f")
        fullScreenItem.target = self
        fullScreenItem.keyEquivalentModifierMask = [.control, .command]
        windows.addItem(.separator())
        windows.addItem(withTitle: language.close, action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        NSApp.mainMenu = bar
        NSApp.windowsMenu = windows
    }

    @objc private func toggleGameFullScreen(_ sender: Any?) {
        window.toggleFullScreen(sender)
    }

    // A game has one document. Assets may load beneath Game/, but even a
    // different local HTML file may not replace it or gain the native bridge.
    private func isGamePage(_ url: URL?) -> Bool {
        guard let url, url.isFileURL, (url.host ?? "").isEmpty else { return false }
        return url.resolvingSymlinksInPath().path == startPage.path
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        let allowed = action.targetFrame?.isMainFrame == true && isGamePage(action.request.url)
        decisionHandler(allowed ? .allow : .cancel)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.webView === game, message.frameInfo.isMainFrame,
              isGamePage(game.url ?? message.frameInfo.request.url),
              let value = message.body as? String else { return }
        switch message.name {
        case "fullscreen" where value == "toggle":
            toggleGameFullScreen(nil)
        case "language":
            guard let selected = Language(rawValue: value), selected != language else { return }
            language = selected
            installMenus()
        default:
            break
        }
    }

    func windowDidEnterFullScreen(_ notification: Notification) { notifyFullscreen(true) }
    func windowDidExitFullScreen(_ notification: Notification) { notifyFullscreen(false) }

    private func notifyFullscreen(_ active: Bool) {
        fullScreenItem.title = language.fullScreen(active)
        game.evaluateJavaScript("window.dispatchEvent(new CustomEvent('reef-fullscreen',{detail:\(active)}))")
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

@main
private enum Launcher {
    @MainActor static func main() {
        let application = NSApplication.shared
        let delegate = GameApp()
        application.setActivationPolicy(.regular)
        application.delegate = delegate
        withExtendedLifetime(delegate) { application.run() }
    }
}
