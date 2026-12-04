import {cutPlan,material as M,ovalPlan} from '../neoseoul-geometry.js?v=cutaway1';

export const ASSISTANT_ID='aaBTQh9b62-51BmfhF7l-3';
export const ASSISTANT_HEIGHT=82;

const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>scale(a,1/(Math.hypot(...a)||1));
const avg=points=>scale(points.reduce(add,[0,0,0]),1/points.length);
const lerp=(a,b,t)=>add(a,scale(sub(b,a),t));
const ring=[[-.48,1],[.48,1],[.85,.65],[1,.15],[.91,-.6],[.51,-.96],[-.51,-.96],[-.91,-.6],[-1,.15],[-.85,.65]];
const body='#2b86d5',brow='#5daae4',edge='#60c5f3';
const amber='#ffd190',ivory='#efffff',teal='#71dcd6';
const lamp=unit([-.47,.53,.74]);
const shaded=new Map();
function shade(hex,normal){
  const level=Math.round((.80+.35*dot(lamp,normal))*16)/16,key=hex+level;
  if(!shaded.has(key))shaded.set(key,'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*level)).toString(16).padStart(2,'0')).join(''));
  return shaded.get(key);
}

function geometry(detail){
  const faces=[];
  function polygon(points,color,opts={}){
    const center=avg(points);
    let normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    if(opts.inside&&dot(normal,sub(center,opts.inside))<0)normal=scale(normal,-1);
    faces.push({points,normal,center:opts.order||center,bias:opts.bias||0,
      color:opts.lit?color:shade(color,normal),rig:opts.rig||'',role:opts.role||'',panel:opts.panel});
  }
  function shell(rows,color,rig=''){
    const inside=avg(rows.flat());
    for(let i=1;i<rows.length;i++){
      const lo=rows[i-1],hi=rows[i];
      for(let j=0;j<lo.length;j++){
        const next=(j+1)%lo.length;
        polygon([lo[j],lo[next],hi[next],hi[j]],color,{inside,rig});
      }
    }
    polygon(rows[0],color,{inside,rig});polygon(rows.at(-1),color,{inside,rig});
  }
  const loft=(levels,color,rig='')=>shell(levels.map(([x,y,z,rx,ry])=>ring.map(([a,b])=>[x+a*rx,y+b*ry,z])),color,rig);
  function member(a,b,r0,r1,color,rig='',facets=8){
    const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[2])<.85?[0,0,1]:[0,1,0])),v=cross(axis,u);
    shell([[0,r0*.75],[.12,r0],[.78,r1*1.12],[1,r1]].map(([t,r])=>{
      const c=lerp(a,b,t);
      return Array.from({length:facets},(_,i)=>{const theta=2*Math.PI*i/facets;return add(c,add(scale(u,r*Math.cos(theta)),scale(v,r*Math.sin(theta))));});
    }),color,rig);
  }
  function band(a,b,r,color,rig=''){
    const d=scale(unit(sub(b,a)),.43),c=lerp(a,b,.72);
    member(sub(c,d),add(c,d),r,r,color,rig);
  }
  // Standing pose. The feet have different bearings and the left knee supports the torso.
  for(const s of [-1,1]){
    const x=s*5,heel=[x+s*1.1,s<0?2.9:-1.1,10.3],knee=[x+s*.2,s<0?4.7:-.6,26.8],hip=[s*4.15,0,42.2];
    loft([[heel[0],heel[1]+1.2,6.35,2.95,5],[heel[0],heel[1]+2.1,8.15,2.8,5.25],[heel[0],heel[1],11.4,2.1,2.9]],'#2368a9');
    member(heel,knee,2.25,2.85,body);
    member(knee,hip,3.0,4.35,'#317ccc');
    const patella=add(knee,[0,1.35,0]);
    loft([[patella[0],patella[1],25,2.4,2.1],[patella[0],patella[1]+.65,27.5,2.7,2.2],[patella[0],patella[1],29.4,2.2,1.9]],'#4b9bd7');
    if(detail){band(heel,knee,2.95,'#397fb0');band(knee,hip,3.98,'#3486bd');}
  }
  loft([[0,0,40,5,3.8],[0,-.1,42.8,7.15,4.6],[0,0,46.6,6.75,4.55],[0,0,48.5,5.9,3.85]],'#265eaa');
  loft([[0,0,47.3,5.65,3.6],[0,0,50.4,6.3,4.15],[0,0,55.8,8.85,4.9],[0,-.3,60.9,10.55,5.05],[0,-.65,63.8,8.0,4.25],[0,-.2,65.35,4.1,3.0]],body);
  loft([[0,0,64.2,3.2,3.1],[0,0,67.1,2.75,2.65],[0,.1,69.2,3.4,3.1]],'#3374b8');
  function glyph(coords,color,rig='',role='',bias=.28){
    if(cross(sub(coords[1],coords[0]),sub(coords[2],coords[0]))[1]<0)coords.reverse();
    polygon(coords,color,{rig,role,lit:true,bias});
  }
  if(detail){
    for(const s of [-1,1]){
      glyph([[s*.6,5.1,59.7],[s*7.6,3.65,60.9],[s*7.35,3.77,60.25],[s*.75,5.13,59.12]],edge);
      for(const z of [50.3,52.4,54.45]){
        const y=4.2+(z-50)*.135;
        const vertices=[[s*.7,y+.28,z],[s*4.8,y+.05,z+.9],[s*4.62,y+.2,z+.49],[s*.6,y+.37,z-.35]];
        if(s<0)vertices.reverse();
        glyph(vertices,'#61a0d4');
      }
    }
  }
  // A small embedded compass in the sternum, with an independent white enamel centre.
  glyph([[0,5.36,60.1],[1.35,5.39,58.4],[0,5.39,57.1],[-1.35,5.39,58.4]].reverse(),'#67d5f9');
  glyph([[-.45,5.45,58.45],[0,5.45,57.88],[.50,5.45,58.45],[0,5.45,59.12]].reverse(),ivory,'','core',.4);

  const elbow=[14.1,1.8,50.9],wrist=[19.6,6.6,55.4],leftElbow=[-12.1,.2,48.0],leftWrist=[-11.45,4.2,37.2];
  for(const [shoulder,mid,end,side] of [[[9.1,-.3,60.5],elbow,wrist,1],[[-9.15,-.65,60.5],leftElbow,leftWrist,-1]]){
    const rig=side>0?'hand':'';
    member(shoulder,mid,3.8,2.6,body);
    const [x,y,z]=shoulder;
    loft([[x,y,z-3,3.1,3.3],[x,y,z+.7,4.0,3.9],[x,y,z+2.7,3.0,3.0]],'#3c90d2');
    member(mid,end,2.65,1.6,'#398fce',rig);
    if(detail)band(mid,end,2.25,'#68bde4',rig);
  }
  const hand='hand';
  member(wrist,[21,8.7,56.9],1.6,1.75,'#448fca',hand);
  loft([[21,8.75,56.3,1.86,1.65],[21.4,9.3,57.4,2.25,1.48],[21.7,9.4,58.5,2.0,1.0]],'#59a9e3',hand);
  for(let i=0;i<4;i++){
    const x=19.95+i*1.02,base=[x,9.5,58.05],tip=[x+.95+i*.1,10.7,60.7-Math.abs(i-1)*.52];
    member(base,tip,.45,.29,'#71b9e8',hand,5);
  }
  member([19.75,9.85,56.8],[18.65,11.3,58.6],.56,.36,'#71b9e8',hand,5);
  loft([[-11.46,4.5,34.4,1.65,1.32],[-11.45,4.5,36.3,2.13,1.65],[-11.45,4.2,38.2,1.55,1.35]],'#4995d6');
  if(detail)for(let i=0;i<4;i++)member([-12.9+i*.85,4.45,35],[-12.7+i*.82,5.0,32.15+Math.abs(i-1.3)*.52],.44,.32,brow,'',5);

  // The head is a continuous sculpted volume. Eyes, nose and lips sit on its forward planes.
  const head='head';
  loft([[0,1.15,66.55,2.0,2.0],[0,.75,68.25,3.38,3.48],[0,.38,70.8,4.17,4.1],[0,.28,73.4,4.75,4.36],[0,-.02,75.8,4.71,4.03],[0,-.35,78.1,4.18,3.67],[0,-.5,79.8,2.82,2.54],[0,-.52,80.45,1.05,1.1]],'#468fd6',head);
  for(const s of [-1,1]){
    const eye=(pts,color,role,bias)=>{
      const poly=pts.map(([x,y,z])=>[x*s,y,z]);
      if(s>0)poly.reverse();
      glyph(poly,color,head,role,bias);
    };
    eye([[.44,4.76,73.31],[1.31,4.76,73.86],[2.65,4.44,73.82],[3.38,4.16,73.62],[2.57,4.54,72.96],[1.37,4.78,72.88]],'#2765a0','',.36);
    eye([[.68,4.87,73.32],[1.47,4.90,73.61],[2.76,4.51,73.56],[3.09,4.40,73.52],[2.33,4.72,73.20],[1.42,4.93,73.12]],ivory,'white-eye',.65);
    eye([[.75,4.69,74.18],[1.9,4.69,74.62],[3.35,4.13,74.4],[2.66,4.45,74.34],[1.28,4.75,74.05]],'#8ac6ef','',.32);
    loft([[s*4.42,-.22,71.25, .6,1.05],[s*4.55,-.4,72.9,.63,1.3],[s*4.5,-.4,74.23,.52,1.04]],'#4083bd',head);
  }
  const nose=[0,5.66,71.5],bridge=[0,4.76,74.04];
  polygon([[-.65,4.65,71.6],nose,bridge],brow,{rig:head,inside:[0,0,72],bias:.58});
  polygon([bridge,nose,[.65,4.65,71.6]],'#418dcb',{rig:head,inside:[0,0,72],bias:.58});
  glyph([[-1.11,4.62,70.04],[0,4.75,70.14],[1.11,4.62,70.04],[.52,4.75,69.85],[-.52,4.75,69.85]].reverse(),'#255482',head,'',.49);
  if(detail)glyph([[-.65,4.71,69.67],[0,4.78,69.53],[.7,4.69,69.66],[0,4.73,69.4]].reverse(),brow,head,'',.53);

  for(const side of [-1,1])board(side);
  function board(side){
    const axis=[.92,side*-.392,0],front=[-axis[1],axis[0],0],center=[side*21.4,-12.5,0];
    const pt=(t,d,z)=>add(center,add(scale(axis,t),add(scale(front,d),[0,0,z])));
    function block(t0,t1,z0,z1,thickness,color,d=0,panel=false){
      const base=[pt(t0,d-thickness,z0),pt(t1,d-thickness,z0),pt(t1,d,z0),pt(t0,d,z0)];
      const cap=base.map(q=>[q[0],q[1],z1]),index=faces.length;
      shell([base,cap],color);
      if(panel){faces[index+2].panel=side;faces[index+2].role='display-face';faces[index].panel=-side*2;faces[index].role='display-face';}
    }
    block(-5.4,5.4,3.8,5.9,5.1,'#506c80');
    block(-2.25,2.25,5.9,16.3,2.9,'#516c80');
    block(-11.4,11.4,14.7,36.9,2.7,'#40586e',0,true);
    if(detail){
      const anchor=pt(0,-2.72,25.8);
      for(let j=0;j<7;j++){
        const lo=-7.65+j*2.35;
        const vent=[pt(lo,-2.77,20.2),pt(lo+.65,-2.77,20.2),pt(lo+.65,-2.77,25),pt(lo,-2.77,25)];
        polygon(vent,'#283f50',{order:anchor,panel:-side*2,lit:true,bias:.25});
      }
    }
    const anchor=pt(0,.01,25.8);
    const strip=(a,b,c,d,ink,role='')=>{
      const corners=[pt(a,.11,b),pt(c,.11,b),pt(c,.11,d),pt(a,.11,d)].reverse();
      polygon(corners,ink,{order:anchor,bias:.28,lit:true,role,panel:side});
    };
    strip(-10.65,15.55,10.65,35.88,'#102e43');
    if(!detail){strip(-9.45,32.4,4.1,33.65,side<0?amber:teal);return;}
    strip(-9.75,34.15,-2.4,34.7,side<0?amber:teal);
    for(let i=0;i<3;i++)strip(6.7+i,34.0,7.15+i,34.65+i*.28,teal);
    const ink=side<0?'#dfbd8e':'#8accdc';
    if(side<0){
      const digits=['111101101101111','010110010010111','111001111100111','111001111001111'];
      for(let row=0;row<3;row++){
        const y=29.3-row*5.0;
        strip(-9.6,y-2.85,9.6,y-2.68,'#356073');
        for(let digit=0;digit<2;digit++){
          const bits=digits[digit===0?0:row+1];
          for(let j=0;j<bits.length;j++)if(bits[j]==='1')strip(-9.3+digit*1.95+(j%3)*.48,y+1.5-Math.floor(j/3)*.49,-8.92+digit*1.95+(j%3)*.48,y+1.90-Math.floor(j/3)*.49,amber);
        }
        strip(-4.3,y+.5,1.6+row*.88,y+1.1,'#c7dad7');strip(-4.3,y-.75,-.7+row*.9,y-.43,ink);
        for(let j=0;j<3;j++)strip(6.3+j*1.14,y-.22,6.95+j*1.14,y+.7,j===row?'#fff5cf':'#52717b','readout-'+row);
      }
    }else{
      const stops=[[-8.3,21.2],[-3.4,21.2],[-3.4,25.4],[3.8,25.4],[3.8,29.8],[9,29.8]];
      for(let i=1;i<stops.length;i++){const [x0,z0]=stops[i-1],[x1,z1]=stops[i];strip(x0-.16,z0-.16,x1+.16,z1+.16,teal);}
      for(const [x,z] of stops.filter((_,i)=>[0,2,4,5].includes(i)))strip(x-.58,z-.58,x+.58,z+.58,ivory);
      strip(-9.2,17.4,-4.5,17.83,ink);strip(-3.3,17.4,.4,17.83,ink);
    }
  }
  return faces;
}
const models=new Map();
function motion(ms){
  const seconds=ms/1000;
  const yaw=.105*Math.sin(seconds*.46),lift=.12*Math.sin(seconds*.76-.32);
  return {hy:Math.cos(yaw),hx:Math.sin(yaw),ay:Math.cos(lift),ax:Math.sin(lift),
    row:Math.floor(seconds/2.5)%3};
}
function move(q,rig,pose){
  const [x,y,z]=q;
  if(rig==='head')return [x*pose.hy-y*pose.hx,x*pose.hx+y*pose.hy,z];
  if(rig==='hand'){
    const a=y-1.8,b=z-50.9;
    return [x,1.8+a*pose.ay-b*pose.ax,50.9+a*pose.ax+b*pose.ay];
  }
  return q;
}
export function drawAssistantAndroid(p,top,n){
  const detail=p.orbitMesh||p.detail>0;
  if(!models.has(detail))models.set(detail,geometry(detail));
  const faces=models.get(detail),height=top/ASSISTANT_HEIGHT;
  const local=([x,y,z])=>[.5+x/n.w,.52+y/n.h,z*height];
  p.floorLevel?.(3.91);
  p.solid(cutPlan(.014,.13,.986,.91,.16),0,3.8,M.midnight,{rim:p.selected?'#ffe095':'#78a1ad'});
  p.solid(ovalPlan(.50,.52,.248,.197,14),3.8,5.25,M.steel,{rim:'#83b5c3'});
  p.solid(ovalPlan(.50,.52,.227,.176,14),5.25,6.35,M.glass,{roof:'#294358',rim:'#78d6e5'});
  if(detail){
    const traces=[];
    for(const s of [-1,1]){
      const x=.5+s*.22,end=.5+s*.39;
      traces.push([[x,.59,3.9],[end,.65,3.9],[end,.79,3.9]],[[x,.61,3.9],[end-s*.032,.67,3.9],[end-s*.032,.79,3.9]]);
      for(let j=0;j<4;j++)traces.push([[end-s*.06,.72+j*.017,3.99],[end-s*.044,.72+j*.017,3.99]]);
    }
    p.strokes(traces,'#648d9e',.73);
  }
  const time=p.elapsedMs||0,initial=motion(time);
  if(p.orbitMesh){
    const panels=new Map();
    for(const face of faces){
      const points=face.points.map(q=>local(move(q,face.rig,initial)));
      const base=panels.get(face.panel);
      if(face.role==='display-face')panels.set(face.panel,p.face(points,face.color));
      else if(base&&p.withSurface)p.withSurface(base,()=>p.face(points,face.color));
      else p.face(points,face.color);
    }
    return;
  }
  const base=p.point([.5,.5,0]),up=p.point([.5,.5,1]);
  const sz=Math.max(0,Math.min(1,(base[1]-up[1])/p.k)),sy=Math.sqrt(Math.max(0,1-sz*sz));
  const view=[p.si*sz,p.co*sz,sy];
  const screen=(q,rig,pose)=>p.point(local(move(q,rig,pose)));
  const polygonPoints=(f,pose)=>f.points.map(q=>screen(q,f.rig,pose).map(v=>v.toFixed(2)).join(',')).join(' ');
  // Sort real facets in view depth, including hands against the face and the oblique station displays.
  const order=faces.filter(f=>dot(f.normal,view)>(f.rig?-.13:.0001)).map(f=>({
    f,d:dot(move(f.center,f.rig,initial),view)+f.bias
  })).sort((a,b)=>a.d-b.d);
  const moving=[],readouts=[];
  for(const {f} of order){
    const el=p.element('polygon',{points:polygonPoints(f,initial),fill:f.color,stroke:f.color,
      'stroke-width':.18,'stroke-linejoin':'round','pointer-events':'none'});
    if(f.rig)moving.push({f,el});
    if(f.role==='white-eye')el.setAttribute('data-assistant-eye','luminous');
    if(f.role.startsWith('readout-'))readouts.push({el,row:Number(f.role.slice(-1))});
  }
  if(detail&&p.animate){
    let frame=-1,row=-1;
    p.animate(ms=>{
      const sample=Math.floor(ms/100);
      if(sample===frame)return;
      frame=sample;const pose=motion(ms);
      for(const {f,el} of moving)el.setAttribute('points',polygonPoints(f,pose));
      if(row!==pose.row){
        row=pose.row;
        for(const label of readouts)label.el.setAttribute('fill',label.row===row?'#fff0c0':'#647b84');
      }
    });
  }
}
