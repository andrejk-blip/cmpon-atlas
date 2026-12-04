import {material as M, cutPlan, ovalPlan} from '../neoseoul-geometry.js?v=sky1';

export const MONITORING_ID = 'fBhfaE9uBFu2pBp2ui5f-35';
export const MONITORING_HEIGHT = 75;
// Equipment positions in metres of model space on the 120 × 60 source occurrence.
// The expedition uses the very same sockets and pad as the building drawing.
export const surveySockets = [[81,21,26.2],[32,29,21.2]];
export const surveyPad = [96,45,7.8];
const led = '#91f6db', brass = '#efb86a', enamel = '#e0ded0';
const housing = ['#566c76','#384d58','#253448','#79919b'];
const gasket = ['#2b424d','#243845','#172737','#637b80'];
const labGlass = ['#5b9294','#326e78','#1f465b','#81acac'];
const dark = '#1c303c';
const ns = 'http://www.w3.org/2000/svg';
const instruments = new WeakMap();
const unit = ([x,y,z=0]) => [x/120,y/60,z];
const oval = (x,y,rx,ry,steps=12) => ovalPlan(x/120,y/60,rx/120,ry/60,steps);
const cut = (x0,y0,x1,y1,r=.15) => cutPlan(x0/120,y0/60,x1/120,y1/60,r);
const face = (p,points,color,edge,width=.6) => p.face(points.map(unit),color,edge,width);
const line = (p,points,color,width=.9,opacity=1) => p.line(points.map(unit),color,width,opacity);
const strokes = (p,parts,color,width=.85,opacity=1) => p.strokes(parts.map(part=>part.map(unit)),color,width,opacity);
const box = (p,x0,y0,x1,y1,z0,z1,m,style) => p.box(x0/120,y0/60,x1/120,y1/60,z0,z1,m,style);
const disk = (p,x,y,rx,ry,z0,z1,m,style,steps=12) => p.solid(oval(x,y,rx,ry,p.detail?steps:Math.min(6,steps)),z0,z1,m,style);

function base(p){
  p.pavement();
  p.solid(cut(4,4,116,56,.095),3.85,5.25,gasket,{rim:'#769291'});
  for(const x of [13,106]){
    const gratings=[];
    for(let i=0;i<5;i++)gratings.push([[x+i*1.7,9,5.35],[x+i*1.7,13,5.35]]);
    if(p.detail)strokes(p,gratings,'#8fa2a2',.58);
  }
  const lanes=[[[11,50,5.36],[29,50,5.36],[38,44,5.36],[73,44,5.36]],
    [[38,48,5.36],[74,48,5.36],[83,51,5.36]]];
  strokes(p,lanes,'#ad945f',.68);
  // The actual take-off disc sits in an open corner, clear of the scanner dishes.
  const [x,y,z]=surveyPad;
  disk(p,x,y,12,9,5.28,z-.7,M.zinc,{rim:'#b1c7bb'});
  disk(p,x,y,10.6,7.7,z-.7,z,gasket,{rim:brass});
  const loops=[];
  for(const offset of [0,Math.PI]){
    const arc=[];for(let i=0;i<=7;i++){const a=offset+.19+i*.25;arc.push([x+8.1*Math.cos(a),y+5.25*Math.sin(a),z+.08]);}loops.push(arc);
  }
  strokes(p,loops,led,1);
  strokes(p,[[[x-2.2,y-2.4,z+.11],[x-2.2,y+2.4,z+.11]],[[x+2.2,y-2.4,z+.11],[x+2.2,y+2.4,z+.11]],[[x-2.1,y,z+.11],[x+2.1,y,z+.11]]],enamel,.83);
}

