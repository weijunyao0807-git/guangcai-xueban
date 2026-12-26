/* Calculation and import rules shared by the offline viewer and Android. */
function createKebanCore() {
  'use strict';
  const days = '一二三四五六日';
  const trim = x => String(x ?? '').normalize('NFKC').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').trim();
  const key = x => trim(x).replace(/\s+/g,'').toLowerCase();
  const round = x => Math.round((x+Number.EPSILON)*100)/100;
  const add = items => round(items.reduce((n,x) => n+Math.round(x*100),0)/100);
  function number(x, max=600) {
    const s=trim(x).replace(/\s*学分$/,'');
    return /^(?:\d{1,3})(?:\.\d{1,2})?$/.test(s) && +s<=max ? +s : null;
  }
  // 第二课堂是独立毕业要求；不能将超额分类学分抵扣其他分类。
  const secondCategories=Object.freeze([
    ['thought','思想引领',2],['innovation','创新创业',2],['volunteer','志愿公益',1],
    ['practice','实践实习',1.5],['arts','文体艺术',1.5],['skills','技能培训',1],['elite','菁英成长',1]
  ].map(Object.freeze));
  const secondStamp=x=>Number.isSafeInteger(x)&&x>0?x:null;
  function cleanSecond(data){
    const values={},expectations={};
    if(data&&typeof data==='object'&&!Array.isArray(data)){
      for(const [id] of secondCategories){
        const value=number(data.values?.[id]);
        if(value!==null)values[id]=value;
        const current=number(data.officialProgress?.expectations?.[id]?.current);
        const total=number(data.officialProgress?.expectations?.[id]?.total);
        if(current!==null&&total!==null)expectations[id]={current,total};
      }
    }
    const out={values,updated:Object.keys(values).length?secondStamp(data?.updated):null};
    // Only retain copied-page provenance if all seven exact categories and fields passed validation.
    if(Object.keys(values).length===secondCategories.length&&Object.keys(expectations).length===secondCategories.length)
      out.officialProgress={expectations};
    const total=number(data?.transcript?.total);
    if(total!==null)out.transcript={total,updated:secondStamp(data?.transcript?.updated)};
    return out;
  }
  function hasSecondData(data){
    const record=cleanSecond(data);
    return Object.keys(record.values).length>0||record.transcript!=null;
  }
  // Access to the school's current second-class portal is HTTP only. Read text explicitly
  // copied by the user, never fetch the site or obtain account/cookie/session data.
  function secondText(text){
    if(typeof text!=='string'||text.length>120000)return null;
    return text.normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/\r\n?/g,'\n');
  }
  function parseSecondProgress(text){
    const body=secondText(text);
    if(!body)return null;
    const labels=secondCategories.map(x=>x[1]).join('|');
    // Categories are exact display names (not approximate matches or inferred activity titles).
    const marker=new RegExp('(^|[\\s/|;；、:])('+labels+')(?=$|[\\s/|;；、:]|已获)','gm');
    const cards=[...body.matchAll(marker)];
    const values={},expectations={},seen=new Set();
    function tags(block,label){
      // Accept the observed card text with spaces, line breaks, slashes, or a colon.
      return [...block.matchAll(new RegExp('(?:^|[\\s/|;；、])'+label+'(?=\\s|:|[-+0-9])\\s*:?\\s*([^\\s/|;；、]+)','g'))];
    }
    function amount(matches){return matches.length===1?number(matches[0][1]):null;}
    for(let i=0;i<cards.length;i++){
      const c=cards[i],id=secondCategories.find(x=>x[1]===c[2])[0];
      const block=body.slice(c.index+c[0].length,cards[i+1]?.index??body.length);
      const e=tags(block,'已获'),cur=tags(block,'当前预期'),all=tags(block,'总预期');
      // The portal's "优先提升" recommendation repeats a category outside its
      // actual card. Ignore such headings only if no exact score-field label exists.
      if(!e.length&&!cur.length&&!all.length)continue;
      const earned=amount(e),current=amount(cur),total=amount(all);
      if(seen.has(id)||earned===null||current===null||total===null)return null;
      seen.add(id);values[id]=earned;expectations[id]={current,total};
    }
    if(seen.size!==secondCategories.length)return null;
    return {values,officialProgress:{expectations}};
  }
  function parseSecondTranscript(text){
    const body=secondText(text);
    if(!body)return null;
    const hits=[...body.matchAll(/(?:^|[\s:|/])获得总学分\s*:?\s*([^\s/|;；、<>]+)/g)];
    return hits.length===1?number(hits[0][1]):null;
  }
  function secondStats(data,planNeed){
    const {values,updated,officialProgress,transcript}=cleanSecond(data);
    const need=number(planNeed)??10;
    const standard=need===10;
    const rows=secondCategories.map(([id,name,target])=>{
      const done=values[id]??null,expectation=officialProgress?.expectations[id];
      return {id,name,need:standard?target:null,done,gap:standard&&done!==null?Math.max(0,round(target-done)):null,
        expectedCurrent:expectation?.current??null,expectedTotal:expectation?.total??null};
    });
    const known=rows.filter(r=>r.done!==null).length;
    const total=known?add(rows.filter(r=>r.done!==null).map(r=>r.done)):null;
    const credited=standard&&known?add(rows.filter(r=>r.done!==null).map(r=>Math.min(r.need,r.done))):null;
    const gap=standard&&known===rows.length?add(rows.map(r=>r.gap)):null;
    return {rows,need,standard,known,total,credited,gap,updated,progressCopied:!!officialProgress,
      transcriptTotal:transcript?.total??null,transcriptUpdated:transcript?.updated??null};
  }
  const today = () => new Date(Date.now()+28800000).toISOString().slice(0,10);
  const offset = (iso,n) => new Date(Date.parse(iso+'T00:00:00Z')+86400000*n).toISOString().slice(0,10);
  const weekday = iso => (new Date(iso+'T00:00:00Z').getUTCDay()+6)%7+1;
  const week = (iso,start) => Math.floor((Date.parse(iso)-Date.parse(start))/604800000)+1;
  const monday = iso => offset(iso,1-weekday(iso));
  const shortDate = iso => iso.slice(5).split('-').map(Number).join('月')+'日';
  function dayNo(v){
    const s=key(v).replace(/^(星期|礼拜|周)/,'').replace('天','日');
    if (/^[1-7]$/.test(s)) return +s;
    if (/^[一二三四五六日]/.test(s)) return days.indexOf(s[0])+1;
    return 0;
  }
  const sectionNames=['','一','二','三','四','五','六','七','八','九','十','十一','十二'];
  function sections(input){
    let raw=key(input).replace(/[【】\[\]第节次()]/g,'').replace(/[~至到—–－﹣−]/g,'-').replace(/[、;，]/g,',');
    // Some schedules concatenate Chinese ordinals, e.g. 第九十十一节.
    if(/^[一二三四五六七八九十]+$/.test(raw)){
      const one=sectionNames.indexOf(raw);
      if(one>0)return [one,one];
      for(let a=1;a<=12;a++){
        let joined=sectionNames[a];
        for(let b=a+1;b<=12;b++)if((joined+=sectionNames[b])===raw)return [a,b];
      }
      return null;
    }
    raw=raw.replace(/[一二三四五六七八九十]+/g,t=>String(sectionNames.indexOf(t)));
    if(!/^\d{1,2}([,-]\d{1,2})*$/.test(raw))return null;
    const n=raw.split(/[,-]/).map(Number);
    if(n[0]<1||n.at(-1)>12||n[0]>n.at(-1))return null;
    if((raw.includes(',')||n.length>2)&&n.some((x,i)=>x!==n[0]+i))return null;
    return [n[0],n.at(-1)];
  }
  function weekList(x) {
    let s=key(x).replace(/[周第(){}【】\[\]次]/g,'').replace(/[~至到—–－﹣−]/g,'-').replace(/[、;，]/g,',');
    if (!s) return [];
    const only=s.match(/^([单双])(.+)$/);
    if(only)s=only[2]+only[1];
    const set=new Set();
    for(const item of s.split(',')){
      const m=item.match(/^(\d{1,2})(?:-(\d{1,2}))?([单双])?$/);
      if(!m)return [];
      const a=+m[1],b=+(m[2]||m[1]);
      if (a<1||b>30||a>b) return [];
      for(let i=a;i<=b;i++) if(!m[3]||(i%2===1)===(m[3]==='单')) set.add(i);
    }
    return [...set].sort((a,b)=>a-b);
  }
  const during = (c,w) => weekList(c.weeks).includes(w);
  function groupId(g) { return g.code?'#'+key(g.code):'~'+key(g.name); }
  function status(score) {
    const s=key(score);
    const n=number(s,100);
    if(n!==null) return n>=60?'pass':'fail';
    if (/^(通过|合格|及格|优秀?|良好?|中等?|达标|免修|认定通过|p|a[+-]?|b[+-]?|c[+-]?)$/.test(s))return 'pass';
    if (/^(不及格|不合格|不通过|未通过|缺考|旷考|未达标|作弊|f)$/.test(s))return 'fail';
    return 'pending';
  }
  const totalName = name => /^(?:全校|总计|合计|总学分|毕业总学分|总要求|全部|学分总计|毕业学分|毕业要求|毕业最低学分|毕业要求总学分|最低毕业学分|总学分要求|应修总学分)$/.test(key(name));
  const extraColumns={
    exams:['课程名称','考试时间','考场所在校区','考场','课程编号'],
    certs:['考级课程(等级)','分数总成绩','等级总成绩','考级时间','笔试分数','机试分数','笔试等级','机试等级'],
    alerts:['预警名称','预警学期','处理结果','预警条件','提示信息','实际值'],
    recognition:['已修课程','替换课程','审核状态','申请日期'],
    replacement:['申请课程名称','替换课程名称','审核状态','审核时间','替代类别'],
    notices:['标题','类别','发送时间'],messages:['标题','类别','发送时间']
  };
  function supplements(raw){
    const safe={};
    for(const [k,cols] of Object.entries(extraColumns)){
      if(!Array.isArray(raw?.[k]))continue;
      // A malformed response is not evidence that the school returned an empty list.
      if(raw[k].length>500||raw[k].some(x=>!Array.isArray(x)||x.length!==cols.length||!trim(x[0])))continue;
      safe[k]=raw[k].map(x=>x.map(v=>trim(v).replace(/\d{10,}/g,'••••').slice(0,100)));
    }
    return safe;
  }
  function approvedMetrics(raw){
    const out={};
    const gpa=v=>/^\d(?:\.\d{1,6})?$/.test(trim(v))&&+v<=5;
    if(gpa(raw?.gpa))out.gpa=+raw.gpa;
    if(gpa(raw?.minor))out.minor=+raw.minor;
    for(const [r,n] of [['rank','size'],['classRank','classSize']]){
      if(/^[1-9]\d{0,5}$/.test(trim(raw?.[r]))&&/^[1-9]\d{0,5}$/.test(trim(raw?.[n]))&&+raw[r]<=+raw[n]){
        out[r]=+raw[r];out[n]=+raw[n];
      }
    }
    const date=trim(raw?.date);
    if((out.rank||out.classRank)&&/^20\d\d-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&offset(date,0)===date)out.date=date;
    return out;
  }
  function parseMetrics(text){
    const body=key(text);
    const start=body.indexOf('主修课程平均学分绩点');
    if(start<0)return {};
    const summary=body.slice(start,start+300).split('课程编号')[0];
    const grade=summary.match(/主修课程平均学分绩点:?(?:为)?(\d+(?:\.\d+)?)/);
    const minor=summary.match(/辅修课程平均学分绩点:?(?:为)?(\d+(?:\.\d+)?)/);
    const major=summary.match(/在(?:本)?专业(\d+)名学生中排名:?第?(\d+)/);
    const group=summary.match(/在(?:本)?班(?:级)?(\d+)名学生中排名:?第?(\d+)/);
    const date=summary.match(/排名时间:?(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    return approvedMetrics({gpa:grade?.[1],minor:minor?.[1],rank:major?.[2],size:major?.[1],
      classRank:group?.[2],classSize:group?.[1],date:date?date[1]+'-'+date[2].padStart(2,'0')+'-'+date[3].padStart(2,'0'):''});
  }
  function pointOf(g){
    const stated=number(g.point,5);
    if(stated!=null)return stated;
    const score=number(g.score,100);
    if(score!=null)return score<60?0:round((score-50)/10);
    return new Map([['优秀',4.5],['良好',3.5],['中等',2.5],['及格',1.5],['不及格',0]]).get(key(g.score))??null;
  }
  const isMinor=x=>x?.minor===true||/辅修/.test(key(x?.type)+'|'+key(x?.nature)+'|'+key(x?.elective));
  function performance(grades){
    const rows=grades.filter(g=>!g.ignore&&!isMinor(g)&&g.credit>0);
    const seen=new Set();let points=0,credits=0,scores=0,scoreCredits=0,unknown=0,repeat=false;
    for(const g of rows){
      const point=pointOf(g),n=number(g.score,100),id=groupId(g);
      if(seen.has(id))repeat=true;
      seen.add(id);
      if(n!=null){scores+=g.credit*n;scoreCredits+=g.credit;}
      if(point==null){unknown++;continue;}
      points+=g.credit*point;credits+=g.credit;
    }
    return {gpa:credits&&!repeat&&!unknown?round(points/credits):null,mean:scoreCredits?round(scores/scoreCredits):null,
      unknown,repeat,count:rows.length,passed:rows.filter(g=>status(g.score)==='pass').length,weight:round(credits)};
  }
  function termCode(value){
    const s=key(value).replace(/[—–~至]/g,'-');
    const m=s.match(/^(\d{4})-(\d{4})(?:学年|学年度)?-?第?([12一二])(?:学期)?$/);
    return m&&+m[2]===+m[1]+1?m[1]+'-'+m[2]+'-'+(/[1一]/.test(m[3])?'1':'2'):'';
  }
  function timePair(value){
    const m=trim(value).match(/(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)\s*(?:-|—|–|~|至)\s*([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
    if(!m)return '';
    const a=m[1].padStart(2,'0')+':'+m[2],b=m[3].padStart(2,'0')+':'+m[4];
    return a<b?a+'-'+b:'';
  }
  // A course may have several weekly meetings. Use its code, or an unambiguous full name.
  function semester(db,modules){
    const byName=new Map(),byCode=new Map(),records=new Map(),unknown=[];
    const grades=(db.grades||[]).filter(g=>!g.ignore),courses=db.courses||[];
    const sameTerm=x=>!!key(db.term)&&(termCode(x)||key(x))===(termCode(db.term)||key(db.term));
    const addTo=(map,k,x)=>{if(k){if(!map.has(k))map.set(k,[]);map.get(k).push(x);}};
    function index(item,m=null){
      const ref={item,m};addTo(byName,key(item.name),ref);addTo(byCode,key(item.code),ref);
    }
    for(const m of modules){
      m.current=[];
      for(const a of m.items||[])index(a,m);
    }
    for(const g of grades)index(g);
    for(const c of courses)index(c);
    function attach(x,slot){
      const name=key(x.name),same=byName.get(name)||[];
      const ids=[...new Set(same.map(r=>key(r.item.code)).filter(Boolean))];
      const code=key(x.code)||(ids.length===1?ids[0]:'');
      const id=code?'#'+code:'~'+name;
      if(!records.has(id))records.set(id,{name:x.name,code,id,same,ambiguous:!code&&ids.length>1,slots:[],grades:[]});
      records.get(id)[slot].push(x);
    }
    courses.forEach(x=>attach(x,'slots'));
    grades.filter(g=>sameTerm(g.term)).forEach(g=>attach(g,'grades'));
    const list=[...records.values()];
    for(const r of list){
      const candidates=r.code?(byCode.get(r.code)||[]):r.same;
      const exact=candidates.filter(x=>x.m);
      const plans=exact.length?exact:r.same.filter(x=>x.m&&!key(x.item.code));
      const moduleNames=new Set([...r.grades,...r.slots].map(x=>key(x.type)).filter(Boolean));
      const byType=modules.filter(m=>moduleNames.has(key(m.name)));
      let targets=plans.length?[...new Set(plans.map(x=>x.m))]:byType;
      const items=plans.map(x=>x.item),rows=[...r.grades,...r.slots];
      const credits=[...new Set([...items,...rows].map(a=>number(a.credit,100)).filter(n=>n!=null))];
      const states=new Set(r.grades.map(x=>status(x.score)));
      const acquired=items.filter(x=>x.acquired>0);
      const prior=grades.some(g=>!sameTerm(g.term)&&status(g.score)==='pass'&&
        (r.code&&g.code?key(g.code)===r.code:key(g.name)===key(r.name)));
      // 辅修课程不参与主修培养方案的分类和在修统计；无论是否同代码同名都统一处理。
      r.minor=r.grades.some(isMinor)||r.slots.some(isMinor);
      if(r.minor){
        r.reason='辅修课程';
        targets=[];
      }else if(r.ambiguous||targets.length!==1||credits.length>1||states.size>1||acquired.length>1||
         (r.code&&!exact.length&&r.same.some(x=>x.m&&x.item.code&&key(x.item.code)!==r.code))||
         (r.code&&new Set(rows.map(x=>key(x.name))).size>1)){
        r.reason=r.ambiguous||targets.length>1?'同名或跨分类':credits.length>1?'学分不一致':states.size>1?'多条成绩需确认':!targets.length?'未匹配培养方案':'课程信息需核对';
        targets=[];
      }
      r.credit=credits.length===1?credits[0]:null;
      r.items=items;
      r.state=states.has('fail')?'未通过':states.has('pass')?
        (prior?'曾修读通过':acquired.length?'本学期已获':'已通过，待认定'):
        (acquired.length||prior?'已有通过记录':r.slots.length?'在修':'成绩待定');
      if(targets.length){
        r.category=targets[0].name;
        if(r.state==='本学期已获')r.earned=acquired[0].acquired;
        targets[0].current.push(r);
      }else unknown.push(r);
      delete r.same;
    }
    function summary(rows){
      const taking=rows.filter(x=>x.state==='在修');
      return {credited:add(rows.map(x=>x.earned||0)),taking:taking.length,
        studying:add(taking.map(x=>x.credit??0)),missing:taking.filter(x=>x.credit==null).length};
    }
    for(const m of modules)m.thisTerm=summary(m.current);
    return {list,unknown,...summary(list.filter(r=>r.category)),taking:list.filter(r=>r.state==='在修').length};
  }
  // Course colors never depend on the DOM order, the selected week or the class name.
  function courseKind(record){
    if(record?.minor)return 'minor';
    const labels=[record?.category,...(record?.category?record.items||[]:[]).map(x=>x.nature),
      ...(record?.slots||[]).map(x=>x.type),...(record?.grades||[]).flatMap(x=>[x.type,x.nature])]
      .filter(Boolean).map(key);
    if(labels.some(x=>/辅修/.test(x)))return 'minor';
    if(labels.some(x=>/实践|实训|实验|实习|见习|课程设计/.test(x)))return 'practice';
    const required=labels.some(x=>/必修|必选/.test(x));
    const elective=labels.some(x=>/选修|任选|限选|公选|通选|专选/.test(x));
    return required===elective?'unknown':required?'required':'elective';
  }
  function pendingNames(value){
    if(!Array.isArray(value))return [];
    return [...new Set(value.slice(0,80).map(trim).filter(n=>n&&n.length<=96&&!/[\r\n@<>]|\d{9,}|姓名|学号|身份证|电话|密码|https?:/i.test(n)))];
  }
  // Ignore changes in room, day or teacher. Flag lost sessions, weeks or periods for review.
  function scheduleLoss(previous,incoming){
    function coverage(rows){
      const byName=new Map();
      for(const c of rows){
        const id=key(c.name),periods=weekList(c.weeks).length*(c.last-c.first+1);
        byName.set(id,(byName.get(id)||0)+periods);
      }
      return byName;
    }
    const before=coverage(previous),after=coverage(incoming);
    return [...before].filter(([name,hours])=>(after.get(name)||0)<hours).map(([id])=>previous.find(c=>key(c.name)===id).name);
  }
  function stats(db){
    const groups = new Map();
    const repeated=new Set(), conflicts=new Set(), names=new Map();
    const eligible=db.grades.filter(x=>!x.ignore&&!isMinor(x));
    for(const g of eligible){
      const k=groupId(g),n=key(g.name);
      if(!names.has(n))names.set(n,new Set());
      names.get(n).add(k);
      if(status(g.score)!=='pass')continue;
      const other=groups.get(k);
      if(other){
        repeated.add(k);
        if((other.credit!==g.credit||other.type!==g.type||key(other.name)!==n))conflicts.add(k);
        continue;
      }
      groups.set(k,g);
    }
    for(const [n,ids] of names)if(ids.size>1&&ids.has('~'+n))conflicts.add('~'+n);
    const counted=[...groups].filter(([k])=>!conflicts.has(k)).map(([,g])=>g);
    const earned=add(counted.map(x=>x.credit));
    const modules=db.plans.filter(x=>!totalName(x.name)).map(p=>{
      const rows=counted.filter(g=>key(g.type)===key(p.name));
      const done=p.done??add(rows.map(x=>x.credit));
      return {...p,official:p.done!=null,done,remaining:Math.max(0,round(p.need-done)),rows};
    });
    const total=db.plans.find(x=>totalName(x.name));
    // 学校培养方案通识必修可能含体育，但进度页体育另列。只有独立总量恰好证明包含关系时，
    // 才将体育要求从通识必修中分离；原教务数据和成绩归类不变。
    if(db.combine&&total?.need!=null&&modules.every(m=>m.official)){
      const categoryKey=n=>key(n).replace(/[()（）\[\]【】]/g,'');
      const general=modules.filter(m=>categoryKey(m.name)==='通识课必修');
      const sports=modules.filter(m=>/^(体育课必修|体育必修|体育类必修|体育选项课必修|体育选项必修)$/.test(categoryKey(m.name)));
      if(general.length===1&&sports.length===1){
        const g=general[0],p=sports[0];
        const over=round(add(modules.map(m=>m.need))-total.need);
        if(over===p.need&&g.need>p.need&&add(modules.map(m=>m.done))===total.done){
          g.curriculumNeed=g.need;g.separateSportNeed=p.need;
          g.need=round(g.need-p.need);g.remaining=Math.max(0,round(g.need-g.done));
        }
      }
    }
    const allOfficial=modules.length>0&&modules.every(m=>m.official);
    // Modules can overlap. Only a declared total is an overall graduation target.
    const composed=!!db.combine&&modules.length>0;
    const need=total?.need??(composed?add(modules.map(m=>m.need)):null);
    const official=total?.done!=null||((!total||total.done==null)&&composed&&allOfficial);
    const mapped=add(modules.map(m=>m.done));
    const done=total?.done??(composed?mapped:earned);
    const known=official||db.grades.length>0||composed;
    const gap=need==null||!known?null:Math.max(0,round(need-done));
    const byModule=composed?add(modules.map(m=>m.remaining)):null;
    const percent=need>0?Math.min(100,Math.floor(done*10000/Math.round(need*100)*10+1e-7)/10):0;
    const unmapped=counted.filter(g=>!modules.some(m=>key(m.name)===key(g.type)));
    const current=semester(db,modules);
    return {earned,counted,conflicts,repeated,modules,total,done,need,gap,percent,official,composed,unmapped,byModule,known,current,
      pending:eligible.filter(x=>status(x.score)==='pending'),failed:eligible.filter(x=>status(x.score)==='fail'&&!groups.has(groupId(x)))};
  }
  function clean(kind, item){
    if(!item||typeof item!=='object')return null;
    const name=trim(item.name);
    if(!name||name.length>96||/^(序号|课程名称|合计学时|课程|小计|课程名|共\d+条)$/.test(name))return null;
    if(kind==='plans'){
      const need=number(item.need),done=trim(item.done)===''?null:number(item.done);
      if(need===null||need<=0||(trim(item.done)!==''&&done===null))return null;
      const items=[];
      for(const a of Array.isArray(item.items)?item.items.slice(0,1200):[]){
        if(!a||!trim(a.name)||number(a.credit)===null)continue;
        items.push({name:trim(a.name).slice(0,96),code:trim(a.code).slice(0,40),sub:trim(a.sub).slice(0,50),nature:trim(a.nature).slice(0,36),credit:number(a.credit),acquired:number(a.acquired),quota:number(a.quota),semester:trim(a.semester).slice(0,30)});
      }
      return {name:totalName(name)?'总学分':name,need,done,items};
    }
    if(kind==='grades'){
      const credit=number(item.credit,100),score=trim(item.score);
      if(credit===null||!score||score.length>22||/^(合计|平均|总计|总学分)/.test(name))return null;
      const detail={};
      for(const k of ['usual','experiment','finalExam','hours','method','nature','assessment','flag','elective']){
        if(trim(item[k]))detail[k]=trim(item[k]).slice(0,44);
      }
      const row={...detail,name,code:trim(item.code).slice(0,48),type:trim(item.type).slice(0,36)||'未分类',credit,score,
        term:trim(item.term).slice(0,34),point:number(item.point,10),ignore:item.ignore===true};
      if(item.minor===true||/辅修/.test(key(item.type)+'|'+key(item.nature)+'|'+key(item.elective)))row.minor=true;
      return row;
    }
    if(kind==='courses'){
      const day=dayNo(item.day),range=sections(item.period||[item.first,item.last].join('-'));
      let weeks=key(trim(item.weeks).replace(/(周\)?)\s+(?=第?\d{1,2}[-,])/g,'$1,')).replace(/\(周\)/g,'').replace(/周/g,'');
      if(!day||!range||!weekList(weeks).length)return null;
      const result={name,day,first:range[0],last:range[1],weeks,place:trim(item.place).slice(0,70),teacher:trim(item.teacher).slice(0,50)};
      const slot=timePair(item.slot),credit=number(item.credit,100);
      if(slot)result.slot=slot;
      if(credit!=null)result.credit=credit;
      if(trim(item.code))result.code=trim(item.code).slice(0,48);
      if(trim(item.type))result.type=trim(item.type).slice(0,36);
      if(item.minor===true||/辅修/.test(key(item.type)+'|'+key(item.nature)))result.minor=true;
      return result;
    }
    return null;
  }
  const unique = (kind,x) => kind==='grades'? [groupId(x),key(x.term)].join('|'):
    kind==='courses'?[key(x.name),key(x.code),x.day,x.first,x.last,weekList(x.weeks).join(',')].join('|'):key(x.name);
  function empty(){return {courses:[],grades:[],plans:[],skipped:0,uncertain:0};}
  const kinds=['courses','grades','plans'];
  const size = p => kinds.reduce((n,k)=>n+p[k].length,0);
  function join(dest,src){
    for(const k of kinds)for(const raw of src[k]||[]){
      const row=clean(k,raw);
      if(!row){dest.skipped++;continue;}
      const old=dest[k].find(x=>unique(k,x)===unique(k,row));
      if(!old)dest[k].push(row);
      else if(JSON.stringify(row)!==JSON.stringify(old)){
        // Never silently choose between conflicting results within one import.
        dest.uncertain++;
        if((k==='grades'||k==='courses') && !dest[k].some(x=>JSON.stringify(x)===JSON.stringify(row)))dest[k].push(row);
      }
    }
    dest.skipped+=Number(src.skipped)||0;
    dest.uncertain+=Number(src.uncertain)||0;
    return dest;
  }
  const fields={
    name:/^(课程名称|课程名|教学课程|课程|科目|科目名称|课程名称\(中文\)|中文课程名称)$/,
    type:/^(类别|课程所属模块|课程属性|课程性质|课程类别|课程分类|课程类型|学分类别|课程模块|学分类型|课程种类|课程归属|所属模块|模块|模块名称|课程组|课程组名称|课程类别名称|分类|课程性质名称|课程大类|课程模块名称|培养方案类别|要求类别|项目|项目名称|修读类别)$/,
    code:/^(课程代码|课程编号|课程号|课程编码|课程id|课程代号|科目代码)$/,
    score:/^(成绩|课程成绩|总成绩|最终成绩|总评|总评成绩|百分制成绩|分数|成绩名称|考试成绩|成绩记载|考核成绩|成绩\(分\)|认定成绩|修读状态|通过情况)$/,
    point:/^(绩点|课程绩点|成绩绩点)$/,
    usual:/^平时成绩$/,experiment:/^实验成绩$/,finalExam:/^期末成绩$/,hours:/^总学时$/,method:/^考核方式$/,
    nature:/^课程性质$/,assessment:/^考试性质$/,flag:/^成绩标识$/,elective:/^通选课分类$/,
    credit:/^(学分|课程学分|学分数|学分值|课程学分数)$/,
    term:/^(开课学期|学期|修读学期|学年学期|考试学期|上课学期)$/,
    day:/^(星期|星期几|周几|上课星期|周|上课日|星期名称)$/,
    period:/^(节次|上课节次|节数|时间节次|上课节数|第几节|节)$/,
    first:/^(起始节|开始节|开始节次|起始节次)$/,last:/^(结束节|终止节|结束节次)$/,
    weeks:/^(周次|周数|上课周次|教学周|教学周次|上课周|周次\(周\))$/,
    time:/^(上课时间|时间|时间地点|上课时间地点|上课时间及地点|上课时间\/地点)$/,
    place:/^(教室|上课地点|地点|上课教室|场地|教室名称|上课场地)$/,
    teacher:/^(教师|老师|教师姓名|任课老师|任课教师|主讲教师|授课教师|上课教师|授课老师|任课教师姓名)$/,
    need:/^(最低要求学分|最低学分|最低应修学分|应修学分|应修|应获学分|要求学分|学分要求|要求最低学分|需修学分|计划学分|要求|额定学分|规定学分|毕业要求学分|要求修读学分|应修总学分|应修学分数|要求总学分|应修读学分|毕业学分要求|毕业要求|总要求|毕业最低学分|要求学分数)$/,
    done:/^(已修|已获|通过学分|已修学分|获得学分|已获学分|实修学分|已获得学分|已修读学分|完成学分|已完成学分|已通过学分|已得学分|已修总学分|已获总学分|修得学分|已修学分数|已取得学分|已获学分数|取得学分|已修读|实得学分|已取得)$/,
  };
  function header(cells) {
    const idx={};
    cells.forEach((v,i)=>{
      const txt=key(v).replace(/[:*]/g,'');
      for (const f in fields) if(fields[f].test(txt)&&idx[f]===undefined)idx[f]=i;
    });
    if(idx.need!=null && (idx.type!=null||idx.name!=null||idx.done!=null))return {idx,kind:'plans'};
    if(idx.name!=null&&idx.score!=null&&idx.credit!=null)return {idx,kind:'grades'};
    if(idx.name!=null && (idx.time!=null||idx.day!=null&&(idx.period!=null||idx.first!=null)))return {idx,kind:'courses'};
    return null;
  }
  function parseSlot(text) {
    // Retain line boundaries so a room ending in a number cannot become the first week.
    const s=trim(text).slice(0,4096).replace(/[~至到—–－﹣−]/g,'-').replace(/[、，]/g,',')
      .replace(/([0-9一二三四五六七八九十])\s*([,-])\s*(?=[0-9一二三四五六七八九十])/g,'$1$2')
      .replace(/\s*-\s*第/g,'-').replace(/【/g,'[').replace(/】/g,']');
    const day=s.match(/(?:星期|周|礼拜)\s*([1-7一二三四五六七日天])(?![\d,-])/);
    const m=s.match(/(?:^|[^\d])(?:第\s*)?([0-9一二三四五六七八九十]{1,6}(?:[,-][0-9一二三四五六七八九十]{1,3})*)\s*[\])]?节/)||
      s.match(/\[(\d{1,2}(?:[-,]\d{1,2})+)\](?!\s*\(?[单双]?周)/);
    const period=m?.[1];
    const groups=[];
    // Parse every segment with its own odd/even qualifier. Neither a date nor a classroom
    // number is a week. Handle the school's 1,13-16(周), 1-6(单周) and 第8周(双) forms.
    for(const match of s.matchAll(/(?:^|[^\d])(?:第\s*)?(\d{1,2}(?:[-,]\d{1,2})*)\s*[\])}]?\s*[(\[{]?\s*([单双])?\s*\)?\s*\(?周(?![一二三四五六日天])(?:\s*\))?(?:\s*\(?([单双])(?:周)?\)?)?/g)){
      const [,numbers,a,b]=match;
      const value=numbers+(a||b||'');
      if(weekList(value).length&&!groups.includes(value))groups.push(value);
    }
    if(!groups.length){
      const field=s.match(/(?:周次|周数|上课周)\s*:\s*(\d{1,2}(?:[-,]\d{1,2})*(?:\(?[单双]\)?)?)/);
      if(field&&weekList(field[1]).length)groups.push(field[1]);
    }
    return {day:day?.[1],period,weeks:groups.join(',')};
  }
  function rows(input,defaultKind){
    const result=empty();let info=null;
    const presets={courses:['name','day','period','weeks','place','teacher'],grades:['name','credit','score','type','term','code','point'],plans:['type','need','done']};
    for (const original of input) {
      const cells=original.map(trim);
      if(!cells.some(Boolean))continue;
      const head=header(cells);
      if(head){info=head;continue;}
      if(!info&&defaultKind&&presets[defaultKind]){
        info={kind:defaultKind,idx:Object.fromEntries(presets[defaultKind].map((k,i)=>[k,i]))};
      }
      if(!info)continue;
      const {idx,kind}=info;
      const x=Object.fromEntries(Object.entries(idx).map(([k,i])=>[k,cells[i]||'']));
      if(kind==='plans')x.name=x.type||x.name||(idx.type==null&&idx.name==null&&input.length===2?'总学分':'');
      if(kind==='grades'&&/^(必修|选修)$/.test(x.type)){
        const names=input.find(a=>header(a)?.kind==='grades')||[];
        const j=names.findIndex(s=>key(s)==='课程性质');
        if(j!==-1&&j!==idx.type&&cells[j])x.type=cells[j]+x.type;
      }
      if(kind==='courses'&&x.time){
        const t=parseSlot(x.time);
        for(const k of ['day','period','weeks'])if(!x[k])x[k]=t[k];
        if((x.time.match(/(?:星期|周|礼拜)[一二三四五六日天]/g)||[]).length>1){result.skipped++;continue;}
      }
      const row=clean(kind,x);
      if(row)result[kind].push(row);
      else if(!/^(?:注[:：]|备注|说明|共计|共\s*\d+\s*条)/.test(cells.join('')))result.skipped++;
    }
    return join(empty(),result);
  }
  function csvLine(line,sep){
    const out=[];let s='',quote=false;
    for(let i=0;i<line.length;i++){
      if(line[i]==='"'){
        if(quote&&line[i+1]==='"'){s+='"';i++;}else quote=!quote;
      }else if(!quote&&line[i]===sep){out.push(s);s='';}else s+=line[i];
    }
    out.push(s);return out;
  }
  function parse(text,defaultKind){
    const all=String(text).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n').filter(x=>x.trim());
    if(!all.length)return empty();
    const sep=['\t','|',';','，',','].find(c=>all[0].includes(c));
    return rows(all.map(x=>sep?csvLine(x,sep):x.trim().split(/\s+/)),defaultKind);
  }
  // A verified target total is not proof that all earned-credit rows were read.
  // Do not silently discard a previously recognized credit or course item.
  function progressLoss(previous,next){
    const norm=n=>key(n).replace(/[()（）\[\]【】]/g,'');
    const credits=items=>{
      const out=new Map();
      for(const item of items||[]){
        if(!(item.acquired>0))continue;
        const id=item.code?'#'+key(item.code):'~'+key(item.name);
        out.set(id,round((out.get(id)||0)+item.acquired));
      }
      return out;
    };
    const after=new Map((next||[]).map(p=>[norm(p.name),p]));
    return (previous||[]).filter(p=>{
      const current=after.get(norm(p.name));
      if(p.done>0&&(!current||current.done==null||current.done<p.done))return true;
      const earned=credits(p.items),incoming=credits(current?.items);
      return [...earned].some(([id,value])=>(incoming.get(id)||0)<value);
    }).map(p=>p.name);
  }
  // No verified school account identifier is available. A destructive automatic
  // replacement must have matching academic history; changed grades require review.
  function academicContinuity(previous,next){
    if(!previous||!kinds.some(k=>previous[k]?.length))return true;
    if(!previous.grades?.length||!next.grades?.length)return false;
    const signature=g=>JSON.stringify([unique('grades',g),key(g.name),g.credit,key(g.score),g.point??null,!!g.minor]);
    const counts=new Map();
    for(const g of next.grades){const sig=signature(g);counts.set(sig,(counts.get(sig)||0)+1);}
    for(const g of previous.grades){
      const sig=signature(g),n=counts.get(sig)||0;
      if(!n)return false;
      counts.set(sig,n-1);
    }
    const targets=rows=>rows.map(r=>[key(r.name).replace(/[()（）\[\]【】]/g,''),r.need]).sort((a,b)=>a[0].localeCompare(b[0]));
    if(previous.plans?.length&&JSON.stringify(targets(previous.plans))!==JSON.stringify(targets(next.plans||[])))return false;
    return true;
  }
  // Compare two independent screens. No per-major targets are baked in.
  function reconcile(parts){
    const set=empty(),notes=[];
    const plan=parts.curriculum||{},groups=parts.progress||[],targets=plan.targets||{};
    const target=number(plan.total),mapped=new Map(),codes=new Map();
    // 进度页标题可能带括号（如“学科基础课(必修)”），与培养方案的分类名按忽略括号比配。
    const norm=s=>key(s).replace(/[()（）\[\]【】]/g,'');
    const targetOf=name=>{
      if(Object.prototype.hasOwnProperty.call(targets,name))return targets[name];
      const n=norm(name);
      for(const [k,v] of Object.entries(targets))if(norm(k)===n)return v;
      return undefined;
    };
    let invalid=0;
    const normalizedTargets=Object.keys(targets).map(norm);
    if(new Set(normalizedTargets).size!==normalizedTargets.length){invalid++;notes.push('培养方案存在重复分类名称，暂不更新主修学分');}
    const findTarget=name=>{
      if(Object.prototype.hasOwnProperty.call(targets,name))return [name,targets[name]];
      const n=norm(name);
      for(const [k,v] of Object.entries(targets))if(norm(k)===n)return [k,v];
      return null;
    };
    for(const p of groups){
      const name=trim(p.name);
      if(!name||[...mapped.keys()].some(k=>norm(k)===norm(name))||number(p.done)===null){invalid++;notes.push('进度分类名称重复或不完整，暂不更新主修学分');continue;}
      const tw=findTarget(name),progNeed=number(p.need);
      // 要求学分以培养方案为准；进度页的分模块合计可能与培养方案口径不同。
      const need=tw?number(tw[1]):progNeed;
      const entry=clean('plans',{name,need,done:p.done,items:p.items});
      if(!entry){invalid++;continue;}
      for(const item of entry.items)if(item.code&&item.acquired>0){
        const id=key(item.code);
        if(codes.has(id)&&codes.get(id)!==name){invalid++;notes.push('有课程学分跨分类重复，暂不更新主修学分');}
        codes.set(id,name);
      }
      const sum=add(entry.items.map(a=>a.acquired||0));
      if(sum!==entry.done)notes.push(name+'明细与合计不同，按教务合计展示');
      mapped.set(name,entry);
    }
    const added=[];
    // 学业进度里没有课程行的模块（如大一尚未修读的通识选修）按培养方案要求补成 0 已获。
    const knownName=name=>[...mapped.keys()].some(k=>norm(k)===norm(name));
    for(const [name,v] of Object.entries(targets)){
      if(knownName(name))continue;
      const entry=clean('plans',{name,need:v,done:0,items:[]});
      if(entry&&!knownName(entry.name)){mapped.set(entry.name,entry);added.push(entry.name);}
    }
    const modules=[...mapped.values()];
    const got=add(modules.map(x=>x.done));
    const targetSum=add(Object.values(targets).map(v=>number(v)).filter(v=>v!=null));
    const targetOk=!!(target&&Object.keys(targets).length&&targetSum===target);
    if(added.length)notes.push('学业进度未列出'+added.join('、')+'，要求按培养方案显示，已获计 0');
    if(!groups.length)notes.push('未读到主修学业进度');
    if(!target)notes.push('未读到培养方案总计');
    if(invalid||(target&&!targetOk))notes.push('模块要求未能与培养方案对齐，请核对两页');
    const verified=!!(groups.length&&target&&targetOk&&!invalid);
    if(verified)set.plans=[{name:'总学分',need:target,done:got,items:[]},...modules];
    for(const k of ['courses','grades']){
      const raw=parts[k];
      if(k==='courses'&&raw?.emptyTerm===true&&Array.isArray(raw.courses)&&!raw.courses.length&&!raw.skipped)continue;
      if(Array.isArray(raw?.[k])&&raw[k].length)join(set,{[k]:raw[k],skipped:raw.skipped,uncertain:raw.uncertain});else notes.push(k==='grades'?'未读取成绩':'未读取学期课表');
    }
    for(const g of set.grades)if(!isMinor(g)&&codes.has(key(g.code)))g.type=codes.get(key(g.code));
    const statsNow=stats({...set,combine:verified});
    if(verified&&set.grades.length&&statsNow.earned!==got)notes.push('成绩统计与教务进度不同，以主修进度为准');
    const term=termCode(parts.courses?.term),cal=parts.calendar;
    const calendar=!!(/^\d{4}-\d{4}-[12]$/.test(term)&&termCode(cal?.term)===term&&typeof cal.start==='string'&&/^\d{4}-\d\d-\d\d$/.test(cal.start)&&weekday(cal.start)===1);
    const clearSchedule=!!(calendar&&parts.courses?.emptyTerm===true&&Array.isArray(parts.courses.courses)&&!parts.courses.courses.length&&!parts.courses.skipped);
    if(set.courses.length&&!calendar)notes.push('未匹配到同一学期的周历，需核对第一周');
    const unplaced=pendingNames(parts.courses?.unplaced);
    const missed=number(parts.courses?.skipped,1200)||0;
    if(missed)notes.push('有 '+missed+' 条排课的周次、节次或名称未能确认，请先核对课表。');
    if(set.skipped>missed||set.uncertain)notes.push('部分行缺失或重复，请逐项核对');
    const metrics=approvedMetrics(parts.grades?.metrics),campus=supplements(parts);
    return {set,notes,verified,term,clearSchedule,unplaced,metrics,campus,start:calendar?cal.start:'',extra:verified?number(plan.extra):null,
      automatic:verified&&(set.courses.length>0||clearSchedule)&&set.grades.length>0&&!set.skipped&&!set.uncertain&&calendar};
  }
  return {days,trim,key,number,add,round,secondCategories,cleanSecond,hasSecondData,parseSecondProgress,parseSecondTranscript,secondStats,extraColumns,supplements,approvedMetrics,parseMetrics,pointOf,performance,isMinor,termCode,timePair,today,offset,weekday,week,monday,shortDate,dayNo,sections,weekList,during,groupId,status,totalName,stats,courseKind,pendingNames,scheduleLoss,progressLoss,clean,unique,empty,kinds,size,join,header,parseSlot,rows,parse,academicContinuity,reconcile};
}
if (typeof module==='object')module.exports=createKebanCore();

