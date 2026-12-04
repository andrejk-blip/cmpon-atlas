import {cutPlan, material as M} from '../neoseoul-geometry.js?v=sky1';

const address={incoming:.22,paired:.405,signal:'#6de5e7',cube:['#b8faf1','#58c5cb','#288692','#ddfff7']};
const population={incoming:.78,paired:.595,signal:'#e8b56f',cube:['#ffda9d','#e9a364','#ad674c','#ffe9b6']};
const indigo=['#555975','#464c68','#2f354c','#88829d'];
const mint='#bdffe0';
const trackZ=6.9;
const fmt=v=>v.toFixed(2);
const clip=v=>Math.min(1,Math.max(0,v));
const blend=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const svgPoint=s=>s.map(fmt).join(',');
const polyPath=(p,pts)=>'M'+pts.map(v=>svgPoint(p.point(v))).join('L')+'Z';

function trackPlan(s){
  const anchors=[[.052,s.incoming],[.235,s.incoming],[.418,s.paired],[.938,s.paired]];
  return [...anchors.map(([x,y])=>[x,y-.068]),...anchors.slice().reverse().map(([x,y])=>[x,y+.068])];
}

function sorterDeck(p,s){
  p.solid(trackPlan(s),4.15,trackZ,M.steel,{roof:'#334753',rim:'#76929b'});
  const midpoints=[[.056,s.incoming],[.235,s.incoming],[.418,s.paired],[.935,s.paired]];
  const rails=[-.056,.056].map(offset=>midpoints.map(([x,y])=>[x,y+offset,trackZ+.08]));
  p.strokes(rails,s.signal,p.detail?1.25:.9);
  if(p.detail){
    const slats=[];
    for(let i=0;i<17;i++){
      const x=.074+i*.052,y=blend(s.incoming,s.paired,clip((x-.235)/.183));
      slats.push([[x,y-.041,trackZ+.09],[x,y+.041,trackZ+.09]]);
    }
    p.strokes(slats,'#61737a',.67);
  }
  if(p.detail===2){
    for(const x of [.12,.78,.85]){
      const y=x<.23?s.incoming:s.paired;
      p.strokes([[[x-.013,y-.028,trackZ+.13],[x,y,trackZ+.13],[x-.013,y+.028,trackZ+.13]]],s.signal,.83);
    }
  }
}

function feeder(p,s){
  const y=s.incoming,near=p.co>=0?1:-1;
  p.solid(cutPlan(.047,y-.116,.194,y+.116,.15),3.88,5.6,indigo);
  // A shaped inlet surrounds the carrier on three sides and opens toward the measuring bench.
  p.box(.046,y-.112,.09,y+.112,5.6,12.9,M.zinc);
  for(const a of [-1,1]){
    const side=y+a*.087;
    p.box(.068,side-.014,.175,side+.014,5.6,11.0,indigo);
    p.line([[.075,side,11.1],[.174,side,11.1]],s.signal,1.3);
  }
  if(!p.detail)return;
  p.box(.056,y-.069,.085,y+.069,12.92,13.55,M.steel);
  const markY=y+near*.111,stamp=(u,h)=>[u,markY,h];
  const mark=s===address?
    [[stamp(.061,8.4),stamp(.072,9.85),stamp(.083,8.4)],[stamp(.063,8.5),stamp(.063,7.1),stamp(.08,7.1),stamp(.08,8.5)]]:
    [[stamp(.060,7.5),stamp(.068,7.5)],[stamp(.073,7.5),stamp(.082,7.5)],[stamp(.067,9.0),stamp(.076,9.0)]];
  p.strokes(mark,s.signal,.87);
}

// Each beam has depth along x. The open portal exposes both address readers from either side.
function section(p,x,d,outer,inner,tint){
  const a=[outer[0],outer[1],inner[1],inner[0]];
  const side=(dx)=>a.map(([y,z])=>[x+dx,y,z]);
  const dark='#2a3d4c',rim='#89a2ab';
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    p.face([[x-d,...a[i]],[x+d,...a[i]],[x+d,...a[j]],[x-d,...a[j]]],i===0?'#889da8':dark);
  }
  p.face(side(p.si<0?-d:d),tint,rim,.52);
}

