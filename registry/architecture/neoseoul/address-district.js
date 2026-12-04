import {material as M,cutPlan} from '../neoseoul-geometry.js?v=sky1';

// The title is a separate text cell. The datum for selection, flows and containment is its frame.
export const ADDRESS_ID='MjGOwNdFPr1vsU2m5obp-6';
export const ADDRESS_HEIGHT=60;
export function addressDistrictFootprint(owner){
  // The left side of this frame contains the independently selectable address-matching module.
  return {...owner,x:owner.x+owner.w*.695,y:owner.y+owner.h*.028,w:owner.w*.288,h:owner.h*.944};
}

const ns='http://www.w3.org/2000/svg';
const players=new WeakMap();
let drawingSerial=0;
const mix=(a,b,t)=>a+(b-a)*t;
const path=points=>'M'+points.map(p=>p.map(c=>c.toFixed(2)).join(',')).join('L');
function append(parent,tag,attributes){
  const child=document.createElementNS(ns,tag);
  for(const [name,value] of Object.entries(attributes))child.setAttribute(name,value);
  parent.append(child);return child;
}

// One affine basis serves every voxel. All screen geometry for its six possible faces is built once.
function projection(p){
  const o=p.point([.5,.5,8]),x=p.point([.6,.5,8]),y=p.point([.5,.6,8]),z=p.point([.5,.5,12]);
  const u=[(x[0]-o[0])*10,(x[1]-o[1])*10],v=[(y[0]-o[0])*10,(y[1]-o[1])*10];
  const h=[(z[0]-o[0])/4,(z[1]-o[1])/4];
  const delta=([a,b,c])=>[a*u[0]+b*v[0]+c*h[0],a*u[1]+b*v[1]+c*h[1]];
  const place=([a,b,c])=>{
    const [dx,dy]=delta([a-.5,b-.5,c-8]);return [o[0]+dx,o[1]+dy];
  };
  const cosPitch=Math.max(.001,Math.min(1,-h[1]/p.k));
  const sinPitch=Math.sqrt(1-cosPitch*cosPitch);
  const worldSpan=axis=>Math.hypot(axis[0],axis[1]/Math.max(.001,sinPitch))/p.k;
  const depthX=worldSpan(u)*p.si*cosPitch,depthY=worldSpan(v)*p.co*cosPitch;
  const depth=([x,y,z])=>x*depthX+y*depthY+z*sinPitch;
  return {place,delta,depth};
}
const colors=[
  ['#cee9e4','#4b9196','#25495c','#8ed8cc','#edffd8'],
  ['#b2d1e4','#6687a9','#34465f','#91b5d4','#c7f7ff'],
  ['#d3c7e4','#8d80a9','#4f4567','#b2a7d2','#fff0d3'],
  ['#ebcea4','#ae9371','#53495b','#d5ba93','#fff6c1']
];
function voxelTemplate(defs,p,delta,serial,tint){
  const id='address-block-'+serial+'-'+tint,shape=append(defs,'g',{id});
  const [cap,sun,shade,seam,lamp]=colors[tint];
  const lx=.057,ly=.032,high=5.17;
  const vertices=[[-lx,-ly,0],[lx,-ly,0],[lx,ly,0],[-lx,ly,0]];
  const low=vertices.map(delta),roof=vertices.map(([x,y])=>delta([x,y,high]));
  const edge=Math.max(.16,Math.min(.64,p.k*.19));
  function face(points,fill){append(shape,'path',{d:path(points)+'Z',fill,stroke:seam,'stroke-width':edge,'stroke-linejoin':'round'});}
  for(let i=0;i<4;i++){
    const j=(i+1)%4,[x,y]=vertices[i],[u,v]=vertices[j];
    if((v-y)*85*p.si-(u-x)*46*p.co<=0)continue;
    face([low[i],low[j],roof[j],roof[i]],(y===v)?shade:sun);
    if(p.detail){
      const windows=[.17,.54].map(a=>path([delta([mix(x,u,a),mix(y,v,a),2.95]),delta([mix(x,u,a+.22),mix(y,v,a+.22),2.95])]));
      append(shape,'path',{d:windows.join(''),stroke:lamp,'stroke-width':Math.max(.35,Math.min(1.6,p.k*.68)),fill:'none'});
    }
  }
  face(roof,cap);
  if(p.detail===2)append(shape,'path',{d:path([delta([-.031,-.018,high]),delta([.027,-.018,high]),delta([.027,.001,high])]),fill:'none',stroke:'#60798b','stroke-width':edge*1.35});
  return id;
}

