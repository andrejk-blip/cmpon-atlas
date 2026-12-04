import {cutPlan, material as M} from '../neoseoul-geometry.js?v=sky1';
export {drawAddressMatching} from './address-matching.js?v=pop1';

const farmSource='TZLa1VwMtRhD4TXfVJar-137';
const soil=['#4a434e','#493e49','#28303f','#8b7182'];
const bronze=['#9d876f','#76645b','#484655','#b39579'];
const moss=['#698678','#425c57','#354651','#9aa990'];
const beds=[
  {y:.198,paint:'#eec17e',grain:0},
  {y:.5,paint:'#cf9fc4',grain:1},
  {y:.802,paint:'#70d1c5',grain:2}
];
// Each entry holds the roof and the two vertical faces of a grain. A sampled unit keeps its original mineral colour.
const sand=[
  ['#ecc18c','#bc8e65','#957060'],['#b789a8','#906b88','#725777'],
  ['#91c2b9','#689596','#537a82'],['#dfb288','#af826a','#886163'],
  ['#ccaa9c','#a48380','#7e6471'],['#e1c49c','#ba9e7f','#928173']
];
const crops=[
  ['#adba8e','#8b9c78','#697e64'],['#82af9b','#658f84','#4a706a'],
  ['#d3c495','#a7a77b','#848865'],['#9aba9d','#7a9e85','#557b73'],
  ['#bdca9d','#93aa80','#788e71'],['#a9b5a7','#7f9d96','#69867d']
];
const shapes=new Map();
const selectedByTerrain=new WeakMap();
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const mix=(a,b,t)=>a+(b-a)*t;
const mixPoint=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const eased=t=>{t=clamp(t);return t*t*(3-2*t);};
const xKey=(i,j)=>(Math.imul(i+21,1597334677)^Math.imul(j+71,3812015801))>>>0;

function makeTerrain(n,top,farm,detail){
  const key=[n.w,n.h,top,farm,detail].join('/');
  if(shapes.has(key))return shapes.get(key);
  const x0=.06,y0=.065,x1=farm?.945:.644,y1=.93;
  const nx=(farm?[11,22,44]:[9,17,36])[detail];
  // One cell represents a square pile column even though the source parcels have different aspect ratios.
  const unit=(x1-x0)*n.w/nx,ny=Math.max(5,Math.round((y1-y0)*n.h/unit));
  const du=(x1-x0)/nx,dv=(y1-y0)/ny,base=6.45,high=top-base-(farm?1.6:2.9);
  const nearUnit=(x1-x0)*n.w/(farm?44:36);
  const colAt=(i,j)=>j*nx+i;
  const columns=[];
  const rawHeight=(u,v)=>{
    const oval=(x,y,rx,ry)=>Math.max(0,1-Math.hypot((u-x)/rx,(v-y)/ry));
    if(farm){
      const shape=oval(.50,.52,.76,.83);
      const rows=.68+.32*Math.pow(Math.sin(v*4.5*Math.PI+u*.36),2);
      return shape*rows*.90;
    }
    const a=oval(.39,.46,.51,.56),b=oval(.69,.65,.38,.38),c=oval(.53,.19,.39,.39);
    const apron=oval(.50,.52,.72,.69)*.29;
    const ridges=Math.sin(u*19+v*13)*.022+Math.cos(u*11-v*20)*.021;
    return Math.max(0,Math.max(a*.96,b*.67,c*.55,apron)+ridges*clamp(apron*12));
  };
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const u=(i+.5)/nx,v=(j+.5)/ny,hash=xKey(i,j);
    const mass=rawHeight(u,v);
    // Flat terraces and one-grain steps give a physical crust to the mound.
    const count=Math.max(0,Math.round(high*mass/unit));
    const z=base+count*unit;
    let tint;
    if(farm)tint=[2,4,0,1,3,5][(Math.floor(v*15)+(hash%7===0?1:0))%6];
    else if(hash%19===0)tint=2;
    else if(hash%15===0)tint=1;
    else tint=[0,3,4,5][(Math.floor(u*9+v*5)+Number(hash%5===0))%4];
    columns.push({i,j,z,tint,hash});
  }
  const cell=(i,j)=>i<0||j<0||i>=nx||j>=ny?undefined:columns[colAt(i,j)];
  const shape={x0,y0,du,dv,nx,ny,columns,cell,base,unit,nearUnit};
  shapes.set(key,shape);return shape;
}

