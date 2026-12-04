import {createCityPerson} from './people-geometry.js?v=depth1';
import {createDockingCab} from './air-traffic.js?v=port1';

const ns='http://www.w3.org/2000/svg';
const stop=[1.10,-1.60], cabSize=.33, period=14.85;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const between=(t,a,b)=>clamp((t-a)/(b-a));
const mix=(a,b,t)=>a+(b-a)*t;
const f=v=>Math.round(v*100)/100;
const path=(pts,closed=false)=>'M'+pts.map(([x,y])=>f(x)+','+f(y)).join('L')+(closed?'Z':'');
export const serviceAt=ms=>((ms/1000)%period+period)%period;

function node(parent,tag,attributes={}){
  const n=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attributes))n.setAttribute(k,v);
  if(parent)parent.append(n);
  return n;
}
function attr(n,key,value){
  const next=String(value);
  if(n.getAttribute(key)!==next)n.setAttribute(key,next);
}
const show=(n,visible)=>attr(n,'display',visible?'inline':'none');

const incoming=[[-12.8,34,19.5],[-8.75,13.3,9.0],[-7.35,stop[1],.76],[...stop,0]];
const outgoing=[[...stop,0],[5.3,stop[1],1.95],[16.4,.74,8.1],[42.8,10.6,16.9]];

function along(points,u){
  const [a,b,c,d]=points, v=1-u;
  const at=i=>v*v*v*a[i]+3*v*v*u*b[i]+3*v*u*u*c[i]+u*u*u*d[i];
  const slope=i=>3*(v*v*(b[i]-a[i])+2*u*v*(c[i]-b[i])+u*u*(d[i]-c[i]));
  const vx=slope(0),vy=slope(1),speed=Math.hypot(vx,vy);
  return {x:at(0),y:at(1),h:at(2),dx:vx/speed,dy:vy/speed,grade:slope(2)/speed};
}
function taxiAt(t){
  const touchdown=3.65, lift=8.12;
  let pose={x:stop[0],y:stop[1],h:0,dx:1,dy:0,grade:0};
  let stage='landed',pitch=0,bank=0;
  if(t<touchdown){
    const q=between(t,0,touchdown),u=q+q*q-q*q*q;
    pose=along(incoming,u);
    pitch=pose.grade*.19*(1-ease(between(t,2.55,touchdown)));
    bank=.115*Math.sin(Math.PI*u)*(1-u);
    stage=t<2.22?'approach':'flare';
  }else if(t>=lift){
    const q=between(t,lift,11.97),u=q*q*(2-q);
    pose=along(outgoing,u);
    pose.h+=1.38*ease(between(t,lift,lift+.92));
    pitch=.125*ease(between(t,lift,9.48))*(1-.41*ease(between(t,10.55,11.97)));
    bank=-.115*ease(between(t,8.85,10.28));
    stage=t<8.95?'liftoff':t<11.95?'departure':'away';
  }else{
    if(t>=3.88&&t<4.46)stage='opening';
    if(t>=4.46&&t<7.36)stage='boarding';
    if(t>=7.36&&t<8.01)stage='closing';
  }
  const compress=.103*Math.sin(Math.PI*between(t,touchdown,4.12));
  const door=ease(between(t,3.88,4.46))*(1-ease(between(t,7.36,8.01)));
  const gear=ease(between(t,1.77,3.24))*(1-ease(between(t,8.68,9.61)));
  const thrust=.13+.87*(1-ease(between(t,2.91,3.86))+ease(between(t,7.92,8.88)));
  return {...pose,z:2.65*cabSize+pose.h-compress,pitch,bank,gear,door,compress,thrust:Math.min(1,thrust),stage,
    alpha:ease(between(t,.03,.77))*(1-ease(between(t,11.19,11.97)))};
}

