using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

internal static class SchoolPages {
    internal const string VPN="https://sec.gdufe.edu.cn/", DIRECT="https://jwxt.gdufe.edu.cn/jsxsd/";
    internal static readonly string[] Core={"progress","curriculum","courses","calendar","grades"};
    internal static readonly string[] Extra={"exams","certs","alerts","recognition","replacement","notices","messages"};
    internal static readonly string[] All=Core.Concat(Extra).ToArray();
    private static readonly Dictionary<string,string> Paths=new Dictionary<string,string>{
        {"progress","pyfa/xyjdcx"},{"curriculum","pyfa/pyfazd_query"},{"courses","xskb/xskb_list.do"},
        {"calendar","jxzl/jxzl_query"},{"grades","kscj/cjcx_query"},{"exams","xsks/xsksap_query"},
        {"certs","kscj/djkscj_list"},{"alerts","xsxj/xsyjxx.do"},{"recognition","kscj/cjrd_list"},
        {"replacement","kscj/kctd_list"},{"notices","ggly/ysgg_query"},{"messages","ggly/ysly_query"}
    };
    internal static bool Trusted(string value) {
        Uri u;
        return value!=null && !value.Contains("\\") && Uri.TryCreate(value,UriKind.Absolute,out u)
            && u.Scheme=="https" && u.Port==443 && u.UserInfo=="" &&
            (u.Host=="jwxt.gdufe.edu.cn"||u.Host=="sec.gdufe.edu.cn"||u.Host=="authserver.gdufe.edu.cn");
    }
    private static bool Prefix(Uri u,string pre) {
        return u.Host=="jwxt.gdufe.edu.cn"?pre=="":u.Host=="sec.gdufe.edu.cn" &&
            Regex.IsMatch(pre,@"^/webvpn/[a-zA-Z0-9_=+\-]+/[a-zA-Z0-9_=+\-]+$");
    }
    internal static string Root(string value) {
        if(!Trusted(value))return null;
        var u=new Uri(value); string p=u.AbsolutePath; int i=p.IndexOf("/jsxsd/",StringComparison.Ordinal);
        if(i<0 || !Prefix(u,p.Substring(0,i)))return null;
        var rel=p.Substring(i+7);
        if(!Paths.Values.Contains(rel)&&rel!="framework/main.jsp"&&rel!="framework/xsMain.jsp"&&rel!="kscj/cjcx_list"&&rel!="xsks/xsksap_list")return null;
        return "https://"+u.Host+p.Substring(0,i)+"/jsxsd/";
    }
    internal static string Route(string root,string step) {
        string rel;
        if(root==null || !Paths.TryGetValue(step,out rel))return null;
        var result=root+rel;
        return Root(result)==root?result:null;
    }
    internal static bool Dashboard(string value) {
        if(!Trusted(value))return false;
        var u=new Uri(value);
        return u.Host=="sec.gdufe.edu.cn" && u.Query=="" &&
            (u.Fragment==""||(u.Fragment.StartsWith("#/")&&u.Fragment.Length<=121&&!Regex.IsMatch(u.Fragment,"login|logout|authserver",RegexOptions.IgnoreCase))) &&
            Regex.IsMatch(u.AbsolutePath,@"^(?:/|/rump_frontend(?:/(?:index\.html|home|main|portal|nav|loginFromCas)?)?/?)$");
    }
    internal static bool PasswordPage(string value) {
        if(!Trusted(value))return false;
        var u=new Uri(value);
        if(u.Host!="sec.gdufe.edu.cn"||u.Fragment!=""||!u.Query.StartsWith("?service=")||u.Query.Contains("&")||!u.AbsolutePath.EndsWith("/authserver/login"))return false;
        string parameter=u.Query.Substring(9).Split('&')[0];
        string service=Uri.UnescapeDataString(parameter); if(service.EndsWith("/"))service=service.Substring(0,service.Length-1);
        byte[] digest;
        using(var sha=System.Security.Cryptography.SHA256.Create())digest=sha.ComputeHash(System.Text.Encoding.UTF8.GetBytes(u.AbsolutePath));
        string hash=BitConverter.ToString(digest).Replace("-","").ToLowerInvariant();
        return hash=="26f1b310147ce6896b5e2a5ca7a0861d4f29c4bf2a69e02b1a4d8c9bb40fb642"
            &&service=="https://sec.gdufe.edu.cn/rump_frontend/loginFromCas";
    }

    internal static bool CasTransition(string value) {
        if(!Trusted(value))return false;
        var u=new Uri(value);
        return u.Host=="sec.gdufe.edu.cn"&&u.AbsolutePath=="/frontend_static/frontend/login/cas_login.html";
    }
    internal static string CasTransitionTarget(string value) {
        if(!CasTransition(value))return null;
        var u=new Uri(value);
        if(u.Fragment!=""||!u.Query.StartsWith("?url=",StringComparison.Ordinal)||u.Query.Contains("&"))return null;
        try {
            string destination=Uri.UnescapeDataString(u.Query.Substring(5));
            return PasswordPage(destination)?destination:null;
        }catch{return null;}
    }

    internal static bool Entry(string value) {
        if(!Trusted(value))return false;
        var u=new Uri(value); int i=u.AbsolutePath.IndexOf("/jsxsd",StringComparison.Ordinal);
        return u.Host=="sec.gdufe.edu.cn"&&i>=0&&Prefix(u,u.AbsolutePath.Substring(0,i))&&u.Query==""&&u.Fragment==""&&
            Regex.IsMatch(u.AbsolutePath.Substring(i),@"^/jsxsd(?:/|/framework/(?:main|xsMain)\.jsp)?$");
    }
}
internal sealed class SyncPlan {
    readonly Dictionary<string,int> visits=new Dictionary<string,int>();
    int extraIndex=0,polls=0;
    bool submitted=false;
    string candidate=null;
    long firstSeen;
    internal string Target {get; private set;}
    internal bool CanSubmit {get{return !submitted && !String.IsNullOrEmpty(Target);}}
    internal SyncPlan(){Target="";}
    internal string Next(HashSet<string> collected) {
        Target="";polls=0;submitted=false;candidate=null;
        for(int pass=0;pass<2;pass++)foreach(string k in SchoolPages.Core) {
            int n;visits.TryGetValue(k,out n);
            if(n==pass&&!collected.Contains(k)){visits[k]=n+1;Target=k;return k;}
        }
        while(extraIndex<SchoolPages.Extra.Length) {
            string k=SchoolPages.Extra[extraIndex++];
            if(!collected.Contains(k)){Target=k;return k;}
        }
        return SchoolPages.Core.All(collected.Contains)?"done":"missing";
    }
    internal bool Stable(string sample,long now) {
        if(Target!="courses")return true;
        if(sample==null || sample!=candidate){candidate=sample;firstSeen=now;return false;}
        return now-firstSeen>=(submitted?850:380);
    }
    internal string Observed(HashSet<string> collected,string query) {
        if(CanSubmit && Target==query){submitted=true;polls=0;return "wait";}
        if(Target!=""&&!collected.Contains(Target)) {
            polls++;if(polls<=(submitted?11:SchoolPages.Extra.Contains(Target)?1:6))return "wait";
        }
        return Next(collected);
    }
}
