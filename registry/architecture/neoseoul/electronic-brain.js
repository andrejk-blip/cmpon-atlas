import {cutPlan,material as M} from '../neoseoul-geometry.js?v=sky1';

// The footprint is the single occurrence of «Аналитика» on the main November sheet.
export const ANALYTICS_ID='TZLa1VwMtRhD4TXfVJar-74';
export const ANALYTICS_HEIGHT=75;

const period=7600;
const answers=[42,42,17,42,73,42,19,42,42,31];
const installed=new WeakMap();
const halfPi=Math.PI/2;
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const length=Math.hypot(...a)||1;return a.map(v=>v/length);};
const shifted=(a,n,d)=>a.map((v,i)=>v+n[i]*d);
const local=([x,y,z])=>[x/120,y/60,z];
const pair=pt=>pt.map(n=>n.toFixed(2)).join(',');

function printCycle(elapsedMs,request){
  const age=Math.max(0,elapsedMs-(request?.at||0));
  const time=age+(request?(request.still?2050:0):2050);
  const index=(request?.index||0)+Math.floor(time/period);
  return {index,number:answers[index%answers.length],phase:time%period};
}
export function brainReading(elapsedMs=0,request){return printCycle(elapsedMs,request).number;}
export function printBrainNumber(elapsedMs=0,previousRequest=null,still=false){
  const index=previousRequest?printCycle(elapsedMs,previousRequest).index+1:0;
  return {at:elapsedMs,index,number:answers[index%answers.length],still};
}

// Ribbons are laid out in surface coordinates (fore–aft, around the lobe).
// Their curled ends and meandering channels are part of the world-space model.
const folds=[
  [[-.88,1.43],[-.81,1.88],[-.60,2.13],[-.42,2.39],[-.23,2.47],[-.13,2.29],[-.21,2.11],[-.41,2.11],[-.5,1.91]],
  [[-.34,2.85],[-.16,2.76],[.08,2.75],[.19,2.50],[.07,2.23],[-.025,2.04],[.09,1.86],[.31,1.93],[.44,2.21],[.38,2.43]],
  [[.39,2.78],[.59,2.57],[.71,2.25],[.81,1.95],[.81,1.60],[.69,1.54],[.58,1.75],[.47,1.78]],
  [[-.91,.65],[-.83,1.00],[-.70,1.20],[-.63,1.54],[-.45,1.65],[-.26,1.59],[-.14,1.43],[-.25,1.25],[-.43,1.32],[-.49,1.17]],
  [[-.14,1.75],[.045,1.54],[.14,1.28],[.29,1.21],[.37,1.47],[.53,1.49],[.60,1.29],[.48,1.02],[.50,.81]],
  [[-.79,.18],[-.68,.37],[-.59,.66],[-.61,.91],[-.51,1.04],[-.36,.98],[-.18,.79],[-.045,.95],[.018,1.17]],
  [[.04,.68],[.18,.85],[.28,.97],[.35,.78],[.32,.56],[.46,.42],[.61,.52],[.72,.80],[.86,1.05]],
  [[-.77,-.32],[-.61,-.18],[-.43,.10],[-.42,.45],[-.30,.53],[-.16,.41],[-.18,.18],[-.03,.095],[.14,.28],[.23,.52]],
  [[.08,-.28],[.30,-.10],[.52,.04],[.70,.22],[.82,.50]],
  [[-.68,2.64],[-.45,2.77],[-.28,3.05],[-.11,3.18],[.16,3.18],[.32,3.03]],
  [[-.57,-.76],[-.35,-.52],[-.18,-.34],[.02,-.48],[.20,-.61],[.45,-.39],[.62,-.26]],
];

