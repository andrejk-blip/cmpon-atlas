// The live cabin and passengers sit above the orbit canvas. Intersect the actual
// visible tower faces with a plane through each item along the camera's depth axis.
const ns='http://www.w3.org/2000/svg';
const fixed=v=>Math.round(v*100)/100;
function svg(parent,tag,properties){
  const n=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(properties))n.setAttribute(k,v);
  parent.append(n);return n;
}
export function makeRoofMask(defs,layers,id){
  const mask=svg(defs,'mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',style:'mask-type:luminance'});
  const white=svg(mask,'rect',{fill:'white'}),cut=svg(mask,'path',{fill:'black','fill-rule':'nonzero'});
  return {mask,white,cut,layers,ref:'url(#'+id+')',active:false,width:0,height:0};
}
const overlap=(a,b)=>a[2]>=b[0]&&b[2]>=a[0]&&a[3]>=b[1]&&b[3]>=a[1];
function bounds(pts){
  let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
  for(const p of pts){x=Math.min(x,p[0]);y=Math.min(y,p[1]);r=Math.max(r,p[0]);b=Math.max(b,p[1]);}
  return [x,y,r,b];
}
function area(pts){
  let a=0;
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length];a+=p[0]*q[1]-p[1]*q[0];
  }
  return a;
}
export function roofCovers(port,cam,others){
  const objects=[],n=port.n,at=cam.project([port.x,port.y],port.z);
  const reach=cam.k*port.unit*62+3,region=[at[0]-reach,at[1]-reach,at[0]+reach,at[1]+reach];
  function vertex(uv,z){
    const x=n.x+n.w*uv[0],y=n.y+n.h*uv[1];
    return [...cam.project([x,y],z),(x*cam.si+y*cam.co)*cam.sz+z*cam.sy];
  }
  function face(points){
    if(area(points)<=.012)return;
    const rect=bounds(points);
    if(overlap(rect,region))objects.push({points,rect,maxDepth:Math.max(...points.map(p=>p[2]))});
  }
  for(const {low,high,z0,z1} of port.sections){
    const base=low.map(p=>vertex(p,z0)),cap=high.map(p=>vertex(p,z1));
    for(let i=0;i<base.length;i++){
      const j=(i+1)%base.length;
      face([base[i],base[j],cap[j],cap[i]]);
    }
    face(cap);
  }
  for(const other of others){
    if(other.kind==='spire'||!other.box||!overlap(other.box,region))continue;
    const b=other.box;
    let silhouette=other.hull?.length>2?other.hull:[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]];
    if(area(silhouette)<0)silhouette=[...silhouette].reverse();
    objects.push({rect:b,ground:other.depth,points:silhouette});
  }
  return objects;
}
function inFront(points,depth){
  let a=points.at(-1),insideA=a[2]>depth;
  const output=[];
  for(const b of points){
    const insideB=b[2]>depth;
    if(insideA!==insideB){
      const t=(depth-a[2])/(b[2]-a[2]);
      output.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    if(insideB)output.push(b);
    a=b;insideA=insideB;
  }
  return output;
}
export function maskRoofItem(mask,covers,cam,x,y,z,radius){
  if(covers.length){
    const [sx,sy]=cam.project([x,y],z),r=radius*cam.k+1;
    const region=[sx-r,sy-r,sx+r,sy+r],ground=x*cam.si+y*cam.co,depth=ground*cam.sz+z*cam.sy+.14;
    const subpaths=[];
    for(const o of covers){
      if(!overlap(o.rect,region))continue;
      if(o.ground==null?o.maxDepth<=depth:o.ground<=ground)continue;
      const pts=o.ground==null?inFront(o.points,depth):o.points;
      if(pts.length>2)subpaths.push('M'+pts.map(([u,v])=>fixed(u)+','+fixed(v)).join('L')+'Z');
    }
    if(subpaths.length){
      if(mask.width!==cam.w||mask.height!==cam.h){
        for(const e of [mask.white,mask.mask]){
          e.setAttribute('x',-32);e.setAttribute('y',-32);
          e.setAttribute('width',cam.w+64);e.setAttribute('height',cam.h+64);
        }
        mask.width=cam.w;mask.height=cam.h;
      }
      const d=subpaths.join('');
      if(mask.cut.getAttribute('d')!==d)mask.cut.setAttribute('d',d);
      if(!mask.active)for(const layer of mask.layers)layer.setAttribute('mask',mask.ref);
      mask.active=true;return;
    }
  }
  if(mask.active)for(const layer of mask.layers)layer.removeAttribute('mask');
  mask.active=false;
}
