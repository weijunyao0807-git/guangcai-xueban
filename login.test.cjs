// Synthetic fixtures only. No browser profile or account is used.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'login.js'),'utf8');
const here='https://sec.gdufe.edu.cn/webvpn/A/B/authserver/login?service=example';
function fixture(desktop=false){
 const listeners={},messages=[],delayed=[],events=[];
 const window={isSecureContext:true,addEventListener(k,v){listeners[k]=v;},removeEventListener(k){delete listeners[k];}};
 window.top=window;
 const node={isConnected:true,getClientRects(){return [1];},getAttribute(){return 'javascript:void(0);';},hasAttribute(){return false;},dispatchEvent(e){events.push(e.type);},focus(){},blur(){}};
 const secret={...node,name:desktop?'passwordText':'userPassword'},user={...node},button={...node,click(){events.push('click');}};
 const f={captcha:false,ambiguous:false};
 const form={id:desktop?'pwdFromId':'loginFromId',method:'post',action:here.split('?')[0],querySelectorAll(s){
   if(s.includes('captcha'))return f.captcha?[{...node}]:[];
   if(s.includes('username'))return f.ambiguous?[user,user]:[user];
   if(s.includes('password'))return [secret];
   if(s==='a#login_submit')return [button];
   throw Error('Unexpected selector');
 }};
 secret.form=user.form=form;
 const document={querySelector(){return null;},querySelectorAll(s){assert.equal(s,'#pwdLoginDiv form.loginFromClass');return [form];}};
 const location={href:here},port={postMessage(x){messages.push(x);},close(){this.closed=true;}};
 const prepare=vm.runInNewContext(code,{window,document,location,URL,getComputedStyle:()=>({visibility:'visible'}),
  Event:class{constructor(type){this.type=type;}},setTimeout:(fn,ms)=>delayed.push([fn,ms]),performance:{now:()=>0}});
 return Object.assign(f,{user,secret,events,messages,form,button,window,location,listeners,delayed,port,prepare,
  attach(){listeners.message({data:'tag',ports:[port],stopImmediatePropagation(){}});},
  input(){port.onmessage({data:'test-user\nlocal "fixture" \\ 仅供测试'});},
  tick(){for(const [fn,ms] of delayed)if(ms<1000)fn();}
 });
}
test('只做布局核对时不接收内容，手机和桌面表单均只提交一次',()=>{
 for(const desktop of [true,false]){
  const f=fixture(desktop);
  assert.ok(f.prepare(here,'',''));assert.equal(f.listeners.message,undefined);
  assert.ok(f.prepare(here,'tag','proof'));f.attach();assert.deepEqual(f.messages,['proof']);
  assert.equal(f.user.value,undefined);f.input();assert.equal(f.port.onmessage,null);
  assert.equal(f.secret.value,'local "fixture" \\ 仅供测试');assert.equal(f.user.value,'test-user');
  assert.ok(!f.events.includes('click'));f.tick();f.tick();
  assert.equal(f.events.filter(x=>x==='click').length,1);
  assert.deepEqual(f.messages,['proof','submitted']);assert.ok(f.port.closed);
 }
});
test('学校显示验证码时停止自动提交，交回学校页面',()=>{
 const f=fixture();f.prepare(here,'tag','proof');f.attach();f.input();f.captcha=true;f.tick();
 assert.deepEqual(f.messages,['proof','challenge']);assert.ok(!f.events.includes('click'));
});
test('阻止错误的表单、明文、非本人窗口、重复字段及表单目标变化',()=>{
 for(const change of [f=>f.form.action='http://sec.gdufe.edu.cn/',f=>f.form.method='get',f=>f.form.target='_blank',
  f=>f.form.action+='?different=true',f=>f.form.action+='/x',f=>f.form.action='https://example.invalid/authserver/login',
  f=>f.secret.name='unknown',f=>f.form.id='phoneFromId',f=>f.window.top={},f=>f.window.isSecureContext=false,
  f=>f.location.href+='#other',f=>f.ambiguous=true,f=>f.user.readOnly=true,f=>f.secret.isConnected=false]){
  const f=fixture();change(f);assert.equal(f.prepare(here,'tag','proof'),false);assert.equal(f.secret.value,undefined);
 }
});
test('页面变化、超时及离开页面不会继续提交，没有重放',()=>{
 for(const phase of ['before','after','closed','timeout']){
  const f=fixture();assert.ok(f.prepare(here,'tag','proof'));f.attach();
  if(phase==='before')f.form.action+='/x';
  f.input();
  if(phase==='after')f.location.href+='#other';
  if(phase==='closed')f.listeners.pagehide();
  if(phase==='timeout')f.delayed.find(x=>x[1]>1000)[0]();
  f.tick();assert.ok(!f.events.includes('click'));assert.ok(f.port.closed);
  if(phase==='before')assert.equal(f.secret.value,undefined);
 }
});
test('快捷登录代码不向页面广播输入、不把密码拼进脚本，凭据只经私密端口与加密库且不直接发请求',()=>{
 const java=file=>fs.readFileSync(path.join(__dirname,'src',file+'.java'),'utf8');
 const native=java('LoginPanel'),activity=java('MainActivity');
 assert.doesNotMatch(code,/eval\(|localStorage|sessionStorage|document\.cookie|console\.|fetch\(|XMLHttpRequest|\.submit\(/);
 assert.doesNotMatch(native,/getSharedPreferences|Log\.|System\.out|evaluateJavascript\([^\n]*(password|account)\.getText/);
 assert.match(native,/bound\.postMessage/);assert.match(native,/finally\{erase\(\);\}/);
 assert.match(native,/Uri\.parse\("https:\/\/sec\.gdufe\.edu\.cn"\)/);
 assert.doesNotMatch(activity,/FLAG_SECURE|addJavascriptInterface|getCookie\(/);
 assert.match(activity,/if\(remembered\)load\.run\(\);else clearBrowser\(load\)/);
 assert.match(activity,/forgetSession\(\);forgetLogin\(\);closePortal\(\)/);
 assert.match(activity,/Vault\.account\(this\)/);assert.match(activity,/Vault\.credential\(this\)/);
 assert.match(native,/owner\.rememberCredential\(name,password\.getText\(\)\.toString\(\)\)/);assert.match(native,/owner\.rememberAccount\(name\)/);
 assert.match(native,/void startAuto\(\)/);assert.match(activity,/login\.startAuto\(\)/);
 assert.match(activity,/setRecentsScreenshotEnabled\(false\)/);
 assert.match(activity,/"auto-web"\.equals\(cmd\)/);assert.match(activity,/private void autoSync\(boolean vpn\)/);
 assert.match(activity,/boolean hasSecret=savedSecret!=null&&!savedSecret\.isEmpty\(\);/);assert.match(activity,/if\(!hasSecret&&!remembered\)return;/);assert.match(activity,/if\(!loginLoaded\)\{pendingAuto=true/);
 assert.match(activity,/protected void onResume\(\)/);assert.match(activity,/__kebanResume/);
 const viewer=fs.readFileSync(path.join(__dirname,'viewer/dist/app.js'),'utf8');
 assert.match(viewer,/window\.__kebanResume=\(\)=>autoSync\(\)/);assert.match(viewer,/Date\.now\(\)-lastAuto<600000/);
 assert.match(activity,/private void autoSync\(boolean vpn\)/);assert.match(activity,/openPortal\(vpn,true\)/);
 assert.match(activity,/notify|UPDATE_API/);
 assert.doesNotMatch(viewer,/fetch\(|XMLHttpRequest/);
});

test('已提交登录不关闭后台 WebView，保留当前认证步骤且不重复发送凭据',()=>{
 const fs=require('node:fs'),path=require('node:path'),java=f=>fs.readFileSync(path.join(__dirname,'src',f+'.java'),'utf8');
 const panel=java('LoginPanel'),a=java('MainActivity'),setup=java('CredentialSetup');
 assert.match(panel,/sent&&"submitted".equals\(data\)\)\{owner.loginSubmitted\(LoginPanel.this\)/);
 assert.match(a,/void loginSubmitted\(LoginPanel panel\)/);
 assert.match(a,/if\(hiddenSync\)requireVerification\(/);
 assert.match(a,/root.bringChildToFront\(overlay\)/);
 assert.match(a,/credentialVault.save\(payload\);[\s\S]*payload.equals\(credentialVault.load\(\)\)/);
 assert.match(setup,/WindowManager.LayoutParams.FLAG_SECURE/);
 assert.doesNotMatch(setup,/getSharedPreferences|evaluateJavascript|postWebMessage|Log\./);
});