function gallery(p){
  p.solid(cut(33,8,79,43,.16),5.24,10.6,M.zinc);
  p.solid(cut(35,10,78,42,.16),10.6,21.8,labGlass,{bands:1,fins:9,finsColor:'#adc4be'});
  p.solid(cut(32,8,80,43,.16),21.8,24.5,housing,{strip:led});
  disk(p,55,25,11.4,10.2,24.6,27.5,M.zinc);
  disk(p,55,25,9.3,8.1,27.5,30.8,M.copper,{rim:'#e0bd88'});
  disk(p,55,25,7.4,6.6,30.8,36.4,gasket,{strip:'#70b6ba'});
  disk(p,55,25,9.1,7.9,36.4,38.2,M.zinc);
  // Maintenance plant on the roof is below the reflector and its moving clearance.
  if(p.detail)for(const [x,y] of [[39.5,31],[71.5,32.2]]){
    box(p,x-3.1,y-2.7,x+3.1,y+2.7,24.56,26.15,housing);
    disk(p,x,y,2.25,2.1,26.17,26.62,gasket,{rim:'#8eaaa8'},8);
    if(p.detail){const fan=[];for(let i=0;i<5;i++){const a=i*Math.PI*.4;fan.push([[x,y,26.65],[x+1.6*Math.cos(a+.4),y+1.6*Math.sin(a+.4),26.65]]);}strokes(p,fan,'#9fb5a9',.61);}
  }
  if(p.detail){
    // The operator consoles and illuminated displays sit behind the front glazing.
    const y=42.08;
    if(p.realtime||p.co>0)for(let i=0;i<5;i++){
      const x=42+i*6.2;
      face(p,[[x,y,13.7],[x+3.9,y,13.7],[x+3.9,y,17.1],[x,y,17.1]],'#214852');
      line(p,[[x+.5,y+.04,15.2],[x+1.3,y+.04,15.2],[x+1.7,y+.04,16.0],[x+2.3,y+.04,14.7],[x+3.2,y+.04,15.4]],i%2?brass:led,.57);
    }
    for(const z of [11.4,20.8])line(p,[[33.9,34,z],[40.6,42.15,z],[70.7,42.15,z],[78.2,35.6,z]],'#bba982',.84);
    const strips=[];for(let i=0;i<7;i++)strips.push([[40+i*4.4,40.5,24.56],[41.4+i*4.4,40.5,24.56]]);strokes(p,strips,brass,1);
  }
}

// A pan-and-tilt CCTV camera, including a mounting elbow, rain hood and recessed lens.
function cameraHead(p,x,y,z,azimuth){
  const c=Math.cos(azimuth),s=Math.sin(azimuth);
  const at=(d,t,h)=>[x+c*d-s*t,y+s*d+c*t,z+h];
  const footprint=(d0,t0,d1,t1)=>[[d0,t0],[d1,t0],[d1,t1],[d0,t1]].map(([d,t])=>unit(at(d,t,0)).slice(0,2));
  disk(p,x,y,2.1,2.1,5.25,z-7.6,M.alloy,{},8);
  const arm=[at(0,0,-6.8),at(.3,0,-4),at(4.4,0,-2.8),at(4.4,0,.4)];
  line(p,arm,'#344654',2.55);line(p,arm,brass,1.05);
  p.solid(footprint(-.3,-2.4,8.2,2.4),z,z+4.4,M.ceramic);
  p.solid(footprint(-.9,-2.85,9.35,2.85),z+4.4,z+5.35,housing,{rim:'#cfd6c7'});
  const window=(d,half,low,high)=>[at(d,-half,low),at(d,half,low),at(d,half,high),at(d,-half,high)];
  if(p.realtime||c*p.si+s*p.co>-.08){
    face(p,window(8.35,2.13,.37,4.14),'#18313f',brass,.55);
    const lens=[];for(let i=0;i<10;i++){const a=i*Math.PI/5;lens.push(at(8.46,1.37*Math.cos(a),2.35+1.35*Math.sin(a)));}
    face(p,lens,'#368f96','#aaf5db',.72);
  }
  if(p.detail){
    const vent=[];for(const d of [1.1,2.3,3.5])vent.push([at(d,-1.7,5.41),at(d+.35,1.7,5.41)]);
    strokes(p,vent,'#8da5a2',.64);
    const side=(-s*p.si+c*p.co)>0?2.45:-2.45;
    line(p,[at(1.1,side,2.4),at(3.2,side,2.4)],brass,1.05);
    p.circle(unit(at(5.7,side,2.5)),Math.min(1.8,Math.max(.43,p.k*.48)),led);
  }
}

