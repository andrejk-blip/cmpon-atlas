import {facadePainter,gradients,reflectionStrength} from '../neoseoul-geometry.js?v=cutaway1';
import {brainReading} from './electronic-brain.js?v=life3';
// A building's drawing routine also emits a small, reusable world-space mesh. No projected
// vertex is shared between camera poses. Camera movement changes only the view matrix.
const colorCache=new Map();
function colorCode(value){
  if(!value||value==='none'||value==='transparent')return null;
  if(value.startsWith('@'))return gradients[value.slice(1)]?.[1]||'#7194a1';
  if(value.startsWith('url('))return ['#365467','#557c90','#7ca4ae','#b2ccd0'][Number(value.match(/(\d)\)$/)?.[1])%4]||'#759fae';
  return value;
}
function rgba(value,dim){
  const key=value+(dim?'~':'');if(colorCache.has(key))return colorCache.get(key);
  let s=value.slice(1);if(s.length===3)s=s.split('').map(c=>c+c).join('');const num=parseInt(s.slice(0,6),16);
  const rgb=[num>>16&255,num>>8&255,num&255].map((c,i)=>(dim?c*.28+[12,26,40][i]*.72:c)/255);colorCache.set(key,rgb);return rgb;
}
const worldKey=p=>p.map(v=>Math.round(v*100)).join('/');
// Ear clipping is needed for the concave rooftop of the stepped tower.
function triangles(pts){
  const count=pts.length;if(count===3)return [0,1,2];if(count===4)return [0,1,2,0,2,3];
  const normal=[0,0,0];for(let i=0;i<count;i++){const a=pts[i],b=pts[(i+1)%count];for(let k=0;k<3;k++)normal[k]+=(a[(k+1)%3]-b[(k+1)%3])*(a[(k+2)%3]+b[(k+2)%3]);}
  const axis=normal.indexOf(normal.reduce((best,n)=>Math.abs(n)>Math.abs(best)?n:best,0));const u=(axis+1)%3,v=(axis+2)%3;
  const cross=(a,b,c)=>(b[u]-a[u])*(c[v]-a[v])-(b[v]-a[v])*(c[u]-a[u]);
  const direction=normal[axis]<0?-1:1,idx=pts.map((_,i)=>i),out=[];
  while(idx.length>3){let ear=false;for(let i=0;i<idx.length;i++){
    const ia=idx[(i+idx.length-1)%idx.length],ib=idx[i],ic=idx[(i+1)%idx.length],a=pts[ia],b=pts[ib],c=pts[ic];
    if(direction*cross(a,b,c)<1e-8||idx.some(j=>j!==ia&&j!==ib&&j!==ic&&[cross(a,b,pts[j]),cross(b,c,pts[j]),cross(c,a,pts[j])].every(k=>k*direction>1e-8)))continue;
    out.push(ia,ib,ic);idx.splice(i,1);ear=true;break;
  }if(!ear)break;}
  for(let i=1;i<idx.length-1;i++)out.push(idx[0],idx[i],idx[i+1]);return out;
}
function geometry(n){
  const faces=[],lines=[],seen=new Map();
  const world=p=>[n.x+p[0]*n.w,n.y+p[1]*n.h,p[2]||0];
  function add(points,paint,line=false,support=null,opacity=1){
    const color=colorCode(paint);if(!color||points.length<(line?2:3))return;
    const keyed=points.map(worldKey),key=(line?'l':'f')+paint+opacity+';'+keyed.join(';');
    if(seen.has(key))return seen.get(key);
    const center=[0,0,0];for(const p of points)for(let i=0;i<3;i++)center[i]+=p[i]/points.length;
    const item={points,color,center,support,opacity};seen.set(key,item);
    if(!line){
      item.idx=triangles(points);
      const gloss=paint.startsWith('@')&&reflectionStrength[paint.slice(1)];
      if(gloss){
        const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
        for(const p of points)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
        const span=hi.map((v,i)=>v-lo[i]),u=span[0]>=span[1]?0:1,v=span[2]>.01?2:1-u;
        item.gloss=gloss;
        item.uv=points.map(p=>.58*(p[u]-lo[u])/(span[u]||1)+.42*(v===2?(hi[v]-p[v]):(p[v]-lo[v]))/(span[v]||1));
      }
    }
    (line?lines:faces).push(item);return item;
  }
  return {faces,lines,world,add};
}
const noopNode={setAttribute(){},append(){},getAttribute(){return null;}};
function meshPainter(n,mesh,angle,selected=false,elapsedMs=0){
  const si=Math.sin(angle),co=Math.cos(angle),k=.75,pen=.75,projections=new Map();
  const key=(x,y)=>(Math.round(x*100))+','+Math.round(y*100);
  function point(local){const p=mesh.world(local),screen=[(p[0]*co-p[1]*si)*k,((p[0]*si+p[1]*co)*.76-p[2]*.65)*k];projections.set(key(...screen),p);return screen;}
  function element(tag,attrs){
    // Some silhouettes (notably the stepped tower) supply already projected SVG facets.
    if(tag==='path'&&attrs.d&&/^[\sMLZ\d,\-.]+$/i.test(attrs.d))for(const sub of attrs.d.toUpperCase().split('M').slice(1)){
      const pairs=sub.match(/-?\d+(?:\.\d+)?/g)||[],pts=[];
      for(let i=0;i+1<pairs.length;i+=2){const p=projections.get(key(+pairs[i],+pairs[i+1]));if(!p){pts.length=0;break;}pts.push(p);}
      if(!pts.length)continue;if(attrs.fill&&attrs.fill!=='none'&&sub.endsWith('Z'))mesh.add(pts,attrs.fill);
      if(attrs.stroke&&attrs.stroke!=='none')mesh.add(sub.endsWith('Z')?[...pts,pts[0]]:pts,attrs.stroke,true);
    }
    if(tag==='g'||tag==='defs')return document.createElementNS('http://www.w3.org/2000/svg',tag);
    return noopNode;
  }
  let support=null;
  function face(coords,fill,edge,width,cull,opacity=1){const pts=coords.map(mesh.world),surface=mesh.add(pts,fill,false,support,opacity);
    if(edge)mesh.add([...pts,pts[0]],edge,true,support||surface);return surface;}
  function strokes(parts,paint){for(const line of parts)mesh.add(line.map(mesh.world),paint,true,support);}
  // Measure detail in the wall's local plane. A facade viewed edge-on in the capture
  // pose must still carry its windows when it rotates to face the live camera.
  const facade=facadePainter(n,{point:p=>[p[0]*n.w,p[1]*n.h],k:1,detail:2,
    strokes,face,neon:strokes,line:(part,paint)=>strokes([part],paint),
    panes:(quads,paint)=>{for(const quad of quads)face(quad,paint);}});
  function solid(plan,z0,z1,m,style={}){
    const base=plan.map(p=>[...p,z0]),top=plan.map(p=>[...p,z1]);
    for(let i=0;i<plan.length;i++){
      const j=(i+1)%plan.length,a=plan[i],b=plan[j],dx=(b[0]-a[0])*n.w,dy=(b[1]-a[1])*n.h;
      support=face([base[i],base[j],top[j],top[i]],m[-dx*.78+dy*.39>0?1:2],m[3]);
      facade(a,b,z0,z1,m,style,i);support=null;
    }
    face(top,style.roof||m[0],style.rim||m[3]);
  }
  const box=(x0,y0,x1,y1,z0,z1,m,style)=>solid([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,m,style);
  const pavement=(m=['@deck','#263c4b','#101d31','#44617a'])=>solid([[.06,.025],[.94,.025],[.986,.09],[.986,.91],[.94,.975],[.06,.975],[.014,.91],[.014,.09]],0,3.8,m);
  return {floorLevel(z){mesh.floor=z;},withSurface(face,draw){const saved=support;support=face;try{draw();}finally{support=saved;}},
    si,co,k,pen,detail:1,orbitMesh:true,realtime:true,selected,elapsedMs,element,point,face,solid,box,pavement,strokes,line:(part,color)=>strokes([part],color),neon:strokes,
    circle:(at,r,fill)=>{if(r>.6){const [x,y,z=0]=at,dx=r/(n.w*k),dy=r/(n.h*k);face([[x-dx,y,z],[x,y-dy,z],[x+dx,y,z],[x,y+dy,z]],fill);}return noopNode;},
    layer:parts=>parts.forEach(part=>part[2]())};
}
const known=new WeakMap();
export function buildingMesh(part,draw,elapsedMs=0){
  const {n,owner,profile,style,selected}=part;
  const kind=profile?.[0]||'box';
  const phase=kind==='address-district'?Math.floor(elapsedMs/355):kind==='electronic-brain'?brainReading(elapsedMs,part.brainRequest):kind==='navigation-globe'?Math.floor(elapsedMs/1400):'';
  const key=kind+(selected?'*':'')+(part.version||'')+phase;
  const cached=known.get(owner);if(cached&&cached.key===key)return cached.mesh;
  const mesh=geometry(n);
  if(profile){for(const angle of [-.61,Math.PI-.61])draw(noopNode,n,profile,{painter:meshPainter(n,mesh,angle,selected,elapsedMs),selected,elapsedMs,brainRequest:part.brainRequest});}
  else{
    const {color,height}=style,p=meshPainter(n,mesh,0),m=[color(.76),color(.53),color(.40),color(.98)];
    p.box(0,0,1,1,0,height,m);
  }
  known.set(owner,{key,mesh});return mesh;
}
export function buffers(parts,lighting=false,glazing=null){
  const points=[],lines=[];
  for(const {mesh,dim} of parts){
    for(const face of mesh.faces){
      const rgb=rgba(face.color,dim),blend=glazing&&face.opacity<1,vertices=blend?[]:points;
      for(const index of face.idx){
        vertices.push(...face.points[index],...rgb);
        if(lighting)vertices.push(face.uv?.[index]||0,dim?0:face.gloss||0,face.opacity<1?-face.opacity:face.support?1:0);
      }
      if(blend)glazing.push({center:face.center,vertices:new Float32Array(vertices),depth:0});
    }
    for(const line of mesh.lines){
      const rgb=rgba(line.color,dim);
      for(let i=1;i<line.points.length;i++)lines.push(...line.points[i-1],...rgb,...line.points[i],...rgb);
    }
  }
  return [new Float32Array(points),new Float32Array(lines)];
}
