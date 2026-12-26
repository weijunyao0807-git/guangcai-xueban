const assert=require('node:assert/strict');
const test=require('node:test');
const K=require('../dist/core.js');
const grade=(name,credit,score,code='',type='A')=>K.clean('grades',{name,credit,score,code,type});
const db=(grades=[],plans=[],combine=false)=>({grades,plans,combine});
test('教学周、跨年和星期日',()=>{
  assert.equal(K.week('2026-12-21','2026-09-07'),16);
  assert.equal(K.week('2027-01-04','2026-09-07'),18);
  assert.equal(K.weekday('2026-12-27'),7);
  assert.equal(K.monday('2026-12-27'),'2026-12-21');
  assert.equal(K.offset('2026-12-31',1),'2027-01-01');
});
test('单双周、分段周和离散周',()=>{
  assert.deepEqual(K.weekList('1-8(单周)'),[1,3,5,7]);
  assert.deepEqual(K.weekList('1-8(双周)'),[2,4,6,8]);
  assert.deepEqual(K.weekList('1,13-16(周)'),[1,13,14,15,16]);
  assert.deepEqual(K.weekList('6,8,11,13(周)'),[6,8,11,13]);
  for(const s of ['0-17','4-2','1-33','未安排'])assert.deepEqual(K.weekList(s),[]);
  assert.deepEqual(K.sections('第01-02节'),[1,2]);
  assert.equal(K.sections('2,5'),null);
  assert.deepEqual(K.parseSlot('1-16(单周)\n博学楼 303\n[05-06]节'),{period:'05-06',day:undefined,weeks:'1-16单'});
});
test('同课程代码重修、未通过、待定、成绩冲突',()=>{
 const a=grade('A',1.5,'91','0007');
 const s=K.stats(db([a,grade('A',1.5,'60','0007'),grade('B',1,'不合格'),grade('C',2,'待定'),grade('A',2,'通过','008')]));
 assert.equal(s.earned,3.5);assert.equal(s.repeated.size,1);assert.equal(s.failed.length,1);assert.equal(s.pending.length,1);
 assert.equal(K.stats(db([a,grade('A',2,'60','0007')])).earned,0);
 assert.equal(K.stats(db([a,grade('A',2,'59','0007')])).earned,1.5);
 assert.equal(K.stats(db([a,grade('A',1.5,'60')])).earned,1.5);
 assert.equal(K.stats(db([a])).gap,null);
});
test('总量达标时仍提示分类缺口，拒绝默认叠加',()=>{
 const modules=[{name:'A',need:3,done:4},{name:'B',need:3,done:2}];
 const s=K.stats(db([],modules,true));assert.equal(s.gap,0);assert.equal(s.byModule,1);
 assert.equal(K.stats(db([],modules,false)).need,null);
 assert.equal(K.stats(db([],[{name:'总学分',need:15,done:null}])).gap,null);
 assert.equal(K.stats(db([],[{name:'总学分',need:15,done:0}])).gap,15);
 assert.equal(K.stats(db([],[{name:'总学分',need:10,done:8.35}])).gap,1.65);
});
test('学期课表按列、带引号的 CSV 与制表符',()=>{
 const course=K.parse('课程名称,星期,节次,周次,教室,教师\n统计学,四,3-4,"1,3,7-11",A502,师').courses[0];
 assert.equal(course.weeks,'1,3,7-11');assert.equal(course.day,4);
 assert.equal(K.parse('分类\t应修学分\t已获学分\n专业课\t25\t10.5').plans[0].done,10.5);
 assert.equal(K.parse('名称\t学分\t成绩\n课名\t4\t66').grades.length,0);
 assert.equal(K.parse('课程名称\t学分\t成绩\n课名\t4\t66').grades.length,1);
});
test('培养方案与大类合计相互验证，空白目标只从培养方案补齐',()=>{
 const mk=(name,need,done)=>({name,need,done,items:[{name:'课程',credit:done,acquired:done}]});
 const input={progress:[mk('体育课必修',4,1.5),mk('通识课必修',36,10),mk('通识课选修',null,3)],curriculum:{total:52,targets:{通识课必修:40,通识课选修:12}}};
 const report=K.reconcile(input);assert.equal(report.verified,true);
 const s=K.stats({...report.set,combine:true});
 assert.equal(s.done,14.5);assert.equal(s.gap,37.5);assert.equal(s.modules[2].need,12);
 input.curriculum.targets['通识课选修']=11;assert.equal(K.reconcile(input).set.plans.length,0);
 delete input.curriculum;assert.equal(K.reconcile(input).verified,false);
});
test('学校成绩列 17 项，平时成绩不替代最终成绩',()=>{
 const text='序号 开课学期 课程编号 课程名称 平时成绩 实验成绩 期末成绩 成绩 学分 总学时 考核方式 课程属性 课程性质 通选课分类 考试性质 成绩标识 备注\n1 2025-2026-1 00099999 经济学 60 60 60 85 3 32 考试 必修 专业课';
 const g=K.parse(text).grades[0];
 assert.equal(g.credit,3);assert.equal(g.code,'00099999');assert.equal(g.type,'专业课必修');assert.equal(g.score,'85');
});
test('同一门课多次排课只算一次，在修不抵扣缺口，教务认定后不重复加分',()=>{
 const term='2026-2027-1',item={code:'A',name:'课甲',credit:3,acquired:0};
 const plan={name:'必修',need:10,done:2,items:[item]};
 const data={term,courses:[{name:'课甲',day:1},{name:'课甲',day:3}],plans:[plan],grades:[],combine:true};
 let s=K.stats(data);
 assert.equal(s.modules[0].thisTerm.studying,3);assert.equal(s.current.list.length,1);assert.equal(s.gap,8);
 data.grades=[{code:'A',name:'课甲',score:'90',term:'2026-2027学年第一学期',credit:3,type:'必修'}];
 s=K.stats(data);assert.equal(s.modules[0].current[0].state,'已通过，待认定');assert.equal(s.gap,8);
 plan.done=5;item.acquired=3;s=K.stats(data);
 assert.equal(s.current.credited,3);assert.equal(s.current.studying,0);assert.equal(s.done,5);assert.equal(s.gap,5);
});
test('重修学分不会重复累计，同名课程无法确定分类时单独提示',()=>{
 const base={term:'2026-2027-1',courses:[{name:'甲'}],grades:[],plans:['A','B'].map(code=>({name:code,need:3,done:0,items:[{code,name:'甲',credit:3}]}))};
 let s=K.stats(base);assert.equal(s.current.unknown.length,1);assert.equal(s.current.studying,0);
 base.courses[0].code='B';s=K.stats(base);assert.equal(s.modules[1].thisTerm.studying,3);
 base.grades=[{code:'B',name:'甲',term:'2025-2026-1',score:'90',credit:3}];
 s=K.stats(base);assert.equal(s.current.studying,0);assert.equal(s.current.credited,0);
});
test('平均绩点使用学分权重，未知成绩和重复记录不显示估算，专业名次不推算',()=>{
 const rows=[{name:'甲',score:'90',credit:3},{name:'乙',score:'60',credit:1}];
 assert.equal(K.performance(rows).gpa,3.25);assert.equal(K.pointOf({score:'不及格'}),0);assert.equal(K.pointOf({score:'优秀'}),4.5);
 assert.equal(K.performance([...rows,rows[0]]).gpa,null);assert.equal(K.performance([{name:'待定',credit:2,score:'通过'}]).gpa,null);
 assert.deepEqual(K.parseMetrics('没有公布平均绩点，成绩排名第1'),{});
 assert.deepEqual(K.approvedMetrics({gpa:6,rank:200,size:40,date:'2026-12-11',detail:'X'}),{});
 assert.equal(K.timePair('08:00—09:35'),'08:00-09:35');assert.equal(K.timePair('09:00-08:00'),'');
});

