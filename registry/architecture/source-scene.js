import {attachCityInput} from './neoseoul/city-input.js?v=sky1';
import {createStreetLife} from './neoseoul/street-life.js?v=sky1';
import {createAirTraffic} from './neoseoul/air-traffic.js?v=sky1';
import {createNightLights,reactionDuration} from './neoseoul/illumination.js?v=sky1';
import {createTransit} from './neoseoul/transit.js?v=life1';
import {buildingProfile,drawBuilding,SDR_LANDMARK_ID,SDR_LANDMARK_HEIGHT,landmarkFootprint} from './city-buildings.js?v=sky1';
import {characterFor,drawCharacter} from './neoseoul/characters.js?v=neoseoul1';
import {bounds,flatPlate,nativePlate,placeName} from './source-book.js?v=city5';

const NS='http://www.w3.org/2000/svg';
const colors={system:'#61ebe5',channel:'#79c8e3',gateway:'#e8b078',secure:'#ba9ce8',open:'#7ccdb2',group:'#748da4'};
const dark='#090f22';
const initialAngle=-.15, initialPitch=.86;
const create=(name,attrs={},text)=>{
  const e=document.createElementNS(NS,name);
  for(const [k,v] of Object.entries(attrs))if(v!=null)e.setAttribute(k,v);
  if(text!==undefined)e.textContent=text;
  return e;
};
const pt=([x,y])=>x.toFixed(2)+','+y.toFixed(2);
const points=arr=>arr.map(pt).join(' ');
const polygon=(root,arr,attrs)=>root.appendChild(create('polygon',{points:points(arr),...attrs}));
const polyline=(root,arr,attrs)=>root.appendChild(create('polyline',{points:points(arr),fill:'none',...attrs}));
const caps=(v,min,max)=>Math.min(max,Math.max(min,v));
function tone(hex,k){return '#'+[1,3,5].map(i=>caps(Math.round(parseInt(hex.slice(i,i+2),16)*k),0,255).toString(16).padStart(2,'0')).join('');}
function crop(s,n){return s.length>n?s.slice(0,n-1).trimEnd()+'…':s;}
const priorities=['ГИС ЦАП','Распространение данных','Обработка','ХД','Сбор','ЕРН','ЕСИА','Мониторинг','ЛК сотрудника','ЛК респондента','Портал ОСИ/ЕМИСС 2.0','АД и БД','Витрина НСУД','СУР (Система управления ресурсами)','Сайт ТОГС'];
const overviewNames={'Шлюз с обезличиванием':'Шлюз','СДР (открытый контур)':'Открытый СДР','Распространение данных':'Распространение'};
const shortTitle={'СУР (Система управления ресурсами)':'СУР','Портал ОСИ/ЕМИСС 2.0':'Портал ОСИ / ЕМИСС','Переписчик регистратор (временный персонал)':'Переписчик / регистратор','Управление доступом (IAM)':'IAM','ЛК на ЕПГУ (перечень анкет, статусы, достижения)':'ЛК на ЕПГУ','Базовый массив (ТВМН) + выборочные совокупности':'Базовый массив','РП (реестр показателей) +реестр вопросов':'Реестр показателей','Проектирование + конструктор анкет':'Проектирование'};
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
    this.reducedMotion=this.reducedQuery.matches;this.transit=createTransit();
    try{this.paused=localStorage.getItem('sut.city.paused')==='1';}catch{}
    this.input=attachCityInput(this);
    new ResizeObserver(()=>this.invalidate()).observe(svg);
    new IntersectionObserver(([entry])=>{this.inView=entry.isIntersecting;this.visibilityChanged();}).observe(svg);
    this.reducedQuery.addEventListener('change',()=>{
      this.reducedMotion=this.reducedQuery.matches;if(this.reducedMotion)this.finishFlight();
      this.resumeReaction();this.invalidate();this.cb.motion?.();
    });
    document.addEventListener('visibilitychange',()=>this.visibilityChanged());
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
  wake(){
    if(!this.frameHandle&&this.inView&&!document.hidden&&this.svg.isConnected)
      this.frameHandle=requestAnimationFrame(time=>this.frame(time));
  }
  frame(time){
    this.frameHandle=0;
    if(!this.inView||document.hidden||!this.svg.isConnected){this.lastFrame=null;return;}
    const running=this.view==='city'&&!this.paused&&!this.reducedMotion;
    if(running&&this.lastFrame!==null)this.elapsedMs+=Math.min(80,Math.max(0,time-this.lastFrame));
    this.lastFrame=time;
    const active=this.activation;
    if(active&&!active.still&&this.elapsedMs-active.start>=active.duration)this.activation=null;
    if(this.flight)this.advanceFlight(time);
    if(this.dirty){this.dirty=false;this.cameraPending=false;this.draw();}
    else if(this.cameraPending){this.cameraPending=false;this.presentCamera(time);}
    const moving=this.street?.needsMotion||this.transit.moving||this.air?.moving||this.lights?.moving;
    if(running&&moving){
      if(this.street?.needsMotion)this.street.tick(this.elapsedMs);
      if(this.transit.moving)this.transit.tick(this.elapsedMs);
      if(this.air?.moving)this.air.tick(this.elapsedMs);
      if(this.lights?.moving)this.lights.tick(this.elapsedMs);
    }
    if(this.flight||this.dirty||this.cameraPending||running&&moving)this.wake();
    else this.lastFrame=null;
  }
  invalidate(){this.dirty=true;this.wake();}
  settleCamera(delay=70){
    clearTimeout(this.settleTimer);
    this.settleTimer=setTimeout(()=>{if(this.fastView){this.fastView=false;this.invalidate();}},delay);
  }
  cameraChanged(){
    this.cameraPending=true;this.fastView=true;this.settleCamera(100);this.wake();
  }
  presentCamera(time){
    const from=this.paintCamera,to=this.cameraGeometry();
    if(!from||!to||!this.renderRoot||this.view!=='city'){this.draw();return;}
    const yaw=Math.atan2(to.si*from.co-to.co*from.si,to.co*from.co+to.si*from.si);
    const ratio=to.k/from.k,deltaPitch=Math.abs(to.sy-from.sy);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const a=ratio*c,b=ratio*to.sy*s,d=ratio*to.sy*c/from.sy,z=-ratio*s/from.sy;
    const origin=to.project([from.cx,from.cy]);
    const tx=origin[0]-a*from.ox-z*from.oy,ty=origin[1]-b*from.ox-d*from.oy;
    const shifted=Math.abs(origin[0]-from.ox)>to.w*.23||Math.abs(origin[1]-from.oy)>to.h*.23;
    // Ground-plane reprojection is exact for pan/zoom. During orbit refresh the facades
    // regularly, while the lightweight transform follows every intervening input frame.
    const reproject=Math.abs(yaw)>.067||deltaPitch>.04;
    if(ratio>1.55||ratio<.65||shifted||reproject&&(time-this.paintTime>90||Math.abs(yaw)>.26)){
      this.draw();return;
    }
    this.renderRoot.setAttribute('transform','matrix('+[a,b,z,d,tx,ty].join(' ')+')');
    this.reportCamera(to);
  }
  reportCamera(cam){
    if(cam.percent===this.lastPercent)return;
    this.lastPercent=cam.percent;this.cb.camera?.({percent:cam.percent,angle:this.angle});
  }
  async setSheet(sheet){
    this.stopFlight();this.transit.clear();
    const city=sheet.main&&!sheet.oct;
    this.street=city?createStreetLife(sheet):null;this.air=city?createAirTraffic(sheet):null;
    this.lights=null;this.activation=null;
    this.sheet=sheet;this.plate=null;this.focusRect=null;this.origin=[0,0];this.zoom=1;this.angle=initialAngle;this.pitch=initialPitch;
    this.invalidate();
    if(sheet.main){const plate=await flatPlate(sheet);if(this.sheet===sheet&&plate){this.plate=plate;this.invalidate();}}
  }
  setState(s){
    const changed=this.view!==s.view||this.pick!==(s.cell||'');
    if(this.view!==s.view){this.stopFlight();this.lastFrame=null;}
    this.input.hideTip();this.state=s;this.view=s.view;this.pick=s.cell||'';
    if(changed)this.startReaction(this.pick);
    this.invalidate();
  }
  startReaction(id){
    this.activation=null;
    if(!id||this.view!=='city'||!this.sheet?.main||this.sheet.oct)return;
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
  reset(){this.stopFlight();this.focusRect=null;this.zoom=1;this.origin=[0,0];this.angle=initialAngle;this.pitch=initialPitch;this.invalidate();}
  projectedFocus(target){
    const co=Math.cos(this.angle),si=Math.sin(this.angle),sy=Math.sin(this.pitch),sz=Math.cos(this.pitch);
    const points=[];
    function add([x,y],z=0){points.push({x:x*co-y*si,y:(x*si+y*co)*sy-z*sz,w:0,h:0});}
    const towerOnly=!target.pts;
    for(const point of target.pts||[])add(point);
    // Include each physical terminal from pavement to roof at the current orbit angle.
    // An endpoint attached to a perimeter names a region, not a city-sized building.
    const terminals=towerOnly?[target.id]:new Set([target.source,target.target]);
    for(const id of terminals){
      const n=this.sheet.byId.get(id);
      if(!n||n.caption)continue;
      const spire=n.id===SDR_LANDMARK_ID&&!this.sheet.oct;
      if(!spire&&!['node','store','actor','document'].includes(n.kind))continue;
      const ground=spire?landmarkFootprint(n):n;
      const top=spire?SDR_LANDMARK_HEIGHT:buildingProfile(n)?.[1]??(n.kind==='actor'?n.h:Math.min(35,n.h*.5));
      for(const corner of footprint(ground)){add(corner);add(corner,spire?top*.22:top*1.12);}
      if(spire)add([ground.x+ground.w*.502,ground.y+ground.h*.515],top);
    }
    const box=bounds(points),minWidth=towerOnly?landmarkFootprint(target).w*1.6:this.sheet.bounds.w*.13;
    const u=box.x+box.w/2,v=(box.y+box.h/2)/sy;
    const w=Math.max(box.w*1.12,minWidth),h=Math.max(box.h*(towerOnly?1.23:1.15),minWidth*.52);
    return {x:u*co+v*si-w/2,y:-u*si+v*co-h/2,w,h,projected:true};
  }
  focus(n,view=this.view){
    this.stopFlight();
    if(!n){this.reset();return;}
    if(view==='city'&&(n.pts&&!n.annotation||n.id===SDR_LANDMARK_ID&&!this.sheet.oct)){
      this.focusRect=this.projectedFocus(n);this.zoom=1;this.origin=[0,0];this.invalidate();return;
    }
    const r=n.pts?bounds(n.pts.map(([x,y])=>({x,y,w:0,h:0}))):n;
    const minSide=this.sheet.bounds.w*.13;
    const height=Math.max(r.h*1.18,minSide*.66),width=Math.max(r.w*1.16,minSide);
    this.focusRect={x:r.x+r.w/2-width/2,y:r.y+r.h/2-height/2,w:width,h:height};
    this.zoom=1;this.origin=[0,0];this.invalidate();
  }
  cameraGeometry(){
    const w=this.svg.clientWidth,h=this.svg.clientHeight,flat=this.view==='plan';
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
    const unproject=([x,y])=>{const u=(x-ox)/k,v=(y-oy)/(sy*k);return [cx+u*co+v*si,cy-u*si+v*co];};
    return {w,h,r,k,co,si,sy,sz,cx,cy,ox,oy,project,unproject,relative:k/fit(reference),percent:Math.round(k/fit(reference)*100)};
  }
  scale(factor,anchor){
    const camera=this.cameraGeometry();if(!camera||!Number.isFinite(factor)||factor<=0)return;
    const point=anchor||[camera.w/2,camera.h/2],world=camera.unproject(point);
    const relative=camera.relative;
    const next=this.zoom*caps(factor,.45/relative,32/relative);
    if(Math.abs(next-this.zoom)<.000001)return;
    this.zoom=next;
    const after=this.cameraGeometry().project(world);
    this.origin[0]+=point[0]-after[0];this.origin[1]+=point[1]-after[1];this.cameraChanged();
  }
  pan(dx,dy){if(!dx&&!dy)return;this.origin[0]+=dx;this.origin[1]+=dy;this.cameraChanged();}
  orbit(amount,tilt,world,anchor){
    if(this.view!=='city')return;
    this.angle=Math.atan2(Math.sin(this.angle+amount),Math.cos(this.angle+amount));
    this.pitch=caps(this.pitch+tilt,.47,1.30);
    const after=this.cameraGeometry().project(world);
    this.origin[0]+=anchor[0]-after[0];this.origin[1]+=anchor[1]-after[1];this.cameraChanged();
  }
  turn(amount){
    const cam=this.cameraGeometry();if(!cam||!amount||this.view==='plan')return;
    const center=[cam.w/2,cam.h/2];
    this.orbit(amount,0,cam.unproject(center),center);
  }
  stopFlight(){this.flight=null;}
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
  inspectAirTaxi(){
    const camera=this.cameraGeometry(),cab=this.air?.inspectionPoint(this.paused||this.reducedMotion);
    if(!camera||!cab||this.view!=='city')return;
    const world=camera.unproject(camera.project([cab.x,cab.y],cab.z));
    const k=Math.min(5.4,camera.k/camera.relative*27);
    this.transition(()=>{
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
    const actions={fit:()=>this.reset(),left:()=>this.turn(-Math.PI/12),right:()=>this.turn(Math.PI/12),in:()=>this.scale(1.25),out:()=>this.scale(1/1.25)};
    if(actions[op])this.transition(actions[op],op==='fit'?280:155);
  }
  draw(){
    const sheet=this.sheet,svg=this.svg,flat=this.view==='plan';if(!sheet||!this.state.edgeVisible)return;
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
    root.append(grid,ground,shadows);
    if(reflections)root.append(reflections);
    root.append(pavement,links,buildings,crowd);
    if(airspace)root.append(airspace);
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
    if(!flat){
      const r=sheet.bounds,step=Math.max(50,Math.round(r.w/35/25)*25),loX=Math.floor((r.x-r.w)/step)*step,loY=Math.floor((r.y-r.h)/step)*step;
      grid.setAttribute('pointer-events','none');
      for(let x=loX;x<r.x+r.w*2;x+=step)polyline(grid,[[x,loY],[x,r.y+r.h*2]].map(p=>project(p,-8)),{stroke:'#88a7cb','stroke-opacity':.11,'stroke-width':.7});
      for(let y=loY;y<r.y+r.h*2;y+=step)polyline(grid,[[loX,y],[r.x+r.w*2,y]].map(p=>project(p,-8)),{stroke:'#88a7cb','stroke-opacity':.11,'stroke-width':.7});
    }
    const candidates=[],flowCaptions=[],silhouettes=[],keepClear=[],occluders=[];
    const maxDetail=this.fastView?0:2;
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
      const light={station:'#e7b864',factory:'#eb8956',warehouse:'#80c9dd',district:'#b595db',spire:'#83e2f1',beacon:'#ca91e4'}[kind];
      if(light){
        const low=n.y+n.h*.94;
        const gleam=(offset,reach)=>[[n.x+n.w*.19,low+offset],[n.x+n.w*.88,low+offset],[n.x+n.w*.8,low+reach],[n.x+n.w*.25,low+reach]].map(p=>project(p));
        polygon(shadows,gleam(0,Math.min(11,n.h*.17)),{fill:light,opacity:dim?.04:.12});
      }
    }
    function renderBuilding(group,n,profile,col,selected){
      const box=[Infinity,Infinity,-Infinity,-Infinity];let tip;
      const crown=profile[0]==='spire'?[]:null;
      const measured=(point,z)=>{
        const p=project(point,z);
        if(crown)crown.push(p);
        if(p[1]<box[1]){box[1]=p[1];tip=p;}
        box[0]=Math.min(box[0],p[0]);box[2]=Math.max(box[2],p[0]);box[3]=Math.max(box[3],p[1]);
        return p;
      };
      drawBuilding(group,n,profile,{project:measured,k,si,co,tint:col,tone,selected,maxDetail});
      silhouettes.push(box);
      occluders.push({box,depth:depth(n),kind:profile[0],hull:crown?convexOutline(crown):undefined});
      if(selected||profile[0]==='spire')keepClear.push({id:n.id,box});
      return {box,tip};
    }
    function tag(g,id,title){g.setAttribute('data-cell',id);g.setAttribute('role','button');g.setAttribute('aria-label',title);g.setAttribute('tabindex','-1');}
    function labelCandidate(n,loc,level,frame=false,leader=null){
      if(!n.label)return;
      candidates.push({n,loc,level,frame,leader});
    }
    for(const n of sheet.frames){
      const a=footprint(n),tint=resolveColor(n),active=n.id===this.pick;
      const fs=n.frame==='system',sub=n.frame!=='group',high=fs?10:4;
      const g=create('g');tag(g,n.id,n.label||'Область на листе');ground.append(g);
      if(!flat){g.setAttribute('pointer-events','none');g.setAttribute('data-terrain',n.frame);}
      if(!photo&&!flat)for(let i=0;i<4;i++){const j=(i+1)%4;polygon(g,[project(a[i],-high),project(a[j],-high),project(a[j]),project(a[i])],{fill:tone(tint,fs?.32:.23),stroke:tone(tint,.48),'stroke-width':.65});}
      const top=a.map(p=>project(p));
      polygon(g,top,{fill:photo?'transparent':flat?fs?'#fbfdfd':'#ebf2f2':fs?'#152b3c':n.frame==='secure'?'#302844':n.frame==='gateway'?'#35303a':n.frame==='channel'?'#173343':n.frame==='open'?'#1c373a':'#223146',stroke:active?'#e79231':photo?'none':flat?'#62767b':tint,'stroke-width':fs?2.4:1.05,'stroke-dasharray':!fs&&sub?'6 4':null});
      if(!photo&&['channel','secure','gateway'].includes(n.frame))polygon(g,top,{fill:'url(#hatch-'+n.frame+')','pointer-events':'none'});
      if(!flat)polyline(g,[...top,top[0]],{stroke:'transparent','stroke-width':7,'pointer-events':'stroke','data-boundary':n.frame});
      if(!photo&&n.label&&(flat||!fs)&&(flat||n.id!==SDR_LANDMARK_ID||sheet.oct)){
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
    const lighting=this.lights=nightCity?createNightLights(defs,reflections,project,{
      k,w,h,fastView:this.fastView,flowSelected:!!activePath,filtered:this.state.filtered,
      request:this.activation,elapsedMs:this.elapsedMs,reducedMotion:this.reducedMotion,paused:this.paused
    }):null;
    const owner=!flat&&currentMain&&sheet.byId.get(SDR_LANDMARK_ID);
    const landmark=owner?landmarkFootprint(owner):null;
    const visible=sheet.nodes.filter(n=>n.kind!=='frame'&&!n.caption);
    if(landmark)visible.push(landmark);
    visible.sort((a,b)=>depth(a)-depth(b));
    for(const n of visible){
      if(n===landmark){
        const selected=owner.id===this.pick;
        const group=create('g',{'data-pick-owner':owner.id,'aria-hidden':'true',opacity:this.state.isDim(owner)?.24:1});
        buildings.append(group);
        const profile=['spire',SDR_LANDMARK_HEIGHT];
        group.setAttribute('data-building','spire');
        if(!nearViewport(footprint(n).map(p=>project(p)),profile[1]*k*cam.sz))continue;
        lightAndShadow(n,profile,this.state.isDim(owner));
        const {tip}=renderBuilding(group,n,profile,'#a9e3f0',selected);
        lighting?.lightBuilding(group,n,profile,this.state.isDim(owner));
        labelCandidate(owner,[tip[0],tip[1]-11],selected?1030:915,false,tip);
        continue;
      }
      if(!n.w&&!n.h&&n.kind==='note'&&!n.label)continue;
      const isSel=n.id===this.pick,dim=this.state.isDim(n),col=resolveColor(n);
      const g=create('g',{opacity:dim?.24:1});tag(g,n.id,placeName(n));buildings.append(g);
      const a=footprint(n),foot=a.map(p=>project(p)),middle=[n.x+n.w/2,n.y+n.h/2];
      if(n.kind==='note'){
        if(!photo&&(flat||!sheet.main||k>1)&&n.label){const p=project(middle);labelCandidate(n,p,15);}
        continue;
      }
      const frameChild=n.parent!=='1'&&sheet.byId.get(n.parent);
      const profile=flat?undefined:buildingProfile(n);
      const portrait=!flat&&currentMain&&characterFor(n);
      const feet=portrait?project(middle):null;
      const height=flat?0:profile?profile[1]:frameChild?4:n.kind==='actor'?18:n.kind==='store'?35:n.kind==='document'?5:Math.min(35,Math.max(9,Math.min(n.w*.22,n.h*.47)));
      const figureSize=portrait?caps(n.h*k*.96,23,130):0;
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
      if(photo){polygon(g,foot,{fill:isSel?'#e8b05233':'transparent',stroke:isSel?'#b8581c':'none','stroke-width':2.3});}
      else if(portrait){
        const size=figureSize;
        drawCharacter(g,portrait,feet,size,isSel);
        const box=[feet[0]-size*.22,feet[1]-size,feet[0]+size*.22,feet[1]+2];
        silhouettes.push(box);if(isSel)keepClear.push({id:n.id,box});
      }else if(profile){
        lightAndShadow(n,profile,dim);
        drawn=renderBuilding(g,n,profile,col,isSel);
        lighting?.lightBuilding(g,n,profile,dim);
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
        let loc=portrait?[feet[0],feet[1]+11]:project(middle,height);
        let leader=null;
        if(drawn&&(isSel||cam.relative>1.6)){
          const center=(drawn.box[0]+drawn.box[2])/2;
          loc=[center,drawn.box[1]-10];
          leader=[center,drawn.box[1]];
        }
        labelCandidate(n,loc,isSel?1010:s,false,leader);
      }
      if(isSel&&!photo){polygon(g,foot,{fill:'none',stroke:'#ffdf9a','stroke-width':2.1});}
      const role=this.state.roleMatch(n);
      if(role){const [x,y]=project(a[1],height+2);
        if(role==='operation')g.append(create('circle',{cx:x,cy:y,r:3.4,fill:'#ffe08c',stroke:'#343f53'}));
        else polygon(g,[[x,y-4],[x+4,y],[x,y+4],[x-4,y]],{fill:'#d7b1ee',stroke:'#343f53'});}
    }
    const occupied=[];
    for(const entry of candidates.sort((a,b)=>b.level-a.level)){
      const {n,level,frame}=entry;
      if(this.state.isDim(n)&&level<800)continue;
      let [x,y]=entry.loc;const selected=n.id===this.pick;
      const isTower=!flat&&currentMain&&n.id===SDR_LANDMARK_ID;
      const distant=!flat&&cam.relative<1.6;
      let name=isTower?'СДР':(distant?overviewNames[n.label]:null)||shortTitle[n.label]||n.label;
      if(!sheet.main&&!frame&&flat&&k>.35)name=n.label;
      if(photo||!name||x<-32||x>w+32||y<-16||y>h+16)continue;
      const isScope=frame&&n.frame!=='group';
      if(distant&&!frame&&!isTower&&!selected&&level<500)continue;
      if(distant&&frame&&!isScope&&!selected)continue;
      const font=flat?caps(k*13,8,17):isScope?(n.frame==='system'?13:distant?10:11.5):caps(8.7+k*2,8.9,14);
      let title=(flat&&!sheet.main&&k>.40)?splitLabel(name,Math.max(12,n.w*k/(font*.52)),6):[crop(name,selected||k>1?54:31)];
      const lineH=font*1.13;
      const width=Math.min(w-6,Math.max(12,...title.map(v=>v.length*font*.57))+(isScope?11:7));
      const height=title.length*lineH+(isScope?7:3);
      if(frame){x+=width*.50+2;y+=!flat&&n.frame==='secure'?-height*.56:height*.50+1;}
      else if(!flat)y-=.5;
      const anchorX=x,anchorY=y;
      x=caps(x,width/2+3,w-width/2-3);
      y=caps(y,height/2+2,h-height/2-2);
      const positions=(!flat&&(frame||level>=510))?[[0,0],[0,-height-4],[0,height+4],[width*.3,-height-3]]:[[0,0]];
      const boxAt=(xx,yy)=>[xx-width/2-2,yy-height/2-1,xx+width/2+2,yy+height/2+1];
      const free=positions.find(([dx,dy])=>{const r=boxAt(x+dx,y+dy);return r[0]>=0&&r[1]>=0&&r[2]<=w&&r[3]<=h&&!keepClear.some(b=>b.id!==n.id&&overlaps(r,b.box))&&(selected||!occupied.some(b=>overlaps(r,b)));});
      if(!free)continue;x+=free[0];y+=free[1];const rect=boxAt(x,y);
      const from=entry.leader||[anchorX,anchorY];
      if(!flat&&Math.hypot(x-from[0],y-from[1])>8)polyline(labels,[from,[x,y]],{stroke:'#b6cfd3','stroke-width':.75,'pointer-events':'none'});
      if(x+width/2<1||x-width/2>w-1)continue;
      occupied.push(rect);const tagGroup=create('g',{'pointer-events':'none'});labels.append(tagGroup);
      if(isScope||selected||!flat&&level>=100){tagGroup.append(create('rect',{x:x-width/2,y:y-height/2,width,height,rx:isScope?3:2,fill:selected?'#fee0a5':flat?'#eef4f3':isScope?'#153b49':'#0d2430','fill-opacity':isScope||selected?.97:.88,stroke:isScope?resolveColor(n):'none','stroke-width':1}));}
      const plain=!flat&&!isScope&&!selected&&level<100;
      const text=create('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','font-size':font,'font-weight':isScope||selected?700:550,fill:selected?'#3d321f':flat?'#233745':isScope?resolveColor(n):'#e2f1f0',stroke:plain?dark:null,'stroke-width':plain?3:null,'stroke-linejoin':plain?'round':null,'paint-order':plain?'stroke':null});
      title.forEach((v,i)=>text.append(create('tspan',{x,y:y+(i-(title.length-1)/2)*lineH},v)));tagGroup.append(text);
    }
    // Keep source flow captions close to their original anchors and out of building silhouettes.
    for(const item of flowCaptions.sort((a,b)=>Number(b.chosen)-Number(a.chosen)||Number(b.interest)-Number(a.interest))){
      const {x,y,font,label,chosen}=item;
      if(x<0||x>w||y<0||y>h)continue;
      const half=Math.min(w*.47,label.length*font*.275+3),tx=caps(x,half+3,w-half-3);
      const box=dy=>[tx-half,y+dy-font*.85,tx+half,y+dy+font*.25];
      const dy=[0,-font*1.35,font*1.35,-font*2.7,font*2.7].find(off=>{
        const r=box(off);
        return r[1]>=0&&r[3]<=h&&!occupied.some(b=>overlaps(r,b))&&!silhouettes.some(b=>overlaps(r,b));
      });
      if(dy===undefined&&!chosen)continue;
      const offset=dy??0;
      if(Math.abs(offset)>font)polyline(labels,[[x,y],[tx,y+offset]],{stroke:'#8dabc0','stroke-width':.7,'pointer-events':'none'});
      occupied.push(box(offset));
      labels.append(create('text',{x:tx,y:y+offset,fill:'#ebf5f9',class:'flow-text','font-size':font,'text-anchor':'middle',stroke:dark,'stroke-width':4,'stroke-linejoin':'round','paint-order':'stroke','pointer-events':'none'},label));
    }
    if(nightCity){
      this.street?.mount(pavement,crowd,project,k,{w,h,co,si,occluders,
        reducedMotion:this.reducedMotion,flowSelected:!!activePath,filtered:this.state.filtered});
      this.air?.mount(airspace,project,k,{w,h,co,si,sy:cam.sy,sz:cam.sz,occluders,shadowHost:shadows,
        elapsedMs:this.elapsedMs,reducedMotion:this.reducedMotion,paused:this.paused,fastView:this.fastView,
        flowSelected:!!activePath,filtered:this.state.filtered});
      lighting.tick(this.elapsedMs);
    }
    this.transit.mount(traffic,activePath?edgeSelected:null,activePath||[],k,{
      elapsedMs:this.elapsedMs,reducedMotion:this.reducedMotion,paused:this.paused});
    this.cb.decorate?.(root,project);
    svg.dataset.life=flat?'off':this.reducedMotion?'reduced':this.paused?'paused':'running';
    svg.replaceChildren(root);this.renderRoot=root;
  }
}
