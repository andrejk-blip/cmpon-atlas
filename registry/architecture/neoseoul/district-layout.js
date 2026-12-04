import {externalFootprint} from './external-places.js?v=districts1';
import {APPROVALS} from './city-places.js?v=districts1';

const cache=new WeakMap();

// The drawing and its identifiers stay authoritative. Only the current city has these lots.
export function districtFootprint(n){
  if(n.id===APPROVALS)return {...n,h:104};
  return externalFootprint(n);
}
function movedPoint([x,y],from,to){
  return [to.x+(x-from.x)*(from.w?to.w/from.w:1),to.y+(y-from.y)*(from.h?to.h/from.h:1)];
}
// Leave the shared trunk in place. Insert a short orthogonal lead at a moved terminal.
function connect(points,from,to){
  const [a,b]=points,p=movedPoint(a,from,to);
  if(!b)return [p];
  let axis;
  if(Math.abs(b[1]-a[1])<.1)axis=0;
  else if(Math.abs(b[0]-a[0])<.1)axis=1;
  else return [p,...points.slice(1)];
  const other=1-axis;
  if(Math.abs(p[other]-a[other])<.1)return [p,...points.slice(1)];
  const turn=p[axis]+Math.sign(b[axis]-p[axis])*Math.min(14,Math.abs(b[axis]-p[axis])*.5);
  const exit=[...p],join=[...b];exit[axis]=turn;join[axis]=turn;
  return [p,exit,join,...points.slice(1)];
}

export function cityDistrictSheet(sheet){
  if(!sheet.main||sheet.oct)return sheet;
  if(cache.has(sheet))return cache.get(sheet);
  const byId=new Map(sheet.byId),moved=new Map();
  for(const n of sheet.nodes){
    const lot=districtFootprint(n);
    if(lot!==n){byId.set(n.id,lot);moved.set(n.id,lot);}
  }
  // Draw.io children, including the ERN attribute, use absolute coordinates after decoding.
  const nodes=sheet.nodes.map(n=>{
    if(moved.has(n.id))return moved.get(n.id);
    const parent=moved.get(n.parent);
    if(!parent)return n;
    const source=sheet.byId.get(n.parent),[x,y]=movedPoint([n.x,n.y],source,parent);
    const child={...n,x,y};byId.set(n.id,child);return child;
  });
  const edges=sheet.edges.map(edge=>{
    const source=moved.get(edge.source),target=moved.get(edge.target);
    if(!source&&!target||!edge.pts.length)return edge;
    let pts=edge.pts;
    if(source)pts=connect(pts,sheet.byId.get(edge.source),source);
    if(target)pts=connect([...pts].reverse(),sheet.byId.get(edge.target),target).reverse();
    return {...edge,pts};
  });
  const city={...sheet,nodes,edges,byId};
  cache.set(sheet,city);return city;
}
