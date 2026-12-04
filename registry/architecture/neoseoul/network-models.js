import {material as M,cutPlan} from '../neoseoul-geometry.js?v=sky1';
import {mountedAddressPlayer} from './address-district.js?v=modules1';
export {ADDRESS_ID,ADDRESS_HEIGHT,addressDistrictFootprint,drawAddressDistrict} from './address-district.js?v=modules1';

// Port banks are illustrations inside a single source occurrence. They are never selectable endpoints.
export const DATA_SWITCH_ID='FjnwFizy7mNktYbQy4i--2';
export const DATA_SWITCH_HEIGHT=55;
const mountedSwitches=new WeakMap();
const copper='#ffc58c',mint='#99eddc',ice='#9dcfe1';
const rackColumns=[.176,.342,.657,.823];
const banks=Array.from({length:8},(_,id)=>({id,x:rackColumns[id%4],y:id<4?.19:.81,side:id<4?-1:1}));
const phases=[0,5,3,6,1,7,2,4];
const mix=(a,b,t)=>a+(b-a)*t;
const path=points=>'M'+points.map(pt=>pt.map(v=>v.toFixed(2)).join(',')).join('L');

function base(p){
  p.pavement(M.midnight);
  p.solid(cutPlan(.029,.044,.971,.956,.077),3.8,7.5,M.steel,{rim:'#b1c6c7',roof:'#304452'});
  const aisles=[],keys=[];
  for(const y of [.07,.34,.66,.93])aisles.push([[.089,y,7.58],[.912,y,7.58]]);
  for(const x of [.246,.425,.574,.752]){
    aisles.push([[x,.081,7.58],[x,.916,7.58]]);
    for(const y of [.108,.851])keys.push([[x-.015,y,7.6],[x+.015,y,7.6],[x+.015,y+.04,7.6]]);
  }
  p.strokes(aisles,'#75929b',.77,.82);p.strokes(keys,'#9cc8c7',.77,.8);
}
function rack(p,bank,lamps){
  const {x,y,id,side}=bank,l=x-.057,r=x+.057,b=y-.086,f=y+.086;
  const top=(id===0||id===7)?28.6:(id%3===0?26.4:27.5);
  p.box(l-.008,b-.012,r+.008,f+.012,7.5,10,M.alloy,{rim:'#b2c4cd'});
  p.box(l,b,r,f,10,top,M.midnight,{rim:'#7a99ab',roof:'#7899a5'});
  const faces=[
    p.co>0?(u,z)=>[mix(l,r,u),f,z]:(u,z)=>[mix(r,l,u),b,z],
    p.si>0?(u,z)=>[r,mix(f,b,u),z]:(u,z)=>[l,mix(b,f,u),z]
  ];
  for(const at of faces){
    p.face([at(.09,10.7),at(.91,10.7),at(.91,top-1.6),at(.09,top-1.6)],'#1b2c3c','#678390',.54);
    const slots=[],ports=[],keys=[],rows=p.detail?5:3;
    for(let i=1;i<=rows;i++){
      const z=10.6+(top-11.9)*i/(rows+1);
      slots.push([at(.17,z),at(.84,z)]);keys.push([at(.70,z+.43),at(.81,z+.43)]);
      if(p.detail)ports.push([at(.22,z+.45),at(.41,z+.45)]);
    }
    p.strokes(slots,'#76919f',.82);p.strokes(ports,'#8dcad8',.8,.89);
    p.strokes(keys,id%3===0?copper:mint,1.05);
  }
  p.box(l-.004,b-.007,r+.004,f+.007,top-.9,top+.5,M.alloy,{roof:'#6d8d9d'});
  if(p.detail){
    const grilles=[];
    for(let i=0;i<5;i++){
      const gx=l+.018+i*.017;
      grilles.push([[gx,y-.044,top+.58],[gx,y+.042,top+.58]]);
    }
    p.strokes(grilles,'#324d60',.79);
  }
  const socket=[x,y-side*.063,top+.65],a=p.point(socket);
  const ring=Math.max(.65,Math.min(3.0,p.k*1.28));
  p.circle(socket,ring*1.85,'#274256',ice,.55);
  const lamp=p.element('circle',{cx:a[0],cy:a[1],r:ring,fill:mint,opacity:.27,'data-switch-port':id,'pointer-events':'none'});
  lamps[id]=lamp;
}
function rowBridge(p,bank){
  const {x,side}=bank,outer=side<0?.29:.71,inner=side<0?.437:.563;
  const y0=Math.min(inner,outer),y1=Math.max(inner,outer);
  p.box(x-.023,y0,x+.023,y1,23.5,26.9,M.steel,{roof:'#344e60'});
  const pair=[x-.013,x+.013].map(u=>[[u,outer,27.0],[u,inner,27.0]]);
  p.strokes(pair,side<0?'#abacbb':'#7fb0b4',.87);
}
function trunk(p){
  for(const x of [.088,.25,.5,.75,.912]){
    p.solid(cutPlan(x-.027,.45,x+.027,.55,.19),7.5,23.65,M.zinc,{rim:'#92a8ae'});
  }
  p.solid(cutPlan(.052,.411,.948,.589,.1),23.45,27,M.steel,{rim:'#bed5d6',roof:'#344d63'});
  const yFacing=p.co>0?.589:.411;
  p.strokes([[[.085,yFacing,25.15],[.915,yFacing,25.15]]],copper,1.28);
  const lanes=[.437,.466,.5,.534,.563].map(y=>[[.078,y,27.08],[.923,y,27.08]]);
  p.strokes(lanes,'#8aa5b3',1.0,.95);
  p.strokes([lanes[1],lanes[3]],'#d79b73',.9);
  if(p.detail){
    const seams=[];
    for(let i=0;i<14;i++){const x=.087+i*.064;seams.push([[x,yFacing,23.65],[x+.007,yFacing,26.7]]);}
    p.strokes(seams,'#43586d',.94);
  }
  for(const x of [.071,.929])p.box(x-.013,.422,x+.013,.578,24.3,28.2,M.copper,{rim:'#f7bf90'});
}
function patchPanel(p,at,top,lamps){
  const bottom=34.3;
  p.face([at(.065,bottom),at(.935,bottom),at(.935,top-4.0),at(.065,top-4.0)],'#192a39','#9bb9c3',.76);
  const connections=[],pins=[];
  for(let i=0;i<4;i++){
    const z=bottom+2.35+i*2.7;
    connections.push([at(.135,z),at(.34,z),at(.42,z+1.05),at(.63,z+1.05),at(.71,z),at(.86,z)]);
    pins.push([at(.12,z),at(.19,z)],[at(.815,z),at(.88,z)]);
  }
  p.strokes(connections,'#758c98',.72);p.strokes(pins,'#a8cdd0',1.13);
  const dotRoute=connections[(p.si>0?1:0)+(p.co>0?1:0)].map(p.point);
  lamps.push(p.element('path',{d:path(dotRoute),fill:'none',stroke:copper,opacity:.35,'stroke-width':p.pen*1.9,'stroke-linecap':'round','pointer-events':'none'}));
}
function switchCore(p,top,lamps){
  const l=.405,r=.595,b=.32,f=.68;
  for(const x of [l+.008,r-.008])for(const y of [b+.024,f-.024]){
    p.box(x-.015,y-.02,x+.015,y+.02,7.5,30.05,M.steel,{rim:'#96acb7'});
  }
  p.solid(cutPlan(l-.018,b-.022,r+.018,f+.022,.096),29.3,32.7,M.alloy,{rim:'#c4d6d3'});
  p.solid(cutPlan(l,b,r,f,.083),32.7,top-3.1,M.midnight,{rim:'#93a9b5',roof:'#60818e'});
  const long=p.co>0?(u,z)=>[mix(l+.006,r-.006,u),f,z]:(u,z)=>[mix(r-.006,l+.006,u),b,z];
  const short=p.si>0?(u,z)=>[r,mix(f-.004,b+.004,u),z]:(u,z)=>[l,mix(b+.004,f-.004,u),z];
  patchPanel(p,long,top,lamps);patchPanel(p,short,top,lamps);
  p.solid(cutPlan(l-.008,b-.01,r+.008,f+.01,.095),top-3.1,top-1.5,M.silver,{rim:'#d0e7dc'});
  p.solid(cutPlan(l+.012,b+.023,r-.012,f-.023,.09),top-1.5,top,M.steel,{roof:'#40606d',rim:'#9ebbbd'});
  const grid=[];
  for(let i=0;i<4;i++){
    const x=.436+i*.037,y=.381+i*.083;
    grid.push([[x,.374,top+.08],[x,.627,top+.08]],[[.432,y,top+.08],[.567,y,top+.08]]);
  }
  p.strokes(grid,'#86b4ba',.87);
  p.face([[.473,.451,top+.15],[.527,.451,top+.15],[.527,.549,top+.15],[.473,.549,top+.15]],'#badcd3','#e0ecce',.96);
  const light=p.circle([.5,.5,top+.27],Math.max(.7,Math.min(4.1,p.k*1.6)),copper);
  lamps.push(light);
}

