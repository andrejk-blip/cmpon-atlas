import {accessPerimeterParts,drawAccessPerimeter} from './access-perimeter.js?v=cutaway1';
import {buildingMesh} from './orbit-mesh.js?v=cutaway1';

const draw=(_,part,profile,options)=>drawAccessPerimeter(options.painter,part);
const bounds=pts=>[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),
  Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
function path(points){
  if(points.length<3)return '';
  let area=0;for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-b[0]*a[1];
  }
  if(Math.abs(area)<.05)return '';
  const poly=area<0?points.slice().reverse():points;
  return 'M'+poly.map(v=>v[0].toFixed(1)+','+v[1].toFixed(1)).join('L')+'Z';
}
function foreground(face,z){
  if(face.near<=z)return '';
  if(face.far>=z)return face.path;
  const pts=face.points,front=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length];
    if(a[2]>=z)front.push(a);
    if((a[2]>=z)!==(b[2]>=z)){
      const u=(z-a[2])/(b[2]-a[2]);front.push([a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])]);
    }
  }
  return path(front);
}
// Reuse the perimeter mesh displayed during orbit. Each camera pose projects only
// the spans that overlap an on-screen person. The gaps between the slats stay clear.
export function staffMaskProjection(sheet,cam){
  if(cam.k<1)return null;
  const entries=[];
  const project=([x,y,z])=>[...cam.project([x,y],z),x*cam.si+y*cam.co];
  const screen=[0,0,cam.w,cam.h];
  for(const n of accessPerimeterParts(sheet)){
    const corners=[[n.x,n.y],[n.x+n.w,n.y],[n.x+n.w,n.y+n.h],[n.x,n.y+n.h]];
    const extent=bounds(corners.flatMap(p=>[cam.project(p,0),cam.project(p,n.profile[1])]));
    if(overlaps(extent,screen))entries.push({n,extent});
  }
  function faces(n){
    const mesh=buildingMesh({n,owner:n,profile:n.profile},draw);
    return mesh.faces.filter(face=>face.points.some(p=>p[2]>.55)).map(face=>{
      const points=face.points.map(project),z=points.map(p=>p[2]);
      return {points,near:Math.max(...z),far:Math.min(...z),bounds:bounds(points),path:path(points)};
    });
  }
  return (extent,z)=>{
    let d='';
    for(const entry of entries){
      if(!overlaps(entry.extent,extent))continue;
      entry.faces??=faces(entry.n);
      for(const f of entry.faces)if(f.path&&f.near>z&&overlaps(f.bounds,extent))d+=foreground(f,z);
    }
    return d;
  };
}
