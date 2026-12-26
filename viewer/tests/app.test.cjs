const test=require('node:test'),assert=require('node:assert/strict');
const {context}=require('./harness.cjs');
const key='keban.v2';
function noRecords(p){
 assert.equal(p.el('#bar').innerHTML,'');
 assert.doesNotMatch(p.html(),/今日课程|已获|还差|第\s*\d+\s*周|学期课表|%|72%|课程甲|示例数据|示例作息|FIRST_USER|108|2026-/);
 assert.match(p.html(),/广财学伴/);
 assert.doesNotMatch(p.html(),/type="password"|sec\.gdufe\.edu\.cn/);
}
test('新装没有课程、成绩、学分、默认学期或空仪表盘，也不会自动联网',()=>{
 const p=context();noRecords(p);
 assert.equal(p.store.size,0);assert.equal(p.ctx.location.href,'');
 assert.match(p.html(),/登录并同步全部/);assert.match(p.html(),/HTTPS/);
 p.click('how');assert.match(p.sheet(),/VPN 客户端/);
 p.click('close');p.click('secure');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/direct-auto');
 noRecords(p);
});
test('升级时移除旧体验内容和备份，不删除本人保存的数据',()=>{
 const old={demo:true,courses:[{name:'FIRST_USER'}],plans:[{name:'总学分',need:81,done:36}],grades:[]};
 const p=context({initial:[[key,JSON.stringify(old)],[key+'.prev',JSON.stringify(old)]]});
 noRecords(p);assert.equal(p.store.size,0);
 const real={demo:false,courses:[],grades:[],plans:[{name:'总学分',need:81,done:36}]};
 const q=context({initial:[[key,JSON.stringify(real)],[key+'.prev',JSON.stringify(old)]]});
 assert.match(q.html(),/还差<\/span><b>45/);assert.equal(q.store.has(key+'.prev'),false);
 q.click('settings');assert.doesNotMatch(q.sheet(),/恢复上一版/);
});
test('首次登录一步启动全部查询，旧版关闭自动同步的偏好不再阻塞',()=>{
 const p=context({initial:[[key+'.auto','off']]});noRecords(p);
 assert.doesNotMatch(p.html(),/id="auto"|读取本页|手动同步/);
 p.click('web');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/web-auto');
 assert.equal(p.el('#sheet').open,false);assert.equal(p.store.size,0);assert.equal(p.state(),null);
 const q=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],auto:false})});
 q.click('sync');assert.equal(q.ctx.location.href,'https://keban.invalid/cmd/web-auto');assert.equal(q.el('#sheet').open,false);
 q.click('secure');assert.equal(q.ctx.location.href,'https://keban.invalid/cmd/direct-auto');
});
test('网页预览不预填内容，不主动联系教务，不持久化成绩',()=>{
 const p=context({native:false});noRecords(p);
 assert.match(p.html(),/导入我的数据/);p.click('sync');assert.doesNotMatch(p.sheet(),/http:|https:|\.gdufe\.edu\.cn/);
 for(const k of ['plans','courses','grades']){p.click('paste:'+k);assert.doesNotMatch(p.sheet(),/填入格式示例|管理学|博学楼|150\\t108/);}
 record(p,2);assert.match(p.html(),/还差<\/span><b>1/);
 assert.equal(p.store.size,0);assert.deepEqual(p.calls,[]);noRecords(context({native:false,initial:p.store}));
});
function record(p,done){
 p.events.submit({preventDefault(){},target:{id:'edit',fields:{kind:'plans',idx:'-1',name:'总学分',need:'3',done:String(done)},querySelector:p.el}});
}
test('空响应、解析失败和撤销预览时仍保留无记录登录页',()=>{
 const p=context();p.ctx.window.receiveSchool('{}');noRecords(p);assert.equal(p.state(),null);
 p.click('close');p.ctx.window.receiveSchool('not json');noRecords(p);assert.equal(p.state(),null);
 p.ctx.window.receiveSchool(JSON.stringify({grades:{grades:[{name:'课程甲',score:'85',credit:3}]}}));
 p.click('close');noRecords(p);assert.equal(p.state(),null);
});
test('退出登录同时清理本机记录、上次备份和筛选内容，再打开没有残留数据',()=>{
 const real={grades:[{name:'FIRST_USER',term:'第一学期',credit:3,score:'82',type:'必修'}],plans:[],courses:[],auto:true};
 const p=context({initial:[[key,JSON.stringify(real)],[key+'.prev',JSON.stringify(real)]]});
 p.click('progress');assert.match(p.html(),/FIRST_USER/);p.click('settings');p.click('clear');
 assert.match(p.sheet(),/确认退出并清除/);
 p.click('clearAll');assert.equal(p.state(),null);assert.equal(p.store.size,0);
 assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/logout');noRecords(p);noRecords(context({initial:p.store}));
});
test('当五项均一致时自动更新，不完整的读取保留旧数据，导入文本只当文字显示',()=>{
 const p=context(),name='<img src=bad onerror=bad>';
 const parts={courses:{term:'2026-2027-1',courses:[{name,day:3,first:1,last:2,weeks:'1-18'}]},
  calendar:{term:'2026-2027-1',start:'2026-09-07'},curriculum:{targets:{甲:3},total:3},progress:[{name:'甲',need:3,done:1,items:[{name:'课程甲',credit:1,acquired:1}]}],
  grades:{grades:[{name:'课程甲',score:'82',credit:1}]}};
 const send=()=>p.ctx.window.receiveSchool(JSON.stringify(parts));
 send();assert.equal(p.state().plans[0].need,3);assert.equal(Object.hasOwn(p.state(),'demo'),false);
 p.click('table');assert.doesNotMatch(p.html(),/<img src=bad/);assert.match(p.html(),/&lt;img/);
 parts.progress[0].done=2;delete parts.grades;send();
 assert.equal(p.state().plans[0].done,1);assert.match(p.sheet(),/核对同步内容/);
 p.click('confirm');assert.equal(p.state().plans[0].done,2);assert.equal(p.state().grades.length,1);
 p.click('settings');assert.doesNotMatch(p.sheet(),/恢复上一版/);assert.equal(p.store.size,0);
 p.click('clearAll');assert.equal(p.state(),null);noRecords(p);
});
test('旧版记录安全转换后移除明文，密文优先，迁移失败保留原资料并暂停同步',()=>{
 const record=JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:60}],extra:0,other:'discard'});
 const initial=[[key,record],[key+'.prev',record],[key+'.auto','off']];
 const p=context({initial});
 assert.equal(p.store.size,0);assert.equal(p.state().plans[0].done,60);assert.equal('other' in p.state(),false);
 assert.deepEqual(p.calls,['read','save','ready']);
 const q=context({initial,encrypted:record.replace('60','61')});
 assert.equal(q.state().plans[0].done,61);assert.equal(q.store.size,0);assert.deepEqual(q.calls,['read','ready']);
 const failed=context({initial,fail:'save'});
 assert.equal(failed.store.get(key),record);assert.match(failed.html(),/暂停导入和同步/);assert.doesNotMatch(failed.html(),/登录并同步全部/);
 assert.equal(failed.state(),null);assert.equal(failed.calls.includes('ready'),false);
});
test('验证锁屏之前和密文损坏时，不展示成绩也不覆盖原文件',()=>{
 const data=JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:61}]});
 for(const mode of ['locked','error','data:bad-json']){
  const p=context({mode,encrypted:data});noRecords(p);
  assert.equal(p.state().plans[0].done,61);assert.doesNotMatch(p.html(),/登录并同步全部/);assert.deepEqual(p.calls,['read']);
 }
});
test('兼容旧版临时模式，保存失败不丢弃原记录',()=>{
 const p=context({mode:'temporary'});assert.match(p.html(),/未设置手机锁屏/);
 record(p,2);assert.match(p.html(),/还差<\/span><b>1/);assert.equal(p.state(),null);assert.equal(p.store.size,0);
 const fail=context({fail:'save'});record(fail,2);noRecords(fail);assert.equal(fail.store.size,0);
 assert.match(fail.el('#flash').textContent,/本机记录保存失败/);
});
test('网页不会自动展现旧版账号，用户确认后仅临时打开并清理旧版记录',()=>{
 const data=JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:61}]});
 const p=context({native:false,initial:[[key,data],[key+'.prev',data]]});
 noRecords(p);assert.match(p.html(),/处理旧版/);p.click('legacy');p.click('legacyOpen');
 assert.match(p.html(),/还差<\/span><b>29/);assert.equal(p.store.size,0);assert.equal(p.calls.length,0);
});
test('个人编辑的撤销只保留在内存中，退出后清除，删除失败不误报退出成功',()=>{
 const v=JSON.stringify({courses:[],grades:[],plans:[{name:'专业分类',need:20,done:12}]});
 const p=context({encrypted:v});record(p,2);p.click('settings');assert.match(p.sheet(),/恢复上一版/);
 const reopened=context({encrypted:JSON.stringify(p.state())});reopened.click('settings');assert.doesNotMatch(reopened.sheet(),/恢复上一版/);
 p.click('restore');assert.equal(p.state().plans.length,1);p.click('clearAll');p.click('restore');noRecords(p);
 const f=context({encrypted:v,fail:'wipe'});assert.equal(f.ctx.location.href,'https://keban.invalid/cmd/auto-web');f.ctx.location.href='';f.click('clearAll');assert.match(f.html(),/无法确认清除/);assert.equal(f.ctx.location.href,'');
});
test('校区只保留广州校区和佛山校区：设置项只显示校区名，不显示作息与开始时间说明',()=>{
 const base={term:'2026-2027-1',start:'2026-09-07',courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false};
 const p=context({encrypted:JSON.stringify(base)});
 p.click('settings');assert.match(p.sheet(),/>广州校区</);
 assert.doesNotMatch(p.sheet(),/作息|节次时间|仅显示节次|自定义上课时间|8:00 开始|8:30 开始/);
 p.click('times');assert.match(p.sheet(),/>广州校区<\/button>/);assert.match(p.sheet(),/>佛山校区<\/button>/);assert.doesNotMatch(p.sheet(),/作息|<small>|（|）|确认时间|只显示节次|8:00 开始|8:30 开始/);assert.match(p.sheet(),/选择所在校区即可切换。/);
 p.click('area:gz');assert.equal(p.state().periods.length,12);assert.equal(p.state().periods[0],'08:00-08:45');assert.equal(p.state().periods[11],'21:25-22:10');assert.equal(p.el('#flash').textContent,'已切换为广州校区');assert.match(p.sheet(),/data-a="area:gz"[^>]*class="selected"|class="selected"[^>]*data-a="area:gz"/);
 p.click('area:fs');assert.equal(p.state().periods[0],'08:30-09:15');assert.equal(p.state().periods[3],'11:05-11:50');assert.equal(p.state().periods[8],'18:30-19:15');assert.equal(p.state().periods[11],'21:05-21:50');assert.equal(p.el('#flash').textContent,'已切换为佛山校区');
 p.click('close');p.click('settings');assert.match(p.sheet(),/>佛山校区</);assert.doesNotMatch(p.sheet(),/作息|8:00 开始|8:30 开始/);
 p.click('close');p.click('table');assert.match(p.html(),/08:30/);
})
test('教学周只保留到第 18 周：不出现 19 周以后，翻页也停在 18 周',()=>{
 const base={term:'2026-2027-1',start:'2026-09-07',courses:[{name:'课程甲',day:1,first:1,last:2,weeks:'1-16'}],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false};
 const p=context({encrypted:JSON.stringify(base)});
 p.click('table');p.click('weeks');const sh=p.sheet();
 assert.match(sh,/data-a="week:18"/);assert.doesNotMatch(sh,/data-a="week:19"/);assert.doesNotMatch(sh,/data-a="week:30"/);
 for(let i=0;i<40;i++)p.click('next');assert.match(p.html(),/第 18 周/);assert.doesNotMatch(p.html(),/第 19 周/);
 const late=context({encrypted:JSON.stringify({...base,courses:[{name:'课程乙',day:2,first:1,last:2,weeks:'1-20'}]})});
 late.click('table');late.click('weeks');assert.doesNotMatch(late.sheet(),/data-a="week:19"|data-a="week:20"/);
 for(let i=0;i<40;i++)late.click('next');assert.match(late.html(),/第 18 周/);
})
test('每个学期教学周固定 1–18 循环：手动录入超过 18 周的课程会被拒绝',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false})});
 p.events.submit({preventDefault(){},target:{id:'edit',fields:{kind:'courses',idx:'-1',name:'课程甲',day:'1',period:'1-2',weeks:'1-20'},querySelector:p.el}});
 assert.match(p.el('.error').textContent,/1–18 周/);assert.equal(p.state().courses.length,0);
 p.events.submit({preventDefault(){},target:{id:'edit',fields:{kind:'courses',idx:'-1',name:'课程甲',day:'1',period:'1-2',weeks:'1-18'},querySelector:p.el}});
 assert.equal(p.state().courses.length,1);assert.equal(p.state().courses[0].weeks,'1-18');
})
test('已有记录且开启自动同步时打开应用即自动联网同步，关闭后不联网',()=>{
 const on=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}]})});
 assert.equal(on.ctx.location.href,'https://keban.invalid/cmd/auto-web');
 on.ctx.location.href='';on.ctx.window.__kebanResume();assert.equal(on.ctx.location.href,'');
 on.click('settings');assert.match(on.sheet(),/打开应用自动同步/);assert.match(on.sheet(),/已开启/);
 on.click('autoSync');assert.equal(on.state().autoSync,false);assert.match(on.el('#flash').textContent,/已关闭打开应用自动同步/);
 assert.equal(on.ctx.location.href,'');on.ctx.window.__kebanResume();assert.equal(on.ctx.location.href,'');
 const off=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],webVPN:false,autoSync:false})});
 assert.equal(off.ctx.location.href,'');
 off.click('settings');off.click('autoSync');assert.equal(off.state().autoSync,true);
})
test('离开网页时清空页面和撤销缓存，防止浏览器返回时出现成绩',()=>{
 const p=context({native:false});record(p,1);p.click('settings');
 assert.match(p.html(),/还差/);p.events.pagehide();noRecords(p);assert.equal(p.sheet(),'');assert.equal(p.state(),null);
});
test('打开应用不再要求密码或指纹锁定，设置中也没有立即锁定',()=>{
 const p=context();record(p,1);p.click('settings');assert.doesNotMatch(p.sheet(),/立即锁定|解锁查看/);
 p.click('lock');assert.equal(p.ctx.location.href,'');
 assert.doesNotMatch(p.html(),/已锁定/);
 p.click('privacy');assert.match(p.sheet(),/无需再输入密码或指纹/);assert.doesNotMatch(p.sheet(),/系统锁屏验证/);
 const m=context({mode:'temporary'});record(m,1);m.click('settings');assert.doesNotMatch(m.sheet(),/立即锁定/);
});
test('仅允许来自相应查询页的类别，不接收成绩查询中夹带的学分和课表',()=>{
 const p=context();p.ctx.window.receiveSchool(JSON.stringify({grades:{
 grades:[{name:'课程甲',score:'90',credit:1}],plans:[{name:'总学分',need:90,done:90}],courses:[{name:'课程甲',day:1,first:1,last:1,weeks:'1'}]}}));
 assert.equal(p.state(),null);assert.match(p.sheet(),/核对同步内容/);p.click('confirm');
 assert.equal(p.state().grades.length,1);assert.equal(p.state().plans.length,0);assert.equal(p.state().courses.length,0);
});
test('完整同步记住加密入口。手动刷新整批更新，成绩条数减少时不自动覆盖',()=>{
 const p=context(),term='2026-2027-1';
 const all={courses:{term,courses:[{name:'甲',day:2,first:1,last:2,weeks:'1-14'}]},calendar:{term,start:'2026-09-07'},
  grades:{grades:[{name:'甲',credit:2,score:'90'},{name:'乙',credit:1,score:'90'}]},
  progress:[{name:'必修',need:3,done:3,items:[{name:'甲',credit:2,acquired:2},{name:'乙',credit:1,acquired:1}]}],curriculum:{total:3,targets:{必修:3}}};
 p.ctx.window.receiveSchool(JSON.stringify(all),false);
 assert.equal(p.el('#sheet').open,false);assert.equal(p.state().webVPN,false);
 assert.match(p.el('#flash').textContent,/同步完成/);
 p.click('sync');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/direct-auto');
 all.grades.grades.pop();all.progress[0].done=2;all.progress[0].items.pop();
 p.ctx.window.receiveSchool(JSON.stringify(all),false);
 assert.equal(p.state().grades.length,2);assert.match(p.sheet(),/条数变少/);
});
test('校方整批同步后课表与绩点、排名、考试和课程分类自动联动，调课后替换旧时段',()=>{
 const p=context(),term='2026-2027-1';
 const part={courses:{term,courses:[{name:'练习甲',day:1,first:1,last:2,weeks:'1-18',place:'旧教室'}]},
  calendar:{term,start:'2026-09-07'},grades:{metrics:{gpa:3.67,rank:5,size:90,date:'2026-09-05'},grades:[{name:'练习乙',credit:3,score:'87',term:'2025-2026-2'}]},
  progress:[{name:'必修',need:7,done:3,items:[{name:'练习甲',credit:4,acquired:0},{name:'练习乙',credit:3,acquired:3}]}],curriculum:{total:7,targets:{必修:7}},
  exams:[['练习甲','上午','校区','考试教室','A']],messages:[]};
 const send=()=>p.ctx.window.receiveSchool(JSON.stringify(part));
 send();assert.equal(p.el('#sheet').open,false);assert.doesNotMatch(p.html(),/3\.67|专业排名/);
 p.click('progress');assert.match(p.html(),/3\.67/);assert.match(p.html(),/专业排名/);
 p.click('performance');assert.match(p.sheet(),/第 5 名 \/ 90 人/);assert.match(p.sheet(),/2026-09-05/);p.click('close');
 p.click('campus:exams');assert.match(p.sheet(),/考试教室/);p.click('close');
 p.click('progress');assert.match(p.html(),/在修 1 门 \/ 4 学分/);
 p.click('module:0');assert.match(p.sheet(),/练习甲/);assert.match(p.sheet(),/在修 4 学分/);p.click('close');
 p.click('table');assert.match(p.html(),/旧教室/);assert.doesNotMatch(p.html(),/添加课程|校准节次|手动|设置第一周/);
 part.courses.courses[0].place='新教室';part.courses.courses[0].day=4;send();
 p.click('table');assert.doesNotMatch(p.html(),/旧教室/);assert.match(p.html(),/新教室/);
 const reopened=context({encrypted:JSON.stringify(p.state())});assert.equal(reopened.state().metrics.rank,5);assert.match(reopened.html(),/<b>考试安排<\/b>/);
 part.courses.courses=[];send();assert.equal(p.state().courses.length,1);
 part.courses.emptyTerm=true;send();assert.equal(p.state().courses.length,1);
 assert.match(p.sheet(),/确认后将清空原课表/);p.click('confirm');assert.equal(p.state().courses.length,0);
});
test('周历不匹配时不让用户填日期，不把残缺课表写入存储',()=>{
 const p=context();p.ctx.window.receiveSchool(JSON.stringify({courses:{term:'2026-2027-1',courses:[{name:'课甲',day:2,first:1,last:2,weeks:'1-18'}]}}));
 assert.equal(p.state(),null);assert.doesNotMatch(p.sheet(),/firstMonday|type="date"/);assert.match(p.sheet(),/学校周历/);
});

