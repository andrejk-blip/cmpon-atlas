import {paintSectorWall,paintSectorEquipment} from './undercity-sectors.js?v=depth1';
import {paintUtilityLayer} from './undercity-utilities.js?v=depth1';
import {paintUndercityTechnician} from './undercity-workers.js?v=depth1';
import {sectionPoint,sectionBays} from './island-section.js?v=cutaway1';

const NS='http://www.w3.org/2000/svg',HTML='http://www.w3.org/1999/xhtml';
const models=new WeakMap(),textures=new Map();
const floorPlans=[
  ['repair','power','server','pump','repair'],
  ['power','repair','server'],
  ['server','power','pump','repair','server'],
  ['pump','server','repair']
];
const directions=[
  [[-1,0],[0,1]],[[0,-1],[-1,0]],[[1,0],[0,-1]],[[0,1],[1,0]]
];
const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const frac=x=>x-Math.floor(x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dot=(p,dir)=>p[0]*dir[0]+p[1]*dir[1];

// The break follows the rock. Each machinery hall behind it has its own level
// foundations and vertical walls, independent of the angle of the fractured face.
function chamber(system,side,hole,unit){
  const i=hole.index,span=hole.bottom-hole.top,scale=span/.187;
  const [along,inward]=directions[side];
  const rim=hole.outline.map(([u,down])=>sectionPoint(system,side,u,0,down));
  const tangents=rim.map(p=>dot(p,along)),depths=rim.map(p=>dot(p,inward));
  const left=Math.min(...tangents),right=Math.max(...tangents);
  const center=(left+right)*.5,physicalUnit=unit*scale;
  const phase=frac(i*.427+side*.319);
  const minDepth=Math.min(...depths),maxDepth=Math.max(...depths);
  const faceDepth=mix(minDepth,maxDepth,.70)+(.011+.012*phase)*physicalUnit;
  const a=.2,b=a+(right-left)/physicalUnit;
  const centerU=(a+b)*.5;
  const crownZ=-unit*hole.top+.018*physicalUnit;
  const z0=crownZ-.028*unit;
  function point(u,d,h){
    const t=center+(u-centerU)*physicalUnit,n=faceDepth+d*physicalUnit;
    return [along[0]*t+inward[0]*n,along[1]*t+inward[1]*n,z0-h*physicalUnit];
  }
  const throat=rim.map((p,j)=>point(centerU+.95*(tangents[j]-center)/physicalUnit,0,
    .110+((crownZ-p[2])/physicalUnit-.110)*.91));
  const spill=side===2&&i===2||side===0&&i===3;
  const conduitOnly=i===[1,1,1,2][side];
  const spillDown=(.086*physicalUnit-z0)/unit;
  const crest=sectionPoint(system,side,(hole.a+hole.b)*.5,0,spillDown);
  const lip=Math.min(-.030,(dot(crest,inward)-faceDepth)/physicalUnit-.011);
  return {a,b,i,side,point,rim,throat,spill,conduitOnly,lip,phase,physicalUnit,style:floorPlans[side][i%floorPlans[side].length],
    waterEnd:.34+phase*.10,suspended:i===0||i===3,cart:(side+i)%3===1};
}
function plan(system){
  if(models.has(system))return models.get(system);
  const unit=Math.min(system.w,system.h);
  const sides=directions.map((_,side)=>sectionBays(system,side).map(hole=>chamber(system,side,hole,unit)));
  const model={unit,sides};models.set(system,model);return model;
}
const gradient=(ctx,x,y,X,Y,stops)=>{const g=ctx.createLinearGradient(x,y,X,Y);for(const [v,c] of stops)g.addColorStop(v,c);return g;};
function line(c,points,color,width=1){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function poly(c,points,color){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fillStyle=color;c.fill();}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();}
function sectorTexture(bay,part){
  const variant=(bay.i+bay.side*3)%4;
  const key=`${bay.side}/${bay.i}/${bay.style}/${part}`;
  if(textures.has(key))return textures.get(key);
  const width=460,height=244;
  const image=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):document.createElement('canvas');
  image.width=width;image.height=height;
  const ctx=image.getContext('2d');if(!ctx)return null;
  const paint=part==='wall'?paintSectorWall:paintSectorEquipment;
  ctx.save();paint(ctx,{role:bay.style,side:bay.side,index:bay.i,variant,width,height});ctx.restore();
  textures.set(key,image);return image;
}
function projectLayout(s,cam){
  const model=plan(s),visible=[],bounds=[cam.w,cam.h,0,0];
  const facing=[-cam.co,cam.si,cam.co,-cam.si];
  const project=p=>cam.project(p,p[2]);
  for(const [side,bays] of model.sides.entries()){
    if(facing[side]<.095)continue;
    for(const bay of bays){
      const {a,b,point}=bay;
      const origin=project(point(a,0,0)),U=project(point(a+1,0,0)),D=project(point(a,1,0)),H=project(point(a,0,1));
      const ux=U[0]-origin[0],uy=U[1]-origin[1],dx=D[0]-origin[0],dy=D[1]-origin[1],hy=H[1]-origin[1];
      const at=(u,d,h)=>[origin[0]+(u-a)*ux+d*dx,origin[1]+(u-a)*uy+d*dy+h*hy];
      const rim=bay.rim.map(project),throat=bay.throat.map(project);
      // A sloping cut becomes self-occluding when viewed from above.
      if(signedArea(rim)<1.2)continue;
      const corners=rim.slice();
      if(bay.spill){
        const [center,half]=spillDimensions(bay);
        for(const u of [center-1.6*half,center+1.6*half]){
          corners.push(at(u,bay.lip-.047,.080),at(u,bay.lip-.07,bay.waterEnd+.024));
        }
      }
      const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]);
      const box=[Math.min(...xs)-4,Math.min(...ys)-4,Math.max(...xs)+4,Math.max(...ys)+4];
      if(box[2]<0||box[0]>cam.w||box[3]<0||box[1]>cam.h)continue;
      for(let j=0;j<4;j++)bounds[j]=(j<2?Math.min:Math.max)(bounds[j],box[j]);
      const center=point((a+b)*.5,0,.1);
      visible.push({...bay,model:bay,rim,throat,at,ux,uy,hy,sideLength:b+.2,unit:bay.physicalUnit,
        depthU:uy*cam.sz/cam.sy,depthD:dy*cam.sz/cam.sy,depthUp:hy*cam.sy/cam.sz,
        pixels:(b-a)*ux,face:facing[side],depth:center[0]*cam.si+center[1]*cam.co});
    }
  }
  visible.sort((a,b)=>a.depth-b.depth);
  return {visible,bounds:bounds.map((x,i)=>clamp(i<2?Math.floor(x):Math.ceil(x),0,i%2?cam.h:cam.w))};
}
function textureFace(c,bay,a,b,inset,z0,z1,texture){
  const {at,ux,uy,hy}=bay,origin=at(a,inset,z0);
  c.save();c.transform((b-a)*ux,(b-a)*uy,0,(z1-z0)*hy,...origin);
  c.drawImage(texture,0,0,1,1);c.restore();
}
function floor(c,bay,a,b,back,front,z,h){
  const {at}=bay;
  poly(c,[at(a,back,z),at(b,back,z),at(b,front,z),at(a,front,z)],'#627b82');
  poly(c,[at(a,front,z),at(b,front,z),at(b,front,z+h),at(a,front,z+h)],'#384f5c');
  line(c,[at(a,front,z),at(b,front,z)],'#b0b4a1',clamp(h*bay.hy*.22,.45,1.8));
}
function truss(c,bay){
  const {a,b,at,pixels,hy}=bay;
  floor(c,bay,a,b,.026,.004,.145,.0048);
  const flange=.005;
  const rail=(u,h)=>at(u,.004,h);
  for(const u of [a,b]){
    poly(c,[rail(u,.043),rail(u+flange,.043),rail(u+flange,.168),rail(u,.178)],'#4c666f');
    line(c,[rail(u,.048),rail(u,.167)],'#899d9d',clamp(.0013*hy,.5,2));
  }
  const runs=3;
  for(let i=0;i<runs;i++){
    const l=mix(a,b,i/runs),r=mix(a,b,(i+1)/runs),m=(l+r)/2;
    line(c,[at(l,.021,.149),at(m,.033,.184),at(r,.021,.149)],'#405867',clamp(hy*.006,1.1,9));
    if(pixels>31)line(c,[at(l,.019,.149),at(m,.031,.18),at(r,.019,.149)],'#79908e',clamp(hy*.00075,.5,1.55));
  }
  if(bay.spill)return;
  const run=[at(a,.028,.163),at(mix(a,b,.38),.028,.163),at(mix(a,b,.44),.022,.156),at(b,.022,.156)];
  line(c,run,'#273b46',clamp(hy*.009,1.1,13));line(c,run,'#977c68',clamp(hy*.0053,.8,8));
  if(bay.suspended){
    const l=mix(a,b,.34),r=mix(a,b,.73);
    for(const u of [l,r])line(c,[at(u,.013,.147),at(u,.013,.199)],'#72848a',clamp(hy*.00135,.5,2.1));
    floor(c,bay,l-.007,r+.007,.029,-.004,.199,.005);
    if(pixels>35)line(c,[at(l,.009,.188),at(r,.009,.188)],'#cfab7a',clamp(hy*.001,.5,1.65));
  }
}
function spillDimensions(bay){
  const center=(bay.a+bay.b)/2,half=(bay.b-bay.a)*.125;
  return [center,half];
}
function spillway(c,bay){
  const {at,hy,lip}=bay,[center,half]=spillDimensions(bay),l=center-half,r=center+half;
  const portal=[at(l-.006,.029,.048),at(r+.006,.029,.048),at(r+.006,.029,.101),at(l-.006,.029,.101)];
  poly(c,portal,'#101f2a');
  // Spill controls and the covered upstream conduit connect to a real open trough.
  for(const u of [l,r]){
    poly(c,[at(u-.003,.04,.049),at(u+.003,.04,.049),at(u+.003,.04,.105),at(u-.003,.04,.105)],'#708b94');
    line(c,[at(u,.029,.082),at(u,lip,.081),at(u,lip-.003,.091)],'#8badaf',clamp(hy*.0052,1.2,9));
  }
  for(let i=0;i<6;i++){
    const u=mix(l,r,(i+.5)/6);line(c,[at(u,.025,.052),at(u,.025,.076)],'#647d85',clamp(hy*.0018,.6,3));
  }
  poly(c,[at(l,.037,.083),at(r,.037,.083),at(r,lip,.086),at(l,lip,.086)],'#549ba8');
  floor(c,bay,l-.012,l-.003,.032,lip-.003,.079,.011);floor(c,bay,r+.003,r+.012,.032,lip-.003,.079,.011);
  const upper=[at(l-.007,.018,.048),at(r+.007,.018,.048)];line(c,upper,'#b1aa8d',clamp(hy*.003,.75,5));

}
function aperture(bay,a,b,d,top,bottom){
  const {at}=bay;return [at(a,d,top),at(b,d,top),at(b,d,bottom),at(a,d,bottom)];
}
function clipFace(c,points){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.clip();
}
// All portal corners, floor seams and slab edges stay in a common world space.
// A line of sight can pass through several apertures. Each portal clips what is behind it.
function roomShell(c,bay,a,b,front,back,top,bottom,small,low){
  const {at,hy}=bay;
  const frontRib=small?'#49636a':'#47616a',surface=small?'#203940':'#354c55';
  const shade=small?'#21383f':'#2c424a';
  const visibleJamb=at(a,back,top)[0]>at(a,front,top)[0]?a:b;
  const wall=(u,d)=>at(u,d,bottom),upper=(u,d)=>at(u,d,top);
  const m=(a+b)*.5,edge=wall(m,front),farFloor=wall(m,back);
  const floorPaint=low?surface:gradient(c,...farFloor,...edge,[[0,small?'#152b36':'#253d49'],[.47,surface],[1,small?'#3c5a5d':'#4a6267']]);
  poly(c,[wall(a,front),wall(a,back),wall(b,back),wall(b,front)],floorPaint);
  const entrance=wall(visibleJamb,front),end=wall(visibleJamb,back);
  const wallPaint=low?shade:gradient(c,...end,...entrance,[[0,'#1c303c'],[.46,shade],[1,'#405863']]);
  poly(c,[upper(visibleJamb,front),upper(visibleJamb,back),wall(visibleJamb,back),wall(visibleJamb,front)],wallPaint);
  const aft=[at(a,back,top),at(b,back,top)];line(c,aft,'#59707a',clamp(hy*.00135,.45,2));
  const divisions=small?3:low?3:5;
  for(let i=1;i<divisions;i++){
    const u=mix(a,b,i/divisions);
    line(c,[wall(u,back),wall(u,front)],frontRib,clamp(hy*.0009,.4,1.4));
  }
  if(!low&&!small)for(const t of [.22,.48,.74]){
    const d=mix(front,back,t);
    line(c,[wall(a,d),wall(b,d)],'#546b72',clamp(hy*.0008,.45,1.3));
    line(c,[upper(visibleJamb,d),wall(visibleJamb,d)],'#516772',clamp(hy*.0019,.55,2.4));
    line(c,[at(visibleJamb,d,top+.017),at(visibleJamb,mix(d,back,.18),top+.017)],'#c0d8c8',clamp(hy*.0015,.7,2.2));
    const farD=Math.min(back,d+(back-front)*.13),sz=(bottom-top)*.15;
    const plate=[at(visibleJamb,d,top+sz*2),at(visibleJamb,farD,top+sz*2),at(visibleJamb,farD,bottom-sz*1.5),at(visibleJamb,d,bottom-sz*1.5)];
    poly(c,plate,'#2d434d');line(c,[plate[3],plate[0],plate[1]],'#6c8588',clamp(hy*.0008,.4,1.4));
    for(let j=0;j<3;j++)line(c,[at(visibleJamb,d,top+sz*(2.5+j*.24)),at(visibleJamb,farD,top+sz*(2.5+j*.24))],'#718a8d',clamp(hy*.0007,.36,1.2));
  }
}
// A side door opens into the next transverse utility corridor. Both reveals and
// its ceiling lights are positioned along the cross-passage, perpendicular to the bay.
function lateralDoor(c,bay,room){
  const {a,b,top,bottom,back}=room,{at,hy}=bay;
  const u=at(a,back,top)[0]>at(a,0,top)[0]?a:b,dir=u===a?-1:1;
  const d0=back*.25,d1=back*.72,upper=top+.036,lower=bottom-.002;
  const frame=(x,l=d0,r=d1,h=upper)=>[at(x,l,h),at(x,r,h),at(x,r,lower),at(x,l,lower)];
  const outer=frame(u);c.save();clipFace(c,outer);poly(c,outer,'#132932');
  const far=u+dir*.049,exit=frame(far,d0+.004,d1-.005,upper+.005);
  poly(c,exit,'#697061');
  const path=[at(u,d0,lower),at(far,d0,lower),at(far,d1,lower),at(u,d1,lower)];poly(c,path,'#4e6467');
  for(const z of [.79,.47,.12]){
    const x=mix(u,far,z),sill=frame(x,d0,d1,upper+.002);
    line(c,[sill[3],sill[0],sill[1],sill[2]],'#6c827e',clamp(hy*.00135,.5,2));
    line(c,[at(x,mix(d0,d1,.2),upper+.003),at(x,mix(d0,d1,.79),upper+.003)],'#d6c6a1',clamp(hy*.0017,.7,2.4));
  }
  c.restore();line(c,[outer[3],outer[0],outer[1],outer[2]],'#778c8a',clamp(hy*.00155,.56,2.2));
}
function passage(c,bay,room,low){
  const {a,b,back,top,bottom}=room,{at,hy}=bay;
  const width=b-a,left=a+width*(bay.i%2?.46:.265),right=left+width*.245;
  const ceiling=top+.016,floorZ=bottom-.01,far=back+.100;
  const opening=aperture(bay,left,right,back+.0004,ceiling,floorZ);
  c.save();clipFace(c,opening);
  // The farther doorway is offset. Its light and handrail are visible at different angles.
  poly(c,opening,'#0e242e');
  const shift=width*(bay.i%2?-.028:.038),rear=aperture(bay,left+shift,right+shift,far,ceiling+.002,floorZ);
  poly(c,rear,'#415955');
  const doorLeft=left+shift+width*.062,doorRight=right+shift-width*.032;
  poly(c,aperture(bay,doorLeft,doorRight,far-.001,ceiling+.015,floorZ),'#142f39');
  line(c,[at(doorLeft,far-.002,floorZ),at(doorLeft,far-.002,ceiling+.015),at(doorRight,far-.002,ceiling+.015)],'#8eb2a5',clamp(hy*.0016,.6,2.3));
  const handle=mix(doorLeft,doorRight,.77);
  line(c,[at(handle,far-.002,floorZ-.052),at(handle,far-.002,floorZ-.042)],'#a5bba8',clamp(hy*.00135,.6,2.4));
  line(c,[at(doorLeft+.002,far-.002,ceiling+.009),at(doorLeft+(doorRight-doorLeft)*.43,far-.002,ceiling+.009)],'#d6c18a',clamp(hy*.002,.6,3));
  roomShell(c,bay,left,right,back,far,ceiling,floorZ,true,low);
  poly(c,[at(left,back,ceiling),at(right,back,ceiling),at(right,far,ceiling),at(left,far,ceiling)],'#263b43');
  for(const t of [.22,.55,.81]){
    const d=mix(back,far,t);
    line(c,[at(left,d,ceiling+.007),at(right,d,ceiling+.007)],'#99c9b9',clamp(hy*.0013,.65,2.7));
    line(c,[at(left,d,floorZ-.002),at(right,d,floorZ-.002)],'#6b827f',clamp(hy*.0011,.48,2));
  }
  c.restore();line(c,[opening[3],opening[0],opening[1],opening[2]],'#738784',clamp(hy*.0021,.6,3));
  line(c,[at(left+width*.027,back,ceiling+.002),at(right-width*.027,back,ceiling+.002)],'#cae1c4',clamp(hy*.0016,.7,2.4));
}
function bridge(c,bay,room,low){
  const {at,hy}=bay,{a,b,back,mid,bottom}=room,w=b-a;
  const x0=a+w*(bay.i%2?.13:.74),x1=x0+w*.11;
  const rear=back-.007,front=mid-.009,z=bottom-.015;
  floor(c,bay,x0,x1,rear,front,z,.0037);
  const side=x1;
  line(c,[at(side,front,z-.008),at(side,rear,z-.008)],'#b9aa81',clamp(hy*.0011,.55,1.7));
  for(const t of low?[0,1]:[0,.33,.66,1]){
    const d=mix(front,rear,t);line(c,[at(side,d,z),at(side,d,z-.008)],'#859797',clamp(hy*.00095,.45,1.35));
  }
}
function interiorSection(c,bay,low=false){
  const {at,hy}=bay;
  const w=bay.b-bay.a,seed=bay.phase;
  const a=bay.a+.0035,b=bay.b-.0035,top=.028+(.004*(bay.i%3)),bottom=.151+seed*.013;
  const back=.091+.034*seed+(bay.style==='repair'?.012:0),mid=.040+seed*.022;
  const front=.002,room={a,b,top,bottom,back,mid};
  const opening=aperture(bay,a,b,front,top,bottom);
  poly(c,opening,'#162c35');
  c.save();clipFace(c,opening);
  const wall=sectorTexture(bay,'wall');
  if(wall)textureFace(c,bay,a,b,back,top,bottom,wall);
  if(bay.pixels>32)passage(c,bay,room,low);
  roomShell(c,bay,a,b,front,back,top,bottom,false,low);
  if(bay.pixels>78)lateralDoor(c,bay,room);
  paintUtilityLayer(c,bay,'rear');
  const offset=bay.i%2?w*.16:w*.025,machineA=a+offset,machineB=Math.min(b-.004,machineA+w*.75);
  floor(c,bay,machineA,machineB,mid+.019,mid-.005,bottom-.002,.004);
  const equipment=sectorTexture(bay,'equipment');
  if(equipment)textureFace(c,bay,machineA,machineB,mid,top+.012,bottom-.002,equipment);
  if(bay.pixels>33)bridge(c,bay,room,low);
  if(!low&&bay.pixels>94){
    // A suspended cable tray runs crosswise through the room, below the structural ceiling.
    const d=mid*.65,l=a+w*.20,r=b-w*.095,h=top+.016;
    for(const u of [l,r])line(c,[at(u,d,top),at(u,d,h)],'#839493',clamp(hy*.00085,.55,1.4));
    line(c,[at(l,d,h),at(r,d,h)],'#425a65',clamp(hy*.004,1.2,6));
    for(const t of [.18,.62])line(c,[at(mix(l,r,t),d,h+.0017),at(mix(l,r,t+.18),d,h+.0017)],'#c0d6bd',clamp(hy*.0015,.68,2.5));
  }
  paintUtilityLayer(c,bay,'middle');
  // A staggered inspection gallery leaves the centre open, with a return walkway into the interior.
  const pier=bay.i%2?mix(a,b,.30):mix(a,b,.68),end=bay.i%2?a:b,z=.113;
  floor(c,bay,Math.min(pier,end),Math.max(pier,end),.044,.009,z,.004);
  if(!low&&bay.pixels>66){
    for(const t of [.15,.45,.75]){
      const u=mix(pier,end,t);
      line(c,[at(u,.009,z+.004),at(u,.04,z+.013),at(u,.04,z)],'#566e74',clamp(hy*.002,.75,3.8));
      line(c,[at(u,.009,z+.0032),at(mix(pier,end,t+.12),.009,z+.0032)],'#a5c9be',clamp(hy*.001,.55,1.6));
    }
  }
  const posts=low?2:4;
  for(let i=0;i<posts;i++){
    const u=mix(pier,end,i/(posts-1));line(c,[at(u,.009,z),at(u,.009,z-.011)],'#83a09f',clamp(hy*.0009,.4,1.6));
  }
  line(c,[at(pier,.009,z-.011),at(end,.009,z-.011)],'#bda981',clamp(hy*.0013,.52,1.8));
  c.restore();
  // The outer piers and lintel occlude all farther equipment after a camera turn.
  const nearJamb=at(a,back,top)[0]>at(a,front,top)[0]?a:b;
  const inside=nearJamb===a?a+.003:b-.003;
  poly(c,[at(nearJamb,front,top),at(inside,.013,top),at(inside,.013,bottom),at(nearJamb,front,bottom)],'#637780');
  floor(c,bay,a,b,.012,-.003,top-.004,.005);
}

