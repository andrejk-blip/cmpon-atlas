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

function occupiedRoom(p,life,at,level,edge,columnStart,columnEnd){
  const phase=level*1.831+edge*.419,layout=(level+Math.floor(edge/4))%3;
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
  // A seated reader has a profile, bent knees and an arm reaching across the desk.
  if(layout!==2)child(room,'path',{d:'M15.9 -8.5a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0 -3.1 0M16 -6.4q1.6-.7 2.4.4l1.2 3.2 2.3.8-.2 2h-1.1l-.2-1.3-3.2-.3-1.4-2.2-2.6.4v-1.1l2.2-.7Z',fill:'#3c5357',transform:layout===1?'translate(-7.3 -.5)':'translate(0 0)'});
  const walker=child(room,'g',{'data-spire-office-person':''});
  child(walker,'circle',{cx:0,cy:-8.5,r:1.55,fill:'#2b4551'});
  child(walker,'path',{d:'M-.9 -6.9Q.2 -7.4 1.1 -6.8L2 -3.7l1.4 1.1-.6.7L1 -3.2 .9 -1l.7 1h-1l-1.1-1.6L-.9 0H-2l.6-2.7.2-1.6-1.4 1.8-.7-.5 1.5-2.9Z',fill:'#2d4b55'});
  life.figure(ms=>{
    const gait=(ms/2100+phase),x=31+Math.sin(gait)*8.8;
    const face=Math.cos(gait)>=0?1:-1;
    walker.setAttribute('transform','translate('+fmt(x)+' '+fmt(-.18*Math.abs(Math.sin(ms/207+phase)))+') scale('+face+' 1)');
  });
  child(room,'path',{d:'M1 -15.5h7.5L4 -.5H.5Zm33.5 0h3L32.8 -.5h-3Z',fill:'#c8f1ec',opacity:.17});
  child(room,'path',{d:'M0 -16H54V0H0ZM15 -15.8V-.15M30.5 -15.8V-.15M44 -15.8V-.15',
    fill:'none',stroke:'#426279','stroke-width':.78});
  child(room,'path',{d:'M0 -.6H54',stroke:'#e2ebdb','stroke-width':.65});
}

function meshCradle(p,face,level){
  const at=face.local,phase=(p.elapsedMs||0)/9000+level*.9;
  const v=.15+(.5+.5*Math.sin(phase))*.46;
  const l=.34,r=.65;
  p.strokes([[at(l,1),at(l,v)],[at(r,1),at(r,v)]],'#899b9d');
  p.face([at(l-.035,v-.045),at(r+.035,v-.045),at(r+.035,v+.055),at(l-.035,v+.055)],'#c89252');
  p.strokes([[at(l-.035,v+.1),at(r+.035,v+.1)],[at(.43,v),at(.43,v+.15)],[at(.58,v),at(.58,v+.13)]],'#f4ce92');
}

function cradle(p,life,at,level,wall){
  const twist=level*.93+wall.edge*.281;
  const left=at(.68,.967),right=at(.32,.967);
  const xScale=Math.min(p.k*1.15,Math.max(.35,wall.span*.34/11));
  const vertical=Math.max(.31,Math.min(p.k*1.12,xScale*1.4));
  const assembly=p.element('g',{'data-spire-washer':'','pointer-events':'none'});
  child(assembly,'path',{d:path([left,right]),fill:'none',stroke:'#c2d1cd','stroke-width':Math.max(.55,p.pen)});
  const cables=child(assembly,'path',{fill:'none',stroke:'#e1d6b2','stroke-width':Math.max(.41,Math.min(1.05,.32*p.k)),'stroke-opacity':.88});
  const cab=child(assembly,'g',{'data-spire-cradle':''});
  child(cab,'path',{d:'M-5.1 -1.7L4.9 -1.7 5.3 .5 4.6 1.15H-4.9L-5.45 .5Z',fill:'#84634d',stroke:'#273d4c','stroke-width':.35});
  child(cab,'path',{d:'M-5.1 -.6H5.05V.45H-5.1Z',fill:'#ffbf69'});
  child(cab,'path',{d:'M-4.4 -.59l1.4 1M-2.4 -.59l1.4 1M2 -.59l1.4 1',stroke:'#835d4c','stroke-width':.4});
  const arms=[];
  for(const [x,coat] of [[-2.15,'#58c5c6'],[1.9,'#e2945b']]){
    const worker=child(cab,'g',{transform:'translate('+x+' 0)'});
    child(worker,'path',{d:'M-.72 -5.8q.6-.59 1.32-.1l.5 2.6-.15 1.46H.22l-.2-1.35-.31 1.35h-.78l.02-1.65Z',fill:coat,stroke:'#354c57','stroke-width':.22});
    child(worker,'circle',{cx:0,cy:-6.45,r:.71,fill:'#d9af8a'});
    child(worker,'path',{d:'M-.88 -6.53q.13-1.05.91-1.05.67 0 .76.92l.31.22H-.92Z',fill:'#ffdf9a'});
    child(worker,'path',{d:'M-.52 -5.28l.96 1.36M.48 -5.32l-.91 1.4',stroke:'#f7d282','stroke-width':.28});
    const arm=child(worker,'g');
    child(arm,'path',{d:'M.25 -5.12l.92.48 1-1.4M1.95 -6.08l.48-.94m-.4-.26.89.46',fill:'none',stroke:'#c7d9d3','stroke-width':.36,'stroke-linecap':'round'});
    arms.push(arm);
  }
  child(cab,'path',{d:'M-5.05 -.47V-2.95H5V-.47M-1.42 -2.95v2.48M2.47 -2.95v2.48',fill:'none',stroke:'#d5d8bb','stroke-width':.39});
  life.figure(ms=>{
    // Platform hangs level from two fixed davits. Only the rope endpoints move.
    const v=.15+(.5+.5*Math.sin(ms/8950+twist))*.47;
    const center=at(.5,v),hw=xScale*4.82;
    const xy=[center[0],center[1]],l=[xy[0]-hw,xy[1]-vertical*2.75],r=[xy[0]+hw,xy[1]-vertical*2.75];
    cab.setAttribute('transform','translate('+xy.map(fmt).join(' ')+') scale('+fmt(xScale)+' '+fmt(vertical)+')');
    cables.setAttribute('d',path([left,l])+path([right,r]));
    for(let i=0;i<arms.length;i++)arms[i].setAttribute('transform','rotate('+fmt(Math.sin(ms/(470+i*120)+i+twist)*15)+' .25 -5.12)');
  });
}

function meshFacade(p,wall,level){
  // Representative floors and glazed bays are real world-space quads in the
  // orbit mesh. The beauty pass can draw thousands of panes as batched paths.
  const at=wall.local;
  if(wall.length<5)return;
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
  if(serviceBays.has(level+'/'+wall.edge))meshCradle(p,wall,level);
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
  if(p.detail===2&&occupied&&span>=12&&height>=9)occupiedRoom(p,life,at,level,edge,.13,.86);
  if(rank===0&&[1,5,8,11].includes(level)){
    const deck=[at(.045,.805),at(.962,.805)];
    hLine(p,[deck],'#253d4a',2.45,.95);
    hLine(p,[deck],amber,1.14,.86,{'data-neo-lamp':'spire','data-neo-tier':Math.floor(level/4)});
  }
  if(p.detail===2&&serviceBays.has(level+'/'+edge)&&span>8&&height>7)cradle(p,life,at,level,wall);
}
