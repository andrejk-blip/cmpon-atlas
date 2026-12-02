// Orthographic camera. All buildings, labels and data paths share world coordinates.
const blocks = {
  preparation: [-123,-59], field: [0,-59], support: [123,-59],
  suppliers: [-123,59], register: [0,59], results: [123,59]
};
const phoneBlocks = {preparation:[-61.5,-118],field:[61.5,-118],suppliers:[-61.5,0],register:[61.5,0],support:[-61.5,118],results:[61.5,118]};
const highRises = {collect:38, design:31, process:34, secure:24, monitor:39, administrative:28, publish:24, analytics:29, esia:21, gate:23};
const defaultYaw = -0.46;
function color(hex, strength, floor = [15,30,47]) {
  const values = [1,3,5].map((p,i) => Math.round(floor[i] + (parseInt(hex.slice(p,p+2),16) - floor[i]) * strength));
  return 'rgb('+values.join(',')+')';
}
function seed(key) {
  let n=1;
  for (const ch of key) n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;
  return n;
}
function inside(x,y,points) {
  let yes=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [a,b]=points[i], [c,d]=points[j];
    if((b>y)!==(d>y) && x < (c-a)*(y-b)/(d-b)+a) yes=!yes;
  }
  return yes;
}
export class City {
  constructor(canvas,callbacks) {
    this.canvas=canvas; this.ctx=canvas.getContext('2d'); this.cb=callbacks;
    this.visible=false; this.zoom=1; this.yaw=defaultYaw; this.pitch=.52; this.points=new Map();
    this.motion=matchMedia('(prefers-reduced-motion: reduce)'); this.hit=[]; this.offset=[0,0];
    this.draw=this.draw.bind(this); this.frame=0; this.dirty=true; this.layers={};
    this.observer=new ResizeObserver(()=>this.invalidate()); this.observer.observe(canvas);
    document.addEventListener('visibilitychange',()=>this.invalidate());
    this.motion.addEventListener?.('change',()=>this.invalidate());
    this.events();
  }
  setModel(model) {
    this.model=model;
    const narrow=this.canvas.clientWidth>0&&this.canvas.clientWidth<600;
    if(this.narrow!==narrow){this.narrow=narrow;this.yaw=narrow?-.16:defaultYaw;this.pitch=narrow ? .80 : .52;}
    this.group=new Map(model.groups.map(g=>[g.id,g]));
    this.buildings=[]; this.areas=[]; this.byId=new Map();
    model.groups.forEach((g,gi)=>{
      const nodes=model.nodes.filter(n=>n.group===g.id);
      const columns=narrow?2:3;
      const center=(narrow?phoneBlocks:blocks)[g.id] || [(gi%columns-(columns-1)/2)*123,(Math.floor(gi/columns)-(narrow?1:.5))*118];
      const cols=Math.max(2,Math.ceil(Math.sqrt(nodes.length)));
      const rows=Math.max(1,Math.ceil(nodes.length/cols));
      const spacing=Math.min(30,85/cols,78/rows);
      const area={g,x:center[0],z:center[1]}; this.areas.push(area);
      nodes.forEach((node,i)=>{
        const idSeed=seed(node.id), row=Math.floor(i/cols), col=i%cols;
        const rowSize=Math.min(cols,nodes.length-row*cols);
        const x=area.x+(col-(rowSize-1)/2)*spacing, z=area.z+(row-(rows-1)/2)*spacing;
        const lot=Math.min(1,spacing/26);
        const b={node,area,x,z,tone:g.color,seed:idSeed,w:(12+idSeed%5)*lot,d:(11+(idSeed>>3&3))*lot,
          h:(highRises[node.id] || (node.kind==='store'?13:11)+idSeed%9)*Math.max(.7,lot)};
        this.buildings.push(b); this.byId.set(node.id,b);
      });
    });
    const ax=this.areas.map(a=>a.x),az=this.areas.map(a=>a.z);
    const middleX=(Math.max(...ax)+Math.min(...ax))/2,middleZ=(Math.max(...az)+Math.min(...az))/2;
    this.extentX=Math.max(...ax)-Math.min(...ax)+115;this.extentZ=Math.max(...az)-Math.min(...az)+104;
    for(const a of this.areas){a.x-=middleX;a.z-=middleZ;}
    for(const b of this.buildings){b.x-=middleX;b.z-=middleZ;}
    this.invalidate();
  }
  setState(s) {this.state=s;this.visible=s.view==='city';this.invalidate();}
  invalidate() {this.dirty=true;if(!this.frame&&this.visible&&!document.hidden) this.frame=requestAnimationFrame(this.draw);}
  reset() {this.yaw=this.narrow?-.16:defaultYaw;this.pitch=this.narrow ? .80 : .52;this.zoom=1;this.offset=[0,0];this.invalidate();}
  scale(k) {this.zoom=Math.min(3.35,Math.max(.65,this.zoom*k));this.invalidate();}
  events() {
    const c=this.canvas;
    c.addEventListener('pointerdown',e=>{
      if(e.button!==0) return;
      this.points.set(e.pointerId,[e.clientX,e.clientY]); c.setPointerCapture(e.pointerId);
      this.drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:this.points.size>1,shift:e.shiftKey};
      this.cb.tip(null); this.hover=null;
    });
    c.addEventListener('pointermove',e=>{
      const r=c.getBoundingClientRect();
      if(this.points.has(e.pointerId)&&this.drag){
        const prev=[...this.points.values()];this.points.set(e.pointerId,[e.clientX,e.clientY]);
        if(this.points.size===2) {
          const curr=[...this.points.values()], dist=p=>Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);
          this.scale(dist(curr)/Math.max(1,dist(prev))); this.drag.moved=true;
        } else {
          const dx=e.clientX-this.drag.lastX,dy=e.clientY-this.drag.lastY;
          if(Math.hypot(e.clientX-this.drag.x,e.clientY-this.drag.y)>4) this.drag.moved=true;
          if(this.drag.moved) {
            if(this.drag.shift){this.offset[0]+=dx;this.offset[1]+=dy;}
            else {this.yaw+=dx*.009;this.pitch=Math.max(.31,Math.min(.94,this.pitch+dy*.004));}
          }
        }
        this.drag.lastX=e.clientX;this.drag.lastY=e.clientY;this.invalidate();return;
      }
      const x=e.clientX-r.left,y=e.clientY-r.top, hit=this.pick(x,y);
      const next=hit?.id||null;
      if(next!==this.hover){this.hover=next;this.invalidate();}
      c.style.cursor=hit?'pointer':'grab';
      this.cb.tip(hit?.type==='node'?next:null,x,y);
    });
    const up=(e,cancel)=>{
      if(!this.points.has(e.pointerId))return;
      this.points.delete(e.pointerId);
      if(!cancel && this.drag && !this.drag.moved && !this.points.size){
        const r=c.getBoundingClientRect(),hit=this.pick(e.clientX-r.left,e.clientY-r.top);
        if(hit?.type==='node') this.cb.select(hit.id); else if(hit) this.cb.district(hit.id);
      }
      if(!this.points.size) this.drag=null;
      else {const [x,y]=[...this.points.values()][0];this.drag={x,y,lastX:x,lastY:y,moved:true};}
    };
    c.addEventListener('pointerup',e=>up(e,false));c.addEventListener('pointercancel',e=>up(e,true));
    c.addEventListener('pointerleave',()=>{if(!this.points.size){this.cb.tip(null);this.hover=null;this.invalidate();}});
    c.addEventListener('wheel',e=>{if(document.activeElement!==c&&!e.ctrlKey)return;e.preventDefault();this.scale(Math.exp(-Math.sign(e.deltaY)*.115));},{passive:false});
    c.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;e.preventDefault();
      if(e.key==='Home') this.reset();
      else if(['+','=','-'].includes(e.key))this.scale(e.key==='-'?.85:1.18);
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight')this.yaw+=e.key==='ArrowLeft'?-.13:.13;
      else this.pitch=Math.min(.94,Math.max(.31,this.pitch+(e.key==='ArrowUp'?.07:-.07)));
      this.invalidate();
    });
  }
  pick(x,y){for(let i=this.hit.length-1;i>=0;i--)if(inside(x,y,this.hit[i].poly))return this.hit[i];return null;}
  project(x,y,z){return [this.cx+(x*this.cos-z*this.sin)*this.unit,this.cy+((x*this.sin+z*this.cos)*this.sp-y*this.cp)*this.unit];}
  depth(x,z){return x*this.sin+z*this.cos;}
  poly(coords,fill,stroke,width=1) {
    const pts=coords.map(p=>this.project(...p)),ctx=this.ctx;
    ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}return pts;
  }
  line(coords,stroke,width=1) {const ctx=this.ctx;ctx.beginPath();coords.forEach((p,i)=>{const [x,y]=this.project(...p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}
  slab(x,z,w,d,bottom,top,tone,roof=.55,windows=false,seed=1) {
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2, level=h=>[[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]];
    const low=level(bottom), high=level(top);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4,[ax,,az]=low[i],[bx,,bz]=low[j];
      if(this.depth((ax+bx)/2-x,(az+bz)/2-z)<-.0001)continue;
      this.poly([low[i],low[j],high[j],high[i]],color(tone,i%2?.28:.46),color(tone,.53),.55);
      if(!windows||top-bottom<5)continue;
      const cols=Math.max(2,Math.round(Math.hypot(bx-ax,bz-az)/3.2));
      for(let h=bottom+2;h<top-1.6;h+=3.1){
        for(let col=0;col<cols;col++){
          const a=(col+.2)/cols,b=(col+.8)/cols;
          const bright=((col*7+Math.round(h)*5+seed)%13)<6;
          this.line([[ax+(bx-ax)*a,h,az+(bz-az)*a],[ax+(bx-ax)*b,h,az+(bz-az)*b]],bright?color(tone,.89):color(tone,.17),Math.max(.65,this.unit*.58));
        }
      }
    }
    this.poly(high,color(tone,roof),color(tone,.88),.65);
  }
  cylinder(b) {
    const {x,z,w,d,h,tone}=b,N=18;
    const ring=(y,r=1)=>Array.from({length:N},(_,i)=>{const a=i*2*Math.PI/N;return [x+Math.cos(a)*w*.49*r,y,z+Math.sin(a)*d*.55*r];});
    const low=ring(1),top=ring(h);
    for(let i=0;i<N;i++){const j=(i+1)%N,dx=(low[i][0]+low[j][0])/2-x,dz=(low[i][2]+low[j][2])/2-z;
      if(this.depth(dx,dz)<0)continue;
      this.poly([low[i],low[j],top[j],top[i]],color(tone,.30+.2*(dx/w+.6)),null);
      for(let y=3;y<h;y+=3.6)this.line([[low[i][0],y,low[i][2]],[low[j][0],y,low[j][2]]],color(tone,.75),this.unit*.65);
    }
    this.poly(top,color(tone,.65),color(tone,.94),.8);this.poly(ring(h+.1,.72),color(tone,.45),color(tone,.82),.6);
  }
  building(b) {
    const {x,z,w,d,h,tone,seed,node}=b, c=this.ctx, picked=node.id===this.state.selected, over=node.id===this.hover;
    const dim=this.state.isDim(node);
    c.save();if(dim)c.globalAlpha=.22;
    const base=[[x-w*.7,.6,z-d*.7],[x+w*.7,.6,z-d*.7],[x+w*.7,.6,z+d*.7],[x-w*.7,.6,z+d*.7]];
    this.poly(base,'#233a4d',picked||over?'#d8fff7':color(tone,.52),picked||over?2:.6);
    this.poly([[x-w*.5,.8,z+d*.46],[x+w*.52,.8,z+d*.46],[x+w*.95,.8,z+d*.46+h*.32],[x-w*.11,.8,z+d*.46+h*.32]],'#09162477');
    this.slab(x,z,w+2,d+2,1,2.4,tone,.28);
    if(node.kind==='store') this.cylinder(b);
    else if(node.id==='monitor'){
      this.slab(x,z,w,d,2,6,tone,.56,true,seed);
      this.slab(x,z,w*.32,d*.34,6,h*.70,tone,.64,true,seed);
      this.slab(x,z,w*1.13,d*1.09,h*.64,h*.80,tone,.74,true,seed);
      this.slab(x,z,w*.62,d*.58,h*.80,h*.89,tone,.75);
      this.line([[x,h*.89,z],[x,h+5,z]],'#e4edfa',1.25);
      const [px,py]=this.project(x,h+5,z);c.beginPath();c.arc(px,py,1.8,0,Math.PI*2);c.fillStyle='#ffae9f';c.fill();
    }else if(node.id==='collect'||node.id==='analytics'){
      this.slab(x,z,w*1.09,d*1.10,2,6,tone,.51,true,seed);
      this.slab(x,z,w*.73,d*.76,6,h*.9,tone,.65,true,seed);
      this.slab(x,z,w*.91,d*.94,h*.76,h*.87,tone,.72,true,seed);
      this.slab(x,z,w*.55,d*.54,h*.9,h,tone,.77);
      for(const vx of [-1,1])for(const vz of [-1,1])this.line([[x+vx*w*.38,5,z+vz*d*.40],[x+vx*w*.38,h*.92,z+vz*d*.40]],color(tone,1),Math.max(.7,this.unit*.53));
      this.line([[x,h,z],[x,h+3,z]],'#d5fffa',1);
    }else if(node.id==='design'||node.id==='process'){
      this.slab(x,z,w,d,2,h*.54,tone,.54,true,seed);
      this.slab(x-w*.18,z,w*.52,d*.9,h*.54,h,tone,.78,true,seed);
      this.slab(x+w*.30,z,w*.26,d*.64,h*.54,h*.8,tone,.56,true,seed);
      this.slab(x+w*.10,z,w*.46,d*.30,h*.69,h*.76,tone,.9);
    }else if(node.id==='portal'||node.id==='publish'){
      this.slab(x,z,w*1.13,d,2,5,tone,.62);
      for(const vx of [-.32,0,.32])this.slab(x+vx*w,z,w*.13,d*.70,5,h*.6,tone,.65);
      this.slab(x,z,w*1.1,d*.96,h*.59,h*.78,tone,.73,true,seed);
      this.slab(x,z,w*.64,d*.75,h*.78,h,tone,.78);
    }else if(node.kind==='gateway'||node.id==='esia'){
      this.slab(x-w*.35,z,w*.32,d,2.4,h,tone,.65,true,seed);this.slab(x+w*.35,z,w*.32,d,2.4,h,tone,.65,true,seed);
      this.slab(x,z,w*1.03,d*.68,h-4,h+.8,tone,.78);
    }else if(node.kind==='external'){
      this.slab(x,z,w,d,2.4,h*.74,tone,.52,true,seed);this.slab(x-w*.12,z+d*.05,w*.67,d*.69,h*.74,h,tone,.65,true,seed);
      this.slab(x+w*.08,z,w*.27,d*.22,h,h+1.6,tone,.58);
    }else if(node.kind==='channel'){
      this.slab(x,z,w,d,2.4,h*.48,tone,.48,true,seed);this.slab(x,z,w*.55,d*.6,h*.48,h,tone,.74,true,seed);
      this.line([[x,h,z],[x,h+3.1,z]],color(tone,.98),.9);
    }else{
      this.slab(x,z,w,d,2.4,h*.72,tone,.52,true,seed);
      this.slab(x-w*.07,z-d*.05,w*.78,d*.75,h*.72,h,tone,.7,true,seed);
      this.slab(x-w*.10,z,w*.41,d*.45,h,h+2.7,tone,.72);
      if(h>23){this.line([[x,h+2.7,z],[x,h+7,z]],color(tone,.95),1.2);}
    }
    const match=this.state.roleMatch(node);
    if(match){
      const [px,py]=this.project(x,h+5,z);c.beginPath();
      if(match==='operation')c.arc(px,py,4.2,0,Math.PI*2);
      else{c.moveTo(px,py-5);c.lineTo(px+5,py);c.lineTo(px,py+5);c.lineTo(px-5,py);c.closePath();}
      c.fillStyle=match==='operation'?'#ffde8a':'#e4b5ff';c.fill();c.strokeStyle='#253946';c.lineWidth=1;c.stroke();
    }
    const corners=base.map(p=>this.project(...p)).concat(base.map(([a,,v])=>this.project(a,h+2,v)));
    this.hit.push({type:'node',id:node.id,poly:hull(corners)});
    c.restore();
  }
  routePath(a,b) {
    const same=a.area===b.area, p=[[a.x,1.3,a.z]], exitZ=a.z+12;
    if(same)p.push([a.x,1.3,exitZ],[b.x,1.3,exitZ]);
    else {
      const roadZ=a.area.z+(b.area.z>=a.area.z?52:-52);
      const enterZ=b.area.z+(a.area.z>=b.area.z?52:-52);
      const sideX=(a.area.x+b.area.x)/2;
      p.push([a.x,1.3,exitZ],[a.x+12,1.3,exitZ],[a.x+12,1.3,roadZ],
        [sideX,1.3,roadZ],[sideX,1.3,enterZ],[b.x-12,1.3,enterZ],[b.x-12,1.3,b.z+12],[b.x,1.3,b.z+12]);
    }p.push([b.x,1.3,b.z]);return p;
  }
  flows(now) {
    const s=this.state, active=this.hover&&this.byId.has(this.hover)?this.hover:s.selected, c=this.ctx;
    const edges=this.model.edges.filter(e=>s.edgeVisible(e)&&(s.routeEdges?.has(e.id)||(!s.routeEdges&&(e.source===active||e.target===active))));
    for(const e of edges){
      const a=this.byId.get(e.source),b=this.byId.get(e.target);if(!a||!b)continue;
      const path=this.routePath(a,b), tint=s.routeEdges?'#ffcd85':e.type==='relation'?'#d5aafa':e.type==='service'?'#86b4e6':'#72f4d0';
      c.setLineDash(e.type==='data'?[]:e.type==='service'?[5,4]:[2,4]);this.line(path,tint+'3c',4.5);this.line(path,tint+'ca',1.45);c.setLineDash([]);
      const pts=path.map(p=>this.project(...p)), lengths=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1])),total=lengths.reduce((x,y)=>x+y,0);
      if(total<2)continue;
      const along=(fraction,reverse)=>{let position=fraction*total;for(let i=0;i<lengths.length;i++){if(position>lengths[i]||lengths[i]<.01){position-=lengths[i];continue;}
        const k=position/lengths[i],p=pts[i],q=pts[i+1],x=p[0]+k*(q[0]-p[0]),y=p[1]+k*(q[1]-p[1]);
        c.save();c.translate(x,y);c.rotate(Math.atan2(q[1]-p[1],q[0]-p[0])+(reverse?Math.PI:0));c.beginPath();c.moveTo(3.8,0);c.lineTo(-2.2,-2.5);c.lineTo(-2.2,2.5);c.closePath();c.fillStyle=tint;c.fill();c.restore();break;}};
      const phase=this.motion.matches ? .54 : (now/4200+seed(e.id)%67/67)%1;along(phase,false);if(e.bidirectional)along(1-phase,true);
    }
    return edges.length;
  }
  label(text,x,y,selected,area) {
    const ctx=this.ctx;ctx.font=(selected?'600 13px':'500 12px')+' Inter, Arial, sans-serif';
    const width=ctx.measureText(text).width+18,h=selected?22:21;
    x=Math.max(width/2+3,Math.min(this.width-width/2-3,x));const left=x-width/2;
    ctx.fillStyle=selected?'#ddfff5':'#101e31ea';ctx.strokeStyle=selected?'#71d8ca':color(area.g.color,.62);
    ctx.beginPath();ctx.roundRect(left,y-h/2,width,h,5);ctx.fill();ctx.lineWidth=.85;ctx.stroke();
    ctx.fillStyle=selected?'#103c3c':'#dcebf6';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y+.5);
    return [[left,y-h/2],[left+width,y-h/2],[left+width,y+h/2],[left,y+h/2]];
  }
  draw(now) {
    this.frame=0;if(!this.visible||document.hidden||!this.model||!this.ctx)return;
    const c=this.ctx,cv=this.canvas,w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    if(this.narrow!==(w<600)){this.setModel(this.model);}
    const dpr=Math.min(window.devicePixelRatio||1,2);
    if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    c.setTransform(dpr,0,0,dpr,0,0);this.width=w;this.height=h;
    this.cos=Math.cos(this.yaw);this.sin=Math.sin(this.yaw);this.sp=Math.sin(this.pitch);this.cp=Math.cos(this.pitch);
    this.unit=Math.min((w-(this.narrow?12:26))/(Math.abs(this.cos)*this.extentX+Math.abs(this.sin)*this.extentZ),(h-(this.narrow?40:76))/(this.sp*(Math.abs(this.sin)*this.extentX+Math.abs(this.cos)*this.extentZ)+44))*this.zoom;
    this.cx=w/2+this.offset[0];this.cy=h*.52+this.offset[1];this.hit=[];
    const signature=[w,h,dpr,this.zoom,this.yaw,this.pitch,this.offset.join(','),this.state.selected,this.state.area,this.hover,this.model.revision].join('|');
    const needsArt=this.dirty||this.layers.signature!==signature;
    if(needsArt){
      this.layers.signature=signature;
      for(const key of ['ground','skyline']){
        this.layers[key] ||= document.createElement('canvas');
        const cvLayer=this.layers[key];cvLayer.width=cv.width;cvLayer.height=cv.height;
      }
    }
    const onLayer=layer=>{this.ctx=layer.getContext('2d');this.ctx.setTransform(dpr,0,0,dpr,0,0);};
    if(needsArt){
    onLayer(this.layers.ground);const c=this.ctx;
    const back=c.createRadialGradient(w*.49,h*.46,0,w*.5,h*.45,Math.max(w,h)*.67);back.addColorStop(0,'#224159');back.addColorStop(.64,'#152c41');back.addColorStop(1,'#0d1b2c');c.fillStyle=back;c.fillRect(0,0,w,h);
    for(let k=-300;k<=300;k+=12){this.line([[-310,-5,k],[310,-5,k]],'#7798aa15');this.line([[k,-5,-270],[k,-5,270]],'#7798aa15');}
    for(const road of [-61.5,61.5]){this.line([[road,-2,-113],[road,-2,113]],'#40566b',2.2);this.line([[road+2,-2,-113],[road+2,-2,113]],'#243a4b',1);}
    this.line([[-181,-2,0],[181,-2,0]],'#3c5769',2.2);
    const sortedAreas=[...this.areas].sort((a,b)=>this.depth(a.x,a.z)-this.depth(b.x,b.z));
    for(const a of sortedAreas){
      const col=a.g.color,selected=this.state.area===a.g.id;
      const platform=[[-55,-48],[55,-48],[55,48],[-55,48]].map(([x,z])=>[a.x+x,0,a.z+z]);
      this.poly(platform.map(([x,y,z])=>[x,y-3,z]),'#091823',color(col,.28),1);
      this.poly(platform,color(col,selected ? .24 : .135),color(col,selected ? .84 : .40),selected?1.8:1);
      for(const k of [-27,0,27]){this.line([[a.x-50,.13,a.z+k+12],[a.x+50,.13,a.z+k+12]],color(col,.23),1);this.line([[a.x+k+12,.13,a.z-44],[a.x+k+12,.13,a.z+44]],color(col,.23),1);}
    }
    // Street lamps are part of the ground, outside the building lots.
    for(const a of this.areas){
      for(const offset of [-42,-18,8,35])for(const side of [-1,1]){
        const px=a.x+offset,pz=a.z+side*45;
        this.line([[px,.1,pz],[px,2.1,pz]],'#617f8f',.7);
        const [sx,sy]=this.project(px,2.3,pz);
        c.beginPath();c.arc(sx,sy,Math.max(.7,this.unit*.52),0,Math.PI*2);c.fillStyle=color(a.g.color,.92);c.fill();
      }
    }
    this.ctx=cv.getContext('2d');
    }
    c.drawImage(this.layers.ground,0,0,w,h);
    const n=this.flows(now);
    if(needsArt){
    onLayer(this.layers.skyline);
    const ordered=[...this.buildings].sort((a,b)=>this.depth(a.x,a.z)-this.depth(b.x,b.z));ordered.forEach(b=>this.building(b));
    const picked=this.byId.get(this.hover)||this.byId.get(this.state.selected);
    const pin=picked?this.project(picked.x,picked.h+3,picked.z):null;
    for(const a of this.areas){
      if(this.narrow&&picked?.area===a)continue;
      const outwardX=a.x===0?0:Math.sign(a.x)*24, outwardZ=Math.sign(a.z)*44;
      let [x,y]=this.project(a.x+outwardX,.8,a.z+outwardZ);
      if(pin&&Math.abs(pin[0]-x)<95&&Math.abs(pin[1]-14-y)<26){y+=32;}
      const name={register:'СДР',suppliers:'Источники',field:'Доступ и сбор',results:'Обработка и выпуск',support:'Обеспечение',preparation:'Подготовка'}[a.g.id]||a.g.title;
      const compactName={results:'Выпуск',field:'Сбор',support:'Обеспечение'}[a.g.id]||name;
      const poly=this.label(this.narrow?compactName:name,x,y,false,a);this.hit.push({type:'group',id:a.g.id,poly});
    }
    if(picked){const [x,y]=this.project(picked.x,picked.h+3,picked.z);this.line([[picked.x,picked.h+3,picked.z],[picked.x,picked.h+8,picked.z]],'#d2f3ef',1);this.label(picked.node.short,x,Math.max(14,y-14),true,picked.area);}
    this.layers.hit=this.hit;this.ctx=cv.getContext('2d');
    }else this.hit=this.layers.hit;
    c.drawImage(this.layers.skyline,0,0,w,h);this.dirty=false;
    if(!this.motion.matches&&n&&!this.drag){this.frame=requestAnimationFrame(t=>{this.frame=0;if(t-now>40)this.draw(t);else this.frame=requestAnimationFrame(this.draw);});}
  }
}
function hull(points){
  const pts=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const half=arr=>{const out=[];for(const p of arr){while(out.length>1&&turn(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}return out;};
  return half(pts).slice(0,-1).concat(half([...pts].reverse()).slice(0,-1));
}