function progressFixture(need=10,acquired=0){
 const items=[{name:'课程甲',code:'A',credit:4,acquired,sub:'方向',quota:need},
              {name:'课程乙',code:'B',credit:3,acquired:3,sub:'方向',quota:need}];
 const term='2026-2027-1';
 const course={name:'课程甲',code:'A',day:1,first:1,last:2,weeks:'1-18',teacher:'样例教师',place:'样例地点'};
 return {term,start:'2026-09-07',plans:[{name:'总学分',need,done:3+acquired},{name:'必修',need,done:3+acquired,items}],
  courses:[course,{...course,day:3}],grades:[{name:'课程乙',code:'B',type:'必修',term:'2025-2026-2',credit:3,score:'87'}],
  metrics:{gpa:3.77,rank:17,size:130},combine:true};
}
test('各类学分同时显示绿色已修和黄色在修，重复排课只算一次，毕业缺口保留',()=>{
 const p=context({encrypted:JSON.stringify(progressFixture())});p.click('progress');
 assert.match(p.html(),/earnedFill" style="width:30%/);assert.match(p.html(),/takingFill" style="width:40%/);
 assert.match(p.html(),/缺 7/);assert.match(p.html(),/在修 1 门 \/ 4 学分/);
 p.click('module:0');assert.match(p.sheet(),/creditRow taking/);assert.match(p.sheet(),/creditRow earned/);
 assert.match(p.sheet(),/subTaking">在修 4/);assert.match(p.sheet(),/还差 7/);
});
test('超过分类上限的在修课程仍然可见，已认定后由黄变绿且不重复计分',()=>{
 const p=context({encrypted:JSON.stringify(progressFixture(3))});p.click('progress');
 assert.match(p.html(),/class="requirement"/);assert.match(p.html(),/takingFill" style="width:57\.14%/);
 const d=progressFixture(10,4);d.grades.push({name:'课程甲',code:'A',term:d.term,score:'93',credit:4,type:'必修'});
 const q=context({encrypted:JSON.stringify(d)});q.click('progress');
 assert.match(q.html(),/earnedFill" style="width:70%/);assert.match(q.html(),/takingFill" style="width:0%/);
 assert.match(q.html(),/缺 3/);q.click('module:0');assert.doesNotMatch(q.sheet(),/creditRow taking/);
});
test('一键截图脱敏遮住成绩、排名、老师、地点及冲突弹窗，切回后不改变记录',()=>{
 const d=progressFixture(),p=context({encrypted:JSON.stringify(d)});
 assert.doesNotMatch(p.html(),/3\.77/);assert.match(p.el('#bar').innerHTML,/开启截图脱敏/);
 p.click('progress');assert.match(p.html(),/3\.77/);
 p.click('mask');assert.doesNotMatch(p.html(),/3\.77|17<em>|样例地点|样例教师/);
 p.click('progress');assert.doesNotMatch(p.html(),/>87<|3\.77/);
 p.click('grade:0');assert.equal(p.el('#sheet').open,false);
 p.click('table');assert.doesNotMatch(p.html(),/样例地点|样例教师/);
 p.click('course:0');assert.doesNotMatch(p.sheet(),/样例地点|样例教师/);p.click('close');
 p.click('conflict:0');assert.doesNotMatch(p.sheet(),/样例地点|样例教师/);p.click('close');
 p.click('mask');p.click('progress');assert.match(p.html(),/>87<|3\.77/);
 assert.deepEqual(p.state(),d);
});
test('欢迎页可清除会话，未填任何账号时也不保留个人记录',()=>{
 const p=context();p.click('how');assert.match(p.sheet(),/清除校方登录状态/);
 p.click('forgetSession');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/forget-login');noRecords(p);
});


test('官方模块已获为 0 时显示 0 与缺口，不显示待同步',()=>{
 const p=context({encrypted:JSON.stringify({term:'2026-2027-1',start:'2026-09-07',plans:[{name:'总学分',need:59,done:0},{name:'通识课必修',need:49,done:0,items:[]}],courses:[],grades:[]})});
 p.click('progress');
 assert.match(p.html(),/<b>0<\/b> \/ 49/);
 assert.match(p.html(),/不|还差/);
 assert.doesNotMatch(p.html(),/待同步/);
});

test('辅修课程在学期课程单独列出，主修在修学分不计入',()=>{
 const term='2026-2027-1',slot=(name,code,day,type,nature)=>({name,code,day,first:1,last:2,weeks:'1-16',type,nature});
 const p=context({encrypted:JSON.stringify({term,plans:[{name:'专业课必修',need:10,done:0,items:[{name:'主修课甲',code:'A',credit:3}]}],
  courses:[slot('主修课甲','A',1,'专业课必修'),slot('辅修课乙','B',2,'辅修'),slot('辅修课丙','C',3,'专业课必修','辅修')],grades:[]})});
 p.click('progress');assert.match(p.html(),/在修 1 门 \/ 3 学分/);
 p.click('semester');assert.match(p.sheet(),/辅修课程 · 2 门（不计入主修学分）/);assert.match(p.sheet(),/辅修课乙/);assert.match(p.sheet(),/辅修课丙/);
 p.click('close');
});

test('学业成绩合并进学业进度页，底部导航只保留首页、课表、学业进度',()=>{
 const p=context({encrypted:JSON.stringify(progressFixture())});
 const bar=p.el('#bar').innerHTML;
 assert.match(bar,/data-a="progress"/);assert.doesNotMatch(bar,/data-a="grades"/);
 assert.match(bar,/data-a="table"/);assert.doesNotMatch(bar,/data-a="grades"/);
 p.click('progress');
 assert.match(p.html(),/id="gradesSection"/);assert.match(p.html(),/class="row gradesHead"><h2>学业成绩<\/h2>/);assert.match(p.html(),/学分计算说明/);
 assert.match(p.html(),/class="card grades"/);assert.match(p.html(),/>87</);
 const list=p.html().split('id="results"')[1].split('calcLink')[0];
 assert.match(list,/class="gmeta"/);
 assert.doesNotMatch(p.html(),/data-a="tab:/);assert.doesNotMatch(p.html(),/class="segment"/);
 assert.match(list,/课程乙/);assert.match(list,/>87</);
 p.click('scrollGrades');assert.match(p.html(),/id="gradesSection"/);
});

const testCourse=(name,day,first,last,type)=>({name,day,first,last,type,weeks:'1-16',place:'测试地点',teacher:'测试老师'});
const schoolTerm='2026-2027-1',schoolStart='2026-09-07';
const schedule=rows=>context({encrypted:JSON.stringify({start:schoolStart,term:schoolTerm,courses:rows,grades:[],plans:[]})});
test('配色跨周、跨视图与调序一致，时段选择可以保存，截图脱敏在新列表生效',()=>{
 const rows=[testCourse('甲',4,1,2,'必修'),testCourse('乙',1,5,6,'限选'),testCourse('丙',2,9,11,'实践'),testCourse('丁',3,5,6,'辅修'),testCourse('戊',4,3,4,'')];
 function check(p){
  p.click('table');p.click('week:16');
  const tones=()=>Array.from(p.html().matchAll(/class="lessonblock" data-tone="(\w+)"[^>]*><b>([^<]+)<\/b>/g),m=>m[2]+m[1]);
  assert.deepEqual(tones(),['乙elective','丙practice','丁minor','甲required','戊unknown']);
  assert.match(p.html(),/必修.*选修.*实践.*辅修.*待分类/);
  p.click('week:10');assert.equal(tones()[0],'乙elective');
  p.click('colors');assert.match(p.sheet(),/按课程性质/);p.click('palette:time');
  assert.match(p.html(),/第 10 周/);assert.deepEqual(tones(),['乙afternoon','丙evening','丁afternoon','甲morning','戊morning']);
  p.click('mask');p.click('layout:list');assert.doesNotMatch(p.html(),/测试地点|测试老师/);
  p.click('course:0');assert.doesNotMatch(p.sheet(),/测试地点|测试老师/);assert.match(p.sheet(),/按上课时段/);
  const reopened=context({encrypted:JSON.stringify(p.state())});reopened.click('table');reopened.click('week:16');assert.match(reopened.html(),/上午.*下午.*晚上/);
 }
 check(schedule(rows));check(schedule([...rows].reverse()));
});
test('串联冲突全部显示在周视图、详情和列表里',()=>{
 const p=schedule([testCourse('甲',3,4,5,'必修'),testCourse('乙',3,5,6,'选修'),testCourse('丙',3,6,7,'实践')]);
 p.click('table');p.click('week:16');
 const grid=p.html().split('class="row gridfoot"')[0];
 assert.match(grid,/class="lessonblock overlaps".*grid-row:5\/span 4;grid-column:4/);
 for(const name of ['甲','乙','丙'])assert.ok(grid.includes('<b>'+name+'</b>'));
 p.click('conflict:0');assert.equal(p.sheet().match(/data-a="course:/g).length,3);p.click('close');
 p.click('layout:list');assert.match(p.html(),/3 次课时间重叠/);
});
test('同学期少读一门或丢失末段周次时保留原表，完整同步保留配色、自动同步及校区偏好',()=>{
 const p=context(),a=testCourse('课甲',1,1,2,'必修'),b=testCourse('课乙',3,9,11,'选修');
 const part={courses:{term:schoolTerm,courses:[a,b]},calendar:{term:schoolTerm,start:schoolStart},
  grades:{grades:[{name:'旧课',credit:2,score:'86',term:'2025-2026-2'}]},
  progress:[{name:'必修',need:8,done:2,items:[{name:'课甲',credit:2,acquired:0}]}],
  curriculum:{total:8,targets:{必修:8}}};
 const send=()=>p.ctx.window.receiveSchool(JSON.stringify(part));
 send();p.click('autoSync');p.click('palette:time');p.click('area:fs');p.click('close');
 part.courses.courses=[a];send();assert.match(p.sheet(),/课乙.*已保留原课表/);assert.equal(p.state().courses.length,2);p.click('close');
 part.courses.courses=[a,{...b,weeks:'1-8'}];send();assert.match(p.sheet(),/重新同步/);assert.equal(p.state().courses[1].weeks,'1-16');p.click('close');
 part.courses.courses=[a,{...b,day:4,place:'新地点'}];send();
 assert.equal(p.state().courses[1].place,'新地点');assert.equal(p.state().colorMode,'time');assert.equal(p.state().autoSync,false);assert.equal(p.state().periods[0],'08:30-09:15');
});

test('应用版本与 AndroidManifest 一致，更新附件只允许本仓库 releases 下载路径',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const js=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
 const xml=fs.readFileSync(path.join(__dirname,'../../AndroidManifest.xml'),'utf8');
 const java=fs.readFileSync(path.join(__dirname,'../../src/MainActivity.java'),'utf8');
 const name=xml.match(/android:versionName="([^"]+)"/)[1];
 assert.equal(name,'2.0.4');assert.match(xml,/android:versionCode="42"/);
 assert.ok(js.includes("const APP_VERSION='"+name+"'"));
 assert.match(java,/UPDATE_REPO="weijunyao0807-git\/guangcai-xueban"/);
 assert.ok(java.includes('UPDATE_API="https://api.github.com/repos/"+UPDATE_REPO+"/releases/latest"'));
 assert.ok(java.includes('UPDATE_DOWNLOAD="https://github.com/"+UPDATE_REPO+"/releases/download/"'));
 assert.match(java,/startsWith\(UPDATE_DOWNLOAD\)/);assert.match(java,/endsWith\("\.apk"\)/);
 assert.match(java,/UPDATE_INTERVAL=10\*60\*1000L/);assert.match(java,/UPDATE_RETRY=5\*60\*1000L/);
 assert.ok(java.includes('boolean sameVersion=current.equals(prefs.getString("updateFor",""))'));
 assert.ok(java.includes('putString("updateFor",current)'));
 assert.match(java,/if\(sameVersion\)\{/);
 assert.ok(java.includes('now-prefs.getLong("updateTry",0)<UPDATE_RETRY'));
 assert.ok(java.includes('putLong("updateTry",System.currentTimeMillis())'));
 assert.ok(java.includes('String safe=payload.replace("\\u2028","\\\\u2028")'));
 assert.doesNotMatch(js,/fetch\(|XMLHttpRequest/);
 assert.match(java,/private void checkUpdate\(boolean manual\)/);
 assert.match(java,/private void openUpdate\(\)/);
 assert.match(java,/Intent\.ACTION_VIEW/);
 assert.ok(java.includes('UpdateDownloadService.start(this,url)'));
 assert.ok(java.includes('window.__kebanDownload&&window.__kebanDownload('));
 assert.ok(java.includes('new Intent(Intent.ACTION_VIEW,apk)'));
 assert.ok(!java.includes('new Intent(Intent.ACTION_VIEW,Uri.parse(url))'));
 assert.match(java,/canRequestPackageInstalls\(\)/);
 assert.match(java,/sameSigner\(/);
 assert.match(xml,/REQUEST_INSTALL_PACKAGES/);
 assert.match(xml,/UpdateProvider/);
 assert.ok(java.includes('awaitingInstall'));
 assert.doesNotMatch(java,/addJavascriptInterface/);
});
test('发现新版本时首页和欢迎页显示横幅，点按发出打开更新页指令且不渲染恶意说明',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false})});
 p.ctx.window.__kebanUpdate({ok:true,manual:false,version:'v1.10.2',notes:'第一行 <img src=x onerror=bad> 修复',url:'https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v1.10.2/guangcai-xueban-1.10.2.apk'});
 assert.match(p.html(),/发现新版本 v1\.10\.2/);assert.match(p.html(),/data-a="update"/);assert.doesNotMatch(p.html(),/<img src=x/);
 p.click('update');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/update');
 const w=context();w.ctx.window.__kebanUpdate({ok:true,manual:false,version:'v1.10.2',notes:'说明'});
 assert.match(w.html(),/发现新版本 v1\.10\.2/);assert.match(w.html(),/登录并同步全部/);
});
test('应用内下载更新不跳浏览器，横幅与更新弹层显示进度和安装状态',()=>{
 const url='https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v1.10.6/guangcai-xueban-1.10.6.apk';
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false})});
 p.ctx.window.__kebanUpdate({ok:true,manual:false,version:'v1.10.6',url});
 assert.match(p.html(),/应用内下载安装，不跳转浏览器/);
 p.click('update');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/update');
 p.ctx.window.__kebanDownload({state:'downloading',progress:40});
 assert.equal(p.el('.updateNote').textContent,'正在应用内下载 40%…');
 assert.equal(p.el('[data-a="update"]').textContent,'下载中 40%');
 assert.match(p.el('#flash').textContent,/应用内下载安装包/);
 p.click('settings');p.ctx.window.__kebanUpdate({ok:true,manual:true,version:'v1.10.6',url});
 assert.match(p.sheet(),/正在应用内下载安装包 40%/);
 p.ctx.window.__kebanDownload({state:'permission',progress:100});
 assert.match(p.el('#updateHint').textContent,/允许「广财学伴」安装未知应用/);
 assert.equal(p.el('[data-a="update"]').textContent,'继续安装');
 assert.match(p.el('#flash').textContent,/系统设置中允许/);
 p.ctx.window.__kebanDownload({state:'ready',progress:100});
 assert.equal(p.el('[data-a="update"]').textContent,'安装更新');
 assert.match(p.el('#updateHint').textContent,/已下载并通过签名校验/);
 p.click('close');
 p.ctx.window.__kebanDownload({state:'error',progress:0,message:'下载失败，请检查网络或存储空间后重试'});
 assert.equal(p.el('.updateNote').textContent,'下载失败，请检查网络或存储空间后重试');
 assert.equal(p.el('[data-a="update"]').textContent,'重试');
 assert.equal(p.el('#flash').textContent,'下载失败，请检查网络或存储空间后重试');
 p.ctx.window.__kebanDownload({state:'downloading',progress:10});
 p.ctx.window.__kebanUpdate({ok:true,manual:false});
 assert.doesNotMatch(p.html(),/发现新版本/);
});
test('设置中可手动检查更新：失败提示、已是最新与更新说明弹层',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false})});
 p.click('settings');assert.match(p.sheet(),/检查更新/);assert.match(p.sheet(),/当前版本 2\.0\.4/);
 p.click('checkupdate');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/check-update');assert.match(p.el('#flash').textContent,/正在检查更新/);
 p.ctx.window.__kebanUpdate({error:'network',manual:true});assert.match(p.el('#flash').textContent,/检查更新失败/);
 p.click('checkupdate');p.ctx.window.__kebanUpdate({ok:true,manual:true});assert.match(p.el('#flash').textContent,/已是最新版本 2\.0\.4/);
 p.click('checkupdate');p.ctx.window.__kebanUpdate({ok:true,manual:true,version:'v1.10.2',notes:'第一行\n第二行 <script>bad</script>'});
 assert.match(p.sheet(),/发现新版本/);assert.match(p.sheet(),/v1\.10\.2/);assert.match(p.sheet(),/第一行/);assert.doesNotMatch(p.sheet(),/<script>bad/);
 assert.match(p.sheet(),/data-a="update"/);assert.match(p.sheet(),/覆盖安装/);
 p.click('update');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/update');
});
test('后台自动同步不改动当前页面或已打开的弹层，需核对的内容只提示不弹窗',()=>{
 const term='2026-2027-1';
 const all={courses:{term,courses:[{name:'甲',day:2,first:1,last:2,weeks:'1-14'}]},calendar:{term,start:'2026-09-07'},
  grades:{grades:[{name:'甲',credit:2,score:'90'},{name:'乙',credit:1,score:'90'}]},
  progress:[{name:'必修',need:3,done:3,items:[{name:'甲',credit:2,acquired:2},{name:'乙',credit:1,acquired:1}]}],curriculum:{total:3,targets:{必修:3}}};
 const p=context();
 p.ctx.window.receiveSchool(JSON.stringify(all),true,false);
 assert.equal(p.el('#sheet').open,false);
 p.click('table');p.click('settings');
 const before=p.html();assert.equal(p.el('#sheet').open,true);assert.match(p.sheet(),/设置/);
 all.grades.grades[1].score='91';
 p.ctx.window.receiveSchool(JSON.stringify(all),true,true);
 assert.equal(p.el('#sheet').open,true);assert.match(p.sheet(),/设置/);assert.equal(p.html(),before);
 assert.equal(p.state().grades[1].score,'90');assert.match(p.el('#flash').textContent,/手动点「同步全部」核对/);
 p.click('close');
 const part={grades:{grades:[{name:'甲',credit:2,score:'92'}]}};
 p.ctx.window.receiveSchool(JSON.stringify(part),true,true);
 assert.equal(p.el('#sheet').open,false);assert.equal(p.state().grades[1].score,'90');
 assert.match(p.el('#flash').textContent,/手动点「同步全部」核对/);
});
test('检查更新无新版本时清除过期提示，新版本缺少附件时给出说明',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false})});
 p.ctx.window.__kebanUpdate({ok:true,manual:false,version:'v1.11.0',notes:'旧提示'});
 assert.match(p.html(),/发现新版本 v1\.11\.0/);
 p.ctx.window.__kebanUpdate({ok:true,manual:false});
 assert.doesNotMatch(p.html(),/发现新版本/);
 p.ctx.window.__kebanUpdate({ok:true,manual:false,version:'v1.11.0'});
 p.click('settings');p.ctx.window.__kebanUpdate({ok:true,manual:true});
 assert.match(p.el('#flash').textContent,/已是最新版本 2\.0\.4/);assert.doesNotMatch(p.sheet(),/发现新版本/);
 p.click('checkupdate');p.ctx.window.__kebanUpdate({error:'asset',manual:true});
 assert.match(p.el('#flash').textContent,/安装包尚未上传/);
});
test('网页预览不显示更新提示，在线事件只触发更新检查命令',()=>{
 const q=context({native:false});q.ctx.window.__kebanUpdate({version:'v9.9.9',notes:'x'});
 assert.doesNotMatch(q.html(),/发现新版本/);assert.equal(q.ctx.location.href,'');
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:20}],autoSync:false})});
 p.events.online();assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/update-auto');
});
test('自动同步在后台隐藏执行，不跳转登录页；失败时退出并提示手动同步',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const java=fs.readFileSync(path.join(__dirname,'../../src/MainActivity.java'),'utf8');
 assert.match(java,/openPortal\(vpn,true\)/);
 assert.match(java,/private void openPortal\(boolean vpn,boolean hidden\)/);
 assert.match(java,/root\.addView\(overlay,0,new FrameLayout\.LayoutParams\(MATCH,MATCH\)\)/);
 assert.match(java,/hiddenSync=hidden/);
 assert.match(java,/if\(hiddenSync\)\{requireVerification\(message\)/);
 assert.ok(java.includes('window.receiveSchool("+arg+","+(usingVPN?"true":"false")+","+(wasHidden?"true":"false")+")'));
 assert.match(java,/portal!=null&&!hiddenSync/);
 const js=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
 assert.match(java,/if\(hiddenSync&&!hidden&&verificationPending\)\{revealVerification\(\);return;\}/);assert.ok(java.includes('if(hiddenSync&&!hidden)closePortal();else return;'));
 assert.match(js,/window\.__kebanResume=\(\)=>autoSync\(\)/);
 assert.match(js,/applyInfo\(info,false,true\)/);
 assert.match(js,/window\.receiveSchool=function\(payload,webVPN=true,hidden=false\)/);
 assert.match(js,/if\(hidden\)\{[\s\S]{0,400}toast\(info\.notes&&info\.notes\.length\?'自动同步完成/);
 assert.match(js,/if\(hidden\)\{render|if\(!quiet\)\{dialog\.close\(\)/);
 assert.match(js,/if\(native\)autoSync\(\);/);
});
const sampleSync=()=>({
 courses:{term:'2026-2027-1',courses:[
  {name:'课程甲',day:2,first:1,last:2,weeks:'1-18'},
  {name:'课程乙',day:3,first:3,last:4,weeks:'1-18'}]},
 calendar:{term:'2026-2027-1',start:'2026-09-07'},
 grades:{grades:[{name:'课程甲',credit:2,score:'90'},{name:'课程乙',credit:1,score:'90'}]},
 progress:[{name:'必修',need:3,done:3,items:[{name:'课程甲',credit:2,acquired:2},{name:'课程乙',credit:1,acquired:1}]}],
 curriculum:{total:3,targets:{必修:3}}
});
test('后台同步保留用户选择的周次、课表搜索和视图',()=>{
 const p=context(),all=sampleSync();
 p.ctx.window.receiveSchool(JSON.stringify(all),true,false);
 p.click('table');p.click('week:2');
 p.events.input({target:{id:'courseSearch',value:'课程甲'}});
 p.click('layout:list');
 assert.match(p.html(),/第 2 周/);
 assert.match(p.html(),/id="courseSearch"[^>]*value="课程甲"/);
 assert.doesNotMatch(p.html().split('id="courseResults"')[1],/课程乙/);
 all.courses.courses[0].place='新教室';
 p.ctx.window.receiveSchool(JSON.stringify(all),true,true);
 assert.equal(p.state().courses[0].place,'新教室');
 assert.match(p.html(),/第 2 周/);
 assert.match(p.html(),/id="courseSearch"[^>]*value="课程甲"/);
 assert.doesNotMatch(p.html().split('id="courseResults"')[1],/课程乙/);
});
test('编辑成绩时不让后台同步重排记录索引，否则编辑可能覆盖其他课程',()=>{
 const p=context(),all=sampleSync();
 p.ctx.window.receiveSchool(JSON.stringify(all),true,false);
 p.click('progress');p.click('editgrade:0');
 assert.match(p.sheet(),/课程甲/);
 all.grades.grades.reverse();
 all.grades.grades[0].score='91';
 p.ctx.window.receiveSchool(JSON.stringify(all),true,true);
 assert.equal(p.state().grades[0].name,'课程甲');
 assert.match(p.el('#flash').textContent,/手动点「同步全部」核对/);
 assert.equal(p.el('#sheet').open,true);
 p.events.submit({preventDefault(){},target:{id:'edit',fields:{kind:'grades',idx:'0',name:'课程甲',credit:'2',score:'95'},querySelector:p.el}});
 assert.equal(p.state().grades[0].name,'课程甲');assert.equal(p.state().grades[0].score,'95');
 assert.equal(p.state().grades[1].name,'课程乙');
});
test('超过十八周后首页显示学期外，课表不能通过课程详情跳到第十九周',()=>{
 const now=new Date(Date.now()+28800000),day=(now.getUTCDay()+6)%7;
 const start=new Date(now.getTime()-(19*7+day)*86400000).toISOString().slice(0,10);
 const p=context({encrypted:JSON.stringify({start,term:'测试学期',grades:[],plans:[],courses:[{name:'课甲',day:2,first:1,last:2,weeks:'1-20'}],autoSync:false})});
 assert.match(p.html(),/学期外/);
 p.click('table');p.click('course:0');
 assert.doesNotMatch(p.sheet(),/data-a="week:19"|data-a="week:20"/);
 p.click('week:20');assert.match(p.html(),/第 18 周/);
});

test('周课表两校区每一节均显示开始和结束钟点',()=>{
 const p=schedule([{...testCourse('时间测试课',3,1,2,'必修')}]);
 p.click('table');p.click('week:2');
 const gz=['08:00-08:45','08:55-09:40','10:00-10:45','10:55-11:40','14:10-14:55','15:05-15:50','16:10-16:55','17:05-17:50','18:40-19:25','19:35-20:20','20:30-21:15','21:25-22:10'];
 const fs=['08:30-09:15','09:15-10:00','10:20-11:05','11:05-11:50','14:00-14:45','14:45-15:30','15:50-16:35','16:35-17:20','18:30-19:15','19:15-20:00','20:20-21:05','21:05-21:50'];
 function check(html,times){
  assert.equal((html.match(/class="slotNumber"/g)||[]).length,12);
  times.forEach((range,i)=>{
   const [start,end]=range.split('-');
   assert.ok(html.includes('aria-label="第'+(i+1)+'节 '+start+'至'+end+'"><span class="slotNumber">'+(i+1)+'</span><small><span>'+start+'</span><span>'+end+'</span></small>'));
  });
 }
 check(p.html(),gz);
 p.click('area:fs');p.click('close');check(p.html(),fs);
 const reopened=context({encrypted:JSON.stringify(p.state())});reopened.click('table');check(reopened.html(),fs);
});
test('未选校区默认按广州节次显示，切换佛山后忽略冲突的旧教务钟点',()=>{
 const p=schedule([{...testCourse('时间测试课',3,1,2,'必修'),slot:'08:00-09:40'}]);
 p.click('table');p.click('week:2');
 assert.match(p.html(),/08:00/);assert.match(p.html(),/08:55/);
 p.click('course:0');assert.match(p.sheet(),/08:00 – 09:40/);
 p.click('close');p.click('area:fs');p.click('close');
 assert.match(p.html(),/08:30/);assert.match(p.html(),/09:15/);
 p.click('course:0');assert.match(p.sheet(),/08:30 – 10:00/);assert.match(p.sheet(),/教务原始钟点 08:00-09:40/);
 assert.equal(p.state().campusArea,'fs');
 const reopened=context({encrypted:JSON.stringify(p.state())});reopened.click('table');reopened.click('course:0');
 assert.match(reopened.sheet(),/08:30 – 10:00/);
});
test('旧版加密记录先清洗再保存，保留学业并清除非白名单字段',()=>{
 const legacy=JSON.stringify({courses:[],grades:[{name:'旧课',credit:3,score:'88'}],plans:[],password:'仅用于测试的非法字段'});
 const p=context({mode:'legacy:'+legacy,encrypted:legacy});
 assert.deepEqual(p.calls,['read','save','ready']);assert.equal(p.state().grades[0].name,'旧课');
 assert.equal('password' in p.state(),false);assert.match(p.html(),/学分进度/);
 const failed=context({mode:'legacy:'+legacy,encrypted:legacy,fail:'save'});
 assert.deepEqual(failed.calls,['read','save']);assert.match(failed.html(),/暂停导入和同步/);assert.equal(failed.state().grades[0].name,'旧课');
 const corrupt=context({mode:'legacy:{bad json',encrypted:legacy});assert.deepEqual(corrupt.calls,['read']);assert.match(corrupt.html(),/暂停导入和同步/);
});
test('安卓学业 JSON 独立存储，账户和密码继续使用原有 Vault',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=name=>fs.readFileSync(path.join(__dirname,'../../src',name),'utf8');
 const main=read('MainActivity.java'),academic=read('AcademicStore.java'),migration=read('AcademicRecords.java'),credentials=read('Vault.java');
 assert.match(main,/vault=AcademicStore\.open\(this\)/);
 assert.match(main,/accountVault=Vault\.account\(this\);credentialVault=Vault\.credential\(this\)/);
 assert.match(academic,/getNoBackupFilesDir\(\),"academic\.v2\.json"/);
 assert.match(academic,/file\.startWrite\(\)/);assert.match(academic,/file\.finishWrite\(out\)/);
 assert.match(migration,/local\.save\(value\);[\s\S]*value\.equals\(local\.load\(\)\)[\s\S]*legacy\.wipe\(\)/);
 assert.match(credentials,/RecordCipher\.seal\(key\(true\),plain\)/);
 assert.doesNotMatch(academic,/credential\.v1|account\.v1/);
});

test('同一节课切换校区后首页上课中和下一节使用相同的新钟点',()=>{
 const now=Date.parse('2026-12-23T08:10:00+08:00');
 const p=context({now,encrypted:JSON.stringify({start:'2026-09-07',term:'2026-2027-1',courses:[{name:'甲',day:3,first:1,last:2,weeks:'1-18',slot:'08:00-09:40'}],plans:[],grades:[],autoSync:false})});
 assert.match(p.html(),/正在上课/);assert.match(p.html(),/上课中/);
 p.click('area:fs');p.click('close');
 assert.doesNotMatch(p.html(),/正在上课|上课中/);assert.match(p.html(),/下一节/);assert.match(p.html(),/08:30/);
});
test('广州课间休息与佛山连续上课按各自节次切换',()=>{
 const courses=[{name:'甲',day:3,first:3,last:4,weeks:'1-18'}];
 function at(time,area='gz'){
  return context({now:Date.parse('2026-12-23T'+time+':00+08:00'),encrypted:JSON.stringify({start:'2026-09-07',term:'2026-2027-1',courses,plans:[],grades:[],campusArea:area,autoSync:false})});
 }
 const p=at('10:45');assert.match(p.html(),/课间休息/);assert.doesNotMatch(p.html(),/正在上课|上课中/);assert.match(p.html(),/10:55/);
 p.click('area:fs');p.click('close');assert.doesNotMatch(p.html(),/课间休息/);assert.match(p.html(),/正在上课|上课中/);
 assert.match(at('10:54').html(),/课间休息/);
 assert.match(at('10:55').html(),/正在上课|上课中/);
 assert.doesNotMatch(at('11:05','fs').html(),/课间休息/);
 assert.match(at('11:05','fs').html(),/正在上课|上课中/);
});
test('旧版佛山作息保存方式在升级后仍为佛山校区',()=>{
 const periods=['08:30-09:15','09:15-10:00','10:20-11:05','11:05-11:50','14:00-14:45','14:45-15:30','15:50-16:35','16:35-17:20','18:30-19:15','19:15-20:00','20:20-21:05','21:05-21:50'];
 const p=context({encrypted:JSON.stringify({periods,start:'2026-09-07',term:'2026-2027-1',courses:[{name:'甲',day:3,first:1,last:2,weeks:'1-18'}],plans:[],grades:[],autoSync:false})});
 p.click('table');assert.match(p.html(),/佛山校区/);assert.match(p.html(),/08:30/);
 p.click('course:0');assert.match(p.sheet(),/08:30 – 10:00/);
});

test('全新安装首次同步课表即显示带钟点的广州作息，不需要手动切换，重开也保留',()=>{
 const p=context(),all=sampleSync();
 assert.equal(p.state(),null);
 p.ctx.window.receiveSchool(JSON.stringify(all),true,false);
 p.click('table');p.click('week:2');
 assert.match(p.html(),/08:00/);assert.match(p.html(),/08:55/);assert.match(p.html(),/广州校区/);
 p.click('course:0');assert.match(p.sheet(),/08:00 – 09:40/);
 assert.equal(p.state().campusArea,'gz');assert.equal(p.state().periods.length,0);
 const reopened=context({encrypted:JSON.stringify(p.state())});
 reopened.click('table');assert.match(reopened.html(),/广州校区/);assert.match(reopened.html(),/08:00/);
});

test('更新点击即弹出进度，关闭弹窗不暂停；再次打开可手动暂停及恢复',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:2,done:1}],autoSync:false})});
 p.ctx.window.__kebanUpdate({ok:true,manual:false,version:'v1.11.0',url:'https://github.com/weijunyao0807-git/guangcai-xueban/releases/download/v1.11.0/guangcai-xueban-1.11.0.apk'});
 p.click('update');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/update');assert.equal(p.el('#sheet').open,true);
 p.ctx.window.__kebanDownload({state:'downloading',progress:47});
 assert.equal(p.el('#updateProgress').value,47);assert.equal(p.el('#updateAction').textContent,'暂停下载');
 p.ctx.location.href='';p.click('close');assert.equal(p.ctx.location.href,'');
 p.click('update');assert.equal(p.ctx.location.href,'');assert.equal(p.el('#sheet').open,true);
 p.click('update');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/update-pause');
 p.ctx.window.__kebanDownload({state:'pausing',progress:47});assert.equal(p.el('#updateAction').disabled,true);
 p.ctx.window.__kebanDownload({state:'paused',progress:47});assert.equal(p.el('#updateAction').textContent,'继续下载');
 p.click('update');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/update');
 p.ctx.window.__kebanDownload({state:'ready',progress:100});assert.equal(p.el('#updateAction').textContent,'安装更新');
});
test('后台服务独立于 Activity，签名和版本校验、存储私有、支持暂停和范围续传',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'../..');
 const svc=fs.readFileSync(path.join(root,'src/UpdateDownloadService.java'),'utf8'),xml=fs.readFileSync(path.join(root,'AndroidManifest.xml'),'utf8');
 assert.match(xml,/android:foregroundServiceType="dataSync" android:stopWithTask="false"/);
 assert.match(xml,/FOREGROUND_SERVICE_DATA_SYNC/);assert.match(svc,/startForeground\(NOTIFY_ID/);
 assert.match(svc,/START_STICKY/);assert.match(svc,/onTimeout\(int startId,int fgsType\)/);
 assert.match(svc,/setRequestProperty\("Range","bytes="\+from\+"-"\)/);assert.match(svc,/If-Range/);
 assert.match(svc,/getLongVersionCode\(\)<=b.getLongVersionCode\(\)/);
 assert.match(svc,/getApkContentsSigners\(\)/);assert.match(svc,/getCacheDir\(\)/);
 assert.match(svc,/PendingIntent.getForegroundService/);
});
test('自动登录独立设置入口，保留校方验证页面继续同步',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:2,done:1}],autoSync:false})});
 p.click('settings');assert.match(p.sheet(),/自动登录账号/);
 p.click('loginSetup');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/login-setup');
 p.ctx.window.__kebanVerificationRequired(true);assert.match(p.el('#bar').innerHTML,/同步全部/);assert.doesNotMatch(p.el('#bar').innerHTML,/完成校方验证/);p.click('home');assert.doesNotMatch(p.html(),/需要校方验证/);
 p.click('sync');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/verify-login');
 p.ctx.window.__kebanVerificationRequired(false);
 assert.doesNotMatch(p.el('#bar').innerHTML,/完成校方验证/);
});