function catmull(points,t){
  const end=points.length-1,span=Math.min(end-.000001,Math.max(0,t)*end),i=Math.floor(span),u=span-i;
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(end,i+2)];
  return b.map((v,j)=>.5*(2*v+(-a[j]+c[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(-a[j]+3*v-3*c[j]+d[j])*u*u*u));
}
function surface(side,l,angle,top){
  const s=Math.sin(l),section=Math.pow(Math.max(0,Math.cos(l)),.86);
  const c=Math.cos(angle),v=Math.sin(angle);
  const signed=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
  const shoulder=.96+.037*Math.cos(3*l+.4)+.032*Math.sin(3*angle+1.6*l+side*.28);
  const breadth=section*(21.15+23.8*signed(c,.91)*shoulder);
  const crown=Math.max(0,v)*section;
  const x=60+side*((4.6+.95*s+breadth)*(1-.43*crown)-1.0*crown)+2.35*s;
  const y=25.2+22.1*s+side*1.1*(1-section);
  const z=top-22.0+section*19.4*signed(v,.92)*(1+.065*Math.cos(2*l+1.4*angle))+
    1.65*s-1.6*section*Math.max(0,-c)**2-.52*side*Math.cos(2*l)*Math.max(0,v);
  return [x,y,z];
}
function normal(side,l,a,top){
  const t=clamp(l,-halfPi+.0005,halfPi-.0005),e=.0003;
  const v=minus(surface(side,t+e,a,top),surface(side,t-e,a,top));
  const h=minus(surface(side,t,a+e,top),surface(side,t,a-e,top));
  return unit(cross(v,h)).map(x=>x*side);
}
const shellColors=['#303548','#393c51','#444055','#50485c','#605065','#715d70','#846b7b','#9b7f8a','#b3939a'];
const bandColors=['#593f57','#73516d','#905f79','#ae768b','#cb91a0','#dfadb0','#efd0c5','#f8e0cd'];
const keyLight=[.48,-.52,.71];
function shade(n,palette){return palette[Math.round(clamp(.47+.54*dot(n,keyLight))* (palette.length-1))];}
const modelCache=new Map();
function makeLobe(side,top,level){
  const skin=[],ridges=[],signals=[],extents=[];
  const longs=[10,13,16][level],rings=[12,15,20][level];
  for(let i=0;i<longs;i++)for(let j=0;j<rings;j++){
    const l0=-halfPi+Math.PI*i/longs,l1=-halfPi+Math.PI*(i+1)/longs;
    const a0=j*2*Math.PI/rings,a1=(j+1)*2*Math.PI/rings;
    const vertices=[surface(side,l0,a0,top),surface(side,l1,a0,top),surface(side,l1,a1,top),surface(side,l0,a1,top)];
    const n=normal(side,(l0+l1)/2,(a0+a1)/2,top);
    skin.push({points:vertices.map(local),color:shade(n,shellColors),n});
    if(i%2===0&&j%2===0)extents.push(local(vertices[0]));
  }
  for(let id=0;id<folds.length;id++){
    const chart=folds[id],steps=Math.ceil((chart.length-1)*[1.65,2.1,3.65][level]);
    const curve=Array.from({length:steps+1},(_,i)=>{
      const t=i/steps,[u,theta]=catmull(chart,t);
      const a=theta+.055*side*Math.sin(3.2*u+id*.69),l=u*halfPi+.025*side*Math.sin(2*theta+id*.4);
      return {p:surface(side,l,a,top),n:normal(side,l,a,top)};
    });
    const profile=level?[[-1,.05],[-.60,.79],[.15,.99],[.71,.65],[1,.05]]:[[-1,.05],[.15,.99],[1,.05]];
    const middle=level?2:1;
    const sections=curve.map(({p,n},i)=>{
      const tangent=unit(minus(curve[Math.min(steps,i+1)].p,curve[Math.max(0,i-1)].p));
      const span=unit(cross(tangent,n));
      const taper=.22+.78*Math.sqrt(clamp(Math.min(i,steps-i)/(steps*.105)));
      const width=(id<6?2.45:2.05)*taper, rise=1.48*taper;
      return profile.map(([s,h])=>{
        const pos=shifted(shifted(p,span,s*width),n,h*rise+.12);
        const surfaceN=unit(shifted(n,span,s*1.75));return {point:local(pos),n:surfaceN};
      });
    });
    for(let i=0;i<steps;i++)for(let j=0;j<profile.length-1;j++){
      const a=sections[i][j],b=sections[i][j+1],c=sections[i+1][j+1],d=sections[i+1][j];
      const n=unit(a.n.map((v,k)=>v+b.n[k]+c.n[k]+d.n[k]));
      ridges.push({points:[a.point,b.point,c.point,d.point],color:shade(n,bandColors),n,baseN:curve[i].n});
    }
    const seam=sections.map((entry,i)=>({point:entry[middle].point,n:curve[i].n}));
    signals.push(seam);
  }
  return {skin,ridges,signals,extents};
}
function models(top,detail){
  const key=top+'/'+detail;
  if(!modelCache.has(key))modelCache.set(key,[-1,1].map(side=>makeLobe(side,top,detail)));
  return modelCache.get(key);
}
function projection(p){
  const o=p.point([0,0,0]),x=minus2(p.point([1,0,0]),o),y=minus2(p.point([0,1,0]),o),z=minus2(p.point([0,0,1]),o);
  const sz=clamp(-z[1]/p.k),sy=Math.sqrt(Math.max(0,1-sz*sz));
  return {view:[p.si*sz,p.co*sz,sy],toScreen:([u,v,h])=>[o[0]+x[0]*u+y[0]*v+z[0]*h,o[1]+x[1]*u+y[1]*v+z[1]*h]};
}
function minus2(a,b){return [a[0]-b[0],a[1]-b[1]];}
const path=(points,project)=>'M'+points.map(pt=>pair(project(pt))).join('L');
function paintSurface(p,faces,view,screen){
  if(p.realtime){
    for(const face of faces)p.face(face.points,face.color);
    return;
  }
  const colors=new Map();
  for(const f of faces){
    if(dot(f.n,view)<-.055||(f.baseN&&dot(f.baseN,view)<-.005))continue;
    const paths=colors.get(f.color)||[];paths.push(path(f.points,screen)+'Z');colors.set(f.color,paths);
  }
  for(const [color,paths] of colors)p.element('path',{d:paths.join(''),fill:color,stroke:color,'stroke-width':Math.min(.33,p.k*.19),'stroke-linejoin':'round'});
}
function visibleSections(route,view){
  const stretches=[];let segment=[];
  for(const {point,n} of route){
    if(dot(n,view)>.19){segment.push(point);continue;}
    if(segment.length>2)stretches.push(segment);segment=[];
  }
  if(segment.length>2)stretches.push(segment);
  return stretches;
}
function drawLobe(p,model,view,screen,side,lights){
  const {skin,ridges,signals,extents}=model;
  if(!p.realtime)for(const pt of extents)p.point(pt);
  paintSurface(p,skin,view,screen);
  paintSurface(p,ridges,view,screen);
  const ids=p.detail?[1,4,6,9]:[1,4];
  for(const id of ids){
    const stretches=p.realtime?[signals[id].map(it=>it.point)]:visibleSections(signals[id],view);
    const color=(id===1||id===6)?'#87f1ed':'#ffe0ab';
    const width=clamp(p.k*.50+.38,.58,2.1);
    if(p.detail&&!p.realtime)p.strokes(stretches,'#573e58',width*1.95,.62);
    p.strokes(stretches,color,width,.94);
    if(!p.realtime&&id!==9&&p.detail){
      const section=stretches.reduce((best,s)=>s.length>best.length?s:best,[]);
      if(section.length>4){
        const node=p.element('circle',{fill:'#edffff',r:Math.max(.5,Math.min(2.4,p.k*.69)),opacity:0,'pointer-events':'none'});
        lights.push({node,route:section.map(screen),offset:id*.19+(side+1)*.18});
      }
    }
  }
  for(const [id,index] of [[4,.15],[1,.81],[6,.92]]){
    const route=signals[id],it=route[Math.round((route.length-1)*index)];
    if(!p.realtime&&dot(it.n,view)<.26)continue;
    const pos=[it.point[0]*120,it.point[1]*60,it.point[2]];
    const tangent=unit(cross(it.n,[0,1,0])),sideways=cross(it.n,tangent);
    const contact=(r,h)=>Array.from({length:8},(_,j)=>{
      const a=j*Math.PI/4,at=shifted(shifted(shifted(pos,it.n,h),tangent,r*Math.cos(a)),sideways,r*Math.sin(a));
      return local(at);
    });
    p.face(contact(1.37,.19),'#53626b','#d1ad8c',.48);
    p.face(contact(.76,.27),'#b2f3dc');
  }
}

const graphite=['#455c6a','#334b59','#233442','#788f91'];
const copper=['#a17e6f','#7d5960','#534955','#c29b84'];
const teal=['#467c83','#305c67','#283d50','#84bbba'];
function platform(p){
  p.pavement(graphite);
  p.solid(cutPlan(.035,.045,.965,.958,.14),3.8,7.2,graphite,{roof:'#334455',rim:'#8ca6aa'});
  p.solid(cutPlan(.085,.14,.915,.78,.13),7.2,15.2,teal,{rim:'#91b5b4'});
  const front=p.co>=0?.782:.138;
  const bays=[],mark=[];
  for(let i=0;i<11;i++){
    const x=.17+i*.06;
    bays.push([[x,front,9.3],[x+.037,front,9.3],[x+.037,front,13.2],[x,front,13.2],[x,front,9.3]]);
    if(i%3!==1)mark.push([[x+.007,front,11.8],[x+.019,front,11.8]]);
  }
  p.strokes(bays,'#253744',.79);p.strokes(mark,'#ffc896',1.22);
  const traces=[];
  for(const s of [-1,1])for(let i=0;i<(p.detail?4:2);i++){
    const x=.5+s*(.34+i*.027),y=.73+i*.044;
    traces.push([[.5+s*.22,y,7.28],[x,y,7.28],[x+s*.018,y-.035,7.28],[x+s*.018,.58,7.28]]);
  }
  p.strokes(traces,'#80a9ac',.75,.78);
}
function support(p,side){
  const cx=.5+side*.225;
  p.solid(cutPlan(cx-.098,.238,cx+.098,.60,.21),15.2,17.4,M.alloy,{rim:'#b1c2bc'});
  p.solid(cutPlan(cx-.082,.257,cx+.082,.58,.22),17.4,29.3,graphite,{roof:'#52626e'});
  const fins=[];
  for(let i=0;i<(p.detail?6:3);i++){
    const z=18.3+i*(p.detail?1.95:4);
    fins.push([[cx-.081,.46,z],[cx-.061,.58,z],[cx+.061,.58,z],[cx+.081,.46,z]],
      [[cx-.081,.36,z],[cx-.06,.256,z],[cx+.06,.256,z],[cx+.081,.36,z]]);
  }
  p.strokes(fins,'#91afb2',.94);
  p.solid(cutPlan(cx-.101,.23,cx+.101,.605,.22),29.3,31.8,copper,{rim:'#e2b797'});
  p.box(cx-.045,.315,cx+.045,.51,31.8,38.2,graphite,{strip:'#abdcda'});
  const cables=[];
  for(let i=0;i<(p.detail?3:2);i++){
    const dx=.016*i;
    cables.push([[cx+side*(.018+dx),.40,37.5],[cx+side*(.096+dx),.39,35.9],[cx+side*(.141+dx),.39,32.4],
      [cx+side*(.177+dx),.38,34.8],[cx+side*(.198+dx),.36,42.2]]);
  }
  p.strokes(cables,'#324753',2.45);p.strokes(cables,'#96b6ad',.87);
}
function neuralBus(p,top,view,screen){
  const roof=top-29.4;
  p.solid(cutPlan(.302,.281,.698,.56,.14),15.2,roof-8.9,graphite,{rim:'#8396a0'});
  const grille=[],diodes=[];
  const faceY=p.co>=0?.561:.280;
  for(let bank=0;bank<3;bank++){
    const x=.351+bank*.108;
    for(let i=0;i<6;i++)grille.push([[x+i*.012,faceY,20.0],[x+i*.012,faceY,30.5]]);
    diodes.push([[x,faceY,32.4],[x+.026,faceY,32.4]],[[x+.032,faceY,32.4],[x+.042,faceY,32.4]]);
  }
  p.strokes(grille,'#708991',.86);p.strokes(diodes,'#a4e8d1',1.25);
  p.solid(cutPlan(.23,.216,.77,.624,.24),roof-9.2,roof-4.9,graphite,{rim:'#839c9d'});
  p.solid(cutPlan(.24,.23,.76,.61,.255),roof-4.9,roof-3.45,copper,{rim:'#e0af89'});
  p.solid(cutPlan(.25,.234,.75,.604,.22),roof-3.45,roof,teal,{rim:'#b1d5cd'});
  // The medial bridge fills the lower fissure; a shared bundle terminates in both lobes.
  const bridge=[];
  const rows=12,columns=7;
  function bridgePoint(i,j){
    const a=-halfPi+Math.PI*i/rows,theta=Math.PI*j/columns,s=Math.sin(a),section=Math.cos(a);
    return [.5+.017*s+.112*section*Math.cos(theta),.417+.356*s,top-23.4+section*(9.6+7.5*Math.sin(theta))];
  }
  for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
    const points=[bridgePoint(i,j),bridgePoint(i+1,j),bridgePoint(i+1,j+1),bridgePoint(i,j+1)];
    const world=([x,y,z])=>[x*120,y*60,z];
    const n=unit(cross(minus(world(points[1]),world(points[3])),minus(world(points[2]),world(points[0]))));
    bridge.push({points,n,color:['#505261','#545563','#696270','#807082','#8e7c89','#807081','#615b6d'][j]});
  }
  paintSurface(p,bridge,view,screen);
  const trunks=[];
  for(const h of [-2.4,0,2.4])trunks.push([[.24,.473,roof-.55],[.31,.545,roof-2.0+h*.21],[.42,.552,roof-2.7+h*.30],
    [.475,.578,roof-4.5+h*.35],[.53,.578,roof-4.5+h*.35],[.59,.55,roof-2.65+h*.30],[.71,.526,roof-2.05+h*.20],[.76,.46,roof-.50]]);
  p.strokes(trunks,'#223947',2.4);p.strokes(trunks,'#b3dacc',1.0);
  // Server blades, warm ports and a continuous status rail sit on one transverse chassis.
  const y=p.co>=0?.625:.215,ports=[],lights=[];
  for(let i=0;i<10;i++){
    const x=.33+i*.034;ports.push([[x,y,roof-8.0],[x,y,roof-6.50]]);
    if(i%3!==1)lights.push([[x+.003,y,roof-5.65],[x+.013,y,roof-5.65]]);
  }
  p.strokes(ports,'#a8bdbe',.87);p.strokes(lights,'#ffb888',1.1);
}
function printer(p){
  p.solid(cutPlan(.322,.635,.678,.93,.12),7.2,12.4,graphite,{rim:'#a2abb2'});
  p.solid(cutPlan(.34,.648,.66,.85,.11),12.4,26.4,graphite,{rim:'#9cb0af'});
  p.solid(cutPlan(.332,.65,.668,.86,.10),26.4,28.0,M.alloy,{roof:'#708a90',rim:'#d1d1b7'});
  p.face([[.367,.854,26.2],[.633,.854,26.2],[.627,.854,21.6],[.373,.854,21.6]],'#182837','#c19680',.86);
  p.line([[.382,.857,24.95],[.618,.857,24.95]],'#ffe0a2',1.08);
  for(const x of [.335,.64]){
    p.box(x,.80,x+.026,.872,22.0,26.8,copper,{rim:'#dfb38d'});
    p.box(x+.004,.864,x+.022,.875,23.1,25.3,teal,{roof:'#c0daca'});
  }
  const tray=[[.347,.821,9.65],[.653,.821,9.65],[.67,.972,7.85],[.33,.972,7.85]];
  p.face(tray,'#3b555a','#a5bcbc',.94);
  p.line([[.333,.968,8.35],[.667,.968,8.35]],'#94d7cc',1.15);
  if(p.detail){
    const vents=[];for(let i=0;i<6;i++)vents.push([[.372+i*.022,.70,28.12],[.372+i*.022,.767,28.12]]);
    p.strokes(vents,'#2b424e',1.12);
    p.strokes([[[.556,.713,28.13],[.591,.713,28.13]],[[.603,.713,28.13],[.622,.713,28.13]]],'#f4c38f',1.37);
  }
}

