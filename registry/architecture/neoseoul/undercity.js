import {paintSectorWall,paintSectorEquipment} from './undercity-sectors.js?v=depth1';
import {paintUtilityLayer} from './undercity-utilities.js?v=depth1';
import {paintUndercityTechnician} from './undercity-workers.js?v=depth1';
// Cross-sections are painted in the vertical planes of the surveyed perimeter.
// Local coordinates are distances in units of the shorter side of the island.
const NS='http://www.w3.org/2000/svg',HTML='http://www.w3.org/1999/xhtml';
const models=new WeakMap(),textures=new Map();
const floorPlans=[
  ['repair','server','power','repair','pump','server','power','pump'],
  ['power','repair','server','pump','repair','power','server','pump'],
  ['power','repair','server','repair','power','pump','server','repair'],
  ['pump','server','repair','power','server','repair','pump','power']
];
const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const frac=x=>x-Math.floor(x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function surfacePoint(s,side,u,inset,down,unit){
  const t=u*unit,d=inset*unit;
  if(side===0)return [s.x+s.w-t,s.y+d,-down*unit];
  if(side===1)return [s.x+s.w-d,s.y+s.h-t,-down*unit];
  if(side===2)return [s.x+t,s.y+s.h-d,-down*unit];
  return [s.x+d,s.y+t,-down*unit];
}
function plan(s){
  if(models.has(s))return models.get(s);
  const unit=Math.min(s.w,s.h),sides=[];
  for(let side=0;side<4;side++){
    const length=(side%2?s.h:s.w)/unit,count=Math.max(4,Math.round(length/.20)),bays=[];
    for(let i=0;i<count;i++){
      const a=i/count*length+.006,b=(i+1)/count*length-.006;
      const spill=i===Math.floor(count*.54)||(count>=7&&i===(side%2?1:count-2));
      bays.push({a,b,side,i,spill,style:floorPlans[side][i%8],
        phase:frac(i*.427+side*.319),waterEnd:.318+frac(i*.711+side*.37)*.092,
        suspended:i%4===1,cart:i%3===0});
    }
    sides.push({side,length,bays,point:(u,d,h)=>surfacePoint(s,side,u,d,h,unit)});
  }
  const model={unit,sides};models.set(s,model);return model;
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
  for(const side of model.sides){
    if(facing[side.side]<.065)continue;
    const screen=(u,d,h)=>{const q=side.point(u,d,h);return cam.project(q,q[2]);};
    const origin=screen(0,0,0),U=screen(1,0,0),D=screen(0,1,0),H=screen(0,0,1);
    const ux=U[0]-origin[0],uy=U[1]-origin[1],dx=D[0]-origin[0],dy=D[1]-origin[1],hy=H[1]-origin[1];
    const at=(u,d,h)=>[origin[0]+u*ux+d*dx,origin[1]+u*uy+d*dy+h*hy];
    for(const bay of side.bays){
      const {a,b,spill,waterEnd}=bay;
      const lo=.018,hi=spill?waterEnd+.022:.224;
      const xrange=spill?-.055:-.012;
      const corners=[at(a,xrange,lo),at(b,xrange,lo),at(a,.173,lo),at(b,.173,lo),at(a,xrange,hi),at(b,xrange,hi),at(a,.173,hi),at(b,.173,hi)];
      const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]);
      const box=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)+2,Math.max(...ys)+2];
      if(box[2]<0||box[0]>cam.w||box[3]<0||box[1]>cam.h)continue;
      for(let j=0;j<4;j++)bounds[j]=(j<2?Math.min:Math.max)(bounds[j],box[j]);
      const center=side.point((a+b)*.5,0,.1);
      visible.push({...bay,at,ux,uy,hy,sideLength:side.length,unit:model.unit,depthU:uy*cam.sz/cam.sy,depthD:dy*cam.sz/cam.sy,depthUp:hy*cam.sy/cam.sz,pixels:(b-a)*ux,face:facing[side.side],depth:center[0]*cam.si+center[1]*cam.co});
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
  const center=(bay.a+bay.b)/2,half=(bay.b-bay.a)*.195;
  return [center,half];
}
function spillway(c,bay){
  const {at,hy}=bay,[center,half]=spillDimensions(bay),l=center-half,r=center+half;
  const portal=[at(l-.006,.029,.048),at(r+.006,.029,.048),at(r+.006,.029,.101),at(l-.006,.029,.101)];
  poly(c,portal,'#101f2a');
  // Spill controls and the covered upstream conduit connect to a real open trough.
  for(const u of [l,r]){
    poly(c,[at(u-.003,.04,.049),at(u+.003,.04,.049),at(u+.003,.04,.105),at(u-.003,.04,.105)],'#708b94');
    line(c,[at(u,.029,.082),at(u,-.023,.081),at(u,-.026,.091)],'#8badaf',clamp(hy*.0052,1.2,9));
  }
  for(let i=0;i<6;i++){
    const u=mix(l,r,(i+.5)/6);line(c,[at(u,.025,.052),at(u,.025,.076)],'#647d85',clamp(hy*.0018,.6,3));
  }
  poly(c,[at(l,.037,.083),at(r,.037,.083),at(r,-.023,.086),at(l,-.023,.086)],'#549ba8');
  floor(c,bay,l-.012,l-.003,.032,-.026,.079,.011);floor(c,bay,r+.003,r+.012,.032,-.026,.079,.011);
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
  const ceiling=top+.016,floorZ=bottom-.01,far=back+.041;
  const opening=aperture(bay,left,right,back+.0004,ceiling,floorZ);
  c.save();clipFace(c,opening);
  // The farther doorway is offset. Its light and handrail are visible at different angles.
  poly(c,opening,'#0e242e');
  const shift=width*(bay.i%2?-.028:.038),rear=aperture(bay,left+shift,right+shift,far,ceiling+.002,floorZ);
  poly(c,rear,'#26434e');
  const doorLeft=left+shift+width*.062,doorRight=right+shift-width*.032;
  poly(c,aperture(bay,doorLeft,doorRight,far-.001,ceiling+.015,floorZ),'#142f39');
  line(c,[at(doorLeft,far-.002,floorZ),at(doorLeft,far-.002,ceiling+.015),at(doorRight,far-.002,ceiling+.015)],'#8eb2a5',clamp(hy*.0016,.6,2.3));
  roomShell(c,bay,left,right,back,far,ceiling,floorZ,true,low);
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
  if(bay.spill)spillway(c,bay);
}
function staticPaint(c,layout,low=false){
  for(const bay of layout.visible){
    if(bay.face<.105||bay.pixels<7)continue;
    bay.lowDetail=low;
    interiorSection(c,bay,low);
    truss(c,bay);
    paintUtilityLayer(c,bay,'front');
  }
}
function runoff(c,bay,time,movingCamera=false){
  const {at,waterEnd,hy,pixels,phase}=bay,[center,half]=spillDimensions(bay);
  const head=.086,t=time/1000+phase*6;
  // Gravity accelerates the stream. The horizontal velocity falls off, so the
  // sheet bends over its lip before the water hangs free below the rock.
  function drop(u,y){
    const gust=y*(.029*Math.sin(9*y-t*1.1+u*3)+.020*Math.sin(17*y-t*.7-u*4));
    return at(center+half*(u*(1+.17*y)+gust),-.023-.021*(1-Math.exp(-7*y))-.003*y*Math.sin(8*y-t+u),head+(waterEnd-head)*y);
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
      const progress=frac(t*.51+phase+i*.25),d=mix(.026,-.023,progress);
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
function livePaint(c,layout,time){
  for(const bay of layout.visible){
    if(bay.spill)runoff(c,bay,time);
    else crew(c,bay,time);
  }
}

// Distant cutaways share three cached elevations, painted in three distinct world planes.
// A single facade never replaces a room while orbiting. The reveal and floor between
// the outer opening and the back wall still change shape with camera yaw and pitch.
const planeTextures=new WeakMap();
const planeInset={rear:.111,middle:.052,front:.001};
function getPlane(side,model,layer){
  let cache=planeTextures.get(side);if(!cache){cache=new Map();planeTextures.set(side,cache);}
  if(cache.has(layer))return cache.get(layer);
  const W=Math.round(side.length*620),H=124,top=.018,bottom=.218;
  const image=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
  image.width=W;image.height=H;
  const c=image.getContext('2d');if(!c)return null;
  const ux=W/side.length,hy=H/(bottom-top),inset=planeInset[layer];
  for(const item of side.bays){
    const {a,b,i}=item,w=b-a,wallTop=.028+.004*(i%3),floorZ=.151+item.phase*.013;
    const bay={...item,hy,ux,uy:0,pixels:w*ux,face:1,lowDetail:true,sideLength:side.length,unit:model.unit,
      at:(u,d,h)=>[u*ux,(h-top-.12*(d-inset))*hy]};
    if(layer==='rear'){
      const tex=sectorTexture(bay,'wall');if(tex)textureFace(c,bay,a+.0035,b-.0035,inset,wallTop,floorZ,tex);
      // Small repeated frames read as a passage even at overview resolution.
      passage(c,bay,{a:a+.0035,b:b-.0035,top:wallTop,bottom:floorZ,back:inset},true);
    }else if(layer==='middle'){
      const l=a+w*(i%2?.16:.025),r=Math.min(b-.004,l+w*.75),tex=sectorTexture(bay,'equipment');
      if(tex)textureFace(c,bay,l,r,inset,wallTop+.012,floorZ-.002,tex);
    }else{
      truss(c,bay);
      const pier=mix(a,b,i%2?.30:.68),end=i%2?a:b;
      floor(c,bay,Math.min(pier,end),Math.max(pier,end),.043,.009,.113,.004);
      line(c,[bay.at(pier,.009,.103),bay.at(end,.009,.103)],'#b9ab81',1.2);
    }
    paintUtilityLayer(c,bay,layer);
  }
  cache.set(layer,image);return image;
}
function pathPoints(c,points){c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();}
function distantSide(c,side,model,bays){
  const ref=bays[0];
  function plane(layer){
    const image=getPlane(side,model,layer);if(!image)return;
    const origin=ref.at(0,planeInset[layer],.018),w=side.length;
    c.save();c.transform(w*ref.ux,w*ref.uy,0,.2*ref.hy,...origin);c.drawImage(image,0,0,1,1);c.restore();
  }
  c.save();c.beginPath();
  for(const bay of bays){
    const top=.028+.004*(bay.i%3),bottom=.151+bay.phase*.013;
    pathPoints(c,aperture(bay,bay.a+.0035,bay.b-.0035,.002,top,bottom));
  }
  c.fillStyle='#182d37';c.fill();c.clip();plane('rear');
  for(const bay of bays){
    const a=bay.a+.0035,b=bay.b-.0035,top=.028+.004*(bay.i%3),bottom=.151+bay.phase*.013,{at}=bay;
    poly(c,[at(a,.002,bottom),at(a,.111,bottom),at(b,.111,bottom),at(b,.002,bottom)],'#3c525a');
    const u=at(a,.111,top)[0]>at(a,.002,top)[0]?a:b;
    poly(c,[at(u,.002,top),at(u,.111,top),at(u,.111,bottom),at(u,.002,bottom)],'#2e454f');
    const x=mix(a,b,.48);line(c,[at(x,.002,bottom),at(x,.111,bottom)],'#617479',.65);
  }
  plane('middle');c.restore();plane('front');
  for(const bay of bays)if(bay.spill)spillway(c,bay);
}
function architecturePaint(c,layout,s,moving=false){
  const model=plan(s),groups=new Map();
  for(const bay of layout.visible){
    if(bay.face<.105||bay.pixels<7)continue;
    const list=groups.get(bay.side)||[];list.push(bay);groups.set(bay.side,list);
  }
  for(const [side,bays] of groups){
    if(bays[0].pixels<86){distantSide(c,model.sides[side],model,bays);continue;}
    staticPaint(c,{visible:bays},moving);
  }
}

// The same portals clip the three depth planes at rest and during a camera gesture.
export function paintOrbitUndercity(ctx,system,cam,elapsedMs=0){
  const layout=projectLayout(system,cam);ctx.save();
  architecturePaint(ctx,layout,system,true);
  for(const bay of layout.visible){
    if(bay.spill)runoff(ctx,bay,elapsedMs,true);else if(bay.pixels>84)crew(ctx,bay,elapsedMs);
  }
  ctx.restore();
}
export function undercityInspection(system,view='undercity'){
  const {sides,unit}=plan(system),side=sides[2],waterIndex=Math.floor(side.bays.length*.54);
  const views={
    'inner-halls':{index:waterIndex-2,u:.88,d:.049,z:.088,angle:.38,pitch:.375,width:.34,height:.19},
    'utility-junction':{index:waterIndex+1,u:.52,d:.048,z:.132,angle:-.39,pitch:.42,width:.32,height:.194},
    undercity:{index:waterIndex,u:.5,d:-.012,z:.18,angle:-.25,pitch:.49,width:.66,height:.385}
  };
  const pose=views[view]||views.undercity,bay=side.bays[clamp(pose.index,0,side.bays.length-1)];
  const [x,y,z]=side.point(mix(bay.a,bay.b,pose.u),pose.d,pose.z);
  return {x,y,z,angle:pose.angle,pitch:pose.pitch,width:pose.width*unit,height:pose.height*unit};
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
  architecturePaint(base,layout,system,fastView);
  const animate=!fastView&&!paused&&!reducedMotion&&layout.visible.some(b=>b.spill||b.pixels>44);
  if(!animate){livePaint(base,layout,elapsedMs);return null;}
  const live=canvasLayer();if(!live){livePaint(base,layout,elapsedMs);return null;}
  let last=-1;
  function tick(time){
    const frame=Math.floor(time/50);if(frame===last)return;last=frame;live.clearRect(x,y,width,height);livePaint(live,layout,time);
  }
  tick(elapsedMs);return {moving:true,tick};
}
