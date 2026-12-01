/* CMPON Metrics. The optional 90-day browser ID requires a separate explicit choice. */
(function(root){
'use strict';
const IDLE=30*60*1000, MAX_SESSION=4*60*60*1000;
const BROWSER_LIFETIME=90*24*60*60*1000;
const UUID_V4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ROUTE=/^[a-z][a-z0-9_-]{0,31}$/;
function storage(kind,method,key,value){try{return root[kind][method](key,value);}catch{return null;}}
function blocked(){const n=root.navigator||{};return n.globalPrivacyControl===true||n.doNotTrack==='1'||root.doNotTrack==='1'||n.msDoNotTrack==='1'||n.webdriver===true;}
function meta(){
 const n=root.navigator||{}, ua=n.userAgent||'', w=root.innerWidth||1024;
 const tablet=/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))||(/Macintosh/i.test(ua)&&(n.maxTouchPoints||0)>1);
 const os=/iPad|iPhone|iPod/.test(ua)||tablet&&/Macintosh/.test(ua)?'iOS':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Macintosh|Mac OS/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'Other';
 const browser=/Edg(?:e|A|iOS)?\//.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'Other';
 let source='direct';
 try{const u=new URL(root.document?.referrer||'');const host=u.hostname.toLowerCase();source=u.origin===root.location.origin?'internal':/(^|\.)(t\.me|telegram\.org)$/.test(host)?'telegram':/(^|\.)(max\.ru|web\.max\.ru)$/.test(host)?'max':/(^|\.)(google\.[a-z.]+|yandex\.[a-z.]+|bing\.com|duckduckgo\.com)$/.test(host)?'search':'other';}catch{}
 const lang=String(n.language||'').split('-')[0].toLowerCase();
 return {device:tablet?'tablet':/Mobi|iPhone|Android/.test(ua)?'phone':'desktop',browser,os,language:['ru','en'].includes(lang)?lang:'other',viewport:w<600?'compact':w<1100?'medium':'wide',source};
}
function init(options={}){
 const site=options.site, consentKey=`cmpon.metrics.consent.${site}`, sessionKey=`cmpon.metrics.session.${site}`;
 const browserChoiceKey=`cmpon.metrics.browser-consent.v1.${site}`, browserKey=`cmpon.metrics.browser.v1.${site}`;
 const routes=new Set(options.routes||[]),events=new Set(options.events||[]);
 let endpoint='';try{const u=new URL(options.endpoint);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.endsWith('/collect'))endpoint=u.href;}catch{}
 const ready=/^[a-z][a-z0-9-]{2,47}$/.test(site||'')&&!!endpoint&&routes.size>0;
 const now=()=>Date.now();let choice=storage('localStorage','getItem',consentKey),session=null,current=routes.has(options.route)?options.route:[...routes][0],pageSent='',dead=false;
 let activeMs=0,tickAt=now(),lastInput=now(),lastSendAt=now(),pending=new Set();const listeners=[],controls=new Set();
 function allowed(){return ready&&!dead&&!blocked()&&choice==='allow'&&storage('localStorage','getItem',consentKey)!=='deny';}
 function listen(target,type,fn,opt){target?.addEventListener?.(type,fn,opt);listeners.push(()=>target?.removeEventListener?.(type,fn,opt));}
 function newUUID(){try{return root.crypto.randomUUID();}catch{return null;}}
 function browserChoice(){return storage('localStorage','getItem',browserChoiceKey);}
 function forgetBrowser(){
   storage('localStorage','removeItem',browserKey);
   if(browserChoice()==='allow')storage('localStorage','setItem',browserChoiceKey,'session');
 }
 function browserId(){
   if(!allowed()||browserChoice()!=='allow')return null;
   let record;
   try{record=JSON.parse(storage('localStorage','getItem',browserKey)||'null');}catch{}
   const time=now();
   if(record&&UUID_V4.test(record.id)&&Number.isSafeInteger(record.born)&&record.born<=time&&time-record.born<BROWSER_LIFETIME)return record.id;
   const id=newUUID();
   if(!UUID_V4.test(id))return null;
   const serialized=JSON.stringify({id,born:time});
   storage('localStorage','setItem',browserKey,serialized);
   return storage('localStorage','getItem',browserKey)===serialized?id:null;
 }
 function getSession(){
   if(!allowed())return null;const t=now();
   if(!session){try{session=JSON.parse(storage('sessionStorage','getItem',sessionKey)||'null');}catch{session=null;}}
   if(!session||!/^[0-9a-f-]{36}$/.test(session.id||'')||t-session.last>IDLE||t-session.start>MAX_SESSION||t<session.start){const id=newUUID();if(!id)return null;session={id,start:t,last:t};pageSent='';}
   session.last=t;storage('sessionStorage','setItem',sessionKey,JSON.stringify(session));return session.id;
 }
 function clear(){session=null;pageSent='';activeMs=0;storage('sessionStorage','removeItem',sessionKey);for(const c of pending)c.abort();pending.clear();}
 function send(event,seconds=0){
   if(!allowed()||!ROUTE.test(event)||!events.has(event)||!routes.has(current))return false;
   const sid=getSession(),id=newUUID();if(!sid||!id)return false;
   const payload={schema:1,site,id,session:sid,event,route:current,seconds,...meta()};
   const canIncludeBrowser=browserChoice()==='allow';
   const controller=new AbortController();pending.add(controller);
   // ReferrerPolicy prevents query strings / fragment state being carried in the HTTP Referer header.
   Promise.resolve().then(()=>{
     if(controller.signal.aborted||!allowed())return;
     const visitor=canIncludeBrowser&&browserId();
     if(visitor)payload.visitor=visitor;
     return root.fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',keepalive:true,signal:controller.signal});
   }).catch(()=>{}).finally(()=>pending.delete(controller));
   return true;
 }
 function ensurePage(){const sid=getSession();if(sid&&pageSent!==`${sid}:${current}`&&send('page_view'))pageSent=`${sid}:${current}`;}
 function updateClock(){const t=now(),dt=Math.max(0,Math.min(2000,t-tickAt));tickAt=t;if(allowed()&&root.document?.visibilityState!=='hidden'&&t-lastInput<60000)activeMs+=dt;}
 function flush(){updateClock();const seconds=Math.min(30,Math.floor(activeMs/1000));if(seconds>0&&allowed()){ensurePage();send('engagement',seconds);}activeMs=0;lastSendAt=now();}
 function tick(){
  if(blocked()){forgetBrowser();clear();updateControls();return;}
  updateClock();
  if(allowed()&&root.document?.visibilityState!=='hidden'){if(now()-lastInput<60000)ensurePage();if(now()-lastSendAt>=30000)flush();}
 }
 function updateControls(){for(const fn of controls)fn();}
 const api={
  page(route){if(!routes.has(route)||!ROUTE.test(route))return false;if(route!==current){flush();current=route;pageSent='';}if(allowed())ensurePage();return true;},
  event(name){if(!events.has(name)||['page_view','engagement'].includes(name))return false;lastInput=now();ensurePage();return send(name);},
  consent(value){
   if(!['allow','allow-browser','deny'].includes(value))return false;
   choice=value==='deny'?'deny':'allow';
   if(value==='allow-browser'&&!blocked()){
     storage('localStorage','setItem',browserChoiceKey,'allow');
   }else{
     const previouslyIncludedBrowser=browserChoice()==='allow';
     forgetBrowser();
     storage('localStorage','setItem',browserChoiceKey,'session');
     if(previouslyIncludedBrowser){for(const controller of pending)controller.abort();pending.clear();}
   }
   storage('localStorage','setItem',consentKey,choice);
   if(choice==='deny'||blocked())clear();
   else{tickAt=lastInput=now();ensurePage();}
   updateControls();return true;
  },
  status(){return {configured:ready,choice:choice||'unset',enabled:allowed(),blocked:blocked(),browserChoice:browserChoice()||'unset'};},
  destroy(){flush();dead=true;clear();for(const remove of listeners)remove();root.clearInterval(interval);controls.clear();},
  mountPrivacy(container){
   if(!container||!root.document)return;
   const box=root.document.createElement('section');box.className='metrics-privacy';box.setAttribute('aria-label','Настройки статистики');
   const title=root.document.createElement('strong');title.textContent='Статистика посещений Атласа';
   const desc=root.document.createElement('p');desc.textContent='Можно разрешить учёт сеансов, разделов и времени. Чтобы отличать повторные посещения, Атлас с вашего разрешения сохранит случайный код этого браузера на 90 дней. Настройку можно изменить в любой момент.';
   const status=root.document.createElement('span');status.className='metrics-privacy-status';status.setAttribute('aria-live','polite');
   const yes=root.document.createElement('button');yes.type='button';yes.textContent='Только сеансы';yes.addEventListener('click',()=>api.consent('allow'));
   const withBrowser=root.document.createElement('button');withBrowser.type='button';withBrowser.textContent='Сеансы и браузер';withBrowser.addEventListener('click',()=>api.consent('allow-browser'));
   const no=root.document.createElement('button');no.type='button';no.textContent='Без статистики';no.addEventListener('click',()=>api.consent('deny'));
   const buttons=root.document.createElement('div');buttons.append(yes,withBrowser,no);box.append(title,desc,status,buttons);container.append(box);
   const update=()=>{
     const s=api.status();
     box.classList.toggle('metrics-privacy-decided',s.choice!=='unset'||s.blocked);
     status.textContent=!s.configured?'Статистика ещё не подключена':s.blocked?'Сбор отключён настройкой приватности браузера':s.enabled?(s.browserChoice==='allow'?'Учитываются сеансы и повторные посещения.':'Учитываются только сеансы.'):s.choice==='deny'?'Статистика отключена':'Выбор ещё не сделан, сбор отключён';
     yes.disabled=withBrowser.disabled=!s.configured||s.blocked;
     yes.setAttribute('aria-pressed',String(s.enabled&&s.browserChoice!=='allow'));
     withBrowser.setAttribute('aria-pressed',String(s.enabled&&s.browserChoice==='allow'));
     no.setAttribute('aria-pressed',String(!s.enabled&&s.choice==='deny'));
   };controls.add(update);update();return box;
  }
 };
 for(const type of ['pointerdown','keydown','scroll'])listen(root,type,()=>{lastInput=now();if(allowed())ensurePage();},{passive:true});
 listen(root.document,'visibilitychange',()=>{if(root.document.visibilityState==='hidden')flush();else{tickAt=lastInput=now();if(allowed())ensurePage();}});
 listen(root,'pagehide',flush);
 listen(root,'storage',e=>{
   if(e.key===null||e.key===consentKey){
     const newChoice=storage('localStorage','getItem',consentKey);
     if(newChoice!==choice){choice=newChoice;clear();}
     if(choice!=='allow'||blocked())forgetBrowser();
     if(allowed())ensurePage();
     updateControls();
   }else if(e.key===browserChoiceKey){
     if(e.oldValue==='allow'&&browserChoice()!=='allow'){for(const controller of pending)controller.abort();pending.clear();}
     updateControls();
   }
 });
 if(choice!=='allow'||blocked())forgetBrowser();
 const interval=root.setInterval(tick,1000);if(allowed())ensurePage();return api;
}
root.AtlasMetrics=Object.freeze({init,version:'0.2.0'});
})(globalThis);