function portal(p,top){
  const x=.532,d=.043;
  const outer=[[.122,4.2],[.122,top*.57],[.28,top*.91],[.41,top],[.59,top],[.72,top*.91],[.878,top*.57],[.878,4.2]];
  const inner=[[.174,4.2],[.174,top*.55],[.315,top*.81],[.43,top*.89],[.57,top*.89],[.685,top*.81],[.826,top*.55],[.826,4.2]];
  const face=x+(p.si<0?-d:d);
  for(let i=0;i<outer.length-1;i++){
    const tint=i<3?'#718a9b':i===3?'#b4bec2':'#918990';
    section(p,x,d,[outer[i],outer[i+1]],[inner[i],inner[i+1]],tint);
    const signal=i<3?address.signal:i>3?population.signal:mint;
    const inset=k=>[face,blend(outer[k][0],inner[k][0],.72),blend(outer[k][1],inner[k][1],.72)];
    p.line([inset(i),inset(i+1)],signal,1.18);
  }
  for(const s of [address,population]){
    const y=s.incoming<.5?.15:.85;
    p.solid(cutPlan(.449,y-.065,.621,y+.065,.18),3.95,6.65,M.zinc);
    p.solid(cutPlan(.474,y-.044,.598,y+.044,.18),6.6,8.7,indigo);
    p.box(.509,s.paired-.017,.556,s.paired+.017,top*.69,top*.895,M.zinc);
    p.solid(cutPlan(.49,s.paired-.045,.574,s.paired+.045,.18),top*.65,top*.70,indigo,{roof:'#92a4b0'});
    p.strokes([[[.492,s.paired-.028,top*.648],[.569,s.paired-.028,top*.648]],
      [[.492,s.paired+.028,top*.648],[.569,s.paired+.028,top*.648]]],s.signal,1.15);
  }
  if(p.detail===2){
    const seams=[];
    for(const i of [1,2,4,5]){
      for(const t of [.22,.48,.74]){
        const mid=(arr,k)=>blend(arr[i][k],arr[i+1][k],t);
        seams.push([[face,mid(outer,0),mid(outer,1)],[face,blend(mid(outer,0),mid(inner,0),.43),blend(mid(outer,1),mid(inner,1),.43)]]);
      }
    }
    p.strokes(seams,'#c7c7bc',.64);
  }
}

function signature(p,x,y,z,s,w,h){
  const point=(a,b)=>[x+a*w,y+b*h,z+.05];
  if(s===address)return [[point(-.6,.25),point(-.6,-.18),point(0,-.68),point(.60,-.18),point(.60,.34),point(-.32,.34)]];
  return [[point(-.7,.32),point(-.15,.32)],[point(.08,.32),point(.65,.32)],[point(-.36,-.31),point(.28,-.31)]];
}

function cube(p,n,x,y,s){
  const half=2.15,w=half/n.w,h=half/n.h,z=trackZ+.22,upper=z+2*half;
  if(p.orbitMesh){
    p.box(x-w,y-h,x+w,y+h,z,upper,s.cube);
    if(p.detail)p.strokes(signature(p,x,y,upper,s,w,h),'#355260',.7);
    return null;
  }
  const facets=[
    [[x-w,y-h,z],[x-w,y+h,z],[x-w,y+h,upper],[x-w,y-h,upper]],
    [[x+w,y-h,z],[x+w,y+h,z],[x+w,y+h,upper],[x+w,y-h,upper]],
    [[x-w,y-h,z],[x+w,y-h,z],[x+w,y-h,upper],[x-w,y-h,upper]],
    [[x-w,y+h,z],[x+w,y+h,z],[x+w,y+h,upper],[x-w,y+h,upper]],
    [[x-w,y-h,upper],[x+w,y-h,upper],[x+w,y+h,upper],[x-w,y+h,upper]]
  ];
  const group=p.element('g',{'pointer-events':'none','data-matching-source':s===address?'address':'population'});
  const add=attrs=>group.append(p.element('path',attrs));
  const surfaces=[[p.si>0?1:0,s.cube[2]],[p.co>0?3:2,s.cube[1]],[4,s.cube[0]]];
  for(const [index,fill] of surfaces)add({d:polyPath(p,facets[index]),fill,stroke:s.cube[3],'stroke-width':Math.min(.6,p.k*.11)});
  if(p.detail===2){
    const d=signature(p,x,y,upper,s,w,h).map(line=>'M'+line.map(v=>svgPoint(p.point(v))).join('L')).join('');
    add({d,fill:'none',stroke:'#355260','stroke-width':Math.max(.5,Math.min(1.35,p.k*.27))});
  }
  return group;
}

function sourcePose(t,s){
  if(t<.44){
    const x=blend(.1,.532,smooth(t/.44));
    return [x,blend(s.incoming,s.paired,clip((x-.235)/.183)),trackZ+.22];
  }
  const x=t<.63?.532:blend(.532,.921,smooth((t-.63)/.37));
  return [x,s.paired,trackZ+.22];
}

