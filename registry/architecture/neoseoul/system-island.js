import {mountUndercity} from './undercity.js?v=cutaway1';
import {sectionBays,sectionPoint,sectionDepth} from './island-section.js?v=cutaway1';
// The upper rim is the four surveyed corners of the system, at the same elevation
// as its buildings. All of the sculpted material is below, and inside, that rim.
const NS='http://www.w3.org/2000/svg';
const meshes=new WeakMap();
let sequence=0;
const dormant={moving:false,tick(){}};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const fmt=v=>Math.round(v*100)/100;
const pair=p=>fmt(p[0])+','+fmt(p[1]);
const outline=points=>'M'+points.map(pair).join('L')+'Z';
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function add(parent,name,attrs){
  const e=document.createElementNS(NS,name);
  for(const [key,val] of Object.entries(attrs))e.setAttribute(key,val);
  parent.append(e);
  return e;
}
function noise(i,seed){
  const n=Math.sin(i*37.81+seed*79.52)*43758.5453;
  return n-Math.floor(n);
}
const basalt=[
  ['#33454e','#40535a','#415b61','#516269','#3d515b'],
  ['#293a46','#354751','#334b55','#40515c','#2d4351'],
  ['#202f40','#263948','#293b4b','#324554','#253447'],
  ['#1a2636','#213040','#273342','#202b3c','#253745']
];
const bedding=['#49545a','#3e5257','#535452','#3d5059','#555954'];
const lerp=(a,b,t)=>a+(b-a)*t;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const difference=(a,b)=>a.map((v,k)=>v-b[k]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function normalized(v){const l=Math.hypot(...v)||1;return v.map(x=>x/l);}
// Fans of disconnected shale and the cut ends of occasional utility conduits
// project out of the exposed rock. A socket starts behind the stone plane.
function conduit(faces,p,side,unit,seed){
  const normal=[[0,-1],[1,0],[0,1],[-1,0]][side];
  const local=(u,n,h)=>[p[0]+unit*(normal[1]*u+normal[0]*n),p[1]+unit*(-normal[0]*u+normal[1]*n),p[2]+unit*h];
  const addFace=(pts,color,out)=>{
    const n=cross(difference(pts[1],pts[0]),difference(pts[2],pts[0]));
    faces.push({p:dot(n,out)>0?pts.reverse():pts,color});
  };
  const r=(.0036+.0023*noise(seed,14))*unit;
  const end=local(.014+.021*noise(seed,22),.025+.015*noise(seed,4),-.017-.045*noise(seed,23));
  const centres=[local(0,-.013,.002),local(0,.011,0),local(.007,.023,-.010),end];
  const tangent=[normal[1],-normal[0],0],tube=[],last=centres.length-1;
  for(let j=0;j<=last;j++){
    const dir=normalized(difference(centres[Math.min(j+1,last)],centres[Math.max(0,j-1)]));
    const v=normalized(cross(dir,tangent)),u=normalized(cross(v,dir));
    tube.push(Array.from({length:6},(_,k)=>{
      const a=k*Math.PI/3,radius=r*(j===0?1.18:1);
      return centres[j].map((x,i)=>x+radius*(u[i]*Math.cos(a)+v[i]*Math.sin(a)));
    }));
  }
  const colours=seed%2?['#644e42','#8d6a4e','#8d725b','#50464a','#49434a','#685447']:
    ['#45626a','#6e898c','#70878b','#3e5863','#334854','#415764'];
  for(let j=0;j<last;j++)for(let k=0;k<6;k++){
    const l=(k+1)%6;addFace([tube[j][k],tube[j][l],tube[j+1][l],tube[j+1][k]],colours[k],difference(tube[j][k],centres[j]));
  }
  const outward=difference(centres[last],centres[last-1]),rim=tube[last];
  const inner=rim.map(q=>mix(end,q,.65));
  for(let k=0;k<6;k++){const l=(k+1)%6;addFace([rim[k],rim[l],inner[l],inner[k]],'#9a9280',outward);}
  addFace(inner,'#121a22',outward);
}
// A closed pocket of dark bedrock sits behind every opening. The galleries
// render in front of this blind end when the camera can see through the mouth.
function digPocket(s,side,bay,faces){
  const mid=(bay.a+bay.b)/2,level=(bay.top+bay.bottom)/2;
  const mouth=bay.outline.map(([u,d])=>sectionPoint(s,side,u,0,d));
  const back=bay.outline.map(([u,d])=>sectionPoint(s,side,lerp(mid,u,.81),.106+.024*Math.cos((u-mid)*7),lerp(level,d,.75)));
  for(let i=0;i<mouth.length;i++){
    const j=(i+1)%mouth.length;
    faces.push({p:[mouth[j],mouth[i],back[i],back[j]],color:['#182733','#1b2b35','#172531'][i%3]});
  }
  const n=mouth.length/2;
  for(let i=0;i<n-1;i++){
    const j=back.length-1-i;
    faces.push({p:[back[i+1],back[i],back[j],back[j-1]],color:'#101d28'});
  }
}
function sideColumns(s,side,length){
  const columns=[],bays=sectionBays(s,side);
  const column=(u,roof,sill,bay=-1)=>columns.push({u,roof,sill,bay});
  column(0,.081,.195);
  for(const bay of bays){
    const last=columns[columns.length-1],m=lerp(last.u,bay.a,.48);
    if(bay.a-last.u>.032)column(m,.075,.194);
    const knots=bay.outline.length/2;
    for(let i=0;i<knots;i++){
      const [u,roof]=bay.outline[i],[,sill]=bay.outline[2*knots-1-i];
      column(u,roof,sill,bay.index);
    }
  }
  const end=columns[columns.length-1];
  if(length-end.u>.04)column(lerp(end.u,length,.46),.08,.199);
  column(length,.081,.195);
  return columns;
}
export function islandHull(s){
  if(meshes.has(s))return meshes.get(s);
  const unit=Math.min(s.w,s.h),faces=[];
  const corners=[[s.x,s.y,0],[s.x+s.w,s.y,0],[s.x+s.w,s.y+s.h,0],[s.x,s.y+s.h,0]];
  for(let side=0;side<4;side++){
    const length=(side%2?s.h:s.w)/unit,columns=sideColumns(s,side,length);
    for(const bay of sectionBays(s,side))digPocket(s,side,bay,faces);
    const point=(u,d)=>sectionPoint(s,side,u,0,d);
    for(const c of columns){
      const edge=point(c.u,0),x=(edge[0]-s.x)/unit,y=(edge[1]-s.y)/unit;
      // Sampling in deck coordinates also sews the two copies of each corner.
      const grain=(f,k)=>.5+.25*Math.sin(f*(x*.91+y*.67)+k)+.25*Math.cos(f*(y*1.72-x*.82)+k*1.6);
      const apron=Math.max(c.sill+.034,.286+.053*grain(17,7));
      const depths=[0,.006+.021*grain(23,1),c.roof,c.sill,apron,Math.max(apron+.043,.402+.077*grain(13,2)),.513+.107*grain(14,3),.666+.079*grain(18,9)];
      c.rows=depths.map((d,i)=>{
        const drift=i<4?0:.036*Math.sin(Math.PI*c.u/length)*(grain(8,i*1.6)-.5);
        return point(c.u+drift,d);
      });
    }
    const colour=(band,seed,sub)=>basalt[band][clamp(Math.floor(noise(seed,sub)*3.9)+(side===2?1:0),0,4)];
    const triangle=(a,b,c,color)=>faces.push({p:[a,b,c],color});
    for(let i=0;i<columns.length-1;i++){
      const a=columns[i],b=columns[i+1],A=a.rows,B=b.rows,seed=i+side*113;
      const aperture=a.bay>=0&&a.bay===b.bay;
      for(let j=0;j<A.length-1;j++){
        if(j===2&&aperture)continue;
        const band=j<2?0:j<4?1:j===4?2:3;
        const c0=colour(band,seed,5+j),c1=colour(band,seed,22+j);
        if((i+j)%3===1){triangle(B[j],A[j],B[j+1],c0);triangle(A[j],A[j+1],B[j+1],c1);}
        else{triangle(B[j],A[j],A[j+1],c0);triangle(B[j],A[j+1],B[j+1],c1);}
      }
      triangle(B[7],A[7],point(a.u,sectionDepth),colour(3,seed,9));
      if(!aperture&&a.bay!==b.bay&&(i+side)%3===1){
        const anchor=mix(mix(A[3],B[3],.38),mix(A[4],B[4],.38),.53);
        conduit(faces,anchor,side,unit,seed);
      }
      // Discontinuous wedges follow different faults, away from service openings.
      if((i+side)%4===1){
        const band=(i+2*side)%3===1?4:(!aperture?2:3),width=.58+.25*noise(seed,2);
        const r=mix(A[band],A[band+1],.25+.41*noise(seed,8)),t=mix(B[band],B[band+1],.33+.36*noise(seed,3));
        const tip=mix(r,t,width),fracture=mix(r,t,.26);
        fracture[2]-=(.003+.009*noise(seed,1))*unit;
        const projectedNormal=[[0,-1],[1,0],[0,1],[-1,0]][side];
        fracture[0]+=.009*unit*projectedNormal[0];fracture[1]+=.009*unit*projectedNormal[1];
        triangle(tip,r,fracture,bedding[seed%5]);
      }
      if((i+2*side)%5===2){
        const left=mix(A[4],A[5],.26),right=mix(B[4],B[5],.35),heel=mix(A[5],B[5],.51);
        const end=mix(mix(left,right,.43),heel,.83);end[2]-=unit*(.071+.091*noise(seed,1));
        triangle(right,left,end,colour(2,seed,31));triangle(heel,right,end,colour(3,seed,6));
        triangle(left,heel,end,colour(3,seed,3));
      }
    }
  }
  const mesh={corners,faces,girders:[],motors:[],unit};meshes.set(s,mesh);return mesh;
}

function signedArea(p){
  let twice=0;
  for(let i=0;i<p.length;i++){
    const q=p[(i+1)%p.length];
    twice+=p[i][0]*q[1]-p[i][1]*q[0];
  }
  return twice;
}
function visibleBox(points,w,h,pad=3){
  return !points.every(p=>p[0]<-pad)&&!points.every(p=>p[0]>w+pad)&&
    !points.every(p=>p[1]<-pad)&&!points.every(p=>p[1]>h+pad);
}
function deckOnScreen(points,w,h){
  if(!visibleBox(points,w,h))return false;
  // A rotated island's bounding box includes empty sky. Test the four edge normals
  // as well, so zooming into an external district can put the mesh clock to sleep.
  return points.every(([x,y],i)=>{
    const b=points[(i+1)%points.length],dx=b[0]-x,dy=b[1]-y;
    const px=dy<0?w+2:-2,py=dx>0?h+2:-2;
    return dx*(py-y)-dy*(px-x)>=0;
  });
}
const pulses=[
  {at:420,duration:3200,u:.25,v:.32,reach:.80},
  {at:9640,duration:4100,u:.84,v:.77,reach:.92},
  {at:22150,duration:3600,u:.49,v:.18,reach:.85},
  {at:32720,duration:3300,u:.13,v:.74,reach:.82}
];
function makeDeck(parent,s,cam,id,still,quiet,fast){
  const {w,h}=s,origin=cam.project([s.x,s.y]);
  const transform='matrix('+[cam.co*cam.k,cam.si*cam.sy*cam.k,-cam.si*cam.k,
    cam.co*cam.sy*cam.k,...origin].join(' ')+')';
  const deck=add(parent,'g',{transform,'data-island-surface':'mesh'});
  const defs=add(deck,'defs',{}),glaze=add(defs,'linearGradient',{id:id+'-film',x2:'90%',y2:'100%'});
  for(const [offset,color,alpha] of [['0%','#53798c',.125],['52%','#457a85',.14],['100%','#32837d',.19]])
    add(glaze,'stop',{offset,'stop-color':color,'stop-opacity':alpha});
  add(deck,'rect',{x:0,y:0,width:w,height:h,fill:'url(#'+id+'-film)'});
  const nominal=Math.min(w,h)/19,cols=Math.round(w/nominal),rows=Math.round(h/nominal);
  const cellPx=nominal*cam.k*cam.sy;
  const stride=cellPx<5 ? 4 : cellPx<10 ? 2 : cellPx>40&&!fast ? .5 : 1;
  let minor='',major='';
  for(let x=stride;x<cols;x+=stride){
    const xx=fmt(w*x/cols),line='M'+xx+',0V'+fmt(h);
    if((x/stride)%4===0)major+=line;else minor+=line;
  }
  for(let y=stride;y<rows;y+=stride){
    const yy=fmt(h*y/rows),line='M0,'+yy+'H'+fmt(w);
    if((y/stride)%4===0)major+=line;else minor+=line;
  }
  const line={fill:'none','vector-effect':'non-scaling-stroke'};
  add(deck,'path',{...line,d:minor,stroke:'#6ab6be','stroke-width':.62,'stroke-opacity':.26});
  add(deck,'path',{...line,d:major,stroke:'#7dc6c7','stroke-width':.78,'stroke-opacity':.36});
  if(fast)return dormant;
  const g=add(defs,'radialGradient',{id:id+'-current',gradientUnits:'userSpaceOnUse',cx:0,cy:0,r:1});
  for(const [offset,color,alpha] of [
    ['0%','#62aeba',0],['57%','#62aeba',0],['66%','#6ec6cc',.23],['74%','#5ea5b8',.07],
    ['80%','#67bcc4',.24],['89%','#a1fff0',.95],['95%','#77dbdb',.50],['100%','#6ec9d3',0]
  ])add(g,'stop',{offset,'stop-color':color,'stop-opacity':alpha});
  // Scale this stroke with the deck. A non-scaling stroke evaluates its gradient
  // in screen coordinates and the wave would slide away from its grid on zoom.
  const wave=add(deck,'path',{d:minor+major,fill:'none',stroke:'url(#'+id+'-current)',
    'stroke-width':1.5/(cam.k*Math.sqrt(cam.sy)),opacity:0,'data-island-wave':'mesh'});
  let previous=null,bucket=-1;
  function paint(elapsedMs){
    const frame=Math.floor(elapsedMs/42);
    if(frame===bucket)return;
    bucket=frame;
    const time=elapsedMs%43600,event=pulses.find(e=>e.at<=time&&time<e.at+e.duration);
    if(!event){
      if(previous)wave.setAttribute('opacity',0);
      previous=null;
      return;
    }
    if(event!==previous){
      g.setAttribute('cx',fmt(event.u*w));
      g.setAttribute('cy',fmt(event.v*h));
    }
    const t=(time-event.at)/event.duration;
    const fade=Math.min(t/.18,1,(1-t)/.26);
    g.setAttribute('r',fmt(Math.max(1,w,h)*event.reach*(.035+.965*t)));
    wave.setAttribute('opacity',fmt(fade*(quiet ? .25 : .84)));
    previous=event;
  }
  paint(still.time);
  return {moving:!still.frozen,tick:still.frozen?dormant.tick:paint};
}

export function drawSystemIsland(parent,system,cam,{elapsedMs=0,paused=false,reducedMotion=false,fastView=false,quiet=false}={}){
  if(!system||!(system.w>0&&system.h>0)||!cam||!(cam.k>0))return dormant;
  const mesh=islandHull(system),screen=p=>cam.project(p,p[2]);
  const top=mesh.corners.map(screen),below=mesh.corners.map(p=>cam.project(p,-mesh.unit*sectionDepth));
  if(!visibleBox([...top,...below],cam.w,cam.h,mesh.unit*cam.k*.06+3)){
    // Keep a light, world-anchored grid for an island entering the viewport during a drag.
    return makeDeck(parent,system,cam,'system-island-'+(++sequence),{time:elapsedMs,frozen:true},quiet,true);
  }
  const root=add(parent,'g',{'pointer-events':'none','aria-hidden':'true','data-city-island':'system'});
  const id='system-island-'+(++sequence),defs=add(root,'defs',{});
  const clip=add(defs,'clipPath',{id:id+'-skirt',clipPathUnits:'userSpaceOnUse'});
  // The deck is translucent. Only the part of its underside physically visible
  // beyond its projected rim should ever be drawn through that translucency.
  const outer='M-10,-10H'+(cam.w+10)+'V'+(cam.h+10)+'H-10Z';
  add(clip,'path',{d:outer+outline(top),'clip-rule':'evenodd','fill-rule':'evenodd'});
  const hull=add(root,'g',{'clip-path':'url(#'+id+'-skirt)','data-island-underside':'facets'});
  const faces=[];
  for(const f of mesh.faces){
    const projected=f.p.map(screen);
    if(signedArea(projected)>=-.16||!visibleBox(projected,cam.w,cam.h))continue;
    const depth=f.p.reduce((sum,[x,y,z])=>sum+(x*cam.si+y*cam.co)*cam.sz+z*cam.sy,0)/f.p.length;
    faces.push({d:outline(projected),color:f.color,depth});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  for(const {d,color} of faces)
    add(hull,'path',{d,fill:color,stroke:color,'stroke-width':.36,'stroke-linejoin':'round'});
  const under=mountUndercity(hull,system,cam,{elapsedMs,paused,reducedMotion,fastView});
  const deckVisible=deckOnScreen(top,cam.w,cam.h);
  const deck=makeDeck(root,system,cam,id,{time:elapsedMs,frozen:paused||reducedMotion||!deckVisible},quiet,fastView||!deckVisible);
  if(!under)return deck;
  return {moving:true,tick(time){under.tick(time);if(deck.moving)deck.tick(time);}};
}