test('大一学业进度空模块按培养方案补齐为 0 已获，非通识选修按分类名对齐',()=>{
 const prog=[{name:'学科基础课(必修)',need:23,done:0,items:[{name:'管理学',code:'16025803',credit:3,acquired:0}]},
             {name:'通识课选修',need:null,done:2,items:[{name:'课程甲',credit:2,acquired:2}]}];
 const r=K.reconcile({progress:prog,curriculum:{total:37,targets:{学科基础课必修:23,通识课选修:10,通识课必修:4}}});
 assert.equal(r.verified,true);assert.match(r.notes.join(),/通识课必修/);
 const s=K.stats({...r.set,combine:true});
 assert.equal(s.official,true);assert.equal(s.need,37);assert.equal(s.done,2);assert.equal(s.gap,35);
 assert.equal(s.modules.find(m=>m.name==='通识课必修').done,0);
});

test('大一真实数据：进度合计与培养方案要求口径不同时以培养方案为准',()=>{
 const prog=[
  {name:'通识课必修',need:49,done:0,items:[{name:'新中国史',code:'21401122',credit:2,acquired:0}]},
  {name:'学科基础课(必修)',need:34,done:0,items:[{name:'管理学',code:'16025803',credit:3,acquired:0}]},
  {name:'专业课必修',need:42,done:0,items:[{name:'数据库原理及应用',code:'25220332',credit:2,acquired:0}]},
  {name:'专业课选修',need:12,done:0,items:[{name:'智能客服与客户关系管理',code:'26220062',credit:2,acquired:0}]}];
 const cur={total:154,targets:{通识课必修:55,通识课选修:10,学科基础课必修:35,专业课必修:42,专业课选修:12}};
 const r=K.reconcile({progress:prog,curriculum:cur});
 assert.equal(r.verified,true);assert.match(r.notes.join(),/通识课选修/);
 const s=K.stats({...r.set,combine:true});
 assert.equal(s.official,true);assert.equal(s.need,154);assert.equal(s.done,0);assert.equal(s.gap,154);
 assert.equal(s.modules.find(m=>m.name==='通识课必修').need,55);
 assert.equal(s.modules.find(m=>m.name==='学科基础课(必修)').need,35);
 assert.equal(s.modules.find(m=>m.name==='通识课选修').done,0);
});