test('2.0 布局保留当前页导航语义、周次边界、日期范围及校区入口',()=>{
 const p=schedule([testCourse('甲',3,1,2,'必修')]);
 assert.match(p.el('#bar').innerHTML,/data-a="home" class="active" aria-current="page"/);
 p.click('table');p.click('week:1');
 assert.match(p.html(),/class="scheduleTitle"/);assert.match(p.html(),/课程表/);
 assert.match(p.html(),/9月7日 – 9月13日/);assert.match(p.html(),/广州校区/);
 assert.match(p.html(),/button disabled[^>]*data-a="prev"/);
 p.click('week:18');assert.match(p.html(),/button disabled[^>]*data-a="next"/);
 p.click('times');p.click('area:fs');p.click('close');assert.match(p.html(),/佛山校区/);
 p.click('week:16');p.click('layout:list');assert.match(p.html(),/calendarList/);assert.match(p.html(),/data-a="layout:grid"/);
 p.click('progress');assert.match(p.html(),/class="progressTitle row"/);assert.match(p.html(),/主修学分 · 成绩与排名/);
});

test('通识必修51学分的分类明细43学分时，不把1.5分类缺口误当大类缺口',()=>{
 const d=progressFixture();
 const quotas=[['思政二类',2,2],['思政一类',18,17],['外语类',10,10],['综合类',13,12.5]];
 d.plans=[{name:'总学分',need:51,done:41.5,items:[]},{name:'通识课必修',need:51,done:41.5,
   items:quotas.map(([sub,quota,acquired],i)=>({name:'测试课'+i,code:'TEST'+i,sub,quota,credit:acquired,acquired}))}];
 d.courses=[];d.grades=[];
 const p=context({encrypted:JSON.stringify(d)});p.click('progress');p.click('module:0');
 assert.match(p.sheet(),/还差 9.5/);
 assert.match(p.sheet(),/已列分类合计 43 学分要求、41.5 学分已修/);
 assert.match(p.sheet(),/分类缺口合计 1.5 学分/);
 assert.match(p.sheet(),/尚有 8 学分要求未在分类明细中列出/);
 assert.doesNotMatch(p.sheet(),/还差 1.5/);
});

