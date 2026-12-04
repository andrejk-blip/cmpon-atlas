// Street scenery in the November edition. Walks are local to one source enclosure.
// They are never selectable and have no relationship to data flows or role permissions.
import {createCityPerson} from './people-geometry.js?v=depth1';
import {drawStreetProp,fixtureSize} from './street-props.js?v=sky1';

const NS = 'http://www.w3.org/2000/svg';
const sidewalks = [
  {from:['publish','s',.29], to:['nsud','s',.44], street:'s', cast:['field-worker','osi-consumer'], furniture:'shelter', corner:['cart',.34]},
  {from:['analytics','s',.64], to:['monitor','s',.18], street:'s', cast:['public-user-a','respondent'], furniture:'bench'},
  {from:['process','s',.20], to:['monitor','n',.27], street:'across', cast:['agency-user'], furniture:'lamp'},
  {from:['design','s',.65], to:['objects','s',.26], street:'s', cast:['public-user-b','respondent-user'], furniture:'trees', corner:['cycles',.28]},
  {from:['respondent','s',.66], to:['collect','s',.38], street:'s', cast:['respondent','field-worker'], furniture:'bench'},
  {from:['interviewer','s',.25], to:['ocr','e',.43], street:'across', cast:['field-worker'], furniture:'trees'},
  {from:['warehouse','e',.84], to:['administrative','e',.22], street:'e', cast:['respondent-user','osi-consumer'], furniture:'lamp'},
  {from:['intake','s',.73], to:['secure-store','w',.5], street:'corner', cast:[], furniture:'lamp'},
  {from:['ern','e',.78], to:['health','e',.31], street:'e', cast:['osi-consumer'], furniture:'trees', corner:['vending',.49]},
  {from:['agencies','e',.4], to:['togs','e',.64], street:'e', cast:['public-user-a'], furniture:'bench'},
  {from:['publish','n',.72], to:['portal','w',.61], street:'corner', cast:['respondent'], furniture:'lamp'}
];
// Keep the cast recognisable by the clothes and hair in their original city portraits.
const outfits = {
  'respondent': {coat:'#35abb0',trousers:'#267c86',shoes:'#eee8d7',hair:'#222e38',skin:'#e6bca2',hairStyle:'bob',accessory:'scarf',accent:'#dedaca'},
  'field-worker': {coat:'#353b42',trousers:'#4e463e',shoes:'#594c41',hair:'#292b29',skin:'#b98264',hairStyle:'short',accessory:'scarf',accent:'#a45933'},
  'osi-consumer': {coat:'#c39a43',trousers:'#455771',shoes:'#946d48',hair:'#413029',skin:'#ba886a',hairStyle:'bob',accessory:'bag',accent:'#8d6644'},
  'agency-user': {coat:'#575a66',trousers:'#413f46',shoes:'#38333a',hair:'#777675',skin:'#a47d60',hairStyle:'short',accessory:'tablet',accent:'#80b9ca'},
  'public-user-a': {coat:'#884252',trousers:'#6c3943',shoes:'#53403c',hair:'#704c38',skin:'#e5bba0',hairStyle:'short',accessory:'tablet',accent:'#d2ad78'},
  'public-user-b': {coat:'#d9cdb6',trousers:'#494d5c',shoes:'#73665a',hair:'#342e39',skin:'#90674e',hairStyle:'bun',accessory:'scarf',accent:'#eee4d4'},
  'respondent-user': {coat:'#8a7952',trousers:'#73523f',shoes:'#705036',hair:'#b4aa96',skin:'#d3a68a',hairStyle:'short',accessory:'bag',accent:'#845a3b'}
};
const pedestrianHeight=13.4;
const clamp = (n, low, high) => Math.min(high, Math.max(low,n));
const lerp = (a,b,t) => a+(b-a)*t;
const mix = (a,b,t) => [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const dist = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
const contains = (n,p,pad=0) => p[0]>n.x-pad && p[0]<n.x+n.w+pad && p[1]>n.y-pad && p[1]<n.y+n.h+pad;

function add(parent,name,attrs={}) {
  const item=document.createElementNS(NS,name);
  for(const [key,value] of Object.entries(attrs)) item.setAttribute(key,value);
  parent.append(item);
  return item;
}

function door(node,side,u) {
  const {x,y,w,h}=node, gap=9;
  if(side==='s') return [x+w*u,y+h+gap];
  if(side==='n') return [x+w*u,y-gap];
  if(side==='w') return [x-gap,y+h*u];
  return [x+w+gap,y+h*u];
}

function roundedWalk(turns) {
  const pts=turns.filter((p,i)=>!i||dist(p,turns[i-1])>.01);
  const samples=[pts[0]];
  for(let i=1;i<pts.length-1;i++){
    const [a,b,c]=pts.slice(i-1,i+2),ab=dist(a,b),bc=dist(b,c);
    const radius=Math.min(13,ab*.4,bc*.4);
    const entry=mix(b,a,radius/ab),exit=mix(b,c,radius/bc);
    samples.push(entry);
    for(let j=1;j<=6;j++){
      const u=j/6;
      samples.push(mix(mix(entry,b,u),mix(b,exit,u),u));
    }
  }
  samples.push(pts.at(-1));
  const legs=[];
  let length=0;
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i],span=dist(a,b);
    if(span<.001) continue;
    legs.push({a,b,end:length+span,span});
    length+=span;
  }
  return {length,samples,legs};
}