// The packet traverses the actual depicted cable. The same phase drives the switch and its destination port.
function cable(points,p){
  const line=points.map(p.point),dist=[0];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    dist.push(dist[i-1]+Math.hypot((b[0]-a[0])*160,(b[1]-a[1])*90,b[2]-a[2]));
  }
  const total=dist.at(-1);
  function at(progress,positions=line){
    const d=total*Math.max(0,Math.min(1,progress));let j=1;
    while(j<dist.length-1&&dist[j]<d)j++;
    const t=(d-dist[j-1])/(dist[j]-dist[j-1]||1);
    return positions[j-1].map((v,i)=>mix(v,positions[j][i],t));
  }
  return {d:path(line),at,points};
}
function switchPhase(ms){
  const cycle=2700,step=Math.floor(ms/cycle),id=phases[step%phases.length];
  const t=ms%cycle/cycle,incoming=t<.44,hold=t>=.44&&t<.53,arrived=t>=.89;
  return {t,id,incoming,hold,arrived,travel:incoming?t/.44:Math.max(0,(t-.53)/.36)};
}
export function drawDataSwitch(p,top=DATA_SWITCH_HEIGHT){
  base(p);
  const lampBank=[],coreLamps=[];
  const far=banks.filter(bank=>bank.side*p.co<0),near=banks.filter(bank=>bank.side*p.co>=0);
  function drawBank(list,withLamps){
    p.layer(list.map(bank=>[bank.x,bank.y,()=>withLamps?rack(p,bank,lampBank):rowBridge(p,bank)]));
  }
  drawBank(far,true);drawBank(far,false);drawBank(near,false);trunk(p);
  const packets=p.realtime?null:p.element('g',{'data-network-model':'switch','aria-hidden':'true','pointer-events':'none'});
  function add(tag,attrs){
    const element=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [name,value] of Object.entries(attrs))element.setAttribute(name,value);
    packets.append(element);return element;
  }
  const runs=banks.map(({x,y,side,id})=>{
    const from=id%2===0?.077:.923,track=side>0?.541:.459;
    const inlet=cable([[from,.5,28.29],[mix(from,.50,.23),.5,27.24],[mix(from,.5,.32),track,27.24],[.50,track,27.24]],p);
    const outer=side>0?.712:.288;
    const outlet=cable([[.50,track,27.24],[x+(x<.5?.036:-.036),track,27.24],[x,track+side*.038,27.24],
      [x,outer,27.24],[x,y-side*.062,(id===0||id===7)?29.3:(id%3===0?27.1:28.2)]],p);
    return {inlet,outlet};
  });
  // The lights belong to a deck below the switching hardware and the forward racks.
  const front=near.map(bank=>[bank.x,bank.y,()=>rack(p,bank,lampBank)]);
  front.push([.5,.50,()=>switchCore(p,top,coreLamps)]);p.layer(front);
  if(p.realtime){
    const {id,incoming,hold,arrived,travel}=switchPhase(p.elapsedMs||0),bank=banks[id];
    const leg=incoming?runs[id].inlet:runs[id].outlet;
    p.line(leg.points,incoming?copper:mint,1.05);
    if(!hold&&!arrived)p.circle(leg.at(travel,leg.points),1.2,incoming?'#fff0c1':'#caffee');
    if(hold)p.circle([.5,.5,top+.4],1.65,copper);
    if(arrived)p.circle([bank.x,bank.y-bank.side*.063,leg.points.at(-1)[2]+.2],1.4,mint);
    return;
  }
  const trace=add('path',{fill:'none',stroke:mint,'stroke-width':Math.max(.58,p.pen*.9),'stroke-linecap':'round',opacity:.68});
  const halo=add('circle',{r:Math.max(1.0,Math.min(4.8,p.k*2.9)),opacity:.35});
  const head=add('circle',{r:Math.max(.55,Math.min(2.5,p.k*1.35)),fill:'#ffefc2'});
  let lastFrame=-1,lastStage='',previousPort=-1;
  function draw(ms){
    const bucket=Math.floor(ms/40);if(bucket===lastFrame)return;lastFrame=bucket;
    const {t,id,incoming,hold,arrived,travel}=switchPhase(ms);
    const run=runs[id],leg=incoming?run.inlet:run.outlet,hue=incoming?copper:mint;
    const stageKey=id+'-'+(incoming?'in':'out');
    if(stageKey!==lastStage){
      trace.setAttribute('d',leg.d);trace.setAttribute('stroke',hue);halo.setAttribute('fill',hue);
      head.setAttribute('fill',incoming?'#fff1c8':'#ddfff3');lastStage=stageKey;
      if(previousPort!==id&&previousPort>=0)lampBank[previousPort].setAttribute('opacity','.27');previousPort=id;
    }
    const [px,py]=leg.at(travel);
    for(const node of [head,halo]){node.setAttribute('cx',px.toFixed(2));node.setAttribute('cy',py.toFixed(2));}
    head.setAttribute('opacity',hold||arrived?0:1);halo.setAttribute('opacity',hold||arrived?0:.42);
    trace.setAttribute('opacity',incoming?.66:arrived?.32:.78);
    const core=Math.max(0,1-Math.abs(t-.48)/.12);
    for(const lamp of coreLamps)lamp.setAttribute('opacity',(.36+core*.64).toFixed(2));
    lampBank[id].setAttribute('opacity',(arrived?1:.27+Math.max(0,(t-.77)/.12)*.73).toFixed(2));
  }
  // A static miniature also shows an in-flight packet on a real rail.
  draw(520);mountedSwitches.set(packets,draw);
}
export function mountNetworkModels(buildings,elapsedMs=0,options={}){
  const players=[];
  for(const group of buildings.querySelectorAll('[data-network-model]')){
    const update=mountedAddressPlayer(group)||mountedSwitches.get(group);
    if(update){update(elapsedMs);players.push(update);}
  }
  if(!players.length)return null;
  return {moving:!options.paused&&!options.reducedMotion,tick(ms){for(const update of players)update(ms);}};
}