test('辅修课程统一识别为不计入主修在修，类别名碰巧同主修也不归类',()=>{
 const term='2026-2027-1',slot=(name,code,day,type,nature)=>({name,code,day,first:1,last:2,weeks:'1-16',type,nature});
 const base={term,combine:true,plans:[{name:'专业课必修',need:10,done:0,items:[{code:'A',name:'主修课甲',credit:3}]}],
  courses:[slot('主修课甲','A',1,'专业课必修'),slot('辅修课乙','B',2,'辅修'),
   slot('辅修课丙','C',3,'专业课必修','辅修')],grades:[]};
 const s=K.stats(base);
 assert.equal(s.modules[0].thisTerm.taking,1);assert.equal(s.modules[0].thisTerm.studying,3);
 const minor=s.current.unknown.filter(r=>r.minor);
 assert.equal(minor.length,2);assert.ok(minor.every(r=>r.reason==='辅修课程'&&r.state==='在修'));
});

test('分段周次、单双周与晚间三连节的多种格式',()=>{
 for(const header of ['第9–11节','第九至十一节','第九十十一节','09-10-11','9,10,11','第九、十、十一节']){
  assert.deepEqual(K.sections(header),[9,11],header);
 }
 for(const weeks of ['1-8周 10-16周','1-8周\n10-16周','第1–8周、第10–16周','1–8(周),10–16(周)']){
  const value=K.parseSlot('教室 203\n'+weeks+'[09-10-11节]');
  assert.equal(value.weeks,'1-8,10-16');assert.deepEqual(K.sections(value.period),[9,11]);
  assert.ok(!K.during(value,9));assert.ok(K.during(value,10));assert.ok(K.during(value,16));
 }
 assert.deepEqual(K.weekList(K.parseSlot('星期三 第9-11节 1-8(单周)、10-16(双周)').weeks),[1,3,5,7,10,12,14,16]);
 assert.equal(K.sections('第9,11节'),null);assert.equal(K.sections('第11至13节'),null);
});
test('同名课时减少会提示，教室、星期和整段时间平移不误报',()=>{
 const c={name:'课甲',first:9,last:11,weeks:'1-8,10-16',day:3,place:'A'};
 assert.deepEqual(K.scheduleLoss([c],[{...c,first:1,last:3,day:1,place:'B'}]),[]);
 assert.deepEqual(K.scheduleLoss([c],[{...c,weeks:'1-8'},{...c,weeks:'10-16'}]),[]);
 assert.deepEqual(K.scheduleLoss([c],[{...c,last:10}]),['课甲']);
 assert.deepEqual(K.scheduleLoss([c],[{...c,weeks:'1-8'}]),['课甲']);
 const clash=K.join(K.empty(),{courses:[c,{...c,place:'B'},c]});
 assert.equal(clash.courses.length,2);assert.ok(clash.uncertain>0);
});
test('分类不猜课名，性质冲突待分类，辅修和实践优先',()=>{
 assert.equal(K.courseKind({name:'必修课案例'}),'unknown');
 assert.equal(K.courseKind({category:'基础课',items:[{nature:'必修'}]}),'required');
 assert.equal(K.courseKind({category:'通识选修',slots:[{type:'必修'}]}),'unknown');
 assert.equal(K.courseKind({category:'专业实践',slots:[{type:'必修'}]}),'practice');
 assert.equal(K.courseKind({minor:true,category:'实践选修'}),'minor');
 assert.equal(K.courseKind({grades:[{type:'专业课',nature:'选修'}]}),'elective');
 assert.deepEqual(K.pendingNames(['课甲','课甲','姓名:测试','https://localhost','学号:123','<b>']),['课甲']);
});

