package school.local.keban;

import android.app.Activity;
import android.net.http.SslError;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

/** Local viewer and school browser have separate origins. Neither exposes a JavaScript interface. */
public final class MainActivity extends Activity {
    static final String BASE="https://keban.invalid/";
    static final String GUIDE="https://xxb.gdufe.edu.cn/2023/0918/c11504a195544/page.htm";
    static final String UPDATE_REPO="weijunyao0807-git/guangcai-xueban";
    static final String UPDATE_PAGE="https://github.com/"+UPDATE_REPO+"/releases/latest";
    static final String UPDATE_API="https://api.github.com/repos/"+UPDATE_REPO+"/releases/latest";
    static final String UPDATE_DOWNLOAD="https://github.com/"+UPDATE_REPO+"/releases/download/";
    static final long UPDATE_INTERVAL=10*60*1000L;
    static final long UPDATE_RETRY=5*60*1000L;
    static final String UPDATE_FILE="update.apk";
    static final int MATCH=-1, WRAP=-2, BLUE=0xff0675ef, INK=0xff1a2942, MUTED=0xff55657c;
    final Handler timer=new Handler(Looper.getMainLooper());
    SyncQueue plan=new SyncQueue();
    final Set<String> collected=new HashSet<>();
    String academicRoot,gateway;
    Vault accountVault,credentialVault;
    String savedAccount="",savedSecret="";
    int dashboardPolls,checks;
    boolean followedLink;
    ProgressBar total;
    final ExecutorService storage=Executors.newSingleThreadExecutor();
    FrameLayout root;
    AcademicRecords vault;
    LinearLayout shield;
    boolean sensitive, usingVPN, disposed, legacyHandled;
    int browserGeneration;
    long lastHaptic;
    LinearLayout overlay, failure, tools;
    WebView app, portal;
    static final String NOTE_SYNC="请点击页面中的「教务系统」，登录成功后自动同步。请勿向任何人转发登录链接或验证码。";
    static final String[][] TUTORIAL={
        {"1 / 4 · 找到入口","在上方学校页面找到「通用业务」一栏，点击「教务系统」。页面只有一个教务链接时，应用会自动帮你点开。"},
        {"2 / 4 · 完成登录","登录页会自动弹出学伴登录框：输入学号和密码，勾选「自动登录」后账号密码加密存在本机，下次同步会自动登录；验证码或二次验证按页面提示完成。"},
        {"3 / 4 · 自动同步","登录成功后不用再点任何东西，也不要关闭页面，应用会自动进入学业页面并读取课表、成绩、学分。开启自动登录与自动同步后，下次打开应用会自动完成这些步骤。"},
        {"4 / 4 · 查看结果","底部提示同步完成后即可查看。若认证卡住，点「换入口」；校外优先 WebVPN，校内可试校园网。若系统浏览器也打不开校方网页，稍后再试；旧课表仍可离线查看。"}
    };
    TextView status,host,go,reason,advice,failureAdvice;
    ProgressBar loading;
    boolean running, busy, failed;
    int epoch=0;
    JSONObject parts=new JSONObject();
    String reader,loginScript;
    FrameLayout stage,tutorial;
    TextView stageLabel,tutorialTitle,tutorialBody,tutorialPrev,tutorialNext;
    LinearLayout tutorialBar;
    int tutorialStep;
    LoginPanel login;
    boolean allowQuick,schoolReady,remembered,autoTried,showManualOnLogin,loginLoaded,pendingAuto,pendingAutoVPN;
    String lastCenter,sessionCenter;
    boolean resuming,hiddenSync,casFallbackTried;
    long casTransitionSince;
    volatile boolean updateBusy,updateManualAfter,viewerReady;
    volatile String updateUrl,pendingUpdate;
    boolean resumed,verificationPending,showUpdateAfterLookup;
    android.app.AlertDialog credentialDialog, platformAnnouncement;
    private static final String ANNOUNCEMENT_KEY="multiplatform-release-20261224";
    private static final String PROJECT_URL="https://github.com/"+UPDATE_REPO;

