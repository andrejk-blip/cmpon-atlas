// Service runs in section coordinates: distance along the island edge, distance into
// the gallery, distance below the deck. The same junctions are used in each depth pass.
const water={edge:'#152e3b',body:'#43828a',light:'#94c8c0',band:'#83b1af'};
const heat={edge:'#382f36',body:'#a16c51',light:'#d7aa82',band:'#bc9075'};
const steel={edge:'#1d303b',body:'#637a82',light:'#adbbba',band:'#97a8a6'};
const TAU=Math.PI*2;
const clamp=(v,l,r)=>Math.max(l,Math.min(r,v));
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const unitRings=[8,12,16].map(count=>Array.from({length:count},(_,i)=>[Math.cos(TAU*i/count),Math.sin(TAU*i/count)]));
const circuit={
  water:{inset:.103,z:.143,diameter:.0075},
  heat:{inset:.117,z:.169,diameter:.0053},
  lower:{inset:.020,z:.175,diameter:.0044},
  tray:{inset:.064,z:.157,width:.012}
};
const bayTools=new WeakMap();

function layout(bay){
  let tools=bayTools.get(bay);
  if(tools&&tools.lowMotion===Boolean(bay.lowDetail))return tools;
  const {a,b,at}=bay,w=b-a;
  const span=Math.abs(bay.pixels);
  const scale=Math.max(Math.abs(bay.hy),span/w);
  const lod=bay.lowDetail||span<34||bay.face<.20?0:span<90?1:2;
  const sideLength=bay.sideLength??Infinity;
  // The straight portions of two perpendicular trunks meet at their common inset, inside the corner column.
  const extent=inset=>[Math.max(a-.006,inset),Math.min(b+.006,sideLength-inset)];
  const reach=(f,inset)=>{
    const [l,r]=extent(inset);
    return clamp(a+w*f,l+.007,Math.max(l+.007,r-.007));
  };
  const branch=reach(bay.spill?.155:bay.style==='pump'?.49:bay.i%2?.63:.38,circuit.water.inset);
  const returnTap=reach(bay.spill?.84:bay.i%2?.74:.30,circuit.heat.inset);
  const offset=branch+w*.052;
  const cableTap=reach(bay.spill?.81:.73,circuit.tray.inset);
  tools={at,a,b,w,scale,lod,extent,branch,offset,returnTap,cableTap,spill:bay.spill,
    phase:bay.i+bay.side*3,style:bay.style,lowMotion:Boolean(bay.lowDetail)};
  bayTools.set(bay,tools);return tools;
}