test('体育要求已经包含在通识必修总要求时，按独立教务合计消除重复缺口',()=>{
 const plans=[{name:'总学分',need:71,done:45.5,items:[]},
  {name:'体育课必修',need:8,done:4,items:[]},
  {name:'通识课(必修)',need:51,done:41.5,items:[]},
  {name:'专业课必修',need:20,done:0,items:[]}];
 let s=K.stats(db([],plans,true));
 assert.equal(s.modules[1].curriculumNeed,51);
 assert.equal(s.modules[1].need,43);
 assert.equal(s.modules[1].remaining,1.5);
 assert.equal(s.modules[0].remaining,4);
 assert.equal(s.byModule,25.5);assert.equal(s.gap,25.5);
 assert.equal(plans[2].need,51);
 // 已经独立列项的培养方案不得再次减体育；未确认数据不得猜测包含关系。
 plans[0].need=79;
 s=K.stats(db([],plans,true));assert.equal(s.modules[1].need,51);
 plans[0].need=71;
 s=K.stats(db([],plans,false));assert.equal(s.modules[1].need,51);
 plans[0].done=44;
 s=K.stats(db([],plans,true));assert.equal(s.modules[1].need,51);
});

test('手机截图六大类独立合计145学分、已修100.5、缺44.5，体育不重复',()=>{
 const plans=[{name:'总学分',need:145,done:100.5},...[
 ['体育课必修',8,4],['通识课必修',51,41.5],['通识课选修',10,10],
 ['学科基础课必修',37,34],['专业课必修',33,9],['专业课选修',14,2]
 ].map(([name,need,done])=>({name,need,done,items:[]}))];
 const s=K.stats(db([],plans,true));
 assert.equal(K.add(s.modules.map(m=>m.need)),145);
 assert.equal(K.add(s.modules.map(m=>m.done)),100.5);
 assert.equal(s.modules[1].need,43);assert.equal(s.modules[1].remaining,1.5);
 assert.equal(s.byModule,44.5);assert.equal(s.gap,44.5);
});
test('辅修成绩不计入主修估算学分和绩点，也不被误判为主修重复课程',()=>{
 const grades=[{name:'主修甲',code:'A',type:'专业课必修',credit:3,score:'90'},
 {name:'辅修乙',code:'B',type:'专业课必修',minor:true,credit:3,score:'60'},
 {name:'辅修丙',code:'C',type:'辅修',credit:2,score:'60'}];
 const s=K.stats(db(grades,[{name:'专业课必修',need:10,done:null}],true));
 assert.equal(s.earned,3);assert.equal(s.modules[0].done,3);
 assert.equal(s.counted.length,1);assert.equal(K.performance(grades).gpa,4);
});

test('第二课堂：七类独立10学分，未知非零、超额不抵扣分类缺口',()=>{
 const K=require('../dist/core.js');
 const empty=K.secondStats(null,null);
 assert.equal(empty.need,10);assert.equal(empty.total,null);assert.equal(empty.gap,null);
 assert.equal(empty.rows.reduce((n,r)=>n+r.need,0),10);
 const partial=K.secondStats({values:{thought:0,innovation:4,volunteer:-1,untrusted:99}},10);
 assert.equal(partial.known,2);assert.equal(partial.total,4);assert.equal(partial.credited,2);assert.equal(partial.gap,null);
 const all=K.secondStats({values:{thought:0,innovation:4,volunteer:1,practice:1.5,arts:1.5,skills:1,elite:1}},10);
 assert.equal(all.total,10);assert.equal(all.credited,8);assert.equal(all.gap,2);
 const wrong=K.secondStats({values:{thought:2}},12);assert.equal(wrong.standard,false);assert.equal(wrong.gap,null);assert.equal(wrong.rows[0].need,null);
});

test('规范化同义分类重复时拒绝累计并保留原计划',()=>{
 const K=require('../dist/core.js');
 const base={curriculum:{total:3,targets:{'通识(必修)':3}},progress:[{name:'通识(必修)',need:3,done:1,items:[]},{name:'通识必修',need:3,done:1,items:[]}]};
 const info=K.reconcile(base);assert.equal(info.verified,false);assert.equal(info.automatic,false);assert.deepEqual(info.set.plans,[]);
 base.curriculum={total:6,targets:{'通识(必修)':3,'通识必修':3}};base.progress.pop();
 assert.equal(K.reconcile(base).verified,false);
});

