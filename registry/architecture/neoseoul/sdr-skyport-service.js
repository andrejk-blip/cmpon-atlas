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

const queue=[[-1.42,3.86],[-3.39,3.56],[-5.21,2.92]];
const coats=[
  {coat:'#a73d52',light:'#ffccc0',skin:'#bd886b',hair:'#332e3c',pants:'#27394c',bag:'#d7a24f',shape:0,height:1.88},
  {coat:'#387a78',light:'#baf6df',skin:'#d6a989',hair:'#51414a',pants:'#30364c',bag:'#cdad74',shape:1,height:1.95},
  {coat:'#d7ad71',light:'#fff0cd',skin:'#865d50',hair:'#292b39',pants:'#60475c',bag:'#ac6c82',shape:2,height:1.83}
];

function passengerAt(t,i){
  const [x,y]=queue[i], begin=[4.43,5.08,5.76][i],end=[5.55,6.35,7.15][i];
  if(t<begin)return {x,y,h:0,visible:1,walk:0,stance:i*.94,duck:0};
  if(t<end){
    const raw=between(t,begin,end),u=ease(raw),advance=1-(1-u)*(1-u);
    const px=mix(x,-.16,advance),py=mix(y,.19,u);
    const step=ease(between(u,.67,.91));
    return {x:px,y:py,h:step*.56,visible:1-ease(between(u,.86,.992)),
      walk:Math.sin(Math.PI*Math.min(1,raw*1.35))*.40+.57,stance:u*Math.hypot(x+.16,y-.19)*4.7+i*.82,duck:step*.32};
  }
  const next=[11.02,11.74,12.36][i],finish=next+1.66;
  if(t<next)return {visible:0};
  if(t<finish){
    const u=ease(between(t,next,finish)),d=Math.hypot(x+6.24,y-1.10);
    return {x:mix(-6.24,x,u),y:mix(1.10,y,u),h:0,visible:ease(between(u,0,.24)),
      walk:Math.sin(Math.PI*u),stance:u*d*4.65+i*.65,duck:0};
  }
  return {x,y,h:0,visible:1,walk:0,stance:i*.94,duck:0};
}

function person(parent,i){
  const c=coats[i];
  const g=node(parent,'g',{'data-roof-passenger':String(i+1),'stroke-linejoin':'round','stroke-linecap':'round'});
  node(g,'ellipse',{cx:.04,cy:.025,rx:.37,ry:.075,fill:'#142933',opacity:.68});
  const figure=node(g,'g');
  const legs=node(figure,'path',{stroke:c.pants,'stroke-width':.155,fill:'none'});
  const boots=node(figure,'path',{stroke:'#172832','stroke-width':.096,fill:'none'});
  const torso=node(figure,'g');
  node(torso,'path',{d:['M-.19-1.39Q.04-1.47.21-1.32L.22-.93.32-.55Q.06-.49-.28-.60L-.19-.99Z',
    'M-.23-1.37Q-.03-1.48.23-1.34L.17-.69-.22-.69Z',
    'M-.18-1.37Q.03-1.46.21-1.31L.17-1.06.33-.58Q-.02-.49-.30-.66L-.15-1.10Z'][i],fill:c.coat,stroke:'#31444b','stroke-width':.065});
  node(torso,'path',{d:i===0?'M-.14-1.32L.05-1.16.21-1.31M.02-1.17.10-.83':i===1?'M-.16-1.35L-.02-1.18.17-1.36M.03-1.16.03-.86':'M-.13-1.32L.08-1.09.15-1.31M-.10-1.07.15-1.02',
    fill:'none',stroke:c.light,'stroke-width':.072});
  const kit=node(torso,'g');
  node(kit,'path',{d:i===1?'M-.22-1.17Q-.36-1.13-.35-.95L-.31-.82-.16-.84-.13-1.09Z':'M.15-.95L.35-.92.34-.72.16-.74Z',fill:c.bag,stroke:'#4d4946','stroke-width':.038});
  node(torso,'path',{d:'M-.045-1.45L-.035-1.33.09-1.32.11-1.46Z',fill:c.skin});
  node(torso,'ellipse',{cx:.035,cy:-1.55,rx:.164,ry:.19,fill:c.skin,stroke:'#544750','stroke-width':.039});
  node(torso,'path',{d:['M-.142-1.5Q-.22-1.74.005-1.77.20-1.77.20-1.58L.11-1.64.01-1.64-.09-1.52Z',
    'M-.15-1.59Q-.14-1.78.035-1.79.23-1.76.21-1.60L-.025-1.65-.09-1.56Z',
    'M-.15-1.53Q-.27-1.72-.11-1.73-.09-1.86.05-1.79.22-1.79.22-1.63L.09-1.67-.06-1.60-.1-1.47Z'][i],fill:c.hair});
  const arms=node(torso,'path',{stroke:c.coat,'stroke-width':.13,fill:'none'});
  const hands=node(torso,'path',{stroke:c.skin,'stroke-width':.095,fill:'none'});
  return {g,figure,torso,arms,hands,legs,boots,c};
}