test('体育单列时通识明细显示43学分而不把体育缺口算两次',()=>{
 const d=progressFixture();
 const q=[['思政二类',2,2],['思政一类',18,17],['外语类',10,10],['综合类',13,12.5]];
 d.plans=[{name:'总学分',need:51,done:45.5,items:[]},{name:'体育课必修',need:8,done:4,items:[]},
 {name:'通识课必修',need:51,done:41.5,items:q.map(([sub,quota,acquired],i)=>({name:'测试课'+i,code:'Q'+i,sub,quota,credit:acquired,acquired}))}];
 d.courses=[];d.grades=[];d.combine=true;
 const p=context({encrypted:JSON.stringify(d)});p.click('progress');p.click('module:1');
 assert.match(p.sheet(),/41.5<\/b><\/span> \/ 43 学分/);
 assert.match(p.sheet(),/还差 1.5/);
 assert.match(p.sheet(),/体育 8 学分在体育必修分类单独统计/);
 assert.doesNotMatch(p.sheet(),/还差 9.5/);
});

test('Android 三端公告只在首次展示，独立持久化关闭状态，并用外部浏览器打开固定项目链接',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const java=fs.readFileSync(path.join(__dirname,'../../src/MainActivity.java'),'utf8');
 const start=java.indexOf('private void showPlatformAnnouncement(){'),end=java.indexOf('private void showGuide(){',start);
 assert.ok(start>0&&end>start);
 const notice=java.slice(start,end);
 assert.match(java,/resumed=true;\s*showPlatformAnnouncement\(\)/);
 assert.match(notice,/getSharedPreferences\("announcements",MODE_PRIVATE\)/);
 assert.match(notice,/prefs.getBoolean\(ANNOUNCEMENT_KEY,false\)\)return/);
 assert.ok(notice.indexOf('dialog.show();')<notice.indexOf('prefs.edit().putBoolean(ANNOUNCEMENT_KEY,true).commit();'));
 assert.match(notice,/button\("×",false,v->\{if\(platformAnnouncement!=null\)platformAnnouncement.dismiss\(\);\}/);
 assert.match(notice,/ScrollView scroll/);
 assert.match(notice,/免费使用，不以盈利为目的/);
 assert.match(notice,/非官方/);
 assert.match(notice,/源码公开/);
 for(const path of ['docs/Android.md','docs/Windows.md','docs/iOS.md','/releases/tag/v2.0.1-windows-preview','/releases/tag/v2.0.1-ios-preview'])assert.ok(notice.includes(path));
 assert.match(notice,/Intent.ACTION_VIEW,Uri.parse\(projectLink\)/);
 assert.match(java,/if\(platformAnnouncement!=null\)platformAnnouncement.dismiss\(\);\s*if\(credentialDialog/);
});

