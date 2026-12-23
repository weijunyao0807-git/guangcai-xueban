const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=['core.js','app.js'].map(f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')).join('\n');
function context({native=true,initial=[],encrypted=null,fail='',mode='',now=null}={}){
 const calls=[];
 const prompt=(label,input)=>{
  assert.equal(label,'keban.vault');
  const [op,value]=JSON.parse(input);calls.push(op);
  if(op===fail)return 'error';
  if(op==='read')return mode||(encrypted?'data:'+encrypted:'empty');
  if(op==='wipe')encrypted=null;
  if(op==='save')encrypted=value;
  return 'ok';
 };
 const events={},nodes={},store=new Map(initial);
 const el=id=>nodes[id]??={content:id==='meta[name=client]'&&native?'android':'web',innerHTML:'',textContent:'',open:false,
   querySelector:el,close(){this.open=false;},showModal(){this.open=true;}};
 const Clock=now===null?Date:class extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}};
 const ctx={Date:Clock,document:{querySelector:el,addEventListener(name,fn){events[name]=fn;}},window:{scrollTo(){},prompt,addEventListener(name,fn){events[name]=fn;}},FormData:class{constructor(data){return Object.entries(data.fields);}},
 localStorage:{getItem:k=>store.get(k)||null,setItem(){throw Error('plaintext write forbidden');},removeItem:k=>store.delete(k)},
 setInterval(){},setTimeout(){},clearTimeout(){},matchMedia:()=>({matches:true}),location:{href:''}};
 vm.runInNewContext(source,ctx);
 const click=a=>events.click({target:{closest(){return {dataset:{a}};}}});
 return {ctx,el,click,events,store,calls,html:()=>el('#screen').innerHTML,sheet:()=>el('#sheet').innerHTML,state:()=>JSON.parse(encrypted||'null')};
}
module.exports={context};
