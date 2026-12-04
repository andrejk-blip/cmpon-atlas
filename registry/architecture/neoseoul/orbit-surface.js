import {buffers} from './orbit-mesh.js?v=cutaway1';
import {reflectionPosition,reflectionColor} from '../neoseoul-geometry.js?v=cutaway1';

// The depth buffer keeps a near facade in front of a far one at every viewing angle.
const vertex=`attribute vec3 vertex, tint, finish; uniform vec4 axes, origin; uniform vec4 bounds; uniform float bias;
varying vec3 color,coat;
void main(){vec2 xy=vertex.xy-origin.xy; float u=dot(xy,vec2(axes.x,-axes.y)); float v=dot(xy,axes.yx);
  gl_Position=vec4((origin.z+u*bounds.z)*2./bounds.x-1.,1.-(origin.w+(v*axes.z-vertex.z*axes.w)*bounds.z)*2./bounds.y,
  -(v*axes.w+vertex.z*axes.z)/bounds.w+bias-max(0.,finish.z)*.000004,1.);color=tint;coat=vec3(finish.xy,finish.z<0.?-finish.z:1.);}`;
const fragment=`precision mediump float; varying vec3 color,coat; uniform float reflection;
void main(){
  float band=smoothstep(reflection-.14,reflection,coat.x)*(1.-smoothstep(reflection,reflection+.12,coat.x));
  gl_FragColor=vec4(mix(color,vec3(.773,.922,.929),coat.y*band),coat.z);
}`;
function device(canvas){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return;
  function shader(stage,code){const s=gl.createShader(stage);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram(),vert=shader(gl.VERTEX_SHADER,vertex),frag=shader(gl.FRAGMENT_SHADER,fragment);
  gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const at=name=>gl.getUniformLocation(program,name),axes=at('axes'),origin=at('origin'),bounds=at('bounds'),bias=at('bias');
  const pos=gl.getAttribLocation(program,'vertex'),tint=gl.getAttribLocation(program,'tint');
  const finish=gl.getAttribLocation(program,'finish'),reflection=at('reflection');
  const storage=[gl.createBuffer(),gl.createBuffer()],counts=[0,0];
  const glassBuffer=gl.createBuffer();let glazing=[],sortedGlass;
  gl.useProgram(program);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  function bindGeometry(buffer,isLine){
    const stride=isLine?24:36;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,stride,0);gl.vertexAttribPointer(tint,3,gl.FLOAT,false,stride,12);
    if(isLine){gl.disableVertexAttribArray(finish);gl.vertexAttrib3f(finish,0,0,0);}
    else{gl.enableVertexAttribArray(finish);gl.vertexAttribPointer(finish,3,gl.FLOAT,false,stride,24);}
  }
  return {load(parts){
      glazing=[];
      buffers(parts,true,glazing).forEach((data,i)=>{counts[i]=data.length/(i?6:9);gl.bindBuffer(gl.ARRAY_BUFFER,storage[i]);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);});
      sortedGlass=new Float32Array(glazing.reduce((sum,pane)=>sum+pane.vertices.length,0));
      if(sortedGlass.length){gl.bindBuffer(gl.ARRAY_BUFFER,glassBuffer);gl.bufferData(gl.ARRAY_BUFFER,sortedGlass.byteLength,gl.DYNAMIC_DRAW);}
    },
    paint(cam,range){gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(axes,cam.co,cam.si,cam.sy,cam.sz);gl.uniform4f(origin,cam.cx,cam.cy,cam.ox,cam.oy);gl.uniform4f(bounds,cam.w,cam.h,cam.k,range);
      gl.uniform1f(reflection,reflectionPosition(cam.si,cam.co));
      for(let i=0;i<storage.length;i++){
        bindGeometry(storage[i],i===1);gl.uniform1f(bias,i?-.000015:0);gl.drawArrays(i?gl.LINES:gl.TRIANGLES,0,counts[i]);
      }
      if(!glazing.length)return;
      // The opaque depth buffer already includes the people and furniture. Composite
      // the few transparent panes back to front in one additional draw call.
      for(const pane of glazing){const [x,y,z]=pane.center;pane.depth=(x*cam.si+y*cam.co)*cam.sz+z*cam.sy;}
      glazing.sort((a,b)=>a.depth-b.depth);let offset=0;
      for(const pane of glazing){sortedGlass.set(pane.vertices,offset);offset+=pane.vertices.length;}
      bindGeometry(glassBuffer,false);gl.bufferSubData(gl.ARRAY_BUFFER,0,sortedGlass);
      gl.uniform1f(bias,0);gl.depthMask(false);gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES,0,sortedGlass.length/9);gl.disable(gl.BLEND);gl.depthMask(true);
    }};
}
function software(canvas){
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  const cache=new WeakMap();let models=[];
  function model(part){
    const cached=cache.get(part.mesh);if(cached)return cached;
    const vertices=[],ids=new Map(),index=p=>{const key=p.join('/');if(!ids.has(key)){ids.set(key,vertices.length);vertices.push(p);}return ids.get(key);};
    const operations=[];
    for(const [kind,batch] of [[0,part.mesh.faces],[1,part.mesh.lines]])for(const item of batch){
      const ids=item.points.map(index);
      const ends=item.gloss?[ids[item.uv.indexOf(Math.min(...item.uv))],ids[item.uv.indexOf(Math.max(...item.uv))]]:null;
      operations.push({kind,color:item.color,opacity:item.opacity??1,at:item.support?.center||item.center,index:ids,depth:0,
        floor:part.mesh.floor!==undefined&&item.points.every(p=>p[2]<=part.mesh.floor),
        order:item.support?(kind?2:1):0,ends,light:item.gloss&&reflectionColor(item.color,item.gloss)});
    }
    const {n}=part,cx=n.x+n.w/2,cy=n.y+n.h/2;
    const local=vertices.map(([x,y,z])=>[x-cx,y-cy,z]);
    const r=local.reduce((m,p)=>Math.max(m,Math.hypot(p[0],p[1])),1),zmin=local.reduce((m,p)=>Math.min(m,p[2]),0),zmax=local.reduce((m,p)=>Math.max(m,p[2]),0);
    const value={cx,cy,r,zmin,zmax,local,operations,px:new Float32Array(local.length),py:new Float32Array(local.length)};
    cache.set(part.mesh,value);return value;
  }
  function draw(target,m,cam){
    const {co,si,sy,sz,k}=cam,px=m.px,py=m.py;
    for(let i=0;i<m.local.length;i++){const p=m.local[i];px[i]=(p[0]*co-p[1]*si)*k;py[i]=((p[0]*si+p[1]*co)*sy-p[2]*sz)*k;}
    for(const op of m.operations){const p=op.at;op.depth=(p[0]*si+p[1]*co)*sz+p[2]*sy+(op.kind&&!op.order?.012:0);}
    // A counter hall has a continuous floor beneath every desk and visitor. Its
    // far half would cover the people if the whole floor were sorted by its centre.
    m.operations.sort((a,b)=>b.floor-a.floor||a.depth-b.depth||a.order-b.order);
    const reflection=reflectionPosition(si,co),alpha=target.globalAlpha;target.lineWidth=.68;target.lineJoin='round';
    for(const op of m.operations){const ids=op.index,x0=px[ids[0]],y0=py[ids[0]];
      if(op.kind&&ids.length===2&&Math.abs(x0-px[ids[1]])+Math.abs(y0-py[ids[1]])<.82)continue;
      target.globalAlpha=alpha*op.opacity;target.beginPath();target.moveTo(x0,y0);for(let i=1;i<ids.length;i++)target.lineTo(px[ids[i]],py[ids[i]]);
      if(op.kind){target.strokeStyle=op.color;target.stroke();}else{
        let paint=op.color;
        if(op.ends){const [a,b]=op.ends;
          if(Math.hypot(px[a]-px[b],py[a]-py[b])>5){
            paint=target.createLinearGradient(px[a],py[a],px[b],py[b]);
            paint.addColorStop(0,op.color);paint.addColorStop(reflection-.14,op.color);
            paint.addColorStop(reflection,op.light);paint.addColorStop(reflection+.12,op.color);paint.addColorStop(1,op.color);
          }
        }
        target.fillStyle=paint;target.closePath();target.fill();
      }
    }
    target.globalAlpha=alpha;
  }
  // Reuse a local raster while the maximum change in its silhouette is subpixel. The pivot
  // always uses its exact world projection. Tall and nearby buildings are sampled more often.
  function sprite(m,cam,scale){
    const yaw=Math.atan2(cam.si,cam.co),old=m.camera;
    if(old){const arc=2*Math.abs(Math.sin((yaw-old.yaw)/2)),k=cam.k/old.k;
      const error=(m.r*(arc+Math.abs(cam.sy-old.sy))+Math.max(-m.zmin,m.zmax)*Math.abs(cam.sz-old.sz))*cam.k;
      if(error<=.8&&k>.96&&k<1.04&&scale===old.scale)return true;}
    const side=m.r*cam.k+2,top=side+m.zmax*cam.k*cam.sz,bottom=side-m.zmin*cam.k*cam.sz;
    const w=Math.ceil(side*2*scale),h=Math.ceil((top+bottom)*scale);
    if(w>820||h>820||w*h>230000)return false;
    const image=m.image||(m.image=document.createElement('canvas'));
    if(image.width!==w||image.height!==h){image.width=w;image.height=h;}
    const brush=m.brush||(m.brush=image.getContext('2d'));if(!brush)return false;
    brush.setTransform(scale,0,0,scale,side*scale,top*scale);brush.clearRect(-side,-top,w/scale,h/scale);draw(brush,m,cam);
    m.side=side;m.top=top;m.camera={yaw,k:cam.k,sy:cam.sy,sz:cam.sz,scale};return true;
  }
  function visible(cam){
    const list=[];for(const item of models){const m=item.model,dx=m.cx-cam.cx,dy=m.cy-cam.cy,depth=dx*cam.si+dy*cam.co;
      const x=cam.ox+(dx*cam.co-dy*cam.si)*cam.k,y=cam.oy+depth*cam.sy*cam.k,r=m.r*cam.k+2;
      if(x+r<=-1||x-r>cam.w+1||y+r-m.zmin*cam.k*cam.sz<=-1||y-r-m.zmax*cam.k*cam.sz>cam.h+1)continue;
      list.push({m,x,y,depth,dim:item.dim});}
    return list.sort((a,b)=>a.depth-b.depth);
  }
  return {load(parts){models=parts.map(part=>({model:model(part),dim:part.dim}));},prime(cam,scale){return visible(cam).map(({m})=>()=>sprite(m,cam,scale));},
    paint(cam){const scale=canvas.width/cam.w;ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,cam.w,cam.h);
      for(const {m,x,y,dim} of visible(cam)){ctx.globalAlpha=dim?.32:1;
        if(sprite(m,cam,scale)){const ratio=cam.k/m.camera.k;ctx.drawImage(m.image,x-m.side*ratio,y-m.top*ratio,m.image.width/scale*ratio,m.image.height/scale*ratio);}
        else{ctx.setTransform(scale,0,0,scale,x*scale,y*scale);draw(ctx,m,cam);ctx.setTransform(scale,0,0,scale,0,0);}
      }ctx.globalAlpha=1;
    }};
}
export function orbitSurface(){
  const ns='http://www.w3.org/2000/svg',host=document.createElementNS(ns,'foreignObject');
  host.setAttribute('pointer-events','none');host.setAttribute('aria-hidden','true');host.setAttribute('data-orbit-surface','buildings');
  let canvas=document.createElement('canvas'),renderer;
  try{renderer=device(canvas);}catch{/* A managed browser may expose an unusable WebGL context. */}
  host.setAttribute('data-backend',renderer?'WebGL':'Canvas2D');
  if(!renderer){canvas=document.createElement('canvas');renderer=software(canvas);}
  if(!renderer)return null;
  canvas.style.cssText='display:block;width:100%;height:100%;background:transparent';host.append(canvas);
  let data,range=10000,lost=false,loaded=new Map();
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;});
  canvas.addEventListener('webglcontextrestored',()=>{renderer=device(canvas);if(renderer&&data)renderer.load(data);lost=!renderer;});
  return {host,load(parts,sheet){if(loaded.size===parts.length&&parts.every(p=>loaded.get(p.owner)?.mesh===p.mesh&&loaded.get(p.owner).dim===p.dim))return;
      loaded=new Map(parts.map(p=>[p.owner,{mesh:p.mesh,dim:p.dim}]));data=parts;range=Math.max(2000,(sheet.bounds.w+sheet.bounds.h)*2+600);renderer.load(parts);},
    warm(cam){const scale=Math.ceil(cam.w*Math.min(window.devicePixelRatio||1,1.65))/cam.w;return renderer.prime?.(cam,scale)||[];},
    paint(cam){if(lost)return false;const dpr=Math.min(window.devicePixelRatio||1,1.65),w=Math.ceil(cam.w*dpr),h=Math.ceil(cam.h*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;host.setAttribute('width',cam.w);host.setAttribute('height',cam.h);}renderer.paint(cam,range);return true;}};
}
