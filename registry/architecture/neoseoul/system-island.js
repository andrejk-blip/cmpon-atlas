import {mountUndercity} from './undercity.js?v=under1';
// The upper rim is the four surveyed corners of the system, at the same elevation
// as its buildings. All of the sculpted material is below, and inside, that rim.
const NS='http://www.w3.org/2000/svg';
const meshes=new WeakMap();
let sequence=0;
const dormant={moving:false,tick(){}};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const fmt=v=>Math.round(v*100)/100;
const pair=p=>fmt(p[0])+','+fmt(p[1]);
const outline=points=>'M'+points.map(pair).join('L')+'Z';
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function add(parent,name,attrs){
  const e=document.createElementNS(NS,name);
  for(const [key,val] of Object.entries(attrs))e.setAttribute(key,val);
  parent.append(e);
  return e;
}
function noise(i,seed){
  const n=Math.sin(i*37.81+seed*79.52)*43758.5453;
  return n-Math.floor(n);
}
const stone=[
  ['#243347','#2b3c50','#304654','#3a4b60','#3c5664'],
  ['#1a263b','#223346','#28374d','#2b4052','#30475b'],
  ['#172238','#1d2b40','#213148','#25364a','#2a3a51']
];
const metal=['#264451','#335965','#263e55','#405b6b'];

export function islandHull(s){
  if(meshes.has(s))return meshes.get(s);
  const unit=Math.min(s.w,s.h),ring=[],faces=[],girders=[],motors=[];
  const corners=[[0,0],[1,0],[1,1],[0,1]];
  const world=(u,v,z)=>[s.x+u*s.w,s.y+v*s.h,z*unit];
  for(let side=0;side<4;side++){
    const sideLength=side%2?s.h:s.w;
    const count=clamp(Math.round(sideLength/unit*6.8),4,22);
    for(let j=0;j<count;j++){
      const i=ring.length,[u,v]=mix(corners[side],corners[(side+1)%4],j/count);
      const sample=(shrink,z)=>world(u+(.5-u)*shrink,v+(.5-v)*shrink,z);
      const rough=noise(i,12),fold=noise(i,32);
      ring.push({side,j,count,
        top:sample(0,0),lip:sample(.001,-.012),beam:sample(.013,-.024),
        ledge:sample(.014,-.041),shoulder:sample(.030+.015*fold,-.052-.011*rough),
        fold:sample(.045+.038*rough,-.088-.032*fold),
        root:sample(.071+.062*fold,-.115-.092*rough)
      });
    }
  }
  const push=(p,color)=>faces.push({p,color});
  const chip=(p,level,i,salt,direction)=>{
    const index=clamp(Math.floor(noise(i,salt)*3.2+direction),0,4);
    push(p,stone[level][index]);
  };
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],side=a.side;
    const light=[.65,.25,1.42,.84][side];
    push([a.top,b.top,b.lip,a.lip],['#436876','#38586c','#50717a','#3e5b6d'][side]);
    push([a.lip,b.lip,b.beam,a.beam],'#1b2b40');
    push([a.beam,b.beam,b.ledge,a.ledge],metal[side]);
    push([a.ledge,b.ledge,b.shoulder,a.shoulder],'#1b2c3c');
    chip([a.shoulder,b.shoulder,a.fold],0,i,6,light);
    chip([b.shoulder,b.fold,a.fold],0,i,13,light-.45);
    chip([a.fold,b.fold,b.root],1,i,8,light);
    chip([a.fold,b.root,a.root],2,i,21,light);
    if((a.j+side)%3===1){
      // Square-hewn splinters taper independently beneath the structural belt.
      const end=mix(a.root,b.root,.37+.25*noise(i,4));
      end[0]+=(s.x+s.w*.5-end[0])*.028;
      end[1]+=(s.y+s.h*.5-end[1])*.028;
      end[2]-=unit*(.059+.033*noise(i,1));
      const bevel=mix(a.root,b.root,.58);
      bevel[2]-=.016*unit;
      chip([a.root,bevel,end],2,i,11,light);
      chip([bevel,b.root,end],1,i,17,light);
    }
    // Narrow navigation lamps are inset into the rim, not part of the floor mesh.
    const seam=mix(a.beam,b.beam,.12),far=mix(a.beam,b.beam,.88);
    const line=(u,v,t)=>[mix(mix(a.beam,b.beam,u),mix(a.ledge,b.ledge,u),t),
      mix(mix(a.beam,b.beam,v),mix(a.ledge,b.ledge,v),t)];
    girders.push({side,seam:[seam,far],amber:i%5===3,slit:line(.21,.32,.49),
      louvers:[line(.44,.49,.42),line(.54,.59,.42),line(.64,.69,.42)]});
    if(a.j===1||a.count>7&&a.j===a.count-3){
      const p=mix(a.root,b.root,.55);
      // The visible lower rim hides the mount. A soft jet tapers into open air.
      motors.push({side,p,unit:unit*(.011+.0025*noise(i,7))});
    }
  }
  const mesh={corners:corners.map(([u,v])=>world(u,v,0)),faces,girders,motors,unit};
  meshes.set(s,mesh);
  return mesh;
}