function portals(p){
  const portals=[52.5,42.5].sort((a,b)=>(a-b)*p.co);
  for(const y of portals){
    for(const x of [8.8,24.5]){
      box(p,x-.9,y-1.6,x+1.1,y+1.6,5.3,17.3,housing);
      line(p,[[x+.12,y+(p.co>0?1.68:-1.68),6.4],[x+.12,y+(p.co>0?1.68:-1.68),16.7]],led,1.22);
    }
    box(p,7.4,y-2.0,26.1,y+2.0,16.9,19.5,M.alloy,{strip:'#9ee6d7'});
    box(p,13,y-2.21,21.5,y+2.2,18.1,20.1,gasket);
    line(p,[[15,y+(p.co>0?2.22:-2.22),19.15],[19.9,y+(p.co>0?2.22:-2.22),19.15]],brass,1.25);
  }
  if(p.detail){
    const grating=[];for(let i=0;i<5;i++)grating.push([[10.6,43.8+i*1.6,5.42],[22.5,43.8+i*1.6,5.42]]);
    strokes(p,grating,'#83aaaa',.66);
  }
}

function socket(p,which){
  const [x,y,z]=surveySockets[which];
  if(!p.detail){
    disk(p,x,y,5.6,5.6,5.2,z-2,housing);disk(p,x,y,4.7,4.7,z-2,z,gasket,{rim:brass});return;
  }
  disk(p,x,y,6,6,5.2,z-6.1,housing,{bands:3,fins:5});
  disk(p,x,y,6.6,6.6,z-6.1,z-3.1,M.alloy);
  disk(p,x,y,5.5,5.5,z-3.1,z-1.45,M.copper);
  disk(p,x,y,4.1,4.1,z-1.45,z,gasket,{rim:led});
  if(p.detail){
    for(const a of [0,2.1,4.2]){const xx=x+4.8*Math.cos(a),yy=y+4.8*Math.sin(a);p.circle(unit([xx,yy,z-.5]),Math.max(.32,Math.min(1.25,p.k*.48)),brass);}
  }
}

function gauges(p){
  const y=49.5;
  p.solid(cut(58,46.6,80,51,.1),5.3,10.8,gasket);
  // The console is slanted so the dials remain legible both from the front and from above.
  const board=(x,up)=>[x,y-up*.34,11.2+up];
  face(p,[board(57.5,0),board(80.7,0),board(80.7,8.5),board(57.5,8.5)],'#365361','#9da99c',.85);
  for(const [i,x] of [63.6,74.55].entries()){
    const dial=[];for(let j=0;j<14;j++){const a=j*Math.PI/7;dial.push(board(x+3.45*Math.cos(a),4.6+3.22*Math.sin(a)));}
    face(p,dial,'#e1debb','#becbc3',.64);
    const notches=[];for(let j=0;j<5;j++){const a=.25+j*.66;notches.push([board(x+2.25*Math.cos(a),4.63+2.07*Math.sin(a)),board(x+2.81*Math.cos(a),4.63+2.59*Math.sin(a))]);}
    const needle=i===0?[x+1.4,6.5]:[x-1.8,6.4];
    if(p.detail)strokes(p,notches,'#475761',.55);
    line(p,[board(x,4.15),board(...needle)],'#a74c32',1.22);
  }
}

