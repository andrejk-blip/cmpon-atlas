import {districtIds} from './district-visits.js?v=districts1';
import {buildingMesh} from './orbit-mesh.js?v=cutaway1';
import {orbitSurface} from './orbit-surface.js?v=cutaway1';
import {maskRole} from './role-occlusion.js?v=cast2';
import {islandHull} from './system-island.js?v=cutaway1';
import {accessOccluders} from './access-perimeter.js?v=cutaway1';
import {paintOrbitUndercity} from './undercity.js?v=cutaway1';
const ns='http://www.w3.org/2000/svg';
const group=()=>document.createElementNS(ns,'g');
// Translation of a horizontal world plane relative to the reference camera.
function plane(from,to,z=0){
  const c=to.co*from.co+to.si*from.si,s=to.si*from.co-to.co*from.si,r=to.k/from.k;
  const a=r*c,b=r*to.sy*s,d=r*to.sy*c/from.sy,j=-r*s/from.sy;
  const p=to.project([from.cx,from.cy],z),oldY=from.oy-z*from.sz*from.k;
  return 'matrix('+[a,b,j,d,p[0]-a*from.ox-j*oldY,p[1]-b*from.ox-d*oldY].join(' ')+')';
}
function prepareHull(system){
  const mesh=islandHull(system),host=document.createElementNS(ns,'foreignObject'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return null;host.setAttribute('pointer-events','none');host.setAttribute('aria-hidden','true');canvas.style.cssText='display:block;width:100%;height:100%';host.append(canvas);
  return {host,paint(cam,elapsedMs){const scale=Math.min(1.4,devicePixelRatio||1),width=Math.ceil(cam.w*scale),height=Math.ceil(cam.h*scale);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;host.setAttribute('width',cam.w);host.setAttribute('height',cam.h);}
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,cam.w,cam.h);
    const screen=p=>cam.project(p,p[2]);function outline(points){ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();}
    ctx.save();ctx.beginPath();ctx.rect(-2,-2,cam.w+4,cam.h+4);outline(mesh.corners.map(screen));ctx.clip('evenodd');
    const faces=[];for(const f of mesh.faces){const pts=f.p.map(screen);let area=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1];}if(area>=0)continue;
      const depth=f.p.reduce((s,p)=>s+(p[0]*cam.si+p[1]*cam.co)*cam.sz+p[2]*cam.sy,0)/f.p.length;faces.push({pts,depth,color:f.color});}
    faces.sort((a,b)=>a.depth-b.depth);ctx.lineWidth=.5;for(const f of faces){ctx.beginPath();outline(f.pts);ctx.fillStyle=ctx.strokeStyle=f.color;ctx.fill();ctx.stroke();}
    paintOrbitUndercity(ctx,system,cam,elapsedMs);
    ctx.restore();}};
}
function covers(parts,cam){
  const result=[];
  for(const part of parts){
    const {n,profile}=part,z=profile?.[1]||part.style?.height||0;
    if(n.accessPart){result.push(...accessOccluders(n,cam));continue;}
    if(!z)continue;
    const far=n.x+n.w,low=n.y+n.h,foot=[[n.x,n.y],[far,n.y],[far,low],[n.x,low]],corners=foot.map(p=>cam.project(p));
    const crown=profile?.[0]==='spire'?cam.project([n.x+n.w*.50,n.y+n.h*.52],z):null;
    const x=corners.map(v=>v[0]),y=corners.map(v=>v[1]),box=[Math.min(...x),Math.min(...y)-z*cam.k*cam.sz,Math.max(...x),Math.max(...y)];
    if(box[2]<0||box[0]>cam.w||box[3]<0||box[1]>cam.h)continue;
    const cover={box,kind:profile?.[0],depth:(n.x+n.w/2)*cam.si+(n.y+n.h/2)*cam.co};
    if(crown){const mid=(box[1]+box[3])*.5;cover.hull=[[box[0],box[3]],[box[0],mid],crown,[box[2],mid],[box[2],box[3]]];}
    result.push(cover);
  }return result;
}
function worldAt(cam,screen,z){return cam.unproject([screen[0],screen[1]+z*cam.k*cam.sz]);}
function visibleDistrict(part,cam){
  if(!Object.hasOwn(districtIds,part.profile?.[0]))return false;
  const {n,profile}=part,[x,y]=cam.project([n.x+n.w/2,n.y+n.h/2]);
  const radius=Math.hypot(n.w,n.h)*cam.k*.5;
  return radius>22&&x+radius>=0&&x-radius<=cam.w&&y+radius>=0&&y-radius-profile[1]*cam.k*cam.sz<=cam.h;
}
// Capture the pose the viewer is leaving. Distant buildings reuse their prepared mesh.
function snapshot(part,draw,time,cam){
  if(!visibleDistrict(part,cam))return part.mesh||buildingMesh(part,draw,time);
  return buildingMesh({...part,version:(part.version||'')+'@'+Math.floor(time/160)},draw,time);
}
export class OrbitView{
  bind(layout){
    this.close();this.layout=layout;if(!layout)return;
    const {parts,from,draw}=layout;
    const prepare=()=>{if(layout!==this.layout)return;const end=performance.now()+9;do{
      const part=parts[layout.ready++];if(part)part.mesh=snapshot(part,draw,layout.clock(),from);
    }while(layout.ready<parts.length&&performance.now()<end);
    if(layout.ready<parts.length)this.job=setTimeout(prepare,5);
    else{
      this.surface||=orbitSurface();this.surface?.load(parts,layout.sheet);
      const warm=this.surface?.warm(from)||[];
      const next=()=>{if(layout!==this.layout||this.active)return;const until=performance.now()+6;
        while(warm.length&&performance.now()<until)warm.pop()();if(warm.length)this.job=setTimeout(next,5);};
      if(warm.length)this.job=setTimeout(next,0);
    }
    };
    layout.ready=0;this.job=setTimeout(prepare,0);
    for(const label of layout.labels){label.world??=worldAt(from,label.anchor,label.z);}
  }
  close(){clearTimeout(this.job);this.active=false;this.surface?.host.remove();this.hull?.host.remove();}
  frame(to){const l=this.layout;if(!l)return false;
    if(!this.active){
      clearTimeout(this.job);
      if(l.ready<l.parts.length){for(;l.ready<l.parts.length;l.ready++){const p=l.parts[l.ready];p.mesh=snapshot(p,l.draw,l.clock(),to);}this.surface||=orbitSurface();this.surface?.load(l.parts,l.sheet);}
      if(!this.surface)return false;
      let changed=false;
      for(const part of l.parts){
        const established=['address-district','electronic-brain','navigation-globe'].includes(part.profile?.[0]);
        if(!established&&!visibleDistrict(part,to))continue;
        const mesh=established?buildingMesh(part,l.draw,l.clock()):snapshot(part,l.draw,l.clock(),to);
        if(mesh!==part.mesh){part.mesh=mesh;changed=true;}
      }
      if(changed)this.surface.load(l.parts,l.sheet);
      if(l.sheet.system&&l.nightCity&&this.hullSystem!==l.sheet.system){this.hullSystem=l.sheet.system;this.hull=prepareHull(l.sheet.system);}
      l.root.removeAttribute('transform');l.buildings.style.display='none';l.buildings.before(this.surface.host);
      if(this.hull&&l.nightCity){l.grid.before(this.hull.host);const skirt=l.grid.querySelector('[data-island-underside]');if(skirt)skirt.style.display='none';}
      if(l.nightCity){const movingShadows=group();l.shadows.after(movingShadows);for(const shadow of l.shadows.querySelectorAll('[data-city-scenery$="shadows"]'))movingShadows.append(shadow);}
      const actorLayer=group();l.buildings.after(actorLayer);l.actorLayer=actorLayer;
      for(const role of l.roles){
        role.copy=role.element.cloneNode(!role.mount);
        actorLayer.append(role.copy);
      }
      const keep=new Set(l.labels.flatMap(v=>v.leader?[v.node,v.leader]:[v.node]));
      for(const child of l.labelLayer.children)if(!keep.has(child))child.style.display='none';
      this.active=true;
    }
    if(!this.surface.paint(to))return false;
    const m=plane(l.from,to);for(const layer of l.terrain)layer.setAttribute('transform',m);
    l.route.setAttribute('transform',plane(l.from,to,1.5));
    if(this.hull&&l.nightCity)this.hull.paint(to,l.clock());
    l.traffic.setAttribute('transform',plane(l.from,to,1.5));
    if(l.nightCity){const occluders=covers(l.parts,to);for(const fleet of l.fleets)fleet?.reproject(to,occluders,l.clock());}
    const occupied=[];
    for(const role of l.roles)if(role.mount){
      const [x,y]=to.project(role.world,role.world[2]),size=role.height*to.k;
      occupied.push([x-size*.24,y-size*(to.sz+.12),x+size*.24,y+size*.14*to.sy]);
    }
    for(const label of l.labels){const at=to.project(label.world,label.z);
      if(label.offset)at[1]+=label.offset(to);
      const dx=at[0]-label.anchor[0],dy=at[1]-label.anchor[1];
      const b=label.rect,bb=[b[0]+dx,b[1]+dy,b[2]+dx,b[3]+dy],hide=bb[2]<0||bb[0]>to.w||bb[3]<0||bb[1]>to.h||occupied.some(r=>r[0]<bb[2]&&r[2]>bb[0]&&r[1]<bb[3]&&r[3]>bb[1]);
      label.node.style.display=hide?'none':'';if(label.leader)label.leader.style.display=hide?'none':'';if(hide)continue;
      occupied.push(bb);const shift='translate('+dx+' '+dy+')';label.node.setAttribute('transform',shift);label.leader?.setAttribute('transform',shift);
    }
    // At low pitch the people at the side of the island can overlap one another.
    // Reorder only when their actual order reverses in the current camera.
    l.roles.sort((a,b)=>(a.world[0]-b.world[0])*to.si+(a.world[1]-b.world[1])*to.co);
    for(let i=0;i<l.roles.length;i++){
      const role=l.roles[i];
      if(l.actorLayer.children[i]!==role.copy)l.actorLayer.insertBefore(role.copy,l.actorLayer.children[i]||null);
      const at=to.project(role.world,role.world[2]);
      if(role.mount){
        const size=role.height*to.k;
        const visible=at[0]+size*.46>=0&&at[0]-size*.46<=to.w&&at[1]+size*.24>=0&&at[1]-size<=to.h;
        role.copy.style.display=visible?'':'none';
        if(visible){role.figure||=role.mount(role.copy);role.figure.update(to);maskRole(role,role.copy,to,l.parts,p=>p.mesh,l.defs);}
      }else{
        const scale=to.k/l.from.k;
        role.copy.setAttribute('transform','translate('+at.join(' ')+') scale('+scale+') translate('+(-role.anchor[0])+' '+(-role.anchor[1])+')');
      }
    }
    if(l.decoration?.update){
      const d=l.decoration;d.update(to);
      if(d.height)maskRole(d,d.element,to,l.parts,p=>p.mesh,l.defs);
    }
    else if(l.decoration){const d=l.decoration,at=to.project(d.world,d.z);d.element.setAttribute('transform','translate('+(at[0]-d.at[0])+' '+(at[1]-d.at[1])+')');}
    return true;
  }
}