function projection(p) {
  const origin=p.point([0,0,0]),ex=p.point([1,0,0]),ey=p.point([0,1,0]),ez=p.point([0,0,1]);
  const xx=ex[0]-origin[0], xy=ex[1]-origin[1];
  const yx=ey[0]-origin[0], yy=ey[1]-origin[1];
  const zx=ez[0]-origin[0], zy=ez[1]-origin[1];
  return ([x,y,z])=>[origin[0]+x*xx+y*yx+z*zx,origin[1]+x*xy+y*yy+z*zy];
}
const path=points=>'M'+points.map(pt=>pt.map(v=>v.toFixed(2)).join(',')).join('L')+'Z';
function facetWriter(p,n,paintAt) {
  const depthX=p.si*n.w,depthY=p.co*n.h,min=Math.min(0,depthX)+Math.min(0,depthY);
  const span=Math.max(1,Math.abs(depthX)+Math.abs(depthY));
  const layers=new Map();
  return {
    add(x,y,z,paint,points){
      if(p.orbitMesh){p.face(points,paint);return;}
      const depth=Math.floor((x*depthX+y*depthY-min)*22/span);
      // Batch neighbouring surface patches by depth before tint. Rows ahead occlude the slopes behind.
      const key=depth*4+z;
      if(!layers.has(key))layers.set(key,new Map());
      const layer=layers.get(key);
      if(!layer.has(paint))layer.set(paint,[]);
      layer.get(paint).push(path(points.map(paintAt)));
    },
    finish(){
      for(const depth of [...layers.keys()].sort((a,b)=>a-b)){
        for(const [fill,paths] of layers.get(depth)){
          p.element('path',{d:paths.join(''),fill,'pointer-events':'none'});
        }
      }
    }
  };
}

function drawTerrain(p,n,terrain,palette,project){
  const {x0,y0,du,dv,columns,cell,base,unit}=terrain;
  const ink=facetWriter(p,n,project);
  for(const {i,j,z,tint,hash} of columns){
    if(z<=base)continue;
    const l=x0+du*i,r=l+du,a=y0+dv*j,b=a+dv;
    const x=(l+r)/2,y=(a+b)/2,paint=palette[tint];
    const visibleX=p.si>=0?1:-1,visibleY=p.co>=0?1:-1;
    for(const axis of [0,1]){
      const other=axis===0?cell(i+visibleX,j):cell(i,j+visibleY);
      const bottom=other?.z??base;
      if(bottom>=z-.001)continue;
      const front=axis===0?(p.si>=0?r:l):(p.co>=0?b:a);
      const wall=(low,high)=>axis===0?
        [[front,a,low],[front,b,low],[front,b,high],[front,a,high]]:
        [[l,front,low],[r,front,low],[r,front,high],[l,front,high]];
      ink.add(x,y,0,paint[axis+1],wall(bottom,z));
      if(p.detail===2&&!p.orbitMesh&&z-bottom>unit*1.6){
        for(let band=z-unit;band>bottom+.10;band-=unit){
          ink.add(x,y,1,paint[2],wall(band-.08,band+.045));
        }
      }
    }
    ink.add(x,y,2,paint[0],[[l,a,z],[r,a,z],[r,b,z],[l,b,z]]);
    if(p.detail===2&&!p.orbitMesh){
      // A tiny lip of light and a hairline seam read as grains instead of horizontal sandstone.
      const t=hash%3===0?.78:.42;
      ink.add(x,y,3,paint[1],[[l,a,z],[l+du*.052,a,z],[l+du*.052,b,z],[l,b,z]]);
      if(hash%3===0)ink.add(x,y,3,'#dfd1af',[[l+du*.10,a+dv*.12,z],[l+du*t,a+dv*.12,z],
        [l+du*t,a+dv*.17,z],[l+du*.10,a+dv*.17,z]]);
    }
  }
  ink.finish();
}

function bed(p,region,base){
  const y=region.y,x=.832;
  p.solid(cutPlan(.713,y-.117,.952,y+.117,.20),base,base+2,M.zinc,{roof:'#253b4a',rim:'#758384'});
  p.solid(cutPlan(.734,y-.10,.934,y+.10,.18),base+2,base+2.55,soil,{roof:'#2e3a4b',rim:region.paint,width:.80});
  if(p.detail){
    const marks=[];
    for(let i=0;i<5;i++){
      const dy=-.072+i*.036;marks.push([[.911,y+dy,base+2.6],[.921,y+dy,base+2.6]]);
    }
    p.strokes(marks,region.paint,.72);
    p.line([[x-.065,y+.097,base+2.7],[x+.035,y+.097,base+2.7]],region.paint,1.3);
  }
}