const boardEnd=[5.55,6.35,7.15];
const queue=[[-1.42,3.86],[-3.39,3.56],[-5.21,2.92]];
const coats=[
  {coat:'#a73d52',light:'#ffccc0',skin:'#bd886b',hair:'#332e3c',pants:'#27394c',bag:'#d7a24f',shape:0,height:1.88},
  {coat:'#387a78',light:'#baf6df',skin:'#d6a989',hair:'#51414a',pants:'#30364c',bag:'#cdad74',shape:1,height:1.95},
  {coat:'#d7ad71',light:'#fff0cd',skin:'#865d50',hair:'#292b39',pants:'#60475c',bag:'#ac6c82',shape:2,height:1.83}
];

function passengerAt(t,i){
  const [x,y]=queue[i], begin=[4.43,5.08,5.76][i],end=boardEnd[i];
  if(t<begin)return {x,y,h:0,visible:1,walk:0,stance:i*.94,duck:0};
  if(t<end){
    const raw=between(t,begin,end),u=ease(raw),advance=1-(1-u)*(1-u);
    const px=mix(x,-.16,advance),py=mix(y,.19,u);
    const step=ease(between(u,.67,.91));
    return {x:px,y:py,h:step*.56,visible:1,
      walk:Math.sin(Math.PI*Math.min(1,raw*1.35))*.40+.57,stance:u*Math.hypot(x+.16,y-.19)*4.7+i*.82,duck:step*.32};
  }
  const next=[12.01,12.28,12.57][i],finish=next+1.66;
  if(t<next)return {visible:0};
  if(t<finish){
    const u=ease(between(t,next,finish)),d=Math.hypot(x+6.24,y-1.10);
    return {x:mix(-6.24,x,u),y:mix(1.10,y,u),h:0,visible:ease(between(u,0,.24)),
      walk:Math.sin(Math.PI*u),stance:u*d*4.65+i*.65,duck:0};
  }
  return {x,y,h:0,visible:1,walk:0,stance:i*.94,duck:0};
}

function person(parent,i){
  const c=coats[i],body=createCityPerson(parent,{height:c.height,seed:42+i,pose:'stand',coat:c.coat,skin:c.skin,
    hair:c.hair,hairStyle:['bob','short','bun'][i],trousers:c.pants,accent:c.light,accessory:'bag'});
  body.root.setAttribute('data-roof-passenger',String(i+1));return {g:body.root,body,c};
}
function paintPerson(actor,info,cam,port){
  show(actor.g,info.visible>.005);if(!(info.visible>.005))return;
  const {x,y,z}=atWorld(port,info.x,info.y,info.h),yaw=Math.atan2(stop[0]-info.x,stop[1]-info.y);
  actor.body.update(cam,[x,y,z],{height:actor.c.height*port.unit,pose:info.walk>.05?'walk':'stand',yaw,phase:info.stance});
  attr(actor.g,'opacity',f(info.visible));
}

function atWorld(port,x,y,h){
  return {x:port.x+x*port.unit,y:port.y+y*port.unit,z:port.z+h*port.unit};
}
function projected(port,cam,coords){
  return coords.map(([x,y,h=0])=>{
    const a=atWorld(port,x,y,h);return cam.project([a.x,a.y],a.z);
  });
}
function rectPath(rx,ry,cx,cy,z){
  const points=[];
  for(let i=0;i<24;i++){const a=i*Math.PI/12;points.push([cx+rx*Math.cos(a),cy+ry*Math.sin(a),z]);}
  return points;
}

function cabHardware(cab){
  const gear=node(cab.model,'g',{'stroke-linecap':'round','stroke-linejoin':'round'});
  const struts=node(gear,'path',{fill:'none',stroke:'#9baeb1','stroke-width':.55});
  const shoes=node(gear,'path',{fill:'none',stroke:'#292f3e','stroke-width':.85});
  const entry=node(cab.model,'g',{'data-skyport-door':'','stroke-linejoin':'round','stroke-linecap':'round'});
  const inner=node(entry,'path',{fill:'#182c39',stroke:'#dea45b','stroke-width':.24});
  const interior=node(entry,'path',{fill:'none',stroke:'#ffe2a0','stroke-width':.40});
  const step=node(entry,'path',{fill:'#667a7c',stroke:'#bbe7dc','stroke-width':.26});
  const pane=node(entry,'path',{fill:'#344f60',stroke:'#edbc67','stroke-width':.44});
  const flash=node(entry,'path',{fill:'none',stroke:'#d6eee0','stroke-width':.27});
  const skin=node(entry,'path',{fill:'#f1ab35',stroke:'#be8137','stroke-width':.28});
  const jack=node(entry,'path',{fill:'none',stroke:'#a6c8c8','stroke-width':.33});
  return {gear,struts,shoes,entry,inner,interior,step,pane,flash,skin,jack,key:null};
}