test('第二课堂记录独立保存、主修不变、完整同步和重启均保留、退出清除',()=>{
 const p=context(),term='2026-2027-1';
 const all={courses:{term,courses:[{name:'甲',day:2,first:1,last:2,weeks:'1-14'}]},calendar:{term,start:'2026-09-07'},
 grades:{grades:[{name:'甲',credit:2,score:'90'}]},
 progress:[{name:'必修',need:3,done:2,items:[{name:'甲',credit:2,acquired:2}]}],curriculum:{total:3,targets:{必修:3},extra:10}};
 p.ctx.window.receiveSchool(JSON.stringify(all));p.click('progress');
 assert.match(p.html(),/第二课堂/);assert.match(p.html(),/尚未记录/);p.click('secondEdit');assert.match(p.sheet(),/空白表示未知/);
 const values={thought:'0',innovation:'4',volunteer:'1',practice:'1.5',arts:'1.5',skills:'1',elite:'1'};
 p.events.submit({preventDefault(){},target:{id:'secondClassForm',fields:values,querySelector:p.el}});
 assert.equal(p.state().secondClass.values.thought,0);assert.equal(p.state().plans[0].done,2);
 assert.match(p.html(),/分类还差 2 学分/);
 p.click('secondView');assert.match(p.sheet(),/分类缺口合计 2 学分/);
 p.click('close');p.ctx.window.receiveSchool(JSON.stringify(all),true,true);
 assert.equal(p.state().secondClass.values.innovation,4);
 const q=context({encrypted:JSON.stringify(p.state())});q.click('progress');assert.match(q.html(),/分类还差 2 学分/);
 q.click('mask');assert.doesNotMatch(q.html(),/分类还差 2 学分/);q.click('secondView');assert.match(q.el('#flash').textContent,/截图脱敏/);
 q.click('settings');q.click('clear');q.click('clearAll');assert.equal(q.state(),null);
});
test('无主修记录也可以查看并录入二课，数值校验不会写入非法学分',()=>{
 const p=context();p.click('secondView');assert.match(p.sheet(),/思想引领/);p.click('secondEdit');
 const submit=fields=>p.events.submit({preventDefault(){},target:{id:'secondClassForm',fields,querySelector:p.el}});
 submit({thought:'-1'});assert.equal(p.state(),null);assert.match(p.el('.error').textContent,/有效非负学分/);
 submit({thought:'0',innovation:'',volunteer:'1'});assert.deepEqual(p.state().secondClass.values,{thought:0,volunteer:1});
 assert.match(p.html(),/已记录 2 \/ 7 类/);
});