function signedArea(points){
  let area=0;
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length];
    area+=(q[0]-p[0])*(q[1]+p[1]);
  }
  return -area/2;
}
const tween=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function conduitSlice(c,bay){
  const {a,b,at,hy,pixels}=bay;
  const u=t=>mix(a,b,t),section=(t,d,h)=>at(u(t),d,h);
  const wallDir=bay.i%2?1:-1;
  const mouth=bay.throat,edge=section(.52,0,.175),rear=section(.54,.154,.105);
  poly(c,mouth,pixels<32?'#1e2d34':gradient(c,...rear,...edge,[[0,'#13232b'],[.76,'#273b3f'],[1,'#344542']]));
  // The main traverses the fault and turns away, vanishing into the far seam.
  const path=[
    [-.18,.026,.148],[.22,.026,.148],[.31,.026,.125],
    [.48,.026,.125],[.48,.117,.125],[.74,.117,.125],[.79,.138,.101],[1.14,.138,.101]
  ];
  const segment=(points,base,light,r)=>{
    const wire=points.map(([t,d,z])=>section(t,d,z));
    line(c,wire,'#16262d',clamp(hy*(r+.002),.75,18));
    line(c,wire,base,clamp(hy*r,.66,16));
    if(pixels>26)line(c,points.map(([t,d,z])=>section(t,d,z-r*.24)),light,clamp(hy*r*.23,.45,4.4));
  };
  const band=(t,d,z,r)=>{
    const ring=Array.from({length:11},(_,i)=>section(t,d+Math.cos(i*tau/10)*r,z+Math.sin(i*tau/10)*r));
    line(c,ring,'#9b9f8c',clamp(hy*.00165,.55,2.5));
  };
  for(let i=0;i<3;i++){
    const t=.14+.25*i,z=.065+i*.002;
    segment([[t,.12,.038],[t,.12,z],[t,.066,z]],'#4d6668','#75878a',.0036);
  }
  for(const [i,color] of ['#628788','#8f7154','#485963'].entries()){
    const dy=.013*i,dz=.009*i;
    const pipe=path.map(([t,d,z])=>[t+.035*i,d+dy,z-dz]);
    segment(pipe,color,i===1?'#bd9b73':'#95b3a5',i===2?.0053:.0088);
    if(pixels>28)for(const t of [.09,.39,.69])band(t+.035*i,t>.5?.117+dy:.026+dy,t<.2?.148-dz:.125-dz,.0062);
  }
  for(let i=0;i<3;i++){
    const cable=[[-.12,.035,.060],[.16,.045,.080+i*.006],[.47,.082,.070+i*.004],[.56,.096,.073+i*.003],[.79,.126,.055],[1.09,.126,.057]];
    segment(cable,i===1?'#857967':'#52686b','#717f79',.0016);
  }
  if(pixels>48){
    // Separate strands emerge from the torn jacket, with only their upper ends attached.
    const tip=wallDir>0?.16:.84,z=.082;
    segment([[tip-.20*wallDir,.012,.066],[tip,.010,z]],'#69747a','#a4a79a',.007);
    for(let i=0;i<3;i++)
      segment([[tip,.010,z+.0015*i],[tip+.024*wallDir,.009,z+.004*i],[tip+(.038+.009*i)*wallDir,.005,z+.018+.008*i]],
        i===1?'#a78e68':'#839195','#84948e',.00145);
  }
}
// Angular reveals turn from the fractured strata into the horizontal tunnel. A
// cross-section seen edge-on closes naturally as this collar covers the chamber.
function rockReveal(c,bay){
  const {rim,throat,pixels}=bay;
  poly(c,rim,'#13232e');
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length,p=rim[i],q=rim[j],r=throat[j],s=throat[i];
    if(signedArea([p,q,r,s])<=.02)continue;
    const rise=q[1]-p[1],run=q[0]-p[0];
    const colors=run>Math.abs(rise)?['#26353d','#1b2b35','#35454b']:
      run< -Math.abs(rise)?['#394c53','#273942','#4b5c5e']:['#30424d','#24353e','#405158'];
    poly(c,[p,q,r,s],colors[0]);
    const tip=tween(p,r,.43+.13*Math.sin(i+bay.i));
    poly(c,[q,r,tip],colors[1]);
    if(pixels<36)continue;
    const x=tween(p,s,.18),y=tween(q,r,.25),m=tween(x,y,.58);
    line(c,[x,m,tween(m,r,.21)],colors[2],clamp(bay.hy*.00115,.52,1.9));
    if(i%3===0)poly(c,[tween(p,s,.06),tween(p,q,.32),tween(p,s,.24)],colors[2]);
  }
}
function clipRoom(c,bay){
  clipFace(c,bay.rim);
  clipFace(c,bay.throat);
}
function runoff(c,bay,time,movingCamera=false){
  const {at,waterEnd,hy,pixels,phase,lip}=bay,[center,half]=spillDimensions(bay);
  const head=.086,t=time/1000+phase*6;
  // Gravity accelerates the stream. The horizontal velocity falls off, so the
  // sheet bends over its lip before the water hangs free below the rock.
  function drop(u,y){
    const gust=y*(.029*Math.sin(9*y-t*1.1+u*3)+.020*Math.sin(17*y-t*.7-u*4));
    return at(center+half*(u*(1+.17*y)+gust),lip-.021*(1-Math.exp(-7*y))-.003*y*Math.sin(8*y-t+u),head+(waterEnd-head)*y);
  }
  const l=drop(0,0),bottom=drop(0,1);
  const water=gradient(c,l[0],l[1],l[0],bottom[1],[[0,'rgba(151,220,223,.93)'],[.11,'rgba(66,152,170,.82)'],[.56,'rgba(87,161,182,.63)'],[.83,'rgba(136,206,210,.32)'],[.97,'rgba(139,210,217,.07)'],[1,'rgba(148,217,225,0)']]);
  const ys=[0,.035,.09,.16,.29,.45,.62,.75,.86,.93,1];
  const edge=(u,y)=>drop(u,y*(.98-.042*u+.02*Math.sin(t*.6+u)));
  poly(c,[...ys.map(y=>edge(-1,y)),...ys.slice().reverse().map(y=>edge(1,y))],water);
  const coarse=pixels<28,filaments=movingCamera?3:coarse?5:12;
  for(let i=0;i<filaments;i++){
    const u=-.99+1.92*(i+.22)/filaments,seed=frac(i*.639+phase),width=(coarse?.12:.069)+.057*seed;
    const tip=.85+.14*seed;
    const tail=drop(u,tip),ribbon=gradient(c,l[0],l[1],l[0],tail[1],[[0,'rgba(216,246,236,.31)'],[.19,`rgba(182,238,233,${.21+.18*seed})`],[.73,'rgba(165,228,228,.17)'],[1,'rgba(204,244,237,0)']]);
    const bend=y=>.04*y*Math.sin(12*y-t*1.3+i)+.022*Math.sin(6*y+t*.65+i*3);
    const points=ys.map(y=>drop(u+bend(y),y*tip));
    points.push(...ys.slice().reverse().map(y=>drop(u+bend(y)+width*(1-.65*y),y*tip)));
    poly(c,points,ribbon);
  }
  const streaks=movingCamera?6:pixels>65?42:pixels>23?19:7;
  for(let i=0;i<streaks;i++){
    const seed=frac(i*.639+phase),u=-.98+1.96*frac(i*.397+phase);
    const D=frac(t*(.29+.12*seed)+frac(i*.753)),y=D*D,end=Math.min(1,y+.013+.095*y);
    const fade=(1-end)*(.24+.54*seed);
    line(c,[drop(u,y),drop(u+.012*Math.sin(t+i),end)],`rgba(216,249,241,${fade})`,clamp(hy*half*(.012+.019*seed),.45,3.8));
    if(i<filaments){
      const x=-.93+1.86*i/filaments;
      line(c,[drop(x,0),drop(x+.008,.026),drop(x+.013,.067)],'rgba(219,250,242,.5)',clamp(hy*.00135,.56,2.4));
    }
  }
  if(pixels>24&&!movingCamera){
    // Ripples travel down the feed trough, visibly turning over the leading edge.
    for(let i=0;i<4;i++){
      const progress=frac(t*.51+phase+i*.25),d=mix(.026,lip,progress);
      const u=center+half*(i%2?.13:-.64);line(c,[at(u,d,.084),at(u+half*.5,d-.001,.0845)],'#99d8d5',clamp(hy*.001,.55,2.2));
    }
    if(pixels>50){
      for(let i=0;i<12;i++){
        const x=-.99+i*.177,base=drop(x,.006+.006*Math.sin(i+t));
        c.beginPath();c.ellipse(...base,clamp(hy*.0021,.6,3),clamp(hy*.0008,.3,1.3),0,0,tau);
        c.fillStyle=`rgba(222,248,237,${.32+.24*Math.sin(t+i)})`;c.fill();
      }
    }
    const fogCount=pixels>70?22:8;
    for(let i=0;i<fogCount;i++){
      const m=frac(t*(.34+frac(i*.3)*.10)+i*.371+phase),u=Math.sin(i*31.7)*(.60+.80*m);
      const pos=drop(u,.82+.185*m+.032*Math.sin(i));
      const radius=clamp(hy*(.004+.019*m),.7,38);
      const mist=c.createRadialGradient(...pos,0,...pos,radius);mist.addColorStop(0,`rgba(170,220,224,${.37*(1-m)*(.4+m)})`);mist.addColorStop(1,'rgba(156,211,219,0)');circle(c,...pos,radius,mist);
    }
  }
}
function crew(c,bay,time){
  const {a,b,at,ux,uy,hy,pixels}=bay;
  if(bay.spill||pixels<44)return;
  const t=time/1000,w=b-a;
  // Inspection trolley runs high on the maintenance rail; boots stay on the lower catwalk.
  if(bay.cart){
    const u=a+w*(.18+.64*(.5+.5*Math.sin(t*.18+bay.phase*6))),r=Math.min(.013,w*.072),front=-.004;
    for(const offset of [-r*.75,r*.75])line(c,[at(u+offset,.01,.151),at(u+offset,front,.172)],'#8ba2a2',clamp(hy*.0012,.58,2));
    floor(c,bay,u-r,u+r,.011,front,.18,.005);
    poly(c,[at(u-r,front,.17),at(u+r,front,.17),at(u+r,front,.18),at(u-r,front,.18)],'#bc8c5b');
    const lamp=at(u+r*.75,front,.175);circle(c,...lamp,clamp(hy*.00125,.58,2.4),'#f5ddb1');
  }
  const position=t*.24+bay.phase*6;
  const u=a+w*((bay.i%2?.035:.709)+.25*(.5+.5*Math.sin(position)));
  paintUndercityTechnician(c,bay,{u,d:.015,down:.112,phase:t*3+bay.phase,appearance:bay.i%3,forward:Math.cos(position)>0?1:-1,low:bay.lowDetail});
  // The handrail is closer to the camera than the worker's boots and waist.
  const railStart=mix(a,b,bay.i%2?.30:.68),railEnd=bay.i%2?a:b;
  line(c,[at(railStart,.009,.102),at(railEnd,.009,.102)],'#bda981',clamp(hy*.0013,.52,1.8));
  if(bay.suspended&&pixels>85){
    const position=mix(a,b,.49);
    paintUndercityTechnician(c,bay,{u:position,d:.001,down:.198,phase:t*.62+bay.phase,appearance:2,stationary:true,low:bay.lowDetail});
    const crate=position+.010;
    poly(c,[at(crate,.004,.195),at(crate+.007,.004,.195),at(crate+.007,-.001,.195),at(crate,-.001,.195)],'#c49a6c');
    poly(c,[at(crate,-.001,.195),at(crate+.007,-.001,.195),at(crate+.007,-.001,.198),at(crate,-.001,.198)],'#986c53');
    line(c,[at(crate,.001,.198),at(position+.006,.001,.198),at(position+.003,.001,.193)],'#aa9678',clamp(hy*.00068,.48,1.6));
  }
  if(bay.style==='server'&&pixels>86){
    for(let i=0;i<4;i++){
      const uLed=mix(a,b,.16+i*.185),pt=at(uLed,.015,.075+i%2*.01);
      rect(c,pt[0],pt[1],clamp(hy*.00125,.65,2.6),clamp(hy*.001,.65,1.8),((Math.floor(t*1.35)+i)%4)?'#78c9ad':'#d0b779');
    }
  }
}
function paintActivity(c,bay,time,moving=false){
  if(bay.spill){
    runoff(c,bay,time,moving);
  }else if(!bay.conduitOnly&&bay.pixels>(moving?70:44)){
    c.save();clipRoom(c,bay);crew(c,bay,time);c.restore();
  }
}
function livePaint(c,layout,time){
  for(const bay of layout.visible)paintActivity(c,bay,time);
}