function paintCabHardware(hw,pose,view,detail){
  const fx=pose.dx*view.co-pose.dy*view.si,fy=pose.dx*view.si+pose.dy*view.co;
  const key=[fx,fy,view.sy,pose.pitch,pose.bank,pose.door,pose.gear,pose.compress,detail].map(v=>Math.round(Number(v)*160)).join(',');
  if(key===hw.key)return;hw.key=key;
  const pc=Math.cos(pose.pitch),ps=Math.sin(pose.pitch),bc=Math.cos(pose.bank),bs=Math.sin(pose.bank);
  const coords=pts=>pts.map(([x,y,z])=>{
    const side=y*bc+z*bs,up=z*bc-y*bs,long=x*pc-up*ps;
    return [long*fx-side*fy,(long*fy+side*fx)*view.sy-(x*ps+up*pc)*view.sz];
  });
  const put=(el,pts,close=true)=>attr(el,'d',path(coords(pts),close));
  const gear=pose.gear,feet=[],legs=[];
  // Only nearer-side skids draw over the rocker panels. Their contact elevation
  // follows the compression of the suspension after touchdown.
  const s=fx>=0?1:-1,z=-1.17-1.48*gear+pose.compress/cabSize;
  for(const [x,dir] of [[-8.75,-1],[7.05,1]]){
    const ankle=[x+dir*.54*gear,s*(4.98+.51*gear),z];
    legs.push(path(coords([[x,s*4.86,-1.12],ankle])));
    feet.push(path(coords([[ankle[0]-.86,ankle[1],z],[ankle[0]+.72,ankle[1],z]])));
  }
  attr(hw.struts,'d',legs.join(''));attr(hw.shoes,'d',feet.join(''));show(hw.gear,detail&&gear>.06);
  const door=pose.door;
  const toward=fx>-.025;
  show(hw.entry,detail&&door>.015);
  attr(hw.entry,'data-open',f(door));
  if(!(detail&&door>.015))return;
  for(const e of [hw.inner,hw.interior,hw.step])show(e,toward);
  put(hw.inner,[[-6.3,3.04,4.96],[-.68,3.16,4.96],[.32,5.18,.32],[-6.52,5.21,.32]]);
  put(hw.interior,[[-6.04,4.84,.52],[-5.93,3.47,4.32],[-.98,3.5,4.32]],false);
  put(hw.step,[[-5.75,5.13,-.02],[-.77,5.13,-.02],[-.77,5.2+1.28*door,-.21-.26*door],[-5.75,5.2+1.28*door,-.21-.26*door]]);
  const a=door*1.46,c=Math.cos(a),sine=Math.sin(a);
  const panel=(x,y,z)=>[x,3.10+(y-3.10)*c-(z-5.0)*sine,5+(y-3.10)*sine+(z-5)*c];
  put(hw.pane,[panel(-6.30,3.10,4.98),panel(-.68,3.10,4.98),panel(.06,4.43,1.76),panel(-6.39,4.43,1.76)]);
  put(hw.skin,[panel(-6.38,4.44,1.76),panel(.08,4.44,1.76),panel(.32,5.16,.33),panel(-6.51,5.18,.33)]);
  put(hw.flash,[panel(-5.4,3.25,4.4),panel(-4.59,4.09,2.36)],false);
  put(hw.jack,[[-6.35,4.58,1.20],panel(-6.25,4.28,1.9)],false);
}

