import Cocoa
import WebKit

@MainActor
final class GameWindow: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
    private var window: NSWindow!
    private var web: WKWebView!
    private let status = NSTextField(labelWithString: "Inicializando...")
    private let homeURL = URL(string: "https://www.habblet.city/")!

    private func allowed(_ url: URL?) -> Bool {
        guard let u = url, let host = u.host?.lowercased() else { return false }
        return u.scheme == "https" && (u.port == nil || u.port == 443)
            && u.user == nil && u.password == nil
            && (host == "habblet.city" || host.hasSuffix(".habblet.city"))
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        do {
            let config = WKWebViewConfiguration()
            config.websiteDataStore = .default()
            guard let bootstrap = Bundle.main.url(forResource: "bootstrap", withExtension: "js"),
                  let userscript = Bundle.main.url(forResource: "copiador-de-quarto.user", withExtension: "js")
            else { throw NSError(domain: "CobraTools", code: 1, userInfo: [NSLocalizedDescriptionKey: "Script não incluído."]) }
            let guardCode = try String(contentsOf: bootstrap, encoding: .utf8)
            let script = try String(contentsOf: userscript, encoding: .utf8)
            config.userContentController.addUserScript(WKUserScript(
                source: "(() => {\n" + guardCode + "\n" + script + "\n})();",
                injectionTime: .atDocumentStart, forMainFrameOnly: false))
            // No message handlers, native bridge or credential interception.
            web = WKWebView(frame: .zero, configuration: config)
            web.navigationDelegate = self
            web.uiDelegate = self
            let bar = NSStackView(views: [
                NSButton(title: "Voltar", target: self, action: #selector(goBack)),
                NSButton(title: "Início", target: self, action: #selector(goHome)),
                NSButton(title: "Recarregar", target: self, action: #selector(reload)),
                status
            ])
            bar.orientation = .horizontal
            bar.spacing = 12
            bar.edgeInsets = NSEdgeInsets(top: 8, left: 12, bottom: 8, right: 12)
            let view = NSView()
            view.addSubview(bar)
            view.addSubview(web)
            bar.translatesAutoresizingMaskIntoConstraints = false
            web.translatesAutoresizingMaskIntoConstraints = false
            NSLayoutConstraint.activate([
                bar.topAnchor.constraint(equalTo: view.topAnchor),
                bar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
                bar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
                web.topAnchor.constraint(equalTo: bar.bottomAnchor),
                web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
                web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
                web.bottomAnchor.constraint(equalTo: view.bottomAnchor)
            ])
            window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1200, height: 800),
                              styleMask: [.titled, .closable, .miniaturizable, .resizable],
                              backing: .buffered, defer: false)
            window.title = "Cobra Tools Desktop — cliente não oficial"
            window.minSize = NSSize(width: 800, height: 560)
            window.contentView = view
            window.center()
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            goHome()
        } catch {
            let alert = NSAlert(error: error)
            alert.runModal()
            NSApp.terminate(nil)
        }
    }

    @objc private func goBack() { if web.canGoBack { web.goBack() } }
    @objc private func goHome() { web.load(URLRequest(url: homeURL)) }
    @objc private func reload() { web.reload() }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        guard allowed(action.request.url) else {
            status.stringValue = "Navegação externa bloqueada."
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        status.stringValue = webView.url?.host ?? "Habblet"
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        status.stringValue = "Falha de navegação: " + error.localizedDescription
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if allowed(navigationAction.request.url) { webView.load(navigationAction.request) }
        else { status.stringValue = "Janela externa bloqueada." }
        return nil
    }

    @available(macOS 12.0, *)
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(.deny)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

MainActor.assumeIsolated {
    let app = NSApplication.shared
    let delegate = GameWindow()
    app.setActivationPolicy(.regular)
    app.delegate = delegate
    withExtendedLifetime(delegate) { app.run() }
}