function signedArea(p){
  let twice=0;
  for(let i=0;i<p.length;i++){
    const q=p[(i+1)%p.length];
    twice+=p[i][0]*q[1]-p[i][1]*q[0];
  }
  return twice;
}
function visibleBox(points,w,h,pad=3){
  return !points.every(p=>p[0]<-pad)&&!points.every(p=>p[0]>w+pad)&&
    !points.every(p=>p[1]<-pad)&&!points.every(p=>p[1]>h+pad);
}
function deckOnScreen(points,w,h){
  if(!visibleBox(points,w,h))return false;
  // A rotated island's bounding box includes empty sky. Test the four edge normals
  // as well, so zooming into an external district can put the mesh clock to sleep.
  return points.every(([x,y],i)=>{
    const b=points[(i+1)%points.length],dx=b[0]-x,dy=b[1]-y;
    const px=dy<0?w+2:-2,py=dx>0?h+2:-2;
    return dx*(py-y)-dy*(px-x)>=0;
  });
}
function drawMotor(group,motor,cam,jet){
  const [x,y,z]=motor.p,r=motor.unit,project=cam.project;
  const at=(u,v,d)=>project([x+u*r,y+v*r],z+d*r);
  const rim=(radius,d)=>Array.from({length:8},(_,i)=>{
    const a=i*Math.PI/4;
    return at(Math.cos(a)*radius,Math.sin(a)*radius,d);
  });
  const top=rim(.78,.28),base=rim(.69,-1.47);
  if(!visibleBox([...top,...base,at(0,0,-6.5)],cam.w,cam.h))return;
  let left=0,right=0;
  for(let i=1;i<base.length;i++){
    if(base[i][0]<base[left][0])left=i;
    if(base[i][0]>base[right][0])right=i;
  }
  const tail=at(0,0,-5),h=tail[1]-Math.min(base[left][1],base[right][1]);
  const d='M'+pair(base[left])+'Q'+pair([base[left][0],tail[1]-.40*h])+' '+pair(tail)+
    'Q'+pair([base[right][0],tail[1]-.63*h])+' '+pair(base[right])+'Z';
  add(group,'path',{d,fill:'url(#'+jet+')'});
  const ordered=[...top.map((p,i)=>({p,i}))].sort((a,b)=>a.p[1]-b.p[1]);
  for(const {i} of ordered){
    const j=(i+1)%8,face=[top[i],top[j],base[j],base[i]];
    if(signedArea(face)<-.04)
      add(group,'path',{d:outline(face),fill:i%2?'#43596a':'#273e51'});
  }
  add(group,'path',{d:outline(rim(.67,-1.48)),fill:'#8ae2df',opacity:.68});
}