function paintPerson(actor,info,i,cam,port,t,side){
  show(actor.g,info.visible>.005);
  if(!(info.visible>.005))return;
  const p=atWorld(port,info.x,info.y,info.h),[x,y]=cam.project([p.x,p.y],p.z);
  const sx=port.unit*cam.k*actor.c.height/1.82,sy=sx*cam.sz;
  const stride=Math.sin(info.stance)*info.walk,pulse=Math.sin(t*1.67+i)*.016;
  const bob=-.075*Math.abs(stride)-pulse+(info.duck||0);
  attr(actor.g,'transform','translate('+f(x)+' '+f(y)+') scale('+f(sx*side)+' '+f(sy)+')');
  attr(actor.g,'opacity',f(info.visible));attr(actor.torso,'transform','translate(0 '+f(bob)+')');
  const footA=-.12+stride*.27,footB=.14-stride*.26;
  const kneeA=-.08+stride*.15,kneeB=.08-stride*.14;
  const heelA=-.02-Math.max(0,stride)*.115,heelB=-.02+Math.min(0,stride)*.115;
  attr(actor.legs,'d',path([[-.10,-.71+bob],[kneeA,-.37],[footA,heelA]])+path([[.10,-.71+bob],[kneeB,-.37],[footB,heelB]]));
  attr(actor.boots,'d',path([[footA-.06,heelA],[footA+.069,heelA]])+path([[footB-.035,heelB],[footB+.102,heelB]]));
  const armA=-.24-stride*.11,armB=.22+stride*.12;
  attr(actor.arms,'d',path([[-.17,-1.28],[-.245,-1.00],[armA,-.836]])+path([[.16,-1.275],[.242,-1.06],[armB,-.976]]));
  attr(actor.hands,'d',path([[armA,-.858],[armA+.015,-.798]])+path([[armB,-.986],[armB+.02,-.943]]));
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
  const riders=node(cab.model,'path',{'data-skyport-riders':'',fill:'#bcb9a0','fill-opacity':.76,stroke:'#385564','stroke-width':.16});
  const entry=node(cab.model,'g',{'data-skyport-door':'','stroke-linejoin':'round','stroke-linecap':'round'});
  const inner=node(entry,'path',{fill:'#182c39',stroke:'#dea45b','stroke-width':.24});
  const seats=node(entry,'path',{fill:'#a27c67',stroke:'none'});
  const interior=node(entry,'path',{fill:'none',stroke:'#ffe2a0','stroke-width':.40});
  const step=node(entry,'path',{fill:'#667a7c',stroke:'#bbe7dc','stroke-width':.26});
  const pane=node(entry,'path',{fill:'#344f60',stroke:'#edbc67','stroke-width':.44});
  const flash=node(entry,'path',{fill:'none',stroke:'#d6eee0','stroke-width':.27});
  const skin=node(entry,'path',{fill:'#f1ab35',stroke:'#be8137','stroke-width':.28});
  const jack=node(entry,'path',{fill:'none',stroke:'#a6c8c8','stroke-width':.33});
  return {gear,struts,shoes,riders,entry,inner,seats,interior,step,pane,flash,skin,jack,key:null};
}

