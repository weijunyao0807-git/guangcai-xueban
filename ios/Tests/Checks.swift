import Foundation
@main
struct Checks {
    static func main() {
        func url(_ s: String) -> URL { URL(string:s)! }
        let root = "https://jwxt.gdufe.edu.cn/jsxsd/"
        assert(SchoolPages.root(url(root+"framework/main.jsp")) == root)
        assert(SchoolPages.root(url("https://sec.gdufe.edu.cn/webvpn/https/abc/jsxsd/kscj/cjcx_list")) != nil)
        assert(SchoolPages.root(url(root+"xk/select")) == nil)
        assert(!SchoolPages.trusted(url("http://jwxt.gdufe.edu.cn/jsxsd/")))
        assert(!SchoolPages.trusted(url("https://jwxt.gdufe.edu.cn.evil.example/jsxsd/")))
        assert(!SchoolPages.trusted(url("https://any@jwxt.gdufe.edu.cn/jsxsd/")))
        assert(!SchoolPages.trusted(url("https://jwxt.gdufe.edu.cn:444/jsxsd/")))
        assert(!SchoolPages.entry(url("https://sec.gdufe.edu.cn/webvpn/a/b/jsxsd/?q=1")))
        assert(!SchoolPages.passwordPage(url("https://sec.gdufe.edu.cn/authserver/login?service=https%3A%2F%2Fevil.example")))
        assert(SchoolPages.route(root,"grades")?.absoluteString == root+"kscj/cjcx_query")
        let login = "https://sec.gdufe.edu.cn:443/webvpn/LjIwMy4yMTUuMTY1LjE2MQ==/LjE5Ni4yMTYuMTY1LjE1My4xNjMuMTUxLjIxMy4xNjYuMTk4LjE2NC45NC4xNjAuMTUxLjIxOS4xNTUuMTUxLjE0Ny4xNTAuMTQ4LjIxNy4xMDAuMTU2LjE2MQ==/authserver/login?service=https%3A%2F%2Fsec.gdufe.edu.cn%2Frump_frontend%2FloginFromCas%2F"
        let transition = "https://sec.gdufe.edu.cn/frontend_static/frontend/login/cas_login.html?url="
        let encoded = "https%3A%2F%2Fsec.gdufe.edu.cn%3A443%2Fwebvpn%2FLjIwMy4yMTUuMTY1LjE2MQ%3D%3D%2FLjE5Ni4yMTYuMTY1LjE1My4xNjMuMTUxLjIxMy4xNjYuMTk4LjE2NC45NC4xNjAuMTUxLjIxOS4xNTUuMTUxLjE0Ny4xNTAuMTQ4LjIxNy4xMDAuMTU2LjE2MQ%3D%3D%2Fauthserver%2Flogin%3Fservice%3Dhttps%253A%252F%252Fsec.gdufe.edu.cn%252Frump_frontend%252FloginFromCas%252F"
        assert(SchoolPages.passwordPage(url(login)))
        assert(SchoolPages.casTransitionTarget(url(transition+encoded))?.absoluteString == login)
        assert(SchoolPages.casTransitionTarget(url(transition+encoded+"&url="+encoded)) == nil)
        assert(SchoolPages.casTransitionTarget(url(transition+encoded+"#test")) == nil)
        assert(SchoolPages.casTransitionTarget(url(transition+"https%3A%2F%2Fevil.invalid")) == nil)
        assert(!SchoolPages.passwordPage(url(login+"&x=1")))
        var plan = SyncPlan()
        var collected = Set<String>()
        for s in SyncPlan.all {
            assert(plan.advance(collected) == s)
            collected.insert(s)
        }
        assert(plan.advance(collected) == "done")
        var plan2 = SyncPlan()
        assert(plan2.advance([]) == "progress")
        assert(plan2.canSubmit)
        assert(plan2.observed([],query:"progress") == "wait")
        assert(!plan2.canSubmit)
        for _ in 0..<11 { assert(plan2.observed([],query:"") == "wait") }
        assert(plan2.observed([],query:"") == "curriculum")
        print("School origin, route, query and two-pass queue checks passed")
    }
}
