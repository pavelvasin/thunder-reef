import AppKit
import WebKit

private let gameName = "Громовой риф"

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

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html",
                                         subdirectory: "Game") else {
            let alert = NSAlert()
            alert.messageText = "Файлы игры отсутствуют"
            alert.informativeText = "Установите «\(gameName)» заново."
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
        game = GameView(frame: size, configuration: configuration)
        game.navigationDelegate = self
        game.underPageBackgroundColor = NSColor(srgbRed: 0.03, green: 0.08, blue: 0.12, alpha: 1)
        game.allowsMagnification = false

        window = NSWindow(contentRect: size, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = gameName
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
        let bar = NSMenu()
        let application = NSMenu(title: gameName)
        bar.addItem(withTitle: gameName, action: nil, keyEquivalent: "").submenu = application
        application.addItem(withTitle: "Скрыть «\(gameName)»", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        application.addItem(.separator())
        application.addItem(withTitle: "Завершить «\(gameName)»", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let windows = NSMenu(title: "Окно")
        bar.addItem(withTitle: "Окно", action: nil, keyEquivalent: "").submenu = windows
        windows.addItem(withTitle: "Свернуть", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windows.addItem(withTitle: "Изменить масштаб окна", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        let fullscreen = windows.addItem(withTitle: "Полный экран", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        fullscreen.keyEquivalentModifierMask = [.control, .command]
        windows.addItem(.separator())
        windows.addItem(withTitle: "Закрыть", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        NSApp.mainMenu = bar
        NSApp.windowsMenu = windows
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
        guard message.webView === game, message.frameInfo.isMainFrame, isGamePage(game.url),
              message.name == "fullscreen", message.body as? String == "toggle" else { return }
        window.toggleFullScreen(nil)
    }

    func windowDidEnterFullScreen(_ notification: Notification) { notifyFullscreen(true) }
    func windowDidExitFullScreen(_ notification: Notification) { notifyFullscreen(false) }

    private func notifyFullscreen(_ active: Bool) {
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
