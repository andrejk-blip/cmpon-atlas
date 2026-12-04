import {accessZones} from './access-zones.js?v=cutaway1';
import {staffMaskProjection} from './access-staff-mask.js?v=cutaway1';
import {cityFootprint} from './city-places.js?v=cutaway1';
import {createCityPerson} from './people-geometry.js?v=cutaway1';

const NS='http://www.w3.org/2000/svg';
let maskSequence=0;
const outfits={
  secure:[
    {coat:'#526476',trousers:'#303e4d',hairStyle:'short',skin:'#bd9478',accent:'#ceb48a'},
    {coat:'#617172',trousers:'#39494b',hairStyle:'bun',skin:'#dcb19a',accent:'#ddd2ac'},
    {coat:'#687389',trousers:'#384452',hairStyle:'bob',skin:'#a47c62',accent:'#d7b78a'},
    {coat:'#5e6f7a',trousers:'#334250',hairStyle:'short',skin:'#d9af8a',accent:'#c9b986'}],
  gateway:[
    {coat:'#5d9c9b',trousers:'#3b5261',hairStyle:'bun',accent:'#b1e6d9'},
    {coat:'#809fa7',trousers:'#405b64',hairStyle:'short',accent:'#a6e2d4'}],
  channel:[
    {coat:'#8e829b',trousers:'#514c66',hairStyle:'short',accent:'#e1cadc'},
    {coat:'#887f98',trousers:'#514962',hairStyle:'bob',accent:'#ded2ad'}],
  open:[
    {coat:'#95a780',trousers:'#445f55',hairStyle:'bob',accent:'#ecd49c'},
    {coat:'#83aaa0',trousers:'#3f6064',hairStyle:'short',accent:'#cfdaa4'}]
};
// Surveyed walks, specified from the actual gate in tangent / inward units.
// The short one stays within sight of its post. A second walk covers the interior pavement.
const walks={
  secure:[[[16,16],[16,27],[40,38],[47,38]],[[-7,44],[-7,75],[11,82],[57,82]]],
  gateway:[[[0,11],[1,32],[5,46]],[[12,69],[11,125],[-3,156],[-3,165]]],
  channel:[[[0,11],[1,32],[17,51]],[[3,70],[-19,98],[-19,147],[-48,164]]],
  open:[[[0,11],[6,22],[27,30]],[[-63,30],[-42,30],[-30,20],[-13,20]]]
};
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const wrap=(v,m)=>(v%m+m)%m;
const smooth=t=>t*t*(3-2*t);
function attr(node,key,value){if(node.getAttribute(key)!==String(value))node.setAttribute(key,value);}
function add(host,tag,attributes){
  const node=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attributes))attr(node,key,value);
  host.append(node);return node;
}
function worldPoint(g,[a,b]){
  return [g.x+g.tangent[0]*a+g.inward[0]*b,g.y+g.tangent[1]*a+g.inward[1]*b];
}
function roundCorners(points){
  const path=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const [a,b,c]=points.slice(i-1,i+2),ab=distance(a,b),bc=distance(b,c);
    const r=Math.min(6,ab*.32,bc*.32),from=mix(b,a,r/ab),to=mix(b,c,r/bc);
    path.push(from);
    for(let j=1;j<=6;j++){const t=j/6;path.push(mix(mix(from,b,t),mix(b,to,t),t));}
  }
  path.push(points.at(-1));return path;
}
function contains(rect,p,margin){
  return p[0]>=rect.x-margin&&p[0]<=rect.x+rect.w+margin&&p[1]>=rect.y-margin&&p[1]<=rect.y+rect.h+margin;
}
function prepare(zone,gate,gateIndex,slot,obstacles){
  const points=roundCorners(walks[zone.key][slot].map(p=>worldPoint(gate,p)));
  const clearance=4.4,segments=[];
  let length=0;
  for(let i=1;i<points.length;i++){
    const from=points[i-1],to=points[i],span=distance(from,to);
    // Sampling at two world units plus an extra unit of clearance also covers
    // geometry between samples. The coat, arms and shadow fit in this envelope.
    for(let j=0,count=Math.ceil(span/2);j<=count;j++){
      const p=mix(from,to,j/count);
      if(!contains(zone.rect,p,-clearance)||obstacles.some(rect=>contains(rect,p,clearance)))return null;
    }
    const yaw=Math.atan2(to[0]-from[0],to[1]-from[1]);
    segments.push({from,to,start:length,span,yaw});length+=span;
  }
  const duty=zone.key==='secure',speed=duty?(slot?16.8:11.2):(slot?10.6:8.5);
  const height=duty?13.5-gateIndex*.25-slot*.4:12.9-slot*.5;
  const outfit=outfits[zone.key][gateIndex*2+slot],startHold=slot?2.3:5.7,endHold=slot?1.9:2.6;
  const acceleration=.44,trip=s=>length/s+acceleration;
  const backSpeed=duty&&slot?25.5:speed,firstTrip=trip(speed),backTrip=trip(backSpeed);
  const period=startHold+endHold+firstTrip+backTrip;
  return {zone,gate,slot,length,segments,height,speed,backSpeed,firstTrip,backTrip,acceleration,startHold,endHold,period,
    outfit:{...outfit,height,seed:zone.key+gate.side+slot,garment:duty?'trench':'carcoat',accessory:slot&& !duty?'tablet':'badge'},
    offset:period*(slot?.43:.02)+gateIndex*2.7};
}
function sample(person,ms){
  const {segments,length,startHold,endHold,firstTrip,backTrip,acceleration:a}=person;
  const t=wrap(ms/1000+person.offset,person.period);
  const firstYaw=segments[0].yaw,lastYaw=segments.at(-1).yaw;
  if(t<startHold||t>=startHold+firstTrip&&t<startHold+firstTrip+endHold){
    const first=t<startHold,f=first?t/startHold:(t-startHold-firstTrip)/endHold;
    const turn=smooth(clamp((f-.28)/.57))*Math.PI;
    return {p:first?segments[0].from:segments.at(-1).to,yaw:first?firstYaw-Math.PI+turn:lastYaw+turn,pose:'stand',phase:0,pace:0};
  }
  const returning=t>=startHold+firstTrip,trip=returning?backTrip:firstTrip;
  const dt=t-startHold-(returning?firstTrip+endHold:0),s=returning?person.backSpeed:person.speed;
  const pace=clamp(Math.min(dt,trip-dt)/a);
  const traveled=dt<a?s*dt*dt/(2*a):dt>trip-a?length-s*(trip-dt)**2/(2*a):s*(dt-a/2);
  const along=clamp(returning?length-traveled:traveled,0,length);
  const leg=segments.find(g=>along<=g.start+g.span)||segments.at(-1);
  const run=s>20;
  return {p:mix(leg.from,leg.to,clamp((along-leg.start)/leg.span)),yaw:leg.yaw+(returning?Math.PI:0),
    pose:run?'run':'walk',phase:Math.PI*2*traveled/(run?14.1:10.4),pace};
}
function depth(p,cam){return p[0]*cam.si+p[1]*cam.co;}
function blocked(cover,p){
  const [x,y]=p,b=cover.box;
  if(!b||x<b[0]||x>b[2]||y<b[1]||y>b[3])return false;
  if(!cover.hull)return true;
  let inside=false;
  for(let i=0,j=cover.hull.length-1;i<cover.hull.length;j=i++){
    const a=cover.hull[j],b=cover.hull[i];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}

export function createAccessStaff(sheet){
  const zones=accessZones(sheet);
  if(!zones.length)return null;
  const occupied=sheet.nodes.filter(n=>!n.caption&&(n.frame==='group'||['node','store','document','actor'].includes(n.kind))).map(cityFootprint);
  const staff=zones.flatMap(zone=>zone.gates.flatMap((gate,index)=>[0,1].map(slot=>prepare(zone,gate,index,slot,occupied)).filter(Boolean)));
  if(!staff.length)return null;
  let hostNode,camera,covers=[],paused=false,reduced=false,quiet=false,elapsed=0,lastPaint=-Infinity,active=[];
  let defs,maskProjection;
  const selectedGate=new Map();
  function applyMask(p,extent,z){
    const silhouette=maskProjection?.(extent,z);
    if(!silhouette){attr(p.root,'mask','none');return;}
    if(!p.mask){
      defs??=add(hostNode,'defs',{});
      const id='access-staff-mask-'+(++maskSequence);
      const mask=add(defs,'mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse'});
      const ground=add(mask,'rect',{fill:'white'}),rails=add(mask,'path',{fill:'black'});
      p.mask={id,mask,ground,rails};
    }
    const {id,mask,ground,rails}=p.mask;
    for(const node of [mask,ground]){
      attr(node,'x',extent[0].toFixed(2));attr(node,'y',extent[1].toFixed(2));
      attr(node,'width',(extent[2]-extent[0]).toFixed(2));attr(node,'height',(extent[3]-extent[1]).toFixed(2));
    }
    attr(rails,'d',silhouette);attr(p.root,'mask','url(#'+id+')');
  }
  function render(time,force=false){
    if(!hostNode||quiet||!camera)return;
    const cam=camera;
    if(!force&&time>=lastPaint&&time-lastPaint<(cam.k<.82?108:cam.k<2?70:48))return;
    lastPaint=time;
    const visible=[];
    for(const person of active){
      const at=sample(person,time),base=cam.project(at.p,0),pixels=person.height*cam.k;
      const d=depth(at.p,cam),mid=cam.project(at.p,person.height*.47);
      const seen=base[0]>-pixels&&base[0]<cam.w+pixels&&base[1]>-pixels&&base[1]<cam.h+pixels&&
        !covers.some(c=>(!maskProjection||c.kind!=='access-perimeter')&&c.depth>d+.01&&blocked(c,mid));
      attr(person.root,'display',seen?'inline':'none');if(!seen)continue;
      visible.push({person,d});
      attr(person.shadow,'cx',base[0].toFixed(2));attr(person.shadow,'cy',base[1].toFixed(2));
      attr(person.shadow,'rx',(pixels*.156).toFixed(2));attr(person.shadow,'ry',(pixels*.156*cam.sy).toFixed(2));
      person.model.update(cam,[...at.p,.55],{yaw:at.yaw,pose:at.pose,pace:at.pace,phase:at.phase});
      applyMask(person,[base[0]-pixels*.30,base[1]-pixels*1.2,base[0]+pixels*.30,base[1]+pixels*.24],d);
    }
    const sorted=visible.sort((a,b)=>a.d-b.d).map(v=>v.person);
    const order=sorted.map(p=>p.id).join(' ');
    if(hostNode.getAttribute('data-staff-order')!==order){
      attr(hostNode,'data-staff-order',order);for(const p of sorted)hostNode.append(p.root);
    }
  }
  function reproject(cam,occluders,time=elapsed){
    if(!hostNode||!cam)return;
    camera=cam;covers=occluders||[];maskProjection=!quiet&&staffMaskProjection(sheet,cam);
    if(!paused&&!reduced)elapsed=time;
    active=[];
    for(const p of staff){
      const corners=p.segments.flatMap(s=>[s.from,s.to]).map(q=>cam.project(q,0));
      const m=p.height*cam.k;
      const seen=!quiet&&m>=1.1&&!corners.every(v=>v[0]<-m)&&!corners.every(v=>v[0]>cam.w+m)&&
        !corners.every(v=>v[1]<-m)&&!corners.every(v=>v[1]>cam.h+m);
      if(seen)active.push(p);else attr(p.root,'display','none');
    }
    render(elapsed,true);
  }
  function mount(host,cam,options={}){
    if(!host||!cam)return;
    if(!hostNode){
      hostNode=add(host,'g',{'data-city-scenery':'access-staff','aria-hidden':'true','pointer-events':'none'});
      for(const p of staff){
        p.id=p.zone.key+'-'+p.gate.side+'-'+p.slot;
        p.root=add(hostNode,'g',{'data-access-staff':p.zone.key,'data-access-station':p.id});
        p.shadow=add(p.root,'ellipse',{fill:'#071724',opacity:'.62'});
        p.model=createCityPerson(p.root,p.outfit);
      }
    }else if(hostNode.parentNode!==host)host.append(hostNode);
    elapsed=options.elapsedMs??elapsed;paused=!!options.paused;reduced=!!options.reducedMotion;
    quiet=!!(options.filtered||options.flowSelected);attr(hostNode,'display',quiet?'none':'inline');
    reproject(cam,options.occluders,elapsed);
  }
  function inspection(kind='secure',time=elapsed){
    const stations=staff.filter(p=>p.zone.key===kind&&!p.slot);
    if(!stations.length)return null;
    const index=((selectedGate.get(kind)??-1)+1)%stations.length;
    selectedGate.set(kind,index);
    const person=stations[index],gate=person.gate;
    // The attendant faces the entrance at the start of this pause and then walks inland.
    person.offset=.45-time/1000;
    const p=sample(person,time).p;
    const angle=Math.atan2(-gate.inward[0],-gate.inward[1])-.24;
    render(time,true);
    return {x:p[0],y:p[1],z:5.9,angle,pitch:.79,width:86,height:57};
  }
  return {mount,reproject,inspection,tick(time){if(!paused&&!reduced){elapsed=time;render(time);}},
    get moving(){return active.length>0&&!paused&&!reduced&&!quiet;}};
}