// Cabin coordinates follow exactly the same bank, pitch, suspension and heading as the taxi body.
function cabinAt(port,pose,x,y,z){
  const pc=Math.cos(pose.pitch),ps=Math.sin(pose.pitch),bc=Math.cos(pose.bank),bs=Math.sin(pose.bank);
  const side=y*bc+z*bs,up=z*bc-y*bs,long=x*pc-up*ps;
  return atWorld(port,pose.x+cabSize*(long*pose.dx-side*pose.dy),pose.y+cabSize*(long*pose.dy+side*pose.dx),pose.z+cabSize*(x*ps+up*pc));
}
function windowOutline(port,pose,view){
  const near=pose.dx*view.co-pose.dy*view.si>=0?1:-1;
  const opening=near>0?pose.door:0,low=1.69-opening*1.41,side=near*(4.44+opening*.71);
  return [[-6.57,side,low],[.44,side,low],[-.59,near*3.09,4.96],[-6.50,near*3.05,4.96]].map(([x,y,z])=>{
    const at=cabinAt(port,pose,x,y,z);return view.project([at.x,at.y],at.z);
  });
}
function seatPassenger(actor,i,t,pose,port,view,berth,window){
  const gate=boardEnd[i]-.16,at=passengerAt(gate,i),threshold=atWorld(port,at.x,at.y,at.h);
  const seat=cabinAt(port,pose,-4.95+i*2.00,2.1,.20),u=ease(between(t,gate,boardEnd[i]+.16));
  const feet=[mix(threshold.x,seat.x,u),mix(threshold.y,seat.y,u),mix(threshold.z,seat.z,u)];
  // The receiving aperture closes around the passenger as they cross the near-side
  // threshold. The sill and roof progressively obscure them without a one-frame cut.
  const approach=pose.dx*view.co-pose.dy*view.si>0?(1-u)**2*1.6:0;
  const center=window.reduce(([x,y],[a,b])=>[x+a/4,y+b/4],[0,0]);
  attr(berth.opening,'d',path(window.map(([x,y])=>[x+(x-center[0])*approach,y+(y-center[1])*approach]),true));
  actor.body.update(view,feet,{height:actor.c.height*port.unit,pose:u<.55?'walk':'sit',yaw:Math.atan2(pose.dx,pose.dy),phase:i+u*4.5});
  attr(actor.g,'opacity',f(pose.alpha*(.87+.13*pose.door)));show(actor.g,true);
}

