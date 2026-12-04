// Clip a portrait against the same opaque surfaces the city draws during orbit.
// A vertical plane through its feet is in front of a vertex exactly when that
// vertex is farther away along the camera's horizontal viewing direction.
const surfaces=new WeakMap();
const ns='http://www.w3.org/2000/svg';
let maskNumber=0;

function faceGroups(mesh){
  if(surfaces.has(mesh))return surfaces.get(mesh);
  const groups=new Map();
  for(const face of mesh.faces){
    if(face.support||face.opacity<.985)continue;
    const [x,y,z]=face.center;
    const key=[Math.floor(x/20),Math.floor(y/20),Math.floor(z/16)].join('/');
    let group=groups.get(key);
    if(!group){group={bounds:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],faces:[]};groups.set(key,group);}
    group.faces.push(face.points);
    for(const p of face.points)for(let i=0;i<3;i++){
      group.bounds[i]=Math.min(group.bounds[i],p[i]);group.bounds[i+3]=Math.max(group.bounds[i+3],p[i]);
    }
  }
  const result=[...groups.values()];surfaces.set(mesh,result);return result;
}
function visibleBox(bounds,cam,depth,height,clip){
  const [x0,y0,z0,x1,y1,z1]=bounds;
  if(z1<=height+.08)return false;
  const x=(x0+x1)/2,y=(y0+y1)/2,hx=(x1-x0)/2,hy=(y1-y0)/2;
  const side=hx*Math.abs(cam.co)+hy*Math.abs(cam.si),along=hx*Math.abs(cam.si)+hy*Math.abs(cam.co);
  if(x*cam.si+y*cam.co+along<=depth+.01)return false;
  const [cx,cy]=cam.project([x,y]);
  return cx+side*cam.k>=clip[0]&&cx-side*cam.k<=clip[2]&&
    cy+(along*cam.sy-z0*cam.sz)*cam.k>=clip[1]&&cy-(along*cam.sy+z1*cam.sz)*cam.k<=clip[3];
}
function pathInFront(points,cam,depth,base,clip){
  if(points.every(p=>p[2]<=base+.08))return '';
  const poly=[];
  let previous=points[points.length-1],prevDistance=previous[0]*cam.si+previous[1]*cam.co-depth;
  for(const p of points){
    const distance=p[0]*cam.si+p[1]*cam.co-depth;
    if((distance>0)!==(prevDistance>0)){
      const t=prevDistance/(prevDistance-distance),a=previous.map((v,i)=>v+(p[i]-v)*t);
      poly.push(cam.project(a,a[2]));
    }
    if(distance>0)poly.push(cam.project(p,p[2]));
    previous=p;prevDistance=distance;
  }
  if(poly.length<3||poly.every(p=>p[0]<clip[0])||poly.every(p=>p[0]>clip[2])||poly.every(p=>p[1]<clip[1])||poly.every(p=>p[1]>clip[3]))return '';
  const area=poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a[0]*b[1]-a[1]*b[0];},0);
  if(Math.abs(area)<.04)return '';
  if(area<0)poly.reverse();
  return 'M'+poly.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
}
function svg(tag,attrs){const node=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node;}
export function maskRole(role,host,cam,parts,meshFor,defs){
  const [x,y,base]=role.world,depth=x*cam.si+y*cam.co,[sx,sy]=cam.project([x,y],base),size=role.height*cam.k;
  const clip=[Math.max(0,sx-size*.46-2),Math.max(0,sy-size*(cam.sz+.24)-2),Math.min(cam.w,sx+size*.46+2),Math.min(cam.h,sy+size*.24+2)];
  if(clip[2]<=clip[0]||clip[3]<=clip[1]){host.removeAttribute('mask');return;}
  let path='';
  for(const part of parts){
    const n=part.n,top=part.profile?.[1]??part.style?.height;
    if(part.dim||!top||!visibleBox([n.x-2,n.y-2,0,n.x+n.w+2,n.y+n.h+2,top+3],cam,depth,base,clip))continue;
    for(const group of faceGroups(meshFor(part))){
      if(!visibleBox(group.bounds,cam,depth,base,clip))continue;
      for(const face of group.faces)path+=pathInFront(face,cam,depth,base,clip);
    }
  }
  if(!path){host.removeAttribute('mask');return;}
  if(!role.mask||role.mask.host!==host){
    const id='city-role-cover-'+(++maskNumber),mask=svg('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse'});
    const paper=svg('rect',{fill:'white'}),ink=svg('path',{fill:'black'});
    mask.append(paper,ink);defs.append(mask);role.mask={id,mask,paper,ink,host};
  }
  const {id,mask,paper,ink}=role.mask;
  const attrs={x:clip[0],y:clip[1],width:clip[2]-clip[0],height:clip[3]-clip[1]};
  for(const [key,value] of Object.entries(attrs)){mask.setAttribute(key,value);paper.setAttribute(key,value);}
  ink.setAttribute('d',path);host.setAttribute('mask','url(#'+id+')');
}
