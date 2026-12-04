// Maintenance scenery on the November city sheet. Each route joins two surveyed street fronts.
const NS='http://www.w3.org/2000/svg';
const streets=[
  {kind:'cargo',from:'analytics',to:'monitor',u:.76,v:.15,color:'#f2b36c',offset:.31},
  {kind:'cargo',from:'publish',to:'nsud',u:.78,v:.26,color:'#a8d98d',offset:.08},
  {kind:'cargo',from:'design',to:'objects',u:.32,v:.70,color:'#df9fa1',offset:.62},
  {kind:'repair',from:'design',to:'objects',u:.75,v:.22,color:'#b3c5c6',offset:.38},
  {kind:'repair',from:'publish',to:'nsud',u:.18,v:.70,color:'#a7bccb',offset:.81}
];
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const mixPoint=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const fmt=v=>v.toFixed(2);
const pair=p=>fmt(p[0])+','+fmt(p[1]);
function attr(node,key,value){if(node.getAttribute(key)!==String(value))node.setAttribute(key,value);}
function show(node,visible){attr(node,'display',visible?'inline':'none');}
function el(parent,tag,attributes={}){
  const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attributes))node.setAttribute(k,v);
  if(parent)parent.append(node);return node;
}
const group=(root,a)=>el(root,'g',a);
const path=(host,d,fill,stroke='none',w=.35)=>el(host,'path',{d,fill,stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'});
const ellipse=(host,x,y,rx,ry,fill)=>el(host,'ellipse',{cx:x,cy:y,rx,ry,fill});
function route(sheet,spec){
  const source=m=>sheet.nodes.find(n=>n.model===m&&!n.caption&&(n.kind==='node'||n.kind==='store'));
  const a=source(spec.from),b=source(spec.to);if(!a||!b)return null;
  const lane=spec.kind==='repair'?22:10, y=Math.max(a.y+a.h,b.y+b.h)+lane;
  const start=[a.x+a.w*spec.u,y],end=[b.x+b.w*spec.v,y],length=Math.abs(start[0]-end[0]);
  // Skip abandoned or obstructed lanes after a diagram revision. All equipment stays in one enclosure.
  const x0=Math.min(start[0],end[0])-5,x1=Math.max(start[0],end[0])+19;
  const interiors=sheet.nodes.filter(n=>!n.caption&&['node','store','document','actor'].includes(n.kind));
  if(length<26||interiors.some(n=>n.x<x1&&n.x+n.w>x0&&n.y<y+4&&n.y+n.h>y-4))return null;
  const inFrame=(n,x)=>x>n.x&&x<n.x+n.w&&y>n.y&&y<n.y+n.h;
  if(sheet.frames.some(n=>inFrame(n,start[0])!==inFrame(n,end[0])||!inFrame(n,start[0])&&y>n.y&&y<n.y+n.h&&n.x>x0&&n.x+n.w<x1))return null;
  return {...spec,a,b,start,end,period:spec.kind==='cargo'?Math.max(14500,length*109+6800):Math.max(16000,length*130+6000),epoch:0};
}
function depth(pos,cam){return pos[0]*cam.si+pos[1]*cam.co;}
function inside(xy,cover){
  const [x,y]=xy,b=cover.box;if(!b||x<=b[0]||x>=b[2]||y<=b[1]||y>=b[3])return false;
  if(!cover.hull)return true;
  let hit=false;const pts=cover.hull;for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const a=pts[i],c=pts[j];if((a[1]>y)!==(c[1]>y)&&x<(c[0]-a[0])*(y-a[1])/(c[1]-a[1])+a[0])hit=!hit;
  }return hit;
}
function visible(pos,cam,covers,height){
  const q=cam.project(pos,height),m=22*cam.k+14;
  if(q[0]<-m||q[0]>cam.w+m||q[1]<-m||q[1]>cam.h+m)return false;
  const z=depth(pos,cam);return !covers.some(c=>c.depth>z+1&&inside(q,c));
}
function phase(run,ms){return (((ms-run.epoch)/run.period+run.offset)%1+1)%1;}
function job(run,time){
  const t=phase(run,time);
  if(run.kind==='cargo'){
    const travel=t<.18?0:t<.53?ease((t-.18)/.35):t<.69?1:1-ease((t-.69)/.30);
    const stage=t<.18?'load':t<.53?'haul':t<.69?'unload':'return';
    const handoff=t<.18?1-ease((t-.025)/.13):t<.53?0:ease((t-.54)/.13);
    return {t,pos:mixPoint(run.start,run.end,travel),stage,handoff,travel};
  }
  const reverse=t>=.5,half=t%0.5*2,walk=ease(half/.55),travel=reverse?1-walk:walk;
  return {t,half,travel,pos:mixPoint(run.start,run.end,travel),stage:half<.55?'walk':'repair',station:reverse?0:1,
    work:ease((half-.55)/.09)*(1-ease((half-.87)/.09)),direction:Math.sign(run.end[0]-run.start[0])*(reverse?-1:1),
    stride:travel*Math.abs(run.start[0]-run.end[0])*.65};
}

// The astromech rides on three sprung feet. The turning dome keeps its lens clear of the cargo bed.
function cargoRobot(host){
  const root=group(host,{'data-crew-body':'astromech'}),shadow=ellipse(root,1.3,0,4,.85,'#132330');
  attr(shadow,'opacity','.62');
  const body=group(root);path(body,'M-3.1 -5.8l-1.0 .75L-4.8 -.9l-1.0 .35L-5.8 -.12l2.78 .13 .43-1.07 .66-3.7Z','#8dabb0','#364d60');
  path(body,'M1.9 -5.65l1.58 .39 1.0 4.12 1.1 .48 .23 .67-2.60 .12-.73-.85-.73-3.99Z','#c6d6d1','#354a5b');
  path(body,'M-.91 -2.13l1.59 .01 .27 1.56L1.56 -.14l-2.73 .05 .28-.63Z','#a4b8b8','#324f62');
  path(body,'M-2.87 -6.31Q-.34 -7.0 2.64 -6.26L2.41 -2.39Q.23 -1.32 -2.61 -2.22Z','#d4e5dc','#354d5e');
  path(body,'M-2.87 -6.17Q-.24 -6.60 2.65 -6.23l-.03 1.04Q.10 -4.66 -2.78 -5.22Z','#457c9e');
  const dome=group(body);path(dome,'M-3.05 -6.38Q-3.02 -8.67 -.92 -9.19Q1.27 -9.66 2.54 -8.11L3 -6.52Q.01 -5.81 -3.05 -6.38Z','#bdd4d7','#3a5567');
  path(dome,'M-2.68 -7.17l.33-.58 .89-.14 .1.56ZM.30 -9.02l.64 .04 .55.38-.71.16Z','#416e95');
  const eye=group(dome);ellipse(eye,.56,-7.55,.64,.59,'#203c55');ellipse(eye,.68,-7.66,.25,.22,'#7bf3ec');
  const detail=group(body);
  path(detail,'M-1.92 -4.67l1.16 .13-.03 1.94-1.13-.19Zm2.08 .08 1.21-.11-.04.46-1.15 .10Zm.03 .99 1.12-.06-.00.40-1.11 .11Z','#557e91');
  path(detail,'M-4.60 -1.01l1.52 .18M3.3 -.93l1.38-.09M-2.53 -2.74l.37 .12M1.88 -2.75l.32-.09','none','#6696a4',.24);
  return {root,detail,eye};
}
function technician(host,color){
  const root=group(host,{'data-crew-body':'technician'});ellipse(root,.3,0,3.8,.74,'#152532');
  const facing=group(root),legs=[0,1].map((_,i)=>({leg:path(facing,'','none',i?'#899ba6':'#546975',1.22),foot:path(facing,'','#526776','#283e50',.3)}));
  const torso=group(facing);path(torso,'M-2.1 -10.0Q0 -10.95 2.25 -10.27l.28 4.07L1.18 -4.74l-2.9 .14-1.06-1.49Z',color,'#354d5e');
  path(torso,'M-1.6 -9.14Q-.11 -9.45 1.75 -9.12l-.09 2.60Q.06 -5.95 -1.49 -6.43Z','#698593','#4c6475',.25);
  path(torso,'M-2.22 -9.73l-1.18 .96-.28 2.77L-2.40 -5.4','none','#91a6aa',.84);
  // Sliding visor, square jaw, little rivets and a single antenna make the tall silhouette readable.
  path(torso,'M-1.72 -10.81l-.15-2.58q.08-1.48 1.63-1.69 1.74-.13 2.11 1.20l.13 2.65-.49.63q-1.71.63-3.23-.21Z','#a7b9b9','#3b5363');
  path(torso,'M-1.41 -13.49l.63-.48 2.98.12.37.47-.28 1.02-3.33.19-.38-.38Z','#2e4657','#ced9cf',.26);
  path(torso,'M-.55 -13.01l.64 -.04m.77 -.05 .74-.02','none','#ffe1a0',.41);
  path(torso,'M-.02 -15.1l.40-1.51','none','#829ba3',.35);ellipse(torso,.43,-16.77,.41,.42,'#e3ac72');
  const detail=group(torso);path(detail,'M-.96 -11.54l2.44-.13m-1.89.03.02.45m.56-.46.03.42m.55-.46.04.37M-1.17 -7.14l2.36 -.15','none','#405e6c',.23);
  ellipse(detail,1.04,-8.60,.30,.28,'#ffb76d');
  const arm=path(facing,'','none','#849ba5',1.10),shoulder=ellipse(facing,1.76,-9.6,.68,.72,'#b3c1bf');
  const tool=group(facing);path(tool,'M-.25 1.22l.10-3.28-.78-.66-.11-.89.51-.37.23.91.82.17.44-.61-.12-.62.65.28.19.88-.70 1.05-.25 3.17Z','#e7d8ab','#685b49',.25);
  const sparks=group(facing);path(sparks,'M0 -1.03l.18 -1.17M.85 -.73l1.0-.65M1.13 .16l1.01 .13M-.49-.82l-.66-.86','none','#ffcb71',.29);
  return {root,facing,legs,torso,detail,arm,shoulder,tool,sparks};
}
function prism(root,colors){
  const g=group(root);const top=path(g,'',colors[0]),x=path(g,'',colors[1]),y=path(g,'',colors[2]);
  const stripe=path(g,'','none',colors[3],.6);
  return {g,top,x,y,stripe};
}
function block(model,cam,pos,rx,ry,z0,z1,band){
  const sideX=cam.si>=0?rx:-rx,sideY=cam.co>=0?ry:-ry;
  const point=([x,y,z])=>cam.project([pos[0]+x,pos[1]+y],z);
  const poly=(el,pts)=>attr(el,'d','M'+pts.map(q=>pair(point(q))).join('L')+'Z');
  poly(model.x,[[sideX,-ry,z0],[sideX,ry,z0],[sideX,ry,z1],[sideX,-ry,z1]]);
  poly(model.y,[[-rx,sideY,z0],[rx,sideY,z0],[rx,sideY,z1],[-rx,sideY,z1]]);
  poly(model.top,[[-rx,-ry,z1],[rx,-ry,z1],[rx,ry,z1],[-rx,ry,z1]]);
  const line=band?[[-rx*.35,-ry,z1+.04],[-rx*.35,sideY,z1+.04],[-rx*.35,sideY,z0+.12]]:[[-rx*.75,sideY,z1-.4],[rx*.75,sideY,z1-.4]];
  attr(model.stripe,'d','M'+line.map(q=>pair(point(q))).join('L'));attr(model.stripe,'stroke-width',fmt(Math.max(.45,cam.k*(band?.65:.40))));
}
const palletColors=['#71828a','#425f70','#526d77','#c5c3a0'];
function makeCargo(host,run){
  const root=group(host,{'data-city-crew':'cargo','data-crew-from':run.a.id,'data-crew-to':run.b.id});
  const pads=[0,1].map(()=>prism(root,palletColors));
  const bed=prism(root,['#66848b','#426472','#263e52','#8ee5cf']);
  const tow=path(root,'','none','#9baab0');
  const cube=prism(root,[run.color,'#ac714c','#cb8c59','#ffeeaf']);
  const bot=cargoRobot(root);return {root,pads,bed,tow,cube,bot};
}
function makeRepair(host,run){
  const root=group(host,{'data-city-crew':'repair','data-crew-from':run.a.id,'data-crew-to':run.b.id});
  const cabinets=[0,1].map(()=>{
    const box=prism(root,['#728b8e','#435e71','#506b74','#a0adaa']);
    const tray=path(box.g,'','#364e5b','#9bb9b0',.56),hatch=path(box.g,'','#658691','#b5c4ba',.56),lamp=ellipse(box.g,0,0,.7,.7,'#e3ab6b');
    return {box,tray,hatch,lamp};});
  return {root,cabinets,bot:technician(root,run.color)};
}
function transform(node,xy,k){attr(node,'transform','translate('+pair(xy)+') scale('+fmt(k)+')');}
const shift=(p,x,y=0)=>[p[0]+x,p[1]+y];
function setOrder(group,items){
  const next=items.map(([id])=>id).join(',');if(group._crewOrder===next)return;
  group._crewOrder=next;for(const [,node] of items)group.append(node);
}
function renderCargo(run,j,cam,covers,time,remount){
  const model=run.model;
  if(remount)for(const [i,pad] of model.pads.entries()){
    const pos=shift(i===0?run.start:run.end,16,-2);const seen=visible(pos,cam,covers,1);
    show(pad.g,seen);if(seen)block(pad,cam,pos,3.6,3.4,.15,1.35,false);
  }
  const pos=j.pos,bed=shift(pos,7,-1),machine=visible(pos,cam,covers,5),bedSeen=visible(bed,cam,covers,1.0);
  show(model.bot.root,machine);show(model.bed.g,bedSeen);show(model.tow,machine&&bedSeen);
  if(bedSeen)block(model.bed,cam,bed,3.45,3.03,.96,2.14,false);
  if(machine&&bedSeen){attr(model.tow,'d','M'+pair(cam.project(pos,1.40))+'L'+pair(cam.project(bed,1.28)));attr(model.tow,'stroke-width',fmt(Math.max(.5,cam.k*.85)));}
  if(machine){const k=clamp(cam.k,.73,15);transform(model.bot.root,cam.project(pos,.2),k);
    show(model.bot.detail,cam.k>.9);attr(model.bot.eye,'transform','translate('+fmt(.66*Math.sin(time/710))+',0)');}
  const {t,handoff}=j,returning=j.stage==='return';
  const cargoPos=returning?shift(run.end,16,-2):shift(pos,mix(7,16,handoff),mix(-1,-2,handoff));
  const height=returning?1.35:mix(2.14,1.35,handoff)+Math.sin(handoff*Math.PI)*4.2;
  const size=returning?1-ease((t-.72)/.09):ease(t/.028);
  const cargoSeen=size>.04&&visible(cargoPos,cam,covers,height+2.6);
  show(model.cube.g,cargoSeen);if(cargoSeen)block(model.cube,cam,cargoPos,2.55*size,2.55*size,height,height+5.1*size,true);
  // Reverse near/far order when the spectator crosses the delivery dolly's axle.
  const mobile=[['bed',model.bed.g,depth(bed,cam)-.03],['bot',model.bot.root,depth(pos,cam)],['cube',model.cube.g,depth(cargoPos,cam)+.12]];
  setOrder(model.root,mobile.sort((a,b)=>a[2]-b[2]));
}
function renderRepair(run,j,cam,covers,time){
  const model=run.model,bot=model.bot;
  for(const [i,station] of model.cabinets.entries()){
    const loc=shift(i?run.end:run.start,7,-1.7),seen=visible(loc,cam,covers,4.7);show(station.box.g,seen);if(!seen)continue;
    block(station.box,cam,loc,2.7,1.55,.2,7.7,false);
    const world=(x,y,z)=>cam.project(shift(loc,x,y),z);
    const near=cam.co>=0?1:-1,hinge=-1.85,turn=i===j.station?j.work:0;
    const panel=(n,coords)=>attr(n,'d','M'+coords.map(q=>pair(world(...q))).join('L')+'Z');
    panel(station.tray,[[hinge,near*1.57,2],[1.82,near*1.57,2],[1.82,near*1.57,6.45],[hinge,near*1.57,6.45]]);
    const dx=Math.cos(turn*1.3)*3.65,dy=near*Math.sin(turn*1.3)*3.65;
    panel(station.hatch,[[hinge,near*1.59,2],[hinge+dx,near*1.59+dy,2],[hinge+dx,near*1.59+dy,6.45],[hinge,near*1.59,6.45]]);
    const status=world(1.42,near*1.60,6.96);attr(station.lamp,'cx',fmt(status[0]));attr(station.lamp,'cy',fmt(status[1]));
    attr(station.lamp,'rx',fmt(clamp(cam.k*.48,.6,6)));attr(station.lamp,'ry',fmt(clamp(cam.k*.40,.5,5)));
    attr(station.lamp,'fill',i===j.station&&j.stage==='repair'&&j.half<.84?'#ffb971':'#83dfb9');
  }
  const seen=visible(j.pos,cam,covers,8.0);show(bot.root,seen);if(!seen)return;
  const k=clamp(cam.k,.67,15),foot=cam.project(j.pos,.20);transform(bot.root,foot,k);
  const direction=j.stage==='walk'?j.direction:1,sign=direction*cam.co>=0?1:-1;
  attr(bot.facing,'transform','scale('+sign+',1)');show(bot.detail,cam.k>.9);
  const gait=j.stage==='walk'?Math.sin(j.stride):0,bob=Math.abs(gait)*.44;
  attr(bot.torso,'transform','translate(0,'+fmt(-bob)+')');attr(bot.shoulder,'cy',fmt(-9.60-bob));
  for(const [i,limb] of bot.legs.entries()){
    const swing=(i?-1:1)*gait,hx=i?.78:-.72,fx=hx+2.15*swing,fy=-Math.max(0,swing)*.86;
    attr(limb.leg,'d','M'+fmt(hx)+' -5.22L'+fmt(hx+swing*1.1+Math.max(0,swing)*.56)+' '+fmt(-2.78-.41*Math.max(0,swing))+'L'+fmt(fx)+' '+fmt(fy-.38));
    attr(limb.foot,'d','M'+fmt(fx-.49)+' '+fmt(fy-.72)+'l1.04 .02 .89 .39 .08 .36-2.23-.01Z');
  }
  const panel=cam.project(shift(j.station?run.end:run.start,6,-.1),5.18),pulse=Math.sin(time/170),activity=j.work;
  const target=[(panel[0]-foot[0])/k*sign,(panel[1]-foot[1])/k];
  const wrist=[mix(2.42+gait*.76,target[0]-1.25,activity),mix(-6.01-bob,target[1]+1.7+pulse*.28,activity)];
  const elbow=[mix(3.21+gait*.40,wrist[0]*.52+.72,activity),mix(-7.93-bob,wrist[1]-1.5+pulse*.25,activity)];
  attr(bot.arm,'d','M1.76 '+fmt(-9.6-bob)+'L'+pair(elbow)+'L'+pair(wrist));
  const rotation=mix(-21+gait*9,26+pulse*16,activity);
  attr(bot.tool,'transform','translate('+pair(wrist)+') rotate('+fmt(rotation)+')');
  show(bot.sparks,activity>.92&&Math.sin(time/110)>.22);
  if(activity>.92)attr(bot.sparks,'transform','translate('+pair(target)+') rotate('+fmt(pulse*24)+')');
  const items=model.cabinets.map((c,i)=>['c'+i,c.box.g,depth(shift(i?run.end:run.start,7,-1.7),cam)]);
  items.push(['bot',bot.root,depth(j.pos,cam)]);setOrder(model.root,items.sort((a,b)=>a[2]-b[2]));
}

export function createMaintenanceCrews(sheet){
  if(!sheet?.main||sheet.oct)return null;
  const runs=streets.map(s=>route(sheet,s)).filter(Boolean);if(!runs.length)return null;
  let root,cam,covers=[],paused=false,reduced=false,quiet=false,active=[],last=NaN;
  const picked={cargo:-1,repair:-1};
  function render(time,remount=false){
    if(!cam||!root||quiet||(!remount&&Number.isFinite(last)&&time>=last&&time-last<(cam.k<.88?65:34)))return;
    last=time;const order=[];
    for(const run of active){const j=job(run,time);attr(run.model.root,'data-crew-stage',j.stage);
      if(run.kind==='cargo')renderCargo(run,j,cam,covers,time,remount);else renderRepair(run,j,cam,covers,time);
      order.push([run.a.id+run.kind,run.model.root,depth(j.pos,cam)]);
    }
    setOrder(root,order.sort((a,b)=>a[2]-b[2]));
  }
  function reproject(camera,occluders,time=0){
    if(!root||!camera)return;cam=camera;covers=occluders||[];active=[];
    for(const run of runs){
      const a=cam.project(run.start,0),b=cam.project(run.end,0),m=27*cam.k+15;
      const seen=!quiet&&Math.min(a[0],b[0])<cam.w+m&&Math.max(a[0],b[0])> -m&&Math.min(a[1],b[1])<cam.h+m&&Math.max(a[1],b[1])> -m;
      show(run.model.root,seen);if(seen)active.push(run);
    }
    render(time,true);
  }
  function mount(host,camera,opts={}){
    if(!host||!camera)return;
    if(!root){root=group(null,{'data-city-scenery':'maintenance-crews','pointer-events':'none','aria-hidden':'true'});
      for(const run of runs)run.model=run.kind==='cargo'?makeCargo(root,run):makeRepair(root,run);}
    if(root.parentNode!==host)host.append(root);
    paused=!!opts.paused;reduced=!!opts.reducedMotion;quiet=!!(opts.filtered||opts.flowSelected);show(root,!quiet);
    reproject(camera,opts.occluders,opts.elapsedMs||0);
  }
  function inspect(kind,time=0){
    const options=runs.filter(r=>r.kind===kind);if(!options.length)return null;
    picked[kind]=(picked[kind]+1)%options.length;
    const run=options[picked[kind]],start=kind==='cargo'?.095:.397;
    run.epoch=time+(run.offset-start)*run.period;
    const j=job(run,time);render(time,true);
    return {x:j.pos[0]+3,y:j.pos[1],z:kind==='cargo'?3.5:6.4,angle:-.22,pitch:.76,width:78,height:52,from:run.a.label,to:run.b.label};
  }
  return {mount,reproject,inspect,tick(time){if(!paused&&!reduced)render(time);},get moving(){return active.length>0&&!paused&&!reduced&&!quiet;}};
}