// A stepped pyramid, an open ring and two interlocking rows are deliberately different topologies.
function specimenLayout(index){
  const points=[];
  if(index===0){
    for(let tier=0;tier<3;tier++)for(let j=0;j<4-tier;j++)for(let i=0;i<4-tier;i++)
      points.push([i-(3-tier)/2,j-(3-tier)/2,tier]);
  }else if(index===1){
    for(let tier=0;tier<2;tier++)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)
      if(Math.abs(i)+Math.abs(j)===3||Math.abs(i)===2&&j===0||Math.abs(j)===2&&i===0)points.push([i,j,tier]);
  }else{
    for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++)points.push([i,j+(i>0?.35:-.30),0]);
    for(let i=-2;i<=2;i++)points.push([i,i<0?-1.3:1.35,1]);
  }
  return points;
}
const specimens=beds.map((_,i)=>specimenLayout(i));

function visibleCube(n,p,pt,size){
  const [x,y,z]=pt,u=size/n.w*.5,v=size/n.h*.5;
  const l=x-u,r=x+u,a=y-v,b=y+v,h=z+size;
  const xx=p.si>=0?r:l,yy=p.co>=0?b:a;
  return [
    [[xx,a,z],[xx,b,z],[xx,b,h],[xx,a,h]],
    [[l,yy,z],[r,yy,z],[r,yy,h],[l,yy,h]],
    [[l,a,h],[r,a,h],[r,b,h],[l,b,h]]
  ];
}
function cube(p,n,pt,size,tint,writer){
  const faces=visibleCube(n,p,pt,size),paint=sand[tint];
  faces.forEach((face,i)=>writer.add(pt[0],pt[1],i,paint[(i+1)%3],face));
}
function sampledGrains(n,terrain) {
  const {columns,x0,y0,du,dv,nearUnit,base,nx,ny}=terrain;
  const grain=nearUnit*1.31, gap=grain*1.12;
  if(selectedByTerrain.has(terrain))return selectedByTerrain.get(terrain);
  const used=new Set();
  const selections=beds.map((region,group)=>{
    const memberTint=region.grain;
    const arrivals=[],standing=[];
    specimens[group].forEach(([a,b,c],i)=>{
      const to=[.838+a*gap/n.w,region.y+b*gap/n.h,base+2.55+c*gap];
      if(i%4!==1&&i!==specimens[group].length-1){standing.push({to,tint:memberTint});return;}
      // Choose separate, stable donor locations distributed over the source instead of emitting copies at a nozzle.
      const x=Math.floor(nx*(.23+((i*13+group*11)%51)/100));
      const y=Math.floor(ny*(.17+((i*17+group*13)%67)/100));
      let origin,best=Infinity;
      for(const s of columns){
        if(s.z<=base+1||used.has(s))continue;
        const distance=(s.i-x)**2+(s.j-y)**2+(s.tint===memberTint?0:nx*nx+ny*ny);
        if(distance<best){origin=s;best=distance;}
      }
      if(!origin){standing.push({to,tint:memberTint});return;}
      used.add(origin);
      const from=[x0+(origin.i+.5)*du,y0+(origin.j+.5)*dv,origin.z];
      arrivals.push({from,to,tint:origin.tint,index:arrivals.length});
    });
    return {standing,arrivals,grain,region};
  });
  selectedByTerrain.set(terrain,selections);
  return selections;
}
function flightPath(group,at,phase){
  const {from,to}=at,y=group.region.y;
  // First collect the selected units above the mound. Then send that same unit down its own guide.
  if(phase<=0)return from;
  if(phase>=1)return to;
  const lift=6.7+at.index%3;
  const extraction=[mix(from[0],.655,.50),mix(from[1],y,.52),Math.max(from[2]+lift,23)];
  const gate=[.694,y,17+(at.index%3)*.65];
  const high=[.774,y,19];
  let out;
  if(phase<.26){
    const t=eased(phase/.26);out=mixPoint(from,extraction,t);
  }else if(phase<.56){
    const t=eased((phase-.26)/.30);out=mixPoint(extraction,gate,t);out[2]+=Math.sin(Math.PI*t)*2.1;
  }else if(phase<.78){
    const t=eased((phase-.56)/.22);out=mixPoint(gate,high,t);out[2]+=Math.sin(Math.PI*t)*2;
  }else{
    const t=eased((phase-.78)/.22);out=mixPoint(high,to,t);out[2]+=Math.sin(Math.PI*t)*2.6;
  }
  return out;
}
function sampleTime(ms,group,at){
  // The three samples have overlapping assembly windows. Completed sets stay on display for several seconds.
  const t=(ms/1000+8.8)%22.4;
  return clamp((t-(group*2.7+at.index*.65+.5))/5);
}

