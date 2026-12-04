// The three buttressed wings step back in turn around a common shaft. All dimensions
// below are local to the existing SDR occurrence and use the same camera as the city.
import {material as M,cutPlan,ovalPlan} from '../neoseoul-geometry.js?v=sky1';
import {drawSpireFacade} from './spire-facade.js?v=depth1';
import {drawSpireCourts} from './spire-plaza.js?v=depth1';
import {spireClock} from './spire-life.js?v=spirelife1';
import {drawSdrSkyport} from './sdr-skyport.js?v=depth1';

const axis=[.5,.515];
const directions=Array.from({length:3},(_,i)=>{
  const a=-1.42+i*Math.PI*2/3;
  return [Math.cos(a),Math.sin(a)];
});
const tiers=[
  [.117,[1,.98,1]], [.192,[1,.76,1]], [.269,[1,.76,.72]], [.345,[.71,.76,.72]],
  [.420,[.71,.57,.72]], [.485,[.71,.57,.52]], [.550,[.50,.57,.52]], [.615,[.50,.39,.52]],
  [.675,[.50,.39,.34]], [.730,[.30,.39,.34]], [.779,[.30,.235,.34]], [.820,[.30,.235,.192]],
  [.856,[.162,.235,.192]]
];
const glass=[
  ['#426d89','#19394f','#2b526b'], ['#6796aa','#305773','#417089'],
  ['#85b9c9','#497890','#5090a4'], ['#add4d9','#689bb3','#78aabb']
];
const warm='#ffe2a3', cool='#a9f5fc';
const ns='http://www.w3.org/2000/svg';
let glassId=0;

function palette(p){
  if(!p.detail||p.realtime)return glass.map(([face])=>face);
  const defs=p.element('defs',{}),prefix='sdr-glass-'+(++glassId)+'-';
  return glass.map((stops,i)=>{
    const g=document.createElementNS(ns,'linearGradient');
    g.setAttribute('id',prefix+i);g.setAttribute('x1','0%');g.setAttribute('y1','6%');
    g.setAttribute('x2','100%');g.setAttribute('y2','94%');
    for(let j=0;j<stops.length;j++){
      const s=document.createElementNS(ns,'stop');
      s.setAttribute('offset',['0%','63%','100%'][j]);s.setAttribute('stop-color',stops[j]);g.append(s);
    }
    defs.append(g);return 'url(#'+prefix+i+')';
  });
}

function floorPlan(z,arms){
  const half=.117*(1-z)+.012,root=.112*(1-z)+.012,plan=[];
  for(const [i,[vx,vy]] of directions.entries()){
    const reach=arms[i]*.451*(1-z*.038), shoulder=reach-half*.57;
    const xy=(r,w)=>[axis[0]+r*vx-w*vy,axis[1]+r*vy+w*vx];
    plan.push(xy(root,-half*.78),xy(shoulder,-half*.69),xy(reach,-half*.28),
      xy(reach,half*.28),xy(shoulder,half*.69),xy(root,half*.78));
  }
  return plan;
}

const coord=p=>p[0].toFixed(2)+','+p[1].toFixed(2);
const linePath=pts=>'M'+pts.map(coord).join('L');
const polyPath=pts=>linePath(pts)+'Z';
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

function strokes(p,segments,color,width,opacity=1,props={}){
  if(!segments.length)return;
  return p.element('path',{d:segments.map(linePath).join(''),fill:'none',stroke:color,
    'stroke-width':p.pen*width,'stroke-opacity':opacity,'stroke-linecap':'round','pointer-events':'none',...props});
}

function lamp(p,segments,color,width,tier){
  return strokes(p,segments,color,width,.82,{'data-neo-lamp':'spire','data-neo-tier':tier});
}

function podium(p){
  p.solid(cutPlan(.018,.035,.982,.965,.16),0,2.1,M.midnight,{rim:'#749eab'});
  p.solid(ovalPlan(...axis,.456,.436,12),2.1,4.5,M.steel,{roof:'#3b6272',rim:'#9cc2c5',width:.74});
  if(!p.detail)return;
  const lights=[];
  for(const [vx,vy] of directions){
    const xy=(r,u,z)=>[axis[0]+r*vx-u*vy,axis[1]+r*vy+u*vx,z];
    // Two recessed reflecting pools flank each wing entrance.
    for(const side of [-1,1]){
      const pool=[xy(.295,side*.116,4.68),xy(.380,side*.089,4.68),
        xy(.376,side*.153,4.68),xy(.290,side*.195,4.68)];
      p.face(pool,'#2d6d81','#84babe',.46);
      lights.push([xy(.312,side*.18,4.78),xy(.368,side*.152,4.78)].map(p.point));
    }
  }
  lamp(p,lights,'#e6d39e',.98,0);
}

