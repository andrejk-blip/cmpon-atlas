const controllers=new WeakMap();

export function writeCityTip(tip,id,kind,title,detail,x,y){
  if(!id){tip.hidden=true;delete tip.dataset.object;return;}
  if(tip.dataset.object!==id){
    tip.replaceChildren();
    for(const [tag,value] of [['small',kind],['strong',title],['span',detail]]){
      if(!value)continue;
      const line=document.createElement(tag);line.textContent=value;tip.append(line);
    }
    tip.dataset.object=id;
  }
  tip.hidden=false;
  const box=tip.parentElement,tw=tip.offsetWidth,th=tip.offsetHeight;
  const left=x+16+tw<=box.clientWidth-6?x+16:x-tw-14;
  const top=y+16+th<=box.clientHeight-6?y+16:y-th-14;
  tip.style.left=Math.max(6,Math.min(left,box.clientWidth-tw-6))+'px';
  tip.style.top=Math.max(6,Math.min(top,box.clientHeight-th-6))+'px';
}

export function updateMotionControl(button,scene){
  if(!button)return;
  const paused=scene.paused||scene.reducedMotion;
  const label=scene.reducedMotion?'Движение отключено в настройках устройства':paused?'Возобновить движение':'Приостановить движение';
  button.dataset.paused=String(paused);button.setAttribute('aria-label',label);
  button.title=label;button.disabled=scene.reducedMotion;
}

export function bindCityScreen(panel,button){
  if(!panel||!button)return;
  let state=controllers.get(panel);
  if(state){state.button=button;button.onclick=state.toggle;state.paint();return;}
  let active=false,native=false,oldFocus=null,oldY=0,oldX=0,ticket=0;
  const outside=[],ancestors=[];
  state={button,paint,toggle};controllers.set(panel,state);
  const fullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement;
  function isolateViewport(){
    for(let child=panel;child.parentElement&&child!==document.body;child=child.parentElement){
      const parent=child.parentElement;
      if(parent!==document.body){parent.classList.add('city-screen-ancestor');ancestors.push(parent);}
      for(const sibling of parent.children){
        if(sibling===child||sibling.matches('script,style,link,template'))continue;
        sibling.classList.add('city-screen-sibling');outside.push(sibling);
      }
    }
  }
  function paint(){
    const b=state.button,label=active?'Выйти из полного экрана':'На весь экран';
    b.title=label+' (F)';b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(active));
    const caption=b.querySelector('.city-fs-name');if(caption)caption.textContent=active?'Свернуть':label;
    panel.classList.toggle('city-screen-on',active);
    document.documentElement.classList.toggle('city-screen-open',active);
  }
  function end(){
    if(!active)return;
    ++ticket;active=false;native=false;paint();
    for(const el of outside.splice(0))el.classList.remove('city-screen-sibling');
    for(const el of ancestors.splice(0))el.classList.remove('city-screen-ancestor');
    delete panel.dataset.screenMode;
    window.scrollTo(oldX,oldY);
    (oldFocus?.isConnected?oldFocus:state.button)?.focus({preventScroll:true});
  }
  async function leave(){
    if(fullscreen()===panel){
      try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch{}
    }
    end();
  }
  async function toggle(){
    if(active){await leave();return;}
    if(fullscreen()&&fullscreen()!==panel)return;
    const token=++ticket;
    oldFocus=document.activeElement;oldX=window.scrollX;oldY=window.scrollY;
    active=true;panel.dataset.screenMode='window';isolateViewport();paint();
    try{
      const request=panel.requestFullscreen||panel.webkitRequestFullscreen;
      if(request)await request.call(panel);
      if(token!==ticket||!active){if(fullscreen()===panel)await leave();return;}
      if(fullscreen()===panel){native=true;panel.dataset.screenMode='native';}
    }catch{ /* The fixed viewport layout also works in embedded browsers. */ }
    if(active)panel.querySelector('svg[tabindex="0"]')?.focus({preventScroll:true});
  }
  function changed(){
    if(fullscreen()===panel){native=true;panel.dataset.screenMode='native';}
    else if(native)end();
  }
  document.addEventListener('fullscreenchange',changed);
  document.addEventListener('webkitfullscreenchange',changed);
  document.addEventListener('keydown',e=>{
    if(active&&e.key==='Escape'){e.preventDefault();leave();return;}
    if(!active&&!panel.contains(e.target))return;
    if(e.key.toLowerCase()==='f'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!e.target.closest?.('input,textarea,select,[contenteditable=true]')){
      e.preventDefault();toggle();
    }
    if(active&&e.key==='Tab'){
      const controls=[...panel.querySelectorAll('button:not(:disabled), select:not(:disabled), [tabindex="0"]')].filter(el=>el.getClientRects().length);
      if(!controls.length)return;
      const first=controls[0],last=controls.at(-1),cur=document.activeElement;
      if((e.shiftKey&&cur===first)||(!e.shiftKey&&cur===last)||!panel.contains(cur)){
        e.preventDefault();(e.shiftKey?last:first).focus();
      }
    }
  });
  // The matrix replaces its children when opening a card. Keep its fullscreen
  // target stable while inspecting cells, and leave when the user changes sections.
  if(panel.id==='app')new MutationObserver(()=>{
    if(active&&!panel.querySelector('#matrix-source-map'))leave();
  }).observe(panel,{childList:true});
  button.onclick=toggle;paint();
}