function prepareWalk(sheet,byModel,layout,index) {
  const [a,sa,ua]=layout.from,[b,sb,ub]=layout.to, origin=byModel.get(a), destination=byModel.get(b);
  if(!origin||!destination) return null;
  const start=door(origin,sa,ua),end=door(destination,sb,ub);
  const x=Math.max(start[0],end[0])+13,y=Math.max(start[1],end[1])+14;
  let bends;
  if(layout.street==='s') bends=[[start[0],y],[end[0],y]];
  else if(layout.street==='e') bends=[[x,start[1]],[x,end[1]]];
  else if(layout.street==='corner') bends=[[start[0],end[1]]];
  else {const mid=(start[1]+end[1])/2; bends=[[start[0],mid],[end[0],mid]];}
  const path=roundedWalk([start,...bends,end]);
  // New editions may move an entrance or a border. Only lay out routes that still fit.
  const insideFrames=sheet.frames.filter(f=>contains(f,start));
  const obstacles=sheet.nodes.filter(n=>!n.caption&&['node','store','document','actor'].includes(n.kind)&&n.w&&n.h);
  const allowed=p=>!obstacles.some(n=>contains(n,p,2))&&sheet.frames.every(f=>contains(f,p)===insideFrames.includes(f));
  for (const {a,b,span} of path.legs) {
    for(let n=0,steps=Math.ceil(span/4);n<=steps;n++) if(!allowed(mix(a,b,n/steps))) return null;
  }
  const xs=path.samples.map(p=>p[0]),ys=path.samples.map(p=>p[1]);
  const bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  const restricted=insideFrames.some(f=>f.frame==='secure'||f.frame==='gateway');
  return {length:path.length,legs:path.legs,bounds,layout,index,allowed,restricted};
}

function locationOn(path,travel) {
  const leg=path.legs.find(v=>travel<=v.end)||path.legs.at(-1);
  const u=clamp(1-(leg.end-travel)/leg.span,0,1);
  return {position:mix(leg.a,leg.b,u),dx:(leg.b[0]-leg.a[0])/leg.span,dy:(leg.b[1]-leg.a[1])/leg.span};
}

// One commute includes an unhurried turn at each entrance and smooth acceleration.
function journey(person,time) {
  const {route,trip,rest,offset}=person,half=trip+rest;
  const local=(time+offset)%(half*2),forward=local<half;
  const t=local%half,ramp=Math.min(.86,trip*.16),speed=route.length/(trip-ramp);
  let progress,pace;
  if(t>=trip) {progress=route.length;pace=0;}
  else if(t<ramp) {progress=speed*t*t/(2*ramp);pace=t/ramp;}
  else if(t>trip-ramp) {const left=trip-t;progress=route.length-speed*left*left/(2*ramp);pace=left/ramp;}
  else {progress=speed*(t-ramp*.5);pace=1;}
  const at=locationOn(route,forward?progress:route.length-progress);
  const direction=forward?1:-1;
  return {...at,dx:at.dx*direction,dy:at.dy*direction,pace,
    stride:Math.PI*2*progress/person.step,turn:t>trip?clamp((t-trip-rest*.22)/(.5*rest),0,1):0};
}

function makeWalker(cast,route,slot) {
  const element=document.createElementNS(NS,'g');
  element.setAttribute('data-pedestrian',cast);
  const shadow=add(element,'ellipse',{fill:'#071020',opacity:.68});
  const seed=route.index*5+slot;
  const height=pedestrianHeight*(.97+(seed%7)*.01);
  const model=createCityPerson(element,{...outfits[cast],height,seed});
  const speed=16.5+((route.index*3+slot*5)%8),trip=route.length/speed+.86,rest=1.6+(route.index%4)*.43;
  return {element,shadow,model,height,route,slot,trip,rest,step:11.2+(route.index%3)*1.1,
    offset:((route.index*.181+slot*.49+.159)%1)*2*(trip+rest),yaw:null};
}