const fakeSecondCards=[
 ['思想引领','４.００'],['创新创业','1.25'],['志愿公益','1.00'],['实践实习','0.50'],
 ['文体艺术','2.50'],['菁英成长','0.25'],['技能培训','1.00']
];
function fakeSecondProgress(cards=fakeSecondCards){return cards.map(([name,n],i)=>name+'\n虚构分类说明\n已获 '+n+' / 当前预期 '+(i===0?'0':'1.75')+' / 总预期 3.25').join('\n');}
test('二课官网复制文本：七类别顺序独立，简繁小数及换行可读，预期、分类已获、成绩单总学分独立',()=>{
 const parsed=K.parseSecondProgress(fakeSecondProgress([...fakeSecondCards].reverse()));
 assert.equal(parsed.values.thought,4);assert.equal(parsed.values.elite,0.25);
 const t=K.parseSecondTranscript('虚构成绩单\n获得总学分 ： ７.００\n查看详情 >');
 const view=K.secondStats({...parsed,transcript:{total:t,updated:1}},10);
 assert.equal(view.total,10.5);assert.equal(view.credited,7.5);assert.equal(view.gap,2.5);
 assert.equal(view.transcriptTotal,7);
 assert.equal(view.rows[0].expectedCurrent,1.75);assert.equal(view.rows[0].expectedTotal,3.25);
 assert.equal(view.rows[0].done,4);
 const current=K.secondStats({...parsed,transcript:{total:0}},8);
 assert.equal(current.need,8);assert.equal(current.gap,null);assert.equal(current.credited,null);assert.equal(current.transcriptTotal,0);
 assert.equal(K.hasSecondData({transcript:{total:0}}),true);
});
test('二课官网复制文本：拒绝缺类、重复类、非法数字、缺预期及不明确成绩单，保持未知',()=>{
 for(const x of [
  fakeSecondProgress(fakeSecondCards.slice(1)),fakeSecondProgress([...fakeSecondCards,fakeSecondCards[0]]),
  fakeSecondProgress().replace('４.００','-2'),fakeSecondProgress().replace('1.25','1.251'),
  fakeSecondProgress().replace('当前预期 0',''),fakeSecondProgress().replace('志愿公益','志愿社会'),
  fakeSecondProgress().replace('已获 1.00','已获 1.00 / 已获 2.00'), '学号 TEST_ONLY'
 ])assert.equal(K.parseSecondProgress(x),null,x);
 for(const t of ['7','已获 7','获得总学分：-1','获得总学分:1.234','获得总学分 : 1\n获得总学分 : 2',
  '当前预期 : 1','获得总学分 : 1.2.3'])assert.equal(K.parseSecondTranscript(t),null,t);
 assert.equal(K.parseSecondTranscript('获得总学分\n：\n0 查看详情 >'),0);
 const clean=K.cleanSecond({values:{thought:2},officialProgress:{expectations:{thought:{current:3,total:4}}},transcript:{total:6,updated:2,raw:'TEST_ONLY'},extra:'TEST_ONLY'});
 assert.equal(clean.officialProgress,undefined);assert.deepEqual(clean.transcript,{total:6,updated:2});
 assert.doesNotMatch(JSON.stringify(clean),/TEST_ONLY/);
});

test('二课官网完整页面复制兼容优先提升的重复类别标题及压平布局，不把优先提升与缺口当已获',()=>{
 const pre='总学分进度 当前阶段：模拟学年 统计截止：本学期 ⚠ 优先提升 志愿公益 当前进度 0% — 还差 1.00 学分 建议多参加志愿公益相关活动 ';
 const cards=fakeSecondCards.map(([name,n])=>name+' 100% 已获 '+n+' / 当前预期 0.75 / 总预期 3.25 ✓ 正常 已达标');
 const suffix=' 查看成绩单 刷新数据 预期学分为学校根据培养方案制定的阶段目标，仅供参考';
 for(const content of [pre+cards.join(' ')+suffix,pre+'\n'+cards.join('\n')+suffix,pre+'\n'+cards.join('\n').replaceAll(' / ','\n')+suffix]){
  const p=K.parseSecondProgress(content);assert.ok(p);
  assert.equal(p.values.volunteer,1);assert.equal(p.officialProgress.expectations.volunteer.current,0.75);
  assert.equal(K.secondStats(p,10).total,10.5);
 }
 const duplicate=pre+cards.join(' ')+' '+cards[0]+suffix;
 assert.equal(K.parseSecondProgress(duplicate),null);
});
