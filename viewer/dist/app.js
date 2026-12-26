(()=>{
'use strict';
const K=createKebanCore(), native=document.querySelector('meta[name=client]').content==='android';
const mobileHaptics=['android','ios'].includes(document.querySelector('meta[name=client]').content);
// 与 AndroidManifest.xml 的 versionName 保持一致（测试会校验）。
const APP_VERSION='2.0.4';
const $=s=>document.querySelector(s);
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 medal:'M8 13 6 21l6-3 6 3-2-8M18 8a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM10 8l1.5 1.5L14 7',
 notice:'M4 8h4l11-5v17L8 15H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2ZM8 8v7l2 6H6l-2-6M22 9v5',
 message:'M5 5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-1-2V7a2 2 0 0 1 2-2ZM7 10h10M7 14h6',
 moon:'M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10Z',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
 eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 hidden:'M3 3l18 18M10 5.2A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3.1 4.1M5.3 7.4A18 18 0 0 0 2 12s3.5 7 10 7c1.8 0 3.4-.5 4.8-1.3M9.8 9.8a3.1 3.1 0 0 0 4.4 4.4',
 home:'M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5H15v-7H9v7H4.5A1.5 1.5 0 0 1 3 19.5z',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zm2-3v5m10-5v5M3 10h18M7 14h1m3 0h1m3 0h1m-9 3.5h1m3 0h1',
 chart:'M10 3a9 9 0 1 0 11 11H10zM14 2v8h8a9.5 9.5 0 0 0-8-8Z',
 book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 grad:'m2 9 10-5 10 5-10 5zM6 11v5q6 5 12 0v-5m4-2v7',
 list:'M8 4H5q-2 0-2 2v14a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V6q0-2-2-2h-3M8 2h8v5H8zM8 12h8m-8 4h6',
 sync:'M20.5 9A8.7 8.7 0 0 0 5.8 5.8L3.5 8m0-5v5h5M3.5 15a8.7 8.7 0 0 0 14.7 3.2l2.3-2.2m0 5v-5h-5',
 gear:'m9 3 1-1h4l1 2 2 1 2-.2 2 3.4-1.2 2 .2 2 .9 2.7-2 3.6-2.3-.2-1.5 1L14 22h-4l-1-2.4-2-1-2 .2-2-3.5 1.3-2.2v-2.2L3 8.6l2-3.5 2.3.2L9 4zM15.6 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0',
 user:'M15.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M5 20v-2a7 5 0 0 1 14 0v2',
 place:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 cloud:'M7 18H6a5 5 0 0 1-.3-10A7 7 0 0 1 19 10a4 4 0 0 1-1 8h-1M9 15l3-3 3 3m-3-3v9',
 plus:'M5 12h14M12 5v14',close:'M6 6l12 12M6 18 18 6',
 left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',
 lock:'M7 10V7a5 5 0 0 1 10 0v3m-11 0h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M12 14v3',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 edit:'m15 5 4 4m-3-5 2-2 4 4-2 2L8 20l-5 1 1-5z',
 check:'m5 12 4 4L20 5',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v6m0-10v.5',
};
const icon=(name,size=20)=>`<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
const act=(val,label,cls='',aria='')=>`<button type="button" data-a="${e(val)}" class="${cls}" ${aria?'aria-label="'+e(aria)+'"':''}>${label}</button>`;
const blank=(text,a='sync',label='导入数据')=>`<div class="blank">${icon('book',33)}<p>${e(text)}</p>${act(a,label,'soft')}</div>`;
const title=(label,control='')=>`<div class="row title"><h2>${label}</h2>${control}</div>`;
const heading=(text,suffix='')=>`<div class="row pagehead"><h1>${text}</h1>${suffix}</div>`;
const sw=(name,checked)=>`<input type="checkbox" class="switch" id="${name}" name="${name}" ${checked?'checked':''}>`;
const natureLabels={required:'必修',elective:'选修',practice:'实践',minor:'辅修',unknown:'待分类'};
const timeLabels={morning:'上午',afternoon:'下午',evening:'晚上'};
const palette=()=>db.colorMode==='time'?timeLabels:natureLabels;
const toneLabel=()=>db.colorMode==='time'?'按上课时段':'按课程性质';
const classTone=(c,r)=>db.colorMode==='time'?(c.first<=4?'morning':c.first<=8?'afternoon':'evening'):K.courseKind(r);
const swatch=t=>`<i class="swatch" data-tone="${t}" aria-hidden="true"></i>`;
function toneMap(stats=K.stats(db)){
 const tones=new Map();
 for(const r of stats.current.list)for(const c of r.slots)tones.set(c,classTone(c,r));
 for(const c of db.courses)if(!tones.has(c))tones.set(c,classTone(c,{slots:[c]}));
 return tones;
}
function courseLegend(){
 const items=Object.entries(palette()).map(([k,label])=>`<span>${swatch(k)}${label}</span>`).join('');
 return act('colors',items+icon('right',13),'courseLegend',toneLabel()+'，'+Object.values(palette()).join('、')+'。查看或更改配色');
}
function colorSheet(){
 const groups=[
  ['nature','按课程性质',natureLabels,['必修、必选','选修、任选、限选、公选、通选、专选','实践、实验、实习、实训、见习、课程设计','辅修课程','学校没有标明，或必修与选修信息冲突']],
  ['time','按上课时段',timeLabels,['第 1–4 节开始','第 5–8 节开始','第 9–12 节开始']]
 ];
 sheet('课表配色',groups.map(([mode,label,items,help])=>`<div class="colorChoice">${act('palette:'+mode,label+icon(db.colorMode===mode?'check':'right',18),db.colorMode===mode?'chosenMode':'')}${Object.entries(items).map(([k,v],i)=>`<div>${swatch(k)}<b>${v}</b><span>${help[i]}</span></div>`).join('')}</div>`).join('')+
 '<p class="hint">课程性质来自课表、学业进度和成绩记录。优先显示辅修，其次是实践，再区分必修与选修。颜色只帮助看课表，不改变学分归类。</p>');
}
const days=[...'一二三四五六日'];
const names={plans:'学分要求',courses:'学期课表',grades:'课程成绩'};
const routes={home:['home','首页'],table:['calendar','课表'],progress:['chart','学业进度']};
const nowDate=()=>new Date(Date.now()+28800000);
const nowMinutes=()=>nowDate().getUTCHours()*60+nowDate().getUTCMinutes();
const dt=x=>x?new Date(x).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'尚未导入';
const storageKey='keban.v2';
const hasAcademicData=data=>!!data&&data.demo!==true&&K.kinds.every(k=>Array.isArray(data[k]))&&K.kinds.some(k=>data[k].length);
const hasData=data=>hasAcademicData(data)||!!data&&data.demo!==true&&K.kinds.every(k=>Array.isArray(data[k]))&&K.hasSecondData(data.secondClass);
function newData(){return {grades:[],plans:[],courses:[],colorMode:'nature',unplaced:[],combine:false,start:'',term:'',campusArea:'gz',periods:[],campus:{},metrics:{},webVPN:true,autoSync:true,haptics:true,extra:null,secondClass:K.cleanSecond(null),history:{},source:{}};}
let screenshot=false,updateInfo=null,updateChecking=false,updateDownload=null,verificationNeeded=false,updateSheetVisible=false;
let previous=null,temporary=!native,locked=false,storageError='',oldWeb=false,pendingSecond=null;
const legacyKeys=[storageKey,storageKey+'.prev',storageKey+'.auto'];
function vault(operation,value=null){
 if(!native)throw Error('local only');
 const result=window.prompt('keban.vault',JSON.stringify([operation,value]));
 if(typeof result!=='string'||!result||result==='error')throw Error('unavailable');
 return result;
}
function checkedRecord(raw){
 if(typeof raw!=='string'||raw.length>2097152)throw Error('invalid record');
 const data=JSON.parse(raw);
 if(data?.demo===true)return newData();
 if(!data||!K.kinds.every(k=>Array.isArray(data[k])))throw Error('invalid record');
 const d=newData();
 for(const k of K.kinds){
  d[k]=data[k].map(row=>K.clean(k,row));
  if(d[k].some(v=>!v))throw Error('invalid item');
  if(Number.isSafeInteger(data.history?.[k]))d.history[k]=data.history[k];
  if(['教务同步','表格导入','本人修改'].includes(data.source?.[k]))d.source[k]=data.source[k];
 }
 if(typeof data.start==='string'&&/^\d{4}-\d\d-\d\d$/.test(data.start)&&K.weekday(data.start)===1)d.start=data.start;
 if(typeof data.term==='string')d.term=data.term.slice(0,50);
 if(Array.isArray(data.periods)&&data.periods.length===12&&data.periods.every(t=>typeof t==='string'&&/^\d\d:\d\d-\d\d:\d\d$/.test(t)))d.periods=data.periods;
 // Existing installs stored campus only as a list of times; preserve the chosen campus.
 d.campusArea=['gz','fs'].includes(data.campusArea)?data.campusArea:(d.periods[0]?.startsWith('08:30')?'fs':'gz');
 d.metrics=K.approvedMetrics(data.metrics);d.campus=K.supplements(data.campus);
 for(const k of Object.keys(K.extraColumns)){const stamp=data.history?.['campus_'+k]??data.history?.campus;if(Number.isSafeInteger(stamp)&&stamp>0)d.history['campus_'+k]=stamp;}
 d.extra=K.number(data.extra);d.secondClass=K.cleanSecond(data.secondClass);d.combine=data.combine===true;d.webVPN=data.webVPN!==false;d.autoSync=data.autoSync!==false;d.haptics=data.haptics!==false;
 d.colorMode=data.colorMode==='time'?'time':'nature';d.unplaced=K.pendingNames(data.unplaced);
 return d;
}
function forgetLegacy(){
 for(const key of legacyKeys)localStorage.removeItem(key);
 if(legacyKeys.some(key=>localStorage.getItem(key)!=null))throw Error('cleanup failed');
}
function persist(data){
 if(temporary)return;
 // An intentionally empty dataset still contains preferences; only explicit logout uses wipe.
 if(vault('save',JSON.stringify(data))!=='ok')throw Error('not saved');
}
function read(){
 const empty=newData();
 if(!native){
  try{oldWeb=legacyKeys.some(k=>localStorage.getItem(k)!=null);}catch{}
  return empty;
 }
 try{
  const old=localStorage.getItem(storageKey);
  const mode=vault('read',old!=null);
  if(mode==='locked'){locked=true;return empty;}
  temporary=mode==='temporary';
  let data=empty;
  if(mode.startsWith('data:'))data=checkedRecord(mode.slice(5));
  else if(mode.startsWith('legacy:')){
   data=checkedRecord(mode.slice(7));
   if(vault('save',JSON.stringify(data))!=='ok')throw Error('migration failed');
  }
  else if(mode==='empty'||temporary){
   if(old!=null){
    if(temporary)throw Error('device lock required');
    data=checkedRecord(old);
    if(hasData(data))persist(data);
   }
  }else throw Error('unexpected response');
  forgetLegacy();
  if(vault('ready')!=='ok')throw Error('unavailable');
  return data;
 }catch{
  storageError='本机记录无法安全读取或迁移。已暂停导入和同步，避免覆盖原记录。请检查剩余空间；若旧版加密数据无法读取，请先解锁设备后重试。';
  return empty;
 }
}
const storageNote=()=>temporary?(native?'未设置手机锁屏，仅本次可见，关闭应用后可能丢失':'仅本页临时显示，刷新或关闭后丢失'):'应用私有目录保存 · 无云端备份';
let db=read(),page='home',scheduleView='grid',chosen=K.today(),viewWeek=1,kw='',filter='',courseKw='',pending=null,saveTimer;
const dialog=$('#sheet');
let sheetAllowsSync=false;
const active=()=>db.start?K.week(K.today(),db.start):0;
// 学校一般 18 周结课：教学周只保留到第 18 周。
const termWeeks=()=>18;
const todayWeek=()=>Math.min(termWeeks(),Math.max(1,active()));
viewWeek=todayWeek();
function toast(msg){clearTimeout(saveTimer);$('#flash').textContent=msg;$('#flash').className='show';saveTimer=setTimeout(()=>$('#flash').className='',3700);}
function write(next,msg,undo=true,quiet=false){
 if(locked||storageError)return false;
 try{persist(next);}
 catch{
  const err=dialog.querySelector('.error'),warning='本机记录保存失败，请检查可用空间后重试。当前界面未更新。';
  if(quiet){toast(warning);return false;}
  if(dialog.open&&err)err.textContent=warning;else{dialog.close();toast(warning);}
  return false;
 }
 previous=undo&&hasData(db)?db:null;
 const sameTerm=next.start===db.start&&next.term===db.term;
 db=next;
 if(!sameTerm){viewWeek=todayWeek();courseKw='';}
 if(!quiet){dialog.close();dialog.innerHTML='';}
 render(false);
 if(msg&&!quiet)toast(temporary?'已在本次会话更新，未写入本地存储':msg);return true;
}
function toReal(){return JSON.parse(JSON.stringify(db));}
const update=(d,k,source)=>{d.source[k]=source;d.history[k]=Date.now();};
const timeNum=v=>+v.slice(0,2)*60+ +v.slice(3,5);
// Course section numbers, the grid, and countdowns must use the same campus timetable.
const clock=c=>{const times=effectivePeriods();return [times[c.first-1].split('-')[0],times[c.last-1].split('-')[1]];};
// A multi-period course can contain a real break; Foshan's paired periods are contiguous.
function classPhase(c,now){
 const times=effectivePeriods();
 for(let n=c.first;n<=c.last;n++){
  const [start,end]=times[n-1].split('-');
  if(now<timeNum(start))return {phase:n===c.first?'upcoming':'break',time:start};
  if(now<timeNum(end))return {phase:'active',time:start};
 }
 return {phase:'ended',time:times[c.last-1].split('-')[1]};
}
const period=c=>c.first===c.last?'第'+c.first+'节':c.first+'–'+c.last+' 节';
const dayClasses=iso=>{
 if(!db.start)return [];
 const w=K.week(iso,db.start),day=K.weekday(iso);
 if(w<1||w>termWeeks())return [];
 return db.courses.filter(x=>x.day===day&&K.during(x,w)).sort((a,b)=>a.first-b.first);
};
function nextClass(){
 const today=K.today(),now=nowMinutes();
 for(let i=0;i<8;i++){
  const all=dayClasses(K.offset(today,i));
  for(const c of all){
    const tm=clock(c);
    if(i===0&&tm&&timeNum(tm[1])<=now)continue;
    const status=i===0?classPhase(c,now):null;
    const when=i===0?(status.phase==='active'?'正在上课':status.phase==='break'?'课间休息':'下一节'):i===1?'明天':'周'+days[c.day-1];
    return act('course:'+db.courses.indexOf(c),`${icon('clock',17)}<b>${when}</b><span>${e(c.name)}</span><strong>${status?.phase==='break'?status.time:tm[0]}</strong>`,'next');
  }
 }
 return act('table',icon('calendar',17)+(db.courses.length?'近期暂无课程':'查看学期课表'),'next');
}
function top(){
 const bar=$('#bar'),keys=Object.keys(routes),cur=Math.max(0,keys.indexOf(page));
 const pill=`<i class="navPill" aria-hidden="true" style="transform:translateX(${cur*100}%)"></i>`;
 const navHtml=pill+keys.map((k,i)=>{const item=act(k,icon(routes[k][0],21)+routes[k][1],i===cur?'active':'',routes[k][1]);return i===cur?item.replace('class="active"','class="active" aria-current="page"'):item;}).join('');
 const syncLabel=native?'同步全部':'导入';
 const toolsHtml=`${act('sync',icon('sync',18)+'<span class="syncLabel">'+syncLabel+'</span>','primary small syncButton',syncLabel)}${act('mask',icon(screenshot?'hidden':'eye',20),'round maskButton',screenshot?'关闭截图脱敏':'开启截图脱敏')}${act('settings',icon('gear',22),'round','设置')}`;
 const existing=bar.querySelector?bar.querySelector('nav'):null;
 if(existing&&existing.classList&&bar.querySelector('.navwrap')){
  keys.forEach((k,i)=>{
   const b=existing.querySelector(`button[data-a="${k}"]`);
   if(!b)return;
   b.classList.toggle('active',i===cur);
   if(i===cur)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  const p=existing.querySelector('.navPill');if(p)p.style.transform=`translateX(${cur*100}%)`;
  const tools=bar.querySelector('.navtools');if(tools)tools.innerHTML=toolsHtml;return;
 }
 bar.innerHTML=`<div class="navwrap">${act('home','<img src="icon.svg" width="36" height="36" alt="">广财学伴','brand')}
 <nav aria-label="主要功能">${navHtml}</nav>
 <div class="navtools">${toolsHtml}</div></div>`;
}
function hero(){
 const iso=K.today(),hour=nowDate().getUTCHours(),night=hour<6||hour>=18;
 const greet=hour<6?'夜深了':hour<12?'上午好':hour<14?'中午好':hour<18?'下午好':'晚上好';
 const week=!db.start?'周历待确认':active()>0&&active()<=termWeeks()?'第 '+active()+' 周':'学期外';
 return `<section class="hero"><div>
 <div class="heroEyebrow"><span class="heroStatusDot"></span>学习概览</div>
 <h1>${greet}，同学<span class="${night?'evening':'daylight'}">${icon(night?'moon':'sun',26)}</span></h1>
 <p>${K.shortDate(iso)}　星期${days[K.weekday(iso)-1]}<i></i>${week}</p>
 ${nextClass()}</div></section>`;
}
function agenda(iso,tones=toneMap()){
 const items=dayClasses(iso),focus=iso===K.today(),now=nowMinutes(),monday=K.monday(iso);
 let nearest=focus?items.find(x=>clock(x)&&timeNum(clock(x)[1])>now):null;
 return `<section class="card agenda">
 ${title((focus?'今日课程':K.shortDate(iso)+'课程')+'<span class="count">'+items.length+'</span>',focus?act('table','完整课表'+icon('right',15),'link more'):act('day:'+K.today(),'回到今天','link more'))}
 <div class="days">${days.map((d,i)=>{
  const x=K.offset(monday,i),count=dayClasses(x).length;
  return act('day:'+x,`<span>周${d}</span><b>${+x.slice(-2)}</b><i class="${count?'dot':''}"></i>`,(x===iso?'on ':'')+(x===K.today()?'today':''),K.shortDate(x)+' 周'+d+' '+count+'次课');
 }).join('')}</div>
 <div class="agendaBody">${items.length?items.map((x,i)=>{
  const tm=clock(x);
  const flag=items.some(c=>c!==x&&x.first<=c.last&&x.last>=c.first)?'时间冲突':focus&&tm?(x===nearest?({active:'上课中',break:'课间休息',upcoming:'下一节'}[classPhase(x,now).phase]||''):timeNum(tm[1])<=now?'已结束':''):'';
  return act('course:'+db.courses.indexOf(x),`<div class="when"><b>${tm?tm[0]:x.first+(x.first===x.last?'':'–'+x.last)}</b><span>${tm?tm[1]:'节'}</span></div>
  <div class="lesson${['下一节','上课中','课间休息'].includes(flag)?' upcoming':''}" data-tone="${tones.get(x)}"><div class="grow"><div class="subject">${e(x.name)}</div><div class="meta"><span>${icon('place',15)}${e(screenshot?'已隐藏':x.place||'教室待定')}</span>${x.teacher&&!screenshot?'<span>'+icon('user',15)+e(x.teacher)+'</span>':''}${tm?'<span class="period">'+period(x)+'</span>':''}</div></div>
  ${flag?'<span class="flag '+(flag==='已结束'?'over':flag==='时间冲突'?'alert':'')+'">'+flag+'</span>':''}</div>`,'lessonRow');
 }).join(''):db.start?act('table',icon('calendar',19)+'<span>'+(focus?'今天':'当天')+'没有排课</span><b>查看整周</b>','dayOff'):act('sync',icon('calendar',19)+'<span>课表待更新</span><b>'+(native?'同步课表':'导入课表')+'</b>','dayOff')}</div>
 </section>`;
}
function ring(s){
 const pct=s.gap==null?'—':s.percent+'%';
 return `<div class="ring"><svg viewBox="0 0 116 116"><circle cx="58" cy="58" r="50" stroke="#ebf0f7"/><circle cx="58" cy="58" r="50" pathLength="100" stroke="#20b574" stroke-linecap="round" stroke-dasharray="${s.percent} 100" opacity="${s.percent?1:0}" transform="rotate(-90 58 58)"/></svg><span><b>${pct}</b>已完成</span></div>`;
}
function metrics(s){
 const source=s.official?(db.source.plans==='教务同步'?'主修学业进度':'按录入进度'):s.known?'按已录成绩估算':'待同步';
 return `<div class="metrics">${ring(s)}<div class="metricBody"><div class="remaining"><span>${s.gap!=null?'还差':'还差学分'}</span><b>${s.gap??'—'}</b>${s.gap!=null?'学分':''}</div>
 <div class="sum"><span class="earned">已获 <b>${s.known?s.done:'—'}</b></span><i></i><span>要求 <b>${s.need??'待核对'}</b></span></div>
 <small>${source}</small></div></div>`;
}
const maskIdentity=v=>String(v??'')
 .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi,'••••')
 .replace(/(学号|身份证号?|姓名|手机号?|联系方式|考生号)[：:\s]*[^\s，。；、|]+/g,'$1 ••••')
 .replace(/(?:\d{1,3}\.){3}\d{1,3}|\d{9,18}[xX]?/g,'••••');
const campusNames={exams:'考试安排',certs:'等级考试',alerts:'学籍预警',recognition:'成绩认定',replacement:'课程替代',notices:'教务公告',messages:'留言标题'};
// 两个校区上课时间不同，由用户自行切换。
const campusTimes={
 gz:{name:'广州校区',start:'08:00',periods:['08:00-08:45','08:55-09:40','10:00-10:45','10:55-11:40','14:10-14:55','15:05-15:50','16:10-16:55','17:05-17:50','18:40-19:25','19:35-20:20','20:30-21:15','21:25-22:10']},
 fs:{name:'佛山校区',start:'08:30',periods:['08:30-09:15','09:15-10:00','10:20-11:05','11:05-11:50','14:00-14:45','14:45-15:30','15:50-16:35','16:35-17:20','18:30-19:15','19:15-20:00','20:20-21:05','21:05-21:50']}
};
function timeArea(){
 return ['gz','fs'].includes(db.campusArea)?db.campusArea:'gz';
}
function effectivePeriods(){return campusTimes[timeArea()||'gz'].periods;}
function timeLabel(){
 return campusTimes[timeArea()||'gz'].name;
}
function campusView(key){
 if(screenshot){toast('截图脱敏已隐藏教务明细');return;}
 const columns=K.extraColumns[key],rows=db.campus[key];
 if(!columns||!rows)return;
 sheet(campusNames[key],`<p class="hint">学校查询页 · ${rows.length} 条记录 · ${dt(db.history['campus_'+key]||db.history.campus||db.history.grades)}</p>
 ${key==='alerts'?'<p>以下为学校列出的预警条件和处理结果，请以处理结果为准。</p>':''}
 ${key==='exams'?'<p>考试安排中的学校集中考由教务部统一安排时间和考场，随堂分散考试以任课教师通知为准；所有安排以考前一天为准。</p>':''}
 ${rows.map(row=>'<section class="record"><b>'+e(maskIdentity(row[0]))+'</b>'+row.slice(1).map((v,i)=>v?'<div><small>'+e(columns[i+1])+'</small><span>'+e(maskIdentity(v))+'</span></div>':'').join('')+'</section>').join('')||'<p>本次查询页没有显示记录。</p>'}`);
}
function campusDeck(){
 const keys=Object.keys(campusNames).filter(k=>Array.isArray(db.campus[k]));
 if(!keys.length)return '';
 const symbols={exams:'calendar',certs:'medal',alerts:'info',recognition:'check',replacement:'sync',notices:'notice',messages:'message'};
 return `<section class="card campusDeck">${title('教务信息',act('sync','更新全部'+icon('right',15),'link more'))}<div class="campusTiles">${keys.map(k=>act('campus:'+k,`<i>${icon(symbols[k],18)}</i><b>${campusNames[k]}</b><span>${db.campus[k].length}${icon('right',14)}</span>`,'camButton')).join('')}</div></section>`;
}
const prettyGPA=v=>v==null?'—':Number(v).toFixed(2);
const officialGPA=v=>v==null?'—':String(v).includes('.')&&String(v).split('.')[1].length>2?String(v):prettyGPA(v);
function gradeStrip(){
 const a=db.metrics,f=K.performance(db.grades);
 const label=a.gpa!=null?'平均绩点':f.gpa!=null?'绩点估算':'平均绩点';
 const score=screenshot?'•••':a.gpa!=null?officialGPA(a.gpa):prettyGPA(f.gpa);
 const source=screenshot?'已脱敏':a.gpa!=null?'校方主修':f.gpa!=null?'仅供参考':'暂未提供';
 const rank=screenshot?'•••':a.rank?e(a.rank)+'<em> / '+a.size+'</em>':'—';
 const date=screenshot?'已脱敏':a.date?e(a.date):a.rank?'学校公布':'暂未提供';
 const value=(name,sign,number,note)=>act('performance',`<small>${icon(sign,17)}${name}${icon('right',14)}</small><b>${number}</b><span>${note}</span>`,'stat');
 return `<section class="insights" aria-label="绩点与排名">${value(label,'grad',score,source)}${value('专业排名','medal',rank,date)}</section>`;
}
function performanceView(){
 if(page!=='progress')return;
 if(screenshot){toast('截图脱敏已隐藏绩点和排名');return;}
 const a=db.metrics,f=K.performance(db.grades);
 const terms=[...new Set(db.grades.map(g=>g.term).filter(Boolean))].sort().reverse();
 const detail=(name,value)=>`<div class="row subquota"><b>${e(name)}</b><span>${e(value)}</span></div>`;
 sheet('绩点与排名',`<div class="heroNumber">主修平均学分绩点 <b>${officialGPA(a.gpa)}</b></div>
 ${detail('专业排名',a.rank?'第 '+a.rank+' 名 / '+a.size+' 人':'校方未提供')}
 ${a.classRank?detail('班级排名',a.classRank+' / '+a.classSize):''}
 ${a.minor!=null?detail('辅修平均学分绩点',officialGPA(a.minor)):''}
 ${a.rank?'<p class="hint">'+(a.date?e(a.date)+' · ':'')+'专业排名为学校发布时的快照，之后的成绩变动可能尚未计入。</p>':''}
 ${a.gpa==null?detail('平均绩点估算',prettyGPA(f.gpa)):''}
 ${detail('百分制课程加权均分',prettyGPA(f.mean))}${detail('通过记录',f.passed+' / '+f.count)}
 <h3>分学期表现</h3>${terms.map(t=>{
  const v=K.performance(db.grades.filter(g=>g.term===t));
  return `<button class="termPerf" data-a="filterTerm:${terms.indexOf(t)}"><span>${e(t)}</span><strong>${v.gpa!=null?'估算绩点 '+prettyGPA(v.gpa):'待核对'}</strong><div class="track"><div style="width:${(v.gpa||0)*20}%;background:#0a84ff"></div></div><small>通过 ${v.passed} / ${v.count}　·　百分制加权均分 ${prettyGPA(v.mean)}</small></button>`;
 }).join('')||'<p>暂无带学期的成绩。</p>'}
 <p class="hint">估算按学分加权。缺少有效绩点或存在重修记录时不估算。只显示校方提供的排名，未根据成绩推算。本人编辑仅影响本机估算。</p>`);
}
function semesterRows(rows){
 return rows.map(r=>{
  const state=r.state==='在修'?'taking':/^(本学期已获|已有通过记录|曾修读通过)$/.test(r.state)?'earned':'';
  const idx=r.slots.length?db.courses.indexOf(r.slots[0]):-1;
  return simpleRow(idx>=0?'course:'+idx:'grade:'+db.grades.indexOf(r.grades[0]),r.name,(r.category||r.reason||'待归类')+' · '+r.state,r.credit!=null?r.credit+' 学分':'学分待核',state);
 }).join('');
}
function semesterView(){
 const s=K.stats(db).current;
 sheet('本学期课程',`<p>${e(db.term||'学期待核对')}　·　同一课程多次上课只统计一次。</p>${semesterRows(s.list.filter(r=>r.category))||'<p>暂无已归类课程。</p>'}
 ${s.unknown.some(r=>r.minor)?'<h3>辅修课程 · '+s.unknown.filter(r=>r.minor).length+' 门（不计入主修学分）</h3>'+semesterRows(s.unknown.filter(r=>r.minor)):''}
 ${s.unknown.some(r=>!r.minor)?'<h3>待核对 · '+s.unknown.filter(r=>!r.minor).length+' 门</h3>'+semesterRows(s.unknown.filter(r=>!r.minor)):''}
 <p class="hint">在修学分不抵扣毕业缺口；辅修课程单独列出，不计入主修在修学分。</p>`);
}
function creditTrack(m){
 const taking=m.thisTerm.studying,base=Math.max(m.need,K.round(m.done+taking));
 const width=n=>base>0?Math.max(0,Math.min(100,Math.round(n*10000/base)/100)):0;
 const finished=width(m.done),studying=Math.min(width(taking),100-finished);
 const target=base>m.need&&m.need>0;
 return `<div class="creditTrack" role="img" aria-label="已修 ${m.done} 学分，在修 ${taking} 学分，要求 ${m.need} 学分">
 <i class="earnedFill" style="width:${finished}%"></i><i class="takingFill" style="width:${studying}%"></i>${target?`<i class="requirement" style="left:${width(m.need)}%"></i>`:''}</div>`;
}
function creditLegend(){
 return '<div class="creditLegend"><span class="earned">已修</span><span class="taking">在修</span><span>未修</span></div>';
}
function moduleRow(m,i,detail=false){
 const known=m.official||db.grades.length>0,term=m.thisTerm;
 const active=term.taking?'在修 '+term.taking+' 门 / '+(term.missing?(term.studying?'已知 '+term.studying+' 学分':'学分待核'):term.studying+' 学分'):'';
 return act('module:'+i,`<div class="row"><span class="moduleName">${e(m.name)}</span><span class="moduleNum"><b>${known?m.done:'—'}</b> / ${m.need}${detail?' 学分':''}${detail?'<em class="'+(m.remaining?'':'ok')+'">'+(!known?'待同步':m.remaining?'缺 '+m.remaining:'已修满')+'</em>':''}</span></div>
 ${creditTrack(m)}<div class="creditMeta"><span class="earned">${known?'已修 '+m.done+' 学分':'已修待同步'}${term.credited?'（本学期 +'+term.credited+'）':''}</span>${active?'<span class="taking">'+active+'</span>':''}${term.missing?'<small>有 '+term.missing+' 门学分待核</small>':''}</div>`,'module');
}
function overview(s){
 const term=s.current;
 const count=term.taking+' 门';
 const pending=term.unknown.filter(r=>!r.minor).length;
 const study=term.missing||pending?'部分待核对':term.studying+' 学分';
 return `<section class="card overview">${title('学分进度',act('progress','各类学分'+icon('right',15),'link more'))}
 ${act('progress',metrics(s),'metricLink','查看学分详情')}
 ${s.byModule>s.gap&&s.gap!=null?'<p class="warning">按分类还需 '+s.byModule+' 学分</p>':''}
 ${act('semester',`<span>本学期在修</span><b>${db.start?count:'待同步'}</b><small>${db.start?study:''}</small>${icon('right',16)}`,'inStudy')}
 </section>`;
}
function home(){
 const s=K.stats(db);
 const stamp=key=>db.history[key]?dt(db.history[key]):'待更新';
 return `${hero()}${updateBanner()}<div class="dashboard">${agenda(chosen,toneMap(s))}${overview(s)}</div>${campusDeck()}
 <div class="foot"><span>课表 ${stamp('courses')}</span><span>学分 ${stamp('plans')}</span>${act('settings','管理数据','link')}</div>`;
}
const byTime=(a,b)=>a.day-b.day||a.first-b.first||a.last-b.last||a.name.localeCompare(b.name,'zh-CN');
const weekClasses=()=>db.courses.filter(c=>K.during(c,viewWeek)).sort(byTime);
// Group connected intervals, including a class overlapping two otherwise separate classes.
function weekGroups(rows){
 const groups=[];
 for(const c of rows){
  const prev=groups[groups.length-1];
  if(prev&&prev.day===c.day&&c.first<=prev.last){
   prev.items.push(c);prev.last=Math.max(c.last,prev.last);
  }else groups.push({day:c.day,first:c.first,last:c.last,items:[c]});
 }
 return groups;
}
const room=c=>screenshot?'已隐藏':c.place||'教室待定';
function shortRoom(c){
 const label=room(c);
 const short=label.replace(/^(广州|佛山)校区[\s-]*/,'').replace(/[（(](?:广州|佛山)(?:校区)?[）)]/g,'')
   .replace(/[（(][A-Za-z]{1,5}\d*[）)](?=\s*\d)|(\d)[（(][A-Za-z]{1,5}\d*[）)]/g,'$1');
 return short.trim()||label;
}
function classRow(c,tones,wholeTerm=false){
 const tm=clock(c),sub=[wholeTerm?'周'+days[c.day-1]:'',period(c),wholeTerm?c.weeks+' 周':tm?.join('–'),room(c)].filter(Boolean);
 return act('course:'+db.courses.indexOf(c),`${swatch(tones.get(c))}<div class="grow"><b>${e(c.name)}</b><small>${e(sub.join(' · '))}</small></div>${icon('right',15)}`,'simple classRow');
}
function calendarGrid(monday,groups,tones){
 const day=K.today(),today=days.findIndex((_,i)=>K.offset(monday,i)===day)+1;
 let grid='<div class="cellhead corner">'+(+monday.slice(5,7))+'月</div>';
 days.forEach((d,i)=>{const x=K.offset(monday,i);grid+=`<div class="cellhead ${x===day?'here':''}">周${d}<b>${+x.slice(-2)}</b></div>`;});
 for(let n=1;n<=12;n++){
  const zone=n===5||n===9?' boundary':'';
  const [start,end]=effectivePeriods()[n-1].split('-');
  grid+=`<div style="grid-column:1;grid-row:${n+1}" class="slot${zone}" aria-label="第${n}节 ${start}至${end}"><span class="slotNumber">${n}</span><small><span>${start}</span><span>${end}</span></small></div>`;
  for(let d=1;d<=7;d++)grid+=`<div aria-hidden="true" class="box${zone}${d===today?' today':''}" style="grid-row:${n+1};grid-column:${d+1}"></div>`;
 }
 for(const {day,first,last,items} of groups){
  const overlap=items.length>1,c=items[0],idx=db.courses.indexOf(c),span=last-first+1;
  const title=items.map(x=>x.name+' '+period(x)+' '+room(x)).join('，');
  const content=overlap?items.map(x=>`<span data-tone="${tones.get(x)}"><b>${e(x.name)}</b></span>`).join(''):
    `<b>${e(c.name)}</b>${span>1?'<span>'+e(shortRoom(c))+'</span>':''}`;
  grid+=`<button type="button" class="lessonblock${overlap?' overlaps':''}" ${overlap?'':'data-tone="'+tones.get(c)+'"'} data-span="${Math.min(span,3)}" style="grid-row:${first+1}/span ${span};grid-column:${day+1}${overlap?';--count:'+items.length:''}" data-a="${overlap?'conflict':'course'}:${idx}" aria-label="周${days[day-1]} ${overlap?'时间重叠，':''}${e(title)}">${content}</button>`;
 }
 return `<div class="weekgrid">${grid}</div>`;
}
function calendarList(monday,groups,tones){
 if(!groups.length)return '<div class="blank">'+icon('calendar',25)+'这一周没有排课</div>';
 return '<div class="calendarList">'+days.map((d,i)=>{
  const slots=groups.filter(g=>g.day===i+1),date=K.offset(monday,i);
  if(!slots.length)return '';
  return `<h3 class="${date===K.today()?'isToday':''}">星期${d}　${K.shortDate(date)}</h3>`+slots.map(g=>
    (g.items.length>1?'<small class="collision">这 '+g.items.length+' 次课时间重叠</small>':'')+g.items.map(c=>classRow(c,tones)).join('')).join('');
 }).join('')+'</div>';
}
function allCourses(q='',tones=toneMap()){
 const query=K.key(q);
 const filtered=db.courses.filter(c=>K.key(c.name).includes(query)).sort(byTime);
 return filtered.map(c=>classRow(c,tones,true)).join('')||'<p class="hint">'+(q?'没有匹配的课程':'本学期暂无已排时间的课程')+'</p>';
}
function table(){
 if(native&&!db.start)return heading('学期课表')+'<section class="card">'+blank('同步学校课表与教学周历后，会自动定位到本周。','sync','同步全部')+'</section>';
 if(!db.start)return heading('学期课表')+'<section class="card">'+blank('请先同步课表或设置第一周日期','term','设置学期')+act('sync','导入课表','soft wide')+'</section>';
 const monday=K.offset(db.start,(viewWeek-1)*7),week=weekClasses(),groups=weekGroups(week),tones=toneMap();
 const list=scheduleView==='list',overlaps=groups.filter(g=>g.items.length>1);
 const prev=act('prev',icon('left',18),'round','上一周').replace('<button ',viewWeek<=1?'<button disabled ':'<button ');
 const next=act('next',icon('right',18),'round','下一周').replace('<button ',viewWeek>=termWeeks()?'<button disabled ':'<button ');
 const picker=`<div class="segment layoutPick" role="group" aria-label="课表视图">${act('layout:grid',icon('calendar',18),list?'':'selected','周课表')}${act('layout:list',icon('list',18),list?'selected':'','按天查看完整课名')}</div>`;
 return `<header class="scheduleTitle"><div><h1>课程表</h1><p>${K.shortDate(monday)} – ${K.shortDate(K.offset(monday,6))}<span> · ${week.length} 次课</span></p></div>${native?act('times',timeLabel()+icon('down',13),'campusChip','切换校区'):act('term','学期设置'+icon('right',13),'campusChip')}</header>
 <section class="card weekcard" aria-label="学期课表">
 <div class="row wktools">${prev}${act('weeks','第 '+viewWeek+' 周'+icon('down',15),'weeksel')}${next}<span>${K.shortDate(monday)} – ${K.shortDate(K.offset(monday,6))}</span>${act('current','本周','link')}${picker}</div>
 ${courseLegend()}
 ${list?calendarList(monday,groups,tones):calendarGrid(monday,groups,tones)}
 <div class="row gridfoot"><span>${e(db.term)} · 共 ${week.length} 次课</span>${act(list?'layout:grid':'layout:list',list?'周课表'+icon('calendar',13):'完整课名'+icon('list',13),'link')}</div>
 ${overlaps.length&&!list?act('layout:list',icon('info',15)+overlaps.length+' 处时间重叠，展开查看','collision wide'):''}</section>
 ${db.unplaced.length?'<section class="card all">'+title('时间待定')+'<p class="hint">教务已列出以下课程，待排课后再显示到周课表。</p>'+db.unplaced.map(n=>'<div class="simple">'+e(n)+'</div>').join('')+'</section>':''}
 <section class="card all">${title('全部排课',native?'<small>'+dt(db.history.courses)+'</small>':act('addcourse',icon('plus',18)+'添加课程','link'))}
 <div class="search courseSearch">${icon('search',17)}<input id="courseSearch" autocomplete="off" spellcheck="false" aria-label="搜索本学期排课" placeholder="按课程名搜索整个学期" value="${e(courseKw)}"></div>
 <div id="courseResults">${allCourses(courseKw,tones)}</div></section>`;
}
function simpleRow(a,label,sub='',value='',state=''){
 return act(a,`<div class="grow"><b>${e(label)}</b>${sub?'<small>'+e(sub)+'</small>':''}</div><span>${e(value)}</span>${icon('right',16)}`,state?'simple creditRow '+state:'simple');
}
const secondPaths={progress:'http://2ketang.gdufe.edu.cn/#/pages/my/credit/progress',transcript:'http://2ketang.gdufe.edu.cn/#/pages/my/transcript/index'};
function secondBrowserLink(kind,label){
 const url=secondPaths[kind];
 return native?act('secondBrowser:'+kind,label,'soft wide'):'<a class="soft wide" target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+'</a>';
}
function secondClassCard(){
 const s=K.secondStats(db.secondClass,db.extra);
 const summary=screenshot?'已脱敏':s.known===0?'尚未记录':s.gap!==null?(s.gap===0?'参考分类均达标':'参考分类还差 '+s.gap+' 学分'):'已记录 '+s.known+' / 7 类';
 return `<section class="card secondClassCard" aria-label="第二课堂">
 ${title('第二课堂',act('secondImport',icon('list',16)+'导入','link'))}
 ${act('secondView',`<div class="row"><span class="moduleName">${s.transcriptTotal!==null?'成绩单获得总学分':'分类已获合计'}</span><span class="moduleNum"><b>${screenshot?'•••':s.transcriptTotal??s.total??'—'}</b> 学分</span></div>
 ${!screenshot&&s.credited!==null?`<div class="creditTrack"><i class="earnedFill" style="width:${Math.min(100,s.credited/s.need*100)}%"></i></div>`:''}
 <div class="creditMeta"><span>${summary}</span><span>查看分类 ${icon('right',14)}</span></div>`,'module wide')}
 <p class="hint">${screenshot?'已脱敏':(s.transcriptTotal!==null&&s.total!==null?'分类已获合计 '+s.total+' 学分 · ':'')+'独立要求 '+s.need+' 学分 · '+(s.progressCopied||s.transcriptTotal!==null?'复制导入，非在线同步':s.known?'本人录入':'待录入')} · 不计入主修学分</p></section>`;
}
function secondSummary(s){
 const detail=(name,value)=>`<div class="row subquota"><b>${e(name)}</b><span>${e(value)}</span></div>`;
 return `<div class="heroNumber">成绩单获得总学分 <b>${s.transcriptTotal??'—'}</b> 学分</div>
 ${detail('分类已获合计'+(s.known>0&&s.known<7?'（部分）':''),s.total!==null?s.total+' 学分':'待导入')}
 ${detail('独立学分要求',s.need+' 学分')}
 ${s.credited!==null?detail('按参考分类上限累计',s.credited+' 学分'):''}
 ${s.gap!==null?`<p class="hint">${s.gap===0?'各类均满足参考要求':'参考分类缺口合计 '+s.gap+' 学分'}；超额不抵扣其他类别。</p>`:'<p class="hint">未录入的类别不视为零，补齐后才能计算完整缺口。</p>'}
 ${s.standard?'':'<p class="warning">培养方案要求与10学分标准不同，分类要求请以个人培养方案为准。</p>'}
 ${s.transcriptTotal!==null&&s.total!==null&&s.transcriptTotal!==s.total?'<p class="hint">成绩单总学分与各类已获合计口径不同，分别保留，不互相替换。</p>':''}
 ${s.rows.map(r=>`<div class="row subquota"><b>${r.name}</b><span>${r.done??'待录入'}${r.need!==null?' / '+r.need:''} 学分${r.gap!==null?' · '+(r.gap?'缺 '+r.gap:'已满'):''}${r.expectedCurrent!==null?`<br><small>当前预期 ${r.expectedCurrent} · 总预期 ${r.expectedTotal}</small>`:''}</span></div>`).join('')}
 <p class="hint">${s.progressCopied?'分类进度由本人复制校方页面':s.known?'分类为本人录入':'分类尚未记录'}${s.updated?' · '+dt(s.updated):''}。${s.transcriptTotal!==null?'成绩单总学分复制于 '+dt(s.transcriptUpdated)+'。':''}当前预期和总预期不计作已获学分。参考广财《第二课堂成绩单》制度实施细则，实际毕业审核以学校为准。</p>`;
}
function secondClassView(){
 const s=K.secondStats(db.secondClass,db.extra);
 sheet('第二课堂',secondSummary(s)+act('secondImport','导入校方二课结果','primary wide')+act('secondEdit','手动录入或更新','soft wide')+(s.transcriptTotal!==null?act('secondClearTranscript','清除本机成绩单总学分','link wide'):''));
}
function secondClassEdit(){
 const s=K.secondStats(db.secondClass,db.extra);
 sheet('录入第二课堂学分',form('secondClassForm','<p class="hint">按校方二课分类进度填写已获学分。空白表示未知，填 0 表示确认未获得。手动修改分类不会改动单独导入的成绩单总学分。</p>'+s.rows.map(r=>field(r.id,r.name+(r.need!==null?' · 要求 '+r.need+' 学分':''),r.done??'','number',numeric)).join('')));
}
function secondClassImport(){
 sheet('导入校方二课结果',`<p class="hint">二课系统当前使用 HTTP。请在浏览器和可信校园网络打开校方页面，由本人登录；学伴不读取密码、会话或校方浏览器数据。</p>
 ${secondBrowserLink('progress','打开校方分类进度页')}
 ${secondBrowserLink('transcript','打开校方成绩单')}
 ${form('secondImportForm',`<p>复制分类进度中的 7 类名称和三项数值（已获、当前预期、总预期），再粘贴到这里。建议避免复制姓名、学号。</p>
 <textarea name="progressText" maxlength="120000" autocomplete="off" spellcheck="false" aria-label="分类进度" placeholder="粘贴七类分类进度"></textarea>
 <p>也可单独复制成绩单上的「获得总学分」及其数字。</p>
 <textarea name="transcriptText" maxlength="120000" autocomplete="off" spellcheck="false" aria-label="成绩单获得总学分" placeholder="粘贴获得总学分这一行"></textarea>
 <p class="hint">两栏可分开导入，留空的一栏不覆盖旧记录。仅保留数值和导入日期，不保存原始文本。</p>`,'核对导入结果')}`);
}
function previewSecondImport(record,hasProgress,hasTranscript){
 const s=K.secondStats(record,db.extra);
 sheet('核对二课导入',`<p class="warning">请确认这些是本人在校方页面查看的真实结果。${hasProgress?'本次替换七类进度。':'本次保留原分类进度。'}${hasTranscript?'本次更新成绩单总学分。':'本次保留已有成绩单总学分。'}</p>
 ${secondSummary(s)}<div class="error" role="alert"></div>${act('secondConfirm','确认本人记录并保存','primary wide')}${act('secondImport','重新导入','link wide')}`);
 pendingSecond=record;
}
function progress(){
 const s=K.stats(db);
 const review=s.modules.some(x=>x.official)&&!s.composed;
 return `<header class="progressTitle row"><div><h1>学业进度</h1><p>主修学分 · 成绩与排名</p></div>${act('details',icon('info',17)+'统计说明','campusChip')}</header>
 <div class="columns"><div class="stack"><section class="card overview">${title('主修学分',act('plan','核对要求','link'))}${metrics(s)}
 ${s.composed&&s.byModule!==s.gap?'<p class="warning">各模块缺口合计 '+s.byModule+' 学分，其他模块超额学分不一定可以抵扣。</p>':''}
 ${review?'<p class="warning">模块尚未确认是否可以相加。</p>':''}
 ${!s.official?'<p class="hint">只统计已录入且通过的课程。请同步主修学业进度，核实可计入毕业的学分。</p>':''}
 <div class="progressLinks">
 ${act('semester',`<span>本学期课程${icon('right',14)}</span><b>${s.current.list.length} 门</b><small>${s.current.unknown.some(r=>!r.minor)?s.current.unknown.filter(r=>!r.minor).length+' 门待核对':s.current.unknown.some(r=>r.minor)?'辅修单列':'在修不抵扣缺口'}</small>`)}
 ${act('scrollGrades',`<span>学业成绩${icon('right',14)}</span><b>已修 ${s.counted.length} 门</b><small>查看绩点与排名</small>`)}
 </div></section></div>
 <div class="stack"><section class="card modulelist">${title('各类学分',act('addplan',icon('plus',17)+'分类','link'))}
 ${s.modules.length?creditLegend():''}
 ${s.modules.map((m,i)=>moduleRow(m,i,true)).join('')||blank('同步主修进度或按培养方案添加分类','addplan','添加分类')}
 ${s.modules.length?'<p class="hint">在修学分不抵扣缺口。超过要求时，竖线标出该类学分要求。</p>':''}
 </section>${secondClassCard()}${s.conflicts.size||s.repeated.size||s.failed.length||s.pending.length?'<section class="card">'+title('待核对')+simpleRow('check','成绩记录','重复 '+s.repeated.size+' 门 · 冲突 '+s.conflicts.size+' 门 · 未通过 '+s.failed.length+' 门 · 待定 '+s.pending.length+' 门')+'</section>':''}
 </div></div>${gradesSection()}`;
}
function gradeList(){
 const s=K.stats(db),counted=new Set(s.counted),query=K.key(kw);
 const matches=g=>(!query||K.key([g.name,g.type,g.code,g.term].join(' ')).includes(query))&&(!filter||filter===g.term);
 const list=db.grades.map((g,i)=>({g,i})).filter(({g})=>matches(g)).sort((a,b)=>b.g.term.localeCompare(a.g.term));
 const sum=K.add(list.filter(({g})=>counted.has(g)).map(({g})=>g.credit));
 let last=null;
 return `<div class="row totals"><span>${list.length} 条记录</span><span>计入主修成绩统计 <b>${sum}</b> 学分</span></div>`+ (list.map(({g,i})=>{
 const status=K.status(g.score),note=g.ignore?'不计入':K.isMinor(g)?'辅修，不计入主修':s.conflicts.has(K.groupId(g))?'学分冲突':status==='pending'?'待确认':status==='fail'?'未通过':counted.has(g)?'':'重复课程';
 const heading=last!==g.term?'<h3 class="term">'+e(g.term||'学期未标注')+'</h3>':'';last=g.term;
 return heading+act('grade:'+i,`<div class="grow"><b>${e(g.name)}</b><small class="gmeta">${g.type?`<span>${e(g.type)}</span>`:''}<span>${g.credit} 学分</span></small></div><strong class="${screenshot?'':note?'warnText':'earned'}">${screenshot?'•••':e(g.score)}${!screenshot&&note?'<small>'+note+'</small>':''}</strong>${icon('right',16)}`,'simple');
 }).join('')||blank(db.grades.length?'没有匹配的课程':'还没有成绩',db.grades.length?'resetFilter':'sync',db.grades.length?'查看全部':'登录或导入'));
}
function gradesSection(){
 return `<section class="gradesWrap" id="gradesSection">
 <div class="row gradesHead"><h2>学业成绩</h2>${act('addgrade',icon('plus',16)+'录入成绩','soft gradeAdd')}</div>
 <div class="card grades">
 ${gradeStrip()}
 <div class="filters">
 <div class="search">${icon('search',18)}<input id="search" autocomplete="off" spellcheck="false" aria-label="搜索课程" placeholder="搜索课程" value="${e(kw)}"></div>
 <select id="filter" aria-label="筛选学期"><option value="">全部学期</option>${[...new Set(db.grades.map(x=>x.term).filter(Boolean))].sort().reverse().map(t=>`<option ${filter===t?'selected':''}>${e(t)}</option>`).join('')}</select></div>
 <div id="results">${gradeList()}</div>${act('details','学分计算说明'+icon('right',14),'link calcLink')}</div></section>`;
}
const directNotice='首次可在学伴原生登录页输入账号密码并加密记住，密码仅提交至校方 HTTPS 登录页。学校要求验证时请本人完成，随后继续同步。';
const guideUrl='https://xxb.gdufe.edu.cn/2023/0918/c11504a195544/page.htm';
function updateShort(){
 const d=updateDownload;
 if(d&&d.state==='downloading')return d.progress>0?'正在应用内下载 '+d.progress+'%…':'正在应用内下载安装包…';
 if(d&&d.state==='paused')return '下载已暂停 '+d.progress+'%';
 if(d&&d.state==='pausing')return '正在暂停…';
 if(d&&d.state==='permission')return '请在系统设置中允许「广财学伴」安装未知应用';
 if(d&&d.state==='ready')return '安装包已下载并通过校验，点按即可安装';
 if(d&&d.state==='error')return d.message;
 return '应用内下载安装，不跳转浏览器，本机记录会保留';
}
function updateButton(){
 const d=updateDownload;
 if(d&&d.state==='downloading')return d.progress>0?'下载中 '+d.progress+'%':'下载中…';
 if(d&&d.state==='paused')return '继续下载';
 if(d&&d.state==='pausing')return '正在暂停…';
 if(d&&d.state==='permission')return '继续安装';
 if(d&&d.state==='ready')return '安装更新';
 if(d&&d.state==='error')return '重试';
 return '去更新';
}
function updateSheetHint(){
 const d=updateDownload;
 if(!d)return '点按「去更新」会在后台下载安装包。退出应用也会继续，可在弹窗或系统通知中暂停；下载完成后点安装，覆盖安装即可，本机记录会保留。';
 if(d.state==='downloading')return '正在应用内下载安装包 '+d.progress+'%，关闭弹窗或退出应用也会继续下载。';
 if(d.state==='paused')return '下载已暂停 '+d.progress+'%，点继续下载恢复。';
 if(d.state==='pausing')return '正在暂停，请稍候。';
 if(d.state==='permission')return '请在系统设置中允许「广财学伴」安装未知应用，返回后会自动继续安装。';
 if(d.state==='ready')return '安装包已下载并通过签名校验，点按「安装更新」打开系统安装界面；覆盖安装即可，本机记录会保留。';
 return (d.message||'下载失败，请检查网络后重试')+'。';
}
function refreshUpdateUI(){
 const b=document.querySelector('.updateBanner');
 if(b){const note=b.querySelector('.updateNote'),btn=b.querySelector('[data-a="update"]');if(note)note.textContent=updateShort();if(btn)btn.textContent=updateButton();}
 const h=$('#updateHint');if(h)h.textContent=updateSheetHint();
 const progress=$('#updateProgress');if(progress)progress.value=updateDownload?.progress||0;
 const action=$('#updateAction');if(action){action.textContent=updateDownload?.state==='downloading'?'暂停下载':updateButton();action.disabled=updateDownload?.state==='pausing';}
}
function updateBanner(){
 if(!updateInfo)return '';
 return `<section class="card updateBanner" role="status"><i class="updateIcon">${icon('cloud',20)}</i><div class="grow"><b>发现新版本 ${e(updateInfo.version)}</b><small class="updateNote">${e(updateShort())}</small></div>${act('update',e(updateButton()),'primary small')}</section>`;
}
function updateSheet(){
 if(!updateInfo)return;
 sheet('发现新版本',`<p>当前版本 ${e(APP_VERSION)}，最新版本 ${e(updateInfo.version)}。</p>${updateInfo.notes?`<div class="updateNotes">${e(updateInfo.notes)}</div>`:''}<p class="hint" id="updateHint">${e(updateSheetHint())}</p><progress id="updateProgress" max="100" value="${updateDownload?.progress||0}" style="width:100%" aria-label="下载进度"></progress><button type="button" id="updateAction" data-a="update" class="primary wide" ${updateDownload?.state==='pausing'?'disabled':''}>${e(updateDownload?.state==='downloading'?'暂停下载':updateButton())}</button>${act('close','关闭弹窗，后台继续','link wide')}`);
 updateSheetVisible=true;
}
function checkUpdate(manual=false){
 if(!native)return;
 if(!manual&&typeof navigator!=='undefined'&&navigator.onLine===false)return;
 if(manual){updateChecking=true;toast('正在检查更新…');cmd('check-update');}
 else cmd('update-auto');
}
function applyUpdate(info){
 if(!native)return;
 updateChecking=false;
 if(!info||typeof info!=='object')return;
 if(info.error){
  if(info.manual)toast(info.error==='asset'?'发现新版本，但安装包尚未上传，请稍后再试':'检查更新失败，请检查网络后重试');
  return;
 }
 const version=typeof info.version==='string'&&info.version?info.version:'';
 if(!version){
  // A successful lookup without a newer tag means the cached banner (if any) is stale.
  const had=!!updateInfo;updateInfo=null;updateDownload=null;
  if(info.manual)toast('已是最新版本 '+APP_VERSION);
  else if(had&&(page==='home'||!hasData(db)))render(false);
  return;
 }
 const fresh=!updateInfo||updateInfo.version!==version;
 if(fresh)updateDownload=null;
 updateInfo={version,notes:typeof info.notes==='string'?info.notes:'',url:typeof info.url==='string'?info.url:''};
 if(info.manual)updateSheet();
 else if(fresh){
  toast('发现新版本 '+version+'，点首页横幅即可下载');
  if(page==='home'||!hasData(db))render(false);
 }
}
function applyDownload(info){
 if(!native||!info||typeof info!=='object')return;
 const state=typeof info.state==='string'?info.state:'';
 const prev=updateDownload?updateDownload.state:'';
 if(state==='downloading'){
  const progress=Math.max(0,Math.min(100,parseInt(info.progress,10)||0));
  updateDownload={state,progress};
  if(prev!=='downloading')toast('正在应用内下载安装包…');
 }else if(state==='paused'||state==='pausing'){
  updateDownload={state,progress:Math.max(0,Math.min(99,parseInt(info.progress,10)||0))};
  if(state==='paused'&&prev!=='paused')toast('下载已暂停，点继续可恢复');
 }else if(state==='permission'){
  updateDownload={state,progress:100};
  if(prev!=='permission')toast('请在系统设置中允许「广财学伴」安装未知应用，返回后自动继续');
 }else if(state==='ready'){
  updateDownload={state,progress:100};
  if(prev!=='permission'&&prev!=='ready')toast('下载完成，点安装更新继续');
 }else if(state==='error'){
  const message=typeof info.message==='string'&&info.message?info.message:'下载失败，请检查网络后重试';
  updateDownload={state,progress:0,message};
  toast(message);
 }else return;
 refreshUpdateUI();
}
window.__kebanDownload=applyDownload;
window.__kebanShowUpdate=()=>{if(native&&updateInfo)updateSheet();};
window.__kebanEnableAutoSync=()=>{if(native&&!db.autoSync)write({...db,autoSync:true},"已开启自动同步",false);};
window.__kebanVerificationRequired=needed=>{verificationNeeded=needed===true;if(hasData(db))top();};

function welcome(){
 return `<section class="welcome" aria-label="广财学伴">
  <div class="welcomePanel">
   <div class="welcomeScene" aria-hidden="true"></div>
   <div class="welcomeBody">
    <img class="appIcon" src="icon.svg" alt="" width="74" height="74">
    <h1>广财学伴</h1>
    <p class="welcomeLead">${native?'登录后自动同步课表与学业进度':'导入自己的课表、学分和学业成绩'}</p>
    ${updateBanner()}
    ${locked?'':storageError?`<div class="warning">${e(storageError)}</div>${act('retry','重新尝试','primary wide enter')}${act('clear','清除本机数据','danger wide')}`:native?`<div class="networkIntro"><div>${icon('lock',21)}<b>${temporary?'临时使用':storageNote()}</b></div>
    <p>${temporary?storageNote():directNotice}</p></div>
    ${act('web','登录并同步全部','primary wide enter')}
    <div class="entryOptions">${act('secure','校园网登录','link helpLink')}${act('offline','离线导入','link helpLink')}</div>` :`
    <div class="networkIntro"><div>${icon('lock',20)}<b>仅在当前页面显示</b></div><p>可以粘贴表格或手动录入。刷新或关闭后记录丢失，请勿在公用设备上导入。</p></div>
    ${oldWeb?act('legacy','处理旧版浏览器记录','soft wide'):''}
    ${act('sync','导入我的数据','primary wide enter')}${act('how','教务系统访问指南','link helpLink')}`}
    ${!locked&&!storageError?act('secondView','第二课堂学分记录','link wide'):''}
    ${previous&&!locked&&!storageError?act('undo','恢复上一版数据','link wide'):''}
    <div class="welcomeFoot">${native?act('how','连接帮助','link')+'<span>·</span>':''}${act('privacy','隐私说明','link')}<span>·</span>非官方应用</div>
   </div>
  </div></section>`;
}
function render(animate=true){
 if(document.body)document.body.classList.toggle('masked',screenshot);
 const target=$('#screen');
 if(!hasData(db)){$('#bar').innerHTML='';target.innerHTML=welcome();return;}
 top();
 target.innerHTML=({home,table,progress})[page]();
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)target.animate([{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(.22,.8,.22,1)'});
}
function go(where){pendingSecond=null;dialog.close();if(where==='grades')where='progress';page=where;if(page==='home')chosen=K.today();if(page==='table'){viewWeek=todayWeek();courseKw='';}if(page==='progress'){kw=filter='';}render();window.scrollTo(0,0);}
function sheet(label,content,allowsSync=false){
 pendingSecond=null;updateSheetVisible=false;
 sheetAllowsSync=allowsSync;
 dialog.innerHTML=`<div class="sheetHead"><h2 id="sheetTitle">${e(label)}</h2>${act('close',icon('close',18),'round','关闭')}</div><div class="sheetBody">${content}</div>`;
 if(!dialog.open)dialog.showModal();dialog.querySelector('.sheetBody').scrollTop=0;
}

const submit=(label='保存')=>`<button class="primary wide" type="submit">${label}</button>`;
const field=(key,label,value='',type='text',more='')=>`<label class="field"><span>${label}</span><input type="${type}" name="${key}" value="${e(value)}" ${more}></label>`;
const form=(id,content,label='保存')=>`<form id="${id}" autocomplete="off">${content}<div class="error" role="alert"></div>${submit(label)}</form>`;
const numeric='min="0" max="600" step="0.01" inputmode="decimal"';
const option=(value,label,current)=>`<option value="${e(value)}" ${String(value)===String(current)?'selected':''}>${e(label)}</option>`;
function moduleView(i){
 const m=K.stats(db).modules[i];if(!m)return;
 const items=m.items||[];
 const counts=new Map();
 for(const c of items){if(c.quota==null||!c.sub)continue;
 const v=counts.get(c.sub)||{need:c.quota,done:0,taking:0};v.done=K.round(v.done+(c.acquired||0));counts.set(c.sub,v);}
 for(const r of m.current){
  if(r.state!=='在修'||r.items.length!==1||r.credit==null)continue;
  const sub=counts.get(r.items[0].sub);if(sub)sub.taking=K.round(sub.taking+r.credit);
 }
 // The curriculum target may include requirements missing from the detailed progress table.
 const subNeed=K.add([...counts.values()].map(v=>v.need));
 const subDone=K.add([...counts.values()].map(v=>v.done));
 const subGap=K.add([...counts.values()].map(v=>Math.max(0,K.round(v.need-v.done))));
 const extraNeed=K.round(m.need-subNeed),extraDone=K.round(m.done-subDone);
 const coverage=counts.size&&(extraNeed!==0||extraDone!==0||subGap!==m.remaining)
   ? '<p class="hint">已列分类合计 '+subNeed+' 学分要求、'+subDone+' 学分已修；分类缺口合计 '+subGap+' 学分。'+
     (extraNeed>0?'尚有 '+extraNeed+' 学分要求未在分类明细中列出。':extraNeed<0?'分类明细要求超过大类总要求 '+(-extraNeed)+' 学分。':'')+
     (extraDone!==0?'明细与教务已修合计相差 '+Math.abs(extraDone)+' 学分。':'')+
     '请以培养方案和教务认定为准，不能仅按分类缺口判断。</p>':'';
 const currentItems=new Set(m.current.flatMap(r=>r.items));
 const rows=done=>items.filter(x=>!currentItems.has(x)&&(x.acquired>0)===done).map(x=>`<div class="simple${done?' creditRow earned':''}"><div class="grow"><b>${e(x.name)}</b><small>${e(x.sub)}　${e(x.code)}</small></div><span>${done?x.acquired:x.credit} 学分</span></div>`).join('');
 sheet(m.name,`<div class="heroNumber"><span class="earned">已修 <b>${m.done}</b></span> / ${m.need} 学分　${m.remaining?'还差 '+m.remaining:'已修满'}</div>
 ${creditTrack(m)}<div class="creditMeta"><span class="earned">已修 ${m.done} 学分</span><span class="taking">在修 ${m.thisTerm.missing?'学分待核':m.thisTerm.studying+' 学分'}</span></div>
 ${[...counts].map(([n,v])=>`<div class="row subquota"><b>${e(n)}</b><span><span class="earned">已修 ${v.done}</span> / ${v.need}　${v.taking?'<span class="taking subTaking">在修 '+v.taking+'</span>　':''}${v.need>v.done?'缺 '+K.round(v.need-v.done):'已满'}</span></div>`).join('')}
 ${m.separateSportNeed?'<p class="hint">培养方案通识必修共 '+m.curriculumNeed+' 学分，其中体育 '+m.separateSportNeed+' 学分在体育必修分类单独统计。此处显示其余 '+m.need+' 学分，不重复计算。</p>':''}
 ${coverage}
 ${m.current.length?'<h3>本学期 · '+m.current.length+' 门</h3>'+semesterRows(m.current)+'<p class="hint">在修 '+(m.thisTerm.missing?'学分待核':m.thisTerm.studying+' 学分')+'，尚未抵扣缺口。</p>':''}
 ${items.length?`<h3>其他已获学分</h3>${rows(true)||'<p>暂无记录</p>'}${rows(false)?'<h3>尚未获得学分</h3><p class="hint">包括备选课。请按模块限选规则判断哪些课需要修读。</p>'+rows(false):''}`:
 m.rows.filter(g=>!m.current.some(x=>x.grades.includes(g))).map(g=>simpleRow('grade:'+db.grades.indexOf(g),g.name,g.term,g.credit+' 学分','earned')).join('')||'<p class="hint">暂未导入这一分类的课程明细。</p>'}
 ${act('plan:'+db.plans.findIndex(x=>x.name===m.name),'编辑分类','soft wide')}`);
}
function showCourse(i){
 const c=db.courses[i],tm=clock(c),termItem=K.stats(db).current.list.find(r=>r.slots.includes(c));
 const tone=classTone(c,termItem||{slots:[c]});
 sheet(c.name,`${act('colors',swatch(tone)+palette()[tone]+' · '+toneLabel()+icon('right',14),'toneLink')}<div class="fact">${icon('calendar')}周${days[c.day-1]} · ${period(c)}${tm?'　'+tm.join(' – '):''}</div><div class="fact">${icon('place')}${e(screenshot?'已隐藏':c.place||'教室待定')}</div><div class="fact">${icon('user')}${e(screenshot?'已隐藏':c.teacher||'教师待定')}</div>${termItem?'<div class="fact">'+icon('grad')+e(termItem.category||'分类待核对')+' · '+e(termItem.state)+(termItem.credit!=null?' · '+termItem.credit+' 学分':'')+'</div>':''}<h3>上课周次</h3><div class="weeks">${K.weekList(c.weeks).filter(w=>w<=termWeeks()).map(w=>act('week:'+w,w,w===active()?'on':'')).join('')}</div>
 <p class="hint">${c.slot&&c.slot!==tm.join('-')?'教务原始钟点 '+e(c.slot)+'；当前按'+timeLabel()+'节次显示。<br>':''}第 ${e(c.weeks)} 周 · 共 ${K.weekList(c.weeks).length} 次课。调停课请以学校通知为准。</p>
 ${!native||db.source.courses!=='教务同步'?act('editcourse:'+i,'编辑课程','soft wide'):act('semester','查看本学期课程','soft wide')}`);
}
function edit(kind,i=-1){
 const data=db[kind][i]||{},mode=i>=0;

 let body='';
 if(kind==='courses')body=field('name','课程名称',data.name,'text','required maxlength="90"')+`<div class="pair"><label class="field"><span>上课日期</span><select name="day">${days.map((d,j)=>option(j+1,'周'+d,data.day||K.weekday(K.today()))).join('')}</select></label>${field('period','节次',mode?data.first+'-'+data.last:'1-2','text','required')}</div>`+field('weeks','周次，可填 1-16单 或 1,3,7-12',data.weeks||'1-16','text','required')+'<div class="pair">'+field('place','教室',data.place)+field('teacher','教师',data.teacher)+'</div>';
 else if(kind==='grades')body=field('name','课程名称',data.name,'text','required')+'<div class="pair">'+field('score','成绩或等级',data.score,'text','required')+field('credit','学分',data.credit,'number',numeric+' required')+'</div>'+field('type','课程类别（与学分分类同名）',data.type,'text','list="types"')+'<datalist id="types">'+db.plans.map(p=>option(p.name,p.name,'')).join('')+'</datalist><div class="pair">'+field('code','课程代码',data.code)+field('term','开课学期',data.term||db.term)+'</div><label class="row setting">从成绩统计中排除'+sw('ignore',data.ignore)+'</label><p class="hint">修改成绩记录不会改变学校认定的主修已获学分。</p>';
 else {
  const total=data.name==='总学分'||i===-2;
  body=(total?'<input type="hidden" name="name" value="总学分">':field('name','学分类别',data.name,'text','required'))+field('need','要求学分',data.need,'number',numeric+' required')+field('done','已获学分（留空按成绩估算）',data.done??'','number',numeric)+`<label class="row setting">各分类独立、互不重复，可相加${sw('combine',db.combine)}</label><p class="hint">仅在确认所有分类齐全且没有包含关系时启用。单独填写的总学分优先。</p>`;
 }
 sheet((mode?'编辑':'添加')+names[kind],form('edit',`<input type="hidden" name="kind" value="${kind}"><input type="hidden" name="idx" value="${i}">${body}`)+(mode?act('delete:'+kind+':'+i,'删除这条记录','danger wide'):''));
}

function settings(){
 sheet('设置',`<div class="settings">
 ${simpleRow('sync',native?'同步全部':'导入数据',native?'自动查询五项记录 · '+(db.webVPN?'学校 WebVPN':'校园网 HTTPS'):'粘贴教务表格')}
 ${native?simpleRow('loginSetup','自动登录账号','记住学号和密码 · 仅在本机加密保存'):''}
 ${native?simpleRow('autoSync','打开应用自动同步',db.autoSync?'已开启 · 打开应用或切回前台时自动登录并同步':'已关闭 · 不自动连接校方，需手点同步',db.autoSync?'开':'关'):''}
 ${native?simpleRow('checkupdate','检查更新','当前版本 '+APP_VERSION+' · 联网时自动检查',updateInfo?('发现 '+updateInfo.version):(updateChecking?'正在检查…':'')):''}
 ${native?simpleRow(db.webVPN?'secure':'web','切换入口并同步',db.webVPN?'使用校园网或 VPN 客户端直连':'使用学校 WebVPN')+simpleRow('offline','离线导入','粘贴表格或逐条补录'):''}
 ${simpleRow('term','学期和教学周',db.start?(db.term||'本学期')+' · 第一周周一 '+db.start:'尚未设置')}
 ${simpleRow('times',timeLabel())}
 ${simpleRow('colors','课表配色','首页和课表使用相同规则',toneLabel())}
 ${mobileHaptics?simpleRow('haptics','触感反馈','切换页面和选项时轻微震动',db.haptics?'开':'关'):''}
 ${simpleRow('plan','主修学分要求','总学分与分类要求')}
 ${K.kinds.map(k=>simpleRow('paste:'+k,names[k],(db.source[k]||'尚未导入')+' · '+dt(db.history[k]),db[k].length+' 条')).join('')}
 ${previous?simpleRow('undo','恢复上一版数据','限本次打开期间的上一次修改'):''}
 ${simpleRow('mask','截图脱敏',screenshot?'已开启 · 点此恢复正常显示':'隐藏成绩、绩点、排名、教师和教室',screenshot?'开':'关')}
 ${simpleRow('privacy','关于广财学伴','个人学习工具 · 非校方应用')}
 ${act('clear',native?'退出登录并清除本机数据':'清除本机数据','danger wide')}</div>`,true);
}
function networkHelp(){
 const help=native?act('guide','查看学校 VPN 指南','soft wide'):`<a class="soft wide" href="${guideUrl}" target="_blank" rel="noopener noreferrer">查看学校 VPN 指南</a>`;
 sheet('连接学校教务',`<p>安卓端点「登录并同步全部」会自动打开「教务系统」并弹出登录框，输入账号和密码即可；勾选「自动登录」后账号和密码加密保存在本机。开启「打开应用自动同步」时，打开应用或切回前台会自动登录并同步，无需再点按钮；可在设置中关闭。未勾选时只记住学号，下次输入密码即可。校方要求验证码时请在页面中完成。下次同步会优先使用校方的有效登录状态。进入学生个人中心后，五项内容会自动读取。已连接校园网或学校 VPN 客户端时，也可选「校园网登录」。</p>
 <p>学校公布的教务直连地址使用 HTTP。应用只尝试 HTTPS，校方未提供加密服务时会停止连接。</p>
 <p class="hint">遇到 404 请从校方首页重新进入。仍有错误时，关闭登录窗口，选择离线导入。请勿转发出错页面的完整链接。</p>
 ${help}${native?act('forgetSession','清除校方登录状态','link wide'):''}${act('close','返回','link wide')}`);
}
function launchSync(webVPN){
 if(!native||locked||storageError)return;
 lastAuto=Date.now();
 dialog.close();pending=null;dialog.innerHTML='';
 cmd(webVPN?'web-auto':'direct-auto');
}
function offline(){
 sheet('离线导入',`<h3>选择数据类型</h3>${simpleRow('paste:courses','课表','按列粘贴周次、节次和教室')+simpleRow('paste:plans','学业进度','粘贴分类、要求学分和已获学分')+simpleRow('paste:grades','成绩单','可直接复制含表头的成绩表')}<p class="hint">${storageNote()}。只导入必要列，去掉姓名、学号和认证信息。也可逐条添加，避免通过剪贴板传递数据。</p>`);
}
const templates={
 courses:'课程名称\t星期\t节次\t周次\t教室\t教师',
 plans:'类别\t要求学分\t已获学分',
 grades:'课程名称\t学分\t成绩\t课程类别\t开课学期\t课程代码'
};
function paste(kind){
 sheet('导入'+names[kind],form('paste',`<input type="hidden" name="kind" value="${kind}"><p class="hint">粘贴复制的表格或 CSV，每行一条。可直接粘贴带表头的内容，也可按下方列名排列。${kind==='courses'?'整周网格请用安卓同步。':''}</p>
 <textarea name="text" autocomplete="off" spellcheck="false" required maxlength="360000" aria-label="粘贴表格" placeholder="${e(templates[kind])}"></textarea>
 <div class="row">${act(kind==='courses'?'addcourse':kind==='plans'?'addplan':'addgrade','逐条添加','link')}</div>`,'预览导入结果'));
}
function preview(info){
 pending=info;
 const {set,notes,term,start}=info;
 const rows=K.kinds.filter(k=>set[k].length||(k==='courses'&&info.clearSchedule));
 const missing=K.kinds.filter(k=>!rows.includes(k));
 sheet('核对同步内容',`${notes.length?'<div class="warning">'+notes.map(e).join('<br>')+'</div>':''}
 ${term?'<p class="hint">'+e(term)+(start?' · 第一周周一 '+e(start):'')+'</p>':''}
 ${!info.school&&set.courses.length&&!start?field('monday','核对第一周的星期一',term&&term!==db.term?'':db.start,'date','id="firstMonday" min="2000-01-01" max="2100-01-01"')+'<div class="error" role="alert"></div>':''}
 ${rows.map(k=>`<details><summary>${names[k]}　${set[k].length} 条${k==='courses'&&info.clearSchedule?' · 校方反馈无排课':''}</summary>${k==='courses'&&info.clearSchedule?'<p class="warning">确认后将清空原课表，请先核对学期与学校排课通知。</p>':''}${set[k].map(r=>`<div class="preview"><b>${e(r.name)}</b><span>${k==='plans'?(r.done??'待核对')+' / '+r.need:k==='grades'?(screenshot?'已隐藏':e(r.score))+' · '+r.credit+' 学分':e('周'+days[r.day-1]+' '+period(r)+' · '+r.weeks+' 周 '+room(r))}</span></div>`).join('')}</details>`).join('')}
 ${info.unplaced?.length?'<p class="hint">时间待定　'+info.unplaced.map(e).join('、')+'</p>':''}
 ${missing.length?'<p class="hint">未包含'+missing.map(k=>names[k]).join('、')+'，'+(hasData(db)?'将保留已有记录。':'将留空。')+'</p>':''}
 ${hasData(db)&&rows.length?(info.school?'<p class="warning">请核对是否为同一账号。同步会替换以上类别，并清除上次撤销记录。更换账号请取消并先退出。</p>':'<p class="hint">确认后将替换以上整类记录。本次使用期间可从设置恢复上一版。</p>'):''}
 ${info.school&&rows.length?act('sync','重新同步','soft wide'):''}
 ${rows.length?act('confirm',hasData(db)&&info.school?'确认是本人同一账号，更新':'确认更新','primary wide'):act('sync','返回同步','primary wide')}${hasData(db)&&!info.school&&rows.length===1&&rows[0]!=='plans'?act('merge','仅追加新记录','soft wide'):''}`);
}
function applyInfo(info,merge=false,hidden=false){
 const startField=dialog.open?dialog.querySelector('#firstMonday'):null;
 if(!info.school&&!info.start&&info.set.courses.length&&startField){
  if(!startField.value||!startField.checkValidity()||K.weekday(startField.value)!==1){dialog.querySelector('.error').textContent='请按学校周历选择第一周的星期一。';return;}
  info.start=startField.value;
 }
 const {set,term,start,school}=info;
 const full=school&&(set.courses.length||info.clearSchedule)&&set.grades.length>0&&set.plans.length>0&&!!term&&!!start;
 const d=full?{...newData(),periods:db.periods,campusArea:db.campusArea,colorMode:db.colorMode,autoSync:db.autoSync,haptics:db.haptics,secondClass:db.secondClass}:toReal();
 if(school){
  d.webVPN=info.webVPN;
  if(set.grades.length)d.metrics=info.metrics;
  // A full primary sync is not a full supplemental sync. Preserve any
  // absent/invalid supplemental response; a verified [] explicitly clears it.
  d.campus={...db.campus,...info.campus};
  for(const key of Object.keys(K.extraColumns)){
   if(Object.hasOwn(info.campus,key))d.history['campus_'+key]=Date.now();
   else if(db.history['campus_'+key]||db.history.campus)d.history['campus_'+key]=db.history['campus_'+key]||db.history.campus;
  }
  if(Object.keys(info.campus).length)d.history.campus=Date.now();
  else if(db.history.campus)d.history.campus=db.history.campus;
 }
 for(const k of K.kinds)if(set[k].length||(k==='courses'&&info.clearSchedule)){
  d[k]=merge?d[k].concat(set[k].filter(x=>!d[k].some(y=>K.unique(k,x)===K.unique(k,y)))):set[k];
  update(d,k,school?'教务同步':'表格导入');
 }
 if(set.plans.length){d.combine=!!info.verified;d.extra=info.extra??db.extra??null;}
 if(set.courses.length||info.clearSchedule){
  if(term)d.term=term;
  if(start)d.start=start;
  if(school)d.unplaced=info.unplaced;
  else if(!merge)d.unplaced=[];
 }
 const message=full?'同步完成 · '+d.courses.length+' 条排课 · '+d.grades.length+' 条成绩':school?'已同步可核对的记录':'已更新确认的记录';
 if(hidden){
  // Background sync must not close a sheet or jump away from the page the user is viewing.
  if(write(d,school?message:'导入成功',!school,true))toast(info.notes&&info.notes.length?'自动同步完成，本次有差异提示，点「同步全部」可查看':'自动同步完成');
  return;
 }
 if(write(d,school?message:'导入成功',!school)){
  pending=null;go('home');
  if(full&&info.notes.length)sheet('已同步，以下差异请核对','<p>'+info.notes.map(e).join('</p><p>')+'</p>'+act('close','查看首页','primary wide'));
 }
}
window.receiveSchool=function(payload,webVPN=true,hidden=false){
 try{
  if(!native||locked||storageError||typeof payload!=='string'||payload.length>1800000){
   if(hidden)toast(locked||storageError?'自动同步未保存，请先处理本机提示':'自动同步未收到有效数据，原记录已保留');return;
  }
  const info=K.reconcile(JSON.parse(payload));
  info.school=true;info.webVPN=webVPN!==false;
  const shrinking=hasAcademicData(db)&&(info.set.grades.length<db.grades.length||info.set.plans.length<db.plans.length);
  // Locally entered second-class credits alone cannot establish a school account identity.
  const continuity=K.academicContinuity(db,info.set)&&(!hasData(db)||hasAcademicData(db));
  if(!continuity)info.notes.push('无法确认新记录和本机记录属于同一账号，已保留原记录。请核对后再更新；换号请先退出登录。');
  if(shrinking)info.notes.push('记录条数变少，请确认学期和账号');
  const progressLoss=info.set.plans.length?K.progressLoss(db.plans,info.set.plans):[];
  if(progressLoss.length)info.notes.push('本次有已获学分或已认定课程减少，已保留原记录，请核对学校更正或页面缺项后再确认。');
  const loss=info.start&&info.term===K.termCode(db.term)&&(info.set.courses.length||info.clearSchedule)?
    K.scheduleLoss(db.courses,info.set.courses):[];
   if(loss.length){
    const labels=screenshot?'':'（'+loss.slice(0,4).join('、')+(loss.length>4?'等':'')+'）';
    info.notes.push('本次有 '+loss.length+' 门课的排课减少'+labels+'。已保留原课表，请重新同步或核对调停课通知后再确认。');
   }
  if(info.set.courses.length&&!info.start){
   info.set.courses=[];
   info.notes.push('课表与学校周历未对应，已保留原课表。请稍后重新同步。');
  }
  const firstSchedule=!hasData(db)&&info.start&&info.set.courses.length&&!info.set.grades.length&&!info.set.plans.length&&!info.set.skipped&&!info.set.uncertain;
  if(hidden){
   const auto=(info.automatic&&continuity&&!shrinking&&!loss.length&&!progressLoss.length)||firstSchedule;
   if(auto){
    // A data-bearing sheet may retain array indexes or an unsubmitted form.
    // Do not replace the underlying records while those controls are in use.
    if(dialog.open&&!sheetAllowsSync){toast('自动同步已读取新内容，请关闭当前窗口后手动点「同步全部」核对');return;}
    applyInfo(info,false,true);return;
   }
   const got=!!(info.set.courses.length||info.set.grades.length||info.set.plans.length||info.clearSchedule);
   toast(got?'自动同步已读取新内容，请手动点「同步全部」核对':'自动同步未读取有效记录，原记录已保留');
   return;
  }
  if((info.automatic&&continuity&&!shrinking&&!loss.length&&!progressLoss.length)||firstSchedule)applyInfo(info);else preview(info);
 }catch{toast(hidden?'自动同步内容未通过检查，原数据已保留':'同步内容未通过检查，原数据已保留');}
};
function cmd(s){if(native)location.href='https://keban.invalid/cmd/'+s;}
// Only deliberate foreground gestures get feedback; background sync never vibrates.
function haptic(kind='selection'){
 if(!mobileHaptics||!db.haptics||locked||storageError)return;
 try{vault('haptic',kind);}catch{}
}
function details(){
 const s=K.stats(db);
 sheet('统计说明',`<p class="hint">学分要求 · ${dt(db.history.plans)}</p><p>主修已获学分以学业进度各大类的合计为准。培养方案中的通识必修可能已经包含体育，核对后才汇总。</p>
 <p>成绩表仅作交叉核对。按课程代码去重，缺代码时按同名暂合并。百分制成绩达到 60 或明确通过的课程计入估算，存疑、待定、重复和未通过记录不重复加分。</p>
 <div class="heroNumber">成绩表估算 <b>${s.earned}</b> 学分</div><p class="hint">${s.counted.length} 门计入，${s.repeated.size} 门重复，${s.conflicts.size} 门冲突。${s.official?'进度与成绩统计相差 '+Math.abs(K.round(s.earned-s.done))+' 学分。':''}</p>
 <p class="hint">第二课堂${db.extra!=null?'要求 '+db.extra+' 学分，':''}不计入主修。学分总量达标后，仍需核对子模块、指定课程和体测等要求。毕业审核以校方为准。</p>${act('check','查看待核对记录','soft wide')}`);
}
function action(value){
 const [a,key,arg]=value.split(':'),i=Number(key);
 if(routes[a])return go(a);
 if(a==='close'){pendingSecond=null;dialog.close();return;}
 if(screenshot&&['addgrade','editgrade','editcourse','addcourse','paste','details','check','secondView','secondEdit','secondImport','secondConfirm','secondClearTranscript','secondRemoveTranscript','secondBrowser'].includes(a)){
  toast('截图脱敏中，点顶部眼睛图标恢复后再查看或编辑');return;
 }
 switch(a){
 case 'colors':colorSheet();break;
 case 'palette':{
  if(!['time','nature'].includes(key)||locked||storageError)break;
  const next={...db,colorMode:key};
  try{persist(next);}catch{dialog.close();toast('配色保存失败，已保留原设置');break;}
  db=next;if(previous)previous.colorMode=key;dialog.close();render(false);break;
 }
 case 'layout':scheduleView=key==='list'?'list':'grid';render(false);break;
 case 'day':chosen=key;$('.agenda').outerHTML=agenda(key);break;
 case 'course':showCourse(i);break;
 case 'conflict':{
  const group=weekGroups(weekClasses()).find(g=>g.items.includes(db.courses[i])),tones=toneMap();
  if(group)sheet('课程时间重叠',group.items.map(x=>classRow(x,tones)).join(''));break;
 }

case 'weeks':sheet('选择教学周','<div class="weeks">'+Array.from({length:termWeeks()},(_,j)=>act('week:'+(j+1),j+1,j+1===viewWeek?'on':'')).join('')+'</div>');break;
 case 'week':dialog.close();page='table';viewWeek=Number.isInteger(i)?Math.min(termWeeks(),Math.max(1,i)):todayWeek();render();window.scrollTo(0,0);break;
 case 'next':case 'prev':case 'current':viewWeek=a==='current'?todayWeek():Math.min(termWeeks(),Math.max(1,viewWeek+(a==='next'?1:-1)));render();break;
 case 'campus':campusView(key);break;
 case 'performance':performanceView();break;
 case 'semester':semesterView();break;
 case 'filterTerm':{
  const terms=[...new Set(db.grades.map(g=>g.term).filter(Boolean))].sort().reverse();
  go('progress');filter=terms[i]||'';render(false);const gs=$('#gradesSection');if(gs&&gs.scrollIntoView)gs.scrollIntoView({block:'start'});break;
 }
 case 'module':moduleView(i);break;
 case 'details':details();break;
 case 'secondView':secondClassView();break;
 case 'secondEdit':secondClassEdit();break;
 case 'secondImport':secondClassImport();break;
 case 'secondBrowser':if(native&&Object.hasOwn(secondPaths,key))cmd('second-'+key);break;
 case 'secondConfirm':{
  if(!pendingSecond||!dialog.open)break;
  const d=toReal();d.secondClass=K.cleanSecond(pendingSecond);
  if(write(d,'二课数据已在本机更新')){pendingSecond=null;haptic('confirm');if(hasData(d))go('progress');}break;
 }
 case 'secondClearTranscript':if(db.secondClass.transcript)sheet('清除成绩单总学分','<p>只清除本机已导入的成绩单总学分，分类已获学分不受影响。</p>'+act('secondRemoveTranscript','确认清除','danger wide')+act('close','取消','link wide'));break;
 case 'secondRemoveTranscript':{const d=toReal();delete d.secondClass.transcript;if(write(d,'本机成绩单总学分已清除')&&hasData(d))go('progress');break;}

 case 'plan':{const idx=key!==undefined?i:db.plans.findIndex(x=>K.totalName(x.name));edit('plans',idx===-1?-2:idx);break;}
 case 'addplan':edit('plans');break;
 case 'grade':{
  if(screenshot){toast('截图脱敏已隐藏成绩明细');break;}
  const g=db.grades[i],s=K.stats(db);
  const m=s.modules.find(x=>x.items?.some(c=>g.code&&K.key(g.code)===K.key(c.code)&&c.acquired>0));
  const item=m?.items.find(c=>K.key(g.code)===K.key(c.code)&&c.acquired>0);
  const state=g.ignore?'本人已排除':s.conflicts.has(K.groupId(g))?'学分或归类冲突，请核对':s.counted.includes(g)?'已计入成绩表统计':K.status(g.score)==='fail'?'未通过':K.status(g.score)==='pending'?'待确认':'重复记录，不再累加';
  sheet(g.name,`<div class="heroNumber">成绩 <b>${e(g.score)}</b>　课程学分 <b>${g.credit}</b></div><div class="fact">${icon('calendar')}${e(g.term||'学期未标注')}</div>
   <div class="fact">${icon('grad')}${e(g.type)}${item?.sub?' · '+e(item.sub):''}</div>
   <div class="fact">${icon('book')}课程代码　${e(g.code||'未标注')}</div><p class="hint">${state}。${item?'主修学业进度中此课已获 '+item.acquired+' 学分。':''}</p>
   ${Object.entries({usual:'平时成绩',experiment:'实验成绩',finalExam:'期末成绩',hours:'总学时',method:'考核方式',nature:'课程性质',assessment:'考试性质',flag:'成绩标识',elective:'通选课分类'}).filter(([k])=>g[k]).map(([k,n])=>`<div class="row subquota"><b>${n}</b><span>${e(g[k])}</span></div>`).join('')}
   ${K.pointOf(g)!=null?'<p class="hint">'+(g.point!=null?'课程绩点':'折算绩点')+' '+prettyGPA(K.pointOf(g))+'</p>':''}
   ${act('editgrade:'+i,'编辑本机记录','soft wide')}`);break;}
 case 'addgrade':case 'editgrade':edit('grades',key==null?-1:i);break;
 case 'editcourse':case 'addcourse':edit('courses',key==null?-1:i);break;
 case 'check':go('progress');const gs=$('#gradesSection');if(gs&&gs.scrollIntoView)gs.scrollIntoView({block:'start'});break;
 case 'resetFilter':go('progress');break;
 case 'sync':if(native){if(verificationNeeded){cmd('verify-login');break;}launchSync(db.webVPN);}else offline();break;
 case 'checkupdate':checkUpdate(true);break;
 case 'update':
  if(updateDownload?.state==='pausing')break;
  if(updateDownload?.state==='downloading'){
   if(dialog.open&&updateSheetVisible)cmd('update-pause');else updateSheet();
   break;
  }
  updateSheet();cmd('update');break;
 case 'loginSetup':dialog.close();cmd('login-setup');break;
 case 'verifyLogin':dialog.close();cmd('verify-login');break;
 case 'haptics':if(mobileHaptics){if(write({...db,haptics:!db.haptics},db.haptics?'已关闭触感反馈':'已开启触感反馈',false)&&db.haptics)haptic();}break;
 case 'autoSync':write({...db,autoSync:!db.autoSync},db.autoSync?'已关闭打开应用自动同步':'已开启，下次打开应用会自动登录并同步');break;
 case 'scrollGrades':{const gs=$('#gradesSection');if(gs&&gs.scrollIntoView)gs.scrollIntoView({behavior:'smooth',block:'start'});break;}
 case 'settings':settings();break;
 case 'mask':{
  screenshot=!screenshot;pendingSecond=null;dialog.close();dialog.innerHTML='';
  render(false);toast(screenshot?'截图脱敏已开启，设置中可关闭':'已恢复正常显示');break;
 }
 case 'paste':paste(key);break;

 case 'merge':case 'confirm':if(pending)applyInfo(pending,a==='merge');break;
 case 'term':sheet('学期设置',form('termForm',field('term','学期名称',db.term,'text','required maxlength="32"')+field('start','第一周的星期一',db.start,'date','required min="2000-01-01" max="2100-01-01"')+'<p class="hint">更改日期将重新计算周次，不会自动更换课表。</p>'));break;
 case 'times':{
  const cur=timeArea()||'gz';
  sheet('校区',`<p class="hint">选择所在校区即可切换。</p><div class="segment areaPick" role="group" aria-label="选择校区">${Object.keys(campusTimes).map(k=>act('area:'+k,campusTimes[k].name,k===cur?'selected':'')).join('')}</div>`);break;
 }
 case 'area':{
  const v=campusTimes[key];if(!v)break;
  if(write({...db,campusArea:key,periods:v.periods.slice()},'已切换为'+v.name))action('times');break;
 }
 case 'privacy':sheet('数据与隐私',`<p>广财学伴是非官方工具。${storageNote()}。没有自建账号、统计服务或学业上传接口。</p>${native?'<p>快捷登录时，学伴在本机接收账号和密码，仅交给核对过的学校 WebVPN 密码表单。勾选「自动登录」后，账号和密码用 Android 密钥库加密保存在应用私有目录（不进入系统备份，不写入学业记录或导出），只用于下次同步自动登录；未勾选时只保存学号。退出登录或清除本机数据时全部删除，密码框始终遮挡显示。也可直接使用校方原页。验证码由本人完成。</p><p>课表、成绩及学分以普通 JSON 保存在应用私有目录，不额外加密，也不进入系统备份；打开应用无需再输入密码或指纹。请为手机设置锁屏并妥善保管。开启「打开应用自动同步」且本机已保存自动登录信息时，打开应用或切回前台会自动联网登录并同步学业信息；可在设置中关闭，关闭后不自动连接教务；公开版本检查仍可能联网。校方登录状态会保留在本机，失效后需要重新认证。换人前请退出并清除本机数据。截图会包含当前显示的内容，建议先打开「截图脱敏」。</p>':'<p>网页不读取学校登录状态。旧版浏览器记录请在首页单独清除。</p>'}<p class="hint">联网时会向 GitHub 请求公开版本信息以检查更新，不发送账号、学号、密码或学业数据。</p><p class="hint">剪贴板可能同步到其他设备，请避开敏感内容。调课、成绩与毕业结论以学校为准。</p>`);break;
 case 'legacy':if(!native&&oldWeb)sheet('处理旧版记录','<p>检测到旧版浏览器存储。若是本人保存的数据，可临时打开并清除原来的明文及备份。关闭后无法恢复。也可只清除旧版记录。</p>'+act('legacyOpen','临时打开并清除旧版存储','primary wide')+act('clear','只清除旧版记录','danger wide'));break;
 case 'legacyOpen':if(!native&&oldWeb){
  try{
   const raw=localStorage.getItem(storageKey),old=raw?checkedRecord(raw):newData();
   forgetLegacy();oldWeb=false;db=old;go('home');toast('已移除旧版存储，当前记录仅临时显示');
  }catch{toast('无法安全处理旧版记录，请检查浏览器存储');}
 }break;
 case 'clear':sheet(native?'退出登录':'清除本机数据','<p>将清除校方登录状态，删除本机课表、成绩、学分、备份和设置，无法恢复。学校的原始记录不会改变。</p>'+act('clearAll',native?'确认退出并清除':'确认清除','danger wide')+act('close','取消','link wide'));break;
 case 'clearAll':{
  screenshot=false;scheduleView='grid';verificationNeeded=false;
  const hadLegacy=oldWeb;previous=pending=pendingSecond=null;kw=filter=courseKw='';db=newData();oldWeb=false;
  dialog.close();dialog.innerHTML='';$('#flash').textContent='';
  let cleared=true;
  try{if(native&&vault('wipe')!=='ok')cleared=false;}catch{cleared=false;}
  try{forgetLegacy();}catch{if(native||hadLegacy)cleared=false;}
  storageError=cleared?'':'无法确认清除完成。请在系统设置里清除本应用或网站的全部存储。';
  go('home');
  if(cleared&&native)cmd('logout');
  else if(cleared)toast('本页记录已清除');
  break;
 }
 case 'retry':location.reload();break;
 case 'undo':sheet('恢复上一版','<p>将用上一次保存前的记录替换当前数据。</p>'+act('restore','确认恢复','primary wide'));break;
 case 'restore':if(previous&&write(previous,'已恢复',false))go('home');break;
 case 'delete':sheet('删除记录','<p>仅删除本机的「'+e(db[key][+arg].name)+'」，不会改动校方记录。</p>'+act('remove:'+key+':'+arg,'确认删除','danger wide'));break;
 case 'remove':{const d=toReal();d[key].splice(+arg,1);if(key==='plans')d.combine=false;update(d,key,'本人修改');write(d,hasData(d)?'已删除，可在设置恢复':'已删除，可在当前页面恢复');break;}
 case 'offline':offline();break;
 case 'web':case 'secure':launchSync(a==='web');break;
 case 'how':networkHelp();break;
 case 'forgetSession':dialog.close();cmd('forget-login');break;
 case 'guide':cmd('guide');break;
 }
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-a]');
 if(b){
  const value=b.dataset.a, a=value.split(':')[0];
  if((routes[a]&&a!==page)||['layout','palette','week','next','prev','current','day','mask','autoSync','confirm','merge'].includes(a))haptic();
  action(value);return;
 }
 if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();}
});
document.addEventListener('input',ev=>{if(ev.target.id==='courseSearch'){courseKw=ev.target.value;$('#courseResults').innerHTML=allCourses(courseKw);}if(ev.target.id==='search'){kw=ev.target.value;$('#results').innerHTML=gradeList();}});
document.addEventListener('change',ev=>{
 if(ev.target.id==='filter'){filter=ev.target.value;$('#results').innerHTML=gradeList();}

});
document.addEventListener('submit',ev=>{
 ev.preventDefault();const form=ev.target,v=Object.fromEntries(new FormData(form));
 const error=msg=>{form.querySelector('.error').textContent=msg;};
 if(form.id==='secondImportForm'){
  const progressText=String(v.progressText??''),transcriptText=String(v.transcriptText??'');
  const hasProgress=progressText.trim()!=='',hasTranscript=transcriptText.trim()!=='';
  if(!hasProgress&&!hasTranscript)return error('请至少粘贴一项校方结果。');
  const p=hasProgress?K.parseSecondProgress(progressText):null,t=hasTranscript?K.parseSecondTranscript(transcriptText):null;
  if(hasProgress&&!p)return error('未能完整识别七类名称及三项数值。请按校方分类进度重新复制，未改动本机记录。');
  if(hasTranscript&&t===null)return error('未能唯一识别成绩单的「获得总学分」，请重新复制这一行，未改动本机记录。');
  const next=K.cleanSecond({...db.secondClass,...p,...(hasProgress?{updated:Date.now()}:{}),...(hasTranscript?{transcript:{total:t,updated:Date.now()}}:{})});
  previewSecondImport(next,hasProgress,hasTranscript);return;
 }
 if(form.id==='secondClassForm'){
  const values={};
  for(const [id] of K.secondCategories){
   if(String(v[id]??'').trim()==='')continue;
   const value=K.number(v[id]);
   if(value===null)return error('请填写有效非负学分，最多两位小数。');
   values[id]=value;
  }
  const d=toReal();d.secondClass=K.cleanSecond({values,updated:Date.now(),transcript:db.secondClass.transcript});
  if(write(d,'第二课堂学分已保存')){haptic('confirm');if(hasData(d))go('progress');}return;
 }
 if(form.id==='paste'){
  const set=K.parse(v.text,v.kind);
  if(!K.size(set))return error('没有识别到有效行，请检查表头、分隔符和数字。');
  preview({set,notes:[set.skipped?'跳过 '+set.skipped+' 行无法识别的记录':'',set.uncertain?set.uncertain+' 条记录需核对':''].filter(Boolean)});return;
 }
 if(form.id==='termForm'){
  if(K.weekday(v.start)!==1)return error('第一周开始日期应为星期一。');
  write({...db,start:v.start,term:v.term},'教学周已更新');return;
 }
 if(form.id==='edit'){
  const d=toReal(),k=v.kind,idx=+v.idx;
  // 每个学期的教学周都固定为 1–18 周循环，手动录入不允许超过第 18 周。
  if(k==='courses'){const w=K.weekList(v.weeks);if(!w.length||w.at(-1)>18)return error('周次只保留 1–18 周，例如 1-16 或 1-16单。');}
  const item=K.clean(k,{...d[k][idx],...v,ignore:!!v.ignore,items:d[k][idx]?.items});
  if(!item)return error(k==='courses'?'请检查第 1–12 节和第 1–18 周的范围。':'请检查名称和学分，学分最多保留两位小数。');
  if(d[k].some((x,j)=>idx!==j&&K.unique(k,x)===K.unique(k,item)))return error('已有相同记录，请打开原记录编辑。');
  if(idx>=0)d[k][idx]=item;else d[k].push(item);
  if(k==='plans')d.combine=!!v.combine;
  update(d,k,'本人修改');if(write(d,'已保存到本机'))haptic('confirm');
 }
});
let touch;
document.addEventListener('touchstart',ev=>{touch=ev.target.closest?.('.weekgrid')?ev.touches[0]:null;},{passive:true});
document.addEventListener('touchend',ev=>{if(touch){const t=ev.changedTouches[0],dx=t.clientX-touch.clientX;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(t.clientY-touch.clientY)*2)action(dx<0?'next':'prev');touch=null;}},{passive:true});
window.portalHelp=()=>networkHelp();
window.localBack=()=>{if(dialog.open){dialog.close();return true;}if(page!=='home'){go('home');return true;}return false;};
window.__kebanUpdate=applyUpdate;
let lastToday=K.today(),lastAuto=0;
function autoSync(){
 if(!native||locked||storageError||temporary||!hasAcademicData(db)||!db.autoSync)return;
 if(Date.now()-lastAuto<600000)return;
 lastAuto=Date.now();
 cmd(db.webVPN?'auto-web':'auto-direct');
}
// 切回前台由原生 onResume 兜底触发，不单独依赖 WebView 的 visibilitychange。
window.__kebanResume=()=>autoSync();
window.addEventListener?.('online',()=>checkUpdate(false));
function refresh(){
 if(!hasData(db)||dialog.open||document.hidden)return;
 const today=K.today(),changed=today!==lastToday;
 if(changed){
  const oldWeek=db.start?K.week(lastToday,db.start):1;
  if(viewWeek===oldWeek||!db.start)viewWeek=todayWeek();
  chosen=lastToday=today;
 }
 if(page==='home'||(changed&&page==='table'))render(false);
}
setInterval(refresh,60000);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)return;
 refresh();
 if(native)autoSync();
});
dialog.addEventListener?.('close',()=>{if(!dialog.open){pending=pendingSecond=null;dialog.innerHTML='';}});
if(!native)window.addEventListener?.('pagehide',()=>{
 previous=pending=pendingSecond=null;db=newData();kw=filter=courseKw='';page='home';
 dialog.close();dialog.innerHTML='';$('#bar').innerHTML='';$('#flash').textContent='';render(false);
});
render(false);
autoSync();
})();