function drawWalker(person,world,time,dt,fixed) {
  const {project,w,h,co,si,k}=world,at=journey(person,time);
  const [x,y]=project(at.position),extent=person.height*k;
  if(x < -extent || y < -extent || x > w+extent || y > h+extent) {person.element.setAttribute('display','none');return;}
  const depth=at.position[0]*si+at.position[1]*co;
  const hips=project(at.position,person.height*.42)[1];
  let opacity=1;
  for(const front of person.route.occluders) {
    if(front.depth<=depth) continue;
    const b=front.box,cover=Math.min(x-b[0],b[2]-x,hips-b[1],b[3]-hips);
    if(cover>0) opacity=Math.min(opacity,1-clamp(cover/(1+extent*.095),0,1));
  }
  if(opacity<.015) {person.element.setAttribute('display','none');return;}
  person.element.removeAttribute('display');
  person.element.setAttribute('opacity',opacity.toFixed(2));
  const heading=Math.atan2(at.dx,at.dy)+Math.PI*at.turn;
  if(person.yaw===null||fixed)person.yaw=heading;
  else {
    const difference=heading-person.yaw;
    person.yaw+=Math.atan2(Math.sin(difference),Math.cos(difference))*Math.min(1,dt*11);
  }
  const pace=fixed?0:at.pace;
  person.shadow.setAttribute('cx',x.toFixed(2));
  person.shadow.setAttribute('cy',y.toFixed(2));
  person.shadow.setAttribute('rx',(extent*.205).toFixed(2));
  person.shadow.setAttribute('ry',(extent*.205*world.sy).toFixed(2));
  person.model.update(world,[...at.position,0],{yaw:person.yaw,phase:at.stride,pose:pace?'walk':'stand',pace});
}