function paintCabHardware(hw,pose,view,detail,boarded){
  const fx=pose.dx*view.co-pose.dy*view.si,fy=pose.dx*view.si+pose.dy*view.co;
  const key=[fx,fy,view.sy,pose.pitch,pose.bank,pose.door,pose.gear,pose.compress,boarded,detail].map(v=>Math.round(Number(v)*160)).join(',');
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
  show(hw.riders,detail&&boarded>0&&(!toward||door<.96));
  if(detail&&boarded>0){
    let silhouettes='';
    for(let i=0;i<boarded;i++){
      const x=-5.85+i*2.00;
      silhouettes+=path(coords([[x-.4,s*4.12,2.38],[x-.35,s*3.90,2.91],[x-.07,s*3.78,3.10],
        [x-.15,s*3.64,3.70],[x+.09,s*3.61,3.96],[x+.46,s*3.62,3.89],[x+.59,s*3.70,3.49],
        [x+.46,s*3.78,3.13],[x+.81,s*3.90,2.92],[x+.87,s*4.12,2.38]]),true);
    }
    attr(hw.riders,'d',silhouettes);attr(hw.riders,'opacity',f(toward?1-door:1));
  }
  show(hw.entry,detail&&door>.015);
  attr(hw.entry,'data-open',f(door));
  if(!(detail&&door>.015))return;
  for(const e of [hw.inner,hw.interior,hw.step,hw.seats])show(e,toward);
  put(hw.inner,[[-6.3,3.04,4.96],[-.68,3.16,4.96],[.32,5.18,.32],[-6.52,5.21,.32]]);
  put(hw.interior,[[-6.04,4.84,.52],[-5.93,3.47,4.32],[-.98,3.5,4.32]],false);
  let fill='';
  for(let i=0;i<boarded;i++){
    const x=-5.87+i*1.62;
    fill+=path(coords([[x,4.2,1.11],[x+.09,4,2.09],[x+.47,3.95,2.41],[x+.76,4,2.34],[x+.96,4.18,1.11]]),true);
  }
  attr(hw.seats,'d',fill);
  put(hw.step,[[-5.75,5.13,-.02],[-.77,5.13,-.02],[-.77,5.2+1.28*door,-.21-.26*door],[-5.75,5.2+1.28*door,-.21-.26*door]]);
  const a=door*1.46,c=Math.cos(a),sine=Math.sin(a);
  const panel=(x,y,z)=>[x,3.10+(y-3.10)*c-(z-5.0)*sine,5+(y-3.10)*sine+(z-5)*c];
  put(hw.pane,[panel(-6.30,3.10,4.98),panel(-.68,3.10,4.98),panel(.06,4.43,1.76),panel(-6.39,4.43,1.76)]);
  put(hw.skin,[panel(-6.38,4.44,1.76),panel(.08,4.44,1.76),panel(.32,5.16,.33),panel(-6.51,5.18,.33)]);
  put(hw.flash,[panel(-5.4,3.25,4.4),panel(-4.59,4.09,2.36)],false);
  put(hw.jack,[[-6.35,4.58,1.20],panel(-6.25,4.28,1.9)],false);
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
  const people=coats.map((_,i)=>person(front,i));
  let oldView,oldPort;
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
      paintCabHardware(hardware,pose,view,close,count);
    }
    for(const [i,actor] of people.entries()){
      const at=passengerAt(t,i);
      if(!close||!(at.visible>.005)){show(actor.g,false);continue;}
      const near=!visible||(at.x-pose.x)*view.si+(at.y-pose.y)*view.co>0;
      const layer=near?front:rear;
      if(actor.g.parentNode!==layer)layer.append(actor.g);
      paintPerson(actor,at,i,view,port,t,view.co>=0?1:-1);
    }
    return frame;
  }
  return {root,defs,deckGroups:[floor,rear,front],cabGroup,draw};
}
