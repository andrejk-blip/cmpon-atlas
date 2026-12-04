export {mountCityActions} from './neoseoul/activity-controls.js?v=life3';
import {ANALYTICS_ID,mountBrainActivity,printBrainNumber} from './neoseoul/electronic-brain.js?v=life3';
import {MONITORING_ID} from './neoseoul/monitor-hub.js?v=life3';
import {createMonitoringActivity} from './neoseoul/monitor-expeditions.js?v=life3';
import {createSdrSkyport,sdrSkyportInspection} from './neoseoul/sdr-skyport.js?v=depth1';
import {mountSpireLife} from './neoseoul/spire-life.js?v=spirelife1';
import {attachCityInput} from './neoseoul/city-input.js?v=depth1';
import {OrbitView} from './neoseoul/orbit-view.js?v=cast2';
import {buildingMesh} from './neoseoul/orbit-mesh.js?v=cutaway1';
import {maskRole} from './neoseoul/role-occlusion.js?v=cast2';
import {cityDistrictSheet} from './neoseoul/district-layout.js?v=districts1';
import {districtIds} from './neoseoul/district-visits.js?v=districts1';
import {accessZones} from './neoseoul/access-zones.js?v=cutaway1';
import {accessPerimeterParts,accessOccluders} from './neoseoul/access-perimeter.js?v=cutaway1';
import {createAccessStaff} from './neoseoul/access-staff.js?v=cutaway1';
import {createMaintenanceCrews} from './neoseoul/maintenance-crews.js?v=infra1';
import {undercityInspection} from './neoseoul/undercity.js?v=cutaway1';
export {mountCityVisits} from './neoseoul/city-visits.js?v=districts1';
import {createStreetLife} from './neoseoul/street-life.js?v=depth1';
import {createAirTraffic} from './neoseoul/air-traffic.js?v=port1';
import {createAerialFigures} from './neoseoul/aerial-figures.js?v=orbit1';
import {drawSystemIsland,islandHull} from './neoseoul/system-island.js?v=cutaway1';
import {NSUD_ID} from './neoseoul/nsud-complex.js?v=island1';
import {createNsudActivity} from './neoseoul/nsud-aviation.js?v=orbit1';
import {createNightLights,reactionDuration} from './neoseoul/illumination.js?v=sky1';
import {createTransit} from './neoseoul/transit.js?v=life1';
import {buildingProfile,drawBuilding,frameBuilding,SDR_LANDMARK_ID} from './city-buildings.js?v=districts1';
import {recordProfile,recordVisualVersion} from './neoseoul/records-complex.js?v=modules1';
import {ADDRESS_ID,DATA_SWITCH_ID,mountNetworkModels} from './neoseoul/network-models.js?v=modules1';
import {characterFor} from './neoseoul/characters.js?v=depth1';
import {mountRoleFigure} from './neoseoul/role-volume.js?v=cast2';
import {MARKET_ACTOR,cityName,cityFootprint,streetViews} from './neoseoul/city-places.js?v=districts1';
import {MAIN,bounds,flatPlate,nativePlate,placeName} from './source-book.js?v=depth1';

const NS='http://www.w3.org/2000/svg';
const colors={system:'#61ebe5',channel:'#79c8e3',gateway:'#e8b078',secure:'#ba9ce8',open:'#7ccdb2',group:'#748da4'};
const dark='#090f22';
const initialAngle=-.15, initialPitch=.86;
export const maxCityZoom=72;
const create=(name,attrs={},text)=>{
  const e=document.createElementNS(NS,name);
  for(const [k,v] of Object.entries(attrs))if(v!=null)e.setAttribute(k,v);
  if(text!==undefined)e.textContent=text;
  return e;
};
let pavingSerial=0;
function pavingPattern(defs){
  const id='city-paving-'+(++pavingSerial);
  const pattern=create('pattern',{id,patternUnits:'userSpaceOnUse',width:48,height:32});
  pattern.append(
    create('path',{d:'M0 0H48M0 8H48M0 16H48M0 24H48M0 0V8M16 0V8M32 0V8M8 8V16M24 8V16M40 8V16M0 16V24M16 16V24M32 16V24M8 24V32M24 24V32M40 24V32',fill:'none',stroke:'#0b1722','stroke-width':.18,opacity:.57}),
    create('rect',{x:.2,y:.2,width:15.6,height:7.6,fill:'#cfd7c9',opacity:.038}),
    create('rect',{x:24.2,y:24.2,width:15.6,height:7.6,fill:'#101e2c',opacity:.10})
  );
  defs.append(pattern);
  return 'url(#'+id+')';
}
const pt=([x,y])=>x.toFixed(2)+','+y.toFixed(2);
const points=arr=>arr.map(pt).join(' ');
const polygon=(root,arr,attrs)=>root.appendChild(create('polygon',{points:points(arr),...attrs}));
const polyline=(root,arr,attrs)=>root.appendChild(create('polyline',{points:points(arr),fill:'none',...attrs}));
const caps=(v,min,max)=>Math.min(max,Math.max(min,v));
function tone(hex,k){return '#'+[1,3,5].map(i=>caps(Math.round(parseInt(hex.slice(i,i+2),16)*k),0,255).toString(16).padStart(2,'0')).join('');}
function crop(s,n){return s.length>n?s.slice(0,n-1).trimEnd()+'…':s;}
const priorities=['ГИС ЦАП','Распространение данных','Обработка','ХД','Сбор','ЕРН','ЕСИА','Мониторинг','ЛК сотрудника','ЛК респондента','Портал ОСИ/ЕМИСС 2.0','АД и БД','Витрина НСУД','СУР (Система управления ресурсами)','Сайт ТОГС'];
function resolveColor(n){
  if(n.kind==='frame')return colors[n.frame]||colors.group;
  if(n.externalColor)return '#e5a89d';
  if(n.kind==='actor')return '#e4cb98';
  if(n.kind==='document')return '#b5c5d0';
  if(n.kind==='store')return '#92bfda';
  if(n.frames?.some(f=>f.frame==='secure'))return '#beb2df';
  if(n.frames?.some(f=>f.frame==='gateway'))return '#edc283';
  if(n.inside===false)return '#a2b3c9';
  return '#91c9ce';
}
function footprint(n,margin=0){
  return [[n.x+margin,n.y+margin],[n.x+n.w-margin,n.y+margin],[n.x+n.w-margin,n.y+n.h-margin],[n.x+margin,n.y+n.h-margin]];
}
function spireApproach(base,facade){
  return {x:base.x+base.w*(facade?.357:.445),y:base.y+base.h*(facade?.647:.864),
    z:facade?77:5.5,angle:facade?-.12:-1.17,pitch:facade?.53:1.13,width:facade?79:88,height:facade?57:59};
}

