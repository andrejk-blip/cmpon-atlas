import {drawCityPerson} from './people-geometry.js?v=depth1';
import {between,child,closed,fmt,path} from './spire-life.js?v=spirelife1';

const cold='#92c6ce',amber='#ffce8b';
const glass=['#25495f','#568498','#8db4c0','#a0d4db','#f4be82'];
// Davits have addresses on permanent wing faces. Their crews never switch sides
// simply because the viewer rotates the camera. The two middle cradles face the square.
const serviceBays=new Set(['1/6','3/12','4/4','5/16','6/0','7/10','9/12']);
const limits=(low,value,high)=>Math.max(low,Math.min(value,high));
const hLine=(p,lines,stroke,width,alpha=1,extra={})=>lines.length?p.element('path',{
  d:lines.map(path).join(''),fill:'none',stroke,'stroke-width':p.pen*width,
  'stroke-opacity':alpha,'stroke-linecap':'round','pointer-events':'none',...extra}):null;

function frame(at,u0,u1,v0,v1,w,h){
  const o=at(u1,v0),x=at(u0,v0),y=at(u1,v1);
  return 'matrix('+[ (x[0]-o[0])/w,(x[1]-o[1])/w,(y[0]-o[0])/h,(y[1]-o[1])/h,...o ].map(n=>n.toFixed(5)).join(' ')+')';
}

function occupiedRoom(p,life,wall,at,level,edge,columnStart,columnEnd){
  const layout=(level+Math.floor(edge/4))%3;
  const y=.16+(level%3)*.10,h=.32;
  const room=p.element('g',{'data-spire-office':'','pointer-events':'none',
    transform:frame(at,columnStart,columnEnd,y,y+h,54,-16)});
  const tones=[['#c2af8a','#94816b'],['#b2c2b9','#829b9a'],['#b9b7a0','#839798']][layout];
  child(room,'rect',{x:0,y:-16,width:54,height:16,fill:tones[0]});
  child(room,'path',{d:'M0 -16H54L50 -12H4Z M0 0L4 -2.7H50L54 0Z',fill:tones[1]});
  child(room,'path',{d:'M0 -16L3.8 -12V-2.7L0 0ZM54 -16L50 -12V-2.7L54 0Z',fill:'#607777',opacity:.68});
  if(layout===0){
    child(room,'path',{d:'M4 -12H17M29 -12H47',stroke:'#ffefc7','stroke-width':.77});
    child(room,'path',{d:'M2 -9.5H10V-2H2ZM43 -9H51V-2H43Z',fill:'#896f58'});
    child(room,'path',{d:'M3 -7.3H9M3 -4.7H9M44 -6.5H50M44 -4H50',stroke:'#d6c6a9','stroke-width':.55});
    child(room,'path',{d:'M5 -4.3H18V-3.1H5ZM7 -3.1V0M16 -3.1V0M37 -4.8H48M39 -4.8V0M47 -4.8V0',
      fill:'#405653',stroke:'#405653','stroke-width':.7});
    child(room,'path',{d:'M10 -7.8H15V-5H10ZM40 -8.1H44V-5.3H40Z',fill:'#b7e5d6',stroke:'#596a63','stroke-width':.5});
  }else if(layout===1){
    child(room,'path',{d:'M10 -15V-10.7M37 -15V-10.7',stroke:'#607276','stroke-width':.45});
    child(room,'path',{d:'M7 -10.1q2.8-3.1 5.6 0ZM34 -10.1q2.8-3.1 5.6 0Z',fill:'#f0dfb6'});
    child(room,'path',{d:'M4 -5.3q0-1.3 1.5-1.3h8q1.5 0 1.5 1.3v3.2H4ZM36 -4.8q0-1 1-1h5q1 0 1 1v2.6h-7Z',fill:'#627d78'});
    child(room,'path',{d:'M7 -3.7H13M15 -2.8h7M19 -2.8v2',fill:'none',stroke:'#4f666b','stroke-width':.6});
    child(room,'path',{d:'M46 -2h3l.7-2.2h-4Zm1.4-2q-4-1.6-3.1-4 2.4.3 3.1 3-.8-3.2.6-5.1 1.2 2.5.1 4.7 1.1-2.6 3.3-3.4.4 3-3 4.8Z',fill:'#648477'});
  }else{
    child(room,'path',{d:'M4 -11H23V-2.1H4ZM39 -11H49.8V-2.1H39Z',fill:'#6c8482'});
    child(room,'path',{d:'M5 -7H22M5 -3H22M40 -7H49M40 -3H49',stroke:'#cbb990','stroke-width':.6});
    child(room,'path',{d:'M6 -7.5v-2.3m1.3 2.3v-2.6m2.8 2.6v-2m4.7 2 .3-2.6m1.4 2.6v-2.2m3 2.2v-2.4m21.7 2.4v-2.5m2.1 2.5v-2.3m2.5 2.3v-2.1M7 -3.5v-2.2m2.1 2.2v-2.3m6.3 2.3v-2.1m2.3 2.1v-2.2',stroke:'#bdba9e','stroke-width':.9});
    child(room,'path',{d:'M39 -12.1h8M8 -12.1h9',stroke:'#e9e9c9','stroke-width':.68});
  }
  officePeople(p,life,wall,level,layout,y,columnStart,columnEnd);
  const glassFrame=p.element('g',{'pointer-events':'none',transform:frame(at,columnStart,columnEnd,y,y+h,54,-16)});
  child(glassFrame,'path',{d:'M1 -15.5h7.5L4 -.5H.5Zm33.5 0h3L32.8 -.5h-3Z',fill:'#c8f1ec',opacity:.17});
  child(glassFrame,'path',{d:'M0 -16H54V0H0ZM15 -15.8V-.15M30.5 -15.8V-.15M44 -15.8V-.15',
    fill:'none',stroke:'#426279','stroke-width':.78});
  child(glassFrame,'path',{d:'M0 -.6H54',stroke:'#e2ebdb','stroke-width':.65});
}