function makeFurniture(route,travel,kind,variant) {
  const spot=locationOn(route,travel), terr=spot.position;
  const custom=fixtureSize[kind];
  if(custom&&route.restricted)return null;
  const long=custom?.[0]??(kind==='shelter'?16:kind==='trees'?8:kind==='bench'?7:3);
  const halfWidth=custom?.[1]??5;
  const tangent=[spot.dx,spot.dy],normal=[-tangent[1],tangent[0]];
  let u=tangent,v=normal;
  const nearSide=normal[0]*-.15+normal[1]*.99>0?-1:1;
  const offsets=custom?[10*nearSide,-10*nearSide,15*nearSide,-15*nearSide]:[9,-9,14,-14];
  let base=null;
  for(const shift of offsets) {
    const p=[terr[0]+shift*normal[0],terr[1]+shift*normal[1]];
    const facing=custom?Math.sign(shift):1;
    u=tangent.map(n=>n*facing);v=normal.map(n=>n*facing);
    // At the external street corner the cabinets sit diagonally, with their glass
    // visible both on the approach and from the plaza. Check their rotated footprint.
    if(kind==='vending'&&Math.abs(v[1])<.55){
      const turn=u[1]>0?.64:-.64,c=Math.cos(turn),s=Math.sin(turn);
      u=[u[0]*c-u[1]*s,u[0]*s+u[1]*c];v=[-u[1],u[0]];
    }
    const interior=[-long,0,long].every(xx=>[-halfWidth,0,halfWidth].every(yy=>
      route.allowed([p[0]+u[0]*xx+v[0]*yy,p[1]+u[1]*xx+v[1]*yy])));
    if(interior){
      base=p;
      break;
    }
  }
  if(!base) return null;
  const group=document.createElementNS(NS,'g');
  group.setAttribute('data-street-furniture',kind);
  const items=[];
  const toWorld=([x,y,z=0])=>[base[0]+x*u[0]+y*v[0],base[1]+x*u[1]+y*v[1],z];
  function shape(tag,coords,fill,stroke,width=1,opacity=1,detail=0) {
    const el=add(group,tag,{fill,stroke,'stroke-linecap':'round','stroke-linejoin':'round',opacity});
    items.push({el,points:coords.map(toWorld),width,detail});
  }
  function paths(parts,fill,stroke,width,detail,side){
    const el=add(group,'path',{fill,stroke,'stroke-linecap':'round','stroke-linejoin':'round'});
    const normal=side&&[side[0]*u[0]+side[1]*v[0],side[0]*u[1]+side[1]*v[1]];
    items.push({el,parts:parts.map(path=>path.map(toWorld)),closed:fill!=='none',normal,width,detail});
  }
  const poly=(pts,fill,stroke='none',width=.6,detail=false)=>shape('polygon',pts,fill,stroke,width,1,detail);
  const line=(pts,col,width,detail=false)=>shape('polyline',pts,'none',col,width,1,detail);
  const top=(l,d,z)=>[[-l,-d,z],[l,-d,z],[l,d,z],[-l,d,z]];
  // A local apron inlaid beside the door catches the light under each piece.
  poly(top(custom?long:long+1.5,custom?halfWidth:4.8,0),'#324456','#4d6574',.55);
  const fixturePainter={
    tile:(points,fill,detail=0,side)=>paths([points],fill,'none',0,detail,side),
    tiles:(parts,fill,detail=0,side)=>paths(parts,fill,'none',0,detail,side),
    ink:(parts,color,width,detail=0,side)=>paths(parts,'none',color,width,detail,side)
  };
  if(custom)drawStreetProp(kind,fixturePainter);
  const lamp=(lx,ly,high)=>{
    line([[lx,ly,0],[lx,ly,high],[lx+3,ly,high+1]],'#7a929f',1.45);
    line([[lx-.6,ly,high],[lx+3.3,ly,high+1]],variant%2?'#ffcd8b':'#9af2ea',1.7);
  };
  if(kind==='shelter'){
    const steel='#7e9ba8';
    for(const x of [-12,12]) line([[x,4,0],[x,4,12.4]],steel,1.3);
    poly([[-12,3,1],[12,3,1],[12,3,11],[-12,3,11]],'#476e80','#94bbc3',.76);
    line([[-10,1,3],[6,1,3]],'#e4b385',2);
    poly(top(15.8,5.6,13),'#496d80','#7fd9df',.9);
    line([[-15.7,-5.65,13.2],[15.7,-5.65,13.2]],'#abf4ed',1.5);
    line([[-10,2.9,8],[9,2.9,8]],'#83f0e2',1,true);
    line([[-6,2.9,6],[9,2.9,6]],'#a8cdd1',.8,true);
    drawStreetProp(kind,fixturePainter);
  } else if(kind==='bench') {
    for(const x of [-4.6,4.6]) line([[x,-.4,.4],[x,-.4,2.7]],'#94bac7',1.7);
    poly(top(6.7,1.85,3.2),'#b48766','#c4ada0',.7);
    line([[-6.2,1.5,5.3],[6.2,1.5,5.3]],'#efbd8d',1.8);
    line([[-5.7,-1.7,3.4],[5.7,-1.7,3.4]],'#7cbfc7',.8,true);
  } else if(kind==='trees') {
    line([[0,0,1.1],[0,0,8.2]],'#9c8c84',1.7);
    const leaf=variant%2?'#5e8e87':'#738a9f',light=variant%2?'#8cb3a2':'#9ba9c4';
    const rim=[[-6,0,9],[-3,-4.3,8.6],[3.6,-4,9.3],[6,0,9.1],[3.4,4.3,9],[-3,4,8.5]];
    const crown=[-.7,.3,15];
    for(let i=0;i<rim.length;i++) poly([rim[i],rim[(i+1)%rim.length],crown],i%3===0?light:leaf);
    poly(top(3.4,2.6,1.3),'#566c77','#8da2a6',.55);
    line([[-2.8,-2.5,1.5],[2.8,-2.5,1.5]],'#d5cb93',.8,true);
  } else if(!custom)lamp(0,0,13);
  return {group,items,base,custom};
}

function projectFurniture(prop,world) {
  const {project,k,w,h}=world, [sx,sy]=project(prop.base);
  const shown=(!prop.custom||k>=.18)&&sx>=-32*k&&sx<w+32*k&&sy>=-20*k&&sy<h+30*k;
  if(!shown){prop.group.setAttribute('display','none');return;}
  prop.group.removeAttribute('display');
  const detail=k<.5?0:k<1.04?1:2;
  const coords=([x,y,z])=>project([x,y],z).map(v=>v.toFixed(2)).join(',');
  for(const item of prop.items){
    if(item.detail>detail||item.normal&&item.normal[0]*world.si+item.normal[1]*world.co<.015){
      item.el.setAttribute('display','none');continue;
    }
    item.el.removeAttribute('display');
    if(item.parts){
      const d=item.parts.map(part=>'M'+part.map(coords).join('L')+(item.closed?'Z':'')).join('');
      item.el.setAttribute('d',d);
    }else item.el.setAttribute('points',item.points.map(coords).join(' '));
    if(item.width)item.el.setAttribute('stroke-width',clamp(item.width*k*.83,.45,2.5).toFixed(2));
  }
}