const crownHeights=[.854,.880,.883,.904,.907,.926,.953,.972,1];
const crownRadii=[.044,.044,.031,.030,.018,.017,.007,.004,0];
const sectionsByHeight=new Map();
const crownPlan=i=>ovalPlan(...axis,crownRadii[i],crownRadii[i]*1.50,6);

export function sdrTierSections(top){
  if(sectionsByHeight.has(top))return sectionsByHeight.get(top);
  let from=4.5/top;
  const sections=tiers.map(([to,arms])=>{
    const level={low:floorPlan(from,arms),high:floorPlan(to,arms),z0:from*top,z1:to*top};
    from=to;
    return level;
  });
  for(let i=1;i<crownHeights.length;i++)sections.push({low:crownPlan(i-1),high:crownPlan(i),z0:top*crownHeights[i-1],z1:top*crownHeights[i]});
  sectionsByHeight.set(top,sections);
  return sections;
}

function storeys(p,ground,paint,section,index,life){
  const {low,high,z0,z1}=section;
  const basePt=low.map(([x,y])=>p.point([x,y,z0]));
  const topPt=high.map(([x,y])=>p.point([x,y,z1]));
  const walls=[];
  for(let i=0;i<low.length;i++){
    const j=(i+1)%low.length,baseA=basePt[i],baseB=basePt[j];
    if(baseA[0]-baseB[0]<=.012)continue;
    const dx=(low[j][0]-low[i][0])*ground.w,dy=(low[j][1]-low[i][1])*ground.h;
    const n=(-dx*.80+dy*.55)/Math.max(.00001,Math.hypot(dx,dy));
    const shade=Math.min(3,Math.max(0,Math.floor((n+1)*2.12)));
    const local=(u,v)=>{
      const a=mix(low[i],low[j],u),b=mix(high[i],high[j],u);
      return [...mix(a,b,v),z0+(z1-z0)*v];
    };
    walls.push({ground,normal:[dy/Math.max(.00001,Math.hypot(dx,dy)),-dx/Math.max(.00001,Math.hypot(dx,dy))],edge:i,baseA,baseB,topA:topPt[i],topB:topPt[j],shade,local,z0,z1,length:Math.hypot(dx,dy),
      depth:baseA[1]+baseB[1],span:baseA[0]-baseB[0]});
  }
  // The footprint is concave. Paint far walls first so the nearer wing masks its neighbour.
  const ranked=[...walls].sort((a,b)=>b.span-a.span);
  walls.sort((a,b)=>a.depth-b.depth);
  const group=index<4?0:index<8?1:2;
  for(const wall of walls){
    const d=polyPath([wall.baseA,wall.baseB,wall.topB,wall.topA]);
    p.element('path',{d,fill:paint[wall.shade],stroke:'#416676','stroke-width':p.pen*.30,'stroke-linejoin':'round'});
    drawSpireFacade(p,life,wall,ranked.indexOf(wall),index);
  }
  p.element('path',{d:polyPath(topPt),fill:index%3===0?'#abbbc0':'#81a6b0',stroke:'#bed4d5',
    'stroke-width':p.pen*(p.detail?.63:.48),'stroke-linejoin':'round'});
  // Low balustrades and corner light strips on the most exposed end of the terrace.
  const rim=walls.filter(w=>w.depth>=walls.at(-1).depth-3*p.k);
  if(p.detail&&index%3===1&&rim.length){
    const rail=rim.map(w=>[mix(w.topA,w.topB,.03),mix(w.topA,w.topB,.96)]);
    lamp(p,rail,index===7?warm:cool,.96,group);
  }
}

