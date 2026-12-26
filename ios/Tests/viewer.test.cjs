const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const dir = path.join(__dirname, '../build/Viewer');
const script = ['core.js','app.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
function app({data=null, error=''}={}) {
 const events={}, nodes={}, calls=[], commands=[];
 const el=id=>nodes[id]??={content:id==='meta[name=client]'?'ios':'',innerHTML:'',textContent:'',open:false,
   querySelector:el,close(){this.open=false;},showModal(){this.open=true;}};
 const ctx={document:{querySelector:el,addEventListener(name,fn){events[name]=fn;}},
  window:{scrollTo(){},addEventListener(){},prompt(label,input){
   assert.equal(label,'keban.vault');
   const [op,value]=JSON.parse(input);calls.push(op);
   if(op===error)return 'error';
   if(op==='read')return data?'data:'+data:'empty';
   if(op==='save')data=value;
   if(op==='wipe')data=null;
   return 'ok';
  },webkit:{messageHandlers:{kebanCommand:{postMessage(value){commands.push(value);}}}}},
  FormData:class{constructor(data){return Object.entries(data.fields);}},
  get localStorage(){throw Error('iOS must not access browser storage');},
  setInterval(){},setTimeout(){},clearTimeout(){},matchMedia:()=>({matches:true}),location:{href:''}};
 vm.runInNewContext(script,ctx);
 const click=a=>events.click({target:{closest(){return {dataset:{a}};}}});
 return {el,ctx,calls,commands,click,events,html:()=>el('#screen').innerHTML,sheet:()=>el('#sheet').innerHTML,state:()=>JSON.parse(data||'null')};
}
test('iOS first launch has a genuine native bridge and opt-in login; no browser storage',()=>{
 const p=app();
 assert.deepEqual(p.calls,['read','ready']);assert.deepEqual(p.commands,[]);
 assert.match(p.html(),/广财学伴/);assert.match(p.html(),/登录并同步全部/);assert.match(p.html(),/记住账号/);
 p.click('web');p.click('loginSetup');p.click('secure');
 assert.deepEqual(p.commands,['web-auto','login-setup','direct-auto']);
 assert.equal(p.ctx.location.href,'');
});
test('iOS shared records use native persistence; incomplete data cannot overwrite without review',()=>{
 const p=app();
 const records={courses:{term:'2026-2027-1',courses:[{name:'测试课程',day:3,first:1,last:2,weeks:'1-18'}]},
  calendar:{term:'2026-2027-1',start:'2026-09-07'},curriculum:{targets:{甲:3},total:3},
  progress:[{name:'甲',need:3,done:1,items:[{name:'课程甲',credit:1,acquired:1}]}],grades:{grades:[{name:'课程甲',score:'82',credit:1}]}};
 p.ctx.window.receiveSchool(JSON.stringify(records));
 assert.equal(p.state().plans[0].done,1);
 assert.ok(p.calls.includes('save'));
 p.click('table');assert.match(p.html(),/测试课程/);
 delete records.grades;records.progress[0].done=2;
 p.ctx.window.receiveSchool(JSON.stringify(records));
 assert.equal(p.state().plans[0].done,1);assert.match(p.sheet(),/核对同步内容/);
 p.click('close');p.click('settings');p.click('clear');p.click('clearAll');
 assert.equal(p.state(),null);assert.equal(p.commands.at(-1),'logout');
});
test('iOS broken native store blocks sync and preserves data',()=>{
 const p=app({error:'read'});
 assert.match(p.html(),/暂停导入和同步/);
 assert.deepEqual(p.calls,['read']);assert.deepEqual(p.commands,[]);
});
test('iOS update is native informational action, never APK download',()=>{
 const p=app({data:JSON.stringify({grades:[],plans:[{name:'总学分',need:10,done:2}],courses:[],autoSync:false})});
 p.click('settings');p.click('checkupdate');
 assert.equal(p.commands.at(-1),'check-update');assert.equal(p.ctx.location.href,'');assert.doesNotMatch(p.sheet(),/下载安装包/);
});

test('iOS 新二课导入：外部浏览器命令及独立成绩单复制值，确认后通过原生存储',()=>{
 const p=app();
 p.click('secondView');p.click('secondImport');p.click('secondBrowser:progress');p.click('secondBrowser:transcript');
 assert.deepEqual(p.commands,['second-progress','second-transcript']);
 p.events.submit({preventDefault(){},target:{id:'secondImportForm',fields:{progressText:'',transcriptText:'获得总学分 : 7 查看详情 >'},querySelector:p.el}});
 assert.equal(p.state(),null);assert.match(p.sheet(),/核对二课导入/);
 p.click('secondConfirm');assert.equal(p.state().secondClass.transcript.total,7);
 assert.deepEqual(p.state().plans,[]);assert.ok(p.calls.includes('save'));
});