const pulses=[
  {at:420,duration:3200,u:.25,v:.32,reach:.80},
  {at:9640,duration:4100,u:.84,v:.77,reach:.92},
  {at:22150,duration:3600,u:.49,v:.18,reach:.85},
  {at:32720,duration:3300,u:.13,v:.74,reach:.82}
];
function makeDeck(parent,s,cam,id,still,quiet,fast){
  const {w,h}=s,origin=cam.project([s.x,s.y]);
  const transform='matrix('+[cam.co*cam.k,cam.si*cam.sy*cam.k,-cam.si*cam.k,
    cam.co*cam.sy*cam.k,...origin].join(' ')+')';
  const deck=add(parent,'g',{transform,'data-island-surface':'mesh'});
  const defs=add(deck,'defs',{}),glaze=add(defs,'linearGradient',{id:id+'-film',x2:'90%',y2:'100%'});
  for(const [offset,color,alpha] of [['0%','#53798c',.125],['52%','#457a85',.14],['100%','#32837d',.19]])
    add(glaze,'stop',{offset,'stop-color':color,'stop-opacity':alpha});
  add(deck,'rect',{x:0,y:0,width:w,height:h,fill:'url(#'+id+'-film)'});
  const nominal=Math.min(w,h)/19,cols=Math.round(w/nominal),rows=Math.round(h/nominal);
  const cellPx=nominal*cam.k*cam.sy;
  const stride=cellPx<5 ? 4 : cellPx<10 ? 2 : cellPx>40&&!fast ? .5 : 1;
  let minor='',major='';
  for(let x=stride;x<cols;x+=stride){
    const xx=fmt(w*x/cols),line='M'+xx+',0V'+fmt(h);
    if((x/stride)%4===0)major+=line;else minor+=line;
  }
  for(let y=stride;y<rows;y+=stride){
    const yy=fmt(h*y/rows),line='M0,'+yy+'H'+fmt(w);
    if((y/stride)%4===0)major+=line;else minor+=line;
  }
  const line={fill:'none','vector-effect':'non-scaling-stroke'};
  add(deck,'path',{...line,d:minor,stroke:'#6ab6be','stroke-width':.62,'stroke-opacity':.26});
  add(deck,'path',{...line,d:major,stroke:'#7dc6c7','stroke-width':.78,'stroke-opacity':.36});
  if(fast)return dormant;
  const g=add(defs,'radialGradient',{id:id+'-current',gradientUnits:'userSpaceOnUse',cx:0,cy:0,r:1});
  for(const [offset,color,alpha] of [
    ['0%','#62aeba',0],['57%','#62aeba',0],['66%','#6ec6cc',.23],['74%','#5ea5b8',.07],
    ['80%','#67bcc4',.24],['89%','#a1fff0',.95],['95%','#77dbdb',.50],['100%','#6ec9d3',0]
  ])add(g,'stop',{offset,'stop-color':color,'stop-opacity':alpha});
  // Scale this stroke with the deck. A non-scaling stroke evaluates its gradient
  // in screen coordinates and the wave would slide away from its grid on zoom.
  const wave=add(deck,'path',{d:minor+major,fill:'none',stroke:'url(#'+id+'-current)',
    'stroke-width':1.5/(cam.k*Math.sqrt(cam.sy)),opacity:0,'data-island-wave':'mesh'});
  let previous=null,bucket=-1;
  function paint(elapsedMs){
    const frame=Math.floor(elapsedMs/42);
    if(frame===bucket)return;
    bucket=frame;
    const time=elapsedMs%43600,event=pulses.find(e=>e.at<=time&&time<e.at+e.duration);
    if(!event){
      if(previous)wave.setAttribute('opacity',0);
      previous=null;
      return;
    }
    if(event!==previous){
      g.setAttribute('cx',fmt(event.u*w));
      g.setAttribute('cy',fmt(event.v*h));
    }
    const t=(time-event.at)/event.duration;
    const fade=Math.min(t/.18,1,(1-t)/.26);
    g.setAttribute('r',fmt(Math.max(1,w,h)*event.reach*(.035+.965*t)));
    wave.setAttribute('opacity',fmt(fade*(quiet ? .25 : .84)));
    previous=event;
  }
  paint(still.time);
  return {moving:!still.frozen,tick:still.frozen?dormant.tick:paint};
}

