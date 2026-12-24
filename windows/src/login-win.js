// WebView2 variant of login.js; the document is checked before the host sends any credential.
// Arguments are only the verified address and a random one-use nonce.
(function(expected, nonce) {
  'use strict';
  const here=new URL(expected);
  const visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
  function one(scope,selector){const a=scope.querySelectorAll(selector);return a.length===1?a[0]:null;}
  function controls(){
    if(window!==window.top||!window.isSecureContext||here.origin!=='https://sec.gdufe.edu.cn'||
      here.username||here.password||here.hash||location.href!==here.href||
      !here.pathname.endsWith('/authserver/login')||!here.search.startsWith('?service='))return null;
    const form=one(document,'#pwdLoginDiv form.loginFromClass');
    if(!form||!['loginFromId','pwdFromId'].includes(form.id)||form.method!=='post'||
      (form.target&&form.target!=='_self')||document.querySelector('base[target]'))return null;
    const target=new URL(form.action);
    if(target.origin!==here.origin||target.pathname!==here.pathname||target.hash||target.username||target.password||
      (target.search&&target.search!==here.search))return null;
    const user=one(form,'input#username[name="username"][type="text"]');
    const secret=one(form,'input#password[type="password"]');
    const submit=one(form,'a#login_submit');
    if(![user,secret,submit].every(visible)||secret.form!==form||user.form!==form||
      secret.name!==(form.id==='loginFromId'?'userPassword':'passwordText')||
      user.disabled||secret.disabled||user.readOnly||secret.readOnly||submit.target||
      submit.hasAttribute('formaction')||submit.hasAttribute('download')||
      !['','#','javascript:void(0)','javascript:void(0);','javascript:;'].includes((submit.getAttribute('href')||'').trim()))return null;
    return {form,user,secret,submit};
  }
  const same=()=>{const next=controls(); return next&&Object.keys(fields).every(k=>fields[k]===next[k]);};
  const fields=controls(); if(!fields||!window.chrome?.webview||!nonce)return false;
  const challenge=()=>Array.from(document.querySelectorAll('input#captcha,input[autocomplete="one-time-code"],input#dynamicCode')).some(visible);
  const deadline=performance.now()+5000;
  let active=true;
  function stop(){active=false;chrome.webview.removeEventListener('message',receive);window.removeEventListener('pagehide',stop);}
  function respond(result){if(active)chrome.webview.postMessage({nonce,result});stop();}
  function write(input,value){input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}
  function receive(event){
    const data=event.data;
    if(!active||data?.nonce!==nonce)return;
    chrome.webview.removeEventListener('message',receive);
    if(!same()||performance.now()>deadline||typeof data.account!=='string'||typeof data.password!=='string'||
      !data.account||data.account.length>128||!data.password||data.password.length>256)return respond('changed');
    if(challenge())return respond('challenge');
    fields.user.focus();write(fields.user,data.account);fields.user.blur();
    setTimeout(()=>{
      if(!active)return;
      if(performance.now()>deadline||!same())return respond('changed');
      if(challenge())return respond('challenge');
      write(fields.secret,data.password);
      setTimeout(()=>{
        if(!active)return;
        if(performance.now()>deadline||!same()||challenge())return respond('challenge');
        fields.submit.click();respond('submitted');
      },120);
    },520);
  }
  if(challenge())return false;
  chrome.webview.addEventListener('message',receive);
  window.addEventListener('pagehide',stop,{once:true});
  setTimeout(stop,5100);
  return true;
})