const paperTones=['#f1dfbd','#fff2d6','#fff4d9','#f9ebce','#eddebf'];
const digitBars=[
  [[.16,.00],[.84,.00],[.94,.075],[.80,.14],[.20,.14],[.08,.075]],
  [[.85,.13],[.97,.085],[1,.15],[1,.43],[.91,.488],[.80,.425],[.80,.19]],
  [[.93,.515],[1,.575],[1,.875],[.93,.938],[.80,.86],[.80,.60]],
  [[.17,.86],[.82,.86],[.93,.945],[.84,1],[.16,1],[.065,.942]],
  [[.073,.515],[.20,.60],[.20,.85],[.066,.936],[0,.87],[0,.578]],
  [[.07,.08],[.20,.17],[.20,.411],[.084,.492],[0,.425],[0,.143]],
  [[.195,.435],[.80,.435],[.90,.50],[.80,.565],[.195,.565],[.092,.50]],
];
const digitMap=['012345','12','01643','01236','5612','05623','054623','012','0123456','012356'];
function inkFor(number){
  const shapes=[];
  for(const [i,digit] of [...String(number)].entries()){
    for(const segment of digitMap[Number(digit)])shapes.push(digitBars[Number(segment)].map(([x,y])=>[.145+i*.402+x*.299,.191+y*.565]));
  }
  return shapes;
}
const prints=new Map([...new Set(answers)].map(number=>[number,inkFor(number)]));
const paperMarks=[[[.095,.108],[.38,.108],[.38,.127],[.095,.127]],[[.67,.108],[.895,.108],[.895,.127],[.67,.127]],
  ...[.17,.20,.245,.267,.31,.335,.37,.398,.43,.46,.49,.517,.55,.57,.60,.64,.676,.698,.735,.77,.802].map((x,i)=>[[x,.828],[x+.009+(i%3)*.008,.828],[x+.009+(i%3)*.008,.902],[x,.902]])];
