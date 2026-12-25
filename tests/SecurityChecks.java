package school.local.keban;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Arrays;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;

/** Functional checks on the real data envelope and URL rules. No user or school data. */
public final class SecurityChecks {
    static void check(boolean condition){if(!condition)throw new AssertionError();}
    static void mustReject(SecretKey key,byte[] data) throws Exception {
        try{RecordCipher.open(key,data);throw new AssertionError("invalid input accepted");}
        catch(GeneralSecurityException expected){}
    }
    static final class FakeSnapshot implements AcademicRecords.Snapshot {
        String value;
        boolean failSave, failLoad, failWipe, corruptSave;
        FakeSnapshot(String v){value=v;}
        public boolean exists(){return value!=null;}
        public String load()throws Exception{
            if(failLoad)throw new java.io.IOException("read");
            return value==null?"":value;
        }
        public void save(String v)throws Exception{
            if(failSave)throw new java.io.IOException("write");
            value=corruptSave?"corrupt":v;
        }
        public void wipe()throws Exception{
            if(failWipe)throw new java.io.IOException("wipe");
            value=null;
        }
    }
    static void academicMigration()throws Exception {
        FakeSnapshot plain=new FakeSnapshot(null),old=new FakeSnapshot("legacy");
        AcademicRecords data=new AcademicRecords(plain,old);
        check(data.read().equals("legacy:legacy"));
        check(!plain.exists()&&old.exists());
        plain.failSave=true;
        try{data.save("clean");throw new AssertionError("failed migration accepted");}
        catch(java.io.IOException expected){}
        check(old.exists()&&!plain.exists());
        plain.failSave=false;plain.corruptSave=true;
        try{data.save("clean");throw new AssertionError("unverified migration accepted");}
        catch(java.io.IOException expected){}
        check(old.exists());
        plain.failLoad=true;check(data.read().equals("legacy:legacy"));plain.failLoad=false;
        plain.value=null;plain.corruptSave=false;
        old.failWipe=true;
        try{data.save("clean");throw new AssertionError("cleanup error suppressed");}
        catch(java.io.IOException expected){}
        check(plain.exists()&&old.exists()&&data.read().equals("legacy:clean"));
        old.failWipe=false;data.save("clean");
        check(!old.exists()&&data.read().equals("data:clean"));
        data.save("new");check(data.read().equals("data:new"));
        data.wipe();check(!plain.exists()&&!old.exists()&&data.read().equals("empty"));
        old.value="corrupt";old.failLoad=true;
        try{data.read();throw new AssertionError("legacy read error suppressed");}
        catch(java.io.IOException expected){}
        check(old.exists()&&!plain.exists());
        System.out.println("PASS: private academic snapshot migration preserves legacy until verified, then clears both on logout");
    }
    public static void main(String[] args) throws Exception {
        if(args.length==1&&"public-login".equals(args[0])){
            String link=new java.io.BufferedReader(new java.io.InputStreamReader(System.in,StandardCharsets.UTF_8)).readLine();
            check(SchoolPages.passwordPage(link));
            check(SchoolPages.passwordPage(link.replace(":443/","/")));
            check(!SchoolPages.passwordPage(link+"&unexpected=true"));
            check(!SchoolPages.passwordPage(link+"#next"));
            check(!SchoolPages.passwordPage(link.replace("/authserver/login","/authserver/verify")));
            check(!SchoolPages.passwordPage(link.replaceFirst("/webvpn/","/webvpn/x")));
            check(!SchoolPages.passwordPage(link.replace("https://sec.","https://different.")));
            check(!SchoolPages.passwordPage(link.replace("service=","service=x")));
            String transition=SchoolPages.VPN+"frontend_static/frontend/login/cas_login.html?url="+java.net.URLEncoder.encode(link,"UTF-8");
            check(link.equals(SchoolPages.casTransitionTarget(transition)));
            System.out.println("PASS: public CAS page matched; altered proxy, host, service, fragment and challenge refused");
            return;
        }
        academicMigration();
        check(DownloadRange.total("bytes 100-499/500",100,400,1000)==500);
        check(DownloadRange.percent(50,100)==50&&DownloadRange.percent(100,100)==99);
        check(DownloadRange.strongETag("\"test\"")&&!DownloadRange.strongETag("W/\"weak\""));
        for(String malformed:new String[]{"bytes 0-499/500","bytes 100-500/500","bytes 100-499/*","bytes 100-499/1001"}){
            try{DownloadRange.total(malformed,100,400,1000);throw new AssertionError("unsafe range accepted");}
            catch(java.io.IOException expected){}
        }
        System.out.println("PASS: download range validation and progress");
        KeyGenerator k=KeyGenerator.getInstance("AES");
        k.init(256);
        SecretKey key=k.generateKey();
        byte[] raw="{\"courses\":[\"模拟课程\"],\"plans\":[],\"grades\":[]}".getBytes(StandardCharsets.UTF_8);
        byte[] a=RecordCipher.seal(key,raw),b=RecordCipher.seal(key,raw);
        check(!Arrays.equals(a,b));
        check(Arrays.equals(RecordCipher.open(key,a),raw));
        check(Arrays.equals(RecordCipher.open(key,b),raw));
        mustReject(k.generateKey(),a);
        mustReject(key,Arrays.copyOf(a,5));
        b[b.length-1]^=1;
        mustReject(key,b);
        String direct="https://jwxt.gdufe.edu.cn/jsxsd/";
        String gateway="https://sec.gdufe.edu.cn/webvpn/AAA=/BBB=/jsxsd/";
        for(String s:new String[]{direct,gateway,"https://authserver.gdufe.edu.cn/authserver/login","https://sec.gdufe.edu.cn:443/"}){
            check(SchoolPages.trusted(s));check(!SchoolPages.readable(s));
        }
        for(String s:new String[]{"http://jwxt.gdufe.edu.cn/","http://sec.gdufe.edu.cn/","https://site.invalid/","https://example.org@jwxt.gdufe.edu.cn/",
                "https://jwxt.gdufe.edu.cn:9999/","file:///example","https://sec.gdufe.edu.cn.example.org/","https://gdufe.edu.cn/","https://unlisted.gdufe.edu.cn/"}){
            check(!SchoolPages.trusted(s));check(!SchoolPages.readable(s));
        }
        for(String s:new String[]{direct,gateway,null,"https://sec.gdufe.edu.cn/webvpn/A/B/authserver/login?service=https://sec.gdufe.edu.cn/",
            "https://authserver.gdufe.edu.cn/authserver/login","https://sec.gdufe.edu.cn/authserver/login?service=invalid"})check(!SchoolPages.passwordPage(s));
        String realLogin="/webvpn/LjIwMy4yMTUuMTY1LjE2MQ==/LjE5Ni4yMTYuMTY1LjE1My4xNjMuMTUxLjIxMy4xNjYuMTk4LjE2NC45NC4xNjAuMTUxLjIxOS4xNTUuMTUxLjE0Ny4xNTAuMTQ4LjIxNy4xMDAuMTU2LjE2MQ==/authserver/login";
        String realService="service=https%3A%2F%2Fsec.gdufe.edu.cn%2Frump_frontend%2FloginFromCas%2F";
        check(SchoolPages.passwordPage("https://sec.gdufe.edu.cn:443"+realLogin+"?"+realService));
        check(!SchoolPages.passwordPage("https://sec.gdufe.edu.cn:443"+realLogin+"?service=https%3A%2F%2Fexample.org%2F"));
        String cas="https://sec.gdufe.edu.cn:443"+realLogin+"?"+realService;
        String transition="https://sec.gdufe.edu.cn/frontend_static/frontend/login/cas_login.html?url=";
        String encoded=java.net.URLEncoder.encode(cas,"UTF-8");
        check(SchoolPages.casTransition(transition+encoded));
        check(cas.equals(SchoolPages.casTransitionTarget(transition+encoded)));
        check(SchoolPages.casTransitionTarget(transition)==null);
        check(SchoolPages.casTransitionTarget(transition+encoded+"&url="+encoded)==null);
        check(SchoolPages.casTransitionTarget(transition+encoded+"#foo")==null);
        check(SchoolPages.casTransitionTarget(transition+java.net.URLEncoder.encode(cas+"&service=https://example.org","UTF-8"))==null);
        check(SchoolPages.casTransitionTarget(transition+java.net.URLEncoder.encode("https://example.org/authserver/login","UTF-8"))==null);
        check(SchoolPages.casTransitionTarget(transition.replace("sec.gdufe.edu.cn","example.org")+encoded)==null);
        check(SchoolPages.casTransitionTarget(transition.replace("cas_login.html","other.html")+encoded)==null);
        System.out.println("PASS: public CAS trampoline only accepts the pinned school login destination");
        for(String base:new String[]{direct,gateway}){
            check((base+"framework/main.jsp").equals(SchoolPages.center(base+"framework/main.jsp?ticket=synthetic")));
            check((base+"framework/xsMain.jsp").equals(SchoolPages.center(base+"framework/xsMain.jsp#test")));
            check(SchoolPages.center(base+"kscj/cjcx_query")==null);
            check(SchoolPages.center(base)==null);
            for(String path:new String[]{"framework/main.jsp","pyfa/xyjdcx","pyfa/pyfazd_query","xskb/xskb_list.do","jxzl/jxzl_query","kscj/cjcx_query","kscj/cjcx_list?filter=1"}){
                check(SchoolPages.readable(base+path));
            }
            for(String path:new String[]{"authserver/login","profile","xsxk/xklc_list","kscj/cjcx_list/tail","home/../kscj/cjcx_list","?q=/jsxsd/kscj/cjcx_list"}){
                check(!SchoolPages.readable(base+path));
            }
        }
        check(!SchoolPages.readable("https://sec.gdufe.edu.cn/other/worker/abc/xyz/jsxsd/kscj/cjcx_query"));
        check(SchoolPages.dashboard("https://sec.gdufe.edu.cn/rump_frontend/#/home"));
        check(SchoolPages.dashboard("https://sec.gdufe.edu.cn/rump_frontend/nav/"));
        check(SchoolPages.dashboard("https://sec.gdufe.edu.cn/rump_frontend/loginFromCas/"));
        check(SchoolPages.dashboard("https://sec.gdufe.edu.cn/rump_frontend/#/resource/all"));
        check(!SchoolPages.dashboard("https://sec.gdufe.edu.cn/rump_frontend/login"));
        check(!SchoolPages.dashboard("https://sec.gdufe.edu.cn/rump_frontend/#/login"));
        check(!SchoolPages.dashboard("https://sec.gdufe.edu.cn/authserver/"));
        check(!SchoolPages.entry(gateway+"?service=test"));
        for(String base:new String[]{direct,gateway}){
            check(SchoolPages.entry(base));
            check(SchoolPages.entry(base+"framework/xsMain.jsp"));
            check(SchoolPages.readable(base+"framework/xsMain.jsp"));
            check(SchoolPages.academicRoot(base+"framework/xsMain.jsp").equals(base));
            check(!SchoolPages.readable(base+"xsxk/xklc_list"));
            check(SchoolPages.isCurrent(base,"exams",base+"xsks/xsksap_list"));
            check(!SchoolPages.readable(base));
            String root=SchoolPages.academicRoot(base+"framework/main.jsp?example=1");
            check(root.equals(base));
            check(SchoolPages.route(root,"enroll")==null);
            check(SchoolPages.isCurrent(root,"grades",base+"kscj/cjcx_list"));
            check(!SchoolPages.isCurrent(root,"courses",base+"pyfa/xyjdcx"));
            check(!SchoolPages.isCurrent(root,"grades",base+"framework/main.jsp"));
            check(SchoolPages.route("https://example.org/jsxsd/","courses")==null);
            SyncQueue queue=new SyncQueue();
            java.util.Set<String> have=new java.util.HashSet<>();
            String next=queue.observed(have,"");
            for(String step:SyncQueue.STEPS){
                check(next.equals(step));
                check(SchoolPages.readable(SchoolPages.route(root,next)));
                if(step.equals("progress")||step.equals("grades")){
                    check(queue.canSubmit());
                    check(queue.observed(have,step).equals(SyncQueue.WAIT));
                    check(!queue.canSubmit());
                    check(queue.observed(have,"").equals(SyncQueue.WAIT));
                }
                have.add(step);
                next=queue.observed(have,"");
            }
            for(String step:SyncQueue.EXTRA){
                check(next.equals(step));
                check(SchoolPages.readable(SchoolPages.route(root,next)));
                if(!step.equals("alerts"))have.add(step);
                next=queue.advance(have);
            }
            check(SyncQueue.coreCount(have)==5);
            check(next.equals(SyncQueue.DONE));
        }
        SyncQueue batch=new SyncQueue();
        java.util.Set<String> have=new java.util.HashSet<>();
        check(batch.advance(have).equals("progress"));
        have.add("progress");
        check(batch.observed(have,"").equals("curriculum"));
        // Simulate a slow query and one unavailable section. Do not repeat successful reads.
        for(int i=0;i<6;i++)check(batch.observed(have,"").equals(SyncQueue.WAIT));
        check(batch.observed(have,"").equals("courses"));
        have.add("courses");check(batch.observed(have,"").equals("calendar"));
        have.add("calendar");check(batch.observed(have,"").equals("grades"));
        have.add("grades");check(batch.observed(have,"").equals("curriculum"));
        for(String extra:SyncQueue.EXTRA)check(batch.advance(have).equals(extra));
        check(batch.advance(have).equals(SyncQueue.MISSING));
        batch.retryMissing();check(batch.advance(have).equals("curriculum"));
        have.add("curriculum");check(batch.observed(have,"").equals(SyncQueue.DONE));
        SyncQueue stable=new SyncQueue();
        java.util.Set<String> done=new java.util.HashSet<>(Arrays.asList("progress","curriculum"));
        check(stable.advance(done).equals("courses"));
        check(!stable.stableTimetable("partial",0));
        check(!stable.stableTimetable("complete",480));
        check(stable.stableTimetable("complete",960));
        check(stable.observed(done,"courses").equals(SyncQueue.WAIT));
        check(!stable.stableTimetable("previous week",1000));
        check(!stable.stableTimetable("previous week",1480));
        check(!stable.stableTimetable("all weeks",1960));
        check(!stable.stableTimetable("all weeks",2440));
        check(stable.stableTimetable("all weeks",2920));
        stable.discardTimetable();check(!stable.stableTimetable("all weeks",3950));
        System.out.println("PASS: timetable waits for stable data before and after filter changes");
        System.out.println("PASS: 5 core and 7 supplementary reads, delayed results, single submit, partial retry, two origins");
        System.out.println("PASS: record round-trip, distinct writes, invalid records rejected, school host and academic route restrictions");
    }
}