export function createRoofService(id){
  const root=node(null,'g',{'data-sdr-skyport':'','pointer-events':'none','aria-hidden':'true'});
  const defs=node(root,'defs');
  const shadowId='sdr-contact-'+id,shadowPaint=node(defs,'radialGradient',{id:shadowId});
  for(const [offset,alpha] of [['0%','.84'],['49%','.71'],['80%','.37'],['100%','0']])
    node(shadowPaint,'stop',{offset,'stop-color':'#0a1a28','stop-opacity':alpha});
  const floor=node(root,'g');
  const shadow=node(floor,'path',{fill:'url(#'+shadowId+')'});
  const reflect=node(floor,'path',{fill:'none',stroke:'#8ad5d4','stroke-width':.94,'stroke-linecap':'round'});
  const guide=Array.from({length:5},()=>node(floor,'path',{fill:'none',stroke:'#c2fff0','stroke-linecap':'round'}));
  const lamps=[[-4.19,4.48],[2.98,3.62]].map(([x,y])=>({x,y,
    halo:node(floor,'circle',{fill:'#afeadb',opacity:.18}),lens:node(floor,'circle',{fill:'#fcdfa9'})}));
  const rear=node(root,'g'),cabGroup=node(root,'g'),front=node(root,'g');
  const cab=createDockingCab(cabGroup,defs),hardware=cabHardware(cab);
  const berths=coats.map((_,i)=>{
    const clipId='sdr-passenger-glazing-'+id+'-'+i;
    return {opening:node(node(defs,'clipPath',{id:clipId,clipPathUnits:'userSpaceOnUse'}),'path'),
      group:node(cabGroup,'g',{'data-skyport-riders':'','clip-path':'url(#'+clipId+')'})};
  });
  const people=coats.map((_,i)=>person(front,i));
  let oldView,oldPort,nearNose;
  function draw(t,port,view){
    const pose=taxiAt(t),k=port.unit*view.k;
    const frame=atWorld(port,pose.x,pose.y,pose.z);
    const close=k>.74, detailed=k>1.16;
    const count=t>=7.15&&t<11.97?3:t>=6.35&&t<11.97?2:t>=5.55&&t<11.97?1:0;
    attr(root,'data-skyport-phase',pose.stage);attr(root,'data-skyport-boarded',count);
    if(view!==oldView||port!==oldPort){
      oldView=view;oldPort=port;
      guide.forEach((g,i)=>{
        const x=6.0-i*1.94;
        attr(g,'d',path(projected(port,view,[[x,-4.89,.09],[x+.75,-4.89,.09]])));
        attr(g,'stroke-width',Math.max(.35,k*.115));
      });
      for(const {x,y,halo,lens} of lamps){
        const [at]=projected(port,view,[[x,y,1.17]]);
        for(const [el,r] of [[halo,.34],[lens,.135]]){
          attr(el,'cx',f(at[0]));attr(el,'cy',f(at[1]));attr(el,'r',Math.max(.32,k*r));
          show(el,close);
        }
      }
    }
    const proximity=clamp(1-pose.h/4.55)*clamp(1-Math.abs(pose.x-stop[0])/8.2)*clamp(1-Math.abs(pose.y-stop[1])/4.6);
    show(shadow,proximity>.06);show(reflect,proximity>.13);
    if(proximity>.06){
      const offset=pose.h*.13;
      attr(shadow,'d',path(projected(port,view,rectPath(4.65+offset,2.2+offset,pose.x-.25-offset,pose.y+.12+offset,.115)),true));
      attr(shadow,'opacity',f(proximity*.90));
      if(proximity>.13){
        const tracks=[-1,1].map(s=>path(projected(port,view,[[pose.x-2.95,pose.y+s*2.35,.122],[pose.x-1.64,pose.y+s*2.35,.122]])));
        attr(reflect,'d',tracks.join(''));attr(reflect,'opacity',f(proximity*.35));attr(reflect,'stroke-width',Math.max(.32,k*.23));
      }
    }
    guide.forEach((g,i)=>attr(g,'opacity',f(.22+.68*(pose.door>0?.66:.5+.5*Math.cos(t*3.1-i*1.02)))));
    for(const {halo,lens} of lamps){
      attr(halo,'fill',pose.door>.48?'#74efd9':'#ffb25e');attr(lens,'fill',pose.door>.48?'#d4fff0':'#ffdda0');
      attr(halo,'opacity',f(.16+.075*Math.cos(t*2.35)));
    }
    const visible=pose.alpha>.009;
    show(cab.root,visible);
    if(visible){
      const [x,y]=view.project([frame.x,frame.y],frame.z);
      attr(cab.root,'transform','translate('+f(x)+' '+f(y)+') scale('+(k*cabSize).toFixed(4)+')');
      attr(cab.root,'opacity',f(pose.alpha));
      cab.paint({dx:pose.dx,dy:pose.dy,curve:pose.bank/37,climb:pose.pitch},view,detailed,pose.thrust);
      paintCabHardware(hardware,pose,view,close);
    }
    const window=close&&visible?windowOutline(port,pose,view):null;
    const nose=pose.dx*view.si+pose.dy*view.co>0;
    if(nose!==nearNose){for(const berth of nose?berths:[...berths].reverse())cabGroup.append(berth.group);nearNose=nose;}
    for(const [i,actor] of people.entries()){
      if(close&&visible&&t>=boardEnd[i]-.16&&t<11.97){
        const berth=berths[i];if(actor.g.parentNode!==berth.group)berth.group.append(actor.g);
        seatPassenger(actor,i,t,pose,port,view,berth,window);continue;
      }
      const at=passengerAt(t,i);
      if(!close||!(at.visible>.005)){show(actor.g,false);continue;}
      const near=!visible||(at.x-pose.x)*view.si+(at.y-pose.y)*view.co>0;
      const layer=near?front:rear;
      if(actor.g.parentNode!==layer)layer.append(actor.g);
      paintPerson(actor,at,view,port);
    }
    return frame;
  }
  return {root,defs,deckGroups:[floor,rear,front],cabGroup,draw};
}