// Distant rooms keep three independent image planes. Textures are built once
// per cavern; their anchor and orientation still follow that cavern in an orbit.
const planeTextures=new WeakMap();
const planeInset={rear:.111,middle:.052,front:.001};
function getPlane(bay,layer){
  const item=bay.model;
  let cache=planeTextures.get(item);if(!cache){cache=new Map();planeTextures.set(item,cache);}
  if(cache.has(layer))return cache.get(layer);
  const {a,b,i}=item,w=b-a,top=.010,bottom=.215;
  const W=Math.max(50,Math.round(w*550)),H=118;
  const image=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
  image.width=W;image.height=H;
  const c=image.getContext('2d');if(!c)return null;
  const ux=W/w,hy=H/(bottom-top),inset=planeInset[layer];
  const flat={...item,hy,ux,uy:0,pixels:W,face:1,lowDetail:true,sideLength:b+.2,
    at:(u,d,h)=>[(u-a)*ux,(h-top-.12*(d-inset))*hy]};
  const wallTop=.028+.004*(i%3),floorZ=.151+item.phase*.013;
  if(layer==='rear'){
    const tex=sectorTexture(flat,'wall');if(tex)textureFace(c,flat,a+.0035,b-.0035,inset,wallTop,floorZ,tex);
    passage(c,flat,{a:a+.0035,b:b-.0035,top:wallTop,bottom:floorZ,back:inset},true);
  }else if(layer==='middle'){
    const l=a+w*(i%2?.16:.025),r=Math.min(b-.004,l+w*.75),tex=sectorTexture(flat,'equipment');
    if(tex)textureFace(c,flat,l,r,inset,wallTop+.012,floorZ-.002,tex);
  }else{
    truss(c,flat);
    const pier=mix(a,b,i%2?.30:.68),end=i%2?a:b;
    floor(c,flat,Math.min(pier,end),Math.max(pier,end),.043,.009,.113,.004);
    line(c,[flat.at(pier,.009,.103),flat.at(end,.009,.103)],'#b9ab81',1.2);
  }
  paintUtilityLayer(c,flat,layer);
  cache.set(layer,image);return image;
}
function distantChamber(c,bay){
  const {a,b,i,at,phase}=bay,top=.028+.004*(i%3),bottom=.151+phase*.013;
  function plane(layer){
    const image=getPlane(bay,layer);
    if(image)textureFace(c,bay,a,b,planeInset[layer],.010,.215,image);
  }
  c.save();
  const opening=aperture(bay,a+.0035,b-.0035,.002,top,bottom);
  clipFace(c,opening);poly(c,opening,'#182d37');plane('rear');
  poly(c,[at(a,.002,bottom),at(a,.111,bottom),at(b,.111,bottom),at(b,.002,bottom)],'#3c525a');
  const u=at(a,.111,top)[0]>at(a,.002,top)[0]?a:b;
  poly(c,[at(u,.002,top),at(u,.111,top),at(u,.111,bottom),at(u,.002,bottom)],'#2e454f');
  plane('middle');c.restore();plane('front');
}
function architecturePaint(c,layout,moving=false){
  for(const bay of layout.visible){
    if(bay.pixels<4)continue;
    c.save();clipFace(c,bay.rim);
    rockReveal(c,bay);
    c.save();clipFace(c,bay.throat);
    if(bay.conduitOnly){
      conduitSlice(c,bay);
    }else if(bay.pixels<83){
      distantChamber(c,bay);
    }else{
      bay.lowDetail=moving;
      interiorSection(c,bay,moving);
      truss(c,bay);
      paintUtilityLayer(c,bay,'front');
    }
    c.restore();c.restore();
    // The outlet is a physical flume from the machinery face out to the break.
    if(bay.spill){c.save();clipFace(c,bay.rim);spillway(c,bay);c.restore();}
  }
}
export function paintOrbitUndercity(ctx,system,cam,elapsedMs=0){
  const layout=projectLayout(system,cam);ctx.save();
  architecturePaint(ctx,layout,true);
  for(const bay of layout.visible)paintActivity(ctx,bay,elapsedMs,true);
  ctx.restore();
}
export function undercityInspection(system,view='undercity'){
  const {sides,unit}=plan(system),side=sides[2];
  const poses={
    'inner-halls':{index:0,u:.54,d:.021,z:.101,angle:.24,pitch:.25,width:.32,height:.175},
    'utility-junction':{index:3,u:.50,d:.015,z:.133,angle:-.25,pitch:.255,width:.31,height:.177},
    undercity:{index:2,u:.50,d:-.045,z:.164,angle:-.21,pitch:.34,width:.55,height:.33}
  };
  const pose=poses[view]||poses.undercity,bay=side[pose.index]||sides[1].at(-1);
  const [x,y,z]=bay.point(mix(bay.a,bay.b,pose.u),pose.d,pose.z);
  return {x,y,z,angle:pose.angle+(bay.side===1?Math.PI/2:0),pitch:pose.pitch,width:pose.width*unit,height:pose.height*unit};
}