test('不同账号同数量和同名课程但成绩不同，后台及手动同步均不自动覆盖',()=>{
 const p=context(),a=sampleSync();p.ctx.window.receiveSchool(JSON.stringify(a));
 const b=sampleSync();b.grades.grades[0].score='72';
 p.ctx.window.receiveSchool(JSON.stringify(b),true,true);
 assert.equal(p.state().grades[0].score,'90');assert.match(p.el('#flash').textContent,/手动点「同步全部」核对/);
 p.ctx.window.receiveSchool(JSON.stringify(b),true,false);
 assert.equal(p.state().grades[0].score,'90');assert.match(p.sheet(),/无法确认新记录和本机记录属于同一账号/);
 p.click('close');assert.equal(p.state().grades[0].score,'90');
});
test('历史成绩一致且新增成绩，允许本人的日常增量同步',()=>{
 const p=context(),a=sampleSync();p.ctx.window.receiveSchool(JSON.stringify(a));
 a.grades.grades.push({name:'新增课程',credit:1,score:'95',term:'2026-2027-1'});
 p.ctx.window.receiveSchool(JSON.stringify(a),true,true);
 assert.equal(p.state().grades.length,3);
});
test('主修完整同步但考试查询缺失或 malformed 时保留旧记录，明确空数组才清空',()=>{
 const p=context(),a=sampleSync();a.exams=[['课程甲','上午','校区','考场','A']];
 p.ctx.window.receiveSchool(JSON.stringify(a));const first=p.state().history.campus_exams;
 delete a.exams;p.ctx.window.receiveSchool(JSON.stringify(a),true,true);
 assert.equal(p.state().campus.exams.length,1);assert.equal(p.state().history.campus_exams,first);
 a.exams=[['不完整']];p.ctx.window.receiveSchool(JSON.stringify(a),true,true);
 assert.equal(p.state().campus.exams.length,1);
 a.exams=[];p.ctx.window.receiveSchool(JSON.stringify(a),true,true);
 assert.deepEqual(p.state().campus.exams,[]);
});