function wallPoint(w,u,v,out=0){
  const a=w.local(u,v);return [a[0]+out*w.normal[0]/w.ground.w,a[1]+out*w.normal[1]/w.ground.h,a[2]];
}
function officePeople(p,life,wall,level,layout,v,l,r){
  const h=Math.min((wall.z1-wall.z0)*.20,wall.length*.135),yaw=Math.atan2(wall.normal[0],wall.normal[1]);
  const at=t=>wallPoint(wall,l+(r-l)*t,v+.023,h*.16),phase=level*1.83+wall.edge*.42;
  if(layout!==2)drawCityPerson(p,wall.ground,at(layout===1?.18:.32),{height:h,seed:level*31,coat:'#546e76',trousers:'#3a4750',
    skin:'#c89975',yaw:yaw+.38,pose:'sit',accessory:'tablet',maxDetail:p.orbitMesh?0:2});
  const state=ms=>{const t=ms/2100+phase;return {at:at(.60+Math.sin(t)*.155),yaw:yaw+(Math.cos(t)>=0?1:-1)*1.12,phase:ms/218+phase};};
  const f=state(p.elapsedMs||0),actor=drawCityPerson(p,wall.ground,f.at,{height:h,seed:level+wall.edge*5,coat:'#476579',skin:'#bd997d',pose:'walk',yaw:f.yaw,phase:f.phase,maxDetail:p.orbitMesh?0:2});
  if(!life||p.orbitMesh)return;
  actor.root?.setAttribute('data-spire-office-person','');
  life.figure(ms=>{const f=state(ms);actor.update(f.at,{yaw:f.yaw,phase:f.phase});});
}
function cradle(p,life,wall,level){
  const {ground}=wall,twist=level*.93+wall.edge*.281;
  const h=Math.min(3.1,wall.length*.31,(wall.z1-wall.z0)*.25),out=h*.28;
  const pos=ms=>.15+(.5+.5*Math.sin(ms/8950+twist))*.47;
  const yaw=Math.atan2(-wall.normal[0],-wall.normal[1]);
  const locations=(v,u,height,dist=out)=>{const a=wallPoint(wall,u,v,dist);return [a[0],a[1],a[2]+height];};
  const front=out+h*.29,rear=out-h*.2,span=[.29,.71];
  const board=v=>[locations(v,span[0],0,rear),locations(v,span[1],0,rear),locations(v,span[1],0,front),locations(v,span[0],0,front)];
  const stripe=v=>[locations(v,span[0],0,front),locations(v,span[1],0,front),locations(v,span[1],-h*.21,front),locations(v,span[0],-h*.21,front)];
  const lines=v=>[...span.map(u=>[locations(.966,u,0),locations(v,u,h*.48)]),
    [locations(v,span[0],0,front),locations(v,span[0],h*.45,front),locations(v,span[1],h*.45,front),locations(v,span[1],0,front)]];
  const v=pos(p.elapsedMs||0),cables=p.orbitMesh?null:p.element('path',{'data-spire-washer':'',fill:'none',stroke:'#c6d6c6','stroke-width':p.pen*.72,'pointer-events':'none'}),
    platform=p.orbitMesh?null:p.element('polygon',{'data-spire-cradle':'',fill:'#b3956b',stroke:'#5a5862','stroke-width':p.pen*.48}),
    edge=p.orbitMesh?null:p.element('polygon',{fill:'#efb46f','pointer-events':'none'});
  const crew=[.393,.604].map((u,i)=>drawCityPerson(p,ground,locations(v,u,.03),{height:h,seed:wall.edge*7+i,coat:i?'#d18453':'#4aa3ab',
    skin:i?'#cfa382':'#a47d61',hairStyle:'cap',accent:'#ffd67d',yaw,pose:'work',accessory:'tool',phase:twist+i,maxDetail:p.orbitMesh?1:3}));
  if(p.orbitMesh){p.face(board(v),'#b3956b');p.face(stripe(v),'#efb46f');p.strokes(lines(v),'#c6d6c6',.8);return;}
  const tick=ms=>{
    const v=pos(ms);crew.forEach((actor,i)=>actor.update(locations(v,i?.604:.393,.03),{phase:ms/(470+i*120)+twist+i}));
    platform.setAttribute('points',board(v).map(pt=>p.point(pt).map(fmt).join(',')).join(' '));
    edge.setAttribute('points',stripe(v).map(pt=>p.point(pt).map(fmt).join(',')).join(' '));
    cables.setAttribute('d',lines(v).map(s=>path(s.map(p.point))).join(''));
  };
  life.figure(tick);
}