function aboveRidge(p,n,terrain,point,size,rise) {
  // March a short ray through the height map; a grain on the far slope disappears behind the crest.
  const {x0,y0,du,dv,nx,ny,cell,unit}=terrain;
  const dx=p.si/n.w,dy=p.co/n.h,step=unit*.75;
  let entered=false;
  for(let distance=size*.65;distance<Math.hypot(n.w,n.h);distance+=step){
    const i=Math.floor((point[0]+dx*distance-x0)/du),j=Math.floor((point[1]+dy*distance-y0)/dv);
    if(i<0||j<0||i>=nx||j>=ny){if(entered)break;continue;}
    entered=true;
    if(cell(i,j).z>point[2]+size*.72+rise*distance)return false;
  }
  return true;
}
function sampleAnimation(p,n,terrain,samples,project){
  const cubes=samples.flatMap((group,j)=>group.arrivals.map(at=>({group,j,at})));
  if(p.orbitMesh){
    const ink=facetWriter(p,n,project);
    for(const {group,j,at} of cubes)cube(p,n,flightPath(group,at,sampleTime(p.elapsedMs||0,j,at)),group.grain,at.tint,ink);
    return;
  }
  const layers=new Map();
  for(const {at} of cubes){
    if(layers.has(at.tint))continue;
    layers.set(at.tint,[1,2,0].map(i=>p.element('path',{fill:sand[at.tint][i],stroke:'none','pointer-events':'none'})));
  }
  const cosPitch=clamp(Math.abs(project([0,0,1])[1]-project([0,0,0])[1])/p.k,.05,1);
  const rise=Math.sqrt(1-cosPitch*cosPitch)/cosPitch;
  let frame=-1,lastState='';
  p.animate(ms=>{
    const current=Math.floor(ms/(p.detail===0?110:40));
    if(current===frame)return;
    frame=current;
    const phase=(ms/1000+8.8)%22.4;
    const opacity=eased(Math.min(phase,22.4-phase)/.5).toFixed(2);
    const states=cubes.map(({j,at})=>sampleTime(ms,j,at));
    const signature=opacity+' '+states.map(t=>t.toFixed(4)).join(' ');
    if(signature===lastState)return;
    lastState=signature;
    const paths=new Map([...layers.keys()].map(tint=>[tint,[[],[],[]]]));
    for(let i=0;i<cubes.length;i++){
      const {group,at}=cubes[i];
      const pt=flightPath(group,at,states[i]);
      if(!aboveRidge(p,n,terrain,pt,group.grain,rise))continue;
      visibleCube(n,p,pt,group.grain).forEach((face,i)=>paths.get(at.tint)[i].push(path(face.map(project))));
    }
    for(const [tint,inks] of layers)for(let i=0;i<3;i++){
      inks[i].setAttribute('d',paths.get(tint)[i].join(''));
      inks[i].setAttribute('opacity',opacity);
    }
  });
}

function guide(p,region,base) {
  const y=region.y,track=[[.585,y,14],[.647,y,16.3],[.704,y,16.8],[.751,y,17.1],[.790,y,16.0]];
  p.strokes([track.map(([x,y,z])=>[x,y-.012,z]),track.map(([x,y,z])=>[x,y+.012,z])],'#64949c',1,.84);
  for(const x of [.666,.754]){
    p.box(x-.006,y-.017,x+.006,y+.017,base,16.5,M.zinc);
  }
  p.line(track.map(([x,y,z])=>[x,y,z+.2]),region.paint,p.detail?1.28:.85);
}

export function drawPopulationSets(p,top,n) {
  const farm=n.id===farmSource||/^ГС\s+ВСХП$/i.test(n.label?.trim()||'');
  p.pavement(M.midnight);
  const base=6.45,project=projection(p);
  p.solid(cutPlan(.035,.035,.966,.965,.06),3.81,base, farm?moss:bronze,{roof:'#283a48',rim:farm?'#a0ba92':'#b09a84'});
  const terrain=makeTerrain(n,top,farm,p.detail);
  const palette=farm?crops:sand;
  // Keep the focus bounds on the full mound even though the SVG uses preprojected facet batches.
  p.point([.35,.49,top]);
  const mountain=()=>drawTerrain(p,n,terrain,palette,project);
  if(farm){
    mountain();
    const dashes=[];
    for(let i=0;i<(p.detail===2?12:6);i++){
      const x=.09+(i/(p.detail===2?12:6))*.82;
      dashes.push([[x,.946,base+.09],[x+.022,.946,base+.09]]);
    }
    p.strokes(dashes,'#bcce9d',.9);
    return;
  }
  const samples=sampledGrains(n,terrain);
  const all=[[.35,.49,mountain]];
  for(const group of samples){
    all.push([.836,group.region.y,()=>{
      bed(p,group.region,base);
      const ink=facetWriter(p,n,project);
      for(const item of group.standing)cube(p,n,item.to,group.grain,item.tint,ink);
      ink.finish();
    }]);
    all.push([.675,group.region.y,()=>guide(p,group.region,base)]);
  }
  p.layer(all);
  sampleAnimation(p,n,terrain,samples,project);
}