test('触感反馈只在手机上由明确手势触发，关闭后不发出反馈',()=>{
 const saved=JSON.stringify({grades:[],plans:[{name:'总学分',need:3,done:1}],courses:[]});
 const p=context({encrypted:saved});
 p.click('table');assert.equal(p.calls.filter(v=>v==='haptic').length,1);
 p.click('settings');assert.match(p.sheet(),/触感反馈/);
 p.click('haptics');assert.equal(p.state().haptics,false);
 p.click('progress');assert.equal(p.calls.filter(v=>v==='haptic').length,1);
 p.click('settings');p.click('haptics');assert.equal(p.state().haptics,true);
 assert.equal(p.calls.filter(v=>v==='haptic').length,2);
 const q=context({native:false});q.click('settings');assert.doesNotMatch(q.sheet(),/触感反馈/);
 q.click('table');assert.equal(q.calls.includes('haptic'),false);
});

test('审查回归：同一账户漏读学分类别、已获学分减少、认定明细丢失均先核对，后台不覆盖',()=>{
 const term='2026-2027-1';
 const mk=()=>({courses:{term,courses:[{name:'测试甲',day:2,first:1,last:2,weeks:'1-14'}]},calendar:{term,start:'2026-09-07'},
  grades:{grades:[{name:'测试甲',code:'A1',credit:2,score:'90',type:'测试甲类'},{name:'测试乙',code:'B1',credit:1,score:'90',type:'测试乙类'}]},
  progress:[{name:'测试甲类',need:3,done:2,items:[{name:'测试甲',code:'A1',credit:2,acquired:2}]},{name:'测试乙类',need:3,done:1,items:[{name:'测试乙',code:'B1',credit:1,acquired:1}]}],
  curriculum:{total:6,extra:8,targets:{测试甲类:3,测试乙类:3}}});
 for(const hidden of [false,true])for(const change of [a=>a.progress.pop(),a=>{a.progress[0].done=1;a.progress[0].items[0].acquired=1;},a=>{a.progress[0].items=[];}]){
  const p=context(),before=mk();p.ctx.window.receiveSchool(JSON.stringify(before));const old=p.state();
  const after=mk();change(after);p.ctx.window.receiveSchool(JSON.stringify(after),true,hidden);
  assert.deepEqual(p.state(),old);
  if(hidden){assert.equal(p.el('#sheet').open,false);assert.match(p.el('#flash').textContent,/核对/);}
  else {assert.match(p.sheet(),/已获学分或已认定课程减少/);p.click('confirm');assert.notDeepEqual(p.state().plans,old.plans);}
 }
 const p=context(),a=mk();p.ctx.window.receiveSchool(JSON.stringify(a));
 delete a.curriculum.extra;p.ctx.window.receiveSchool(JSON.stringify(a));assert.equal(p.state().extra,8);
});
test('审查回归：同学期空课表须核对，并支持主动确认清空；后台保留原课表',()=>{
 for(const hidden of [true,false]){
  const p=context(),a=sampleSync();p.ctx.window.receiveSchool(JSON.stringify(a));const old=p.state();
  a.courses.courses=[];a.courses.emptyTerm=true;
  p.ctx.window.receiveSchool(JSON.stringify(a),true,hidden);assert.deepEqual(p.state(),old);
  if(hidden)assert.match(p.el('#flash').textContent,/核对/);
  else {assert.match(p.sheet(),/确认后将清空原课表/);p.click('confirm');assert.equal(p.state().courses.length,0);}
 }
});
test('审查回归：删除最后记录或清空唯一二课不等于退出；保留设置和一次撤销',()=>{
 const basic={courses:[],grades:[],plans:[{name:'总学分',need:90,done:12}],autoSync:false,campusArea:'fs',haptics:false};
 const p=context({encrypted:JSON.stringify(basic)});p.click('remove:plans:0');assert.ok(!p.calls.includes('wipe'));
 assert.equal(p.state().campusArea,'fs');assert.equal(p.state().autoSync,false);assert.equal(p.state().haptics,false);
 assert.equal(p.state().plans.length,0);assert.match(p.html(),/恢复上一版数据/);
 p.click('undo');p.click('restore');assert.equal(p.state().plans[0].done,12);
 const q=context({encrypted:JSON.stringify({...basic,plans:[],secondClass:{values:{thought:2}}})});
 q.events.submit({preventDefault(){},target:{id:'secondClassForm',fields:{thought:''},querySelector:q.el}});
 assert.ok(!q.calls.includes('wipe'));assert.deepEqual(q.state().secondClass.values,{});assert.equal(q.state().campusArea,'fs');
 q.click('undo');q.click('restore');assert.equal(q.state().secondClass.values.thought,2);
 q.click('clearAll');assert.ok(q.calls.includes('wipe'));assert.equal(q.state(),null);
});