function meshFacade(p,wall,level){
  // Representative floors and glazed bays are real world-space quads in the
  // orbit mesh. The beauty pass can draw thousands of panes as batched paths.
  const at=wall.local;
  if(wall.length<5)return;
  p.withSurface(wall.surface,()=>{
    const floors=wall.length>10?3:2;
    const bands=[];
    for(let f=1;f<=floors;f++){
      const v=f/(floors+1);
      bands.push([at(.035,v),at(.965,v)]);
      if(wall.length<9)continue;
      const bays=Math.min(5,Math.round(wall.length/4.5));
      for(let i=0;i<bays;i++){
        const tone=(level*7+wall.edge*3+f*7+i*11)%17;
        if(tone>6)continue;
        const l=(i+.10)/bays,r=(i+.81)/bays;
        p.face([at(l,v+.02),at(r,v+.02),at(r,v+.12),at(l,v+.12)],tone<3?amber:cold);
      }
    }
    p.strokes(bands,'#40697a');
    p.strokes([[at(.06,.03),at(.06,.97)]],'#add1d2');
  });
  if(serviceBays.has(level+'/'+wall.edge))cradle(p,null,wall,level);
  const roomFace=wall.edge%6===0||wall.edge%6===4;
  if(roomFace&&(level+Math.floor(wall.edge/6))%3===0)officePeople(p,null,wall,level,(level+Math.floor(wall.edge/4))%3,.16+(level%3)*.10,.13,.86);
}

