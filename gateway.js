// On the school's WebVPN portal, follow only a unique visible, named academic link.
// Do not access login fields, page source, hidden portal configuration, tokens or cookies.
(function(){
  'use strict';
  const here=document.location;
  if(here.origin!=='https://sec.gdufe.edu.cn'||here.search||
    !/^(?:\/|\/rump_frontend(?:\/(?:index\.html|home|main|portal|nav|loginFromCas)?)?\/?)$/.test(here.pathname)||
    (here.hash&&(!/^#\/?/.test(here.hash)||/login|logout|authserver/i.test(here.hash))))return '';
  if(document.querySelector('input[type=password],input[autocomplete="one-time-code"],input[autocomplete="current-password"]'))return '';
  const safe=/^\/webvpn\/[A-Za-z0-9_=+\-]+\/[A-Za-z0-9_=+\-]+\/jsxsd(?:\/|\/framework\/(?:main|xsMain)\.jsp)?$/;
  const name=/^(?:广东财经大学)?(?:本科生?)?(?:综合)?教务(?:管理|信息|综合管理)?(?:中心|系统|平台)?(?:[（(]?(?:学生端|本科生?|新)[）)]?)?(?:入口)?$/;
  const visible=node=>!!node&&typeof node.getClientRects==='function'&&node.getClientRects().length>0&&getComputedStyle(node).visibility!=='hidden';
  const attr=(node,key)=>typeof node.getAttribute==='function'?node.getAttribute(key):null;
  const links=new Set();
  for(const a of document.querySelectorAll('a[href]')){
    if(!visible(a)||(typeof a.hasAttribute==='function'&&a.hasAttribute('download')))continue;
    try{
      const u=new URL(attr(a,'href'),document.baseURI);
      if(u.origin!==here.origin||u.username||u.password||u.search||u.hash)continue;
      if(safe.test(u.pathname))links.add(u.origin+u.pathname);
    }catch{}
  }
  if(links.size===1)return [...links][0];
  if(links.size>1)return '';
  const nodes=document.querySelectorAll('a,button,[role=button],[onclick],[class*=app],[class*=card],[class*=item],li,div,span,p');
  const cards=[];
  for(const node of nodes){
    if(!visible(node))continue;
    if(typeof node.closest==='function'&&node.closest('form'))continue;
    const anchor=typeof node.closest==='function'?node.closest('a[href]'):null;
    if(anchor&&anchor!==node)continue;
    const label=(node.innerText||attr(node,'aria-label')||attr(node,'title')||'').replace(/\s+/g,'');
    if(!name.test(label))continue;
    const href=attr(node,'href');
    if(node.tagName==='A'&&href&&!/^(?:javascript:|#)/i.test(href.trim()))continue;
    cards.push(node);
  }
  const unique=cards.filter(n=>!cards.some(o=>o!==n&&typeof n.contains==='function'&&n.contains(o)));
  const actionable=n=>n.tagName==='A'||n.tagName==='BUTTON'||attr(n,'role')==='button'||!!attr(n,'onclick');
  const target=unique.length===1?unique[0]:
    (unique.length>1&&unique.filter(actionable).length===1?unique.find(actionable):null);
  if(target&&typeof target.click==='function'){setTimeout(()=>target.click(),50);return 'card';}
  return '';
})()