    final android.content.SharedPreferences.OnSharedPreferenceChangeListener downloadListener=(prefs,key)->{
        if("state".equals(key)||"progress".equals(key)||"message".equals(key))refreshDownload();
    };
    boolean awaitingInstall;
    private static final String SESSION="session-v15";
    int px(int dp){return Math.round(getResources().getDisplayMetrics().density*dp);}
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        UpdateDownloadService.cleanOld(this);
        UpdateDownloadService.prefs(this).registerOnSharedPreferenceChangeListener(downloadListener);
        // Screenshots reflect the masked on-screen UI. Keep app-switcher previews private.
        if(Build.VERSION.SDK_INT>=33)setRecentsScreenshotEnabled(false);
        WebView.setWebContentsDebuggingEnabled(false);
        ServiceWorkerWebSettings workers=ServiceWorkerController.getInstance().getServiceWorkerWebSettings();
        workers.setBlockNetworkLoads(true);workers.setAllowContentAccess(false);workers.setAllowFileAccess(false);
        vault=AcademicStore.open(this);
        accountVault=Vault.account(this);credentialVault=Vault.credential(this);
        loadLogin();
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        // Never restore a pre-upgrade login route.
        getSharedPreferences("school",MODE_PRIVATE).edit().remove("direct").apply();
        root=new FrameLayout(this);
        root.setBackgroundColor(0xfff3f4f8);
        setContentView(root);
        if(Build.VERSION.SDK_INT>=30)root.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets s=insets.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());
            v.setPadding(s.left,s.top,s.right,s.bottom);
            return android.view.WindowInsets.CONSUMED;
        });
        app=createView();
        app.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onJsPrompt(WebView v,String url,String message,String value,JsPromptResult answer){
                if(disposed||v!=app||!BASE.equals(v.getUrl())||!(BASE.equals(url)||BASE.equals(url+"/"))
                    ||!"keban.vault".equals(message)||(portal!=null&&!hiddenSync)||shield!=null){
                    answer.cancel();return true;
                }
                handleStore(value,answer);
                return true;
            }
        });
        // All viewer resources are served by the local-only allowlist below.
        app.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){
                String u=r.getUrl().toString();
                if(!disposed&&(portal==null||hiddenSync)&&shield==null&&r.isForMainFrame()&&u.startsWith(BASE+"cmd/")&&view==app&&BASE.equals(app.getUrl())){
                    String cmd=u.substring((BASE+"cmd/").length());
                    if("logout".equals(cmd))signOut();
                    else if("forget-login".equals(cmd)){
                        forgetSession();forgetLogin();clearBrowser(()->Toast.makeText(MainActivity.this,"已清除校方登录状态和保存的登录信息",Toast.LENGTH_SHORT).show());
                    }
                    else if("guide".equals(cmd))showGuide();
                    else if("second-progress".equals(cmd)||"second-transcript".equals(cmd))openSecondInBrowser("second-progress".equals(cmd));
                    else if("check-update".equals(cmd))checkUpdate(true);
                    else if("update-auto".equals(cmd))checkUpdate(false);
                    else if("update".equals(cmd))openUpdate();
                    else if("update-pause".equals(cmd))UpdateDownloadService.pause(MainActivity.this);
                    else if("login-setup".equals(cmd))showCredentialSetup(true);
                    else if("verify-login".equals(cmd))revealVerification();
                    else if(("web-auto".equals(cmd)||"direct-auto".equals(cmd))&&legacyHandled)manualSync(cmd.startsWith("web-"));
                    else if(("auto-web".equals(cmd)||"auto-direct".equals(cmd))&&legacyHandled)autoSync(cmd.startsWith("auto-web"));
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest r){
                if(!r.getUrl().toString().startsWith(BASE))return denied();
                String path=r.getUrl().getPath();
                if("/".equals(path))path="/index.html";
                String mime;
                switch(path){
                    case "/index.html":mime="text/html";break;
                    case "/style.css":mime="text/css";break;
                    case "/core.js":case "/app.js":mime="application/javascript";break;
                    case "/campus.png":mime="image/png";break;
                    case "/icon.svg":mime="image/svg+xml";break;
                    default:return denied();
                }
                try{
                    WebResourceResponse response=new WebResourceResponse(mime,mime.startsWith("image/")?null:"UTF-8",getAssets().open(path.substring(1)));
                    Map<String,String> headers=new HashMap<>();
                    headers.put("Content-Security-Policy","default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; worker-src 'none'; base-uri 'none'");
                    headers.put("Cache-Control","no-store");response.setResponseHeaders(headers);return response;
                }catch(IOException e){return denied();}
            }
        });
        root.addView(app,new FrameLayout.LayoutParams(MATCH,MATCH));
        gateway=asset("gateway.js");
        reader="(function(options){'use strict';\n"+asset("core.js")+"\n"+asset("reader.js")+"\nreturn readAcademicPage(createKebanCore(),options);})";
        loginScript=asset("login.js");
        remembered=getSharedPreferences("school",MODE_PRIVATE).getBoolean(SESSION,false);
        if(!remembered)clearBrowser(null);
        app.loadUrl(BASE);
    }
    private WebView createView(){
        WebView view=new WebView(this);
        WebSettings s=view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setGeolocationEnabled(false);s.setSavePassword(false);s.setSaveFormData(false);
        s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        view.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        if(Build.VERSION.SDK_INT>=29)view.setImportantForContentCapture(View.IMPORTANT_FOR_CONTENT_CAPTURE_NO_EXCLUDE_DESCENDANTS);
        view.setSaveEnabled(false);view.setFilterTouchesWhenObscured(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(view,false);
        view.setDownloadListener((url,user,disposition,mime,size)->{});
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        view.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        return view;
    }
    private String asset(String name){
        try(BufferedReader in=new BufferedReader(new InputStreamReader(getAssets().open(name),StandardCharsets.UTF_8))){
            StringBuilder s=new StringBuilder();String line;
            while((line=in.readLine())!=null)s.append(line).append('\n');
            return s.toString();
        }catch(IOException e){throw new IllegalStateException("Missing resource");}
    }
    static WebResourceResponse denied(){return new WebResourceResponse("text/plain","utf-8",403,"Forbidden",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
    private boolean trusted(Uri u){return u!=null&&SchoolPages.trusted(u.toString());}
    private boolean readable(Uri u){return u!=null&&SchoolPages.readable(u.toString());}
    // This channel exists only on the offline, allowlisted viewer at BASE. No school page gets it.
    private void handleStore(String value,JsPromptResult answer){
        try{
            if(value==null||value.length()>RecordCipher.LIMIT+256)throw new IOException("size");
            JSONArray args=new JSONArray(value);
            String operation=args.getString(0);
            if("haptic".equals(operation)){
                if(!viewerReady||args.length()!=2)throw new IOException("operation");
                String kind=args.getString(1);
                if(!"selection".equals(kind)&&!"confirm".equals(kind))throw new IOException("operation");
                long now=android.os.SystemClock.elapsedRealtime();
                if(resumed&&now-lastHaptic>=90&&app!=null){
                    lastHaptic=now;
                    int feedback="confirm".equals(kind)&&Build.VERSION.SDK_INT>=30?
                        android.view.HapticFeedbackConstants.CONFIRM:android.view.HapticFeedbackConstants.CLOCK_TICK;
                    app.performHapticFeedback(feedback);
                }
                answer.confirm("ok");return;
            }
            if("ready".equals(operation)){
                legacyHandled=true;
                if(!remembered)WebStorage.getInstance().deleteAllData();
                viewerReady=true;
                answer.confirm("ok");
                if(app!=null)app.post(()->{flushUpdate();refreshDownload();});
                return;
            }
            boolean read="read".equals(operation),wipe="wipe".equals(operation);
            if(!read&&!wipe&&!"save".equals(operation))throw new IOException("operation");
            if(wipe){forgetSession();forgetLogin();}
            final String payload=(!read&&!wipe)?args.getString(1):null;
            if(payload!=null&&(!payload.startsWith("{")||!payload.endsWith("}")))throw new IOException("record");
            storage.execute(()->{
                String status;
                try{
                    if(read){
                        status=vault.read();
                    }else{
                        if(wipe)vault.wipe();else vault.save(payload);
                        status="ok";
                    }
                }catch(Exception e){status="error";}
                final String result=status;
                runOnUiThread(()->{
                    if(disposed)return;
                    if("ok".equals(result))sensitive=!wipe;
                    answer.confirm(result);
                });
            });
        }catch(Exception e){answer.confirm("error");}
    }
    @Override protected void onResume(){
        super.onResume();
        resumed=true;
        showPlatformAnnouncement();
        if(getIntent()!=null&&getIntent().getBooleanExtra("showUpdateSheet",false)){showUpdateAfterLookup=true;getIntent().removeExtra("showUpdateSheet");}
        UpdateDownloadService.cleanOld(this);
        android.content.SharedPreferences savedDownload=UpdateDownloadService.prefs(this);
        if("downloading".equals(savedDownload.getString("state",""))&&!UpdateDownloadService.active&&
           UpdateDownloadService.validUrl(savedDownload.getString("url",""))){
            try{UpdateDownloadService.start(this,savedDownload.getString("url",""));}catch(Exception ignored){}
        }
        refreshDownload();
        // Returning from the "install unknown apps" setting continues installing the already verified package.
        if(!disposed&&awaitingInstall){
            awaitingInstall=false;
            java.io.File file=updateFile();
            boolean allowed=Build.VERSION.SDK_INT<26||getPackageManager().canRequestPackageInstalls();
            if(allowed&&file.isFile()&&file.length()>200000&&sameSigner(file.getAbsolutePath()))installUpdate(file);
            else if(!allowed)pushDownload("permission",100,"");
        }
        // WebView may not dispatch visibilitychange when returning to the app; let the viewer run its throttled auto sync check.
        if(!disposed&&app!=null)app.evaluateJavascript("window.__kebanResume&&window.__kebanResume()",null);
        // Public GitHub release lookup; opened app, returned to foreground or network restored. Never waits for school login.
        if(!disposed)checkUpdate(false);
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);}
    @Override protected void onStop(){
        // 离开应用时只清理未提交的快捷登录输入，不再用密码或指纹重新锁定应用。
        resumed=false;
        if(login!=null&&!hiddenSync)login.onBackground();
        super.onStop();
    }
    // Platform news is bundled, not fetched, and shown once per installation.
    // Store the version-independent notice key only after the actual dialog is shown.
    private void showPlatformAnnouncement(){
        android.content.SharedPreferences prefs=getSharedPreferences("announcements",MODE_PRIVATE);
        if(disposed||isFinishing()||platformAnnouncement!=null||prefs.getBoolean(ANNOUNCEMENT_KEY,false))return;
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(px(18),px(14),px(18),px(14));
        GradientDrawable bg=new GradientDrawable();bg.setColor(0xfff7f8fb);bg.setCornerRadius(px(24));panel.setBackground(bg);
        LinearLayout header=new LinearLayout(this);header.setGravity(Gravity.CENTER_VERTICAL);
        ImageView mark=new ImageView(this);mark.setImageResource(getResources().getIdentifier("logo","drawable",getPackageName()));
        mark.setContentDescription("广财学伴");header.addView(mark,new LinearLayout.LayoutParams(px(42),px(42)));
        TextView title=text("三端都来了！",20,INK);title.setGravity(Gravity.START);title.setTypeface(null,android.graphics.Typeface.BOLD);
        header.addView(title,new LinearLayout.LayoutParams(0,WRAP,1));
        TextView close=button("×",false,v->{if(platformAnnouncement!=null)platformAnnouncement.dismiss();});
        close.setTextSize(24);close.setContentDescription("关闭公告");header.addView(close,new LinearLayout.LayoutParams(px(44),px(44)));
        panel.addView(header,new LinearLayout.LayoutParams(MATCH,WRAP));
        TextView sub=text("广财学伴 · 更新公告 2.0.2",13,MUTED);sub.setGravity(Gravity.START);
        panel.addView(sub,new LinearLayout.LayoutParams(MATCH,WRAP));
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(false);scroll.setVerticalScrollBarEnabled(true);
        LinearLayout body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(0,px(8),0,px(8));scroll.addView(body);
        announcementParagraph(body,"大家好！现在除了安卓端，Windows 电脑端和 iPhone / iPad 端也已经打通并发布预览版啦。按自己的设备选对应安装包即可。");
        announcementCard(body,"🤖 Android · 2.0.4 正式版","Android 9 及以上。下载 APK 后直接安装，旧用户覆盖升级即可，不用卸载。",
            UPDATE_PAGE,PROJECT_URL+"/blob/main/docs/Android.md");
        announcementCard(body,"💻 Windows · 2.0.1 预览版","Windows 10/11 64 位。下载 ZIP，完整解压后双击 GuangcaiXueban.exe。需要 WebView2 运行环境。",
            PROJECT_URL+"/releases/tag/v2.0.1-windows-preview",PROJECT_URL+"/blob/main/docs/Windows.md");
        announcementCard(body,"🍎 iPhone / iPad · 2.0.1 预览版","iOS/iPadOS 16 及以上。IPA 不能直接在浏览器安装，需要按教程使用 AltStore Classic 和自己的 Apple ID 自签，免费签名一般需每 7 天刷新。尚需真实设备验证。",
            PROJECT_URL+"/releases/tag/v2.0.1-ios-preview",PROJECT_URL+"/blob/main/docs/iOS.md");
        announcementHeading(body,"🔄 下载后怎么同步？");
        announcementParagraph(body,"打开广财学伴，点击「登录并同步全部」，用自己的学校账号登录。校外优先使用 WebVPN，验证码等按学校页面提示操作。等待同步结束后即可查看课表、成绩和学业进度。各平台详细操作见上方教程。");
        announcementHeading(body,"💡 源码公开，欢迎一起改进");
        announcementParagraph(body,"项目源代码已在 GitHub 公开。欢迎大家借助 AI 阅读代码、提出新功能或修复问题，并通过 Issues 或 Pull Request 分享改进，共同把广财学伴做得更好。");
        body.addView(button("查看源码 · GitHub",true,v->openAnnouncementLink(PROJECT_URL)),new LinearLayout.LayoutParams(MATCH,WRAP));
        announcementHeading(body,"ℹ️ 关于广财学伴");
        announcementParagraph(body,"本软件是个人制作的非官方教务辅助工具，与广东财经大学官方无隶属关系。免费使用，不以盈利为目的。教务数据以学校官方系统为准；请勿公开账号、密码、验证码或个人成绩。");
        int viewport=Math.min(px(500),Math.max(px(140),getResources().getDisplayMetrics().heightPixels-px(220)));
        panel.addView(scroll,new LinearLayout.LayoutParams(MATCH,viewport));
        TextView foot=text("上下滑动查看完整公告 · 关闭后不再弹出",12,MUTED);foot.setGravity(Gravity.CENTER);
        panel.addView(foot,new LinearLayout.LayoutParams(MATCH,WRAP));
        android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this).setView(panel).create();
        platformAnnouncement=dialog;
        dialog.setCanceledOnTouchOutside(false);
        dialog.setOnDismissListener(d->{platformAnnouncement=null;});
        dialog.show();
        if(dialog.getWindow()!=null){
            dialog.getWindow().setBackgroundDrawableResource(android.R.color.transparent);
            int width=Math.min(px(470),getResources().getDisplayMetrics().widthPixels-px(28));
            dialog.getWindow().setLayout(width,WRAP);
        }
        prefs.edit().putBoolean(ANNOUNCEMENT_KEY,true).commit();
    }
    private void announcementHeading(LinearLayout body,String label){
        TextView h=text(label,16,INK);h.setGravity(Gravity.START);h.setTypeface(null,android.graphics.Typeface.BOLD);
        h.setPadding(px(4),px(14),px(4),px(4));body.addView(h,new LinearLayout.LayoutParams(MATCH,WRAP));
    }
    private void announcementParagraph(LinearLayout body,String label){
        TextView p=text(label,14,MUTED);p.setGravity(Gravity.START);p.setLineSpacing(px(3),1);
        p.setPadding(px(4),px(2),px(4),px(8));body.addView(p,new LinearLayout.LayoutParams(MATCH,WRAP));
    }
    private void announcementCard(LinearLayout body,String heading,String description,String download,String tutorialUrl){
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(px(12),px(10),px(12),px(10));
        GradientDrawable shape=new GradientDrawable();shape.setColor(Color.WHITE);shape.setCornerRadius(px(16));card.setBackground(shape);
        announcementHeading(card,heading);announcementParagraph(card,description);
        LinearLayout row=new LinearLayout(this);row.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams first=new LinearLayout.LayoutParams(0,WRAP,1);first.setMarginEnd(px(6));
        row.addView(button("下载页面",true,v->openAnnouncementLink(download)),first);
        row.addView(button("安装教程",false,v->openAnnouncementLink(tutorialUrl)),new LinearLayout.LayoutParams(0,WRAP,1));card.addView(row);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(MATCH,WRAP);lp.bottomMargin=px(10);body.addView(card,lp);
    }
    private void openAnnouncementLink(String projectLink){
        // Only explicit, bundled public project links; never load them in a school WebView.
        if(!Arrays.asList(PROJECT_URL,UPDATE_PAGE,PROJECT_URL+"/releases/tag/v2.0.1-windows-preview",PROJECT_URL+"/releases/tag/v2.0.1-ios-preview",PROJECT_URL+"/blob/main/docs/Android.md",PROJECT_URL+"/blob/main/docs/Windows.md",PROJECT_URL+"/blob/main/docs/iOS.md").contains(projectLink))return;
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(projectLink)));}
        catch(ActivityNotFoundException e){Toast.makeText(this,"请用浏览器打开 GitHub 仓库",Toast.LENGTH_LONG).show();}
    }
    private void showGuide(){
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(GUIDE)));}
        catch(ActivityNotFoundException e){Toast.makeText(this,"请用浏览器查看广财教务部的校外访问指南",Toast.LENGTH_LONG).show();}
    }
    private void openSecondInBrowser(boolean progress){
        // Fixed public addresses only. The external browser handles user authentication;
        // the school WebView HTTPS allowlist remains unchanged.
        String destination=progress?"http://2ketang.gdufe.edu.cn/#/pages/my/credit/progress":"http://2ketang.gdufe.edu.cn/#/pages/my/transcript/index";
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(destination)));}
        catch(ActivityNotFoundException e){Toast.makeText(this,"请在系统浏览器打开学校第二课堂。",Toast.LENGTH_LONG).show();}
    }
    private void openSchoolInBrowser(boolean vpn){
        // Only the public landing page goes to the browser; never export cookies,
        // credentials, a CAS service/ticket, or any current authentication URL.
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(vpn?SchoolPages.VPN:SchoolPages.DIRECT)));}
        catch(ActivityNotFoundException e){Toast.makeText(this,"请使用系统浏览器打开校方入口。",Toast.LENGTH_LONG).show();}
    }
    private static boolean updateUrlAllowed(String url){
        if(url==null||url.length()>500||!url.startsWith(UPDATE_DOWNLOAD)||!url.endsWith(".apk"))return false;
        for(char c:url.toCharArray())if(c<=0x20||c=='"'||c=='<'||c=='>'||c=='\\'||c=='`')return false;
        return !url.contains("..");
    }
    private static int[] versionParts(String value){
        if(value==null)return null;
        String s=value.trim();
        if(s.startsWith("v")||s.startsWith("V"))s=s.substring(1);
        String[] p=s.split("\\.",-1);
        if(p.length<2||p.length>3)return null;
        int[] out=new int[3];
        for(int i=0;i<p.length;i++){
            String n=p[i];
            if(n.isEmpty()||n.length()>6)return null;
            for(int j=0;j<n.length();j++)if(n.charAt(j)<'0'||n.charAt(j)>'9')return null;
            out[i]=Integer.parseInt(n);
        }
        return out;
    }
    private static int compareVersion(String left,String right){
        int[] a=versionParts(left),b=versionParts(right);
        if(a==null||b==null)return 0;
        for(int i=0;i<3;i++)if(a[i]!=b[i])return a[i]>b[i]?1:-1;
        return 0;
    }
    private String currentVersion(){
        try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}catch(Exception e){return "";}
    }
    private static String limited(String value,int max){
        if(value==null)return "";
        String s=value.trim();
        return s.length()>max?s.substring(0,max):s;
    }
    // Only a small public GitHub Release lookup leaves the device: no school cookies, account or academic data.
    private void checkUpdate(boolean manual){
        if(disposed)return;
        if(updateBusy){if(manual)updateManualAfter=true;return;}
        final String current=currentVersion();
        android.content.SharedPreferences prefs=getSharedPreferences("school",MODE_PRIVATE);
        if(!manual){
            long now=System.currentTimeMillis();
            boolean sameVersion=current.equals(prefs.getString("updateFor",""));
            // A freshly installed or upgraded build checks once right away instead of waiting for the timer.
            if(sameVersion){
                boolean cached=now-prefs.getLong("updateAt",0)<UPDATE_INTERVAL;
                // After a failed lookup wait before retrying; keep showing any confirmed newer release meanwhile.
                if(cached||now-prefs.getLong("updateTry",0)<UPDATE_RETRY){
                    // Re-show the last confirmed newer release without another network request.
                    String v=prefs.getString("updateVersion",""),u=prefs.getString("updateUrl",""),n=prefs.getString("updateNotes","");
                    if(compareVersion(v,current)>0&&app!=null){
                        if(updateUrlAllowed(u))updateUrl=u;else updateUrl=null;
                        try{
                            JSONObject info=new JSONObject();
                            info.put("ok",true);info.put("version",v);info.put("notes",n);info.put("url",u);info.put("manual",false);
                            pushUpdate(info.toString());
                        }catch(Exception ignored){}
                    }else updateUrl=null;
                    return;
                }
            }else{
                // Old cached result belongs to another installed build; drop it before the fresh lookup.
                updateUrl=null;
                prefs.edit().remove("updateVersion").remove("updateUrl").remove("updateNotes").apply();
            }
        }
        updateBusy=true;
        prefs.edit().putLong("updateTry",System.currentTimeMillis()).putString("updateFor",current).apply();
        new Thread(()->{
            JSONObject result=new JSONObject();
            try{
                HttpURLConnection c=(HttpURLConnection)new java.net.URL(UPDATE_API).openConnection();
                c.setConnectTimeout(7000);c.setReadTimeout(9000);c.setUseCaches(false);
                c.setInstanceFollowRedirects(false);
                c.setRequestProperty("Accept","application/vnd.github+json");
                c.setRequestProperty("User-Agent","guangcai-xueban");
                try{
                    int code=c.getResponseCode();
                    if(code==200){
                        java.io.ByteArrayOutputStream buf=new java.io.ByteArrayOutputStream();
                        try(java.io.InputStream in=c.getInputStream()){
                            byte[] b=new byte[4096];int n,total=0;
                            while((n=in.read(b))>0){
                                if(total+n>262144)throw new IOException("size");
                                buf.write(b,0,n);total+=n;
                            }
                        }
                        JSONObject rel=new JSONObject(new String(buf.toByteArray(),StandardCharsets.UTF_8));
                        String tag=rel.optString("tag_name","");
                        long checkedAt=System.currentTimeMillis();
                        if(compareVersion(tag,current)>0){
                            JSONArray assets=rel.optJSONArray("assets");
                            String url=null;
                            if(assets!=null)for(int i=0;i<assets.length()&&url==null;i++){
                                JSONObject a=assets.optJSONObject(i);if(a==null)continue;
                                String name=a.optString("name",""),u=a.optString("browser_download_url","");
                                if(name.endsWith(".apk")&&updateUrlAllowed(u))url=u;
                            }
                            if(url!=null){
                                String notes=limited(rel.optString("body",""),1500);
                                updateUrl=url;
                                result.put("version",tag);
                                result.put("url",url);
                                result.put("notes",notes);
                                prefs.edit().putLong("updateAt",checkedAt).putString("updateFor",current)
                                    .putString("updateVersion",tag).putString("updateUrl",url).putString("updateNotes",notes).apply();
                            }else{
                                // A newer tag exists but its APK asset is not uploaded yet.
                                updateUrl=null;
                                prefs.edit().putLong("updateAt",checkedAt).putString("updateFor",current)
                                    .remove("updateVersion").remove("updateUrl").remove("updateNotes").apply();
                                result.put("error","asset");
                            }
                        }else{
                            updateUrl=null;
                            prefs.edit().putLong("updateAt",checkedAt).putString("updateFor",current)
                                .remove("updateVersion").remove("updateUrl").remove("updateNotes").apply();
                        }
                        if(!result.has("error"))result.put("ok",true);
                    }else result.put("error","http");
                }finally{c.disconnect();}
            }catch(Exception e){try{result.put("error","network");}catch(Exception ignored){}}
            boolean show=manual;
            if(updateManualAfter){show=true;updateManualAfter=false;}
            try{result.put("manual",show);}catch(Exception ignored){}
            final String payload=result.toString();
            runOnUiThread(()->{
                updateBusy=false;
                if(!disposed)pushUpdate(payload);
            });
        }).start();
    }
    private void pushUpdate(String payload){
        if(disposed||app==null)return;
        if(!viewerReady){pendingUpdate=payload;return;}
        pendingUpdate=null;
        String safe=payload.replace("\u2028","\\u2028").replace("\u2029","\\u2029");
        app.evaluateJavascript("window.__kebanUpdate&&window.__kebanUpdate("+safe+")",null);
        refreshDownload();
        if(showUpdateAfterLookup){showUpdateAfterLookup=false;app.evaluateJavascript("window.__kebanShowUpdate&&window.__kebanShowUpdate()",null);}
    }
    private void flushUpdate(){
        String payload=pendingUpdate;
        if(payload!=null&&viewerReady)pushUpdate(payload);
    }
    private java.io.File updateFile(){return new java.io.File(getCacheDir(),UPDATE_FILE);}
    private void pushDownload(String state,int progress,String message){
        if(disposed||app==null||!viewerReady)return;
        try{
            JSONObject info=new JSONObject();
            info.put("state",state);info.put("progress",progress);info.put("message",message==null?"":limited(message,200));
            String safe=info.toString().replace("\u2028","\\u2028").replace("\u2029","\\u2029");
            app.evaluateJavascript("window.__kebanDownload&&window.__kebanDownload("+safe+")",null);
        }catch(Exception ignored){}
    }
    // State belongs to the foreground download service and survives Activity recreation.
    private void refreshDownload(){
        if(disposed||app==null||!viewerReady)return;
        android.content.SharedPreferences p=UpdateDownloadService.prefs(this);
        String url=p.getString("url",""),state=p.getString("state","");
        if(!UpdateDownloadService.validUrl(url)||!url.equals(updateUrl)||
           p.getLong("forVersion",-1)!=UpdateDownloadService.installed(this)||state.isEmpty())return;
        pushDownload(state,p.getInt("progress",0),p.getString("message",""));
    }
    private boolean sameSigner(String path){return UpdateDownloadService.verified(this,new java.io.File(path));}
    private void openUpdate(){
        if(disposed)return;
        String url=updateUrl;
        if(!UpdateDownloadService.validUrl(url)){pushDownload("error",0,"请先在设置中点「检查更新」重试");return;}
        android.content.SharedPreferences p=UpdateDownloadService.prefs(this);
        java.io.File ready=updateFile();
        if(url.equals(p.getString("url",""))&&"ready".equals(p.getString("state",""))&&ready.isFile()&&sameSigner(ready.getAbsolutePath())){
            if(resumed)installUpdate(ready);
            return;
        }
        if(UpdateDownloadService.active&&"downloading".equals(p.getString("state",""))){refreshDownload();return;}
        try{
            UpdateDownloadService.start(this,url);
            pushDownload("downloading",p.getInt("progress",0),"正在后台下载");
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED&&
               !p.getBoolean("askedNotification",false)){
                p.edit().putBoolean("askedNotification",true).apply();
                requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},121);
            }
        }catch(RuntimeException e){pushDownload("error",0,"无法启动后台下载，请保持应用前台并重试");}
    }
    private void installUpdate(java.io.File file){
        if(disposed||!resumed||file==null||!sameSigner(file.getAbsolutePath()))return;
        if(Build.VERSION.SDK_INT>=26&&!getPackageManager().canRequestPackageInstalls()){
            awaitingInstall=true;
            pushDownload("permission",100,"");
            try{
                startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+getPackageName())));
            }catch(Exception e){
                awaitingInstall=false;
            }
            return;
        }
        awaitingInstall=false;
        try{
            Uri apk=UpdateProvider.uri(this);
            Intent i=new Intent(Intent.ACTION_VIEW,apk);
            i.setDataAndType(apk,"application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_ACTIVITY_NEW_TASK);
            i.setClipData(ClipData.newRawUri("广财学伴更新",apk));
            startActivity(i);
            pushDownload("ready",100,"");
        }catch(Exception e){
            pushDownload("error",0,"无法打开系统安装界面，请稍后重试");
        }
    }
    private void showTutorial(){
        if(stage==null||failed||portal==null)return;
        if(tutorial==null)buildTutorial();
        tutorialStep=0;updateTutorial();
        if(tutorial.getParent()==null)stage.addView(tutorial,new FrameLayout.LayoutParams(MATCH,WRAP,Gravity.BOTTOM));
        tutorial.setVisibility(View.VISIBLE);
    }
    private void hideTutorial(){
        if(tutorial!=null)tutorial.setVisibility(View.GONE);
    }
    private void buildTutorial(){
        tutorial=new FrameLayout(this);
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(px(16),px(10),px(16),px(12));
        GradientDrawable bg=new GradientDrawable();bg.setCornerRadius(px(18));bg.setColor(Color.WHITE);bg.setStroke(px(1),0xffdfe8f3);
        card.setBackground(bg);card.setElevation(px(8));
        LinearLayout head=line();head.setPadding(0,0,0,0);
        tutorialTitle=text("",15,INK);tutorialTitle.setGravity(Gravity.START);tutorialTitle.setTypeface(null,android.graphics.Typeface.BOLD);
        head.addView(tutorialTitle,new LinearLayout.LayoutParams(0,WRAP,1));
        head.addView(button("关闭",false,v->hideTutorial()),new LinearLayout.LayoutParams(WRAP,WRAP));
        card.addView(head,new LinearLayout.LayoutParams(MATCH,WRAP));
        tutorialBody=text("",14,MUTED);tutorialBody.setGravity(Gravity.START);tutorialBody.setLineSpacing(px(4),1);
        tutorialBody.setPadding(0,px(2),0,px(6));
        card.addView(tutorialBody,new LinearLayout.LayoutParams(MATCH,WRAP));
        LinearLayout nav=line();nav.setPadding(0,px(4),0,0);
        tutorialPrev=button("上一步",false,v->{
            if(tutorialStep>0){tutorialStep--;updateTutorial();}
        });
        nav.addView(tutorialPrev,new LinearLayout.LayoutParams(0,WRAP,1));
        tutorialNext=button("下一步",true,v->{
            if(tutorialStep>=TUTORIAL.length-1)hideTutorial();
            else{tutorialStep++;updateTutorial();}
        });
        LinearLayout.LayoutParams nextLp=new LinearLayout.LayoutParams(0,WRAP,1);nextLp.leftMargin=px(10);
        nav.addView(tutorialNext,nextLp);
        card.addView(nav,new LinearLayout.LayoutParams(MATCH,WRAP));
        FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(MATCH,WRAP,Gravity.BOTTOM);
        lp.setMargins(px(12),0,px(12),px(12));
        tutorial.addView(card,lp);
    }
    private void updateTutorial(){
        int index=Math.max(0,Math.min(tutorialStep,TUTORIAL.length-1));
        String[] step=TUTORIAL[index];
        tutorialTitle.setText("同步教程 "+step[0]);
        tutorialBody.setText(step[1]);
        tutorialPrev.setVisibility(tutorialStep>0?View.VISIBLE:View.INVISIBLE);
        tutorialNext.setText(tutorialStep>=TUTORIAL.length-1?"我知道了":"下一步");
    }
    TextView text(String label,int size,int color){
        TextView v=new TextView(this);v.setTextSize(size);v.setTextColor(color);v.setText(label);v.setGravity(Gravity.CENTER);
        v.setPadding(px(6),px(4),px(6),px(4));return v;
    }
    TextView button(String label,boolean primary,View.OnClickListener action){
        TextView v=text(label,15,primary?Color.WHITE:BLUE);v.setMinHeight(px(44));v.setMinWidth(px(52));v.setOnClickListener(action);
        GradientDrawable shape=new GradientDrawable();shape.setCornerRadius(px(16));shape.setColor(primary?BLUE:0xffedf4ff);
        v.setBackground(shape);v.setPadding(px(10),px(7),px(10),px(7));return v;
    }
    private LinearLayout line(){
        LinearLayout bar=new LinearLayout(this);bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(px(10),px(6),px(10),px(6));bar.setGravity(Gravity.CENTER_VERTICAL);return bar;
    }
    private void forgetSession(){
        remembered=false;sessionCenter=null;
        getSharedPreferences("school",MODE_PRIVATE).edit().remove(SESSION).commit();
    }
    // First entry to the app can set credentials before opening the official WebVPN page.
    private void manualSync(boolean vpn){
        if(verificationPending&&hiddenSync){revealVerification();return;}
        if(vpn&&!remembered&&(savedSecret==null||savedSecret.isEmpty())){showCredentialSetup(true);return;}
        openPortal(vpn);
    }
    void openSchoolPageManually(boolean vpn){openPortal(vpn);allowQuick=false;showManualOnLogin=false;}
    private void showCredentialSetup(boolean vpn){
        if(disposed||credentialDialog!=null)return;
        if(hiddenSync)closePortal();
        CredentialSetup.show(this,vpn);
    }
    void saveLoginForSync(String account,String password,boolean vpn,java.util.function.Consumer<String> result){
        if(disposed)return;
        if(account.isEmpty()||account.length()>128||account.indexOf('\n')>=0||password.isEmpty()||password.length()>256){
            result.accept("请填写正确的学号和密码。");return;
        }
        if(!savedAccount.isEmpty()&&!savedAccount.equals(account)){
            result.accept("更换学号前，请先退出登录并清除旧账号的本机记录。");return;
        }
        final boolean resetSession=savedAccount.isEmpty()||!savedAccount.equals(account);
        storage.execute(()->{
            try{
                String payload=account+"\n"+password;
                credentialVault.save(payload);
                if(!payload.equals(credentialVault.load()))throw new IOException("verify");
                accountVault.wipe();
                runOnUiThread(()->{
                    if(disposed)return;
                    savedAccount=account;savedSecret=password;loginLoaded=true;
                    result.accept("");
                    Runnable start=()->{if(disposed)return;if(resetSession){forgetSession();clearBrowser(()->openPortal(vpn));}else openPortal(vpn);};
                    if(app!=null&&viewerReady)app.evaluateJavascript("window.__kebanEnableAutoSync&&window.__kebanEnableAutoSync()",value->start.run());else start.run();
                });
            }catch(Exception e){runOnUiThread(()->{if(!disposed)result.accept("登录信息无法加密保存，请解锁手机、检查可用空间后重试。");});}
        });
    }
    void loginSubmitted(LoginPanel panel){
        if(login!=panel||portal==null)return;
        showManualOnLogin=true;
        releaseLogin();
        status.setText("已提交登录，等待校方响应…");
        final int id=epoch;final WebView current=portal;
        timer.postDelayed(()->{
            if(id!=epoch||portal!=current||failed)return;
            if(hiddenSync)requireVerification("校方登录需要本人确认，请完成验证后继续同步");
            else useSchoolPage("如有验证码或二次验证，请在校方页面完成。");
        },12000);
    }
    private void requireVerification(String message){
        releaseLogin();allowQuick=false;verificationPending=true;status.setText(message);
        if(stageLabel!=null)stageLabel.setText("请按校方页面提示完成验证");
        if(!disposed&&app!=null&&viewerReady)app.evaluateJavascript("window.__kebanVerificationRequired&&window.__kebanVerificationRequired(true)",null);
    }
    private void revealVerification(){
        if(portal!=null&&hiddenSync&&verificationPending){
            hiddenSync=false;verificationPending=false;root.bringChildToFront(overlay);
            if(app!=null)app.evaluateJavascript("window.__kebanVerificationRequired&&window.__kebanVerificationRequired(false)",null);
        }else if(portal==null)manualSync(true);
    }
    private void loadLogin(){
        storage.execute(()->{
            String account="",secret="";
            try{
                String stored=credentialVault.load();
                int split=stored.indexOf('\n');
                if(split>0&&split<=128&&stored.length()<=split+257){
                    account=stored.substring(0,split).trim();secret=stored.substring(split+1);
                    if(account.isEmpty()||secret.isEmpty()){account="";secret="";}
                }
            }catch(Exception ignored){}
            if(account.isEmpty()){try{String a=accountVault.load();if(a.length()<=128)account=a;}catch(Exception ignored){}}
            final String recoveredAccount=account,recoveredSecret=secret;
            runOnUiThread(()->{
                if(disposed)return;
                savedAccount=recoveredAccount;savedSecret=recoveredSecret;loginLoaded=true;
                if(pendingAuto){pendingAuto=false;autoSync(pendingAutoVPN);}
            });
        });
    }
    // Opt-in auto login. Only keystore-encrypted local files, never records, logs, links or scripts.
    void rememberCredential(String value,String secret){
        String name=value==null?"":value.trim(),code=secret==null?"":secret;
        if(name.isEmpty()||name.length()>128||code.isEmpty()||code.length()>256)return;
        savedAccount=name;savedSecret=code;
        final String payload=name+"\n"+code;
        storage.execute(()->{
            try{credentialVault.save(payload);accountVault.wipe();}
            catch(Exception ignored){runOnUiThread(()->{if(!disposed&&name.equals(savedAccount)&&code.equals(savedSecret)){
                savedSecret="";Toast.makeText(this,"自动登录信息未能保存，请在设置重试",Toast.LENGTH_LONG).show();
            }});}
        });
    }
    void rememberAccount(String value){
        String name=value==null?"":value.trim();
        if(name.isEmpty()||name.length()>128)return;
        savedAccount=name;savedSecret="";
        storage.execute(()->{
            try{accountVault.save(name);credentialVault.wipe();}catch(Exception ignored){}
        });
    }
    void forgetLogin(){
        savedAccount="";savedSecret="";
        storage.execute(()->{
            try{credentialVault.wipe();}catch(Exception ignored){}
            try{accountVault.wipe();}catch(Exception ignored){}
        });
    }
    private void rememberSession(){
        if(academicRoot==null||collected.isEmpty())return;
        remembered=true;sessionCenter=lastCenter!=null&&academicRoot.equals(SchoolPages.academicRoot(lastCenter))?lastCenter:null;
        getSharedPreferences("school",MODE_PRIVATE).edit().putBoolean(SESSION,true).apply();
        // WebView owns the cookies and their expiration. Do not extract or extend them.
        CookieManager.getInstance().flush();
    }
    private void releaseLogin(){
        if(login==null)return;
        login.release();stage.removeView(login);login=null;
        status.setVisibility(View.VISIBLE);
    }
    void useSchoolPage(String message){
        if(hiddenSync){requireVerification(message);return;}
        releaseLogin();allowQuick=false;status.setText(message);
        if(stageLabel!=null)stageLabel.setText("请按校方页面提示登录或验证");
    }
    private void waitForCasRedirect(WebView target,String url,int id){
        if(casTransitionSince==0)casTransitionSince=android.os.SystemClock.elapsedRealtime();
        stageLabel.setText("正在连接统一身份认证…");
        status.setText("正在打开学校登录页。如未跳转，可点击校方页面中的链接。");
        // onPageFinished cancels the normal WebView load timeout. This trampoline loads
        // successfully even when its inline JavaScript never takes the next navigation.
        final String destination=SchoolPages.casTransitionTarget(url);
        if(!casFallbackTried&&destination!=null){
            timer.postDelayed(()->{
                if(id!=epoch||portal!=target||failed||!url.equals(target.getUrl()))return;
                casFallbackTried=true;
                stageLabel.setText("正在重新打开学校认证页…");
                target.loadUrl(destination);
            },2000);
        }
        long remaining=Math.max(0L,15000L-(android.os.SystemClock.elapsedRealtime()-casTransitionSince));
        timer.postDelayed(()->{
            if(id!=epoch||portal!=target||failed||!url.equals(target.getUrl()))return;
            showFailure("统一身份认证跳转超时。请重新打开校方入口，或切换校园网 / WebVPN。");
        },remaining);
    }
    private void stageReady(WebView target,String url,int id){
        if(id!=epoch||portal!=target||failed||!url.equals(target.getUrl())||login!=null)return;
        schoolReady=true;
        if(SchoolPages.casTransition(url)){waitForCasRedirect(target,url,id);return;}
        casTransitionSince=0;
        if(advice!=null)advice.setVisibility(View.GONE);
        if(SchoolPages.readable(url)){
            stageLabel.setText("已进入教务系统，正在自动读取学业信息…");
            schedule(120);return;
        }
        if(SchoolPages.dashboard(url)){
            stageLabel.setText("请点击页面中的「教务系统」，再完成登录");
            schedule(120);return;
        }
        if(SchoolPages.passwordPage(url))resuming=false;
        if(usingVPN&&SchoolPages.passwordPage(url)&&(allowQuick||showManualOnLogin)&&login==null){
            target.evaluateJavascript(LoginPanel.script(loginScript,url,"",""),ok->{
                if(id!=epoch||portal!=target||failed||!url.equals(target.getUrl())||login!=null)return;
                final String saved=savedAccount,secret=savedSecret;
                final boolean auto=allowQuick&&!autoTried&&secret!=null&&!secret.isEmpty()&&saved!=null&&!saved.isEmpty();
                allowQuick=false;showManualOnLogin=false;
                if("true".equals(ok)){
                    if(auto){
                        // One automatic attempt per sync. Saved credentials only travel through the page's private port.
                        autoTried=true;
                        status.setVisibility(View.VISIBLE);
                        status.setText("正在自动登录并同步…");
                        login=new LoginPanel(this,url,saved,secret);
                        login.startAuto();
                    }else if(hiddenSync){
                        requireVerification("请按校方页面提示重新登录或验证");
                        return;
                    }else{
                        login=new LoginPanel(this,url);
                        status.setVisibility(View.GONE);
                        stage.addView(login,new FrameLayout.LayoutParams(MATCH,MATCH));
                    }
                }else useSchoolPage("请在上方校方页面完成登录或验证。");
            });
        }else if(hiddenSync&&SchoolPages.passwordPage(url)){
            requireVerification("请按校方页面提示重新登录或验证");
        }else{
            stageLabel.setText("请按校方页面提示登录或验证");
            status.setText("请在上方校方页面输入账号和密码完成登录。");
        }
    }
    private boolean retryEntry(){
        if(!resuming||portal==null||failed||academicRoot!=null)return false;
        resuming=false;sessionCenter=null;timer.removeCallbacksAndMessages(null);
        epoch++;busy=false;dashboardPolls=0;followedLink=false;
        status.setText("正在通过校方入口检查登录状态…");
        portal.loadUrl(usingVPN?SchoolPages.VPN:SchoolPages.DIRECT);
        return true;
    }
    // Opening the app (or returning after 10 minutes) may start one sync, but only when the
    // record asks for it and auto-login credentials are already stored on this device.
    private void autoSync(boolean vpn){
        if(portal!=null||disposed||shield!=null||login!=null||credentialDialog!=null)return;
        if(!loginLoaded){pendingAuto=true;pendingAutoVPN=vpn;return;}
        // A still-valid school session can sync without a saved password; otherwise auto login needs stored credentials.
        boolean hasSecret=savedSecret!=null&&!savedSecret.isEmpty();
        if(!hasSecret&&!remembered)return;
        // Automatic runs stay behind the main screen: never jump to a login page unless the user taps sync.
        openPortal(vpn,true);
    }
    private void openPortal(boolean vpn){openPortal(vpn,false);}
    private void openPortal(boolean vpn,boolean hidden){
        // A tap on「同步全部」while a background sync is running takes over and opens the visible page.
        if(portal!=null){
            if(hiddenSync&&!hidden&&verificationPending){revealVerification();return;}
            if(hiddenSync&&!hidden)closePortal();else return;
        }
        if(!legacyHandled||shield!=null||disposed)return;
        failed=false;casFallbackTried=false;casTransitionSince=0;usingVPN=vpn;followedLink=false;dashboardPolls=0;hiddenSync=hidden;verificationPending=false;
        allowQuick=true;schoolReady=false;autoTried=false;showManualOnLogin=false;lastCenter=null;if(!loginLoaded)loadLogin();
        resuming=remembered&&sessionCenter!=null&&sessionCenter.equals(SchoolPages.center(sessionCenter))&&
            sessionCenter.startsWith(vpn?SchoolPages.VPN:SchoolPages.DIRECT);
        overlay=new LinearLayout(this);overlay.setBackgroundColor(Color.WHITE);overlay.setOrientation(LinearLayout.VERTICAL);
        LinearLayout top=line();
        top.addView(button("关闭",false,v->closePortal()));
        host=text("正在建立安全连接",13,INK);
        top.addView(host,new LinearLayout.LayoutParams(0,WRAP,1));
        top.addView(button("换入口",false,v->{boolean next=!usingVPN;closePortal();openPortal(next);}));
        overlay.addView(top,new LinearLayout.LayoutParams(MATCH,WRAP));
        loading=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        overlay.addView(loading,new LinearLayout.LayoutParams(MATCH,px(3)));
        portal=createView();
        final WebView target=portal;
        WebSettings s=portal.getSettings();s.setUseWideViewPort(true);s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(true);s.setDisplayZoomControls(false);
        portal.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
            @Override public boolean onConsoleMessage(ConsoleMessage message){return true;}
            @Override public boolean onJsPrompt(WebView v,String url,String message,String value,JsPromptResult result){
                result.cancel();return true;
            }
            @Override public void onProgressChanged(WebView v,int n){
                if(v==portal){loading.setProgress(n);loading.setVisibility(n>=100||failed?View.INVISIBLE:View.VISIBLE);}
            }
        });
        portal.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                if(trusted(r.getUrl()))return false;
                if(r.isForMainFrame()&&v==portal)showFailure("已拦截明文或未受信任的跳转。请使用校方加密入口。");
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                return trusted(r.getUrl())?null:denied();
            }
            @Override public void onReceivedSslError(WebView v,SslErrorHandler h,SslError error){
                h.cancel();
                if(v==portal)showFailure("证书验证失败，已中止连接。请勿忽略证书警告或安装来源不明的证书。");
            }
            @Override public void onReceivedHttpAuthRequest(WebView v,HttpAuthHandler h,String host,String realm){h.cancel();}
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){
                if(v!=portal)return;
                plan.discardTimetable();
                releaseLogin();schoolReady=false;
                if(stageLabel!=null)stageLabel.setText("正在加载校方页面…");
                epoch++;busy=false;timer.removeCallbacksAndMessages(null);
                Uri u=Uri.parse(url);
                if(!trusted(u)){v.stopLoading();showFailure("此地址不属于允许访问的学校页面。");return;}
                if(academicRoot!=null&&!academicRoot.equals(SchoolPages.academicRoot(url)))resetBatch();
                if(SchoolPages.dashboard(url))resuming=false;
                if(!readable(u))status.setText(SchoolPages.dashboard(url)?NOTE_SYNC:"登录成功后自动同步。请勿向任何人转发登录链接或验证码。");
                host.setText("HTTPS · "+u.getHost());
                int id=epoch;
                if(!failed)timer.postDelayed(()->{
                    if(id==epoch&&v==portal){
                        v.stopLoading();
                        if(!retryEntry()&&!skipUnavailable(url))showFailure("连接校方超时，请检查网络后重试。");
                    }
                },30000);
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError error){
                if(!r.isForMainFrame()||v!=portal)return;
                if(error.getErrorCode()!=ERROR_FAILED_SSL_HANDSHAKE&&retryEntry())return;
                if(error.getErrorCode()==ERROR_TIMEOUT&&skipUnavailable(r.getUrl().toString()))return;
                showFailure("无法与校方建立安全连接。应用不会改用明文 HTTP。");
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse response){
                if(!r.isForMainFrame()||v!=portal)return;
                int code=response.getStatusCode();
                if(retryEntry())return;
                if((code==404||code==502||code==504||(plan.optional()&&(code==403||code==500)))&&skipUnavailable(r.getUrl().toString()))return;
                showFailure(code==404?"学校返回 404。当前认证链接失效或资源不可用。":"学校返回 HTTP "+code+"，当前页面暂时不可用。");
            }
            @Override public void doUpdateVisitedHistory(WebView v,String url,boolean reload){
                if(v!=portal||failed||!running||busy||v.getProgress()<100)return;
                if(SchoolPages.readable(url)||SchoolPages.dashboard(url))schedule(160);
            }
            @Override public void onPageFinished(WebView v,String url){
                if(v!=portal||failed||!running||url==null||!url.equals(v.getUrl()))return;
                timer.removeCallbacksAndMessages(null);
                String title=String.valueOf(v.getTitle());
                if(title.contains("404")||title.contains("未找到相关资源")){
                    if(!retryEntry()&&!skipUnavailable(url))showFailure("学校返回 404，请关闭后从校方入口重新进入。");return;
                }
                if(resuming&&!SchoolPages.readable(url)&&!SchoolPages.dashboard(url)&&!SchoolPages.passwordPage(url)){
                    if(SchoolPages.entry(url)&&retryEntry())return;
                    resuming=false;
                }
                stageReady(v,url,epoch);
            }
        });
        stageLabel=text("正在打开学校入口…",13,BLUE);stageLabel.setGravity(Gravity.START);
        stageLabel.setPadding(px(14),px(8),px(14),px(8));stageLabel.setBackgroundColor(0xffeaf3ff);
        LinearLayout.LayoutParams guideLp=new LinearLayout.LayoutParams(MATCH,WRAP);
        guideLp.setMargins(px(10),0,px(10),px(6));
        overlay.addView(stageLabel,guideLp);
        stage=new FrameLayout(this);
        stage.addView(portal,new FrameLayout.LayoutParams(MATCH,MATCH));
        overlay.addView(stage,new LinearLayout.LayoutParams(MATCH,0,1));
        total=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        total.setMax(SyncQueue.ALL.size());total.setVisibility(View.GONE);
        overlay.addView(total,new LinearLayout.LayoutParams(MATCH,px(5)));
        status=text("",14,INK);status.setPadding(px(14),px(14),px(14),px(6));
        overlay.addView(status,new LinearLayout.LayoutParams(MATCH,WRAP));
        tutorialBar=line();tutorialBar.setPadding(px(10),0,px(10),px(2));
        tutorialBar.addView(button("同步教程",false,v->showTutorial()),new LinearLayout.LayoutParams(WRAP,WRAP));
        TextView tutorialHint=text("不会操作？点这里一步步教你",12,MUTED);tutorialHint.setGravity(Gravity.START);
        tutorialHint.setPadding(px(8),0,0,0);
        tutorialBar.addView(tutorialHint,new LinearLayout.LayoutParams(0,WRAP,1));
        overlay.addView(tutorialBar,new LinearLayout.LayoutParams(MATCH,WRAP));
        advice=text("",13,MUTED);advice.setGravity(Gravity.START);advice.setLineSpacing(px(3),1);
        advice.setPadding(px(16),px(6),px(16),px(12));advice.setVisibility(View.GONE);
        overlay.addView(advice,new LinearLayout.LayoutParams(MATCH,WRAP));
        LinearLayout bottom=line();tools=bottom;
        go=button("重试未完成项",true,v->{
            if(portal==null||failed||academicRoot==null)return;
            running=true;busy=false;checks=0;plan.retryMissing();tools.setVisibility(View.GONE);
            if(advice!=null)advice.setVisibility(View.GONE);
            proceed(plan.advance(collected));
        });
        bottom.addView(go,new LinearLayout.LayoutParams(0,WRAP,1));
        bottom.addView(button("查看已获取内容",false,v->{
            if(!collected.isEmpty())finishRead();
            else closePortal();
        }),new LinearLayout.LayoutParams(0,WRAP,1));
        tools.setVisibility(View.GONE);
        overlay.addView(bottom,new LinearLayout.LayoutParams(MATCH,WRAP));
        failure=new LinearLayout(this);failure.setOrientation(LinearLayout.VERTICAL);
        ScrollView failureScroll=new ScrollView(this);failureScroll.setFillViewport(true);
        LinearLayout failureBody=new LinearLayout(this);failureBody.setOrientation(LinearLayout.VERTICAL);
        failureBody.setGravity(Gravity.CENTER);failureBody.setPadding(px(28),px(20),px(28),px(24));
        failureScroll.addView(failureBody,new FrameLayout.LayoutParams(MATCH,WRAP));
        failure.addView(failureScroll,new LinearLayout.LayoutParams(MATCH,MATCH));
        failureBody.addView(text("暂时无法打开教务系统",21,INK));
        reason=text("",16,MUTED);failureBody.addView(reason);
        failureAdvice=text("",14,MUTED);failureAdvice.setGravity(Gravity.START);failureAdvice.setLineSpacing(px(3),1);
        failureAdvice.setPadding(0,px(12),0,0);failureBody.addView(failureAdvice);
        TextView hint=text(vpn?"校外优先 WebVPN；校内可尝试校园网入口。已有课表不受影响。":"校园网直连通常需要连接学校网络。两种入口都失败时，可先查看已有课表。",15,MUTED);
        hint.setPadding(0,px(12),0,px(22));failureBody.addView(hint);
        failureBody.addView(button("重新打开校方入口",true,v->restartPortal()),new LinearLayout.LayoutParams(MATCH,WRAP));
        LinearLayout.LayoutParams margin=new LinearLayout.LayoutParams(MATCH,WRAP);margin.topMargin=px(12);
        failureBody.addView(button("在浏览器检查校方入口",false,v->openSchoolInBrowser(usingVPN)),margin);
        LinearLayout.LayoutParams guideMargin=new LinearLayout.LayoutParams(MATCH,WRAP);guideMargin.topMargin=px(8);
        failureBody.addView(button("查看学校 VPN 指南",false,v->showGuide()),guideMargin);
        failure.setVisibility(View.GONE);overlay.addView(failure,new LinearLayout.LayoutParams(MATCH,0,1));
        if(hidden){
            // Still measured and laid out at full size so page readers see the real DOM, but drawn behind the viewer.
            root.addView(overlay,0,new FrameLayout.LayoutParams(MATCH,MATCH));
            app.requestFocus();
        }else root.addView(overlay,new FrameLayout.LayoutParams(MATCH,MATCH));
        resetBatch();
        Runnable load=()->{
            if(portal==target&&!disposed)target.loadUrl(resuming?sessionCenter:vpn?SchoolPages.VPN:SchoolPages.DIRECT);
        };
        if(remembered)load.run();else clearBrowser(load);
    }
    private void restartPortal(){
        if(portal==null)return;
        // Always start a new navigation. Never replay a stale redirect or a login POST.
        closePortal();sessionCenter=null;
        openPortal(usingVPN);
    }
    private String solution(String message){
        if(message==null)message="";
        if(message.contains("超时")||message.contains("连接")||message.contains("证书")||message.contains("404")||
           message.contains("受信任")||message.contains("HTTP")||message.contains("明文")||message.contains("安全"))
            return "可以这样处理：\n1. 点「在浏览器检查校方入口」，看学校网页能否打开。\n2. 浏览器能打开：返回学伴点「重新打开校方入口」；打不开：切换网络或点右上角「换入口」。\n3. 两种入口都打不开，可能是学校系统暂时不可用。稍后再同步，已有课表、成绩仍可离线查看。";
        if(message.contains("学生个人中心")||message.contains("未识别"))
            return "可以这样处理：\n1. 点「重新打开校方入口」，登录后进入「教务管理系统」并打开「学生个人中心」。\n2. 自动读取只覆盖该中心及其查询页；页面改版时可能读不到。\n3. 已读到的内容可点「查看已获取内容」先保存，原记录不会被清空。";
        if(message.contains("登录")||message.contains("验证"))
            return "可以这样处理：\n1. 在上方校方页面按提示完成登录、验证码或二次验证。\n2. 提交后不要关闭页面，成功后会自动继续读取。\n3. 卡住时关闭本页，回首页重新点「同步全部」。";
        return "可以这样处理：\n1. 点「重新打开校方入口」再试一次。\n2. 仍不行就点「换入口」，或回首页用「离线导入」。";
    }
    private void abortHidden(String message){
        if(!hiddenSync)return;
        closePortal();
        Toast.makeText(this,message,Toast.LENGTH_LONG).show();
    }
    private void showFailure(String message){
        if(hiddenSync){abortHidden("自动同步未完成，请手动点「同步全部」重试");return;}
        plan.discardTimetable();
        if(portal==null||failed)return;
        releaseLogin();stage.setVisibility(View.GONE);
        failed=true;running=false;epoch++;timer.removeCallbacksAndMessages(null);portal.stopLoading();parts=new JSONObject();collected.clear();total.setVisibility(View.GONE);
        reason.setText((usingVPN?"WebVPN":"校园网")+" · "+message);if(failureAdvice!=null)failureAdvice.setText(solution(message));
        loading.setVisibility(View.INVISIBLE);portal.setVisibility(View.GONE);
        if(advice!=null)advice.setVisibility(View.GONE);
        status.setVisibility(View.GONE);tools.setVisibility(View.GONE);failure.setVisibility(View.VISIBLE);
        if(tutorialBar!=null)tutorialBar.setVisibility(View.GONE);
    }
    private void resetBatch(){
        timer.removeCallbacksAndMessages(null);
        epoch++;busy=false;running=true;checks=0;academicRoot=null;lastCenter=null;
        parts=new JSONObject();collected.clear();plan=new SyncQueue();
        total.setProgress(0);total.setVisibility(View.GONE);tools.setVisibility(View.GONE);
        if(advice!=null)advice.setVisibility(View.GONE);
        status.setText(remembered?"正在复用登录状态…":"正在连接学校，认证后自动同步全部。");
    }
    private void schedule(long ms){
        timer.removeCallbacksAndMessages(null);
        timer.postDelayed(this::scan,ms);
    }
    private void locateEntry(String url){
        if(!SchoolPages.dashboard(url)||followedLink||dashboardPolls>=36){
            if(hiddenSync){abortHidden("自动同步未完成，请手动点「同步全部」重试");return;}
            stageLabel.setText("请点击页面中的「教务系统」，再完成登录");
            status.setText(NOTE_SYNC);
            advice.setText("操作步骤：\n1. 在上方校方页面里点击「教务系统」。\n2. 按页面提示输入学号和密码登录；出现验证码时按校方要求完成。\n3. 登录成功后会自动读取，请保持页面在前台。\n4. 找不到入口时，点「换入口」或回首页重新点「同步全部」。");
            advice.setVisibility(View.VISIBLE);return;
        }
        final int id=epoch;
        busy=true;dashboardPolls++;
        portal.evaluateJavascript(gateway,reply->{
            if(portal==null||epoch!=id)return;
            busy=false;
            if(shield!=null||!url.equals(portal.getUrl()))return;
            try{
                Object result=new JSONTokener(reply==null?"":reply).nextValue();
                if("card".equals(result)){
                    followedLink=true;status.setText("正在进入教务中心…");
                    if(stageLabel!=null)stageLabel.setText("正在进入教务中心，请稍候…");
                    // If the click did not navigate, allow another try instead of waiting forever.
                    timer.postDelayed(()->{
                        if(portal==null||epoch!=id||failed)return;
                        if(SchoolPages.dashboard(portal.getUrl())){followedLink=false;schedule(300);}
                    },2600);
                    return;
                }
                if(result instanceof String&&SchoolPages.entry((String)result)&&((String)result).startsWith(SchoolPages.VPN)){
                    followedLink=true;
                    status.setText("已找到教务系统，正在打开…");
                    if(stageLabel!=null)stageLabel.setText("已找到教务系统，正在打开…");
                    portal.loadUrl((String)result);return;
                }
            }catch(Exception ignored){}
            if(dashboardPolls>=4){
                if(hiddenSync){abortHidden("自动同步未完成，请手动点「同步全部」重试");return;}
                if(stageLabel!=null)stageLabel.setText("请点击页面中的「教务系统」，再完成登录");
                status.setText(NOTE_SYNC);
                advice.setText("操作步骤：\n1. 在上方校方页面里点击「教务系统」。\n2. 按页面提示输入学号和密码登录；出现验证码时按校方要求完成。\n3. 登录成功后会自动读取，请保持页面在前台。\n4. 仍找不到入口时，点「换入口」或回首页用「离线导入」。");
                advice.setVisibility(View.VISIBLE);
            }
            schedule(dashboardPolls<6?450:1400);
        });
    }
    private void scan(){
        if(portal==null||failed||busy||shield!=null||!running||login!=null)return;
        String url=portal.getUrl();
        if(url==null)return;
        String rootUrl=SchoolPages.academicRoot(url);
        if(academicRoot!=null&&!academicRoot.equals(rootUrl))resetBatch();
        if(rootUrl==null){locateEntry(url);return;}
        if(++checks>145){incomplete();return;}
        final int id=epoch;
        JSONObject opts=new JSONObject();
        try{
            opts.put("visited",new JSONArray(collected));
            opts.put("target",plan.current());
            opts.put("allowQuery",plan.canSubmit()&&!plan.current().isEmpty());
            JSONObject course=parts.optJSONObject("courses");
            if(course!=null)opts.put("term",course.optString("term",""));
        }catch(Exception e){showFailure("无法启动同步，本机记录未改动。");return;}
        busy=true;
        portal.evaluateJavascript(reader+"("+opts.toString()+")",result->{
            if(id!=epoch||portal==null)return;
            busy=false;
            if(shield!=null)return;
            if(!url.equals(portal.getUrl())){schedule(150);return;}
            try{
                if(result==null||result.length()>1700000)throw new JSONException("size");
                JSONObject info=new JSONObject(result);
                if(info.optBoolean("login")){
                    if(academicRoot!=null)resetBatch();
                    if(retryEntry())return;
                    status.setText("请先在上方校方页面完成登录或验证。");
                    if(checks<75)schedule(1800);
                    return;
                }
                if(!info.optBoolean("ready")&&academicRoot==null){
                    status.setText("等待学生个人中心加载…");
                    if(checks<12)schedule(500);
                    else if(!retryEntry())showFailure("未找到学生个人中心，本机记录未改动。");
                    return;
                }
                resuming=false;
                if(SchoolPages.center(url)!=null)lastCenter=SchoolPages.center(url);
                academicRoot=rootUrl;
                JSONObject segment=info.getJSONObject("parts");
                // The landing page may still have a filtered timetable in a visible iframe.
                // Its first sample must not bypass the scheduled all-weeks read.
                if(plan.current().isEmpty()){
                    segment.remove("courses");
                    segment.remove("calendar");
                }
                if("courses".equals(plan.current())){
                    JSONObject schedule=segment.optJSONObject("courses");
                    if(!plan.stableTimetable(schedule==null?null:schedule.toString(),android.os.SystemClock.elapsedRealtime()))segment.remove("courses");
                }
                for(String k:SyncQueue.ALL){
                    if(segment.has(k)&&!segment.isNull(k)&&!collected.contains(k)){
                        parts.put(k,segment.get(k));collected.add(k);
                    }
                }
                String query=info.optString("query","");
                proceed(plan.observed(collected,query));
            }catch(Exception e){
                if(academicRoot!=null&&SchoolPages.isCurrent(academicRoot,plan.current(),url))proceed(plan.advance(collected));
                else showFailure("学校页面未识别，原记录未改动。");
            }
        });
    }
    private boolean skipUnavailable(String url){
        if(!running||failed||!SchoolPages.isCurrent(academicRoot,plan.current(),url))return false;
        timer.removeCallbacksAndMessages(null);epoch++;busy=false;
        proceed(plan.advance(collected));return true;
    }
    private void proceed(String next){
        if(failed||portal==null||!running)return;
        if(SyncQueue.DONE.equals(next)){finishRead();return;}
        if(SyncQueue.MISSING.equals(next)){
            if(collected.contains("courses")&&collected.contains("calendar"))finishRead();else incomplete();
            return;
        }
        total.setVisibility(View.VISIBLE);total.setProgress(collected.size(),true);
        status.setText("已同步 "+collected.size()+" 项　·　正在读取"+label(plan.current()));
        if(SyncQueue.WAIT.equals(next)){schedule(480);return;}
        String destination=SchoolPages.route(academicRoot,next);
        if(destination==null){showFailure("无法确认教务入口，已停止同步。");return;}
        timer.removeCallbacksAndMessages(null);
        final int id=++epoch;
        portal.loadUrl(destination);
        timer.postDelayed(()->{if(id==epoch&&portal!=null&&running)scan();},2200);
    }
    private void incomplete(){
        if(hiddenSync){abortHidden("自动同步未完成，请手动点「同步全部」重试");return;}
        if(academicRoot==null){showFailure("没有识别到学生个人中心，请重新登录。");return;}
        timer.removeCallbacksAndMessages(null);epoch++;busy=false;running=false;
        StringJoiner missing=new StringJoiner("、");
        for(String k:SyncQueue.STEPS)if(!collected.contains(k))missing.add(label(k));
        status.setText("核心数据 "+SyncQueue.coreCount(collected)+" / 5 · "+missing+"未完成。原记录未改动。");
        advice.setText("可以这样处理：\n1. 点「重试未完成项」再读一次，期间保持校方页面在前台。\n2. 仍缺项多为校方页面改版或网络中断；可点「查看已获取内容」先保存已读部分。\n3. 也可关闭本页，回首页重新点「同步全部」。");
        advice.setVisibility(View.VISIBLE);
        tools.getChildAt(1).setVisibility(collected.isEmpty()?View.GONE:View.VISIBLE);
        tools.setVisibility(View.VISIBLE);
    }
    String label(String action){
        switch(action.replace("query-","")){
            case "progress":return "学业进度";
            case "curriculum":return "培养方案";
            case "courses":return "学期课表";
            case "calendar":return "教学周历";
            case "grades":return "成绩、绩点与排名";
            case "exams":return "考试安排";
            case "certs":return "等级考试";
            case "alerts":return "学籍预警";
            case "recognition":return "成绩认定";
            case "replacement":return "课程替代";
            case "notices":return "教务公告";
            case "messages":return "教务留言标题";

            default:return "返回个人中心";
        }
    }
    private void finishRead(){
        boolean wasHidden=hiddenSync;
        sensitive=true;rememberSession();
        String arg=JSONObject.quote(parts.toString()).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
        closePortal();
        // The viewer applies background results quietly and shows the completion toast; it never switches pages or opens a sheet by itself.
        if(BASE.equals(app.getUrl()))app.evaluateJavascript("window.receiveSchool("+arg+","+(usingVPN?"true":"false")+","+(wasHidden?"true":"false")+")",null);
    }
    private void closePortal(){
        plan.discardTimetable();
        if(portal==null)return;
        timer.removeCallbacksAndMessages(null);epoch++;running=false;busy=false;parts=new JSONObject();collected.clear();academicRoot=null;
        ((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(portal.getWindowToken(),0);
        releaseLogin();
        WebView old=portal;portal=null;
        root.removeView(overlay);stage.removeView(old);stage=null;stageLabel=null;
        tutorial=null;tutorialBar=null;tutorialTitle=null;tutorialBody=null;tutorialPrev=null;tutorialNext=null;tutorialStep=0;
        old.stopLoading();old.clearHistory();old.clearFormData();old.clearCache(true);old.destroy();overlay=null;
        hiddenSync=false;verificationPending=false;
        if(!disposed&&app!=null&&viewerReady)app.evaluateJavascript("window.__kebanVerificationRequired&&window.__kebanVerificationRequired(false)",null);
        if(!remembered){
            forgetSession();clearBrowser(null);
        }else{
            CookieManager.getInstance().flush();
            WebViewDatabase.getInstance(this).clearFormData();
        }
        app.requestFocus();
    }
    private void clearBrowser(Runnable after){
        int generation=++browserGeneration;
        if(legacyHandled)WebStorage.getInstance().deleteAllData();
        else WebStorage.getInstance().getOrigins(origins->{
            if(disposed||generation!=browserGeneration||origins==null)return;
            for(Object key:origins.keySet()){
                String origin=String.valueOf(key),h=Uri.parse(origin).getHost();
                if(h!=null&&h.endsWith(".gdufe.edu.cn"))WebStorage.getInstance().deleteOrigin(origin);
            }
        });
        app.clearCache(true);
        WebViewDatabase forms=WebViewDatabase.getInstance(this);
        forms.clearFormData();forms.clearHttpAuthUsernamePassword();forms.clearUsernamePassword();
        CookieManager cookies=CookieManager.getInstance();
        cookies.removeAllCookies(done->{
            if(disposed||generation!=browserGeneration)return;
            cookies.flush();
            if(after!=null)after.run();
        });
    }
    private void signOut(){
        forgetSession();forgetLogin();closePortal();sensitive=false;legacyHandled=true;
        app.clearFormData();app.clearHistory();
        clearBrowser(()->Toast.makeText(this,"已清除本机记录和应用内登录状态",Toast.LENGTH_SHORT).show());
    }
    @Override public void onBackPressed(){
        if(portal!=null&&!hiddenSync){
            if(!failed&&tutorial!=null&&tutorial.getParent()!=null&&tutorial.getVisibility()==View.VISIBLE){hideTutorial();return;}
            if(failed){closePortal();return;}
            closePortal();
        }else app.evaluateJavascript("typeof localBack==='function'&&localBack()",value->{if(!"true".equals(value))moveTaskToBack(true);});
    }
    @Override public void onDestroy(){
        UpdateDownloadService.prefs(this).unregisterOnSharedPreferenceChangeListener(downloadListener);
        if(platformAnnouncement!=null)platformAnnouncement.dismiss();
        if(credentialDialog!=null)credentialDialog.dismiss();
        disposed=true;savedAccount="";savedSecret="";closePortal();storage.shutdown();root.removeView(app);app.destroy();super.onDestroy();
    }
}
