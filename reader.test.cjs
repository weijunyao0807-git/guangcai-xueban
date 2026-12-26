// DOM-shaped unit fixtures. No campus account, browser session or network required.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const K=require('./viewer/dist/core.js'),reader=fs.readFileSync(path.join(__dirname,'reader.js'),'utf8');
const cell=(innerText,colSpan=1,rowSpan=1)=>({innerText,offsetWidth:10,colSpan,rowSpan,querySelector(){return null;},querySelectorAll(){return [];}});
const row=(...values)=>({...cell(''),cells:values.map(x=>typeof x==='string'?cell(x):x),get innerText(){return this.cells.map(c=>c.innerText).join('\t');}});
const table=(...rows)=>({...cell(''),rows});
const doc=(name,title,opts={})=>{
 const root=opts.root||'https://jwxt.gdufe.edu.cn/jsxsd/';
 const url=new URL(root+name);
 const links={首页:'framework/main.jsp',学业进度查询:'pyfa/xyjdcx',我的培养方案:'pyfa/pyfazd_query',学期课表:'xskb/xskb_list.do',教学周历:'jxzl/jxzl_query',课程成绩查询:'kscj/cjcx_query'};
 const select=label=>({...cell(label),selectedOptions:[cell(label)]});
 const elements={'select#xnxq01id':select('2026-2027-1'),'select#zc':select('(全部)'),...opts.elements};
 const d={title,location:url,baseURI:url.href,body:{innerText:opts.text||title},clicks:[],
  querySelector(selector){return elements[selector]||null;},
  querySelectorAll(selector){
   if(selector.startsWith('table'))return opts.tables||[];
   if(selector.startsWith('input[type'))return opts.login?[cell('')]:[];
   if(selector==='a[href]')return (opts.links||[]).map(name=>({...cell(name),hasAttribute(){return false;},getAttribute(){return opts.override||root+(links[name]||'test');},click(){d.clicks.push(name);}}));
   return [];
  }
 };
 if(opts.query){
  elements['#btn_query']={...cell(''),value:'查 询',click(){d.clicks.push('查询');}};
  for(const [k,v] of Object.entries(opts.query))elements['select#'+k]=select(v);
 }
 return d;
};
function run(document,visited=[],allowQuery=true,target='',term=''){
 const opts={visited,allowQuery,target,term};
 const result=vm.runInNewContext(reader+'\nreadAcademicPage(K,opts)',{document,K,opts,URL,getComputedStyle:()=>({visibility:'visible'}),setTimeout:fn=>fn()});
 return JSON.parse(JSON.stringify(result));
}
function block(a){
 const text=a.join('\n---------------------\n');
 const b=cell(text);b.querySelectorAll=sel=>sel==='[title]'?a.flatMap(t=>['','老师','周次(节次)','教室',''].map((title,i)=>({...cell(t.split('\n')[i]),title}))):[];
 const td=cell(text);td.querySelectorAll=q=>q.includes('.kbcontent')?[b]:[];return td;
}
const days=[...'一二三四五六日'].map(x=>'星期'+x);
const kb=table(row('',...days),
 row('第一二节',block(['课程甲\n老师甲\n1-16(周)\n教学楼 A\n[01-02]节']),'','','','','',''),
 row('第三四节','','','',block(['课程乙\n老师乙\n1,13-16(周)\nB\n[03-04]节','课程丙\n老师丙\n7-12(周)\nB\n[03-04]节','课程丁\n老师丁\n2-6(周)\nB\n[03-04]节']),'','',''),
 row('第五六节','','','','',block(['课程戊\n老师甲\n1-16(单周)\n教室\n[05-06]节']),'',''),row('备注:',cell('未安排时间课程：',7)));
const cal=table(row('','星期日',...days.slice(0,6),'备注'),row('1','09月06日','07','08','09','10','11','09月12日',''));
const dist=table(row('课程类别','课程性质',cell('各学期建议修读学分',8),'合计'),row('1','2','3','4','5','6','7','8'),
 row(cell('通识课',1,2),'必修','20','0','20.0'),row('选修','4','0','4.0'),row(cell('合计',2),'24.0'));