function observatory(p){
  const yaw=1.17,c=Math.cos(yaw),s=Math.sin(yaw),elevation=.63,ce=Math.cos(elevation),se=Math.sin(elevation);
  const at=(d,t,v)=>[55+ce*c*d-s*t-se*c*v,25+ce*s*d+c*t-se*s*v,52+se*d+ce*v];
  const ring=(r,i,count,extra=0)=>{const a=i/count*Math.PI*2;return at(7.7*r*r+extra,15.2*r*Math.cos(a),15.2*r*Math.sin(a));};
  // The yoke, trunnions and inspection deck mechanically support the reflector.
  for(const side of [-1,1]){
    const yy=25+c*side*10,xx=55-s*side*10;
    p.solid(cut(xx-2.7,yy-3.1,xx+2.7,yy+3.1,.12),37,49,M.alloy);
    const pivot=at(-.5,side*10,0);
    line(p,[[xx,yy,43],pivot],brass,2.2);
    disk(p,xx,yy,2.6,2.6,49,50.4,M.copper,{},8);
  }
  // A continuous saddle bridges the two trunnions underneath the reflector.
  const truss=(t,d,z)=>[55-s*t+c*d,25+c*t+s*d,z];
  const cross=[truss(-11,-1.7,48),truss(11,-1.7,48),truss(11,1.7,48),truss(-11,1.7,48)];
  p.solid(cross.map(v=>unit(v).slice(0,2)),46.9,50.7,housing);
  disk(p,55,25,3.8,3.8,49.4,53.0,M.alloy,{},10);
  const count=p.detail>1?18:p.detail?14:8;
  const front=c*p.si+s*p.co>-.68,facet=[];
  const backing=['#637b83','#7b9599','#9eb1a6','#647e88'];
  const tiles=['#407685','#558c92','#65999a','#4b8390','#79a6a0','#487d89'];
  for(let i=0;i<count;i++){
    const a=ring(1,i,count),b=ring(1,i+1,count);
    if(p.detail||!front)facet.push({points:[at(-3.2,0,0),ring(1,i,count,-1.2),ring(1,i+1,count,-1.2)],fill:backing[i%4]});
    if(p.realtime||front){
      if(p.detail){
        facet.push({points:[ring(.47,i,count),ring(.47,i+1,count),b,a],fill:tiles[i%6]});
        facet.push({points:[at(.35,0,0),ring(.47,i+1,count),ring(.47,i,count)],fill:tiles[(i+2)%6]});
      }else facet.push({points:[at(.35,0,0),b,a],fill:tiles[i%6]});
    }
  }
  // Sort facets in view depth; the same facet vertices feed the depth-tested orbit mesh.
  const depth=points=>points.reduce((d,q)=>d+q[0]*p.si+q[1]*p.co+q[2]*.75,0)/points.length;
  facet.sort((a,b)=>depth(a.points)-depth(b.points));
  for(const part of facet)face(p,part.points,part.fill);
  const rim=Array.from({length:count+1},(_,i)=>ring(1,i,count));
  line(p,rim,'#354e55',2.55);line(p,rim,'#ddd8b9',1.45);
  if(front||p.realtime){
    line(p,Array.from({length:count+1},(_,i)=>ring(.84,i,count,.25)),'#9ee3d6',.81);
    line(p,Array.from({length:count+1},(_,i)=>ring(.48,i,count,.18)),'#b3c9b9',.68);
    face(p,Array.from({length:count},(_,i)=>ring(.19,i,count,.24)),'#386674','#8baea8',.54);
    if(p.detail){const ribs=[];for(let j=0;j<count;j+=2)ribs.push([ring(.49,j,count,.2),ring(.81,j,count,.22),ring(.97,j,count,.18)]);strokes(p,ribs,'#749e9e',.58);}

    for(const i of [1,Math.floor(count*.39),Math.floor(count*.73)]){
      const a=ring(.88,i,count,.15),b=at(12.7,0,0);line(p,[a,b],'#314b59',1.6);line(p,[a,b],enamel,.72);
    }
    line(p,[at(10.3,0,0),at(14.5,0,0)],brass,2.35);
    const eye=[];for(let i=0;i<10;i++){const a=i*Math.PI/5;eye.push(at(14.55,1.8*Math.cos(a),1.8*Math.sin(a)));}
    face(p,eye,'#a6f5dc','#325a66',.68);
  }
}

const radarMast=[97,13];
function masts(p){
  const [x,y]=radarMast;
  disk(p,x,y,6,5.6,5.25,8.5,M.zinc);
  disk(p,x,y,3.8,3.8,8.5,27.8,housing,{bands:3});
  disk(p,x,y,4.5,4.5,27.8,30.5,M.alloy);
  disk(p,x,y,2.8,2.8,30.5,34.4,M.copper);
  disk(p,x,y,4.1,4.1,34.4,36.15,gasket,{rim:led});
  // Graduated telescoping measuring rod beside the main reflector.
  const xx=42,yy=15;
  disk(p,xx,yy,1.8,1.8,24.5,56.2,M.zinc,{},8);
  line(p,[[xx,yy,55.8],[xx,yy,72.9]],'#b2c3bd',1.55);
  line(p,[[xx-2.8,yy,65.8],[xx+2.8,yy,65.8]],brass,1.12);
  if(p.detail)for(let i=0;i<4;i++)line(p,[[xx,yy,55.2+i*3],[xx+1.3,yy,55.2+i*3]],'#759f9f',.7);
  p.circle(unit([xx,yy,73.6]),Math.max(.7,Math.min(p.k*1.14,3.2)),brass,'#7b694f',.5);
}