function nearbyOccluders(route,world,all) {
  const [x0,y0,x1,y1]=route.bounds;
  const xy=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(p=>world.project(p));
  const pad=pedestrianHeight*1.03*world.k, xs=xy.map(p=>p[0]),ys=xy.map(p=>p[1]);
  const box=[Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad];
  route.onScreen=box[2]>=0&&box[0]<=world.w&&box[3]>=0&&box[1]<=world.h;
  route.occluders=all.filter(o=>o.box[0]<box[2]&&o.box[2]>box[0]&&o.box[1]<box[3]&&o.box[3]>box[1]);
}

export function createStreetLife(sheet) {
  const byModel=new Map();
  for(const n of sheet.nodes) if(n.model&&!n.caption&&!['note','frame'].includes(n.kind)&&!byModel.has(n.model)) byModel.set(n.model,n);
  const routes=sheet.main&&!sheet.oct?sidewalks.map((r,i)=>prepareWalk(sheet,byModel,r,i)).filter(Boolean):[];
  const street=document.createElementNS(NS,'g'), crowd=document.createElementNS(NS,'g');
  for(const g of [street,crowd]){
    g.setAttribute('aria-hidden','true');
    g.setAttribute('pointer-events','none');
  }
  street.setAttribute('data-city-scenery','pavements');
  crowd.setAttribute('data-city-scenery','pedestrians');
  const walkers=[],furniture=[];
  for(const route of routes){
    const cast=route.restricted?[]:route.layout.cast;
    for(let i=0;i<cast.length;i++){
      const p=makeWalker(cast[i],route,i);
      crowd.append(p.element);
      walkers.push(p);
    }
    const near=makeFurniture(route,Math.min(route.length*.2,23),route.layout.furniture,route.index);
    const far=makeFurniture(route,Math.max(route.length*.7,route.length-22),route.index%3?'lamp':'bench',route.index+1);
    const corner=route.layout.corner,extra=corner&&!route.restricted?makeFurniture(route,route.length*corner[1],corner[0],route.index):null;
    for(const prop of [near,far,extra].filter(Boolean)){street.append(prop.group);furniture.push(prop);}
  }
  let world=null,lastMs=null,elapsed=0,needMotion=false;
  function paint(dt) {
    for(const p of walkers){
      if(!p.route.onScreen||(world.quiet&&p.slot)){
        p.element.setAttribute('display','none');
      }else drawWalker(p,world,elapsed,dt,world.reducedMotion);
    }
  }
  function tick(timeMs) {
    if(!world||!needMotion) return false;
    const dt=lastMs===null?0:clamp((timeMs-lastMs)/1000,0,.1);
    lastMs=timeMs;
    elapsed+=dt;
    paint(dt);
    return true;
  }
  function updateVisibility(blocked) {
    for(const route of routes) nearbyOccluders(route,world,blocked);
    const flowing=!world.reducedMotion&&walkers.some(p=>p.route.onScreen&&(!world.quiet||!p.slot));
    if(flowing!==needMotion)lastMs=null;
    needMotion=flowing;
  }
  function reproject(cam,occluders,timeMs) {
    if(!world)return;
    world={...world,...cam};
    updateVisibility(occluders);
    if(!tick(timeMs))paint(0);
  }
  function mount(groundGroup,peopleGroup,project,k,options={}) {
    if(!routes.length) return;
    if(street.parentNode!==groundGroup)groundGroup.append(street);
    if(crowd.parentNode!==peopleGroup)peopleGroup.append(crowd);
    world={project,k,co:options.co??1,si:options.si??0,sy:options.sy??1,sz:options.sz??0,
      w:options.w??Infinity,h:options.h??Infinity,reducedMotion:!!options.reducedMotion,
      quiet:!!(options.flowSelected||options.filtered)};
    updateVisibility(options.occluders||[]);
    crowd.setAttribute('opacity',world.quiet?'.52':'.97');
    for(const p of furniture) projectFurniture(p,world);
    paint(0);
  }
  function inspection() {
    // The eastern pavement has an open sightline from outside the two office buildings.
    const person=walkers.find(p=>p.route.layout.from[0]==='agencies')||walkers[0];
    if(!person)return null;
    const at=journey(person,elapsed);
    const angle=Math.atan2(.82,at.dy>=0?.57:-.57);
    return {x:at.position[0],y:at.position[1],z:person.height*.47,angle,pitch:.68,width:70,height:50};
  }
  return {mount,tick,reproject,inspection,get needsMotion(){return needMotion;},get routeCount(){return routes.length;}};
}