export function mountUndercity(hull,system,cam,{elapsedMs,paused,reducedMotion,fastView}){
  const layout=projectLayout(system,cam),[x,y,right,bottom]=layout.bounds,width=right-x,height=bottom-y;
  if(!layout.visible.length||width<1||height<1)return null;
  // The cutaway renderer never allocates a canvas above the rim when viewing the city from above.
  const host=document.createElementNS(NS,'foreignObject');
  for(const [k,v] of Object.entries({x,y,width,height,'pointer-events':'none','aria-hidden':'true','data-undercity':'galleries-and-spillways'}))host.setAttribute(k,v);
  const div=document.createElementNS(HTML,'div');div.style.cssText='position:relative;width:100%;height:100%;pointer-events:none';host.append(div);hull.append(host);
  const ratio=Math.min(1.65,globalThis.devicePixelRatio||1);
  function canvasLayer(){
    const el=document.createElementNS(HTML,'canvas');el.width=Math.ceil(width*ratio);el.height=Math.ceil(height*ratio);
    el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';div.append(el);
    const c=el.getContext('2d');if(!c)return null;c.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio);return c;
  }
  const base=canvasLayer();if(!base){host.remove();return null;}
  architecturePaint(base,layout,fastView);
  const animate=!fastView&&!paused&&!reducedMotion&&layout.visible.some(b=>b.spill||!b.conduitOnly&&b.pixels>44);
  if(!animate){livePaint(base,layout,elapsedMs);return null;}
  const live=canvasLayer();if(!live){livePaint(base,layout,elapsedMs);return null;}
  let last=-1;
  function tick(time){
    const frame=Math.floor(time/50);if(frame===last)return;last=frame;live.clearRect(x,y,width,height);livePaint(live,layout,time);
  }
  tick(elapsedMs);return {moving:true,tick};
}
