/* Evaluated on request in the visible school WebView, which has no native bridge.
   Only recognized query controls and academic fields. No credential fields, cookie access, requests or storage. */
function readAcademicPage(K, options) {
  'use strict';
  const found=K.empty(), documents=[],seen=new Set();
  const routes={home:'framework/main.jsp',center:'framework/xsMain.jsp',exams:'xsks/xsksap_query',examList:'xsks/xsksap_list',certs:'kscj/djkscj_list',alerts:'xsxj/xsyjxx.do',recognition:'kscj/cjrd_list',replacement:'kscj/kctd_list',notices:'ggly/ysgg_query',messages:'ggly/ysly_query',progress:'pyfa/xyjdcx',curriculum:'pyfa/pyfazd_query',courses:'xskb/xskb_list.do',calendar:'jxzl/jxzl_query',grades:'kscj/cjcx_query',scores:'kscj/cjcx_list'};
  function page(url){
    if(url.protocol!=='https:'||url.username||url.password)return null;
    const path=url.pathname,split=path.indexOf('/jsxsd/');
    if(split<0)return null;
    const prefix=path.slice(0,split);
    if(url.origin==='https://jwxt.gdufe.edu.cn'?prefix!=='':url.origin!=='https://sec.gdufe.edu.cn'||!/^\/webvpn\/[a-zA-Z0-9_=+\-]+\/[a-zA-Z0-9_=+\-]+$/.test(prefix))return null;
    const kind=Object.keys(routes).find(k=>routes[k]===path.slice(split+7));
    return kind?{prefix,kind}:null;
  }
  const topPage=page(document.location);
  const visible = el=>!!(el.offsetWidth||el.offsetHeight||el.getClientRects().length)&&getComputedStyle(el).visibility!=='hidden';
  const words = el=>K.trim(el?.innerText||'').slice(0,1800);
  function collect(doc) {
    if(!doc||!topPage||seen.has(doc)||seen.size>=12||doc.location.origin!==document.location.origin||page(doc.location)?.prefix!==topPage.prefix)return;
    seen.add(doc);
    if(doc.querySelectorAll('input[type=password],input[autocomplete="one-time-code"],input[autocomplete="current-password"]').length)return;
    documents.push(doc);
    for(const frame of doc.querySelectorAll('iframe,frame'))try{ if(visible(frame))collect(frame.contentDocument); }catch{}
  }
  collect(document);
  function tableGrid(table){
    const matrix=[],cells=[];
    const domRows=Array.from(table.rows).slice(0,900);
    let row=-1,budget=0;
    for(const tr of domRows){
      if(!visible(tr))continue;
      row++;
      matrix[row]??=[];cells[row]??=[];
      let col=0;
      for(const cell of Array.from(tr.cells).slice(0,60)){
        if(!visible(cell))continue;
        while(cells[row][col])col++;
        if(col>=60)return null;
        const text=cell.querySelector('input:not([type=hidden]),textarea,select,table')?'':words(cell);
        if((budget+=text.length)>360000)return null;
        for(let dy=0;dy<Math.min(24,cell.rowSpan||1);dy++){
          const r=row+dy;
          matrix[r]??=[];cells[r]??=[];
          for(let dx=0;dx<Math.min(18,cell.colSpan||1);dx++){
            matrix[r][col+dx]=text;cells[r][col+dx]=cell;
          }
        }
        col+=cell.colSpan||1;
      }
    }
    return {matrix,cells};
  }
  const unplaced=new Set();
  const labelField=title=>{
    const fields=[['name',/课程名/],['teacher',/教师|老师/],['place',/教室|地点|场地/],
      ['time',/周次|周数|节次|上课时间/],['code',/课程代码|课程编号/],['credit',/^学分$/],
      ['type',/课程类别|课程性质|课程属性|课程类型/]];
    return fields.find(([,re])=>re.test(title))?.[0];
  };
  function readUnplaced(text){
    const m=K.trim(text).match(/^(?:备注\s*:?\s*)?(?:未安排(?:上课)?时间(?:的)?课程|未排课(?:程)?|未排时间课程|未排课表课程)\s*[:：]\s*([\s\S]*)$/);
    if(!m)return false;
    for(const raw of m[1].split(/[\n;、]+/)){
      const label=raw.trim().replace(/^课程名称\s*:\s*/,'');
      if(label&&!/^(?:无|暂无|没有|[-—]+)$/.test(label)&&!/(?:备注|老师|教师|班级|通知|说明|请|[\d]{8,})/.test(label))unplaced.add(label);
    }
    return true;
  }
  function gridCourse(block,day,range,rangeTime) {
    const text=K.trim(block?.innerText);
    if(!text||/^(无|休息|午休|备注:?|星期.|周.|空|自习|[-—\s]+)$/.test(text)||readUnplaced(text))return;
    if(text.length>16000){found.skipped++;return;}
    // Associate metadata with the visible lines in this entry, never by the index
    // in a filtered array (some classes have no room or teacher).
    const tags=Array.from(block.querySelectorAll('[title]')).filter(visible)
      .map(el=>({field:labelField(K.key(el.title)),value:words(el)})).filter(t=>t.field&&t.value);
    const tagged=(line,field)=>tags.some(t=>t.field===field&&K.key(t.value)===K.key(line));
    const isName=line=>/^课程(?:名|名称)?\s*:/.test(line)||tagged(line,'name');
    const isTeacher=line=>/^(?:老师|教师|任课教师)\s*:/.test(line)||tagged(line,'teacher');
    const isTime=line=>!!K.parseSlot(line).weeks||tagged(line,'time')&&K.weekList(line).length;
    const parts=[];
    for(const chunk of text.split(/(?:-{3,}|—{2,}|={3,}|─{2,}|﹍{2,})/)){
      const lines=chunk.split(/\n/).map(K.trim);
      let group=[],hasTime=false,space=false;
      const flush=()=>{if(group.length)parts.push(group);group=[];hasTime=false;};
      for(let j=0;j<lines.length;j++){
        const line=lines[j];
        if(!line){space=true;continue;}
        const next=lines[j+1]||'';
        if(group.length&&(isName(line)&&group.some(isName)||hasTime&&(
           isName(line)||isTeacher(next)&&!isTime(line)||
           space&&!isTime(line)&&!tagged(line,'place')&&lines.slice(j+1).some(isTime)
        )))flush();
        group.push(line);if(isTime(line))hasTime=true;space=false;
      }
      flush();
    }
    for(const lines of parts){
      const part=lines.join('\n');
      const values=field=>tags.filter(t=>t.field===field&&lines.some(l=>K.key(l)===K.key(t.value)||K.key(l).endsWith(':'+K.key(t.value)))).map(t=>t.value);
      const attr=(field,re)=>(values(field)[0]||lines.find(t=>re.test(t))||'').replace(re,'').trim();
      const name=(values('name')[0]||lines.find(isName)||lines[0]||'').replace(/^课程(名|名称)?\s*:/,'').replace(/[★☆◆◇●△▲]/g,'').trim();
      const teacher=attr('teacher',/^(?:教师|老师|任课教师|授课教师)\s*:\s*/);
      const place=attr('place',/^(?:地点|上课地点|教室|上课教室|场地)\s*:\s*/);
      const code=attr('code',/^(?:课程代码|课程编号)\s*:\s*/);
      const typeLabel=/^(?:课程类别|课程性质|课程属性|课程类型)\s*:\s*/;
      const type=[...new Set([...values('type'),...lines.filter(l=>typeLabel.test(l))].map(l=>l.replace(typeLabel,'').trim()))].join(' ');
      const credit=attr('credit',/^学分\s*:\s*/);
      const time=K.parseSlot(part);
      const rawTimes=values('time');
      if(!time.weeks&&rawTimes.length===1&&K.weekList(rawTimes[0]).length)time.weeks=rawTimes[0];
      // A class may change periods during the term. Retain both explicit week/period pairs.
      const slots=lines.filter(isTime).flatMap(line=>{
        // Some pages use a comma instead of a line break between two complete slots.
        const pairs=line.split(/(?<=节)[\])\s]*[,;、]?\s*(?=第?\d{1,2}(?:[-,]\d{1,2})*\s*\(?[单双]?周)/).map(K.parseSlot);
        return pairs.length>1&&pairs.every(p=>p.weeks&&p.period)?pairs:[K.parseSlot(line)];
      });
      const explicit=slots.length>1&&slots.every(s=>s.weeks&&s.period);
      const periodsGiven=slots.filter(s=>s.period);
      if(slots.length>1&&!explicit&&periodsGiven.length&&
        !(periodsGiven.length===1&&slots.at(-1).period&&slots.every(s=>s.weeks))){found.skipped++;continue;}
      for(const t of explicit?slots:[time]){
        const periods=K.sections(t.period||range);
        const slot=(!explicit&&K.timePair(part))||(periods&&periods.join('-')===range?rangeTime:'');
        const item=K.clean('courses',{name,day,period:t.period||range,weeks:t.weeks,teacher,place,slot,credit,type,code});
        if(item)found.courses.push(item);
        else found.skipped++;
      }
    }
  }
  function inspect(table) {
    if(!visible(table)||table.rows.length<2||table.rows.length>1200)return;
    const preview=Array.from(table.rows).slice(0,8).map(r=>Array.from(r.cells).map(c=>c.querySelector('table,input:not([type=hidden]),select,textarea')?'':words(c)));
    const seemsDay=s=>/^(星期|周|礼拜)[一二三四五六日天1-7]/.test(K.key(s));
    const likely=preview.some(a=>a.filter(seemsDay).length>=3||K.header(a)||a.some(w=>/应修学分|已获学分|已修学分|学分要求/.test(w)));
    if(!likely)return;
    const t=tableGrid(table);if(!t)return;
    const {matrix,cells}=t;
    const line=matrix.findIndex(row=>row.filter(seemsDay).length>=3);
    if(line<0){
      const result=K.rows(matrix);
      if(!K.size(result)){
        // Some plans put “学分” above 应修 / 已修 in a multi-row heading.
        for(let r=0;r<Math.min(5,matrix.length-1);r++){
          const flat=matrix[r+1].map((v,i)=>/^(应修|要求|已修|已获|通过|已取得|已获得|已通过)$/.test(K.key(v))&&String(matrix[r][i]).includes('学分')?v+'学分':v);
          if(K.header(flat)){const alt=K.rows([flat,...matrix.slice(r+2)]);if(K.size(alt)){K.join(found,alt);return;}}
        }
      }
      K.join(found,result);return;
    }
    const visits=new Set();
    const firstDay=matrix[line].findIndex(seemsDay);
    const rowSections=r=>{
      const labels=(matrix[r]||[]).slice(0,firstDay);
      return labels.map(x=>{
        const label=K.key(x).replace(/\d{1,2}:\d{2}[-—–~至]\d{1,2}:\d{2}/g,'')
          .replace(/^(?:上午|中午|下午|晚上|晚间|夜间|早晨|早上)[:·]?/,'').replace(/[()]/g,'');
        return K.sections(label)?.join('-');
      }).filter(Boolean).at(-1)||'';
    };
    const spanRange=(r,cell)=>{
      const base=rowSections(r);if(!base)return '';
      let last=+base.split('-')[1];
      const rows=Math.max(1,Math.min(cell.rowSpan||1,12));
      for(let d=1;d<rows;d++){const next=rowSections(r+d);if(next)last=Math.max(last,+next.split('-')[1]);}
      return base.split('-')[0]+'-'+last;
    };
    for(let r=line+1;r<cells.length;r++){
      const range=rowSections(r);
      const rangeTime=matrix[r].slice(0,firstDay).map(K.timePair).find(Boolean)||'';
      matrix[line].forEach((v,j)=>{
        if(!seemsDay(v))return;
        const cell=cells[r][j];if(!cell||visits.has(cell)||!visible(cell))return;
        visits.add(cell);
        const combined=spanRange(r,cell)||range;
        const rawBlocks=Array.from(cell.querySelectorAll('.kbcontent,.kbContent,.course-item')).filter(visible);
        // Some pages nest .course-item inside .kbcontent or include a separate selector.
        const blocks=rawBlocks.filter(b=>!rawBlocks.some(other=>b!==other&&b.contains?.(other)));
        if(cell.colSpan>1){
          if(!readUnplaced(words(cell))&&(blocks.length||K.parseSlot(words(cell)).weeks))found.skipped++;
          return;
        }
        if(!blocks.length&&cell.querySelector('input:not([type=hidden]),select,textarea,table')){
          if(K.parseSlot(words(cell)).weeks)found.skipped++;
          return;
        }
        for(const b of blocks.length?blocks:[cell]){
          if(b.querySelector('input:not([type=hidden]),select,textarea')){found.skipped++;continue;}
          gridCourse(b,K.dayNo(K.key(v).match(/^(?:星期|周|礼拜)([一二三四五六日天1-7])/)[1]),combined,cell.rowSpan>1?'':rangeTime);
        }
      });
    }
  }
  const parts={},visited=new Set(options.visited||[]);
  const labels={progress:'学业进度查询',curriculum:'我的培养方案',courses:'学期课表',calendar:'教学周历',grades:'课程成绩查询'};
  function parseProgress(doc){
    const list=[];
    for(const t of doc.querySelectorAll('table.Nsb_table,table.Nsb_r_list')){
      if(!visible(t)||t.rows.length<3)continue;
      // 真实页面在表头上方还有“需修读总学分：详细信息”一行，表头不固定在第 2 行。
      let header=-1;
      for(let r=0;r<Math.min(4,t.rows.length);r++){
        const cells=Array.from(t.rows[r].cells,c=>K.key(words(c)));
        if(cells.includes('课程名称')&&cells.includes('模块应修学分')&&cells.includes('已获学分')){header=r;break;}
      }
      if(header<1)continue;
      const head=Array.from(t.rows[header].cells,c=>K.key(words(c)));
      const col=v=>head.indexOf(K.key(v));
      const name=words(t.rows[0]).split(/《|需修读总学分|\n/)[0].trim();
      if(!name)continue;
      const items=[];let totalRow=null;
      // A module or nature column can span several rows. Resolve it before indexing the course fields.
      const progressMatrix=Array.from(t.rows).some(r=>Array.from(r.cells).some(c=>c.rowSpan>1))?tableGrid(t):null;
      const visibleRows=progressMatrix?Array.from(t.rows).filter(visible):[];
      for(const row of Array.from(t.rows).slice(header+1)){
        const texts=Array.from(row.cells,words);
        if(!texts.length)continue;
        if(texts.some(c=>/^合计/.test(K.key(c)))){totalRow=row;break;}
        const logical=progressMatrix?.matrix[visibleRows.indexOf(row)]||texts;
        const at=i=>logical[i]||'';
        const item={sub:at(col('课程模块')),nature:at(col('课程性质'))||at(col('课程属性')),name:at(col('课程名称')),code:at(col('课程代码')),
          semester:at(col('建议修读学期')),quota:K.number(at(col('模块应修学分'))),credit:K.number(at(col('学分'))),
          acquired:K.number(at(col('已获学分')))};
        if(item.acquired==null)item.acquired=0;
        if(item.name&&!/^(合计|小计)$/.test(K.key(item.name)))items.push(item);
      }
      let need=null,done=null,needText='',doneText='';
      if(totalRow){
        const ni=col('模块应修学分'),di=col('已获学分');
        let offset=0,matched=false;
        for(const c of Array.from(totalRow.cells)){
          const span=Math.max(1,Number(c.colSpan)||1),txt=words(c);
          if(ni>=0&&offset<=ni&&ni<offset+span){needText=txt;matched=true;}
          if(di>=0&&offset<=di&&di<offset+span){doneText=txt;matched=true;}
          offset+=span;
        }
        if(matched){need=K.number(needText);done=K.number(doneText);}
        else{
          const totals=Array.from(totalRow.cells,words).map(x=>K.number(x)).filter(x=>x!=null);
          if(totals.length>=2){need=totals[0];done=totals[1];}
          else if(totals.length===1)need=totals[0];
        }
      }
      if(need==null){
        const m=words(t.rows[header-1]).match(/需修读总学分[：:]\s*(\d+(?:\.\d+)?)/);
        if(m)need=K.number(m[1]);
      }
      if(need!=null&&need<=0)continue;
      if(!items.length)continue;
      if(done==null)done=K.add(items.map(x=>x.acquired||0));
      list.push({name,need,done,items});
    }
    return list;
  }
  function parseCurriculum(doc){
    for(const t of doc.querySelectorAll('table')){
      if(!t.rows.length||!visible(t)||t.rows[0].querySelector('table'))continue;
      // 真实培养方案页的表头上方有标题行（表一：学分学期分布表），表头不一定在第 1 行。
      let hr=-1;
      for(let r=0;r<Math.min(5,t.rows.length);r++){
        if(K.key(words(t.rows[r])).includes('各学期建议修读学分')){hr=r;break;}
      }
      if(hr<0)continue;
      const result={targets:{},total:null,extra:null};
      let category='';
      for(const row of Array.from(t.rows).slice(hr+1)){
        const cells=Array.from(row.cells,el=>K.key(words(el)));
        if(!cells.length)continue;
        const val=K.number(cells.at(-1));
        if(cells[0]==='合计'){if(val!=null)result.total=val;break;}
        if(!cells[0])continue;
        if(!/^(必修|选修)$/.test(cells[0]))category=cells.shift()||category;
        if(category&&/^(必修|选修)$/.test(cells[0])&&val!=null)result.targets[category+cells[0]]=val;
      }
      const m=doc.body.innerText.replace(/\s+/g,'').match(/(?:须取得|需取得|须获得|需获得|应取得)(\d+(?:\.\d+)?)个?第二课堂学分/);
      if(m)result.extra=K.number(m[1]);
      if(result.total&&Object.keys(result.targets).length)return result;
    }
  }
  function termOf(doc){
    const select=doc.querySelector('select#xnxq01id');
    const s=select&&visible(select)?K.trim(select.selectedOptions[0]?.innerText):'';
    return K.termCode(s);
  }
  function readCalendar(t,term){
    if(!term||t.rows.length<2)return;
    const heads=Array.from(t.rows[0].cells,c=>K.key(words(c)));
    const first=Array.from(t.rows[1].cells,c=>K.key(words(c)));
    const mon=heads.indexOf('星期一'),sun=heads.indexOf('星期日');
    if(!/^(?:第)?0?1(?:周)?$/.test(first[0])||mon<1)return;
    function parseDate(s,offset){
      const match=(s||'').match(/^(?:(\d{4})[-/.年])?(\d{1,2})[-/.月](\d{1,2})日?/);
      if(!match)return '';
      const year=+match[1]||(+term.slice(0,4)+(+match[2]<7?1:0));
      const date=new Date(Date.UTC(year,+match[2]-1,+match[3]));
      if(date.getUTCMonth()+1!==+match[2]||date.getUTCDate()!==+match[3])return '';
      return K.offset(date.toISOString().slice(0,10),offset);
    }
    const start=parseDate(first[mon],0)||parseDate(first[sun],sun<mon?1:-6);
    const day=first[mon]?.match(/^(\d{1,2})日?$/);
    if(start&&K.weekday(start)===1&&(!day||+day[1]===+start.slice(-2)))return {term,start};
  }
  let query=null,ready=false;
  // Choose only the documented read-only filters, by visible label. No saved form input.
  function selectMatch(doc,id,match){
    const field=doc.querySelector('select#'+id);
    if(!field)return false;
    if(match(K.key(field.selectedOptions[0]?.innerText)))return true;
    if(!visible(field)||!field.options||field.disabled)return false;
    const hits=Array.from(field.options).filter(x=>!x.disabled&&match(K.key(x.innerText)));
    if(hits.length!==1)return false;
    field.selectedIndex=hits[0].index;
    return match(K.key(field.selectedOptions[0]?.innerText));
  }
  function permittedQuery(doc,btn,current,prefix){
    if(!btn||!visible(btn)||btn.disabled||btn.hasAttribute?.('formaction')||
       (btn.type&&!['button','submit'].includes(btn.type))||K.key(btn.value||btn.innerText)!=='查询')return false;
    const action=btn.form?.getAttribute('action');
    if(!action)return true;
    try{
      const u=new URL(action,doc.baseURI),where=page(u);
      return u.origin===doc.location.origin&&where?.prefix===prefix&&
        (where.kind===current||(current==='grades'&&where.kind==='scores')||(current==='exams'&&where.kind==='examList'));
    }catch{return false;}
  }
  function optionalRows(doc,kind){
    const cols=K.extraColumns[kind];
    if(!cols)return null;
    for(const table of doc.querySelectorAll('table')){
      if(!visible(table)||!table.rows.length)continue;
      const heads=Array.from(table.rows[0].cells,c=>K.key(words(c)));
      const cert=kind==='certs';
      if(cert&&(!heads.includes('考级课程(等级)')||!heads.includes('考级时间')))continue;
      const ids=cert?[1,4,7,8,2,3,5,6]:cols.map(c=>heads.indexOf(K.key(c)));
      if(ids.some(x=>x<0))continue;
      const rows=[],body=Array.from(table.rows).slice(cert?2:1);
      let declaredEmpty=false,invalid=false;
      if(body.length>500)return null; // Never replace complete records with truncated results.
      for(const row of body){
        if(!visible(row))continue;
        const text=K.key(words(row));
        if(!text)continue;
        if(/^(?:暂无(?:相关)?(?:数据|记录)|没有查询到(?:相关)?(?:数据|记录)|未查询到(?:相关)?(?:数据|记录)|无(?:相关)?(?:数据|记录))[。！!]*$/.test(text)){declaredEmpty=true;continue;}
        if(row.cells.length<=Math.max(...ids)){invalid=true;continue;}
        const data=ids.map(i=>visible(row.cells[i])?words(row.cells[i]).slice(0,100):'');
        if(data[0])rows.push(data);else invalid=true;
      }
      // A header-only or malformed table is not an authenticated empty result.
      if(invalid||(declaredEmpty&&rows.length))return null;
      if(rows.length||declaredEmpty)return rows;
    }
    return null;
  }
  for(const doc of documents) {
    const {kind:current,prefix}=page(doc.location);
    const title=K.key(doc.title);
    const grid=doc.querySelector('table#kbtable');
    {
      if(current==='home'||current==='center'){
        const linked=Array.from(doc.querySelectorAll('a[href]')).some(a=>{
          if(!visible(a)||a.hasAttribute('download'))return false;
          try{
            const u=new URL(a.getAttribute('href'),doc.baseURI),dest=page(u);
            return u.origin===doc.location.origin&&dest?.prefix===prefix&&labels[dest.kind]===K.key(words(a));
          }catch{return false;}
        });
        if(linked||title.includes('学生个人中心'))ready=true;
        continue;
      }
      const section=current==='scores'?'grades':current==='examList'?'exams':current;
      if(options.target&&section!==options.target)continue;
      ready=true;
      if(visited.has(section))continue;
      if(Object.hasOwn(K.extraColumns,section)&&current!=='exams'){
        const rows=optionalRows(doc,section);
        if(rows)parts[section]=rows;
      }
      const summary=current==='progress'?parseProgress(doc):[];
      if(summary.length&&/学业进度查询\(主修\)/.test(K.key(doc.body.innerText)))parts.progress=summary;
      const dist=current==='curriculum'?parseCurriculum(doc):null;
      if(dist)parts.curriculum=dist;
      if((current==='courses'||current==='calendar')&&grid&&visible(grid)){
        const term=termOf(doc),cal=readCalendar(grid,term);
        const zc=doc.querySelector('select#zc');
        if(current==='calendar'){if(cal&&(!options.term||cal.term===options.term))parts.calendar=cal;}
        else if(!zc||K.key(zc.selectedOptions[0]?.innerText).includes('全部')){
          inspect(grid);
          if(found.courses.length&&term)parts.courses={...K.join(K.empty(),found),term,unplaced:K.pendingNames([...unplaced])};
          else if(term&&!found.skipped&&/(本学期暂无排课|本学期无排课|本学期没有安排课程|本学期无课程安排)/.test(words(grid)))
            parts.courses={...K.empty(),term,emptyTerm:true,unplaced:K.pendingNames([...unplaced])};
        }
      }
      const scores=doc.querySelector('table#dataList');
      if(current==='scores'&&scores&&visible(scores)&&/课程编号/.test(words(scores.rows[0]))&&/成绩/.test(words(scores.rows[0]))){
        const data=tableGrid(scores);
        if(data){
          const grades=K.rows(data.matrix);
          grades.metrics=K.parseMetrics(doc.body.innerText);
          if(grades.grades.length||grades.metrics.gpa!=null)parts.grades=grades;
        }
      }
      if(!options.allowQuery||options.target!==current||parts[section]||query)continue;
      // These two pages have only a print button. The visible selector performs the read-only query.
      if(current==='courses'||current==='calendar'){
        const control=current==='courses'?'zc':'xnxq01id';
        const field=doc.querySelector('select#'+control);
        const match=current==='courses'?s=>s.includes('全部'):s=>!!options.term&&K.termCode(s)===options.term;
        if(field&&visible(field)&&!match(K.key(field.selectedOptions[0]?.innerText))&&!doc.querySelector('#btn_query')&&selectMatch(doc,control,match)){
          query={node:field,kind:current,doc,prefix,change:true};continue;
        }
      }
      const btn=doc.querySelector('#btn_query');
      if(!permittedQuery(doc,btn,current,prefix))continue;
      const exact=label=>text=>text===label;
      const all=text=>/^[（(]?全部(?:周次)?[）)]?$/.test(text);
      const any=text=>/^(?:-*请选择-*|全部)$/.test(text);
      let ok=false;
      if(current==='progress'&&title.includes('学业进度查询'))ok=selectMatch(doc,'xdlx',exact('主修'));
      if(current==='grades'&&title.includes('课程成绩查询'))ok=selectMatch(doc,'fxkc',exact('主修课程'))&&
        selectMatch(doc,'xsfs',exact('显示全部成绩'))&&selectMatch(doc,'kksj',any)&&selectMatch(doc,'kcxz',any);
      // 学校集中考安排挂在考试安排查询的“期末”学期类别下；只选“请选择”查不到记录。
      if(current==='exams'&&title.includes('考试安排')){
        ok=selectMatch(doc,'xqlb',v=>/^(期末|集中考试|学校集中考)$/.test(v))&&(options.term?selectMatch(doc,'xnxqid',v=>K.termCode(v)===options.term):false);
      }
      if(current==='courses'&&/学期.*课表/.test(title))ok=selectMatch(doc,'zc',all);
      if(current==='calendar'&&title.includes('教学周历')&&/^\d{4}-\d{4}-[12]$/.test(options.term||''))ok=selectMatch(doc,'xnxq01id',v=>K.termCode(v)===options.term);
      if(ok)query={node:btn,kind:current,doc,prefix};
    }
  }
  if(query&&!parts[query.kind]){
    const {node,kind,doc,prefix}=query;
    setTimeout(()=>{
      if(page(doc.location)?.kind===kind&&(query.change||permittedQuery(doc,node,kind,prefix))&&
         !doc.querySelectorAll('input[type=password],input[autocomplete="one-time-code"],input[autocomplete="current-password"]').length){
         if(query.change)node.dispatchEvent(new Event('change',{bubbles:true}));else node.click();
      }
    },70);
  }else query=null;
  return {parts,query:query?.kind||'',ready,login:!documents.length};
}