const group=(title,need,earned,course,code)=>table(row(cell(title+' 《参考表》\n需修读总学分： 详细信息',9)),row('课程模块','课程性质','课程代码','课程名称','学分','建议修读学期','免听、免修','模块应修学分','已获学分'),
 row('类别','必修',code,course,earned,'1','',need,earned),row(cell('合计',7),need,earned));
const scores=table(row(...'序号 开课学期 课程编号 课程名称 平时成绩 实验成绩 期末成绩 成绩 学分 总学时 考核方式 课程属性 课程性质 通选课分类 考试性质 成绩标识 备注'.split(' ')),
 ...['A','B','C'].map((code,i)=>row(String(i+1),'2026-2027-1',code,'课'+code,'','90','70','80',['2','1.5','2'][i],'20','考查','必修','通识课','','正常','','')));
const links=['我的培养方案','学业进度查询','学期课表','首页'];
const pages={
 progress:doc('pyfa/xyjdcx','学业进度查询',{text:' » 学业进度查询 » 学业进度查询(主修)',links,tables:[group('体育课必修','4','2','课A','A'),group('通识课必修','16','1.5','课B','B'),group('通识课选修','','2','课C','C')]}),
 curriculum:doc('pyfa/pyfazd_query','指导培养方案',{links,tables:[dist],text:'每个学生还须取得8个第二课堂学分'}),
 courses:doc('xskb/xskb_list.do','学期理论课表',{links,elements:{'table#kbtable':kb}}),
 calendar:doc('jxzl/jxzl_query','教学周历查看',{links:['首页'],elements:{'table#kbtable':cal}}),
 grades:doc('kscj/cjcx_list','学生个人考试成绩',{links:['首页'],elements:{'table#dataList':scores}})
};
test('阻止读取登录表单和其他页面，非查询动作不触发',()=>{
 const login=doc('','登录',{login:true,links:['学业进度查询']});
 assert.equal(run(login).login,true);assert.deepEqual(login.clicks,[]);
 const wrong=doc('xsxk/xklc_list','学生选课',{links:['去选课','退选','确认','修改密码','评价教师']});
 assert.equal(run(wrong).ready,false);assert.deepEqual(wrong.clicks,[]);
});
test('只允许指定的主修和全成绩查询，手动读取禁止跳页',()=>{
 const q=doc('pyfa/xyjdcx','学业进度查询',{links,query:{xdlx:'主修'}});
 assert.equal(run(q,[],true,'progress').query,'progress');assert.deepEqual(q.clicks,['查询']);
 assert.equal(run(q,[],false,'progress').query,'');assert.deepEqual(q.clicks,['查询']);
 const g=doc('kscj/cjcx_query','课程成绩查询',{query:{kksj:'---请选择---',kcxz:'---请选择---',fxkc:'主修课程',xsfs:'显示全部成绩'}});
 assert.equal(run(g,[],true,'grades').query,'grades');assert.deepEqual(g.clicks,['查询']);
});
test('同格分时段、单双周、离散周次与周历独立解析',()=>{
 const courses=run(pages.courses,[],false).parts.courses;
 assert.equal(courses.courses.length,5);assert.equal(courses.skipped,0);
 assert.deepEqual(courses.courses.filter(c=>c.day===4&&K.during(c,16)).map(c=>c.name),['课程乙']);
 assert.deepEqual(courses.courses.filter(c=>c.day===4&&K.during(c,5)).map(c=>c.name),['课程丁']);
 assert.equal(courses.courses[4].weeks,'1-16单');assert.equal(courses.courses[4].place,'教室');assert.equal(courses.courses[4].teacher,'老师甲');
 assert.deepEqual(run(pages.calendar,[],false).parts.calendar,{term:'2026-2027-1',start:'2026-09-07'});
});
test('五页导航顺序及一致性核验，第二课堂不能计入主修',()=>{
 const home=doc('framework/main.jsp','学生个人中心',{links:['学业进度查询','课程成绩查询','教学周历','选课中心']});
 assert.equal(run(home).ready,true);assert.deepEqual(home.clicks,[]);
 const parts={};
 for(const k of ['progress','curriculum','courses','calendar','grades']){
  const r=run(pages[k],Object.keys(parts),true,k,parts.courses?.term);assert.deepEqual(Object.keys(r.parts),[k]);Object.assign(parts,r.parts);
 }
 const result=K.reconcile(parts);
 assert.equal(result.automatic,true,JSON.stringify(result.notes));assert.equal(result.extra,8);
 assert.equal(result.set.grades[0].type,'体育课必修');
 const s=K.stats({...result.set,combine:true});assert.equal(s.need,24);assert.equal(s.done,5.5);assert.equal(s.gap,18.5);
 parts.calendar.term='2026-2027-2';assert.equal(K.reconcile(parts).automatic,false);
 delete parts.progress;assert.equal(K.reconcile(parts).set.plans.length,0);
});
test('同名菜单只允许指定路径，跨站和错误页面一律不读取',()=>{
 for(const override of ['https://example.org/','http://jwxt.gdufe.edu.cn/jsxsd/pyfa/xyjdcx','/jsxsd/other','/jsxsd/kscj/cjcx_list','/authserver/login']){
  const d=doc('framework/main.jsp','其他',{override,links:['学业进度查询']});
  assert.equal(run(d).ready,false);assert.deepEqual(d.clicks,[]);
 }
 for(const root of ['https://sec.gdufe.edu.cn/authserver/','https://example.org/jsxsd/','http://jwxt.gdufe.edu.cn/jsxsd/']){
  const d=doc('kscj/cjcx_list','学生个人考试成绩',{root,elements:{'table#dataList':scores}});
  assert.deepEqual(run(d).parts,{});
 }
 const withForm=doc('kscj/cjcx_list','学生个人考试成绩',{login:true,elements:{'table#dataList':scores}});
 assert.deepEqual(run(withForm).parts,{});
});
test('WebVPN 仅允许同一代理前缀的教务查询页面',()=>{
 const root='https://sec.gdufe.edu.cn/webvpn/AAA=/BBB=/jsxsd/';
 const d=doc('framework/main.jsp','其他',{root,links:['课程成绩查询']});
 assert.equal(run(d).ready,true);
 const cross=doc('framework/main.jsp','其他',{root,links:['课程成绩查询'],override:root.replace('BBB','CCC')+'kscj/cjcx_query'});
 assert.equal(run(cross).ready,false);
 const course=doc('xskb/xskb_list.do','学期理论课表',{root,elements:{'table#kbtable':kb}});
 assert.equal(run(course).parts.courses.courses.length,5);
});
test('只在 WebVPN 资源首页识别唯一可见的本人教务入口，不触碰认证页面',()=>{
 const js=fs.readFileSync(path.join(__dirname,'gateway.js'),'utf8');
 const safe='https://sec.gdufe.edu.cn/webvpn/AA=/BB=/jsxsd/';
 function dashboard(urls,route='rump_frontend/#/home',auth=false){
  const location=new URL('https://sec.gdufe.edu.cn/'+route);
  const document={location,baseURI:location.href,querySelector(){return auth?{}:null;},querySelectorAll(){
   return urls.map(href=>({innerText:'教务管理系统',hasAttribute:()=>false,getAttribute:()=>href,getClientRects:()=>[{}]}));
  }};
  return vm.runInNewContext(js,{URL,document,getComputedStyle:()=>({visibility:'visible'})});
 }
 assert.equal(dashboard([safe]),safe);
 assert.equal(dashboard([safe],'rump_frontend/nav/'),safe);
 assert.equal(dashboard([safe],'rump_frontend/nav/#/home'),safe);
 assert.equal(dashboard([safe,safe.replace('BB','CC')]),'');
 for(const bad of [safe.replace('https:','http:'),safe+'xsxk/course',safe+'?login=1',safe.replace('sec.gdufe.edu.cn','example.org')])assert.equal(dashboard([bad]),'');
 assert.equal(dashboard([safe],'authserver/login'),'');assert.equal(dashboard([safe],'rump_frontend/',true),'');
});
test('WebVPN 资源卡片为点击式元素时自动点开唯一入口',()=>{
 const js=fs.readFileSync(path.join(__dirname,'gateway.js'),'utf8');
 const location=new URL('https://sec.gdufe.edu.cn/rump_frontend/#/home');
 const clicks=[],timers=[];
 const card={innerText:'教务系统',tagName:'DIV',getAttribute:k=>k==='onclick'?'openApp()':null,getClientRects:()=>[{}],closest:()=>null,click(){clicks.push(1);}};
 const document={location,baseURI:location.href,querySelector(){return null;},querySelectorAll(sel){return sel.startsWith('a[')?[]:[card];}};
 const result=vm.runInNewContext(js,{URL,document,getComputedStyle:()=>({visibility:'visible'}),setTimeout:fn=>timers.push(fn)});
 assert.equal(result,'card');assert.equal(clicks.length,0);timers.forEach(f=>f());assert.equal(clicks.length,1);
});
test('自动选择主修查询，课表使用全部周次，拒绝非查询表单',()=>{
 const select=(...texts)=>({offsetWidth:1,selectedIndex:0,options:texts.map((text,index)=>({...cell(text),index})),get selectedOptions(){return [this.options[this.selectedIndex]];}});
 const major=select('辅修','主修'),week=select('第1周','(全部)');
 const btn={...cell('查询'),type:'button',value:'查询',click(){this.clicks=(this.clicks||0)+1;}};
 const q=doc('pyfa/xyjdcx','学业进度查询',{elements:{'select#xdlx':major,'#btn_query':btn}});
 assert.equal(run(q,[],true,'progress').query,'progress');assert.equal(major.selectedIndex,1);
 const d=doc('xskb/xskb_list.do','学期理论课表',{elements:{'select#zc':week,'#btn_query':btn,'table#kbtable':kb}});
 assert.equal(run(d,[],true,'courses').query,'courses');assert.equal(week.selectedIndex,1);
 assert.equal(run(d,[],false,'courses').parts.courses.courses.length,5);
 assert.equal(btn.clicks,2);
 btn.form={getAttribute:()=>'/jsxsd/xsxk/enroll'};
 assert.equal(run(q,[],true,'progress').query,'');assert.equal(btn.clicks,2);
});
test('预约的查询目标与周历学期必须吻合，未跳页时也能重新识别结果',()=>{
 const d=pages.calendar;
 assert.deepEqual(run(d,[],true,'progress').parts,{});
 assert.deepEqual(run(d,[],true,'calendar','2026-2027-2').parts,{});
 assert.ok(run(d,[],true,'calendar','2026-2027-1').parts.calendar);
 const q=doc('pyfa/xyjdcx','学业进度查询',{query:{xdlx:'主修'}});
 assert.equal(run(q,[],true,'progress').query,'progress');
 assert.equal(run(q,[],false,'progress').query,'');assert.deepEqual(q.clicks,['查询']);
 assert.ok(run(pages.progress,[],false,'progress').parts.progress);
});
test('两个实际学生首页进入后可直接读取带隐藏控件的课表，无需访问选课中心',()=>{
 for(const root of ['https://jwxt.gdufe.edu.cn/jsxsd/','https://sec.gdufe.edu.cn/webvpn/ABC=/XYZ=/jsxsd/']){
  for(const page of ['framework/main.jsp','framework/xsMain.jsp']){
   const home=doc(page,'学生个人中心',{root,links:['选课中心']});
   assert.equal(run(home).ready,true);assert.deepEqual(home.clicks,[]);
  }
  const td=block(['课程甲\n任课老师甲\n1-16(周)\n教学楼一\n[01-02]节','课程乙\n任课老师乙\n17-18(周)\n教学楼二\n[01-02]节']);
  // Real timetable cells have hidden fields before the visible .kbcontent block.
  td.querySelector=s=>s.includes('input')&&!s.includes(':not([type=hidden])')?{type:'hidden'}:null;
  const schedule=table(row('',...days),row('第一二节',td,'','','','','',''));
  const d=doc('xskb/xskb_list.do','学期理论课表',{root,elements:{'table#kbtable':schedule}});
  const x=run(d,[],true,'courses').parts.courses;
  assert.equal(x.courses.length,2);assert.equal(x.courses[0].place,'教学楼一');
  assert.equal(x.courses[1].teacher,'任课老师乙');assert.equal(x.courses[1].weeks,'17-18');
  assert.deepEqual(d.clicks,[]);
 }
});
test('课表每节一行与跨行课程：中文节次标签和 rowSpan 合并，不再漏第9-11节课程',()=>{
 const cn=['一','二','三','四','五','六','七','八','九','十','十一','十二'];
 const text='初级财务会计学\n2026审计学(智)\n1-16(周)\n笃行楼(SJ2)';
 const td=block([text]);td.rowSpan=3;
 const rows=[row('',...days)];
 for(let n=1;n<=12;n++){
  const label='第'+cn[n-1]+'节';
  if(n===9)rows.push(row(label,'','',td,'','','',''));
  else if(n===10||n===11)rows.push(row(label,'','','','','',''));
  else rows.push(row(label,'','','','','','',''));
 }
 const d=doc('xskb/xskb_list.do','学期理论课表',{elements:{'table#kbtable':table(...rows)}});
 const x=run(d,[],true,'courses').parts.courses;
 const c=x.courses.find(c=>c.name==='初级财务会计学');
 assert.ok(c,JSON.stringify(x));assert.equal(c.day,3);assert.equal(c.first,9);assert.equal(c.last,11);assert.equal(c.weeks,'1-16');assert.equal(c.place,'笃行楼(SJ2)');assert.equal(x.skipped,0);
});
test('课表格子的中文范围节次标签（第九-十一节）可解析',()=>{
 const td=block(['课程甲\n老师甲\n1-16(周)\n教学楼']);
 const t=table(row('',...days),row('第九-十一节',td,'','','','','',''));
 const d=doc('xskb/xskb_list.do','学期理论课表',{elements:{'table#kbtable':t}});
 const c=run(d,[],true,'courses').parts.courses.courses[0];
 assert.equal(c.day,1);assert.equal(c.first,9);assert.equal(c.last,11);assert.equal(c.weeks,'1-16');
});
test('成绩页按学校真实标签读取专业人数、排名时间和分项成绩，只返回数字与日期',()=>{
 const d=doc('kscj/cjcx_list','学生个人考试成绩',{text:'不应保存的内容  主修课程平均学分绩点3.456，在专业200名学生中排名17， 辅修课程平均学分绩点0。\n排名时间：2026-09-02（排名非实时排名，时间点后成绩变动未计入排名）',elements:{'table#dataList':scores}});
 const data=run(d,[],true,'grades').parts.grades;
 assert.deepEqual(data.metrics,{gpa:3.456,minor:0,rank:17,size:200,date:'2026-09-02'});
 assert.equal(data.grades[0].usual,undefined);assert.equal(data.grades[0].experiment,'90');assert.equal(data.grades[0].finalExam,'70');assert.equal(data.grades[0].hours,'20');
 assert.doesNotMatch(JSON.stringify(data),/不应保存/);
});
test('考试安排只收集必要列，等级考试支持双层表头，空查询不会阻断主同步',()=>{
 const exam=table(row('序号','课程编号','课程名称','考试时间','考场所在校区','考场','准卡证号','操作'),row('1','A','课甲','上午','校区','教室','PRIVATE','操作'));
 const item=doc('xsks/xsksap_list','考试安排查询',{tables:[exam]});
 assert.deepEqual(run(item,[],true,'exams').parts.exams,[['课甲','上午','校区','教室','A']]);
 const cert=table(row('序号','考级课程(等级)','分数类成绩','等级类成绩','考级时间'),row('笔试','机试','总成绩','笔试','机试','总成绩'),row('1','考试甲','77','','77','','','合格','秋季'));
 const d=doc('kscj/djkscj_list','等级考试成绩',{tables:[cert]});
 assert.deepEqual(run(d,[],true,'certs').parts.certs[0],['考试甲','77','合格','秋季','77','','','']);
 const list=doc('ggly/ysgg_query','已收公告',{tables:[table(row('序号','标题','类别','发送人','发送时间','操作'))]});
 assert.equal(run(list,[],true,'notices').parts.notices,undefined);
 const empty=doc('ggly/ysgg_query','已收公告',{tables:[table(row('序号','标题','类别','发送人','发送时间','操作'),row(cell('暂无数据',6)))]});
 assert.deepEqual(run(empty,[],true,'notices').parts.notices,[]);
 const malformed=doc('ggly/ysgg_query','已收公告',{tables:[table(row('序号','标题','类别','发送人','发送时间','操作'),row('正在加载'))]});
 assert.equal(run(malformed,[],true,'notices').parts.notices,undefined);
});
test('教学周自动读取多种日期格式，不猜测缺少的开课时间',()=>{
 const t=table(row('','星期日',...days.slice(0,6)),row('第1周','06','2026-09-07','08','09','10','11','12'));
 const d=doc('jxzl/jxzl_query','教学周历查看',{elements:{'table#kbtable':t}});
 assert.equal(run(d,[],true,'calendar','2026-2027-1').parts.calendar.start,'2026-09-07');
 assert.equal(run(pages.courses).parts.courses.courses[0].slot,undefined);
});