function visiblePaper(poly,cut){
  if(cut<=0)return poly;
  const out=[];let a=poly.at(-1);
  for(const b of poly){
    if((a[1]<cut)!==(b[1]<cut)){
      const t=(cut-a[1])/(b[1]-a[1]);out.push([mix(a[0],b[0],t),cut]);
    }
    if(b[1]>=cut)out.push(b);a=b;
  }
  return out.length>2?out:[];
}
function paperPose(phase){
  const progress=clamp(phase/1250),extension=.32+.68*ease(progress);
  const drop=ease(clamp((phase-3620)/1170));
  const settle=ease(clamp((phase-4790)/690));
  const sway=Math.sin(drop*Math.PI)*Math.sin(drop*Math.PI*1.35);
  return {cut:1-extension,at:([u,v],ink=false)=>{
    const t=Math.max(0,v-(1-extension));
    const y=.854+.121*(1-Math.exp(-t*3.1))+.025*t*t+.050*drop*(1-t)+.014*settle*t;
    const forward=.854+.038+.062*t;
    const z=24.35-15.15*t+.95*Math.sin(2*Math.PI*t)*t;
    const landed=9.7-1.42*t+.45*Math.sin(Math.PI*t)+.07*(u-.5);
    const x=.5+(u-.5)*.243+.016*t*t+.018*sway*(v-.5)+.011*drop;
    return [x,mix(y,forward,drop*.87)+(ink?.0007:0),mix(z,landed,drop)+1.55*sway*t-.62*settle*t+(ink?.065:0)];
  }};
}
function paperGeometry(number,phase){
  const {cut,at}=paperPose(phase);
  const strips=paperTones.map((_,i)=>{
    const start=Math.max(cut,i/paperTones.length),end=(i+1)/paperTones.length;
    if(end<=start)return [];
    return [[0,start],[1,start],[1,end],...(i===paperTones.length-1?[[.92,end-.014],[.82,end],[.73,end-.012],[.64,end],[.54,end-.012],[.45,end],[.34,end-.014],[.23,end],[.13,end-.013]]:[]),[0,end]].map(pt=>at(pt));
  });
  const ink=polys=>polys.map(poly=>visiblePaper(poly,cut)).filter(p=>p.length).map(poly=>poly.map(pt=>at(pt,true)));
  return {strips,digits:ink(prints.get(number)),marks:ink(paperMarks)};
}
function paperRenderer(p,screen){
  if(p.realtime)return (number,phase)=>{
    const {strips,digits,marks}=paperGeometry(number,phase);
    strips.forEach((s,i)=>{if(s.length)p.face(s,paperTones[i]);});
    for(const glyph of digits)p.face(glyph,'#203c41');
    if(p.detail)for(const mark of marks)p.face(mark,'#698179');
  };
  const strips=paperTones.map((tone,i)=>p.element('path',{fill:tone,stroke:tone,'stroke-width':Math.min(.4,p.k*.19),'data-paper-strip':i,'pointer-events':'none'}));
  const ink=p.element('path',{fill:'#193e43','data-paper-number':'','pointer-events':'none'});
  const marks=p.element('path',{fill:'#72877c','pointer-events':'none'});
  const trace=poly=>path(poly,screen)+'Z';
  return (number,phase)=>{
    const geometry=paperGeometry(number,phase);
    strips.forEach((strip,i)=>strip.setAttribute('d',geometry.strips[i].length?trace(geometry.strips[i]):''));
    ink.setAttribute('d',geometry.digits.map(trace).join(''));ink.setAttribute('data-paper-number',number);
    if(p.detail)marks.setAttribute('d',geometry.marks.map(trace).join(''));
  };
}

