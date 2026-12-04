import {accessSides,accessZones} from './access-zones.js?v=cutaway1';

// Small independently sortable spans let a nearby fence pass in front of one building
// while a distant section of the same precinct disappears behind it.
const compiled=new WeakMap();
const curbInset=2.1;
const metal=['#9caaa8','#5d767a','#334751','#566d72'];
const dark=['#4a6269','#304752','#20323e','#52656b'];
const bronze=['#d9b891','#a38168','#685855','#a48b78'];
const enamel=['#f0e2bb','#c6bdab','#858d88','#cec5a9'];
const signalAmber=['#d5934b','#ac7347','#81543c','#c48652'];
function parcel(zone,edge,from,to,type,index){
  const secure=zone.key==='secure',gate=type==='gate';
  const depth=gate?(secure?19:8):secure?5:3.6;
  const top=secure?(gate?24:14):(gate?7:4);
  const {origin,tangent,inward,side}=edge,offset=(from+to)/2;
  const base=[origin[0]+tangent[0]*offset,origin[1]+tangent[1]*offset];
  const x0=origin[0]+tangent[0]*from,y0=origin[1]+tangent[1]*from;
  const x1=origin[0]+tangent[0]*to+depth*inward[0],y1=origin[1]+tangent[1]*to+depth*inward[1];
  return {id:`${zone.frame.id}/perimeter/${side}/${index}`,frameId:zone.frame.id,
    x:Math.min(x0,x1),y:Math.min(y0,y1),w:Math.abs(x1-x0),h:Math.abs(y1-y0),
    profile:['access-perimeter',top],
    accessPart:{zone:zone.key,type,side,base,tangent,inward,width:to-from,palette:zone.palette}};
}
export function accessPerimeterParts(sheet){
  if(compiled.has(sheet))return compiled.get(sheet);
  const parts=[];
  for(const zone of accessZones(sheet))for(const edge of accessSides(zone.rect)){
    const gates=zone.gates.filter(g=>g.side===edge.side).sort((a,b)=>a.offset-b.offset);
    let cursor=curbInset,index=0;
    function bays(end){
      const length=end-cursor;
      if(length<=0)return;
      const count=Math.ceil(length/(zone.key==='secure'?62:105)),step=length/count;
      for(let i=0;i<count;i++)parts.push(parcel(zone,edge,cursor+i*step,cursor+(i+1)*step,'span',index++));
    }
    for(const gate of gates){
      const from=gate.offset-gate.width/2,to=gate.offset+gate.width/2;
      bays(from);parts.push(parcel(zone,edge,from,to,'gate',index++));cursor=to;
    }
    bays(edge.length-curbInset);
  }
  compiled.set(sheet,parts);return parts;
}
// All detail uses physical dimensions in local coordinates along and inward from a source
// boundary. The SVG and orbit mesh painters receive exactly the same world geometry.
function localTools(p,n){
  const {base,tangent,inward}=n.accessPart;
  const xy=(t,d)=>[(base[0]-n.x+t*tangent[0]+d*inward[0])/n.w,(base[1]-n.y+t*tangent[1]+d*inward[1])/n.h];
  const point=([t,d,z])=>[...xy(t,d),z];
  const slab=(plan,z0,z1,m)=>p.solid(plan.map(([t,d])=>xy(t,d)),z0,z1,m);
  const box=(a,b,c,d,z0,z1,m)=>slab([[a,b],[c,b],[c,d],[a,d]],z0,z1,m);
  const face=(points,color)=>p.face(points.map(point),color);
  const line=(points,color,width=.85)=>p.line(points.map(point),color,width);
  const layer=entries=>p.layer(entries.map(([t,d,draw])=>[...xy(t,d),draw]));
  return {box,face,slab,line,layer};
}
function secureSpan(g,a){
  const {width,palette}=a,l=-width/2,r=width/2,d=curbInset;
  const {box,face,slab,line,layer}=g;
  box(l,d-.84,r,d+.84,.13,1.35,dark);
  // The rail has real open bays. Angled fins catch the light when the camera rotates.
  // No opaque plane is substituted for glass in WebGL or the software renderer.
  const post=Math.min(1.05,width*.06);
  const work=[[l+post,d,()=>{
    box(l,d-1.42,l+post*2,d+1.42,1.34,13.2,metal);
    box(l,d-1.43,l+post*2,d+1.43,10.8,11.75,bronze);
    box(l,d-1.45,l+post*2,d+1.45,12.85,13.7,enamel);
  }]];
  const fins=Math.min(5,Math.max(1,Math.floor(width/9)));
  for(let i=0;i<fins;i++){
    const t=l+width*(.12+.48*(i+.5)/fins),h=10.4-1.65*i/Math.max(1,fins-1);
    work.push([t,d,()=>{
      slab([[t-1.22,d+1.08],[t-.56,d-1.02],[t+1.1,d-.72],[t+.51,d+1.18]],1.35,h,metal);
      face([[t-.56,d-1.03,h-1.1],[t+1.1,d-.73,h-1.1],[t+1.1,d-.73,h],[t-.56,d-1.03,h]],palette.trim);
    }]);
  }
  work.push([0,d,()=>{
    box(l,d-.41,r,d+.41,8.05,8.78,dark);
    box(l,d-.64,r,d+.64,12.04,13.05,metal);
    line([[l+1.5,d,13.13],[r-1.5,d,13.13]],palette.light,.9);
  }]);
  layer(work);
}
function lightSpan(g,a){
  const {palette,width,zone}=a,l=-width/2,r=width/2,d=curbInset;
  const ribbon=zone==='gateway'?1.46:zone==='channel'?1.15:.87;
  // Flush inlay carries the district colour across the whole side, interrupted at entries.
  g.face([[l,d-ribbon,.17],[r,d-ribbon,.17],[r,d+ribbon,.17],[l,d+ribbon,.17]],palette.trim);
  g.line([[l,d,.25],[r,d,.25]],palette.edge,zone==='gateway'?1.18:.85);
  const count=zone==='open'?2:3;
  const posts=[];
  for(let i=0;i<count;i++){
    const t=l+1.2+i*(width-2.4)/count,top=zone==='open'?1.9:zone==='gateway'?3.95:3.05;
    posts.push([t,d,()=>{
      g.box(t-1.12,d-.89,t+1.12,d+.89,.15,top-.68,dark);
      g.face([[t-1.12,d-.89,top],[t+1.12,d-.89,top],[t+1.12,d+.89,top],[t-1.12,d+.89,top]],palette.light);
      g.line([[t-1.1,d-.9,top-.55],[t+1.1,d-.9,top-.55]],palette.edge,.75);
    }]);
  }
  g.layer(posts);
}
function bollard(g,t,d,top,palette){
  g.box(t-1.05,d-.95,t+1.05,d+.95,.12,top,dark);
  g.box(t-1.02,d-.92,t+1.02,d+.92,top-.8,top,metal);
  g.face([[t-1,d-.92,top+.03],[t+1,d-.92,top+.03],[t+1,d+.92,top+.03],[t-1,d+.92,top+.03]],palette.light);
}
function softEntry(g,a){
  const {width,palette,zone}=a,l=-width/2,r=width/2;
  // The central pavement is clear. Two short returns mark a gentle threshold in plan.
  for(const sign of [-1,1]){
    const t=sign*(width/2-2);
    g.face([[t-.72,1.2,.12],[t+.72,1.2,.12],[t+.72,7.5,.12],[t-.72,7.5,.12]],palette.trim);
  }
  for(let i=0;i<4;i++){
    const t=-7+i*4.2;
    g.face([[t,3.8,.18],[t+2.5,3.8,.18],[t+2.5,4.7,.18],[t,4.7,.18]],palette.trim);
  }
  const turn=zone==='gateway'?6.85:zone==='channel'?5.2:3.3;
  g.layer([[l+1.75,2,()=>bollard(g,l+1.75,2,turn,palette)],
    [r-1.75,2,()=>bollard(g,r-1.75,2,turn,palette)]]);
}
function boom(g,start,end,d,z,slope){
  // A pivoting striped beam uses enclosed faces, including its thickness edge-on.
  for(let i=0;i<6;i++){
    const a=start+(end-start)*i/6,b=start+(end-start)*(i+1)/6;
    const h=z+slope*i/6,k=z+slope*(i+1)/6;
    const paint=i%2?enamel:signalAmber;
    g.face([[a,d-.53,h],[b,d-.53,k],[b,d-.53,k+1.64],[a,d-.53,h+1.64]],paint[1]);
    g.face([[a,d+.53,h],[b,d+.53,k],[b,d+.53,k+1.64],[a,d+.53,h+1.64]],paint[2]);
    g.face([[a,d-.53,h+1.64],[b,d-.53,k+1.64],[b,d+.53,k+1.64],[a,d+.53,h+1.64]],paint[0]);
    if(i===5)g.face([[b,d-.53,k],[b,d+.53,k],[b,d+.53,k+1.64],[b,d-.53,k+1.64]],paint[0]);
  }
}
function secureEntry(g,a){
  const {palette,width,side}=a,l=-width/2,r=width/2,d=curbInset;
  const {slab,box,line,face}=g;
  const cabinLeft=l+1.4,cabinRight=l+16.3;
  // Road paint, tactile paving and a slotted drain belong to this particular entrance.
  const patch=(t0,d0,t1,d1,z,ink)=>face([[t0,d0,z],[t1,d0,z],[t1,d1,z],[t0,d1,z]],ink);
  patch(-7.7,.12,15.3,18.75,.11,'#3b454b');
  patch(15.7,.12,r-.95,18.75,.12,'#666764');
  patch(-6.9,1.05,14.7,2.1,.19,'#cfbda2');
  patch(15.5,.4,16.3,18.5,.22,'#d7ad75');
  const lanePaint='#b4b2a1';
  face([[2.6,7.3,.22],[3.9,7.3,.22],[3.9,11.3,.22],[6,10.4,.22],[3.3,15.5,.22],[.5,10.4,.22],[2.6,11.3,.22]],lanePaint);
  for(let i=0;i<4;i++)patch(18.6+i*2.15,10.7,19.65+i*2.15,14.2,.22,'#bbaa82');
  patch(-6.9,17.1,14.9,18.28,.19,'#26343b');
  for(let i=0;i<9;i++)patch(-5.4+i*2.3,17.13,-5+i*2.3,18.22,.23,'#839493');
  // Warm-lit reception pavilion. The upper half is a walk-up counter with a view through
  // the office from either side. Its canopy projects into the lane without spanning it.
  function reception(){
    slab([[cabinLeft,2],[cabinRight-2,2],[cabinRight,4],[cabinRight,15.4],[cabinLeft,15.4]],.17,2.1,dark);
    box(cabinLeft+1.4,3.8,cabinRight-1.45,14.4,2.1,7.6,metal);
    box(cabinLeft+4.4,6.1,cabinLeft+8.8,9.3,7.6,9.1,bronze);
    box(cabinLeft+5,7.2,cabinLeft+8.5,8,9.1,11.6,dark);
    face([[cabinLeft+5.25,7.18,9.4],[cabinLeft+8.25,7.18,9.4],[cabinLeft+8.25,7.18,11.3],[cabinLeft+5.25,7.18,11.3]],'#a8d7ce');
    const details=[];
    for(const t of [cabinLeft+1.5,cabinRight-2.45])for(const v of [3.8,13.45]){
      details.push([t,v,()=>box(t,v,t+.98,v+.95,7.6,16.9,dark)]);
    }
    // Laminated corner lights wrap part of the window. Open transaction windows remain
    // visible through the remaining aperture in every rendering backend.
    const glass=['#accbc7','#58848a','#42646e','#7c9a9e'];
    details.push([cabinRight-2,7.3,()=>{
      box(cabinRight-1.95,4.3,cabinRight-1.62,9.2,7.6,16.8,glass);
      line([[cabinRight-1.60,4.7,12.4],[cabinRight-1.60,7.4,15.25]],'#afd2cb',.72);
    }]);
    details.push([cabinRight-3.85,4.12,()=>{
      box(cabinRight-5.8,3.93,cabinRight-1.8,4.27,7.6,16.8,glass);
      line([[cabinRight-5.4,3.9,12.95],[cabinRight-3.35,3.9,15.55]],'#afd2cb',.72);
    }]);
    // Quarter-width side screens preserve a clear line of sight through the counter.
    details.push([cabinLeft+1.6,7.8,()=>box(cabinLeft+1.4,5.6,cabinLeft+2.55,9.9,7.6,16.8,metal)]);
    g.layer(details);
    const canopy=[[l+.4,.55],[cabinRight+3.1,.55],[cabinRight+6,3.3],[cabinRight+2.1,17.8],[l+.4,17.8]];
    slab(canopy,16.8,18.75,bronze);
    line([[l+1,.58,17.55],[cabinRight+3,.58,17.55],[cabinRight+5.8,3.3,17.55]],palette.light,1.15);
    const left=cabinLeft+2,right=cabinRight-2.25;
    box(left-.55,4.3,right+.55,13.1,18.76,19.65,dark);
    face([[left,4.9,19.62],[right,4.9,19.62],[right,11.75,22.15],[left,11.75,22.15]],'#62878b');
    face([[left,11.75,22.15],[right,11.75,22.15],[right,11.75,19.63],[left,11.75,19.63]],'#3c5661');
    for(const t of [left,right])face([[t,4.9,19.62],[t,11.75,22.15],[t,11.75,19.62]],'#8aa3a3');
    for(const f of [.06,.34,.64,.94]){
      const t=left+(right-left)*f;
      line([[t,4.94,19.74],[t,11.75,22.25]],'#c5cbc0',.72);
    }
  }
  function barrier(){
    box(-10.7,d+1.15,-7,d+4.6,.2,7.65,dark);
    box(-10.85,d+1.1,-6.8,d+4.7,6.05,7.95,bronze);
    const raised=side==='south';
    boom(g,-8.7,raised?3.9:14.5,d+2.85,7.3,raised?14.4:2.6);
  }
  function reader(){
    const t=r-8.5;
    box(t-1.3,2.2,t+1.3,4.5,.2,9.05,dark);
    box(t-1.85,1.75,t+1.85,4.9,7.65,10.85,metal);
    face([[t-1.18,1.72,8.3],[t+1.18,1.72,8.3],[t+1.18,1.72,10.35],[t-1.18,1.72,10.35]],palette.light);
  }
  // The two flanking posts and the lane island mark separate vehicle and pedestrian entries.
  g.layer([[l+9.3,9.1,reception],[-.5,5,barrier],[r-8.5,3.5,reader],
    [r-1.4,2.3,()=>bollard(g,r-1.4,2.3,11.7,palette)],
    [r-1.4,11.7,()=>bollard(g,r-1.4,11.7,5.4,palette)]]);
}
export function drawAccessPerimeter(p,n){
  const a=n.accessPart,g=localTools(p,n);
  if(a.type==='gate')return a.zone==='secure'?secureEntry(g,a):softEntry(g,a);
  return a.zone==='secure'?secureSpan(g,a):lightSpan(g,a);
}