test('真实学业进度页：标题和需修读行之后才是表头，空已获按 0，空选修分组跳过',()=>{
 const head=row('课程模块','课程性质','课程代码','课程名称','学分','建议修读学期','免听、免修','模块应修学分','已获学分');
 const filled=table(row('通识课必修'),row('需修读总学分： 详细信息'),head,
  row('思政二类','必修','21401122','新中国史','2','1,2,3,4,5,6,7,8','','2',''),
  row('外语类','必修','21090183','大学日语Ⅰ','3','1','','10',''),
  row(cell('合计',7),'49',''));
 const empty=table(row('通识课选修 《广东财经大学2026年版通识选修课程设置一览表》'),row('需修读总学分： 详细信息'),head,row(cell('合计',7),'',''));
 const d=doc('pyfa/xyjdcx','学业进度查询',{text:' » 学业进度查询 » 学业进度查询(主修)',links,tables:[filled,empty]});
 const r=run(d,[],false,'progress');
 assert.equal(r.parts.progress.length,1);
 const g=r.parts.progress[0];
 assert.equal(g.name,'通识课必修');assert.equal(g.need,49);assert.equal(g.done,0);
 assert.equal(g.items.length,2);assert.equal(g.items[0].name,'新中国史');assert.equal(g.items[0].code,'21401122');assert.equal(g.items[0].acquired,0);
});

