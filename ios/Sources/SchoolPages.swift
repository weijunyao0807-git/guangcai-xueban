import Foundation
import CryptoKit

enum SchoolPages {
    static let vpn = URL(string: "https://sec.gdufe.edu.cn/")!
    static let direct = URL(string: "https://jwxt.gdufe.edu.cn/jsxsd/")!
    static let hosts: Set<String> = ["jwxt.gdufe.edu.cn", "sec.gdufe.edu.cn", "authserver.gdufe.edu.cn"]
    static let paths = [
        "progress": "pyfa/xyjdcx", "curriculum": "pyfa/pyfazd_query", "courses": "xskb/xskb_list.do",
        "calendar": "jxzl/jxzl_query", "grades": "kscj/cjcx_query", "exams": "xsks/xsksap_query",
        "certs": "kscj/djkscj_list", "alerts": "xsxj/xsyjxx.do", "recognition": "kscj/cjrd_list",
        "replacement": "kscj/kctd_list", "notices": "ggly/ysgg_query", "messages": "ggly/ysly_query"
    ]
    static let readPaths = Set(paths.values).union(["framework/main.jsp", "framework/xsMain.jsp", "kscj/cjcx_list", "xsks/xsksap_list"])
    static func matches(_ value: String, _ pattern: String) -> Bool {
        value.range(of: pattern, options: .regularExpression) != nil
    }
    static func trusted(_ url: URL?) -> Bool {
        guard let url, !url.absoluteString.contains("\\"), let c = URLComponents(url: url, resolvingAgainstBaseURL: false),
              c.scheme?.lowercased() == "https", let host = c.host?.lowercased(), hosts.contains(host),
              c.user == nil, c.password == nil, c.port == nil || c.port == 443 else { return false }
        return true
    }
    static func root(_ url: URL?) -> String? {
        guard trusted(url), let url, let c = URLComponents(url: url, resolvingAgainstBaseURL: false),
              let h = c.host?.lowercased(), let split = c.percentEncodedPath.range(of: "/jsxsd/") else { return nil }
        let prefix = String(c.percentEncodedPath[..<split.lowerBound])
        let rel = String(c.percentEncodedPath[split.upperBound...])
        guard readPaths.contains(rel) else { return nil }
        guard (h == "jwxt.gdufe.edu.cn" && prefix.isEmpty) ||
            (h == "sec.gdufe.edu.cn" && matches(prefix, "^/webvpn/[a-zA-Z0-9_=+\\-]+/[a-zA-Z0-9_=+\\-]+$")) else { return nil }
        return "https://" + h + prefix + "/jsxsd/"
    }
    static func route(_ root: String, _ step: String) -> URL? {
        guard let path = paths[step], let url = URL(string: root + path), self.root(url) == root else { return nil }
        return url
    }
    static func dashboard(_ url: URL) -> Bool {
        guard trusted(url), let c = URLComponents(url: url, resolvingAgainstBaseURL: false),
              c.host?.lowercased() == "sec.gdufe.edu.cn", c.query == nil else { return false }
        if let f = c.fragment, f.count > 120 || (!f.isEmpty && !f.hasPrefix("/")) || matches(f.lowercased(), "login|logout|authserver") { return false }
        return matches(c.percentEncodedPath, "^/$|^/rump_frontend(?:/(?:index\\.html|home|main|portal|nav|loginFromCas)?)?/?$")
    }
    static func entry(_ url: URL) -> Bool {
        guard trusted(url), let c = URLComponents(url: url, resolvingAgainstBaseURL: false),
              c.host?.lowercased() == "sec.gdufe.edu.cn", c.query == nil, c.fragment == nil else { return false }
        return matches(c.percentEncodedPath, "^/webvpn/[a-zA-Z0-9_=+\\-]+/[a-zA-Z0-9_=+\\-]+/jsxsd(?:/|/framework/(?:main|xsMain)\\.jsp)?$")
    }
    static func casTransition(_ url: URL) -> Bool {
        guard trusted(url), let c = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return false }
        return c.host?.lowercased() == "sec.gdufe.edu.cn" && c.percentEncodedPath == "/frontend_static/frontend/login/cas_login.html"
    }
    static func casTransitionTarget(_ url: URL) -> URL? {
        guard casTransition(url), let c = URLComponents(url: url, resolvingAgainstBaseURL: false),
              c.fragment == nil, let raw = c.percentEncodedQuery, raw.hasPrefix("url="), !raw.contains("&"),
              let decoded = String(raw.dropFirst(4)).removingPercentEncoding, let destination = URL(string: decoded),
              passwordPage(destination) else { return nil }
        return destination
    }
    static func passwordPage(_ url: URL) -> Bool {
        guard trusted(url), let c = URLComponents(url: url, resolvingAgainstBaseURL: false),
              c.host == "sec.gdufe.edu.cn", c.fragment == nil,
              c.percentEncodedQuery?.hasPrefix("service=") == true,
              c.percentEncodedQuery?.contains("&") == false, c.queryItems?.count == 1,
              c.percentEncodedPath.hasSuffix("/authserver/login"),
              let service = c.queryItems?.first, service.name == "service",
              let value = service.value else { return false }
        let normalized = value.hasSuffix("/") ? String(value.dropLast()) : value
        let digest = SHA256.hash(data: Data(c.percentEncodedPath.utf8)).map { String(format: "%02x", $0) }.joined()
        return digest == "26f1b310147ce6896b5e2a5ca7a0861d4f29c4bf2a69e02b1a4d8c9bb40fb642" &&
            normalized == "https://sec.gdufe.edu.cn/rump_frontend/loginFromCas"
    }
}

struct SyncPlan {
    static let core = ["progress", "curriculum", "courses", "calendar", "grades"]
    static let extra = ["exams", "certs", "alerts", "recognition", "replacement", "notices", "messages"]
    static let all = core + extra
    private var visits: [String: Int] = [:]
    private var extraIndex = 0
    private var polls = 0
    private var submitted = false
    private var candidate: Data?
    private var firstSeen = Date.distantPast
    private(set) var target = ""
    var canSubmit: Bool { !submitted && !target.isEmpty }
    mutating func stableTimetable(_ sample: Data?, now: Date = Date()) -> Bool {
        guard target == "courses" else { return true }
        guard let sample, sample == candidate else { candidate = sample; firstSeen = now; return false }
        return now.timeIntervalSince(firstSeen) >= (submitted ? 0.85 : 0.38)
    }
    mutating func observed(_ collected: Set<String>, query: String) -> String {
        if !query.isEmpty && !submitted && query == target { submitted = true; polls = 0; return "wait" }
        if !target.isEmpty && !collected.contains(target) {
            polls += 1
            if polls <= (submitted ? 11 : Self.extra.contains(target) ? 1 : 6) { return "wait" }
        }
        return advance(collected)
    }
    mutating func advance(_ collected: Set<String>) -> String {
        target = ""; polls = 0; submitted = false; candidate = nil
        for pass in 0..<2 {
            for step in Self.core where (visits[step] ?? 0) == pass && !collected.contains(step) {
                visits[step] = pass + 1; target = step; return target
            }
        }
        while extraIndex < Self.extra.count {
            let step = Self.extra[extraIndex]; extraIndex += 1
            if !collected.contains(step) { target = step; return target }
        }
        return Self.core.allSatisfy(collected.contains) ? "done" : "missing"
    }
}