function bracket(x){
  const z=trackZ+3.1;
  return [[x-.009,address.paired+.025,z],[x,address.paired+.06,z+.9],
    [x,population.paired-.06,z+.9],[x+.009,population.paired-.025,z]];
}

function pairedCargo(p,n,top){
  const offsets=[.10,.49,.81],baseTime=p.elapsedMs||0;
  if(p.orbitMesh){
    for(const offset of offsets){
      const t=(baseTime/9100+offset)%1;
      for(const s of [address,population]){
        const [x,y]=sourcePose(t,s);cube(p,n,x,y,s);
      }
      if(t>=.54)p.line(bracket(sourcePose(t,address)[0]),mint,1.25);
    }
    return;
  }
  const crew=offsets.map(offset=>{
    const handles=new Map();
    // Orthographic geometry translates rigidly. Only two group transforms change for a travelling pair.
    for(const s of (p.co>0?[address,population]:[population,address])){
      const base=sourcePose(offset,s);
      handles.set(s,{origin:p.point(base),group:cube(p,n,base[0],base[1],s)});
    }
    const tie=p.element('path',{fill:'none',stroke:mint,'stroke-width':Math.max(.85,Math.min(2.4,p.k*.32)),
      'stroke-linecap':'round','pointer-events':'none','data-matching-result':'pair'});
    return {offset,handles,tie};
  });
  const scans=p.detail>0?[address,population].map(s=>({s,path:p.element('path',{fill:'none',stroke:s.signal,'stroke-width':Math.max(.7,Math.min(1.9,p.k*.25)),'pointer-events':'none'})})):[];
  p.animate(ms=>{
    let reading=-1;
    for(const {offset,handles,tie} of crew){
      const t=(ms/9100+offset)%1;
      let pos;
      for(const s of [address,population]){
        pos=sourcePose(t,s);
        const point=p.point(pos),{origin,group}=handles.get(s);
        group.setAttribute('transform','translate('+fmt(point[0]-origin[0])+','+fmt(point[1]-origin[1])+')');
      }
      // The reading dwell precedes the lock. Both original objects remain visible along the outbound lane.
      const linked=t>=.54;
      tie.setAttribute('d',linked?'M'+bracket(pos[0]).map(v=>svgPoint(p.point(v))).join('L'):'');
      if(t>=.44&&t<.63)reading=(t-.44)/.19;
    }
    for(const {s,path} of scans){
      const sweep=.532+Math.sin(reading*Math.PI*2)*.018;
      const roof=top*.645,z=trackZ+4.53,y=s.paired;
      const paths=[[[.532,y,roof],[sweep,y-.032,z]],[[.532,y,roof],[sweep,y+.032,z]],[[sweep,y-.032,z],[sweep,y+.032,z]]];
      path.setAttribute('d',reading>=0?paths.map(line=>'M'+line.map(v=>svgPoint(p.point(v))).join('L')).join(''):'');
    }
  });
}

function resultRack(p){
  p.solid(cutPlan(.81,.125,.957,.265,.14),4.15,6.25,indigo);
  const h=10.4;
  for(const x of [.835,.937])p.box(x-.006,.188,x+.006,.211,6.25,h,M.zinc);
  p.box(.825,.166,.947,.226,h,h+.8,M.steel);
  // Two source chips and their link also remain legible on a stopped view.
  p.box(.835,.176,.863,.221,h+.8,h+3.5,address.cube);
  p.box(.91,.176,.938,.221,h+.8,h+3.5,population.cube);
  p.line([[.861,.193,h+2.55],[.872,.193,h+3.25],[.90,.193,h+3.25],[.911,.193,h+2.55]],mint,1.35);
  if(p.detail===2){
    const slots=[.85,.878,.906].map(x=>[[x,.14,6.36],[x+.013,.14,6.36]]);
    p.strokes(slots,'#92d5b6',1.25);
  }
}

export function drawAddressMatching(p,top,n){
  p.pavement();
  p.solid(cutPlan(.035,.058,.969,.942,.085),3.8,4.15,indigo,{roof:'#3a475a'});
  sorterDeck(p,address);sorterDeck(p,population);
  // Place the portal and both source hoppers at their real depth on every camera bearing.
  p.layer([
    [.11,address.incoming,()=>feeder(p,address)],
    [.11,population.incoming,()=>feeder(p,population)],
    [.53,.50,()=>portal(p,top)],
    [.885,.198,()=>resultRack(p)]
  ]);
  pairedCargo(p,n,top);
}
