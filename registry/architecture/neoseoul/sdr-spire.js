// The three buttressed wings step back in turn around a common shaft. All dimensions
// below are local to the existing SDR occurrence and use the same camera as the city.
import {material as M, cutPlan, ovalPlan} from '../neoseoul-geometry.js?v=sky1';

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
  if(!p.detail)return glass.map(([face])=>face);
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
  if(p.detail===2){
    // The entrance sits in the forecourt between the two south-facing buttresses.
    const nosings=[];
    for(let i=0;i<3;i++){
      const front=.873-i*.029,z=4.8+i*.58;
      p.face([[.35,front-.033,z],[.65,front-.033,z],[.65,front,z],[.35,front,z]],'#728891','#b7c8c4',.47);
      nosings.push([p.point([.36,front,z+.02]),p.point([.64,front,z+.02])]);
    }
    lamp(p,nosings,warm,.9,0);
    const posts=[.385,.615].map(x=>[[x,.765,5.7],[x,.765,12.4]]);
    p.strokes(posts,'#bfc9bf',1.45);
    p.face([[.327,.682,10],[.673,.682,10],[.63,.808,13.2],[.37,.808,13.2]],'#54889b','#a6c8c9',.82);
    lamp(p,[[p.point([.372,.808,13.1]),p.point([.627,.808,13.1])]],warm,1.35,0);
  }
}

function facade(p,face,rank,index,group){
  const {baseA,baseB,topA,topB}=face;
  const span=baseA[0]-baseB[0], height=baseA[1]-topA[1];
  const at=(u,v)=>mix(mix(baseA,baseB,u),mix(topA,topB,u),v);
  if(!p.detail&&rank===0&&[0,4,8].includes(index)&&span>.6&&height>1){
    lamp(p,[[at(.17,.18),at(.17,.86),at(.82,.86)]],group===1?warm:cool,1.08,group);
  }
  if(span<2.6||height<2.8)return;
  const ribs=[],slabs=[],nightWindows=[],litWindows=[];
  const floors=Math.min(p.detail===2?7:4,Math.max(1,Math.floor(height/(p.detail===2?4.7:5.7))));
  if(p.detail&&rank<5){
    for(let storey=1;storey<=floors;storey++){
      const v=storey/(floors+1);
      slabs.push([at(.025,v),at(.975,v)]);
      if(span<7)continue;
      const bays=Math.min(8,Math.max(2,Math.floor(span/3.8)));
      for(let bay=0;bay<bays;bay++){
        const phase=(index*13+face.edge*7+bay*(3+storey%4)+storey*11)%23;
        if(phase>6)continue;
        const u=(bay+.17)/bays,w=(bay+.78)/bays;
        (phase<2?litWindows:nightWindows).push([at(u,v+.17/(floors+1)),at(w,v+.17/(floors+1))]);
      }
    }
    strokes(p,slabs,'#234859',.69,.75);
    strokes(p,nightWindows,'#a4d5de',1.25,.78);
    if(litWindows.length)lamp(p,litWindows,warm,1.32,group);
  }
  // Slim, mostly continuous mullions preserve the vertical reading from far away.
  if(rank<3&&span>3.4){
    const positions=p.detail===2&&span>13?[.05,.34,.65,.95]:p.detail&&span>7?[.06,.94]:[.06];
    for(const u of positions)ribs.push([at(u,.025),at(u,.97)]);
    strokes(p,ribs,face.shade>1?'#deeceb':'#9cbcc9',p.detail?1.03:.93,face.shade>1?.87:.65);
  }
  if(rank===0&&[1,5,8,11].includes(index)){
    // The occupied sky lobbies appear as a warm double-height reveal below a setback.
    const balcony=[at(.045,.76),at(.96,.76)];
    strokes(p,[balcony],'#263d46',3.3,.95);
    lamp(p,[balcony],warm,1.43,group);
  }
}

function storeys(p,ground,paint,arms,from,to,top,index){
  const low=floorPlan(from,arms),high=floorPlan(to,arms);
  const basePt=low.map(([x,y])=>p.point([x,y,from*top]));
  const topPt=high.map(([x,y])=>p.point([x,y,to*top]));
  const walls=[];
  for(let i=0;i<low.length;i++){
    const j=(i+1)%low.length,baseA=basePt[i],baseB=basePt[j];
    if(baseA[0]-baseB[0]<=.012)continue;
    const dx=(low[j][0]-low[i][0])*ground.w,dy=(low[j][1]-low[i][1])*ground.h;
    const n=(-dx*.80+dy*.55)/Math.max(.00001,Math.hypot(dx,dy));
    const shade=Math.min(3,Math.max(0,Math.floor((n+1)*2.12)));
    walls.push({edge:i,baseA,baseB,topA:topPt[i],topB:topPt[j],shade,
      depth:baseA[1]+baseB[1],span:baseA[0]-baseB[0]});
  }
  // The footprint is concave. Paint far walls first so the nearer wing masks its neighbour.
  const ranked=[...walls].sort((a,b)=>b.span-a.span);
  walls.sort((a,b)=>a.depth-b.depth);
  const group=index<4?0:index<8?1:2;
  for(const wall of walls){
    const d=polyPath([wall.baseA,wall.baseB,wall.topB,wall.topA]);
    p.element('path',{d,fill:paint[wall.shade],stroke:'#416676','stroke-width':p.pen*.30,'stroke-linejoin':'round'});
    facade(p,wall,ranked.indexOf(wall),index,group);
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

function crown(p,top){
  const [x,y]=axis;
  // A glass lantern continues into a tapered, faceted steel pinnacle.
  const heights=[.854,.880,.883,.904,.907,.926,.953,.972,1];
  const radii=[.044,.044,.031,.030,.018,.017,.007,.004,0];
  const steps=p.detail===2?[0,1,2,3,4,5,6,7,8]:p.detail?[0,2,3,5,6,8]:[0,3,5,8];
  const ground=steps.map(i=>ovalPlan(x,y,radii[i],radii[i]*1.50,6).map(([u,v])=>[u,v,top*heights[i]]));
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
  const paint=palette(p);
  podium(p);
  let from=4.5/top;
  for(const [i,[to,arms]] of tiers.entries()){
    if(!p.detail&&i%2===1)continue;
    storeys(p,ground,paint,arms,from,to,top,i);
    from=to;
  }
  crown(p,top);
}
