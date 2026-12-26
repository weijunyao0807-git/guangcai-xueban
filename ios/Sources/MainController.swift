import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = MainController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}

final class LocalAssets: NSObject, WKURLSchemeHandler {
    static let page = URL(string: "keban-viewer://local/index.html")!
    static let types = ["index.html":"text/html", "app.js":"application/javascript", "core.js":"application/javascript",
        "style.css":"text/css", "campus.png":"image/png", "icon.svg":"image/svg+xml"]
    static func resource(_ name: String) -> URL? {
        Bundle.main.resourceURL?.appendingPathComponent("Viewer").appendingPathComponent(name)
    }
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.scheme == "keban-viewer", url.host == "local",
              url.query == nil, url.fragment == nil, url.user == nil, url.password == nil, url.port == nil,
              task.request.httpMethod == "GET", let mime = Self.types[String(url.path.dropFirst())],
              let file = Self.resource(String(url.path.dropFirst())), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.resourceUnavailable)); return
        }
        task.didReceive(URLResponse(url: url, mimeType: mime, expectedContentLength: data.count,
                                    textEncodingName: mime.hasPrefix("image/") ? nil : "utf-8"))
        task.didReceive(data); task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class MainController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var viewer: WKWebView!
    private var store: PrivateStore?
    private let assets = LocalAssets()
    private var portal: WKWebView?
    private var panel: UIView?
    private var statusLabel: UILabel?
    private var progress: UIProgressView?
    private var ready = false
    private var hidden = false
    private var waitingForVerification = false
    private var usingVPN = true
    private var root: String?
    private var plan = SyncPlan()
    private var parts: [String: Any] = [:]
    private var scans = 0
    private var dashboardChecks = 0
    private var attemptedLogin = false
    private var busy = false
    private var generation = 0
    private var timer: DispatchWorkItem?
    private var navigationWatchdog: DispatchWorkItem?
    private var activeNavigation: WKNavigation?
    private var casTransitionSince: Date?
    private var casFallbackTried = false
    private var lastHaptic = Date.distantPast
    private var lastAuto = Date.distantPast
    private var reader = "", gateway = "", loginScript = ""
    private var clearing = false
    private var queuedAutoVPN: Bool?
    private var privacyCover: UIView?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.953, green: 0.957, blue: 0.973, alpha: 1)
        store = try? PrivateStore()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.setURLSchemeHandler(assets, forURLScheme: "keban-viewer")
        config.userContentController.add(self, name: "kebanCommand")
        viewer = WKWebView(frame: .zero, configuration: config)
        viewer.navigationDelegate = self; viewer.uiDelegate = self
        viewer.isOpaque = false; viewer.backgroundColor = view.backgroundColor
        viewer.scrollView.contentInsetAdjustmentBehavior = .never
        viewer.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(viewer)
        NSLayoutConstraint.activate([
            viewer.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            viewer.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            viewer.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            viewer.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
        func script(_ name: String) -> String {
            guard let url = LocalAssets.resource(name) else { return "" }
            return (try? String(contentsOf: url, encoding: .utf8)) ?? ""
        }
        reader = "const read = (function(options){'use strict';\n" + script("core.js") + "\n" + script("reader.js") + "\nreturn readAcademicPage(createKebanCore(),options);}); return read(options);"
        gateway = script("gateway.js")
        loginScript = script("login-ios.js")
        viewer.load(URLRequest(url: LocalAssets.page))
        NotificationCenter.default.addObserver(self, selector: #selector(resume), name: UIApplication.didBecomeActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(background), name: UIApplication.willResignActiveNotification, object: nil)
    }
    @objc private func resume() {
        privacyCover?.removeFromSuperview(); privacyCover = nil
        if let vpn = queuedAutoVPN {
            queuedAutoVPN = nil
            if ready, portal == nil, CredentialStore.get() != nil, Date().timeIntervalSince(lastAuto) >= 600 {
                openSync(vpn: vpn, automatically: true)
            }
        }
        if ready { viewer.evaluateJavaScript("window.__kebanResume && window.__kebanResume()") { _,_ in } }
        if portal != nil { schedule(0.25) }
    }
    @objc private func background() {
        if hidden { closePortal(); verification(false) }
        if privacyCover == nil {
            let cover = UIView(frame: view.bounds)
            cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            cover.backgroundColor = .systemBackground
            let title = UILabel(); title.text = "广财学伴"; title.font = .preferredFont(forTextStyle: .title1)
            title.translatesAutoresizingMaskIntoConstraints = false; cover.addSubview(title)
            NSLayoutConstraint.activate([title.centerXAnchor.constraint(equalTo:cover.centerXAnchor), title.centerYAnchor.constraint(equalTo:cover.centerYAnchor)])
            view.addSubview(cover); privacyCover = cover
        }
    }
    private func notice(_ text: String) {
        guard ready else { return }
        viewer.callAsyncJavaScript("window.__kebanNativeNotice(message)", arguments: ["message":text], in: nil, in: .page) { _ in }
    }
    private func verification(_ needed: Bool) {
        waitingForVerification = needed
        if ready { viewer.callAsyncJavaScript("window.__kebanVerificationRequired(needed)", arguments: ["needed":needed], in: nil, in: .page) { _ in } }
    }
    private func nativeAlert(_ title: String, _ detail: String) {
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: title, message: detail, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "好", style: .default)); present(alert, animated: true)
    }
    private func viewerFrame(_ frame: WKFrameInfo) -> Bool {
        frame.isMainFrame && frame.request.url == LocalAssets.page && viewer.url == LocalAssets.page
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
                 defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        guard webView === viewer, viewerFrame(frame), prompt == "keban.vault",
              (!clearing || defaultText?.contains("\"wipe\"") == true),
              let raw = defaultText, raw.utf8.count <= 2_100_000, let data = raw.data(using: .utf8),
              let args = try? JSONSerialization.jsonObject(with: data) as? [Any], args.count == 2,
              let op = args[0] as? String, let store else { completionHandler(nil); return }
        do {
            switch op {
            case "read": completionHandler(try store.read())
            case "save":
                guard let payload = args[1] as? String else { completionHandler("error"); return }
                try store.save(payload); completionHandler("ok")
            case "wipe": try store.wipe(); completionHandler("ok")
            case "haptic":
                guard ready, let kind = args[1] as? String, ["selection", "confirm"].contains(kind) else { completionHandler("error"); return }
                let now = Date()
                if UIApplication.shared.applicationState == .active && now.timeIntervalSince(lastHaptic) >= 0.09 && (portal == nil || hidden) {
                    lastHaptic = now
                    if kind == "confirm" { UINotificationFeedbackGenerator().notificationOccurred(.success) }
                    else { UISelectionFeedbackGenerator().selectionChanged() }
                }
                completionHandler("ok")
            case "ready": ready = true; completionHandler("ok")
            default: completionHandler("error")
            }
        } catch { completionHandler("error") }
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "kebanCommand", message.webView === viewer, viewerFrame(message.frameInfo),
              ready, !clearing, let cmd = message.body as? String else { return }
        switch cmd {
        case "web-auto", "direct-auto": openSync(vpn: cmd == "web-auto", automatically: false)
        case "auto-web", "auto-direct":
            if Date().timeIntervalSince(lastAuto) >= 600, portal == nil, CredentialStore.get() != nil {
                if UIApplication.shared.applicationState == .active { openSync(vpn: cmd == "auto-web", automatically: true) }
                else { queuedAutoVPN = cmd == "auto-web" }
            }
        case "verify-login":
            if portal != nil { revealPortal(); verification(false); schedule(0.2) }
            else { openSync(vpn: usingVPN, automatically: false) }
        case "login-setup": credentialSetup()
        case "logout", "forget-login": clearSession()
        case "guide":
            if let url = URL(string:"https://xxb.gdufe.edu.cn/2023/0918/c11504a195544/page.htm") { UIApplication.shared.open(url) }
        case "second-progress", "second-transcript":
            // Open a fixed browser URL only on an explicit user tap; no HTTP inside the school WKWebView.
            let address = cmd == "second-progress" ? "http://2ketang.gdufe.edu.cn/#/pages/my/credit/progress" : "http://2ketang.gdufe.edu.cn/#/pages/my/transcript/index"
            if let url = URL(string: address) {
                UIApplication.shared.open(url, options: [:]) { [weak self] ok in
                    if !ok { self?.notice("请在系统浏览器打开学校第二课堂。") }
                }
            }
        case "check-update": nativeAlert("版本 2.0.1", "iOS 版使用已签名的 IPA 安装和续签；请从广财学伴项目获取新版，不会下载 APK。")
        default: break
        }
    }
    private func credentialSetup() {
        guard portal == nil, presentedViewController == nil else { return }
        let alert = UIAlertController(title: "自动登录账号", message: "可选：账号和密码仅保存于本机 iOS 钥匙串，只交给已确认的校方登录表单。验证码由本人完成。", preferredStyle: .alert)
        alert.addTextField { field in field.placeholder = "学号"; field.textContentType = .username; field.autocorrectionType = .no; field.autocapitalizationType = .none; field.isSecureTextEntry = true }
        alert.addTextField { field in field.placeholder = "统一身份认证密码"; field.textContentType = .password; field.isSecureTextEntry = true }
        alert.addAction(UIAlertAction(title: "取消", style: .cancel))
        alert.addAction(UIAlertAction(title: "移除已保存账号", style: .destructive) { [weak self] _ in self?.clearSession() })
        alert.addAction(UIAlertAction(title: "保存并登录", style: .default) { [weak self, weak alert] _ in
            guard let self, let fields = alert?.textFields, fields.count == 2 else { return }
            let value = SchoolCredential(account: (fields[0].text ?? "").trimmingCharacters(in: .whitespacesAndNewlines), password: fields[1].text ?? "")
            fields[0].text = nil; fields[1].text = nil
            do {
                try CredentialStore.set(value)
                self.viewer.evaluateJavaScript("window.__kebanEnableAutoSync()") { _,_ in }
                self.openSync(vpn: true, automatically: false)
            } catch { self.notice("未能保存登录信息，请核对账号密码后重试。") }
        })
        present(alert, animated: true)
    }
    private func clearSession() {
        closePortal(); clearing = true; queuedAutoVPN = nil
        let clearedCredential: Bool
        do { try CredentialStore.clear(); clearedCredential = true } catch { clearedCredential = false }
        let dataStore = WKWebsiteDataStore.default()
        dataStore.removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast) { [weak self] in
            self?.clearing = false; self?.verification(false)
            self?.notice(clearedCredential ? "已清除校方登录状态及保存账号。" : "已清除校方会话，但钥匙串清除失败，请重试。")
        }
    }


    private func openSync(vpn: Bool, automatically: Bool) {
        guard !clearing, store != nil else { return }
        if portal != nil {
            if automatically { return }
            if hidden { revealPortal(); verification(false); schedule(0.1); return }
            closePortal()
        }
        lastAuto = Date()
        usingVPN = vpn; hidden = automatically; waitingForVerification = false
        root = nil; plan = SyncPlan(); parts = [:]; scans = 0; dashboardChecks = 0; attemptedLogin = false; busy = false
        casTransitionSince = nil; casFallbackTried = false
        generation += 1
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self; web.uiDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false
        let container = UIView()
        container.backgroundColor = .systemBackground
        container.translatesAutoresizingMaskIntoConstraints = false
        let label = UILabel(); label.text = "正在连接学校…"; label.font = .preferredFont(forTextStyle: .subheadline); label.textColor = .secondaryLabel
        label.numberOfLines = 2
        let close = UIButton(type: .system); close.setTitle("返回", for: .normal); close.addTarget(self, action: #selector(cancelSync), for: .touchUpInside)
        let switcher = UIButton(type: .system); switcher.setTitle("换入口", for: .normal); switcher.addTarget(self, action: #selector(switchEntry), for: .touchUpInside)
        let bar = UIStackView(arrangedSubviews: [close, label, switcher]); bar.axis = .horizontal; bar.spacing = 12; bar.alignment = .center
        close.setContentHuggingPriority(.required, for: .horizontal); switcher.setContentHuggingPriority(.required, for: .horizontal)
        let meter = UIProgressView(progressViewStyle: .default)
        let stack = UIStackView(arrangedSubviews: [bar, meter, web]); stack.axis = .vertical; stack.spacing = 6; stack.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(stack); view.addSubview(container)
        NSLayoutConstraint.activate([
            container.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            container.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            container.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            container.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            stack.topAnchor.constraint(equalTo: container.topAnchor, constant: 8),
            stack.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 12),
            stack.trailingAnchor.constraint(equalTo: container.trailingAnchor, constant: -12),
            stack.bottomAnchor.constraint(equalTo: container.bottomAnchor),
            bar.heightAnchor.constraint(greaterThanOrEqualToConstant: 44)
        ])
        panel = container; portal = web; statusLabel = label; progress = meter
        if hidden { view.sendSubviewToBack(container) }
        web.load(URLRequest(url: usingVPN ? SchoolPages.vpn : SchoolPages.direct))
        schedule(1.5)
    }
    @objc private func cancelSync() { closePortal(); verification(false); notice("已取消同步，原记录未改动。") }
    @objc private func switchEntry() { let vpn = !usingVPN; closePortal(); openSync(vpn: vpn, automatically: false) }
    private func revealPortal() {
        hidden = false
        if let panel { view.bringSubviewToFront(panel) }
    }
    private func closePortal() {
        timer?.cancel(); timer = nil; generation += 1; busy = false
        navigationWatchdog?.cancel(); navigationWatchdog = nil; activeNavigation = nil
        casTransitionSince = nil; casFallbackTried = false
        portal?.stopLoading(); portal?.navigationDelegate = nil; portal?.uiDelegate = nil
        panel?.removeFromSuperview(); portal = nil; panel = nil; statusLabel = nil; progress = nil
        root = nil; parts = [:]; plan = SyncPlan(); hidden = false
    }
    private func schedule(_ seconds: Double) {
        timer?.cancel()
        let token = generation
        let work = DispatchWorkItem { [weak self] in
            guard let self, self.generation == token else { return }
            self.scan()
        }
        timer = work
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: work)
    }
    private func pauseForVerification() {
        if hidden { verification(true) }
        statusLabel?.text = "请在校方页面完成登录或验证码。"
        // Avoid repeated credential submissions. Keep the document available for the user's next tap.
        if !hidden { schedule(1.5) }
    }
    private func fail(_ message: String) {
        let wasHidden = hidden; closePortal(); verification(false)
        if wasHidden { notice(message) } else { nativeAlert("同步未完成", message) }
    }
    private func scan() {
        guard let web = portal, let url = web.url, SchoolPages.trusted(url), !busy, !web.isLoading,
              UIApplication.shared.applicationState == .active, !(hidden && waitingForVerification) else { return }
        let token = generation
        if SchoolPages.casTransition(url) {
            let now = Date()
            if casTransitionSince == nil { casTransitionSince = now }
            let elapsed = now.timeIntervalSince(casTransitionSince ?? now)
            if elapsed >= 15 { fail("统一身份认证连接超时，请切换入口或稍后重试。原记录已保留。"); return }
            if !casFallbackTried && elapsed >= 2, let target = SchoolPages.casTransitionTarget(url) {
                casFallbackTried = true
                web.load(URLRequest(url: target))
                return
            }
            schedule(0.5); return
        }
        casTransitionSince = nil
        if let academic = SchoolPages.root(url) {
            if root != academic {
                root = academic; parts = [:]; plan = SyncPlan(); scans = 0
            }
            scans += 1
            if scans > 145 { fail("同步超时，原记录未改动。请重新同步。"); return }
            let visited = Array(parts.keys)
            let term = (parts["courses"] as? [String: Any])?["term"] as? String ?? ""
            let opts: [String: Any] = ["visited":visited, "target":plan.target, "allowQuery":plan.canSubmit, "term":term]
            busy = true
            web.callAsyncJavaScript(reader, arguments: ["options":opts], in: nil, in: .defaultClient) { [weak self, weak web] result in
                guard let self, let web, self.portal === web, self.generation == token else { return }
                self.busy = false
                guard url == web.url else {
                    if self.plan.canSubmit { let target = self.plan.target; _ = self.plan.observed(Set(self.parts.keys), query: target) }
                    self.schedule(0.4); return
                }
                guard case .success(let payload) = result, let info = payload as? [String:Any] else {
                    let next = self.plan.advance(Set(self.parts.keys)); self.proceed(next); return
                }
                if info["login"] as? Bool == true { self.root = nil; self.parts = [:]; self.plan = SyncPlan(); self.pauseForVerification(); return }
                var segment = info["parts"] as? [String:Any] ?? [:]
                if self.plan.target.isEmpty { segment.removeValue(forKey: "courses"); segment.removeValue(forKey: "calendar") }
                if self.plan.target == "courses" {
                    let sample = segment["courses"].flatMap { try? JSONSerialization.data(withJSONObject: $0, options: [.sortedKeys]) }
                    if !self.plan.stableTimetable(sample) { segment.removeValue(forKey:"courses") }
                }
                for key in SyncPlan.all where self.parts[key] == nil {
                    if let value = segment[key], !(value is NSNull) { self.parts[key] = value }
                }
                self.progress?.setProgress(Float(self.parts.count) / Float(SyncPlan.all.count), animated: true)
                self.statusLabel?.text = "已读取 \(self.parts.count) 项，正在同步…"
                let next = self.plan.observed(Set(self.parts.keys), query: info["query"] as? String ?? "")
                self.proceed(next)
            }
            return
        }
        if root != nil { root = nil; parts = [:]; plan = SyncPlan() }
        if SchoolPages.dashboard(url) && dashboardChecks < 12 {
            dashboardChecks += 1; busy = true
            web.evaluateJavaScript(gateway) { [weak self, weak web] value, _ in
                guard let self, let web, self.portal === web, self.generation == token else { return }
                self.busy = false
                guard web.url == url else { self.schedule(0.25); return }
                if let value = value as? String, let destination = URL(string: value), SchoolPages.entry(destination) {
                    web.load(URLRequest(url: destination)); self.schedule(1.5)
                } else if self.dashboardChecks < 12 { self.schedule(1) }
                else { self.pauseForVerification() }
            }
            return
        }
        if SchoolPages.passwordPage(url), !attemptedLogin, let saved = CredentialStore.get() {
            attemptedLogin = true; busy = true
            web.callAsyncJavaScript(loginScript, arguments: ["expected":url.absoluteString, "account":saved.account, "password":saved.password],
                                    in: nil, in: .defaultClient) { [weak self, weak web] result in
                guard let self, let web, self.portal === web, self.generation == token else { return }
                self.busy = false
                if url != web.url { self.schedule(0.5); return }
                if case .success(let value) = result, value as? String == "submitted" { self.schedule(2) }
                else { self.pauseForVerification() }
            }
            return
        }
        pauseForVerification()
    }
    private func proceed(_ next: String) {
        guard let web = portal else { return }
        if next == "wait" { schedule(0.48); return }
        if next == "done" || next == "missing" {
            // The viewer may reconcile incomplete data only after explicit review.
            if next == "missing" && (hidden || parts["courses"] == nil || parts["calendar"] == nil) {
                fail("核心数据未完整读取，原记录已保留。"); return
            }
            guard let data = try? JSONSerialization.data(withJSONObject: parts),
                  data.count <= 1_800_000, let payload = String(data: data, encoding: .utf8) else {
                fail("同步内容未通过检查，原记录已保留。"); return
            }
            let wasHidden = hidden, vpn = usingVPN
            closePortal(); verification(false)
            viewer.callAsyncJavaScript("window.receiveSchool(payload, vpn, hidden)", arguments: ["payload":payload,"vpn":vpn,"hidden":wasHidden], in: nil, in: .page) { [weak self] result in
                if case .failure = result { self?.notice("同步内容未通过检查，原记录已保留。") }
            }
            return
        }
        guard let root, let url = SchoolPages.route(root, next) else { fail("未确认教务入口，原记录已保留。"); return }
        web.load(URLRequest(url: url)); schedule(1.6)
    }


    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = navigationAction.request.url
        if webView === viewer {
            decisionHandler(url == LocalAssets.page && navigationAction.targetFrame?.isMainFrame == true ? .allow : .cancel)
            return
        }
        guard webView === portal, SchoolPages.trusted(url) else { decisionHandler(.cancel); return }
        if navigationAction.targetFrame == nil {
            decisionHandler(.cancel); webView.load(navigationAction.request); return
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if webView === viewer { decisionHandler(navigationResponse.response.url == LocalAssets.page ? .allow : .cancel); return }
        decisionHandler(webView === portal && SchoolPages.trusted(navigationResponse.response.url) && navigationResponse.canShowMIMEType ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        if webView === portal {
            if busy && plan.canSubmit { let target = plan.target; _ = plan.observed(Set(parts.keys), query: target) }
            timer?.cancel()
            navigationWatchdog?.cancel()
            activeNavigation = navigation
            let token = generation
            let work = DispatchWorkItem { [weak self, weak webView] in
                guard let self, let webView, self.portal === webView, self.generation == token,
                      self.activeNavigation === navigation else { return }
                self.fail("学校页面连接超时，原记录已保留。请切换入口或稍后重试。")
            }
            navigationWatchdog = work
            DispatchQueue.main.asyncAfter(deadline: .now() + 35, execute: work)
        }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if webView === portal {
            guard activeNavigation === navigation else { return }
            navigationWatchdog?.cancel(); navigationWatchdog = nil; activeNavigation = nil
            busy = false
            if hidden && waitingForVerification && SchoolPages.root(webView.url) != nil { verification(false) }
            schedule(0.35)
        } else if webView === viewer && ProcessInfo.processInfo.arguments.contains("--ci-smoke-test") {
            webView.evaluateJavaScript("document.querySelector('#screen').innerText") { [weak self] value, _ in
                if self?.ready == true, let content = value as? String, content.contains("广财学伴"), content.contains("登录并同步全部"), !content.contains("无法安全读取") {
                    let output = FileManager.default.temporaryDirectory.appendingPathComponent("ios-smoke-ok.txt")
                    try? Data("viewer-vault-welcome-ok".utf8).write(to: output, options: .atomic)
                }
            }
        }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if webView === portal && activeNavigation === navigation {
            navigationWatchdog?.cancel(); navigationWatchdog = nil; activeNavigation = nil
            busy = false
            if (error as NSError).code != NSURLErrorCancelled { fail("学校连接失败，原记录未改动。") }
            else { schedule(0.35) }
        }
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        self.webView(webView, didFail: navigation, withError: error)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if webView === portal { fail("校方页面已退出，请重新同步。") }
        else if webView === viewer { ready = false; viewer.load(URLRequest(url: LocalAssets.page)) }
    }
    // Never override certificate checks. School pages have no native bridge.
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard webView === portal, !hidden, SchoolPages.trusted(frame.request.url), presentedViewController == nil else { completionHandler(); return }
        let alert = UIAlertController(title: "校方页面提示", message: String(message.prefix(500)), preferredStyle: .alert)
        alert.addAction(UIAlertAction(title:"好", style: .default) { _ in completionHandler() }); present(alert, animated:true)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard webView === portal, !hidden, SchoolPages.trusted(frame.request.url), presentedViewController == nil else { completionHandler(false); return }
        let alert = UIAlertController(title: "校方页面确认", message: String(message.prefix(500)), preferredStyle: .alert)
        alert.addAction(UIAlertAction(title:"取消", style:.cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title:"确认", style:.default) { _ in completionHandler(true) }); present(alert, animated:true)
    }
}