function pen(c,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function polyline(c,t,points,color,width){
  c.beginPath();c.moveTo(...t.at(...points[0]));
  for(let i=1;i<points.length;i++)c.lineTo(...t.at(...points[i]));
  pen(c,color,width);
}
function face(c,t,points,color){
  c.beginPath();c.moveTo(...t.at(...points[0]));
  for(let i=1;i<points.length;i++)c.lineTo(...t.at(...points[i]));
  c.closePath();c.fillStyle=color;c.fill();
}
function smoothLine(c,t,points,lift=0){
  const at=v=>t.at(v[0],v[1],v[2]-lift);
  c.beginPath();c.moveTo(...at(points[0]));
  for(let i=1;i<points.length-1;i++){
    const prev=points[i-1],corner=points[i],next=points[i+1];
    // Distances are isotropic in these world coordinates. Tight bends remain inside short spools.
    const distance=(v,w)=>Math.hypot(v[0]-w[0],v[1]-w[1],v[2]-w[2]);
    const d1=distance(corner,prev),d2=distance(corner,next);
    const bend=Math.min(.006,d1*.35,d2*.35);
    const t1=d1?bend/d1:0,t2=d2?bend/d2:0;
    c.lineTo(...at(between(corner,prev,t1)));c.quadraticCurveTo(...at(corner),...at(between(corner,next,t2)));
  }
  c.lineTo(...at(points[points.length-1]));
}
function tube(c,t,points,paint,diameter) {
  const size=clamp(t.scale*diameter,t.lod?.82:.57,22);
  smoothLine(c,t,points);
  if(t.lod)pen(c,paint.edge,size+clamp(t.scale*.0014,.66,3.8));
  pen(c,paint.body,size);
  if(t.lod){
    smoothLine(c,t,points,diameter*.21);
    pen(c,paint.light,Math.max(.5,size*.20));
  }
}

// A flange is perpendicular to the pipe in world space. axis is 0 for a perimeter
// main, 1 for a branch running into the gallery, and 2 for a vertical riser.
function circleInPlane(center,axis,r,along,cosine,sine){
  const a=[...center];a[axis]+=along;
  a[(axis+1)%3]+=r*cosine;a[(axis+2)%3]+=r*sine;
  return a;
}
function flange(c,t,center,axis,r,paint){
  const sample=unitRings[t.lod===2?1:0];
  const front=sample.map(([x,y])=>circleInPlane(center,axis,r,.0008,x,y));
  const back=sample.map(([x,y])=>circleInPlane(center,axis,r,-.0008,x,y));
  polyline(c,t,[...back,back[0]],paint.edge,Math.max(.8,t.scale*.0019));
  polyline(c,t,[...front,front[0]],paint.band,Math.max(.8,t.scale*.00165));
  if(t.lod===2&&t.scale*r>3.1){
    const bolts=[];
    for(let i=0;i<8;i+=2){
      const [x,y]=unitRings[0][i],s=circleInPlane(center,axis,r,.001,x,y);
      const e=[...s];e[axis]+=.0014;
      bolts.push([s,e]);
    }
    multiStroke(c,t,bolts,'#d0cdc0',clamp(t.scale*.0009,.6,1.9));
  }
}
function multiStroke(c,t,parts,color,width){
  c.beginPath();
  for(const path of parts){
    c.moveTo(...t.at(...path[0]));
    for(let i=1;i<path.length;i++)c.lineTo(...t.at(...path[i]));
  }
  pen(c,color,width);
}
function coupling(c,t,at,axis,r,paint){
  if(t.lod)flange(c,t,at,axis,r,paint);
}

function mainLine(c,t,name,paint){
  const {inset,z,diameter}=circuit[name],[l,r]=t.extent(inset);
  if(r<=l)return;
  const path=[[l,inset,z]];
  const joint=t.a+t.w*.78;
  if(name==='water'&&!t.spill&&t.phase%3===0&&joint-.016>l&&joint+.017<r){
    // Expansion lyre: all four elbows and its return leg are continuous with the main.
    path.push([joint-.016,inset,z],[joint-.016,inset+.011,z],
      [joint+.016,inset+.011,z],[joint+.016,inset,z]);
  }
  path.push([r,inset,z]);tube(c,t,path,paint,diameter);
  if(t.lod){
    const splice=l+(r-l)*.19;
    coupling(c,t,[splice,inset,z],0,diameter*.71,paint);
    if(t.lod===2&&r-l>.085)coupling(c,t,[l+(r-l)*.92,inset,z],0,diameter*.66,paint);
  }
  const tap=name==='water'?t.branch:t.returnTap;
  tube(c,t,[[tap,inset,z],[tap,.084,z]],paint,diameter*.73);
  coupling(c,t,[tap, .088,z],1,diameter*.56,paint);
}

function crossing(bay){
  // In a spillway the lower main and the cable tray go behind the throat. No utility crosses the opening at its mouth.
  const width=bay.w;
  return [bay.a+width*.255,bay.a+width*.745];
}
function divertedRun(c,t,layer,source,diameter,paint){
  const {inset,z}=source,[l,r]=t.extent(inset);
  if(!t.spill){
    if(layer==='front'&&r>l)tube(c,t,[[l,inset,z],[r,inset,z]],paint,diameter);
    return;
  }
  const [ul,ur]=crossing(t),u1=clamp(ul,l,r),u2=clamp(ur,l,r);
  if(layer==='front'){
    if(u1>l)tube(c,t,[[l,inset,z],[u1-.004,inset,z],[u1,.034,z]],paint,diameter);
    if(r>u2)tube(c,t,[[u2,.034,z],[u2+.004,inset,z],[r,inset,z]],paint,diameter);
  }else if(layer==='middle'){
    for(const u of [u1,u2])tube(c,t,[[u,.034,z],[u,.084,z]],paint,diameter);
  }else{
    tube(c,t,[[u1,.084,z],[u1,.094,z],[u2,.094,z],[u2,.084,z]],paint,diameter);
  }
}

function utilityBox(c,t,l,r,back,front,upper,lower){
  face(c,t,[[l,back,upper],[r,back,upper],[r,front,upper],[l,front,upper]],'#78878b');
  face(c,t,[[l,back,upper],[l,front,upper],[l,front,lower],[l,back,lower]],'#425760');
  face(c,t,[[r,back,upper],[r,front,upper],[r,front,lower],[r,back,lower]],'#344953');
  face(c,t,[[l,front,upper],[r,front,upper],[r,front,lower],[l,front,lower]],'#526775');
  if(t.lod){
    const u=(l+r)/2;
    polyline(c,t,[[u,front,upper+.001],[u,front,lower-.001]],'#344651',.75);
    polyline(c,t,[[l+.0015,front,upper+.001],[r-.0015,front,upper+.001]],'#b2b6ab',.68);
  }
}
function shutoff(c,t){
  const u=t.offset,z=.129,inset=.050;
  const pad=.0056;
  tube(c,t,[[u,inset,z+.0049],[u,inset,z-.0049]],steel,.0089);
  // A stem comes forward from a real vertical spool on the branch. Its handwheel sits on the end of the stem.
  tube(c,t,[[u,inset,z],[u,.041,z]],heat,.0022);
  coupling(c,t,[u,inset,z-pad],2,.0057,steel);
  coupling(c,t,[u,inset,z+pad],2,.0057,steel);
  const center=[u,.0406,z],radius=t.style==='pump'?.0061:.0049,sample=unitRings[t.lod===2?2:0];
  const ring=sample.map(([x,y])=>[u+radius*x,.0406+.001*y,z+radius*y]);
  const width=clamp(t.scale*.0014,.75,2.7);
  polyline(c,t,[...ring,ring[0]],'#643f3d',width+1.15);
  polyline(c,t,[...ring,ring[0]],'#dd8e6e',width);
  if(t.lod===2)multiStroke(c,t,[0,4,8,12].map(i=>[center,ring[i]]),'#e2a789',Math.max(.6,width*.68));
}
function waterBranch(c,t,layer){
  const u=t.branch,v=t.offset,z=circuit.water.z;
  if(layer==='middle'){
    // Two outlets of one tee: an upward supply to this machine and a descending feed to the shared lower main.
    tube(c,t,[[u,.084,z],[u,.071,z],[v,.071,z],[v,.050,z],[v,.034,z]],water,.0055);
    tube(c,t,[[v,.050,z],[v,.050,.114],[v,.055,.111],[v,.075,.111]],water,.0047);
    utilityBox(c,t,v-.0046,v+.0046,.080,.075,.106,.116);
    if(t.lod)shutoff(c,t);
    if(t.lod===2){
      coupling(c,t,[v,.077,.111],1,.0039,steel);
      coupling(c,t,[v,.063,z],1,.0046,water);
    }
  }else if(layer==='front'){
    const lower=circuit.lower;
    tube(c,t,[[v,.034,z],[v,.026,z],[v,.026,lower.z-.006],[v,lower.inset,lower.z]],water,.0045);
    coupling(c,t,[v,.026,.1535],2,.0038,steel);
  }
}

function heatBranch(c,t){
  const u=t.returnTap,z=circuit.heat.z;
  // The change of level and the bolted connection on the service casing are on the same copper circuit.
  tube(c,t,[[u,.084,z],[u,.074,z],[u,.074,.144],[u,.065,.144]],heat,.0041);
  utilityBox(c,t,u-.0058,u+.0058,.065,.056,.139,.149);
  coupling(c,t,[u,.074,.159],2,.0034,heat);
  if(t.lod===2){
    const ribs=[];
    for(let i=0;i<4;i++){
      const x=u-.0045+i*.0028;
      ribs.push([[x,.0558,.1401],[x,.0558,.1465]]);
    }
    multiStroke(c,t,ribs,'#bd9c80',Math.max(.55,t.scale*.00061));
  }
}

const fiber='#a399ba',power='#c49d68';
function ladderTray(c,t,from,to,inset){
  if(to-from<=.001)return;
  const z=circuit.tray.z,w=circuit.tray.width;
  const far=inset+w*.5,near=inset-w*.5;
  if(t.lod===0){
    polyline(c,t,[[from,inset,z],[to,inset,z]],'#796979',Math.max(.60,t.scale*.0025));return;
  }
  const rail=t.scale*.00125;
  const n=Math.max(2,Math.min(17,Math.round((to-from)/(t.lod===2?.012:.026))));
  const ladder=[];
  for(let i=1;i<n;i++){
    const u=from+(to-from)*i/n;
    ladder.push([[u,near,z],[u,far,z]]);
  }
  multiStroke(c,t,ladder,'#677482',clamp(rail,.52,2.8));
  for(const [d,color] of [[far,'#829094'],[near,'#545f6e']]){
    polyline(c,t,[[from,d,z-.001],[to,d,z-.001]],color,clamp(rail*1.35,.67,3.2));
  }
  const lines=[[inset-.0027,fiber],[inset+.001,power]];
  if(t.lod===2)lines.push([inset+.0039,'#536672']);
  for(const [depth,paint] of lines){
    const route=[[from,depth,z-.0021],[to,depth,z-.0021]];
    polyline(c,t,route,paint,clamp(rail*.88,.50,2.6));
  }
}
function cableNetwork(c,t,layer){
  const {inset,z}=circuit.tray,[l,r]=t.extent(inset);
  if(r<=l)return;
  if(t.spill){
    const [ul,ur]=crossing(t),u1=clamp(ul,l,r),u2=clamp(ur,l,r);
    const rear=.109;
    if(layer==='rear')ladderTray(c,t,u1,u2,rear);
    if(layer==='middle'){ladderTray(c,t,l,u1,inset);ladderTray(c,t,u2,r,inset);}
    if(layer==='middle'||layer==='rear'){
      const wires=t.lod?[
        [-.006,'#545f6e',.00135,-.001],[-.0027,fiber,.00115,-.0021],
        [.001,power,.00115,-.0021],[.006,'#829094',.00135,-.001]
      ]:[[0,'#796979',.0025,0]];
      if(t.lod===2)wires.push([.0039,'#536672',.001,-.0021]);
      for(const [u,sign] of [[u1,1],[u2,-1]]){
        for(const [offset,color,gauge,lift] of wires){
          // Bevels keep the spacing of each conductor around both changes of direction.
          const crossU=u+sign*offset;
          const path=layer==='middle'?[[u,inset+offset,z+lift],[crossU,inset+offset+.005,z+lift],[crossU,.084,z+lift]]:
            [[crossU,.084,z+lift],[crossU,rear+offset-.005,z+lift],[u,rear+offset,z+lift]];
          polyline(c,t,path,color,clamp(t.scale*gauge,.47,3));
        }
        if(t.lod===2){
          const d=layer==='middle'?.077:.094;
          polyline(c,t,[[u-.006,d,z],[u+.006,d,z]],'#687783',clamp(t.scale*.001,.51,2));
        }
      }
    }
  }else if(layer==='middle'){
    ladderTray(c,t,l,r,inset);
  }
  if(layer!=='middle'||t.lod===0)return;
  const u=t.cableTap;
  utilityBox(c,t,u-.006,u+.006,.083,.074,.119,.132);
  const makeBranch=(d,paint,du)=>{
    const route=[[u+du,d,z-.0021],[u+du,.080,z-.0021],[u+du,.080,.133],[u+du,.078,.1318]];
    smoothLine(c,t,route);pen(c,paint,clamp(t.scale*.0015,.65,2.85));
  };
  makeBranch(inset-.0027,fiber,-.0017);makeBranch(inset+.001,power,.0017);
  if(t.lod===2){
    const supports=[];
    for(const f of [.15,.88]){
      const x=l+(r-l)*f;
      if(t.spill&&Math.abs((x-t.a)/t.w-.5)<.29)continue;
      supports.push([[x,inset+.015,z+.012],[x,inset+.015,z+.001],[x,inset-.008,z+.001]],
        [[x,inset+.015,z+.010],[x,inset-.006,z+.001]]);
    }
    if(supports.length)multiStroke(c,t,supports,'#72878a',clamp(t.scale*.00116,.61,2.5));
  }
}

export function paintUtilityLayer(c,bay,layer) {
  const t=layout(bay);
  if(Math.abs(bay.pixels)<8)return;
  c.save();c.lineCap='round';c.lineJoin='round';
  if(layer==='rear'){
    mainLine(c,t,'heat',heat);mainLine(c,t,'water',water);
    divertedRun(c,t,layer,circuit.lower,circuit.lower.diameter,water);
    cableNetwork(c,t,layer);
  }else if(layer==='middle'){
    divertedRun(c,t,layer,circuit.lower,circuit.lower.diameter,water);
    heatBranch(c,t);cableNetwork(c,t,layer);waterBranch(c,t,layer);
  }else if(layer==='front'){
    divertedRun(c,t,layer,circuit.lower,circuit.lower.diameter,water);
    waterBranch(c,t,layer);
    if(t.lod){
      const [l,r]=t.extent(circuit.lower.inset);
      const x=l+(r-l)*(t.spill?.12:.82);
      coupling(c,t,[x,circuit.lower.inset,circuit.lower.z],0,.0036,steel);
    }
  }
  c.restore();
}