// Fit the actual section, including the lowest shard and the crown of the SDR tower.
function sectionOverview(sheet){
  const island=sheet.system,mesh=islandHull(island);
  const angle=-.38,pitch=.43,co=Math.cos(angle),si=Math.sin(angle),sy=Math.sin(pitch),sz=Math.cos(pitch);
  const cx=island.x+island.w/2,cy=island.y+island.h/2;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  function extend([x,y,z=0]){
    const u=(x-cx)*co-(y-cy)*si,v=((x-cx)*si+(y-cy)*co)*sy-z*sz;
    left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
  }
  for(const face of mesh.faces)for(const vertex of face.p)extend(vertex);
  for(const n of sheet.nodes){
    if(!n.inside||n.caption)continue;
    const landmark=frameBuilding(n),base=landmark?.footprint||cityFootprint(n);
    const height=landmark?.profile[1]||buildingProfile(n)?.[1];
    if(height)for(const point of footprint(base))extend([...point,height]);
  }
  const u=(left+right)/2,z=-Math.min(island.w,island.h)*.23,v=((top+bottom)/2+z*sz)/sy;
  return {x:cx+u*co+v*si,y:cy-u*si+v*co,z,angle,pitch,width:right-left,height:bottom-top};
}
// Use the projected tower silhouette for flights passing behind its stepped crown.
function convexOutline(points){
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function half(list){
    const side=[];
    for(const p of list){
      while(side.length>1){
        const a=side.at(-2),b=side.at(-1);
        if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
        side.pop();
      }
      side.push(p);
    }
    side.pop();return side;
  }
  const lower=half(points);
  return lower.concat(half(points.reverse()));
}
function splitLabel(s,width,max=6){
  const words=s.split(/\s+/),lines=[''];for(const w of words){const k=lines.length-1,old=lines[k];if(old&&old.length+1+w.length>width){lines.push(w);}else lines[k]=old?old+' '+w:w;}
  if(lines.length>max){lines.length=max;lines[max-1]=crop(lines[max-1],Math.max(3,width-1))+'…';}
  return lines;
}
export class SourceScene{
  constructor(svg,cb){
    this.svg=svg;this.cb=cb;this.view='city';this.zoom=1;this.origin=[0,0];this.angle=initialAngle;this.pitch=initialPitch;
    this.focusRect=null;this.pick='';this.flowMode='all';this.state={};
    this.frameHandle=0;this.elapsedMs=0;this.lastFrame=null;this.dirty=true;this.cameraPending=false;
    this.inView=true;this.paused=false;this.reducedQuery=matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion=this.reducedQuery.matches;this.transit=createTransit();this.motionLayers=[];
    try{this.paused=localStorage.getItem('sut.city.paused')==='1';}catch{}
    this.orbitView=new OrbitView();this.input=attachCityInput(this);
    document.fonts?.ready.then(()=>this.invalidate());
    document.fonts?.addEventListener('loadingdone',()=>this.invalidate());
    new ResizeObserver(()=>{this.viewportWidth=svg.clientWidth;this.viewportHeight=svg.clientHeight;this.invalidate();}).observe(svg);
    new IntersectionObserver(entries=>{
      this.inView=entries[entries.length-1].isIntersecting;
      this.visibilityChanged();
    }).observe(svg);
    this.reducedQuery.addEventListener('change',()=>{
      this.reducedMotion=this.reducedQuery.matches;if(this.reducedMotion)this.finishFlight();
      this.resumeReaction();this.invalidate();this.cb.motion?.();
    });
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)this.inView=this.onScreen();
      this.visibilityChanged();
    });
  }
  onScreen(){
    const r=this.svg.getBoundingClientRect();
    return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
  }
  visibilityChanged(){
    this.lastFrame=null;
    if(document.hidden||!this.inView||!this.svg.isConnected){
      cancelAnimationFrame(this.frameHandle);this.frameHandle=0;this.svg.dataset.life='off';return;
    }
    this.invalidate();
  }
  setPaused(on){
    this.paused=Boolean(on);this.lastFrame=null;
    try{localStorage.setItem('sut.city.paused',this.paused?'1':'0');}catch{}
    this.resumeReaction();this.invalidate();this.cb.motion?.();
  }
  wake(checkView=false){
    if(this.frameHandle||document.hidden||!this.svg.isConnected)return;
    // Input after restoring a tab or scrolling the inspector can precede the observer callback.
    if(checkView&&!this.inView)this.inView=this.onScreen();
    if(this.inView)this.frameHandle=requestAnimationFrame(time=>this.frame(time));
  }
  frame(time){
    this.frameHandle=0;
    if(!this.inView||document.hidden||!this.svg.isConnected){this.lastFrame=null;return;}
    const running=this.view==='city'&&!this.paused&&!this.reducedMotion;
    if(running&&this.lastFrame!==null)this.elapsedMs+=Math.min(80,Math.max(0,time-this.lastFrame));
    this.lastFrame=time;
    const active=this.activation;
    if(active&&!active.still&&this.elapsedMs-active.start>=active.duration)this.activation=null;
    this.applyOrbitInput();
    if(this.flight)this.advanceFlight(time);
    const liveOrbit=this.cameraPending&&!this.dirty;
    if(this.dirty){this.dirty=false;this.cameraPending=false;this.draw();}
    else if(this.cameraPending){this.cameraPending=false;this.presentCamera(time);}
    const moving=this.street?.needsMotion||this.transit.moving||this.motionLayers.some(layer=>layer.moving);
    if(running&&moving){
      if(this.street?.needsMotion&&!(liveOrbit&&this.orbitView.active))this.street.tick(this.elapsedMs);
      if(this.transit.moving)this.transit.tick(this.elapsedMs);
      for(const layer of this.motionLayers)if(layer.moving&&!(liveOrbit&&this.orbitView.active&&layer.reproject))layer.tick(this.elapsedMs);
    }
    if(this.flight||this.dirty||this.cameraPending||running&&moving)this.wake();
    else this.lastFrame=null;
  }
  invalidate(){this.dirty=true;this.wake(true);}
  settleCamera(delay=70){
    clearTimeout(this.settleTimer);
    this.settleTimer=setTimeout(()=>{if(this.fastView&&!this.flight&&!this.svg.dataset.gesture){this.fastView=false;this.invalidate();}},delay);
  }
  cameraChanged(){
    this.cameraPending=true;this.fastView=true;this.settleCamera(100);this.wake(true);
  }
  presentCamera(time){
    const from=this.paintCamera,to=this.cameraGeometry();
    if(!from||!to||!this.renderRoot){this.draw();return;}
    const yaw=to.si*from.co-to.co*from.si;
    const at=to.project([from.cx,from.cy]),ratio=to.k/from.k;
    // The full-sheet mesh also supplies parcels entering a previously cropped close-up.
    const moved=Math.abs(at[0]-from.ox)>to.w*.12||Math.abs(at[1]-from.oy)>to.h*.12||ratio<.87||ratio>1.3;
    const turning=Math.abs(yaw)>.00001||Math.abs(to.sz-from.sz)>.00001||to.co*from.co+to.si*from.si<0;
    if(this.view==='city'&&(this.orbitView.active||turning||moved)){
      if(!this.orbitView.frame(to)){this.draw();return;}
    }else{
      // A translation and a uniform zoom move the entire orthographic picture exactly.
      const scale=ratio;
      this.renderRoot.setAttribute('transform','matrix('+[scale,0,0,scale,at[0]-scale*from.ox,at[1]-scale*from.oy].join(' ')+')');
    }
    this.reportCamera(to);
  }
  reportCamera(cam){
    if(cam.percent===this.lastPercent)return;
    this.lastPercent=cam.percent;this.cb.camera?.({percent:cam.percent,angle:this.angle});
  }
  async setSheet(sheet){
    this.stopFlight();this.transit.clear();
    const city=sheet.main&&!sheet.oct;
    this.citySheet=cityDistrictSheet(sheet);
    const layout=this.citySheet;
    this.street=city?createStreetLife(layout):null;this.air=city?createAirTraffic(layout):null;
    this.figures=city?createAerialFigures(layout):null;this.showcase=city?createNsudActivity(layout):null;
    this.patrol=city?createMonitoringActivity(layout):null;
    this.accessStaff=city?createAccessStaff(layout):null;
    this.accessParts=city?accessPerimeterParts(layout):[];
    this.parcels=city?new Map(accessZones(layout).map(zone=>[zone.frame.id,zone])):new Map();
    this.crews=city?createMaintenanceCrews(layout):null;
    this.skyport=city?createSdrSkyport():null;
    this.brainRequest=null;this.motionLayers=[];this.activation=null;
    this.sheet=sheet;this.plate=null;this.focusRect=null;this.origin=[0,0];this.zoom=1;this.angle=initialAngle;this.pitch=initialPitch;
    this.invalidate();
    if(sheet.main){const plate=await flatPlate(sheet);if(this.sheet===sheet&&plate){this.plate=plate;this.invalidate();}}
  }
  setState(s){
    this.applyOrbitInput();
    const changed=this.view!==s.view||this.pick!==(s.cell||'');
    if(this.view!==s.view){this.stopFlight();this.lastFrame=null;}
    this.input.hideTip();this.state=s;this.view=s.view;this.pick=s.cell||'';
    if(changed){this.inspectingFlyer=false;this.startReaction(this.pick);}
    this.invalidate();
  }
  startReaction(id){
    this.activation=null;
    if(!id||this.view!=='city'||!this.sheet?.main||this.sheet.oct)return;
    if(id===NSUD_ID)this.showcase?.activate(this.elapsedMs);
    if(id===ANALYTICS_ID)this.printNumber();
    if(id===MONITORING_ID)this.patrol?.activate(this.elapsedMs);
    if(id===SDR_LANDMARK_ID)this.skyport?.inspect(this.elapsedMs,this.paused||this.reducedMotion);
    const node=this.sheet.byId.get(id);
    const kind=id===SDR_LANDMARK_ID?'spire':node&&buildingProfile(node)?.[0];
    const duration=reactionDuration(kind);
    if(duration)this.activation={id,start:this.elapsedMs,duration,still:this.paused||this.reducedMotion};
  }
  resumeReaction(){
    if(this.activation?.still&&!this.paused&&!this.reducedMotion){
      this.activation.start=this.elapsedMs;
      this.activation.still=false;
    }
  }
  pickCell(id){
    // A repeat tap can replay the building even when its existing card stays open.
    if(id===this.pick){this.startReaction(id);this.invalidate();}
    this.cb.pick(id);
  }
  resolvePress(event){
    if(!this.orbitView.active||event.button!==0)return event.target;
    this.fastView=false;clearTimeout(this.settleTimer);this.cameraPending=false;this.dirty=false;this.draw();
    return document.elementFromPoint(event.clientX,event.clientY)||event.target;
  }
  reset(){this.orbitInput=null;this.stopFlight();this.focusRect=null;this.zoom=1;this.origin=[0,0];this.angle=initialAngle;this.pitch=initialPitch;this.invalidate();}
  projectedFocus(target){
    const co=Math.cos(this.angle),si=Math.sin(this.angle),sy=Math.sin(this.pitch),sz=Math.cos(this.pitch);
    const points=[];
    function add([x,y],z=0){points.push({x:x*co-y*si,y:(x*si+y*co)*sy-z*sz,w:0,h:0});}
    const single=!target.pts;
    for(const point of target.pts||[])add(point);
    // Include each physical terminal from pavement to roof at the current orbit angle.
    // An endpoint attached to a perimeter names a region, not a city-sized building.
    const terminals=single?[target.id]:new Set([target.source,target.target]);
    for(const id of terminals){
      const n=this.citySheet.byId.get(id);
      if(!n||n.caption)continue;
      const frame=this.sheet.key===MAIN?frameBuilding(n):null;
      const spire=frame?.profile[0]==='spire';
      if(!frame&&!['node','store','actor','document'].includes(n.kind))continue;
      const ground=frame?.footprint||cityFootprint(n);
      const top=frame?.profile[1]??buildingProfile(n)?.[1]??(n.kind==='actor'?n.h:Math.min(35,n.h*.5));
      for(const corner of footprint(ground)){add(corner);add(corner,spire?top*.22:top*1.12);}
      if(spire)add([ground.x+ground.w*.502,ground.y+ground.h*.515],top);
    }
    const box=bounds(points);
    const focusGround=single&&this.sheet.key===MAIN?(frameBuilding(target)?.footprint||(target.id===MARKET_ACTOR?cityFootprint(target):null)):null;
    const minWidth=single?(focusGround?focusGround.w*1.6:target.w*1.48):this.sheet.bounds.w*.13;
    const u=box.x+box.w/2,v=(box.y+box.h/2)/sy;
    const w=Math.max(box.w*1.12,minWidth),h=Math.max(box.h*(single?1.23:1.15),minWidth*.52);
    return {x:u*co+v*si-w/2,y:-u*si+v*co-h/2,w,h,projected:true};
  }
  focus(n,view=this.view){
    this.stopFlight();
    if(!n){this.reset();return;}
    if(view==='city')n=this.citySheet.byId.get(n.id)||this.citySheet.edges.find(edge=>edge.id===n.id)||n;
    if(view==='city'&&this.sheet.main&&!this.sheet.oct&&characterFor(n)&&!buildingProfile(n)){
      this.focusDetail({...this.streetPose(n),angle:this.angle,pitch:this.pitch});return;
    }
    const street=streetViews[(frameBuilding(n)?.profile||buildingProfile(n))?.[0]];
    const landmark=this.sheet.main&&!this.sheet.oct&&(n.id===SDR_LANDMARK_ID||n.id===NSUD_ID||n.id===ADDRESS_ID||n.id===DATA_SWITCH_ID||n.id===ANALYTICS_ID||n.id===MONITORING_ID||recordProfile(n));
    if(view==='city'&&(n.pts&&!n.annotation||landmark||street)){
      this.focusRect=this.projectedFocus(n);this.zoom=1;this.origin=[0,0];this.invalidate();return;
    }
    const r=n.pts?bounds(n.pts.map(([x,y])=>({x,y,w:0,h:0}))):n;
    const minSide=this.sheet.bounds.w*.13;
    const height=Math.max(r.h*1.18,minSide*.66),width=Math.max(r.w*1.16,minSide);
    this.focusRect={x:r.x+r.w/2-width/2,y:r.y+r.h/2-height/2,w:width,h:height};
    this.zoom=1;this.origin=[0,0];this.invalidate();
  }
  cameraGeometry(){
    const w=this.viewportWidth||this.svg.clientWidth,h=this.viewportHeight||this.svg.clientHeight,flat=this.view==='plan';
    if(!this.sheet||!w||!h)return null;
    const reference=flat&&this.plate?this.plate:this.sheet.bounds;
    const r=this.focusRect||reference;
    const fit=rect=>{
      const c=flat?1:Math.abs(Math.cos(initialAngle)),s=flat?0:Math.abs(Math.sin(initialAngle));
      const framed=!flat&&rect.projected;
      const width=framed?rect.w:c*rect.w+s*rect.h,height=framed?rect.h:(s*rect.w+c*rect.h)*(flat?1:Math.sin(initialPitch));
      return Math.min((w-(flat?10:w<500?24:48))/Math.max(width,1),(h-(flat?12:75))/Math.max(height,1));
    };
    const k=fit(r)*this.zoom,angle=flat?0:this.angle,co=Math.cos(angle),si=Math.sin(angle);
    const sy=flat?1:Math.sin(this.pitch),sz=flat?0:Math.cos(this.pitch);
    const cx=r.x+r.w/2,cy=r.y+r.h/2,ox=w/2+this.origin[0],oy=h/2+this.origin[1]+(flat?0:8);
    const project=([x,y],z=0)=>[ox+((x-cx)*co-(y-cy)*si)*k,oy+(((x-cx)*si+(y-cy)*co)*sy-z*sz)*k];
    const unproject=([x,y],z=0)=>{const u=(x-ox)/k,v=((y-oy)/k+z*sz)/sy;return [cx+u*co+v*si,cy-u*si+v*co];};
    return {w,h,r,k,co,si,sy,sz,cx,cy,ox,oy,project,unproject,relative:k/fit(reference),percent:Math.round(k/fit(reference)*100)};
  }
  scale(factor,anchor){
    const camera=this.cameraGeometry();if(!camera||!Number.isFinite(factor)||factor<=0)return;
    const point=anchor||[camera.w/2,camera.h/2],world=camera.unproject(point);
    const relative=camera.relative;
    const next=this.zoom*caps(factor,.45/relative,Math.max(maxCityZoom,relative)/relative);
    if(Math.abs(next-this.zoom)<.000001)return;
    this.zoom=next;
    const after=this.cameraGeometry().project(world);
    this.origin[0]+=point[0]-after[0];this.origin[1]+=point[1]-after[1];this.cameraChanged();
  }
  pan(dx,dy){if(!dx&&!dy)return;this.origin[0]+=dx;this.origin[1]+=dy;this.cameraChanged();}
  queueOrbit(dx,dy,world,anchor){
    const pending=this.orbitInput||(this.orbitInput={dx:0,dy:0,world,anchor});
    pending.dx+=dx;pending.dy+=dy;this.wake(true);
  }
  applyOrbitInput(){
    const step=this.orbitInput;if(!step)return;
    this.orbitInput=null;this.orbit(step.dx,step.dy,step.world,step.anchor);
  }
  orbit(amount,tilt,world,anchor){
    if(this.view!=='city')return;
    this.angle=Math.atan2(Math.sin(this.angle+amount),Math.cos(this.angle+amount));
    const depth=this.focusRect?.orbitZ||0;
    this.pitch=caps(this.pitch+tilt,depth<0 ? .21 : .47,1.30);
    const after=this.cameraGeometry().project(world,depth);
    this.origin[0]+=anchor[0]-after[0];this.origin[1]+=anchor[1]-after[1];this.cameraChanged();
  }
  turn(amount){
    const cam=this.cameraGeometry();if(!cam||!amount||this.view==='plan')return;
    const center=[cam.w/2,cam.h/2];
    this.orbit(amount,0,cam.unproject(center,this.focusRect?.orbitZ),center);
  }
  stopFlight(){this.flight=null;this.inspectingFlyer=false;this.visitKind='';}
  finishFlight(){
    if(!this.flight)return;
    const {end}=this.flight;this.applyPose(end);this.flight=null;this.fastView=false;this.invalidate();
  }
  pose(){
    const cam=this.cameraGeometry();if(!cam)return null;
    return {k:cam.k,world:cam.unproject([cam.w/2,cam.h/2]),angle:this.angle,pitch:this.pitch};
  }
  applyPose(pose){
    this.angle=pose.angle;this.pitch=pose.pitch;
    const before=this.cameraGeometry();if(!before)return;
    this.zoom*=pose.k/before.k;
    const now=this.cameraGeometry(),p=now.project(pose.world);
    this.origin[0]+=now.w/2-p[0];this.origin[1]+=now.h/2-p[1];
  }
  transition(change,duration){
    const start=this.pose();this.finishFlight();change();
    const end=this.pose();
    if(!start||!end||this.view!=='city'||this.reducedMotion||!this.paintCamera)return;
    const yaw=Math.atan2(Math.sin(end.angle-start.angle),Math.cos(end.angle-start.angle));
    this.flight={start,end,yaw,duration,started:performance.now()};
    this.applyPose(start);this.cameraChanged();
  }
  advanceFlight(now){
    const f=this.flight,t=caps((now-f.started)/f.duration,0,1);
    if(t>=1){this.finishFlight();return;}
    const u=t*t*(3-2*t),mix=(a,b)=>a+(b-a)*u;
    this.applyPose({k:Math.exp(mix(Math.log(f.start.k),Math.log(f.end.k))),
      world:f.start.world.map((v,i)=>mix(v,f.end.world[i])),pitch:mix(f.start.pitch,f.end.pitch),angle:f.start.angle+f.yaw*u});
    this.fastView=true;this.cameraPending=true;
  }
  flyTo(n){this.transition(()=>this.focus(n),340);}
  printNumber(){
    this.brainRequest=printBrainNumber(this.elapsedMs,this.brainRequest,this.paused||this.reducedMotion);
    return this.brainRequest.number;
  }
  actionsFor(node){
    if(this.view!=='city'||!this.sheet?.main||this.sheet.oct)return [];
    const street=node&&streetViews[(frameBuilding(node)?.profile||buildingProfile(node))?.[0]];
    if(street)return [['street-detail',street.label]];
    if(characterFor(node))return [['street-detail','Рассмотреть персонажа']];
    switch(node?.id){
      case SDR_LANDMARK_ID:return [['street','К входу'],['facade','К фасаду'],['boarding','Посмотреть посадку']];
      case ANALYTICS_ID:return [['print','Получить число']];
      case MONITORING_ID:return [['patrol','Начать осмотр']];
      default:return [];
    }
  }
  focusDetail({x,y,z,angle,pitch,width,height,orbitZ=Math.min(0,z)}){
    this.angle=angle;this.pitch=pitch;
    const cam=this.cameraGeometry();
    const world=cam.unproject(cam.project([x,y],z));
    this.focusRect={x:world[0]-width/2,y:world[1]-height/2,w:width,h:height,projected:true,orbitZ};
    this.zoom=1;this.origin=[0,0];this.invalidate();
  }
  streetPose(source){
    if(!source)return;
    const node=this.citySheet.byId.get(source.id)||source,monument=frameBuilding(node);
    const look=streetViews[(monument?.profile||buildingProfile(node))?.[0]];
    if(look){
      const lot=monument?.footprint||cityFootprint(node);
      return {...look,x:lot.x+lot.w*look.u,y:lot.y+lot.h*look.v,orbitZ:look.z};
    }
    if(characterFor(node)){
      const z=node.h*.47;
      return {x:node.x+node.w/2,y:node.y+node.h/2,z,orbitZ:z,
        angle:0,pitch:.49,width:node.h*1.38,height:node.h*1.1};
    }
  }
  focusStreetDetail(node){
    const pose=this.streetPose(node);
    if(pose)this.focusDetail(pose);
  }
  performAction(node,action){
    if(!this.actionsFor(node).some(item=>item[0]===action))return;
    let status='';
    if(action==='street-detail'){
      this.transition(()=>this.focusStreetDetail(node),350);
    }else if(action==='print'){
      status='Число на ленте — '+this.printNumber();
      this.transition(()=>{this.angle=-.15;this.pitch=.77;this.focus(node);},330);
    }else if(action==='patrol'){
      const target=this.patrol.activate(this.elapsedMs);
      if(target)status='Осмотр · '+target;
      this.transition(()=>{
        this.stopFlight();this.angle=-.15;this.pitch=.83;
        this.focusRect=this.patrol.focusRect(this.cameraGeometry(),this.elapsedMs);
        this.zoom=1;this.origin=[0,0];this.invalidate();
      },330);
    }else{
      const {footprint,profile}=frameBuilding(node);
      let pose;
      if(action==='boarding'){
        this.skyport.inspect(this.elapsedMs,this.paused||this.reducedMotion);
        pose=sdrSkyportInspection(footprint,profile[1]);
      }else{
        pose=spireApproach(footprint,action==='facade');
      }
      this.transition(()=>this.focusDetail(pose),350);
    }
    this.invalidate();this.reveal();return status;
  }
  inspectVisit(kind,animated=true){
    if(this.view!=='city'||!this.sheet?.main||this.sheet.oct||!this.cameraGeometry())return false;
    let pose;
    if(kind==='personnel-quarter'){
      const area=this.citySheet.byId.get(districtIds['personnel-exchange']);
      if(area)pose={x:area.x+area.w*.5,y:area.y+area.h*.5,z:12,orbitZ:12,
        angle:-.19,pitch:.74,width:area.w*1.14,height:area.h*1.05};
    }else if(Object.hasOwn(districtIds,kind))pose=this.streetPose(this.citySheet.byId.get(districtIds[kind]));
    else if(kind==='island-section'&&this.sheet.system)pose=sectionOverview(this.sheet);
    else if(kind==='spire-facade'){
      const tower=this.sheet.byId.get(SDR_LANDMARK_ID);
      if(tower)pose=spireApproach(frameBuilding(tower).footprint,true);
    }else if(['undercity','inner-halls','utility-junction'].includes(kind))pose=undercityInspection(this.sheet.system,kind);
    else if(['secure','gateway','channel','open'].includes(kind))pose=this.accessStaff?.inspection(kind,this.elapsedMs);
    else if(kind==='pedestrians')pose=this.street?.inspection();
    else if(kind==='cargo'||kind==='repair')pose=this.crews?.inspect(kind,this.elapsedMs);
    if(!pose)return false;
    this.stopFlight();
    const aim=()=>{
      this.inspectingFlyer=true;
      this.visitKind=kind;
      this.focusDetail(pose);
    };
    if(animated)this.transition(aim,360);else aim();
    this.reveal();
    return true;
  }
  inspectAirTaxi(){this.inspectFlyer(this.air);}
  inspectAerialFigure(){this.inspectFlyer(this.figures);}
  inspectFlyer(fleet){
    const camera=this.cameraGeometry(),pose=fleet?.inspectionPoint(this.paused||this.reducedMotion);
    if(!camera||!pose||this.view!=='city')return;
    const world=camera.unproject(camera.project([pose.x,pose.y],pose.z));
    const k=Math.min(5.4,camera.k/camera.relative*27);
    this.transition(()=>{
      this.inspectingFlyer=true;
      this.applyPose({world,k,angle:this.angle,pitch:this.pitch});
      this.invalidate();
    },320);
    this.reveal();
  }
  reveal(){
    const svg=this.svg;
    requestAnimationFrame(()=>{
      if(!svg.isConnected)return;
      const rect=svg.getBoundingClientRect();
      const visible=Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top);
      if(visible<Math.min(rect.height,innerHeight)*.75)
        svg.scrollIntoView({block:'center',behavior:this.reducedMotion?'instant':'smooth'});
    });
  }
  stepCamera(op){
    this.inspectingFlyer=false;
    const actions={fit:()=>this.reset(),left:()=>this.turn(-Math.PI/12),right:()=>this.turn(Math.PI/12),in:()=>this.scale(1.25),out:()=>this.scale(1/1.25)};
    if(actions[op])this.transition(actions[op],op==='fit'?280:155);
  }
  draw(){
    const svg=this.svg,flat=this.view==='plan',sheet=flat?this.sheet:this.citySheet;if(!sheet||!this.state.edgeVisible)return;
    if(flat&&!sheet.main&&!this.plate){try{this.plate=nativePlate(sheet);}catch{this.plate={fallback:true,...sheet.bounds};}}
    const cam=this.cameraGeometry();if(!cam)return;
    const {w,h,k,co,si,ox,oy,cx,cy,project}=cam;this.width=w;this.height=h;
    this.reportCamera(cam);this.paintCamera=cam;this.paintTime=performance.now();
    const depth=n=>(n.x+n.w/2)*si+(n.y+n.h/2)*co;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.dataset.sheet=sheet.key;svg.dataset.view=this.view;
    const root=create('g');const defs=create('defs');root.append(defs);
    const def=(id,col)=>{
      const m=create('marker',{id,viewBox:'0 0 8 8',refX:7,refY:4,markerWidth:5.2,markerHeight:5.2,orient:'auto-start-reverse'});
      m.append(create('path',{d:'M0 0 8 4 0 8 2 4Z',fill:col}));defs.append(m);
    };
    for(const [s,c] of Object.entries({wire:flat?'#485a60':'#8baebb',active:flat?'#a44714':'#ffce83',service:flat?'#556686':'#97a5ce'}))def('arrow-'+s,c);
    for(const [frame,angle,step] of [['secure',-43,8],['gateway',43,8],['channel',-43,13]]){
      const p=create('pattern',{id:'hatch-'+frame,patternUnits:'userSpaceOnUse',width:step,height:step,patternTransform:'rotate('+angle+')'});
      p.append(create('path',{d:'M0 0V'+step,stroke:colors[frame],'stroke-width':1,'stroke-opacity':flat?.3:.18,'stroke-dasharray':frame==='channel'?'3 3':null}));defs.append(p);
    }
    const grid=create('g'),ground=create('g'),shadows=create('g',{'pointer-events':'none'}),links=create('g'),buildings=create('g'),labels=create('g');
    const pavement=create('g'),crowd=create('g'),traffic=create('g',{'pointer-events':'none','aria-hidden':'true'});
    const currentMain=sheet.main&&!sheet.oct;
    const nightCity=currentMain&&!flat;
    const decor={'pointer-events':'none','aria-hidden':'true'};
    const reflections=nightCity?create('g',{...decor,'data-city-light':'pavement'}):null;
    const airspace=nightCity?create('g',{...decor,'data-city-sky':'taxis'}):null;
    const figures=nightCity?create('g',{...decor,'data-city-sky':'figures'}):null;
    const surveyFlights=nightCity?create('g',{...decor,'data-city-sky':'survey'}):null;
    const roofTraffic=nightCity?create('g',{...decor,'data-city-sky':'roof'}):null;
    const crews=nightCity?create('g',{...decor,'data-city-ground':'maintenance'}):null;
    const staff=nightCity?create('g',{...decor,'data-city-ground':'access-staff'}):null;
    const departures=nightCity?create('g',{...decor,'data-city-sky':'departures'}):null;
    root.append(grid,ground,shadows);
    if(reflections)root.append(reflections);
    root.append(pavement,links,buildings,crowd);
    if(nightCity)root.append(crews,staff,surveyFlights,roofTraffic,airspace,figures,departures);
    root.append(traffic,labels);
    const photo=flat&&this.plate&&!this.plate.fallback&&this.flowMode==='all'&&!this.state.filtered;
    if(photo){
      const b=this.plate,tl=project([b.x,b.y]);
      if(b.native){
        const layer=create('g',{transform:'translate('+(ox-cx*k)+' '+(oy-cy*k)+') scale('+k+')','pointer-events':'none'});
        layer.append(b.native);ground.append(layer);
      }else{
        this.backdrop ||= create('image',{'pointer-events':'none'});const image=this.backdrop;
        for(const [key,value] of Object.entries({href:b.url,x:tl[0],y:tl[1],width:b.w*k,height:b.h*k}))image.setAttribute(key,value);ground.append(image);
      }
    }
    if(!flat&&!nightCity){
      const r=sheet.bounds,step=Math.max(50,Math.round(r.w/35/25)*25),loX=Math.floor((r.x-r.w)/step)*step,loY=Math.floor((r.y-r.h)/step)*step;
      grid.setAttribute('pointer-events','none');
      for(let x=loX;x<r.x+r.w*2;x+=step)polyline(grid,[[x,loY],[x,r.y+r.h*2]].map(p=>project(p,-8)),{stroke:'#88a7cb','stroke-opacity':.11,'stroke-width':.7});
      for(let y=loY;y<r.y+r.h*2;y+=step)polyline(grid,[[loX,y],[r.x+r.w*2,y]].map(p=>project(p,-8)),{stroke:'#88a7cb','stroke-opacity':.11,'stroke-width':.7});
    }
    const candidates=[],flowCaptions=[],silhouettes=[],keepClear=[],occluders=[];
    const orbitParts=[],orbitRoles=[],orbitLabels=[],labelHeights=new Map();
    // In a deliberate aircraft close-up, a nearby role label could look attached to the figure.
    // Leave the central portrait clear until the next map gesture or object selection.
    if(nightCity&&this.inspectingFlyer){
      const rx=Math.min(200,w*.46),ry=Math.min(98,h*.26);
      const box=[w/2-rx,h/2-ry,w/2+rx,h/2+ry];
      keepClear.push({id:null,box});silhouettes.push(box);
    }
    const maxDetail=this.fastView?1:2;
    const overlaps=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
    function nearViewport(foot,topPixels){
      // Include tall scenery, its selection label, and shadows just beyond the viewport.
      const pad=52;
      return !foot.every(p=>p[0]<-pad)&&!foot.every(p=>p[0]>w+pad)&&
        !foot.every(p=>p[1]<-pad)&&!foot.every(p=>p[1]-topPixels>h+pad);
    }
    function lightAndShadow(n,profile,dim){
      const [kind,height]=profile, area=footprint(n,Math.min(n.w,n.h)*.065);
      const dx=-height*.23,dy=height*.17;
      const cast=area.map(([x,y])=>project([x+dx,y+dy]));
      polygon(shadows,cast,{fill:'#040918',opacity:dim?.15:.52});
      const light={station:'#e7b864',factory:'#eb8956',warehouse:'#80c9dd',district:'#b595db',spire:'#83e2f1',beacon:'#ca91e4',showcase:'#79d9ee'}[kind];
      if(light){
        const low=n.y+n.h*.94;
        const gleam=(offset,reach)=>[[n.x+n.w*.19,low+offset],[n.x+n.w*.88,low+offset],[n.x+n.w*.8,low+reach],[n.x+n.w*.25,low+reach]].map(p=>project(p));
        polygon(shadows,gleam(0,Math.min(11,n.h*.17)),{fill:light,opacity:dim?.04:.12});
      }
    }
    const elapsedMs=this.elapsedMs,brainRequest=this.brainRequest;
    const streetMotion=[];
    const collectMotion=!flat&&!this.fastView&&!this.paused&&!this.reducedMotion ? update=>streetMotion.push(update) : null;
    function renderBuilding(group,n,profile,col,selected){
      const box=[Infinity,Infinity,-Infinity,-Infinity];let tip;
      const crown=['spire','showcase'].includes(profile[0])?[]:null;
      const measured=(point,z)=>{
        const p=project(point,z);
        if(crown)crown.push(p);
        if(p[1]<box[1]){box[1]=p[1];tip=p;}
        box[0]=Math.min(box[0],p[0]);box[2]=Math.max(box[2],p[0]);box[3]=Math.max(box[3],p[1]);
        return p;
      };
      drawBuilding(group,n,profile,{project:measured,k,si,co,tint:col,tone,selected,maxDetail,elapsedMs,brainRequest,collectMotion});
      silhouettes.push(box);
      occluders.push({box,depth:depth(n),kind:profile[0],hull:crown?convexOutline(crown):undefined});
      if(selected||profile[0]==='spire')keepClear.push({id:n.id,box});
      return {box,tip};
    }
    function tag(g,id,title){g.setAttribute('data-cell',id);g.setAttribute('role','button');g.setAttribute('aria-label',title);g.setAttribute('tabindex','-1');}
    function labelCandidate(n,loc,level,frame=false,leader=null,base=null){
      if(!n.label)return;
      candidates.push({n,loc,level,frame,leader,base});
    }
    const paving=nightCity?pavingPattern(defs):null;
    for(const n of sheet.frames){
      const a=footprint(n),tint=resolveColor(n),active=n.id===this.pick;
      const fs=n.frame==='system',sub=n.frame!=='group',high=fs?10:4;
      const islandOutline=nightCity&&n===sheet.system;
      const g=create('g');tag(g,n.id,n.label||'Область на листе');ground.append(g);
      if(!flat){g.setAttribute('pointer-events','none');g.setAttribute('data-terrain',n.frame);}
      if(!flat&&!islandOutline)for(let i=0;i<4;i++){const j=(i+1)%4;polygon(g,[project(a[i],-high),project(a[j],-high),project(a[j]),project(a[i])],{fill:tone(tint,fs?.32:.23),stroke:tone(tint,.48),'stroke-width':.65});}
      const top=a.map(p=>project(p));
      const parcel=nightCity&&this.parcels.get(n.id);
      const withinParcel=nightCity&&!parcel&&n.frames?.some(parent=>this.parcels.has(parent.id));
      if(parcel)g.setAttribute('data-access-ground',parcel.key);
      const fill=parcel?parcel.palette.floor:photo?'transparent':islandOutline?'none':flat?fs?'#fbfdfd':'#ebf2f2':fs?'#152b3c':n.frame==='secure'?'#302844':n.frame==='gateway'?'#35303a':n.frame==='channel'?'#173343':n.frame==='open'?'#1c373a':'#223146';
      polygon(g,top,{fill,'fill-opacity':parcel ? .9 : withinParcel ? .18 : nightCity&&!fs ? .44 : null,stroke:active?'#e79231':photo?'none':flat?'#62767b':parcel?parcel.palette.edge:tint,'stroke-width':islandOutline?1.45:fs?2.4:1.05,'stroke-dasharray':!parcel&&!fs&&sub?'6 4':null});
      if(parcel){
        const [tx,ty]=project([n.x,n.y]);
        const floorMatrix=[co*k,si*cam.sy*k,-si*k,co*cam.sy*k,tx,ty];
        g.append(create('rect',{width:n.w,height:n.h,fill:paving,transform:'matrix('+floorMatrix.join(' ')+')','pointer-events':'none'}));
      }
      if(!photo&&!parcel&&['channel','secure','gateway'].includes(n.frame))polygon(g,top,{fill:'url(#hatch-'+n.frame+')','pointer-events':'none'});
      if(!flat)polyline(g,[...top,top[0]],{stroke:'transparent','stroke-width':7,'pointer-events':'stroke','data-boundary':n.frame});
      if(!photo&&n.label&&(flat||!fs)&&(flat||!currentMain||!frameBuilding(n))){
        const corner=[n.x+Math.min(16,n.w*.035),!flat&&n.frame==='secure'?n.y+n.h-7:n.y+Math.min(15,n.h*.1)];
        labelCandidate(n,project(corner),fs?990:sub?850:240,true);
      }
    }
    const edgeSelected=sheet.edges.find(e=>e.id===this.pick);
    const related=e=>(!!this.pick&&(e.source===this.pick||e.target===this.pick||e===edgeSelected))||this.state.routeEdges?.has(e.id);
    let activePath=null;
    for(const e of sheet.edges){
      const interest=related(e), chosen=e.id===this.pick;
      if(!this.state.edgeVisible(e)||this.flowMode==='none'||(this.flowMode==='focus'&&!interest))continue;
      const path=e.pts.map(p=>project(p,flat?0:1.5)),g=create('g');tag(g,e.id,e.label||'Соединение исходного листа');links.append(g);
      const sty=interest?'active':e.dashed?'service':'wire';
      const opacity=interest?1:flat?.9:.73;
      if(!photo||interest)polyline(g,path,{stroke:interest?(flat?'#b0511e':'#ffce83'):e.dashed?(flat?'#66748b':'#9eaac9'):(flat?'#52616a':'#93b7c1'),
        'stroke-width':interest?2.4:flat?1.05:1.05,'stroke-opacity':opacity,'stroke-dasharray':e.dashed?'4 3':null,
        'marker-start':e.start?'url(#arrow-'+sty+')':null,'marker-end':e.end?'url(#arrow-'+sty+')':null});
      if(chosen&&!flat&&!e.annotation)activePath=path;
      polyline(g,path,{stroke:'transparent','stroke-width':flat?7:11,'pointer-events':'stroke'});
      if(!photo&&(chosen||k>.89||!sheet.main&&flat))for(const t of e.children.length?e.children:e.label?[{text:e.label,x:e.lx,y:e.ly}]:[]){
        const [x,y]=project([t.x,t.y]),font=caps(11*k,8,15),label=crop(t.text,95);
        if(flat)labels.append(create('text',{x,y,fill:'#374750',class:'flow-text','font-size':font,'text-anchor':'middle',stroke:'white','stroke-width':3,'paint-order':'stroke','pointer-events':'none'},label));
        else flowCaptions.push({x,y,font,label,chosen,interest});
      }
    }
    const quiet=!!activePath||!!this.state.filtered||!!this.state.routeEdges?.size;
    const island=nightCity&&sheet.system?drawSystemIsland(grid,sheet.system,cam,{
      elapsedMs:this.elapsedMs,paused:this.paused,reducedMotion:this.reducedMotion,fastView:this.fastView,quiet
    }):null;
    const lighting=nightCity?createNightLights(defs,reflections,project,{
      k,w,h,fastView:this.fastView,flowSelected:!!activePath,filtered:this.state.filtered,
      request:this.activation,elapsedMs:this.elapsedMs,reducedMotion:this.reducedMotion,paused:this.paused
    }):null;
    const visible=sheet.nodes.filter(n=>n.kind!=='frame'&&!n.caption).map(n=>flat?n:cityFootprint(n));
    const monuments=new Map();
    if(!flat&&currentMain)for(const owner of sheet.frames){
      const model=frameBuilding(owner);
      if(!model)continue;
      visible.push(model.footprint);
      monuments.set(model.footprint,{owner,profile:model.profile});
    }
    if(nightCity)visible.push(...this.accessParts);
    visible.sort((a,b)=>depth(a)-depth(b));
    for(const n of visible){
      if(n.accessPart){
        const dim=this.state.isDim(sheet.byId.get(n.frameId)),profile=n.profile;
        orbitParts.push({n,owner:n,profile,dim,selected:false});
        if(nearViewport(footprint(n).map(p=>project(p)),profile[1]*k*cam.sz)){
          const fixture=create('g',{...decor,'data-access-part':n.accessPart.type,'data-access-zone':n.accessPart.zone,'data-access-side':n.accessPart.side,opacity:dim?.24:1});
          buildings.append(fixture);
          occluders.push(...accessOccluders(n,cam));
          drawBuilding(fixture,n,profile,{project,k,si,co,selected:false,maxDetail,elapsedMs});
        }
        continue;
      }
      const monument=monuments.get(n);
      if(monument){
        const {owner,profile}=monument,selected=owner.id===this.pick,dim=this.state.isDim(owner);
        const group=create('g',{'data-pick-owner':owner.id,'aria-hidden':'true',opacity:dim?.24:1});
        buildings.append(group);group.setAttribute('data-building',profile[0]);
        orbitParts.push({n,owner,profile,dim,selected});labelHeights.set(owner.id,profile[1]);
        if(!nearViewport(footprint(n).map(p=>project(p)),profile[1]*k*cam.sz))continue;
        lightAndShadow(n,profile,dim);
        const {tip}=renderBuilding(group,n,profile,'#a9e3f0',selected);
        lighting?.lightBuilding(group,n,profile,dim);
        labelCandidate(owner,[tip[0],tip[1]-11],selected?1030:profile[0]==='spire'?915:710,false,tip);
        continue;
      }
      if(!n.w&&!n.h&&n.kind==='note'&&!n.label)continue;
      const isSel=n.id===this.pick,dim=this.state.isDim(n),col=resolveColor(n);
      const g=create('g',{opacity:dim?.24:1});tag(g,n.id,flat?placeName(n):cityName(n)||placeName(n));buildings.append(g);
      const a=footprint(n),foot=a.map(p=>project(p)),middle=[n.x+n.w/2,n.y+n.h/2];
      if(n.kind==='note'){
        if(!photo&&(flat||!sheet.main||k>1)&&n.label){const p=project(middle);labelCandidate(n,p,15);}
        continue;
      }
      const frameChild=n.parent!=='1'&&sheet.byId.get(n.parent);
      const profile=flat?undefined:buildingProfile(n);
      const portrait=!flat&&currentMain&&!profile&&characterFor(n);
      const feet=portrait?project(middle):null;
      const height=flat?0:profile?profile[1]:frameChild?4:n.kind==='actor'?18:n.kind==='store'?35:n.kind==='document'?5:Math.min(35,Math.max(9,Math.min(n.w*.22,n.h*.47)));
      const worldHeight=n.h*.96,figureSize=portrait?worldHeight*k:0;
      const figure=portrait?{
        element:g,world:[...middle,0],height:worldHeight,
        mount:host=>mountRoleFigure(host,portrait,[...middle,0],worldHeight,isSel)
      }:null;
      if(!flat){
        if(figure)orbitRoles.push(figure);
        else if(n.kind==='actor'&&!profile)orbitRoles.push({element:g,world:[...middle,0],anchor:project(middle)});
        else orbitParts.push({n,owner:sheet.byId.get(n.id)||n,profile,dim,selected:isSel,version:recordVisualVersion(n),brainRequest:n.id===ANALYTICS_ID?this.brainRequest:null,style:{height,color:weight=>tone(col,weight)}});
        labelHeights.set(n.id,portrait?0:height);
      }
      if((profile||portrait)&&!nearViewport(foot,portrait?figureSize:height*k*cam.sz)){
        if(portrait)g.setAttribute('data-character',portrait.key);
        else g.setAttribute('data-building',profile[0]);
        continue;
      }
      const roof=a.map(p=>project(p,height));
      if(!flat&&!profile&&!portrait&&n.kind!=='note'){
        const xs=foot.map(p=>p[0]),ys=foot.map(p=>p[1]),tops=roof.map(p=>p[1]);
        occluders.push({box:[Math.min(...xs),Math.min(...tops),Math.max(...xs),Math.max(...ys)],depth:depth(n)});
      }
      let drawn;
      // The selected parcel stays at street level. Its far edge disappears behind the facade.
      if(isSel&&profile)polygon(g,foot,{fill:'none',stroke:'#ffdf9a','stroke-width':2.1});
      if(photo){polygon(g,foot,{fill:isSel?'#e8b05233':'transparent',stroke:isSel?'#b8581c':'none','stroke-width':2.3});}
      else if(portrait){
        const size=figureSize;
        figure.mount(g).update(cam);
        const box=[feet[0]-size*.24,feet[1]-size*(cam.sz+.12),feet[0]+size*.24,feet[1]+size*.14*cam.sy];
        silhouettes.push(box);keepClear.push({id:n.id,box});
      }else if(profile){
        lightAndShadow(n,profile,dim);
        drawn=renderBuilding(g,n,profile,col,isSel);
        lighting?.lightBuilding(g,n,profile,dim);
        if(n.id===MARKET_ACTOR){
          const visitor=characterFor(n);
          if(visitor){
            const cameo=create('g',{'pointer-events':'none','aria-hidden':'true'});
            // The western stall occupies the old spot. Stand on the tiled aisle at its entrance.
            const world=[n.x+n.w*.402,n.y+n.h*.93,4.1],height=9.5;
            const mount=host=>mountRoleFigure(host,visitor,world,height,isSel);
            g.append(cameo);mount(cameo).update(cam);
            const visitorRole={element:cameo,world,height,mount};
            const market=orbitParts[orbitParts.length-1];
            maskRole(visitorRole,cameo,cam,[market],part=>buildingMesh(part,drawBuilding,elapsedMs),defs);
            orbitRoles.push(visitorRole);
          }
        }
      }
      else if(n.kind==='actor'){
        const [x,y]=project(middle,height);const size=caps(n.h*k*(flat?.38:.5),5,27);
        g.append(create('ellipse',{cx:x,cy:y+size*.7,rx:size*.52,ry:size*.19,fill:flat?'#a7b3b5':'#081e26',opacity:.8}));
        const body='M'+x+' '+(y-size*.34)+'v'+(size*.66)+'m0 0l'+(-size*.37)+' '+(size*.44)+'m'+(size*.37)+' '+(-size*.44)+'l'+(size*.37)+' '+(size*.44)+'M'+(x-size*.46)+' '+(y-size*.12)+'h'+(size*.92);
        g.append(create('path',{d:body,fill:'none',stroke:flat?'#424f54':col,'stroke-width':caps(size*.112,1.1,3),'stroke-linecap':'round'}),create('circle',{cx:x,cy:y-size*.56,r:size*.22,fill:flat?'#fff':tone(col,.55),stroke:flat?'#404b52':col,'stroke-width':1.2}));
        polygon(g,foot,{fill:'transparent',stroke:isSel?'#ffe2a2':'none'});
      }else if(n.kind==='store'){
        if(!flat)g.setAttribute('data-building','store');
        const ring=(z)=>Array.from({length:28},(_,i)=>{const a=i/28*2*Math.PI;return project([middle[0]+Math.cos(a)*n.w*.5,middle[1]+Math.sin(a)*n.h*.42],z);});
        if(flat){polygon(g,foot,{fill:'#fff',stroke:'#6f7a82','stroke-width':.9});}
        else {const low=ring(0),upper=ring(height);
          for(let i=0;i<28;i++){const j=(i+1)%28;polygon(g,[low[i],low[j],upper[j],upper[i]],{fill:tone(col,.45+.12*Math.sin(i/28*Math.PI*2)),stroke:tone(col,.42),'stroke-width':.55});}
          for(const z of [height*.28,height*.65])polygon(g,ring(z),{fill:'none',stroke:tone(col,.75),'stroke-width':.55});
          polygon(g,upper,{fill:tone(col,.79),stroke:isSel?'#ffe8ae':col,'stroke-width':isSel?2:1.05});
        }
      }else{
        if(!flat){
          for(let i=0;i<4;i++){const j=(i+1)%4,dx=(a[i][0]+a[j][0])/2-middle[0],dy=(a[i][1]+a[j][1])/2-middle[1];
            if(dx*si+dy*co<-.00001)continue;
            polygon(g,[foot[i],foot[j],roof[j],roof[i]],{fill:tone(col,i%2?.40:.53),stroke:tone(col,.62),'stroke-width':.65});
            if(n.kind==='document'||n.h<35||k<.18)continue;
            const faceLength=Math.hypot(a[j][0]-a[i][0],a[j][1]-a[i][1]),bays=Math.min(10,Math.floor(faceLength/17));
            for(let u=0;u<bays;u++){const p=t=>[a[i][0]+(a[j][0]-a[i][0])*t,a[i][1]+(a[j][1]-a[i][1])*t];
              polyline(g,[project(p((u+.20)/bays),height*.62),project(p((u+.77)/bays),height*.62)],{stroke:tone(col,.9),'stroke-width':caps(height*k*.10,.6,2.4)});}
          }
        }
        polygon(g,roof,{fill:flat?(n.externalColor?'#fad9d5':'#fff'):tone(col,n.kind==='document'?.8:.76),stroke:isSel?'#ffd78b':flat?(n.externalColor?'#ae4132':'#53646a'):tone(col,.98),'stroke-width':isSel?2.3:.85,'stroke-dasharray':n.dashed?'4 2':null});
        if(!flat&&n.w>60&&n.h>43&&n.kind==='node'){
          const inset=Math.min(7,n.w*.08,n.h*.12);polygon(g,footprint(n,inset).map(p=>project(p,height+.9)),{fill:'none',stroke:tone(col,.9),'stroke-width':.8});
        }
      }
      if(!photo&&n.label){
        let s=priorities.indexOf(n.label);s=s<0?100:650-s*9;
        const base=portrait?{world:middle,offset:c=>figure.height*c.k*c.sy*.14+8}:null;
        let loc=base?[feet[0],feet[1]+base.offset(cam)]:project(middle,height);
        let leader=null;
        const isShowcase=nightCity&&n.id===NSUD_ID;
        if(isShowcase)s=900;
        if(recordProfile(n)||n.id===DATA_SWITCH_ID)s=705;
        if(drawn&&(isSel||isShowcase||cam.relative>1.6)){
          const center=(drawn.box[0]+drawn.box[2])/2;
          loc=[center,drawn.box[1]-10];
          leader=[center,drawn.box[1]];
        }
        labelCandidate(n,loc,isSel?1010:s,false,leader,base);
      }
      if(isSel&&!photo&&!profile&&!portrait){polygon(g,foot,{fill:'none',stroke:'#ffdf9a','stroke-width':2.1});}
      const role=this.state.roleMatch(n);
      if(role){const [x,y]=project(a[1],height+2);
        if(role==='operation')g.append(create('circle',{cx:x,cy:y,r:3.4,fill:'#ffe08c',stroke:'#343f53'}));
        else polygon(g,[[x,y-4],[x+4,y],[x,y+4],[x-4,y]],{fill:'#d7b1ee',stroke:'#343f53'});}
    }
    const occupied=[];
    // Measure after choosing the face used by SVG, including Cyrillic kerning and numeral widths.
    const metrics=!flat&&(this.labelMetrics||=document.createElement('canvas').getContext('2d'));
    const family=metrics?getComputedStyle(svg).fontFamily:'sans-serif';
    const measure=(text,size)=>metrics?metrics.measureText(text).width:text.length*size*.57;
    function fitCaption(text,budget,size){
      if(measure(text,size)<=budget)return text;
      let lo=0,hi=text.length;
      while(lo<hi){
        const mid=Math.ceil((lo+hi)/2);
        if(measure(text.slice(0,mid)+'…',size)<=budget)lo=mid;
        else hi=mid-1;
      }
      return text.slice(0,lo).trimEnd()+'…';
    }
    function wrapCaption(name,budget,font){
      if(measure(name,font)<=budget)return [name];
      const lines=[''];
      for(const word of name.split(/\s+/)){
        const index=lines.length-1, line=lines[index]?lines[index]+' '+word:word;
        if(lines[index]&&measure(line,font)>budget)lines.push(word);
        else lines[index]=line;
      }
      return lines.map(line=>fitCaption(line,budget,font));
    }
    for(const entry of candidates.sort((a,b)=>b.level-a.level)){
      const {n,level,frame}=entry;
      if(this.state.isDim(n)&&level<800)continue;
      let [x,y]=entry.loc;const selected=n.id===this.pick;
      const isTower=!flat&&currentMain&&n.id===SDR_LANDMARK_ID;
      const distant=!flat&&cam.relative<1.6;
      const name=flat?n.label:cityName(n);
      if(photo||!name||x<-32||x>w+32||y<-16||y>h+16)continue;
      const isScope=frame&&n.frame!=='group';
      if(distant&&!frame&&!isTower&&!selected&&level<500)continue;
      if(distant&&frame&&!isScope&&!selected)continue;
      const font=flat?caps(k*13,8,17):isScope?(n.frame==='system'?14.5:distant?12.5:13.25):
        selected?caps(13.2+k*.45,13.4,16):caps(11.8+k*.85,12,15);
      const weight=flat?(isScope||selected?700:550):selected?610:isScope?555:475;
      if(metrics)metrics.font=weight+' '+font+'px '+family;
      const horizontalPad=isScope?12:8;
      const budget=Math.min(w-horizontalPad-10,selected?390:distant?155:295);
      let title=flat?[crop(name,selected||k>1?54:31)]:wrapCaption(name,budget,font);
      if(flat&&!sheet.main&&k>.40)title=splitLabel(name,Math.max(12,n.w*k/(font*.52)),6);
      const lineH=font*(flat?1.13:1.16);
      const width=Math.min(w-6,Math.max(12,...title.map(v=>measure(v,font)))+(flat?(isScope?11:7):horizontalPad));
      const height=title.length*lineH+(isScope?7:flat?3:4);
      if(frame){x+=width*.50+2;y+=!flat&&n.frame==='secure'?-height*.56:height*.50+1;}
      else if(entry.base)y+=height*.5+1;
      else if(!flat)y-=.5;
      const anchorX=x,anchorY=y;
      x=caps(x,width/2+3,w-width/2-3);
      y=caps(y,height/2+2,h-height/2-2);
      const positions=entry.base?[[0,0],[0,height*.55+3],[0,height+5]]:
        (!flat&&(frame||level>=510))?[[0,0],[0,-height-4],[0,height+4],
        [-width*.35,-height-3],[width*.35,-height-3],[0,-2*height-5],[0,2*height+5]]:[[0,0]];
      const boxAt=(xx,yy)=>[xx-width/2-2,yy-height/2-1,xx+width/2+2,yy+height/2+1];
      const free=positions.find(([dx,dy])=>{const r=boxAt(x+dx,y+dy);return r[0]>=0&&r[1]>=0&&r[2]<=w&&r[3]<=h&&!keepClear.some(b=>(entry.base||b.id!==n.id)&&overlaps(r,b.box))&&(selected||!occupied.some(b=>overlaps(r,b)));});
      if(!free)continue;x+=free[0];y+=free[1];const rect=boxAt(x,y);
      const from=entry.leader||[anchorX,anchorY];
      const leader=!flat&&Math.hypot(x-from[0],y-from[1])>8?polyline(labels,[from,[x,y]],{stroke:'#b6cfd3','stroke-width':.75,'pointer-events':'none'}):null;
      if(x+width/2<1||x-width/2>w-1)continue;
      occupied.push(rect);const tagGroup=create('g',{'pointer-events':'none','data-map-label':n.id});labels.append(tagGroup);
      if(!flat)orbitLabels.push({node:tagGroup,leader,anchor:entry.loc,z:frame?0:labelHeights.get(n.id)||0,rect,...entry.base});
      if(isScope||selected||!flat&&level>=100){
        tagGroup.append(create('rect',{x:x-width/2,y:y-height/2,width,height,rx:isScope?3.5:3,
          fill:selected?'#fee6ba':flat?'#eef4f3':isScope?'#173341':'#0d2130','fill-opacity':isScope||selected?.96:.86,
          stroke:isScope?resolveColor(n):'none','stroke-opacity':flat?1:.76,'stroke-width':flat?1:.8}));
      }
      const plain=!flat&&!isScope&&!selected&&level<100;
      const text=create('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','font-size':font,'font-weight':weight,fill:selected?'#3d321f':flat?'#233745':isScope?resolveColor(n):'#eaf3f6',stroke:plain?dark:null,'stroke-width':plain?2.75:null,'stroke-linejoin':plain?'round':null,'paint-order':plain?'stroke':null});
      title.forEach((line,i)=>{
        const value=i+1<title.length?line+' ':line;
        text.append(create('tspan',{x,y:y+(i-(title.length-1)/2)*lineH},value));
      });
      tagGroup.append(text);
    }
    // Keep source flow captions close to their original anchors and out of building silhouettes.
    for(const item of flowCaptions.sort((a,b)=>Number(b.chosen)-Number(a.chosen)||Number(b.interest)-Number(a.interest))){
      const {x,y,chosen}=item;
      if(x<0||x>w||y<0||y>h)continue;
      const font=Math.max(chosen?13:11.75,item.font),weight=chosen?540:440;
      if(metrics)metrics.font=weight+' '+font+'px '+family;
      const label=fitCaption(item.label,Math.min(w-18,chosen?510:360),font);
      const half=measure(label,font)/2+4,tx=caps(x,half+3,w-half-3);
      const box=dy=>[tx-half,y+dy-font*1.03,tx+half,y+dy+font*.36];
      const steps=chosen?[0,-1,1,-2,2,-3,3,-4,4,-5,5]:[0,-1,1,-2,2];
      const offset=steps.map(s=>s*font*1.45).find(dy=>{
        const r=box(dy);
        return r[1]>=0&&r[3]<=h&&!occupied.some(b=>overlaps(r,b))&&!silhouettes.some(b=>overlaps(r,b));
      });
      if(offset===undefined)continue;
      const leader=Math.abs(offset)>font?polyline(labels,[[x,y],[tx,y+offset]],{stroke:'#8dabc0','stroke-width':.7,'pointer-events':'none'}):null;
      occupied.push(box(offset));
      const caption=create('text',{x:tx,y:y+offset,fill:chosen?'#ffedcd':'#eaf3f6',class:'flow-text',
        'font-size':font,'font-weight':weight,'text-anchor':'middle',stroke:dark,'stroke-width':3,
        'stroke-linejoin':'round','paint-order':'stroke','pointer-events':'none'},label);
      labels.append(caption);orbitLabels.push({node:caption,leader,anchor:[x,y],z:0,rect:box(offset)});
    }
    this.motionLayers=[];
    if(nightCity){
      this.street?.mount(pavement,crowd,project,k,{w,h,co,si,sy:cam.sy,sz:cam.sz,occluders,
        reducedMotion:this.reducedMotion,flowSelected:!!activePath&&this.visitKind!=='pedestrians',filtered:this.state.filtered&&this.visitKind!=='pedestrians'});
      const skyOptions={w,h,co,si,sy:cam.sy,sz:cam.sz,occluders,shadowHost:shadows,
        elapsedMs:this.elapsedMs,reducedMotion:this.reducedMotion,paused:this.paused,fastView:this.fastView,
        flowSelected:!!activePath,filtered:quiet&&!activePath};
      const crewVisit=this.inspectingFlyer&&['cargo','repair'].includes(this.visitKind);
      this.crews?.mount(crews,cam,crewVisit?{...skyOptions,filtered:false,flowSelected:false}:skyOptions);
      const staffVisit=this.inspectingFlyer&&['secure','gateway','channel','open'].includes(this.visitKind);
      this.accessStaff?.mount(staff,cam,staffVisit?{...skyOptions,filtered:false,flowSelected:false}:skyOptions);
      this.air?.mount(airspace,project,k,skyOptions);
      this.figures?.mount(figures,project,k,skyOptions);
      this.showcase?.mount(departures,buildings,cam,skyOptions);
      this.skyport?.mount(buildings,cam,{...skyOptions,overlay:roofTraffic});
      this.patrol?.mount(surveyFlights,buildings,cam,skyOptions);
      const facade=mountSpireLife(buildings,this.elapsedMs,skyOptions);
      const brain=mountBrainActivity(buildings,this.elapsedMs,{...skyOptions,request:this.brainRequest});
      const network=mountNetworkModels(buildings,this.elapsedMs,skyOptions);
      this.motionLayers=[this.air,this.figures,this.showcase,this.skyport,this.patrol,this.crews,this.accessStaff,island,lighting,facade,brain,network].filter(Boolean);
      lighting.tick(this.elapsedMs);
    }
    if(streetMotion.length){
      let lastPaint=elapsedMs;
      this.motionLayers.push({moving:true,tick:ms=>{
        if(this.orbitView.active||ms-lastPaint<40)return;
        lastPaint=ms;
        for(const update of streetMotion)update(ms);
      }});
    }
    this.transit.mount(traffic,activePath?edgeSelected:null,activePath||[],k,{
      elapsedMs:this.elapsedMs,reducedMotion:this.reducedMotion,paused:this.paused});
    const decoration=this.cb.decorate?.(root,cam,sheet);
    if(!flat&&decoration?.height)maskRole(decoration,decoration.element,cam,orbitParts,p=>buildingMesh(p,drawBuilding,elapsedMs),defs);
    svg.dataset.life=flat?'off':this.reducedMotion?'reduced':this.paused?'paused':'running';
    svg.replaceChildren(root);this.renderRoot=root;
    this.orbitView.bind(flat?null:{from:cam,root,defs,buildings,grid,labelLayer:labels,route:links,sheet,nightCity,
      parts:orbitParts,draw:drawBuilding,roles:orbitRoles,labels:orbitLabels,decoration,clock:()=>this.elapsedMs,
      terrain:[grid,ground,shadows,reflections,pavement].filter(Boolean),shadows,traffic,fleets:[this.street,this.air,this.figures,this.showcase,this.skyport,this.patrol,this.crews,this.accessStaff]});
  }
}
