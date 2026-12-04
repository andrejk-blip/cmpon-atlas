// Keep the point on the inspected level under the pointer throughout a rotation.
export function attachCityInput(scene){
  const svg=scene.svg, pointers=new Map();
  let drag=null,lastTap=null,hoverId='',hoverPoint=null,tipTimer=0,tipOpen=false;
  const local=e=>{const box=svg.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top];};
  const cellAt=e=>{const el=(e.target||e).closest?.('[data-cell],[data-pick-owner]');return el?.getAttribute('data-cell')||el?.getAttribute('data-pick-owner')||'';};
  const center=([a,b])=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const distance=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function hideTip(){
    clearTimeout(tipTimer);hoverId='';hoverPoint=null;
    if(tipOpen){scene.cb.tip(null);tipOpen=false;}
  }
  function hover(e,at){
    if(e.pointerType==='touch'||scene.flight)return;
    const id=cellAt(e),n=scene.sheet?.byId.get(id);
    const terrain=n?.kind==='frame'&&!e.target.closest?.('[data-pick-owner]');
    if(!id||(scene.view==='city'&&(terrain||n?.kind==='note'&&!n.label))){hideTip();return;}
    hoverPoint=at;
    if(id===hoverId)return;
    hideTip();hoverPoint=at;hoverId=id;
    tipTimer=setTimeout(()=>{
      if(drag||!svg.isConnected||!hoverPoint)return;
      tipOpen=true;scene.cb.tip(id,...hoverPoint);
    },240);
  }
  function finish(){
    const locked=document.pointerLockElement===svg, captured=[...pointers.keys()];
    scene.applyOrbitInput();drag=null;pointers.clear();delete svg.dataset.gesture;
    for(const id of captured){if(svg.hasPointerCapture?.(id))svg.releasePointerCapture(id);}
    if(locked)document.exitPointerLock();
    scene.settleCamera();hideTip();
  }
  function rotate(dx,dy){
    if(!drag||!drag.orbit||(!dx&&!dy))return;
    if(!drag.moved&&Math.hypot(dx,dy)<.1)return;
    drag.moved=true;scene.queueOrbit(dx*.0047,dy*.0034,drag.world,drag.anchor);
  }
  function startLock(){
    if(!svg.requestPointerLock||document.pointerLockElement)return;
    try {const response=svg.requestPointerLock();response?.catch?.(()=>{});}
    catch { /* The same anchored gesture continues with pointer capture. */ }
  }
  svg.addEventListener('contextmenu',e=>e.preventDefault());
  svg.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==2)return;
    const cam=scene.cameraGeometry();if(!cam)return;
    if(pointers.has(e.pointerId))return;
    e.preventDefault();scene.stopFlight();hideTip();
    const target=scene.resolvePress(e);const at=local(e);pointers.set(e.pointerId,at);
    svg.focus({preventScroll:true});
    try{svg.setPointerCapture(e.pointerId);}catch{}
    if(pointers.size>1){if(drag)drag.moved=true;lastTap=null;return;}
    const orbit=e.button===2&&scene.view==='city';
    drag={start:at,last:at,anchor:at,world:cam.unproject(at,scene.focusRect?.orbitZ),cell:cellAt(target),
      moved:false,orbit,pick:e.button===0,locked:false,button:e.button};
    svg.dataset.gesture=orbit?'orbit':'pan';
    if(orbit)startLock();
  });
  svg.addEventListener('pointermove',e=>{
    const at=local(e);
    if(!pointers.has(e.pointerId)){if(!drag)hover(e,at);return;}
    const before=[...pointers.values()];pointers.set(e.pointerId,at);
    if(!drag)return;
    if(pointers.size===2){
      const after=[...pointers.values()],a=center(before),b=center(after);
      if(distance(before)>1)scene.scale(distance(after)/distance(before),a);
      scene.pan(b[0]-a[0],b[1]-a[1]);drag.moved=true;return;
    }
    if(pointers.size!==1||document.pointerLockElement===svg)return;
    if(!drag.moved&&Math.hypot(at[0]-drag.start[0],at[1]-drag.start[1])<3)return;
    const dx=at[0]-drag.last[0],dy=at[1]-drag.last[1];
    if(drag.orbit)rotate(dx,dy);
    else {drag.moved=true;scene.pan(dx,dy);}
    drag.last=at;
  });
  // Pointer Lock supplies relative movement; processing pointermove as well would double rotation.
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===svg&&drag?.orbit)rotate(e.movementX||0,e.movementY||0);
  });
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===svg){
      if(drag?.orbit)drag.locked=true;else document.exitPointerLock();
    }else if(drag?.locked)finish();
  });
  function up(e,cancel=false){
    if(!pointers.has(e.pointerId))return;
    const gesture=drag;pointers.delete(e.pointerId);
    if(!cancel&&gesture&&!gesture.moved&&gesture.pick){
      const id=gesture.cell,at=local(e),now=e.timeStamp;
      if(id){
        const repeat=lastTap?.id===id&&now-lastTap.time<380&&Math.hypot(at[0]-lastTap.at[0],at[1]-lastTap.at[1])<12;
        if(repeat){const obj=scene.sheet?.byId.get(id)||scene.sheet?.edges.find(edge=>edge.id===id);if(obj)scene.flyTo(obj);}
        lastTap=repeat?null:{id,time:now,at};scene.pickCell(id);
      }else{lastTap=null;scene.cb.clear?.();}
    }else lastTap=null;
    const remaining=[...pointers.entries()][0];
    if(remaining&&pointers.size===1){const at=remaining[1];drag={last:at,start:at,moved:true,orbit:false,pick:false};svg.dataset.gesture='pan';}
    else if(!remaining)finish();
  }
  svg.addEventListener('pointerup',e=>up(e));
  svg.addEventListener('pointercancel',e=>up(e,true));
  svg.addEventListener('lostpointercapture',e=>{
    // A successful Pointer Lock supersedes capture.
    if(drag?.orbit&&(drag.locked||document.pointerLockElement===svg))return;
    if(pointers.has(e.pointerId))up(e,true);
  });
  document.addEventListener('mouseup',e=>{if(e.button===2&&drag?.orbit)finish();});
  svg.addEventListener('pointerleave',hideTip);
  window.addEventListener('blur',()=>{if(drag)finish();else hideTip();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(drag)finish();else hideTip();}});
  svg.addEventListener('wheel',e=>{
    if(!e.deltaY)return;e.preventDefault();hideTip();scene.stopFlight();
    const units=e.deltaMode===1?16:e.deltaMode===2?svg.clientHeight:1;
    const amount=Math.max(-220,Math.min(220,e.deltaY*units));
    scene.scale(Math.exp(-amount*(e.ctrlKey?.009:.0024)),local(e));
  },{passive:false});
  svg.addEventListener('keydown',e=>{
    const id=cellAt(e);
    if((e.key==='Enter'||e.key===' ')&&id){e.preventDefault();scene.pickCell(id);return;}
    if(e.key==='Escape'){hideTip();if(drag)finish();return;}
    const offsets={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]};
    if(Object.hasOwn(offsets,e.key)){
      e.preventDefault();hideTip();if(e.shiftKey&&scene.view==='city'&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))scene.stepCamera(e.key==='ArrowLeft'?'left':'right');
      else {scene.stopFlight();scene.pan(...offsets[e.key]);}return;
    }
    if(e.key==='Home'){e.preventDefault();scene.stepCamera('fit');}
    if(['+','=','-'].includes(e.key)){e.preventDefault();scene.stepCamera(e.key==='-'?'out':'in');}
  });
  return {hideTip};
}