export function drawSpireFacade(p,life,wall,rank,level){
  if(p.realtime){meshFacade(p,wall,level);return;}
  const {baseA,baseB,topA,topB,span,shade,edge}=wall;
  const height=baseA[1]-topA[1];
  const at=(u,v)=>between(between(baseA,baseB,u),between(topA,topB,u),v);
  if(!p.detail){
    if(rank===0&&level%4===0)hLine(p,[[at(.13,.12),at(.13,.82),at(.8,.82)]],level===4?amber:cold,.85,.82,{'data-neo-lamp':'spire','data-neo-tier':Math.floor(level/4)});
    return;
  }
  if(span<1.6||height<2.8)return;
  const floors=limits(1,Math.min(Math.round((wall.z1-wall.z0)/2.58),Math.floor(height/(p.detail===2?1.32:1.8))),11);
  const bays=limits(1,Math.min(Math.round(wall.length/1.17),Math.floor(span/(p.detail===2?1.10:1.7))),32);
  const split=p.detail===2&&height/floors>=2.4;
  const paired=split&&span/bays>=2.15;
  const groups=glass.map(()=>[]),slabs=[],fins=[];
  for(let f=0;f<floors;f++){
    const floor=(f+.14)/floors,head=(f+.84)/floors;
    if(span>5&&height/floors>2.65)slabs.push([at(.019,(f+.07)/floors),at(.981,(f+.07)/floors)]);
    for(let b=0;b<bays;b++){
      const l=(b+.13)/bays,r=(b+.86)/bays;
      // Deterministic on the physical floor and bay. Soft reflections alternate
      // with occupied suites across a whole range of daylight and night values.
      const k=(level*73+edge*41+(f+1)*29+(b+1)*47+(f*b*17)%43)%97;
      const bank=k<7?4:k<22?3:k<42?2:k<68?1:0;
      const pane=(a,b,v0,v1)=>closed([at(a,v0),at(b,v0),at(b,v1),at(a,v1)]);
      if(!split){groups[bank].push(pane(l,r,floor,head));continue;}
      // The operable upper transom is a separate pane. A narrow central mullion
      // divides the two lower lights as soon as both have enough screen area.
      const rail=(f+.62)/floors,transom=(f+.659)/floors,mid=(l+r)/2;
      groups[bank===4?3:bank].push(pane(l,r,transom,head));
      if(paired){
        const gap=(r-l)*.035;
        groups[bank].push(pane(l,mid-gap,floor,rail),pane(mid+gap,r,floor,rail));
      }else groups[bank].push(pane(l,r,floor,rail));
    }
  }
  for(let i=0;i<groups.length;i++){
    if(!groups[i].length)continue;
    const pane=p.element('path',{d:groups[i].join(''),fill:glass[i],
      'opacity':i===4?.72:i===0?.52:.64,'pointer-events':'none','data-spire-panes':groups[i].length});
    if(i===4)life.lights(pane,(level*3+edge)%9);
  }
  hLine(p,slabs,'#244554',.43,.68);
  if(span>7&&wall.length>7){
    const positions=span>23?[.027,.255,.514,.754,.974]:[.042,.958];
    for(const u of positions)fins.push([at(u,.018),at(u,.986)]);
    hLine(p,fins,shade>1?'#dae7df':'#8cb0bf',p.detail===2?.71:.59,.85);
  }
  const roomFace=wall.edge%6===0||wall.edge%6===4;
  const occupied=roomFace&&((level+Math.floor(edge/6))%3===0||(level===3&&edge===12));
  if(p.detail===2&&occupied&&span>=12&&height>=9)occupiedRoom(p,life,wall,at,level,edge,.13,.86);
  if(rank===0&&[1,5,8,11].includes(level)){
    const deck=[at(.045,.805),at(.962,.805)];
    hLine(p,[deck],'#253d4a',2.45,.95);
    hLine(p,[deck],amber,1.14,.86,{'data-neo-lamp':'spire','data-neo-tier':Math.floor(level/4)});
  }
  if(p.detail===2&&serviceBays.has(level+'/'+edge)&&span>8&&height>7)cradle(p,life,wall,level);
}