test('审查回归：第一次同步有课表但学业不完整时，须先核对其他记录而非全部自动保存',()=>{
 const p=context(),a=sampleSync();delete a.curriculum;delete a.progress;
 p.ctx.window.receiveSchool(JSON.stringify(a));assert.equal(p.state(),null);assert.match(p.sheet(),/核对同步内容/);
 p.click('confirm');assert.ok(p.state().grades.length>0);
 const pure=context();delete a.grades;pure.ctx.window.receiveSchool(JSON.stringify(a));
 assert.ok(pure.state().courses.length>0);assert.equal(pure.state().grades.length,0);
});
test('审查回归：只有本人录入二课记录时不可无核对地归入首次同步的账号',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[],secondClass:{values:{thought:2}}})});
 const old=p.state(),a=sampleSync();
 p.ctx.window.receiveSchool(JSON.stringify(a));assert.deepEqual(p.state(),old);assert.match(p.sheet(),/同一账号/);
 p.click('confirm');assert.equal(p.state().secondClass.values.thought,2);assert.ok(p.state().grades.length>0);
});

function copySecondText(amount=4){
 const labels=['思想引领','创新创业','志愿公益','实践实习','文体艺术','菁英成长','技能培训'];
 return 'TEST_ONLY_NOT_STUDENT_DATA\n'+labels.map((label,i)=>label+'\n已获 '+[amount,1.25,1,.5,2.5,.25,1][i]+' / 当前预期 1.75 / 总预期 3.25').join('\n');
}
function secondPaste(p,fields){
 p.events.submit({preventDefault(){},target:{id:'secondImportForm',fields,querySelector:p.el}});
}
test('校方复制导入：核对前不写入，分类七类、成绩单口径与主修独立，原始文本不持久化',()=>{
 const p=context({encrypted:JSON.stringify({courses:[],grades:[],plans:[{name:'总学分',need:90,done:12}],autoSync:false,extra:10})});
 const old=p.state(),text=copySecondText();
 p.click('secondImport');assert.match(p.sheet(),/打开校方分类进度页/);
 p.click('secondBrowser:progress');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/second-progress');
 p.click('secondBrowser:transcript');assert.equal(p.ctx.location.href,'https://keban.invalid/cmd/second-transcript');
 secondPaste(p,{progressText:text,transcriptText:'获得总学分 : 7 查看详情 >'});
 assert.deepEqual(p.state(),old);assert.match(p.sheet(),/核对二课导入/);assert.match(p.sheet(),/成绩单获得总学分 <b>7/);
 assert.match(p.sheet(),/10.5 学分/);assert.match(p.sheet(),/7.5 学分/);assert.match(p.sheet(),/缺口合计 2.5 学分/);
 assert.match(p.sheet(),/当前预期 1.75 · 总预期 3.25/);assert.doesNotMatch(p.sheet(),/TEST_ONLY_NOT_STUDENT_DATA/);
 p.click('close');p.click('secondConfirm');assert.deepEqual(p.state(),old);
 p.click('secondImport');secondPaste(p,{progressText:text,transcriptText:'获得总学分 : 7 查看详情 >'});p.click('secondConfirm');
 const saved=p.state();assert.equal(saved.plans[0].done,12);assert.equal(saved.secondClass.values.thought,4);assert.equal(saved.secondClass.transcript.total,7);
 assert.doesNotMatch(JSON.stringify(saved),/TEST_ONLY_NOT_STUDENT_DATA|查看详情/);
 p.click('secondView');assert.match(p.sheet(),/分别保留，不互相替换/);
 const restored=context({encrypted:JSON.stringify(saved)});restored.click('secondView');assert.match(restored.sheet(),/成绩单获得总学分 <b>7/);assert.match(restored.sheet(),/当前预期 1.75/);
});
test('校方复制导入：两栏分开更新；失败、撤销、手填和主动清除均不误丢另一栏',()=>{
 const p=context();
 p.click('secondImport');secondPaste(p,{progressText:'',transcriptText:'获得总学分 : 0'});p.click('secondConfirm');
 assert.equal(p.state().secondClass.transcript.total,0);assert.deepEqual(p.state().secondClass.values,{});
 assert.match(p.html(),/第二课堂/);
 p.click('secondImport');secondPaste(p,{progressText:copySecondText(),transcriptText:''});p.click('secondConfirm');
 assert.equal(p.state().secondClass.transcript.total,0);assert.equal(p.state().secondClass.values.thought,4);
 const before=p.state();
 p.click('secondImport');secondPaste(p,{progressText:'不完整的分类',transcriptText:'获得总学分 : 7'});assert.deepEqual(p.state(),before);assert.match(p.el('.error').textContent,/未能完整识别/);
 p.click('secondImport');secondPaste(p,{progressText:copySecondText(3),transcriptText:'7'});assert.deepEqual(p.state(),before);
 p.click('secondImport');secondPaste(p,{progressText:'',transcriptText:'获得总学分 : 8'});p.click('secondConfirm');
 assert.equal(p.state().secondClass.transcript.total,8);assert.equal(p.state().secondClass.values.thought,4);
 p.click('secondEdit');p.events.submit({preventDefault(){},target:{id:'secondClassForm',fields:{thought:'1'},querySelector:p.el}});
 assert.equal(p.state().secondClass.values.thought,1);assert.equal(p.state().secondClass.transcript.total,8);assert.equal(p.state().secondClass.officialProgress,undefined);
 p.click('secondView');p.click('secondClearTranscript');assert.equal(p.state().secondClass.transcript.total,8);p.click('secondRemoveTranscript');
 assert.equal(p.state().secondClass.transcript,undefined);assert.equal(p.state().secondClass.values.thought,1);
 p.click('mask');p.click('secondView');assert.equal(p.el('#sheet').open,false);assert.doesNotMatch(p.html(),/分类已获合计 1 学分/);
 p.click('mask');p.click('clearAll');assert.equal(p.state(),null);
});
test('三端二课入口仅打开固定外部页面，禁止把 HTTP 二课加入校方 WebView 信任名单',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'../..');
 const read=f=>fs.readFileSync(path.join(root,f),'utf8');
 for(const f of ['src/SchoolPages.java','windows/src/SchoolPages.cs','ios/Sources/SchoolPages.swift'])assert.doesNotMatch(read(f),/2ketang\.gdufe\.edu\.cn/);
 for(const f of ['src/MainActivity.java','windows/src/MainWindow.cs','ios/Sources/MainController.swift']){
  const code=read(f);assert.match(code,/http:\/\/2ketang\.gdufe\.edu\.cn\/#\/pages\/my\/credit\/progress/);
  assert.match(code,/http:\/\/2ketang\.gdufe\.edu\.cn\/#\/pages\/my\/transcript\/index/);
  assert.match(code,/second-progress/);assert.match(code,/second-transcript/);
 }
 const nativeApp=context();nativeApp.click('secondView');nativeApp.click('secondImport');
 nativeApp.click('secondBrowser:bad');assert.equal(nativeApp.ctx.location.href,'');
 const web=context({native:false});web.click('secondView');web.click('secondImport');
 assert.match(web.sheet(),/target="_blank" rel="noopener noreferrer" href="http:\/\/2ketang\.gdufe\.edu\.cn/);
 assert.deepEqual(web.calls,[]);
});