test('真实培养方案页：表一学分学期分布表的目标、合计与第二课堂',()=>{
 const dist2=table(
  row(cell('跨境电子商务专业表一：学分学期分布表（不含第二课堂学分）',12)),
  row('课程类别','课程性质',cell('各学期建议修读学分',8),'合计'),row('1','2','3','4','5','6','7','8'),
  row(cell('通识课',1,2),'必修','17.5','14.0','9.5','4.5','4.5','5.0','0.0','0.0','55.0'),
  row('选修','2.0','0.0','0.0','0.0','0.0','4.0','0.0','0.0','10.0'),
  row(cell('学科基础课',1,2),'必修','6.0','8.0','8.0','9.0','2.0','2.0','0.0','0.0','35.0'),
  row(cell('专业课',1,2),'必修','0.0','4.0','6.0','5.0','9.0','10.0','0.0','0.0','42.0'),
  row('选修','0.0','0.0','2.0','4.0','4.0','2.0','0.0','0.0','12.0'),
  row(cell('合计',2),'25.5','26.0','25.5','22.5','23.5','23.0','0.0','8.0','154.0'));
 const d=doc('pyfa/pyfazd_query','指导培养方案',{links,tables:[dist2],text:'主修本专业的学生应修满154学分。每个学生还须取得10个第二课堂学分。'});
 const r=run(d,[],false,'curriculum');
 assert.deepEqual(r.parts.curriculum,{targets:{通识课必修:55,通识课选修:10,学科基础课必修:35,专业课必修:42,专业课选修:12},total:154,extra:10});
});

