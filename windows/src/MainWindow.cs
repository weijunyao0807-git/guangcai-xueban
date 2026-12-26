using System;
using System.Drawing;
using System.IO;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal static class Program {
    [STAThread] static void Main(string[] args) {
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
        bool smoke=args.Length==2&&args[0]=="--smoke-test";
        string data=smoke?Path.GetFullPath(args[1]):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GuangcaiXueban");
        try {
            using(var mutex=new System.Threading.Mutex(false,smoke?"Local\\GuangcaiXuebanSmoke":"Local\\GuangcaiXueban")) {
                if(!mutex.WaitOne(0)){if(!smoke)MessageBox.Show("广财学伴已在运行。");return;}
                try{Application.Run(new MainWindow(data,smoke));}finally{mutex.ReleaseMutex();}
            }
        } catch {if(!smoke)MessageBox.Show("启动失败，请核对 Edge WebView2 Runtime 和应用文件。");Environment.ExitCode=1;}
    }
}

internal sealed class MainWindow: Form {
    const string Local="https://keban.invalid/index.html";
    readonly string dir,assets;readonly bool smoke;
    readonly RecordStore store;
    readonly WebView2 viewer=new WebView2();
    WebView2 portal;
    Panel portalPanel;
    Label status;
    Panel failurePanel;
    Button retryButton;
    readonly Timer retryTimer=new Timer{Interval=500};
    bool schoolFailurePending;
    string lastSchoolFailure="";
    DateTime schoolRetryAfter=DateTime.MinValue;
    int probedNavigation=-1;
    readonly Timer poll=new Timer{Interval=700};
    readonly string gateway,reader,loginScript;
    bool busy,hidden,vpn,navActive,tryingLogin,loginSent,closing,sessionClearing,viewerStarted;
    bool portalEverUsed;
    string root,loginNonce,loginUrl;
    DateTime navStarted, loginDeadline, lastAuto=DateTime.MinValue;
    DateTime? casTransitionSince;
    bool casFallbackTried;
    SyncPlan plan=new SyncPlan();
    Dictionary<string,object> parts=new Dictionary<string,object>();
    int generation, scans,dashScans, portalNav;
    DateTime notBefore=DateTime.MinValue;
    readonly HashSet<string> allowedResources=new HashSet<string>(new[]{"index.html","app.js","core.js","style.css","campus.png","icon.svg"});