function setback(p,level,z){
  if(!p.detail||level>=tiers.length-1||level===9)return;
  const [height,arms]=tiers[level],next=tiers[level+1][1];
  const arm=arms.findIndex((length,i)=>length>next[i]);
  if(arm<0)return;
  const [vx,vy]=directions[arm],reach=arms[arm]*.451*(1-height*.038),inside=next[arm]*.451*(1-height*.038);
  const width=(.117*(1-height)+.012)*.49;
  const pt=(r,l,h)=>[axis[0]+r*vx-l*vy,axis[1]+r*vy+l*vx,h];
  const outer=reach-width*.58;
  const rails=[-.83,.83].map(side=>[pt(inside+.008,side*width,z+1.18),pt(outer,side*width,z+1.18),pt(reach-width*.05,side*width*.39,z+1.18)]);
  p.strokes(rails,'#adc3be',.67,.9);
  if(p.realtime)return;
  const posts=[];
  for(const s of [-1,1])for(const u of [.22,.52,.79]){
    const r=inside+(outer-inside)*u;
    posts.push([pt(r,s*width,z+.06),pt(r,s*width,z+1.18)]);
  }
  p.strokes(posts,'#829b9e',.58);
  if(p.detail<2||level%2===0)return;
  const a=inside+(outer-inside)*.2,b=inside+(outer-inside)*.70,below=z+.18,cap=z+1.45,w=width*.44;
  const housing=[pt(a,-w,below),pt(b,-w,below),pt(b,w,below),pt(a,w,below)].map(([x,y])=>[x,y]);
  p.solid(housing,below,cap,M.steel,{rim:'#a0b7ba',width:.44});
  const fan=(r,l)=>Array.from({length:11},(_,i)=>{const angle=i*Math.PI/5;return pt(r+.15*(b-a)*Math.cos(angle),l+w*.69*Math.sin(angle),cap+.08);});
  p.strokes([fan(a+(b-a)*.26,0),fan(a+(b-a)*.70,0)],'#566f78',.6);
  p.line([pt(a,-w*.95,cap+.07),pt(b,-w*.95,cap+.07)],'#d1d9c8',.59);
}

function crown(p,top){
  const [x,y]=axis;
  // A glass lantern continues into a tapered, faceted steel pinnacle.
  const steps=p.detail===2?[0,1,2,3,4,5,6,7,8]:p.detail?[0,2,3,5,6,8]:[0,3,5,8];
  const ground=steps.map(i=>crownPlan(i).map(([u,v])=>[u,v,top*crownHeights[i]]));
  for(let k=0;k<ground.length-1;k++){
    const low=ground[k],high=ground[k+1];
    const colors=steps[k]<5?['#37657f','#789eae','#9ec1ca']:['#567b91','#bbd5d9','#d3e2e0'];
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;
      const a=p.point(low[i]),b=p.point(low[j]);
      if(a[0]<b[0])continue;
      p.face([low[i],low[j],high[j],high[i]],colors[i%3],colors[i%3],.38);
    }
  }
  const ridge=[.862,.903,.921,.953,.997].map((h,i)=>p.point([x+[.025,.016,.012,.004,0][i],y,top*h]));
  lamp(p,[ridge],'#e9fff7',1.04,3);
  const beacon=[x,y,top];
  const outer=Math.max(1.7,Math.min(4.2,p.k*1.51));
  p.circle(beacon,outer,'#ffc397').setAttribute('opacity','.17');
  const pin=p.circle(beacon,Math.max(.65,outer*.39),'#fff3cf');
  pin.setAttribute('data-neo-lamp','spire');pin.setAttribute('data-neo-tier','3');
}

export function drawSdrSpire(p,top,ground){
  const paint=palette(p),life=spireClock(p),sections=sdrTierSections(top);
  const nearPad=.215*ground.w*p.si+.171*ground.h*p.co>=0;
  podium(p);
  drawSpireCourts(p,life,ground,false);
  for(let i=0;i<tiers.length;i++){
    // The terrace that carries the landing bridge is retained at every scale.
    if(p.detail||i%2===0||i===9){
      let section=sections[i];
      if(!p.detail&&i>0&&i!==9&&i!==10){
        section={...section,low:floorPlan(sections[i-1].z0/top,tiers[i][1]),z0:sections[i-1].z0};
      }
      storeys(p,ground,paint,section,i,life);
      setback(p,i,section.z1);
    }
    if(i===9&&!nearPad)drawSdrSkyport(p,top,ground,sections);
  }
  crown(p,top);
  if(nearPad)drawSdrSkyport(p,top,ground,sections);
  drawSpireCourts(p,life,ground,true);
  life?.still();
}
