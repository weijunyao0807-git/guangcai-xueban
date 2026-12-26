using System;
using System.IO;
using System.Collections.Generic;
using System.Linq;
internal static class SecurityChecks {
    static int count;
    static void Check(bool ok){if(!ok)throw new Exception("assert "+(count+1));count++;}
    static void Main(string[] args){
        Check(SchoolFailure.Message(500).Contains("繁忙"));Check(SchoolFailure.Message(503)!=null);Check(SchoolFailure.Message(429)!=null);
        foreach(int code in new[]{0,200,302,400,401,403,404})Check(SchoolFailure.Message(code)==null);
        var direct=SchoolPages.DIRECT;var gateway="https://sec.gdufe.edu.cn/webvpn/AAA=/BBB=/jsxsd/";
        Check(SchoolPages.Trusted(direct));Check(SchoolPages.Trusted(gateway));
        foreach(string u in new[]{"http://sec.gdufe.edu.cn/","https://sec.gdufe.edu.cn.evil.invalid/","https://sec.gdufe.edu.cn@evil.invalid/","https://evil@sec.gdufe.edu.cn/","https://sec.gdufe.edu.cn:444/","https://sec.gdufe.edu.cn\\@evil.invalid/"})Check(!SchoolPages.Trusted(u));
        Check(SchoolPages.Root(direct+"framework/main.jsp")==direct);Check(SchoolPages.Root(gateway+"kscj/cjcx_list")==gateway);
        Check(SchoolPages.Root(gateway+"xsxk/xklc_list")==null);Check(SchoolPages.Root("https://sec.gdufe.edu.cn/other/AAA=/BBB=/jsxsd/kscj/cjcx_list")==null);
        foreach(string step in SchoolPages.All)Check(SchoolPages.Root(SchoolPages.Route(gateway,step))==gateway);
        Check(SchoolPages.Entry(gateway));Check(!SchoolPages.Entry(gateway+"?service=invalid"));
        Check(SchoolPages.Dashboard("https://sec.gdufe.edu.cn/rump_frontend/#/home"));Check(!SchoolPages.Dashboard("https://sec.gdufe.edu.cn/rump_frontend/#/login"));
        string login="/webvpn/LjIwMy4yMTUuMTY1LjE2MQ==/LjE5Ni4yMTYuMTY1LjE1My4xNjMuMTUxLjIxMy4xNjYuMTk4LjE2NC45NC4xNjAuMTUxLjIxOS4xNTUuMTUxLjE0Ny4xNTAuMTQ4LjIxNy4xMDAuMTU2LjE2MQ==/authserver/login";
        string address="https://sec.gdufe.edu.cn:443"+login+"?service=https%3A%2F%2Fsec.gdufe.edu.cn%2Frump_frontend%2FloginFromCas%2F";
        Check(SchoolPages.PasswordPage(address));Check(!SchoolPages.PasswordPage(address+"#test"));Check(!SchoolPages.PasswordPage(address+"&evil=1"));Check(!SchoolPages.PasswordPage(address.Replace("loginFromCas","evil")));
        Check(!SchoolPages.PasswordPage(address.Replace("/webvpn/","/invalid/")));
        string trampoline="https://sec.gdufe.edu.cn/frontend_static/frontend/login/cas_login.html?url=";
        string encoded=Uri.EscapeDataString(address);
        Check(SchoolPages.CasTransitionTarget(trampoline+encoded)==address);
        Check(SchoolPages.CasTransitionTarget(trampoline+encoded+"&url="+encoded)==null);
        Check(SchoolPages.CasTransitionTarget(trampoline+encoded+"#test")==null);
        Check(SchoolPages.CasTransitionTarget(trampoline+Uri.EscapeDataString(address+"&x=1"))==null);
        Check(SchoolPages.CasTransitionTarget(trampoline+Uri.EscapeDataString("https://evil.invalid/"))==null);
        var q=new SyncPlan();var done=new HashSet<string>();
        Check(q.Next(done)=="progress");Check(q.CanSubmit);Check(q.Observed(done,"progress")=="wait");Check(!q.CanSubmit);
        done.Add("progress");Check(q.Observed(done,"")=="curriculum");done.Add("curriculum");Check(q.Observed(done,"")=="courses");
        Check(!q.Stable("same",1000));Check(!q.Stable("same",1100));Check(q.Stable("same",2000));
        done.UnionWith(SchoolPages.All);Check(q.Next(done)=="done");
        q=new SyncPlan();int steps=0;
        while(q.Next(new HashSet<string>())!="missing"){if(++steps>20)throw new Exception("unbounded");}
        Check(steps==17);
        var store=new RecordStore(Path.GetFullPath(args[0]));Check(store.Execute("[\"read\",false]")=="empty");Check(store.Execute("[\"save\",\"invalid\"]")=="error");
        string data="{\"plans\":[],\"grades\":[],\"courses\":[]}";Check(store.Execute(RecordStore.Json.Serialize(new[]{"save",data}))=="ok");Check(store.Execute("[\"read\",false]")=="data:"+data);
        Check(store.Execute("[\"save\",\"invalid\"]")=="error");Check(store.Execute("[\"read\",false]")=="data:"+data);Check(store.Execute("[\"wipe\",null]")=="ok");Check(store.Execute("[\"read\",false]")=="empty");
        store.SaveLogin("synthetic-user","synthetic-secret");Check(store.Login().SequenceEqual(new[]{"synthetic-user","synthetic-secret"}));Check(!File.ReadAllText(Path.Combine(args[0],"credential.dpapi")).Contains("synthetic-secret"));store.ForgetLogin();Check(store.Login()==null);
        store.RememberSession();Check(store.HasSession);store.ForgetSession();Check(!store.HasSession);
        Console.WriteLine("PASS "+count+" Windows security/store checks");
    }
}