// The rotor is also projected directly during a live orbit, when the static SVG buildings
// are hidden. The album/thumbnail renderer can use its default physical pose on its own.
function rotorPose(time){
  const angle=-.06+.93*Math.sin(time/2460),c=Math.cos(angle),s=Math.sin(angle);
  const [x,y]=radarMast;
  const q=(t,d,z)=>[x+t*c-d*s,y+t*s+d*c,z];
  const arc=[q(-8,-.4,37.5),q(-9,-.4,43.2),q(-5,-.4,46.2),q(4,-.4,46.2),q(9,-.4,43.3),q(8,-.4,37.8),q(4,-.4,38.9),q(-3.8,-.4,38.9)];
  const ribs=[];
  for(let j=0;j<6;j++){const v=-6.7+j*2.7;ribs.push([q(v,.9,39.6),q(v,.9,44.2)]);}
  return [
    [arc.map(([x,y,z])=>[x+s*2.35,y-c*2.35,z-.55]),'#293f4b','#627b86',.85],
    ...arc.map((v,i)=>{const a=arc[(i+1)%arc.length];return [[v,a,[a[0]+s*2.35,a[1]-c*2.35,a[2]-.55],[v[0]+s*2.35,v[1]-c*2.35,v[2]-.55]],i<4?'#9eb1ae':'#3e5a65','#728e91',.52];}),
    [arc,'#6b9299','#ced3be',1],
    [[q(-8.1,.5,42.7),q(-4.65,.5,45.05),q(4,.5,45.05),q(8.05,.5,42.6)],null,brass,1.12],
    ...ribs.map(points=>[points,null,'#a3d8cd',.75]),
    [[q(0,0,38.0),q(0,4.8,43.0),q(0,6.1,43.5)],null,enamel,1.0]
  ];
}
const pathData=(points,closed)=>'M'+points.map(q=>q.map(v=>v.toFixed(2)).join(',')).join('L')+(closed?'Z':'');
export function bindSurveyRotor(parent,pen=.8){
  const paths=rotorPose(0).map(([,fill,stroke,width])=>{
    const el=document.createElementNS(ns,'path');el.setAttribute('fill',fill||'none');el.setAttribute('stroke',stroke);el.setAttribute('stroke-width',pen*width);
    el.setAttribute('stroke-linecap','round');el.setAttribute('stroke-linejoin','round');parent.append(el);return el;
  });
  return (time,project)=>{
    const facets=rotorPose(time);
    for(let i=0;i<facets.length;i++)paths[i].setAttribute('d',pathData(facets[i][0].map(project),!!facets[i][1]));
  };
}
function scanner(p){
  if(p.realtime)return; // The movable head is projected on the live equipment layer during orbit.
  const g=p.element('g',{'data-survey-rotor':'','aria-hidden':'true','pointer-events':'none'});
  const draw=bindSurveyRotor(g,p.pen);
  const paint=time=>draw(time,q=>p.point(unit(q)));
  paint(p.elapsedMs||0);instruments.set(g,paint);
}
export function mountedSurveyRotors(buildings){
  return Array.from(buildings?.querySelectorAll('[data-survey-rotor]')||[],el=>instruments.get(el)).filter(Boolean);
}
export function drawMonitoringHub(p,top=MONITORING_HEIGHT){
  base(p);
  p.layer([
    [55/120,25/60,()=>{gallery(p);observatory(p);}],
    [97/120,13/60,()=>{masts(p);scanner(p);}],
    [16/120,47/60,()=>portals(p)],
    [69/120,49/60,()=>gauges(p)],
    ...surveySockets.map(([x,y],i)=>[x/120,y/60,()=>socket(p,i)]),
    [12/120,18/60,()=>cameraHead(p,12.5,18.3,21.5,1.12)],
    [107/120,26/60,()=>cameraHead(p,107,26,22.0,-.55)],
    [36/120,47/60,()=>{if(p.detail)cameraHead(p,36,47,19.5,2.00);}]
  ]);
}