export function drawElectronicBrain(p,top=ANALYTICS_HEIGHT){
  const {view,toScreen}=projection(p),lights=[];
  const lobes=models(top,p.realtime?0:p.detail);
  const drawLobes=()=>{
    const farSide=p.si<=0?1:-1;
    for(const side of [farSide,-farSide])drawLobe(p,lobes[side>0?1:0],view,toScreen,side,lights);
  };
  let print;
  const output=()=>{printer(p);print=paperRenderer(p,toScreen);};
  platform(p);
  if(p.co<0)output();
  p.layer([[.275,.42,()=>support(p,-1)],[.725,.42,()=>support(p,1)]]);
  neuralBus(p,top,view,toScreen);
  drawLobes();
  if(p.co>=0)output();
  const time=p.elapsedMs||0;
  if(p.realtime){
    // The orbital mesh is cached between readings. Retain the fully fed ticket while it is cached.
    print(brainReading(time,p.brainRequest),2050);return;
  }
  const marker=p.element('g',{'data-brain-activity':'','pointer-events':'none','aria-hidden':'true'});
  let previousPaper='',previousLight=-1;
  function update(ms,request,stable=false){
    const {number,phase}=printCycle(ms,request),t=stable?2050:phase;
    // During the two holds the sheet, ink and perforations do not repaint.
    const frame=t>=5480?5480:t>=1250&&t<3620?1250:Math.floor(t/32)*32;
    const paperKey=number+'/'+frame;
    if(paperKey!==previousPaper){print(number,frame);previousPaper=paperKey;}
    const bucket=stable?0:Math.floor(ms/45);
    if(bucket===previousLight)return;previousLight=bucket;
    for(const {node,route,offset} of lights){
      const f=(bucket*.012+offset)%1,j=f*(route.length-1),index=Math.floor(j);
      const a=route[index],b=route[Math.min(route.length-1,index+1)];
      node.setAttribute('cx',mix(a[0],b[0],j-index).toFixed(2));node.setAttribute('cy',mix(a[1],b[1],j-index).toFixed(2));
      node.setAttribute('opacity',(.17+.80*Math.sin(Math.PI*f)**2).toFixed(2));
    }
  }
  update(time,p.brainRequest);installed.set(marker,update);
}
export function mountBrainActivity(buildings,elapsedMs=0,options={}){
  const players=[];
  for(const marker of buildings.querySelectorAll('[data-brain-activity]')){
    const update=installed.get(marker);if(update)players.push(update);
  }
  if(!players.length)return null;
  const tick=ms=>{for(const update of players)update(ms,options.request,options.reducedMotion);};
  tick(elapsedMs);
  return {moving:!options.paused&&!options.reducedMotion,tick};
}
