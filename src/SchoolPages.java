package school.local.keban;

import java.net.URI;
import java.util.Locale;
import java.util.regex.Pattern;

/** WebVPN proxies more than the student system. Accept only named academic routes for reading. */
final class SchoolPages {
    static final String DIRECT="https://jwxt.gdufe.edu.cn/jsxsd/";
    static final String VPN="https://sec.gdufe.edu.cn/";
    private static final Pattern ROUTE=Pattern.compile(
        "/jsxsd/(?:framework/(?:main|xsMain)\\.jsp|pyfa/(?:xyjdcx|pyfazd_query)|xskb/xskb_list\\.do|jxzl/jxzl_query|kscj/(?:cjcx_(?:query|list)|djkscj_list|cjrd_list|kctd_list)|xsks/xsksap_(?:query|list)|xsxj/xsyjxx\\.do|ggly/(?:ysgg|ysly)_query)");
    private static final Pattern PROXY=Pattern.compile("/webvpn/[a-zA-Z0-9_=+\\-]+/[a-zA-Z0-9_=+\\-]+");
    static boolean trusted(String value){
        if(value==null||value.indexOf('\\')>=0)return false;
        try{
            URI u=new URI(value);
            if(!"https".equalsIgnoreCase(u.getScheme())||u.getHost()==null||u.getRawUserInfo()!=null)return false;
            String h=u.getHost().toLowerCase(Locale.ROOT), a=u.getRawAuthority().toLowerCase(Locale.ROOT);
            if(!a.equals(h)&&!a.equals(h+":443"))return false;
            return h.equals("jwxt.gdufe.edu.cn")||h.equals("sec.gdufe.edu.cn")||h.equals("authserver.gdufe.edu.cn");
        }catch(Exception e){return false;}
    }
    private static boolean validPrefix(URI u,String prefix){
        return "jwxt.gdufe.edu.cn".equalsIgnoreCase(u.getHost())?prefix.isEmpty():
            "sec.gdufe.edu.cn".equalsIgnoreCase(u.getHost())&&PROXY.matcher(prefix).matches();
    }
    static boolean readable(String value){return academicRoot(value)!=null;}
    static String academicRoot(String value){
        if(!trusted(value))return null;
        URI u=URI.create(value);
        String path=u.getRawPath();
        int start=path.indexOf("/jsxsd/");
        if(start<0||!ROUTE.matcher(path.substring(start)).matches()||!validPrefix(u,path.substring(0,start)))return null;
        return "https://"+u.getHost().toLowerCase(Locale.ROOT)+path.substring(0,start)+"/jsxsd/";
    }
    // The public WebVPN CAS path is shared with other proxied sites at the same origin.
    // Pin the path and the decoded service independently. No student or redirect data is stored.
    private static String digest(String s){
        try{
            byte[] bytes=java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder out=new StringBuilder();
            for(byte b:bytes)out.append(Integer.toHexString(256+(b&255)).substring(1));
            return out.toString();
        }catch(java.security.NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    static boolean passwordPage(String value){
        if(!trusted(value))return false;
        URI u=URI.create(value);
        String raw=u.getRawQuery();
        if(!"sec.gdufe.edu.cn".equals(u.getHost())||u.getRawFragment()!=null||raw==null||
           !raw.startsWith("service=")||raw.indexOf('&')>=0||!u.getRawPath().endsWith("/authserver/login"))return false;
        String service;
        try{service=java.net.URLDecoder.decode(raw.substring(8),"UTF-8");}
        catch(Exception e){return false;}
        if(service.endsWith("/"))service=service.substring(0,service.length()-1);
        return digest(u.getRawPath()).equals("26f1b310147ce6896b5e2a5ca7a0861d4f29c4bf2a69e02b1a4d8c9bb40fb642")&&
               "https://sec.gdufe.edu.cn/rump_frontend/loginFromCas".equals(service)&&
               digest(service).equals("b558845812defeadd07b2b8fe5fd105be7dd5eb7e02ff55a7d62d3c87416e83a");
    }
    // Public WebVPN trampoline page only. Follow its official CAS link if its JavaScript click stalls.
    // Never synthesize a login URL, follow arbitrary redirects, or bypass the actual authentication page.
    static boolean casTransition(String value){
        if(!trusted(value))return false;
        URI u=URI.create(value);
        return "sec.gdufe.edu.cn".equalsIgnoreCase(u.getHost())&&
            "/frontend_static/frontend/login/cas_login.html".equals(u.getRawPath());
    }
    static String casTransitionTarget(String value){
        if(!casTransition(value))return null;
        URI u=URI.create(value);
        String raw=u.getRawQuery();
        if(u.getRawFragment()!=null||raw==null||!raw.startsWith("url=")||raw.indexOf('&')>=0)return null;
        try{
            String destination=java.net.URLDecoder.decode(raw.substring(4),"UTF-8");
            if(!passwordPage(destination))return null;
            // Only the published CAS service parameter. No additional or duplicate query parameters.
            if(URI.create(destination).getRawQuery().indexOf('&')>=0)return null;
            return destination;
        }catch(Exception e){return null;}
    }
    static String center(String url){
        String root=academicRoot(url);
        if(root==null)return null;
        String path=URI.create(url).getRawPath();
        if(path.endsWith("/framework/xsMain.jsp"))return root+"framework/xsMain.jsp";
        if(path.endsWith("/framework/main.jsp"))return root+"framework/main.jsp";
        return null;
    }
    // Only on the WebVPN resource dashboard. Never inspect the CAS or MFA pages.
    static boolean dashboard(String value){
        if(!trusted(value))return false;
        URI u=URI.create(value);
        if(!"sec.gdufe.edu.cn".equalsIgnoreCase(u.getHost())||u.getRawQuery()!=null||u.getRawUserInfo()!=null)return false;
        String path=u.getRawPath(),hash=u.getRawFragment();
        if(hash!=null&&(hash.length()>120||(!hash.isEmpty()&&!hash.startsWith("/"))||
            hash.toLowerCase(Locale.ROOT).matches(".*(?:login|logout|authserver).*")))return false;
        return path.matches("/|/rump_frontend(?:/(?:index\\.html|home|main|portal|nav|loginFromCas)?)?/?");
    }
    static boolean entry(String value){
        if(!trusted(value))return false;
        URI u=URI.create(value);
        String p=u.getRawPath();
        int i=p.indexOf("/jsxsd");
        return i>=0&&validPrefix(u,p.substring(0,i))&&p.substring(i).matches("/jsxsd(?:/|/framework/(?:main|xsMain)\\.jsp)?")
            &&u.getRawQuery()==null&&u.getRawFragment()==null;
    }
    static boolean isCurrent(String root,String step,String url){
        if(root==null||!root.equals(academicRoot(url))||step.isEmpty())return false;
        String path=URI.create(url).getRawPath();
        String expected=route(root,step);
        return expected!=null&&(path.equals(URI.create(expected).getRawPath())||
            ("grades".equals(step)&&path.endsWith("/jsxsd/kscj/cjcx_list"))||
            ("exams".equals(step)&&path.endsWith("/jsxsd/xsks/xsksap_list")));
    }
    static String route(String root,String step){
        String rel;
        switch(step){
            case "progress":rel="pyfa/xyjdcx";break;
            case "curriculum":rel="pyfa/pyfazd_query";break;
            case "courses":rel="xskb/xskb_list.do";break;
            case "calendar":rel="jxzl/jxzl_query";break;
            case "grades":rel="kscj/cjcx_query";break;
            case "exams":rel="xsks/xsksap_query";break;
            case "certs":rel="kscj/djkscj_list";break;
            case "alerts":rel="xsxj/xsyjxx.do";break;
            case "recognition":rel="kscj/cjrd_list";break;
            case "replacement":rel="kscj/kctd_list";break;
            case "notices":rel="ggly/ysgg_query";break;
            case "messages":rel="ggly/ysly_query";break;
            default:return null;
        }
        String next=root+rel;
        return root!=null&&root.equals(academicRoot(next))?next:null;
    }
}