function borough(){
  const stacks=[1,2,2,2,1, 2,3,4,3,2, 2,4,6,3,2, 1,3,4,3,2, 1,2,2,2,1];
  const blocks=[];
  // Fill each floor before the next to give the district actual roofs and walkable alleys.
  for(let floor=0;floor<6;floor++)for(let row=0;row<5;row++)for(let col=0;col<5;col++){
    if(stacks[row*5+col]>floor)blocks.push([.145+col*.177,.145+row*.178,8.0+floor*5.36]);
  }
  return blocks;
}
function lattices(){
  const outer=[],inner=[],edges=[];
  for(let i=0;i<8;i++){
    const x=i&1?1:-1,y=i&2?1:-1,z=i&4?1:-1;
    outer.push([.50+x*.382,.51+y*.204,30.7+z*20.8]);
    // A rotated inner cube makes the eight connecting diagonals visible from a shallow view as well.
    inner.push([.50+(x*.80-y*.47)*.163,.51+(x*.47+y*.80)*.090,30.7+z*9.1]);
    for(const direction of [1,2,4])if(!(i&direction))edges.push([i,i|direction]);
  }
  const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const blocks=[...outer,...inner],wires=[];
  for(const [a,b] of edges){
    wires.push([outer[a],outer[b]],[inner[a],inner[b]]);
    for(const t of [1/3,2/3])blocks.push(between(outer[a],outer[b],t));
    blocks.push(between(inner[a],inner[b],.5));
  }
  for(let i=0;i<8;i++){wires.push([outer[i],inner[i]]);blocks.push(between(outer[i],inner[i],.5));}
  return {blocks,wires};
}
const town=borough(),cage=lattices();
// Assign blocks to a comparatively close unused point. The transition reads as a change of street plan.
const occupants=(()=>{
  const available=[...town];
  return cage.blocks.map((to,i)=>{
    let nearest=0,best=Infinity;
    available.forEach(([x,y,z],j)=>{
      const d=((x-to[0])*46)**2+((y-to[1])*85)**2+((z-to[2])*.78)**2;
      if(d<best){best=d;nearest=j;}
    });
    return {from:available.splice(nearest,1)[0],to,tint:i%13===0?3:i%7===0?2:i%3===0?1:0};
  });
})();
function morphAt(ms){
  const phase=ms%14600;
  const t=phase<3300?0:phase<6500?(phase-3300)/3200:phase<9800?1:phase<13000?1-(phase-9800)/3200:0;
  return t*t*t*(t*(t*6-15)+10);
}
function meshDistrict(p){
  const t=morphAt(p.elapsedMs||0),windows=[];
  for(const block of occupants){
    const [x,y,z]=block.from.map((v,i)=>mix(v,block.to[i],t));
    const [cap,sun,shade,seam]=colors[block.tint];
    p.box(x-.057,y-.032,x+.057,y+.032,z,z+5.17,[cap,sun,shade,seam]);
    for(const side of [-1,1]){
      windows.push([[x-.035,y+side*.032,z+2.95],[x-.011,y+side*.032,z+2.95]],
        [[x+.012,y+side*.032,z+2.95],[x+.035,y+side*.032,z+2.95]],
        [[x+side*.057,y-.020,z+2.95],[x+side*.057,y-.006,z+2.95]],
        [[x+side*.057,y+.007,z+2.95],[x+side*.057,y+.02,z+2.95]]);
    }
  }
  p.strokes(windows,'#cae9dd',.8);
  if(t>.50)p.strokes(cage.wires.map(segment=>segment.map(([x,y,z])=>[x,y,z+2.55])),t>.82?'#74baaf':'#49767d',.65);
}
function drawStreets(p){
  p.pavement(M.midnight);
  p.solid(cutPlan(.035,.035,.965,.965,.09),3.8,7.7,M.steel,{rim:'#a0c9cb',roof:'#304b5c'});
  const streets=[],lamps=[];
  for(let i=0;i<4;i++){
    const x=.233+i*.177,y=.234+i*.178;
    streets.push([[x,.087,7.76],[x,.915,7.76]],[[.08,y,7.76],[.92,y,7.76]]);
    lamps.push([[x,.056,7.84],[x+.035,.056,7.84]],[[x,.947,7.84],[x+.035,.947,7.84]]);
  }
  p.strokes(streets,'#7696a2',.69,.75);
  p.strokes(lamps,'#a4f4dc',1.25);
  p.line([[.082,.083,7.82],[.922,.083,7.82],[.922,.916,7.82],[.082,.916,7.82],[.082,.083,7.82]],'#73bdc6',.8,.87);
}
export function drawAddressDistrict(p){
  drawStreets(p);
  if(p.realtime){meshDistrict(p);return;}
  const host=p.element('g',{'data-network-model':'address','aria-hidden':'true','pointer-events':'none'});
  const defs=append(host,'defs',{}),{place,delta,depth}=projection(p),serial=++drawingSerial;
  const templates=colors.map((_,i)=>voxelTemplate(defs,p,delta,serial,i));
  const wireElement=append(host,'path',{d:cage.wires.map(segment=>path(segment.map(([x,y,z])=>place([x,y,z+2.55])))).join(''),fill:'none',stroke:'#88e5dc','stroke-linejoin':'round','stroke-width':Math.min(1.75,Math.max(.45,p.k*.67)),opacity:0});
  const ink=append(host,'g',{'data-address-blocks':occupants.length});
  const appearances=occupants.map((block,i)=>{
    const tile=append(ink,'use',{href:'#'+templates[block.tint]});
    const a=place(block.from),b=place(block.to);
    // Clamp the miniature and selection envelope to both real end positions without enlarging the parcel.
    for(const pos of [block.from,block.to])p.point([pos[0],pos[1],pos[2]+5.17]);
    return {tile,index:i,a,b,near0:depth(block.from),near1:depth(block.to)};
  });
  let lastTime=-1,lastMix=-1,lastSort=-1;
  function draw(ms){
    const frame=Math.floor(ms/33);if(lastTime===frame)return;lastTime=frame;
    const t=morphAt(ms);
    if(Math.abs(t-lastMix)<.00015)return;lastMix=t;
    for(const b of appearances){
      const x=mix(b.a[0],b.b[0],t),y=mix(b.a[1],b.b[1],t);
      b.tile.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');
    }
    const sort=Math.round(t*10);
    if(sort!==lastSort){
      lastSort=sort;
      const order=[...appearances].sort((a,b)=>mix(a.near0,a.near1,t)-mix(b.near0,b.near1,t)||a.index-b.index);
      let previous=null;
      for(const b of order){
        const next=previous?previous.nextElementSibling:ink.firstElementChild;
        if(next!==b.tile)ink.insertBefore(b.tile,next);
        previous=b.tile;
      }
    }
    wireElement.setAttribute('opacity',(Math.max(0,(t-.48)/.52)*.69).toFixed(2));
  }
  // An unanimated catalogue miniature can still show the nested volumes. The map uses scene time.
  draw(7400);players.set(host,draw);
}
export function mountedAddressPlayer(host){return players.get(host);}