export function drawSystemIsland(parent,system,cam,{elapsedMs=0,paused=false,reducedMotion=false,fastView=false,quiet=false}={}){
  if(!system||!(system.w>0&&system.h>0)||!cam||!(cam.k>0))return dormant;
  const mesh=islandHull(system),screen=p=>cam.project(p,p[2]);
  const top=mesh.corners.map(screen),below=mesh.corners.map(p=>cam.project(p,-mesh.unit*.49));
  if(!visibleBox([...top,...below],cam.w,cam.h,mesh.unit*cam.k*.06+3)){
    // Keep a light, world-anchored grid for an island entering the viewport during a drag.
    return makeDeck(parent,system,cam,'system-island-'+(++sequence),{time:elapsedMs,frozen:true},quiet,true);
  }
  const root=add(parent,'g',{'pointer-events':'none','aria-hidden':'true','data-city-island':'system'});
  const id='system-island-'+(++sequence),defs=add(root,'defs',{});
  const clip=add(defs,'clipPath',{id:id+'-skirt',clipPathUnits:'userSpaceOnUse'});
  // The deck is translucent. Only the part of its underside physically visible
  // beyond its projected rim should ever be drawn through that translucency.
  const outer='M-10,-10H'+(cam.w+10)+'V'+(cam.h+10)+'H-10Z';
  add(clip,'path',{d:outer+outline(top),'clip-rule':'evenodd','fill-rule':'evenodd'});
  const hull=add(root,'g',{'clip-path':'url(#'+id+'-skirt)','data-island-underside':'facets'});
  const jet=add(defs,'linearGradient',{id:id+'-jet',x2:0,y2:1,gradientUnits:'objectBoundingBox'});
  for(const [offset,alpha] of [['0%',.78],['29%',.42],['68%',.10],['100%',0]])
    add(jet,'stop',{offset,'stop-color':'#75e4ef','stop-opacity':alpha});
  const facing=[-cam.co,cam.si,cam.co,-cam.si];
  const visibleDetail=!fastView&&mesh.unit*cam.k>115;
  if(visibleDetail)for(const m of mesh.motors)if(facing[m.side]>.07)drawMotor(hull,m,cam,id+'-jet');
  const faces=[];
  for(const f of mesh.faces){
    const projected=f.p.map(screen);
    if(signedArea(projected)>=-.16||!visibleBox(projected,cam.w,cam.h))continue;
    const depth=f.p.reduce((sum,[x,y,z])=>sum+(x*cam.si+y*cam.co)*cam.sz+z*cam.sy,0)/f.p.length;
    faces.push({d:outline(projected),color:f.color,depth});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {d,color} of faces)
    add(hull,'path',{d,fill:color,stroke:color,'stroke-width':.36,'stroke-linejoin':'round'});
  const segments={rail:'',window:'',amber:'',louver:''};
  function span(points){return 'M'+pair(screen(points[0]))+'L'+pair(screen(points[1]));}
  for(const girder of mesh.girders){
    if(facing[girder.side]<.09||!visibleBox(girder.seam.map(screen),cam.w,cam.h))continue;
    segments.rail+=span(girder.seam);
    if(!visibleDetail)continue;
    segments[girder.amber?'amber':'window']+=span(girder.slit);
    if(cam.k>.7)for(const louver of girder.louvers)segments.louver+=span(louver);
  }
  for(const [name,color,alpha,width] of [
    ['rail','#79c8cc',.44,.68],['window','#a3e2e4',.78,1.06],['amber','#edba81',.81,1.13],['louver','#131f30',.86,1.1]
  ]){
    if(segments[name])add(hull,'path',{d:segments[name],fill:'none',stroke:color,'stroke-opacity':alpha,'stroke-width':width});
  }
  const under=mountUndercity(hull,system,cam,{elapsedMs,paused,reducedMotion,fastView});
  const deckVisible=deckOnScreen(top,cam.w,cam.h);
  const deck=makeDeck(root,system,cam,id,{time:elapsedMs,frozen:paused||reducedMotion||!deckVisible},quiet,fastView||!deckVisible);
  if(!under)return deck;
  return {moving:true,tick(time){under.tick(time);if(deck.moving)deck.tick(time);}};
}