test('考试安排：考试安排查询自动把学期类别选为期末并核对当前学期',()=>{
 const select=(...texts)=>({offsetWidth:1,selectedIndex:0,options:texts.map((text,index)=>({...cell(text),index})),get selectedOptions(){return [this.options[this.selectedIndex]];}});
 const xqlb=select('---请选择---','期初','期中','期末'),term=select('2025-2026-2','2026-2027-1');
 const btn={...cell('查询'),type:'button',value:'查询',click(){this.clicks=(this.clicks||0)+1;}};
 const d=doc('xsks/xsksap_query','我的考试 - 考试安排查询',{elements:{'select#xqlb':xqlb,'select#xnxqid':term,'#btn_query':btn}});
 const r=run(d,[],true,'exams','2026-2027-1');
 assert.equal(r.query,'exams');
 assert.equal(xqlb.selectedOptions[0].innerText,'期末');
 assert.equal(term.selectedOptions[0].innerText,'2026-2027-1');
 assert.equal(btn.clicks,1);
});

function readGrid(grid){
 const d=doc('xskb/xskb_list.do','学期理论课表',{elements:{'table#kbtable':grid}});
 return run(d,[],false,'courses').parts.courses;
}
test('第 16 周从教务表格、周历、加密保存接口到周视图共 13 次，周三第 9–11 节占三行',()=>{
 const {context}=require('./viewer/tests/harness.cjs');
 // Artificial labels and places only. One named regression, no student identifiers.
 const cls=n=>block(['测试课'+n+'\n教师\n1-16(周)\n教学楼']);
 const evening=block(['初级财务会计学\n任课教师\n1–8(周)、10–16(周)\n教学楼']);
 const grid=table(row('',...days),
  row('第一二节','',cls(1),'',cls(2),'','',''),
  row('第三四节','',cls(3),cls(4),cls(5),cls(6),'',''),
  row('第五六节',cls(7),'','',cls(8),cls(9),'',''),
  row('第七八节','','','',cls(10),cls(11),'',''),
  row('晚上 第九至十一节',block(['测试课12\n教师\n1-16(周)\n教学楼\n[09-10]节']),'',evening,'','','',''),
  row('备注:',cell('未安排时间课程：实践项目、校外课程',7)));
 const courses=readGrid(grid),calendar=run(pages.calendar,[],false).parts.calendar;
 assert.equal(courses.skipped,0);assert.equal(courses.courses.length,13);
 assert.deepEqual(courses.unplaced,['实践项目','校外课程']);
 const one=courses.courses.find(c=>c.name==='初级财务会计学');
 assert.deepEqual([one.day,one.first,one.last,one.weeks],[3,9,11,'1-8,10-16']);
 assert.ok(K.during(one,16));assert.ok(!K.during(one,9));
 const app=context();app.ctx.window.receiveSchool(JSON.stringify({courses,calendar}));
 assert.equal(app.state().courses.length,13);assert.equal(app.state().start,'2026-09-07');
 const p=context({encrypted:JSON.stringify(app.state())});p.click('table');p.click('week:16');
 const gridHtml=()=>p.html().split('class="weekgrid"')[1].split('class="row gridfoot"')[0];
 assert.match(p.html(),/共 13 次课/);assert.match(p.html(),/时间待定.*实践项目.*校外课程/);
 assert.equal(gridHtml().match(/class="lessonblock"/g).length,13);
 assert.match(gridHtml(),/grid-row:10\/span 3;grid-column:4"[^>]*>.*?初级财务会计学/);
 assert.deepEqual([2,3,4,5,6,7,8].map(n=>gridHtml().split('grid-column:'+n+'" data-a=').length-1),[2,2,2,4,3,0,0]);
 p.click('week:9');assert.doesNotMatch(gridHtml(),/初级财务会计学/);
 p.click('week:16');p.click('layout:list');
 assert.match(p.html(),/星期三　12月23日.*初级财务会计学.*9–11 节/);
 p.events.input({target:{id:'courseSearch',value:'财务会计'}});
 assert.match(p.el('#courseResults').innerHTML,/初级财务会计学/);assert.doesNotMatch(p.el('#courseResults').innerHTML,/测试课/);
});
test('同一格两门课的缺失教室不向前错配，连续两段周次分别按节次显示',()=>{
 const mixed=block(['甲课\n老师甲\n1-8(周)\n\n[09-11节]','乙课\n老师乙\n10-16(周)\n教室乙\n[09-11节]']);
 const multi=cell('丙课\n1-8(单周)[09-10节]\n10-16(双周)[09-11节]\n地点：教室丙');
 const c=readGrid(table(row('',...days),row('第九十十一节',mixed,multi,'','','','','')));
 assert.equal(c.skipped,0);assert.equal(c.courses.length,4);
 assert.deepEqual(c.courses.map(x=>[x.name,x.place,x.last,x.weeks]),[
  ['甲课','',11,'1-8'],['乙课','教室乙',11,'10-16'],['丙课','教室丙',10,'1-8单'],['丙课','教室丙',11,'10-16双']]);
});
test('无横线的多课程单元格与分行周次不丢课，无法确认的格子提示核对',()=>{
 const c=readGrid(table(row('',...days),row('第9–11节',
  cell('课程名称：课堂甲\n教师：甲\n1-8周\n10-16周[9-11节]\n课程名称：课堂乙\n教师：乙\n第9周\n教室：一楼'),
  cell('课堂丙\n未标周次'),'','','','','')));
 assert.deepEqual(c.courses.map(x=>[x.name,x.weeks]),[['课堂甲','1-8,10-16'],['课堂乙','9']]);
 assert.equal(c.skipped,1);
 const info=K.reconcile({courses:c,calendar:{term:c.term,start:'2026-09-07'}});
 assert.ok(!info.automatic);assert.match(info.notes.join(''),/1 条排课/);
});

test('同一行两段时间，第 16 周读取三节而非前半学期的两节',()=>{
 const c=readGrid(table(row('',...days),row('晚上',cell('课程甲\n课程属性：必修\n1-8(周)[09-10]节，10-16(周)[09-11]节'),'','','','','','')));
 assert.deepEqual(c.courses.map(x=>[x.type,x.first,x.last,x.weeks]),[['必修',9,10,'1-8'],['必修',9,11,'10-16']]);
});
test('学业进度合并列仍能匹配到每门课的课程性质',()=>{
 const head=row('课程模块','课程性质','课程代码','课程名称','学分','建议修读学期','免听、免修','模块应修学分','已获学分');
 const t=table(row('专业课'),head,row(cell('方向课',1,2),cell('选修',1,2),'K1','课堂甲','2','1','','4',''),
  row('K2','课堂乙','2','1','','4',''),row(cell('合计',7),'4','0'));
 const d=doc('pyfa/xyjdcx','学业进度查询',{text:' » 学业进度查询(主修)',links,tables:[t]});
 const {progress}=run(d,[],false,'progress').parts;
 const plan=K.clean('plans',progress[0]);
 assert.deepEqual(plan.items.map(i=>[i.name,i.nature]),[['课堂甲','选修'],['课堂乙','选修']]);
 const stats=K.stats({plans:[plan],grades:[],courses:[{name:'课堂乙',day:3,first:9,last:11,weeks:'1-16'}]});
 assert.equal(K.courseKind(stats.current.list[0]),'elective');
});