// Only the counter and the canopy occlude actors. Using the bounding box of a whole
// fixture would also hide staff in the vehicle opening and behind gaps in the fence.
export function accessOccluders(n,cam){
  const a=n.accessPart;
  if(a.type!=='gate'||a.zone!=='secure')return [];
  const left=-a.width/2,{base,tangent,inward}=a;
  const world=(t,d)=>[base[0]+t*tangent[0]+d*inward[0],base[1]+t*tangent[1]+d*inward[1]];
  function cover(plan,z0,z1){
    const floor=plan.map(([t,d])=>world(t,d));
    const points=floor.flatMap(p=>[cam.project(p,z0),cam.project(p,z1)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    function half(pts){
      const edge=[];
      for(const q of pts){while(edge.length>1&&cross(edge.at(-2),edge.at(-1),q)<=0)edge.pop();edge.push(q);}
      edge.pop();return edge;
    }
    const hull=half(points).concat(half(points.slice().reverse()));
    const xs=hull.map(p=>p[0]),ys=hull.map(p=>p[1]);
    const depth=floor.reduce((sum,p)=>sum+p[0]*cam.si+p[1]*cam.co,0)/floor.length;
    return {box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],hull,depth,kind:'access-perimeter'};
  }
  return [
    cover([[left+2.8,3.8],[left+14.85,3.8],[left+14.85,14.4],[left+2.8,14.4]],.17,7.6),
    cover([[left+.4,.55],[left+19.4,.55],[left+22.3,3.3],[left+18.4,17.8],[left+.4,17.8]],16.8,18.75)
  ];
}
