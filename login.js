// Android-only, on a pinned public school page. No password is interpolated into executable code.
// First call checks layout only. A user tap arms a new, document-bound, single-use message port.
(function prepareSchoolLogin(expected, tag, proof) {
  'use strict';
  const here=new URL(expected);
  const visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
  function one(scope,selector){
    const matches=scope.querySelectorAll(selector);
    return matches.length===1?matches[0]:null;
  }
  function controls(){
    if(window!==window.top||document.visibilityState==='hidden'||!window.isSecureContext||here.origin!=='https://sec.gdufe.edu.cn'||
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
       !['', '#','javascript:void(0)','javascript:void(0);','javascript:;'].includes((submit.getAttribute('href')||'').trim()))return null;
    return {form,user,secret,submit};
  }
  const fields=controls();
  if(!fields)return false;
  if(!tag)return true;
  const same=()=>{
    const next=controls();
    return !!next&&Object.keys(fields).every(k=>fields[k]===next[k]);
  };
  const deadline=performance.now()+5000;
  let active=true,port=null;
  const stop=()=>{
    active=false;
    window.removeEventListener('message',attach,true);
    window.removeEventListener('pagehide',stop);
    if(port){port.onmessage=null;port.close();port=null;}
  };
  function end(result){try{port?.postMessage(result);}finally{stop();}}
  function write(input,value){
    input.value=value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function attach(e){
    if(!active||e.data!==tag||e.ports?.length!==1)return;
    e.stopImmediatePropagation();
    window.removeEventListener('message',attach,true);
    port=e.ports[0];
    if(!same())return end('changed');
    port.onmessage=event=>{
      port.onmessage=null;
      try{
        if(!active||performance.now()>deadline||!same())return end('changed');
        const i=event.data.indexOf('\n');
        if(i<1||i>128||event.data.length<=i+1||event.data.length>i+257)return end('changed');
        fields.user.focus();
        write(fields.user,event.data.slice(0,i));
        fields.user.blur();
        if(!same())return end('changed');
        write(fields.secret,event.data.slice(i+1));
        // The school can request a challenge after username blur. Never solve, hide or retry it.
        setTimeout(()=>{
          if(!active)return;
          try{
            if(performance.now()>deadline||!same())return end('changed');
            if(Array.from(fields.form.querySelectorAll('input#captcha,input[autocomplete="one-time-code"],input#dynamicCode')).some(visible)){
              return end('challenge');
            }
            fields.submit.click();
            end('submitted');
          }catch{end('changed');}
        },520);
      }catch{end('changed');}
    };
    port.postMessage(proof);
  }
  window.addEventListener('pagehide',stop,{once:true});
  window.addEventListener('message',attach,true);
  setTimeout(stop,5100);
  return true;
})