    internal MainWindow(string folder,bool test) {
        dir=folder;smoke=test;assets=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Viewer");store=new RecordStore(dir);
        gateway=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"School","gateway.js"),Encoding.UTF8);
        reader=File.ReadAllText(Path.Combine(assets,"core.js"),Encoding.UTF8)+"\n"+File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"School","reader.js"),Encoding.UTF8);
        loginScript=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"School","login-win.js"),Encoding.UTF8);
        Text="广财学伴 · Windows";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);Size=new Size(1140,820);MinimumSize=new Size(580,680);StartPosition=FormStartPosition.CenterScreen;
        BackColor=Color.FromArgb(244,246,250);Font=new Font("Microsoft YaHei UI",10);
        if(smoke){ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;Location=new Point(-1500,0);}
        viewer.Dock=DockStyle.Fill;Controls.Add(viewer);
        poll.Tick+=async delegate{await Scan();};
        Shown+=async delegate {await InitViewer();};
        Activated+=async delegate {if(viewerStarted&&!smoke)await Eval(viewer,"window.__kebanResume&&window.__kebanResume()");};
        FormClosing+=delegate{closing=true;generation++;poll.Stop();retryTimer.Stop();};
        retryTimer.Tick+=delegate{RefreshRetryButton();};
    }
    static string J(object o){return RecordStore.Json.Serialize(o);}
    static Dictionary<string,object> Dict(object o){return o as Dictionary<string,object>;}
    static object Get(Dictionary<string,object> d,string key){object v;return d!=null&&d.TryGetValue(key,out v)?v:null;}
    static string TextValue(Dictionary<string,object> d,string key){return Get(d,key) as string??"";}
    static bool Yes(Dictionary<string,object> d,string key){return Object.Equals(Get(d,key),true);}
    static object Decode(string json){if(json==null||json.Length>2100000)return null;return RecordStore.Json.DeserializeObject(json);}
    static async Task<string> Eval(WebView2 web,string code) {try{if(web!=null&&web.CoreWebView2!=null&&!web.IsDisposed)return await web.CoreWebView2.ExecuteScriptAsync(code);}catch{}return null;}
    void Configure(CoreWebView2 core,bool messages) {
        var s=core.Settings;s.AreHostObjectsAllowed=false;s.IsWebMessageEnabled=messages;
        s.AreDevToolsEnabled=false;s.AreDefaultContextMenusEnabled=false;
        s.IsPasswordAutosaveEnabled=false;s.IsGeneralAutofillEnabled=false;
        s.IsStatusBarEnabled=false;
        core.PermissionRequested+=(o,e)=>{e.State=CoreWebView2PermissionState.Deny;};
        core.DownloadStarting+=(o,e)=>{e.Cancel=true;};
    }
    bool ResourceAllowed(string value) {
        Uri u;if(!Uri.TryCreate(value,UriKind.Absolute,out u)||u.Scheme!="https"||u.Host!="keban.invalid"||u.Port!=443||u.UserInfo!=""||u.Query!="")return false;
        return allowedResources.Contains(u.AbsolutePath.TrimStart('/'))&&u.AbsolutePath.Count(c=>c=='/')==1;
    }
    async Task InitViewer(){
        try {
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(dir,"viewer-profile"));
            await viewer.EnsureCoreWebView2Async(env);
            var c=viewer.CoreWebView2;Configure(c,false);
            c.Settings.AreDefaultScriptDialogsEnabled=false;
            c.SetVirtualHostNameToFolderMapping("keban.invalid",assets,CoreWebView2HostResourceAccessKind.Deny);
            c.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            c.WebResourceRequested+=(o,e)=>{if(!ResourceAllowed(e.Request.Uri))e.Response=env.CreateWebResourceResponse(null,403,"Blocked","");};
            c.FrameNavigationStarting+=(o,e)=>{e.Cancel=true;};
            c.NewWindowRequested+=(o,e)=>{e.Handled=true;};
            c.ScriptDialogOpening+=(o,e)=>{
                if(e.Kind!=CoreWebView2ScriptDialogKind.Prompt||e.Uri!=Local||c.Source!=Local||e.Message!="keban.vault")return;
                e.ResultText=store.Execute(e.DefaultText);e.Accept();
            };
            c.NavigationStarting+=(o,e)=>{
                if(e.Uri==Local)return;
                e.Cancel=true;
                if(c.Source==Local&&e.Uri.StartsWith("https://keban.invalid/cmd/",StringComparison.Ordinal)) {
                    string cmd=e.Uri.Substring(26);
                    BeginInvoke((Action)(async delegate{await Command(cmd);}));
                }
            };
            c.NavigationCompleted+=async (o,e)=>{
                if(!e.IsSuccess||c.Source!=Local)return;
                viewerStarted=true;
                if(smoke)await SmokeTest();
            };
            c.Navigate(Local);
        }catch {
            if(smoke){File.WriteAllText(Path.Combine(dir,"smoke-result.txt"),"FAIL init");Environment.ExitCode=1;Close();}
            else MessageBox.Show(this,"缺少 Microsoft Edge WebView2 Runtime，或无法创建本机数据目录。\n请从 Microsoft 官方网站安装 Evergreen Runtime 后重试。","广财学伴");
        }
    }
    async Task Notice(string value){await Eval(viewer,"window.__kebanNativeNotice&&window.__kebanNativeNotice("+J(value)+")");}
    async Task VerifyFlag(bool value){await Eval(viewer,"window.__kebanVerificationRequired&&window.__kebanVerificationRequired("+(value?"true":"false")+")");}
    async Task Command(string cmd) {
        if(closing||smoke||sessionClearing)return;
        switch(cmd) {
            case "web-auto":case "direct-auto":await OpenSchool(cmd=="web-auto",false);break;
            case "auto-web":case "auto-direct":
                if(portal==null&&failurePanel==null&&!schoolFailurePending&&DateTime.UtcNow>=schoolRetryAfter&&DateTime.UtcNow-lastAuto>TimeSpan.FromMinutes(10)&&(store.HasSession||store.Login()!=null)){
                    lastAuto=DateTime.UtcNow;await OpenSchool(cmd=="auto-web",true);
                }
                break;
            case "verify-login":Reveal("请在校方页面完成验证");break;
            case "login-setup":await NativeLoginSetup();break;
            case "logout":case "forget-login":await ClearSession();break;
            case "guide":System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("https://xxb.gdufe.edu.cn/2023/0918/c11504a195544/page.htm"){UseShellExecute=true});break;
            case "second-progress":case "second-transcript":
                // Fixed external browser destinations; never add HTTP to school WebView allowlist.
                bool launchFailed=false;
                try {
                    string address=cmd=="second-progress"?"http://2ketang.gdufe.edu.cn/#/pages/my/credit/progress":"http://2ketang.gdufe.edu.cn/#/pages/my/transcript/index";
                    System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(address){UseShellExecute=true});
                }catch{launchFailed=true;}
                if(launchFailed)await Notice("请在系统浏览器打开学校第二课堂。");
                break;
            case "check-update":MessageBox.Show(this,"Windows 端请从广财学伴 GitHub 页面下载新版。请保留本机数据目录，不要删除旧记录。","当前版本：2.0.2");break;
        }
    }


    Button Button(string text,Func<Task> handler) {
        var b=new Button{Text=text,AutoSize=true,FlatStyle=FlatStyle.Flat,Margin=new Padding(6,2,6,2),ForeColor=Color.FromArgb(8,120,245)};
        b.FlatAppearance.BorderSize=0;b.Click+=async delegate{await handler();};return b;
    }
    async Task NativeLoginSetup() {
        using(var f=new Form{Text="自动登录",Size=new Size(440,250),StartPosition=FormStartPosition.CenterParent,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,Font=Font}) {
            var l=new TableLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(12),ColumnCount=2,RowCount=4};
            var user=new TextBox{Dock=DockStyle.Fill,MaxLength=128};
            var pass=new TextBox{Dock=DockStyle.Fill,MaxLength=256,UseSystemPasswordChar=true};
            var save=new Button{Text="保存到本机并登录",DialogResult=DialogResult.OK,AutoSize=true};
            var cancel=new Button{Text="取消",DialogResult=DialogResult.Cancel,AutoSize=true};
            l.Controls.Add(new Label{Text="学号",AutoSize=true},0,0);l.Controls.Add(user,1,0);
            l.Controls.Add(new Label{Text="认证密码",AutoSize=true},0,1);l.Controls.Add(pass,1,1);
            var note=new Label{Text="账号密码由 Windows DPAPI 加密，仅在本人 Windows 账号下使用。校方验证码仍由本人完成。",Dock=DockStyle.Fill,AutoSize=true};
            l.Controls.Add(note,0,2);l.SetColumnSpan(note,2);l.Controls.Add(cancel,0,3);l.Controls.Add(save,1,3);
            f.Controls.Add(l);f.AcceptButton=save;f.CancelButton=cancel;
            if(f.ShowDialog(this)!=DialogResult.OK)return;
            try{store.SaveLogin(user.Text.Trim(),pass.Text);}
            catch{MessageBox.Show(this,"账号密码为空或无法本机加密保存。");return;}
            finally{user.Clear();pass.Clear();}
        }
        await Eval(viewer,"window.__kebanEnableAutoSync&&window.__kebanEnableAutoSync()");
        // Restart the existing session, never send the credentials to a page whose address has not been verified.
        EndPortal();await OpenSchool(true,false);
    }
    async Task OpenSchool(bool useVPN,bool background) {
        if(closing||sessionClearing||schoolFailurePending)return;
        if(background&&(failurePanel!=null||DateTime.UtcNow<schoolRetryAfter))return;
        if(DateTime.UtcNow<schoolRetryAfter){ShowSchoolFailureCard(lastSchoolFailure,useVPN);return;}
        CloseSchoolFailureCard();
        if(portal!=null) {
            if(!background)Reveal("校方页面已打开");
            return;
        }
        hidden=background;vpn=useVPN;root=null;parts.Clear();plan=new SyncPlan();scans=dashScans=0;
        tryingLogin=loginSent=busy=navActive=false;notBefore=DateTime.UtcNow;
        casTransitionSince=null;casFallbackTried=false;
        portalNav=0;probedNavigation=-1;loginNonce=loginUrl=null;
        int id=++generation;
        var w=new WebView2{Dock=DockStyle.Fill};
        portal=w;
        var panel=new Panel{Dock=DockStyle.Fill,BackColor=Color.White};
        var bar=new FlowLayoutPanel{Height=48,Dock=DockStyle.Top,Padding=new Padding(6,4,6,2),WrapContents=false,BackColor=Color.White};
        status=new Label{AutoSize=true,MaximumSize=new Size(460,40),Text="正在连接学校…",Margin=new Padding(12,7,6,0)};
        bar.Controls.Add(Button("返回",async delegate{EndPortal();await VerifyFlag(false);}));
        bar.Controls.Add(Button("换入口",async delegate{bool next=!vpn;EndPortal();await OpenSchool(next,false);}));
        bar.Controls.Add(Button("记住账号",NativeLoginSetup));bar.Controls.Add(status);
        panel.Controls.Add(w);panel.Controls.Add(bar);portalPanel=panel;Controls.Add(panel);
        if(hidden)panel.SendToBack();else panel.BringToFront();
        try {
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(dir,"school-profile"));
            await w.EnsureCoreWebView2Async(env);
            if(id!=generation||portal!=w)return;
            portalEverUsed=true;var c=w.CoreWebView2;Configure(c,true);
            c.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            c.WebResourceRequested+=(o,e)=>{if(!SchoolPages.Trusted(e.Request.Uri))e.Response=env.CreateWebResourceResponse(null,403,"Blocked","");};
            c.BasicAuthenticationRequested+=(o,e)=>{e.Cancel=true;};
            c.NavigationStarting+=(o,e)=>{
                if(!SchoolPages.Trusted(e.Uri)){e.Cancel=true;return;}
                navActive=true;navStarted=DateTime.UtcNow;portalNav++;
                if(busy&&plan.CanSubmit)plan.Observed(new HashSet<string>(parts.Keys),plan.Target);
                loginNonce=loginUrl=null;
            };
            c.NavigationCompleted+=(o,e)=>HandleSchoolNavigation(id,e);
            c.FrameNavigationStarting+=(o,e)=>{if(!SchoolPages.Trusted(e.Uri)&&e.Uri!="about:blank")e.Cancel=true;};
            c.NewWindowRequested+=(o,e)=>{e.Handled=true;if(SchoolPages.Trusted(e.Uri))c.Navigate(e.Uri);};
            c.ServerCertificateErrorDetected+=(o,e)=>{e.Action=CoreWebView2ServerCertificateErrorAction.Cancel;};
            c.WebMessageReceived+=(o,e)=>{
                if(id!=generation||loginNonce==null||e.Source!=loginUrl||c.Source!=loginUrl||!SchoolPages.PasswordPage(e.Source))return;
                try {
                    var response=Dict(Decode(e.WebMessageAsJson));
                    if(TextValue(response,"nonce")!=loginNonce)return;
                    loginNonce=loginUrl=null;
                    if(TextValue(response,"result")!="submitted"){
                        Reveal("请本人在校方页面完成登录或验证码。");
                    }else if(status!=null)status.Text="已提交，等待校方验证…";
                    notBefore=DateTime.UtcNow.AddMilliseconds(1800);
                }catch{}
            };
            c.Navigate(vpn?SchoolPages.VPN:SchoolPages.DIRECT);poll.Start();
        }catch{if(id==generation)QueueSchoolFailure("暂时无法连接学校，请检查网络后稍后重试。");}
    }
    void HandleSchoolNavigation(int id,CoreWebView2NavigationCompletedEventArgs e){
        if(id!=generation||closing)return;
        navActive=false;notBefore=DateTime.UtcNow.AddMilliseconds(350);
        string friendly=SchoolFailure.Message(e.HttpStatusCode);
        if(friendly!=null){QueueSchoolFailure(friendly);return;}
        if(!e.IsSuccess&&e.WebErrorStatus!=CoreWebView2WebErrorStatus.OperationCanceled)
            QueueSchoolFailure("暂时无法连接学校，请检查网络或校方系统后稍后重试。");
    }
    void QueueSchoolFailure(string message){
        if(closing||schoolFailurePending)return;
        // Invalidate already-dispatched reads/login work before leaving the failing page.
        schoolFailurePending=true;generation++;poll.Stop();loginNonce=loginUrl=null;
        lastAuto=DateTime.UtcNow;schoolRetryAfter=DateTime.UtcNow.AddSeconds(30);lastSchoolFailure=message;
        bool wasHidden=hidden,wasVPN=vpn;
        if(portalPanel!=null)portalPanel.Visible=false;
        BeginInvoke((Action)(async delegate{
            if(closing)return;
            EndPortal();schoolFailurePending=false;
            await VerifyFlag(false);
            if(wasHidden)await Notice(message+" 已保留本机记录。");
            else ShowSchoolFailureCard(message,wasVPN);
        }));
    }
    void CloseSchoolFailureCard(){
        retryTimer.Stop();retryButton=null;
        if(failurePanel!=null){Controls.Remove(failurePanel);failurePanel.Dispose();failurePanel=null;}
        viewer.BringToFront();
    }
    void RefreshRetryButton(){
        if(retryButton==null)return;
        int left=Math.Max(0,(int)Math.Ceiling((schoolRetryAfter-DateTime.UtcNow).TotalSeconds));
        retryButton.Enabled=left==0;retryButton.BackColor=left==0?Color.FromArgb(8,120,245):Color.FromArgb(230,234,241);retryButton.ForeColor=left==0?Color.White:Color.FromArgb(82,97,121);retryButton.Text=left==0?"重新连接":"稍后重试（"+left+" 秒）";
        if(left==0)retryTimer.Stop();
    }
    void ShowSchoolFailureCard(string detail,bool useVPN){
        if(closing)return;
        CloseSchoolFailureCard();
        var panel=new Panel{Dock=DockStyle.Fill,BackColor=Color.FromArgb(244,246,250),AutoScroll=true};
        var card=new Panel{BackColor=Color.White,Width=640,Height=310};
        var body=new TableLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(28,23,28,22),ColumnCount=1,RowCount=5};
        body.RowStyles.Add(new RowStyle(SizeType.Absolute,48));
        body.RowStyles.Add(new RowStyle(SizeType.Absolute,48));
        body.RowStyles.Add(new RowStyle(SizeType.Absolute,62));
        body.RowStyles.Add(new RowStyle(SizeType.Percent,100));
        body.RowStyles.Add(new RowStyle(SizeType.Absolute,50));
        var emblem=new Label{Text="!",ForeColor=Color.FromArgb(8,120,245),Font=new Font(Font.FontFamily,29,FontStyle.Bold),AutoSize=true,Anchor=AnchorStyles.None};
        var title=new Label{Text=detail.Contains("繁忙")||detail.Contains("请求过多")?"教务系统繁忙":"教务系统暂时无法连接",Font=new Font(Font.FontFamily,21,FontStyle.Bold),ForeColor=Color.FromArgb(26,41,66),Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleCenter};
        var explanation=new Label{Text=detail,Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleCenter,ForeColor=Color.FromArgb(82,97,121)};
        var note=new Label{Text="本机已有课表、成绩和学分记录不受影响。应用已暂停本次同步，不会连续自动重试。",Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleCenter,ForeColor=Color.FromArgb(82,97,121)};
        var actions=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.LeftToRight,WrapContents=false};
        var back=Button("返回首页",async delegate{CloseSchoolFailureCard();await VerifyFlag(false);});back.AutoSize=false;back.Width=125;back.Height=40;
        retryButton=Button("稍后重试",async delegate{if(DateTime.UtcNow<schoolRetryAfter)return;CloseSchoolFailureCard();await OpenSchool(useVPN,false);});
        retryButton.AutoSize=false;retryButton.Width=175;retryButton.Height=40;retryButton.BackColor=Color.FromArgb(8,120,245);retryButton.ForeColor=Color.White;
        actions.Controls.Add(back);actions.Controls.Add(retryButton);
        actions.Resize+=delegate{actions.Padding=new Padding(Math.Max(0,(actions.ClientSize.Width-324)/2),0,0,0);};
        body.Controls.Add(emblem,0,0);body.Controls.Add(title,0,1);body.Controls.Add(explanation,0,2);body.Controls.Add(note,0,3);body.Controls.Add(actions,0,4);
        card.Controls.Add(body);panel.Controls.Add(card);
        card.SizeChanged+=delegate{
            using(var outline=new System.Drawing.Drawing2D.GraphicsPath()){
                const int r=22;int w=card.Width,h=card.Height;
                outline.AddArc(0,0,r,r,180,90);outline.AddArc(w-r,0,r,r,270,90);
                outline.AddArc(w-r,h-r,r,r,0,90);outline.AddArc(0,h-r,r,r,90,90);outline.CloseFigure();
                var oldRegion=card.Region;card.Region=new Region(outline);if(oldRegion!=null)oldRegion.Dispose();
            }
        };
        Action layout=delegate{card.Width=Math.Max(400,Math.Min(640,panel.ClientSize.Width-44));card.Left=Math.Max(18,(panel.ClientSize.Width-card.Width)/2);card.Top=Math.Max(20,(panel.ClientSize.Height-card.Height)/2);};
        panel.Resize+=delegate{layout();};failurePanel=panel;Controls.Add(panel);panel.BringToFront();layout();
        RefreshRetryButton();if(!retryButton.Enabled)retryTimer.Start();
    }
    void Reveal(string message) {
        if(portalPanel==null)return;
        hidden=false;portalPanel.BringToFront();if(status!=null)status.Text=message;
        // manual sign-in continues in the verified school page; credentials never passed to the local viewer.
    }
    void EndPortal() {
        generation++;poll.Stop();busy=false;navActive=false;root=null;parts.Clear();
        loginNonce=loginUrl=null;
        if(portalPanel!=null){Controls.Remove(portalPanel);portalPanel.Dispose();}
        portalPanel=null;portal=null;status=null;viewer.BringToFront();
    }
    async Task ClearSession() {
        if(sessionClearing)return;sessionClearing=true;
        bool ok=true;
        try {
            // Clear browser state before tearing down the school control when possible.
            if(portal!=null&&portal.CoreWebView2!=null)
                await portal.CoreWebView2.Profile.ClearBrowsingDataAsync();
            else if(portalEverUsed||Directory.Exists(Path.Combine(dir,"school-profile"))) {
                using(var temp=new WebView2{Visible=false}) {
                    Controls.Add(temp);
                    var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(dir,"school-profile"));
                    await temp.EnsureCoreWebView2Async(env);
                    await temp.CoreWebView2.Profile.ClearBrowsingDataAsync();
                    Controls.Remove(temp);
                }
            }
        }catch{ok=false;}
        finally{EndPortal();}
        try{store.ForgetLogin();store.ForgetSession();}catch{ok=false;}
        sessionClearing=false;await VerifyFlag(false);
        await Notice(ok?"已清除校方登录状态。":"登录状态清除未完成，请退出后重试。");
    }
    async Task LoginIfPossible(int id,string url) {
        if(tryingLogin||loginSent||!SchoolPages.PasswordPage(url))return;
        string[] credential=store.Login();
        if(credential==null)return;
        tryingLogin=true;
        try{
            var c=portal.CoreWebView2;string nonce=Guid.NewGuid().ToString("N");int nav=portalNav;
            string result=await Eval(portal,loginScript+"("+J(url)+","+J(nonce)+")");
            if(generation!=id||portal==null||nav!=portalNav||portal.CoreWebView2.Source!=url)return;
            if(result!="true"){loginSent=true;Reveal("请在校方原页完成登录或验证码。");return;}
            loginNonce=nonce;loginUrl=url;loginDeadline=DateTime.UtcNow.AddSeconds(6);loginSent=true;
            c.PostWebMessageAsJson(J(new {nonce=nonce,account=credential[0],password=credential[1]}));
            if(status!=null)status.Text="正在使用本机账号登录…";
        }catch{if(id==generation)Reveal("登录未完成，请在校方原页操作。");}
        finally{Array.Clear(credential,0,credential.Length);tryingLogin=false;}
    }


    async Task Scan() {
        if(portal==null||portal.CoreWebView2==null||busy||sessionClearing||tryingLogin||DateTime.UtcNow<notBefore)return;
        if(navActive){if(DateTime.UtcNow-navStarted>TimeSpan.FromSeconds(35))await Fail("学校页面连接超时，原记录已保留。");return;}
        string url=portal.CoreWebView2.Source;
        if(!SchoolPages.Trusted(url))return;
        int id=generation,nav=portalNav;
        busy=true;
        try {
            // Some school proxies deliver a Tomcat error document with a 200 status.
            // Only inspect its heading, never export the exception body or credentials.
            if(probedNavigation!=nav){
                probedNavigation=nav;
                string error=await Eval(portal,SchoolFailure.Probe);
                if(id!=generation||portal==null||nav!=portalNav||portal.CoreWebView2.Source!=url)return;
                if(error=="true"){QueueSchoolFailure(SchoolFailure.Message(500));return;}
            }
            if(SchoolPages.CasTransition(url)){
                DateTime now=DateTime.UtcNow;
                if(!casTransitionSince.HasValue)casTransitionSince=now;
                var elapsed=now-casTransitionSince.Value;
                if(elapsed>TimeSpan.FromSeconds(15)){QueueSchoolFailure("统一身份认证连接超时，请切换入口或稍后重试。");return;}
                if(!casFallbackTried&&elapsed>=TimeSpan.FromSeconds(2)){
                    string target=SchoolPages.CasTransitionTarget(url);
                    if(target!=null){casFallbackTried=true;portal.CoreWebView2.Navigate(target);}
                }
                notBefore=now.AddMilliseconds(500);return;
            }
            casTransitionSince=null;
            string academic=SchoolPages.Root(url);
            if(academic==null){
                if(root!=null){root=null;parts.Clear();plan=new SyncPlan();}
                if(SchoolPages.Dashboard(url)&&dashScans++<12){
                    string raw=await Eval(portal,gateway);
                    if(id!=generation||portal==null||nav!=portalNav||portal.CoreWebView2.Source!=url)return;
                    string destination=Decode(raw) as string;
                    if(SchoolPages.Entry(destination)){portal.CoreWebView2.Navigate(destination);notBefore=DateTime.UtcNow.AddSeconds(1);}
                    else if(destination=="card")notBefore=DateTime.UtcNow.AddSeconds(2);
                    else if(dashScans==12)Reveal("请点击校方教务系统入口。");
                    return;
                }
                if(SchoolPages.PasswordPage(url)&&!loginSent&&store.Login()!=null) {
                    await LoginIfPossible(id,url);
                    if(id!=generation)return;
                    notBefore=DateTime.UtcNow.AddSeconds(2);
                    return;
                }
                if(loginNonce!=null&&DateTime.UtcNow<loginDeadline)return;
                if(loginNonce!=null)loginNonce=loginUrl=null;
                Reveal("请在校方原页登录或完成验证。");
                return;
            }
            if(root!=academic){root=academic;parts.Clear();plan=new SyncPlan();scans=0;}
            if(++scans>145){await Fail("同步超时，原记录已保留。");return;}
            string term=TextValue(Dict(Get(parts,"courses")),"term");
            var opts=new {visited=parts.Keys.ToArray(),target=plan.Target,allowQuery=plan.CanSubmit,term=term};
            var rawInfo=await Eval(portal,"(function(options){'use strict';\n"+reader+"\nreturn readAcademicPage(createKebanCore(),options);})("+J(opts)+")");
            if(id!=generation||portal==null)return;
            if(nav!=portalNav||portal.CoreWebView2.Source!=url){
                if(plan.CanSubmit)plan.Observed(new HashSet<string>(parts.Keys),plan.Target);
                return;
            }
            var info=Dict(Decode(rawInfo));
            if(info==null){await Proceed(plan.Next(new HashSet<string>(parts.Keys)));return;}
            if(Yes(info,"login")){root=null;parts.Clear();plan=new SyncPlan();Reveal("请在校方页面重新登录。");return;}
            if(!Yes(info,"ready")&&parts.Count==0&&plan.Target==""){notBefore=DateTime.UtcNow.AddSeconds(1);return;}
            var segment=Dict(Get(info,"parts"))??new Dictionary<string,object>();
            if(plan.Target==""){segment.Remove("courses");segment.Remove("calendar");}
            if(plan.Target=="courses"){
                var sample=Get(segment,"courses");
                if(!plan.Stable(sample==null?null:J(sample),DateTime.UtcNow.Ticks/TimeSpan.TicksPerMillisecond))segment.Remove("courses");
            }
            foreach(string k in SchoolPages.All)if(!parts.ContainsKey(k)&&Get(segment,k)!=null)parts[k]=segment[k];
            if(status!=null)status.Text="已读取 "+parts.Count+" 项，正在同步…";
            await Proceed(plan.Observed(new HashSet<string>(parts.Keys),TextValue(info,"query")));
        }catch{if(id==generation){var ignored=Fail("教务内容未通过检查，原记录已保留。");}}
        finally{if(id==generation)busy=false;}
    }
    async Task Proceed(string next) {
        if(portal==null)return;
        if(next=="wait"){notBefore=DateTime.UtcNow.AddMilliseconds(480);return;}
        if(next=="done"||next=="missing"){
            if(next=="missing"&&(hidden||!parts.ContainsKey("courses")||!parts.ContainsKey("calendar"))){await Fail("核心数据未完整读取，原记录已保留。");return;}
            string payload=J(parts);if(payload.Length>1800000){await Fail("同步数据过大，原记录已保留。");return;}
            bool wasHidden=hidden, wasVPN=vpn;
            if(next=="done")try{store.RememberSession();}catch{}
            EndPortal();await VerifyFlag(false);
            await Eval(viewer,"window.receiveSchool("+J(payload)+","+(wasVPN?"true":"false")+","+(wasHidden?"true":"false")+")");
            return;
        }
        string destination=SchoolPages.Route(root,next);
        if(destination==null){await Fail("无法确认教务入口。");return;}
        portal.CoreWebView2.Navigate(destination);notBefore=DateTime.UtcNow.AddSeconds(1);
    }
    async Task Fail(string message){EndPortal();await VerifyFlag(false);await Notice(message);}
    async Task SmokeSchoolFailure(string record){
        // Real WebView2 navigation against a test-only HTTPS virtual response. No school or external requests.
        var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(dir,"error-test-profile"));
        var w=new WebView2{Dock=DockStyle.Fill};var panel=new Panel{Dock=DockStyle.Fill};panel.Controls.Add(w);Controls.Add(panel);panel.BringToFront();
        portal=w;portalPanel=panel;hidden=false;vpn=true;int id=++generation;
        await w.EnsureCoreWebView2Async(env);var c=w.CoreWebView2;Configure(c,false);
        c.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
        c.WebResourceRequested+=(o,e)=>{var bytes=Encoding.UTF8.GetBytes("<html><h1>HTTP Status 500 -</h1><p>Synthetic Tomcat exception</p></html>");e.Response=env.CreateWebResourceResponse(new MemoryStream(bytes),500,"Internal Server Error","Content-Type: text/html");};
        c.NavigationCompleted+=(o,e)=>HandleSchoolNavigation(id,e);
        navActive=true;navStarted=DateTime.UtcNow;poll.Start();c.Navigate("https://keban-smoke.invalid/");
        for(int i=0;i<120&&failurePanel==null;i++)await Task.Delay(100);
        if(failurePanel==null||poll.Enabled||portal!=null||retryButton==null||retryButton.Enabled||schoolFailurePending)throw new Exception("HTTP 500 not handled");
        if(!lastSchoolFailure.Contains("教务系统繁忙")||store.Execute("[\"read\",false]")!=record)throw new Exception("error preserves records");
        using(var image=new Bitmap(failurePanel.Width,failurePanel.Height)){failurePanel.DrawToBitmap(image,new Rectangle(Point.Empty,image.Size));image.Save(Path.Combine(dir,"school-error-smoke.png"));}
        schoolRetryAfter=DateTime.UtcNow.AddSeconds(-1);RefreshRetryButton();if(!retryButton.Enabled)throw new Exception("retry did not re-enable");
        CloseSchoolFailureCard();
    }
    async Task SmokeTest() {
        try{
            // Use a separate test-only profile; do not access the school or real records.
            var initial=Decode(await Eval(viewer,"document.querySelector('#screen').innerText")) as string;
            if(initial==null||!initial.Contains("广财学伴")||!initial.Contains("登录并同步全部")||initial.Contains("无法安全读取"))throw new Exception("welcome");
            Width=1600;await Task.Delay(500);
            var desktopLayout=Decode(await Eval(viewer,"document.documentElement.classList.contains('windows-client')&&getComputedStyle(document.querySelector('.welcomePanel')).display==='grid'&&document.documentElement.scrollWidth<=innerWidth")) as bool?;
            if(desktopLayout!=true)throw new Exception("desktop welcome layout "+await Eval(viewer,"JSON.stringify({width:innerWidth,scroll:document.documentElement.scrollWidth,display:getComputedStyle(document.querySelector('.welcomePanel')).display,desktop:document.documentElement.className})"));
            using(var stream=File.Create(Path.Combine(dir,"welcome-wide.png")))await viewer.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            Width=760;await Task.Delay(450);
            if(!Object.Equals(Decode(await Eval(viewer,"document.documentElement.scrollWidth<=innerWidth&&getComputedStyle(document.querySelector('.welcomePanel')).display!=='grid'")),true))throw new Exception("narrow welcome layout");
            using(var stream=File.Create(Path.Combine(dir,"welcome-narrow.png")))await viewer.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            Width=1140;await Task.Delay(300);
            var payload=new {
                courses=new {term="2026-2027-1",courses=new[]{new{name="测试运营管理",day=3,first=1,last=2,weeks="1-18"}}},
                calendar=new {term="2026-2027-1",start="2026-09-07"},
                curriculum=new {targets=new Dictionary<string,int>{{"通识课必修",51}},total=51},
                progress=new[]{
                    new{name="体育课必修",need=8,done=4.0,items=new[]{new{name="测试体育",credit=4.0,acquired=4.0,sub="体育类",quota=8.0}}},
                    new{name="通识课必修",need=43,done=41.5,items=new[]{
                        new{name="测试运营管理",credit=2.0,acquired=2.0,sub="思政二类",quota=2.0},
                        new{name="测试课程甲",credit=17.0,acquired=17.0,sub="思政一类",quota=18.0},
                        new{name="测试课程乙",credit=10.0,acquired=10.0,sub="外语类",quota=10.0},
                        new{name="测试课程丙",credit=12.5,acquired=12.5,sub="综合类",quota=13.0}}}},
                grades=new {grades=new[]{new{name="测试运营管理",score="82",credit=2}}}
            };
            await Eval(viewer,"window.receiveSchool("+J(J(payload))+",true,false)");
            string record=store.Execute("[\"read\",false]");
            if(!record.StartsWith("data:")||!record.Contains("测试运营管理"))throw new Exception("save");
            await Eval(viewer,"document.querySelector('[data-a=\"progress\"]').click()");
            var progressText=Decode(await Eval(viewer,"document.querySelector('#screen').innerText")) as string;
            if(progressText==null||!progressText.Contains("5.5")||!progressText.Contains("43 学分"))throw new Exception("credit totals");
            await Eval(viewer,"document.querySelector('[data-a=\"module:1\"]').click()");
            var detail=Decode(await Eval(viewer,"document.querySelector('#sheet').innerText")) as string;
            if(detail==null||!detail.Contains("41.5")||!detail.Contains("43 学分")||!detail.Contains("还差 1.5")||!detail.Contains("体育 8 学分"))throw new Exception("credit breakdown");
            using(var stream=File.Create(Path.Combine(dir,"credit-smoke.png")))await viewer.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            await Eval(viewer,"document.querySelector('#sheet [data-a=\"close\"]').click()");
            await Eval(viewer,"document.querySelector('[data-a=\"table\"]').click()");
            var table=Decode(await Eval(viewer,"document.querySelector('#screen').innerText")) as string;
            if(table==null||!table.Contains("课程表")||!table.Contains("测试运营管理"))throw new Exception("table");
            using(var stream=File.Create(Path.Combine(dir,"windows-smoke.png")))await viewer.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
            await Eval(viewer,"document.querySelector('[data-a=\"settings\"]').click()");
            var sheet=Decode(await Eval(viewer,"document.querySelector('#sheet').innerText")) as string;
            if(sheet==null||!sheet.Contains("校区")||!sheet.Contains("自动登录"))throw new Exception("settings");
            await SmokeSchoolFailure(record);
            File.WriteAllText(Path.Combine(dir,"smoke-result.txt"),"PASS welcome, native vault, simulated school import, credit breakdown, timetable, settings, actual WebView2 HTTP 500, cooldown and retained records",Encoding.UTF8);
        }catch(Exception e){File.WriteAllText(Path.Combine(dir,"smoke-result.txt"),"FAIL "+e.Message,Encoding.UTF8);Environment.ExitCode=1;}
        Close();
    }
}
