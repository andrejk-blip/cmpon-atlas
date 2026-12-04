// The cabs are street scenery. Their closed flight paths carry no architectural data.
const NS='http://www.w3.org/2000/svg';
const TAU=Math.PI*2;
const bounded=(n,min,max)=>Math.min(max,Math.max(min,n));
const fixed=n=>String(Math.round(n*100)/100);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
let paintId=0;

// Local flight corridors around the open parts of the November city, in fractions
// of its outer footprint. The two central restricted enclosures stay free of cabs.
const services=[
  {name:'uptown',x:.44,y:.17,rx:.367,ry:.10,bend:.014,z:103,lift:14,period:52,phase:.16,sign:-1,size:.86,paint:'#ffc94b'},
  {name:'east',x:.721,y:.55,rx:.237,ry:.284,bend:.014,z:136,lift:21,period:47,phase:.41,sign:1,size:.98,paint:'#ffcf52'},
  {name:'west',x:.076,y:.589,rx:.058,ry:.279,bend:.007,z:88,lift:12,period:36,phase:.32,sign:1,size:.82,paint:'#f9b542'},
  {name:'south',x:.51,y:.895,rx:.323,ry:.062,bend:.008,z:177,lift:18,period:51,phase:.34,sign:-1,size:1.04,paint:'#ffd24d'}
];

function svg(tag,attrs={},parent) {
  const node=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  if(parent)parent.append(node);
  return node;
}

function flightAt(route,t) {
  const {s,box}=route,c=Math.cos(t),v=Math.sin(t),a=t*2+.6;
  const x=box.x+box.w*(s.x+s.rx*c+s.bend*Math.cos(a));
  const y=box.y+box.h*(s.y+s.ry*v+s.bend*.56*Math.sin(a));
  const z=s.z+s.lift*Math.sin(t+.72)+3.6*Math.cos(2*t-.4);
  const dx=box.w*(-s.rx*v-2*s.bend*Math.sin(a));
  const dy=box.h*(s.ry*c+1.12*s.bend*Math.cos(a));
  const ddx=box.w*(-s.rx*c-4*s.bend*Math.cos(a));
  const ddy=box.h*(-s.ry*v-2.24*s.bend*Math.sin(a));
  const speed=Math.hypot(dx,dy)||1;
  return {x,y,z,dx:s.sign*dx/speed,dy:s.sign*dy/speed,
    climb:s.sign*(s.lift*Math.cos(t+.72)-7.2*Math.sin(2*t-.4))/speed,
    curve:s.sign*(dx*ddy-dy*ddx)/(speed*speed*speed)};
}

function flightPath(s,box) {
  const route={s,box,samples:[],length:0};
  let previous=null;
  for(let i=0;i<=96;i++){
    const t=i*TAU/96,p=flightAt(route,t);
    if(previous)route.length+=Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z);
    route.samples.push({t,end:route.length,xy:[p.x,p.y],z:p.z});
    previous=p;
  }
  return route;
}

function cruise(route,ms) {
  const {s,samples,length}=route,u=s.phase+s.sign*ms/(s.period*1000),at=(u-Math.floor(u))*length;
  let lo=1,hi=samples.length-1;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(samples[mid].end<at)lo=mid+1;else hi=mid;
  }
  const a=samples[lo-1],b=samples[lo];
  return flightAt(route,a.t+(b.t-a.t)*(at-a.end)/(b.end-a.end));
}

function visibleCorridor(route,view,pad) {
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(let i=0;i<route.samples.length;i+=4){
    const sample=route.samples[i],[x,y]=view.project(sample.xy,sample.z);
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  return right>=-pad&&left<=view.w+pad&&bottom>=-pad&&top<=view.h+pad;
}

function ring(points,z,sx=1,sy=1) {return points.map(([x,y])=>[x*sx,y*sy,z]);}
function path2(points,closed) {
  if(!points.length)return '';
  return points.map(([x,y],i)=>(i?'L':'M')+fixed(x)+' '+fixed(y)).join('')+(closed?'Z':'');
}

// Mesh data are built once. Each bucket becomes one SVG path, often containing
// several disjoint panels, window frames, or checker squares of the same paint.
function cabMesh() {
  const points=[],indices=new Map();
  function index(point){
    const key=point.join(',');
    if(!indices.has(key)){indices.set(key,points.length);points.push(point);}
    return indices.get(key);
  }
  function part(){return [];}
  function ink(layer,material,width=0){
    const result={material,width,shapes:[]};
    layer.push(result);return result;
  }
  function shape(bucket,vertices,{face=false,detail=false}={}){
    bucket.shapes.push({indices:vertices.map(index),face,detail});
  }
  function walls(lower,upper,paintAt,detail=false){
    for(let i=0;i<lower.length;i++){
      const n=(i+1)%lower.length;
      shape(paintAt(i),[lower[i],lower[n],upper[n],upper[i]],{face:true,detail});
    }
  }

  const jet=part(),body=part(),roof=part(),sign=part();
  const mist=ink(jet,'wake'),flare=ink(jet,'ion'),hot=ink(jet,'plasma');
  for(const side of [-1,1]){
    const y=side*3.1;
    shape(mist,[[-11.3,y-1.3,-1],[-19.8,y-.4,-1.5],[-22,y,-1.8],[-17.9,y+.54,-1.5],[-11.3,y+1.3,-1]]);
    shape(flare,[[-11.7,y-.7,-1],[-17.6,y-.14,-1.5],[-18.6,y,-1.5],[-12.2,y+.68,-1]]);
    shape(hot,[[-12.1,y-.42,-.8],[-15.1,y-.06,-1.27],[-12.2,y+.39,-.8]]);
  }
  const pods=[-1,1].map(side=>{
    const pod=part(),gas=ink(pod,'wake'),bright=ink(pod,'ion'),pWall=ink(pod,'pod'),pTop=ink(pod,'podTop');
    const lip=ink(pod,'chrome',.58),rail=ink(pod,'plasma',.72);
    for(const [cx,length,offset] of [[-7.5,6.45,.16],[6.26,4.2,-.12]]){
      const cy=side*(5.78+offset),quad=(a,b,z)=>[cx+a,cy+b,z];
      shape(gas,[quad(-length*.38,-.6,-1.3),quad(length*.39,-.6,-1.3),quad(length*.15,-.2,-3.3),quad(-length*.42,0,-5),quad(-length*.50,0,-4)]);
      shape(bright,[quad(-length*.34,0,-1.5),quad(length*.32,0,-1.5),quad(-length*.26,0,-3.5)]);
      const xy=[[-.50,-.75],[-.34,-1.24],[.24,-1.20],[.47,-.66],[.50,.43],[.37,1.08],[-.27,1.20],[-.48,.79]].map(([u,v])=>[cx+u*length,cy+v]);
      const low=ring(xy,-1.76),cap=ring(xy,-.18);
      walls(low,cap,()=>pWall);shape(pTop,cap);
      shape(lip,[quad(-length*.36,side*.95,-.2),quad(length*.26,side*.93,-.2)]);
      shape(rail,[quad(-length*.34,side*1.16,-.95),quad(length*.17,side*1.16,-.92)]);
    }
    return pod;
  });

  const hull=[[-13.65,-2.9],[-13.28,-4.48],[-11.9,-5.45],[-8.75,-5.82],[2.25,-5.82],[6.96,-5.42],[10.67,-4.47],[13.17,-2.83],[14.13,-1.38],[14.33,.16],[13.93,1.69],[12.68,3.28],[10.1,4.82],[6.61,5.55],[2.25,5.82],[-8.75,5.82],[-12.04,5.42],[-13.33,4.44],[-13.7,2.59]];
  const keel=ring(hull,-1.33,.945,.86),belt=ring(hull,.16),deck=ring(hull,1.69,.963,.923);
  const under=ink(body,'under'),warm=ink(body,'sill'),gold=ink(body,'fender'),dye=ink(body,'paint');
  walls(keel,belt,()=>under);
  walls(belt,deck,i=>(i>=4&&i<=12?gold:warm));
  shape(dye,deck);
  const fins=ink(body,'fender'),bodyTrim=ink(body,'chrome',.50),ridge=ink(body,'glint',.48),black=ink(body,'checks');
  for(const side of [-1,1]){
    // Two shallow fins rise from the rear quarters of the old sedan body.
    shape(fins,[[-12.6,side*4.69,1.31],[-8.26,side*4.93,1.73],[-11.53,side*4.94,2.38],[-12.76,side*4.72,2.78]]);
    shape(ridge,[[-12.68,side*4.72,2.76],[-11.49,side*4.93,2.38],[-8.49,side*4.94,1.78]],{detail:true});
    // The checked belt wraps onto the fender so it can also be read from above.
    for(let i=0;i<6;i++)for(let row=0;row<2;row++){
      if((i+row)%2)continue;
      const x=-9.5+i*1.81,y=(4.30+row*.58)*side,dy=.63*side;
      shape(black,[[x,y,1.74],[x+1.77,y,1.74],[x+1.77,y+dy,1.74],[x,y+dy,1.74]]);
    }
    shape(bodyTrim,[[-11.8,side*5.45,.24],[2.2,side*5.82,.24],[6.8,side*5.47,.24],[10.2,side*4.68,.22]]);
    shape(ridge,[[5.9,side*2.9,1.76],[8.65,side*2.6,1.78],[11.3,side*1.86,1.74]],{detail:true});
  }
  const lamps=ink(body,'headlights',1.04),tailLamps=ink(body,'brake',1.0),bumper=ink(body,'bumper',.62);
  for(const x of [-11.9,-11.22,-10.51])
    shape(bumper,[[x,-2.62,1.75],[x+.09,-1.7,1.75],[x+.09,1.7,1.75],[x,2.62,1.75]],{detail:true});
  for(const side of [-1,1]){
    shape(lamps,[[11.55,3.63*side,1.61],[12.56,2.87*side,1.50],[13.04,2.24*side,1.32]]);
    shape(tailLamps,[[-12.12,4.75*side,1.43],[-12.88,4.03*side,1.27],[-13.05,3.43*side,1.17]]);
    shape(bumper,[[12.51,3.12*side,-.11],[13.58,1.74*side,-.2],[13.91,.54*side,-.19]],{detail:true});
  }

  const cabinLow=[[-8.98,-3.21],[-7.41,-4.39],[1.92,-4.38],[4.42,-3.63],[5.83,-2.64],[5.83,2.64],[4.42,3.63],[1.92,4.38],[-7.41,4.39],[-8.98,3.21]];
  const cabinTop=[[-6.19,-2.58],[-5.48,-3.29],[.37,-3.33],[1.42,-2.94],[2.17,-2.35],[2.17,2.35],[1.42,2.94],[.37,3.33],[-5.48,3.29],[-6.19,2.58]];
  const lower=ring(cabinLow,1.71),upper=ring(cabinTop,5.08);
  const panes=ink(roof,'glass'),windshield=ink(roof,'windshield'),crown=ink(roof,'roof'),pillars=ink(roof,'pillar',.50);
  walls(lower,upper,i=>i>=2&&i<=6?windshield:panes);shape(crown,upper);
  for(const side of [-1,1]){
    shape(pillars,[[-3.9,side*4.40,1.86],[-3.15,side*3.34,4.96]]);
    shape(pillars,[[1.88,side*4.37,1.79],[.42,side*3.35,4.98]]);
  }
  const shine=ink(roof,'reflection',.48);
  for(const t of [.18,.28]){
    shape(shine,[mix(lower[4],lower[5],t),mix(upper[4],upper[5],t+.22)],{detail:true});
  }
  const badgeLow=ring([[-4.8,-1.39],[1.19,-1.39],[1.55,-.92],[1.55,1],[-4.8,1.40]],5.10);
  const badgeTop=ring([[-4.4,-1.03],[.85,-1.03],[1.11,-.66],[1.11,.7],[-4.4,1.04]],6.62);
  const base=ink(sign,'signSide'),light=ink(sign,'signTop'),lettering=ink(sign,'checks',.38);
  walls(badgeLow,badgeTop,()=>base);shape(light,badgeTop);
  // Letterforms on the top of the roof lamp are only drawn on a close approach.
  const strokes=[
    [[-4,-.54],[-3.13,-.54]],[[-3.56,-.52],[-3.56,.54]],
    [[-2.98,.54],[-2.63,-.52],[-2.35,-.52],[-2.02,.54]],[[-2.84,.12],[-2.17,.12]],
    [[-1.83,-.53],[-.98,.53]],[[-.98,-.53],[-1.83,.53]],
    [[-.65,-.53],[-.65,.53]]
  ];
  for(const letter of strokes)shape(lettering,letter.map(([x,y])=>[x,y,6.68]),{detail:true});
  return {points,jet,pods,body,roof,sign};
}
const mesh=cabMesh();

function layer(parent,blueprint,palette) {
  const root=svg('g',{},parent);
  const buckets=blueprint.map(spec=>{
    const stroke=spec.width>0;
    const element=svg('path',{fill:stroke?'none':palette[spec.material],
      stroke:stroke?palette[spec.material]:'none','stroke-width':spec.width||0},root);
    if(spec.material==='wake'||spec.material==='ion')element.setAttribute('opacity',spec.material==='wake'?'.23':'.64');
    return {element,spec};
  });
  return {root,buckets};
}

function makeCab(route,host,defs,prefix) {
  const s=route.s;
  const coat=prefix+'-'+s.name+'-lacquer';
  const lacquer=svg('linearGradient',{id:coat,x1:'4%',y1:'0%',x2:'90%',y2:'100%'},defs);
  for(const [offset,color] of [['0%','#ffe995'],['28%',s.paint],['65%',s.paint],['100%','#df9630']])
    svg('stop',{offset,'stop-color':color},lacquer);
  const palette={wake:'#64b9d9',ion:'#75e5f2',plasma:'#cefaff',pod:'#182e48',podTop:'#3e5366',
    chrome:'#99afb8',under:'#283247',sill:'#ad6126',fender:'#dc8928',paint:'url(#'+coat+')',glint:'#fff1ab',checks:'#402f39',
    headlights:'#fff4c9',brake:'#ff7774',bumper:'#c8c0b9',glass:'#203c53',windshield:'url(#'+prefix+'-glass)',
    roof:'#e9a934',pillar:'#e8b349',reflection:'#c1dfdf',signSide:'#825024',signTop:'#fff2a1'};
  const root=svg('g',{'data-sky-cab':s.name},host);
  const masked=svg('g',{},root);
  const model=svg('g',{'stroke-linejoin':'round','stroke-linecap':'round'},masked);
  const jet=layer(model,mesh.jet,palette),pods=mesh.pods.map(p=>layer(model,p,palette));
  const body=layer(model,mesh.body,palette),roof=layer(model,mesh.roof,palette),sign=layer(model,mesh.sign,palette);
  const id=prefix+'-'+s.name+'-cover';
  const mask=svg('mask',{id,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',
    x:-30,y:-23,width:60,height:46,style:'mask-type:luminance'},defs);
  svg('rect',{x:-30,y:-23,width:60,height:46,fill:'white'},mask);
  const cutout=svg('path',{fill:'black'},mask);
  return {route,root,masked,model,pods,body,mask:'url(#'+id+')',cutout,near:-1,
    layers:[jet,...pods,body,roof,sign],orientation:null,detail:null,maskVisible:false};
}

function paintModel(cab,pose,view,detail) {
  const forwardX=pose.dx*view.co-pose.dy*view.si;
  const forwardDepth=pose.dx*view.si+pose.dy*view.co;
  const yaw=Math.atan2(forwardDepth,forwardX);
  const bank=bounded(pose.curve*37,-.24,.24),climb=bounded(pose.climb,-.16,.16);
  const prev=cab.orientation;
  // Below these angles the change at the corners is less than half a pixel.
  // Position still updates every frame; only a perceptible silhouette change redraws the mesh.
  const precision=detail?.018:.034;
  if(prev&&cab.detail===detail&&Math.abs(Math.atan2(Math.sin(yaw-prev.yaw),Math.cos(yaw-prev.yaw)))<precision&&
    Math.abs(prev.bank-bank)<.018&&Math.abs(prev.climb-climb)<.018&&Math.abs(prev.sy-view.sy)<.014)return;
  cab.orientation={yaw,bank,climb,sy:view.sy};cab.detail=detail;
  const pc=Math.cos(climb),ps=Math.sin(climb),bc=Math.cos(bank),bs=Math.sin(bank);
  const positions=mesh.points.map(([u,v,z])=>{
    const side=v*bc+z*bs,up=z*bc-v*bs;
    const long=u*pc-up*ps,high=u*ps+up*pc;
    return [long*forwardX-side*forwardDepth,(long*forwardDepth+side*forwardX)*view.sy-high*view.sz];
  });
  const near=forwardX>=0?1:0;
  if(cab.near!==near){
    cab.model.insertBefore(cab.pods[1-near].root,cab.body.root);
    cab.model.append(cab.pods[near].root);cab.near=near;
  }
  for(const part of cab.layers)for(const {element,spec} of part.buckets){
    let d='';
    for(const shape of spec.shapes){
      if(shape.detail&&!detail)continue;
      const pts=shape.indices.map(i=>positions[i]);
      if(shape.face){
        const [a,b,c]=pts;
        if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<=0)continue;
      }
      d+=path2(pts,!spec.width);
    }
    if(d!==element.getAttribute('d'))element.setAttribute('d',d);
  }
}

function applyMask(cab,view,x,y,size,depth) {
  const reach=24*size,fronts=[];
  for(const o of view.occluders){
    const b=o.box;
    if(o.depth<=depth||!b||x+reach<b[0]||x-reach>b[2]||y+reach<b[1]||y-reach>b[3])continue;
    if(b[0]<x-reach&&b[2]>x+reach&&b[1]<y-reach&&b[3]>y+reach&&!o.hull)return false;
    const points=o.hull?.length>2?o.hull:[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]];
    // Use the same winding for all masks so overlapping facades stay opaque.
    fronts.push(path2(points.map(p=>[(p[0]-x)/size,(p[1]-y)/size]),true));
  }
  if(fronts.length){
    const path=fronts.join('');
    if(path!==cab.cutout.getAttribute('d'))cab.cutout.setAttribute('d',path);
    if(!cab.maskVisible)cab.masked.setAttribute('mask',cab.mask);
    cab.maskVisible=true;
  }else if(cab.maskVisible){
    cab.masked.removeAttribute('mask');cab.maskVisible=false;
  }
  return true;
}

function displayCab(cab,visible) {
  if(cab.visible===visible)return;
  cab.visible=visible;
  if(visible)cab.root.removeAttribute('display');else cab.root.setAttribute('display','none');
}

function windshield(defs,prefix) {
  const glass=svg('linearGradient',{id:prefix+'-glass',x1:'0%',y1:'0%',x2:'60%',y2:'100%'},defs);
  for(const [offset,color] of [['0%','#c4d5c9'],['33%','#689ca9'],['53%','#3b6b82'],['100%','#233b52']])
    svg('stop',{offset,'stop-color':color},glass);
}

// The rooftop service uses the same bodywork and orientation as the cruising fleet.
export function createDockingCab(parent,defs) {
  const prefix='sdr-cab-'+(++paintId);
  windshield(defs,prefix);
  const cab=makeCab({s:{name:'rooftop',paint:'#ffc856'}},parent,defs,prefix);
  cab.root.removeAttribute('data-sky-cab');
  cab.root.setAttribute('data-sdr-docking-cab','');
  const exhaust=[cab.layers[0].root,...cab.pods.flatMap(pod=>pod.buckets.slice(0,2).map(b=>b.element))];
  return {root:cab.root,model:cab.model,paint(pose,view,detail,power){
    paintModel(cab,pose,view,detail);
    const level=Math.round(power*15)/15;
    if(level===cab.power)return;
    cab.power=level;
    for(const element of exhaust)element.style.opacity=level;
  }};
}

function drawShadow(cab,view,pose) {
  if(!view.shadows)return;
  const {x,y,z,dx,dy}=pose;
  const [px,py]=view.project([x-z*.23,y+z*.17],0);
  const length=cab.scale*(15.4+z*.045),width=cab.scale*(5.0+z*.034);
  const inFrame=px>=-length&&px<=view.w+length&&py>=-length&&py<=view.h+length;
  if(!inFrame){cab.shadow.setAttribute('display','none');return;}
  cab.shadow.removeAttribute('display');
  const u=dx*view.co-dy*view.si,v=dx*view.si+dy*view.co;
  const matrix=[u*length,v*view.sy*length,-v*width,u*view.sy*width,px,py];
  cab.shadow.setAttribute('transform','matrix('+matrix.map(fixed).join(' ')+')');
}

function draw(cab,view,time) {
  if(!cab.inView){displayCab(cab,false);cab.shadow?.setAttribute('display','none');return;}
  const pose=cruise(cab.route,time);
  drawShadow(cab,view,pose);
  const [x,y]=view.project([pose.x,pose.y],pose.z),size=cab.scale,margin=24*size;
  if(x < -margin||y < -margin||x > view.w+margin||y > view.h+margin||
     !applyMask(cab,view,x,y,size,pose.x*view.si+pose.y*view.co)){
    displayCab(cab,false);return;
  }
  displayCab(cab,true);
  cab.root.setAttribute('transform','translate('+fixed(x)+' '+fixed(y)+') scale('+size.toFixed(3)+')');
  paintModel(cab,pose,view,view.k>.71&&!view.fast);
}

function frontSilhouettes(occluders){
  return occluders.map(o=>{
    const h=o.hull;
    if(!h||h.length<3)return o;
    const area=h.reduce((sum,p,i)=>{const q=h[(i+1)%h.length];return sum+p[0]*q[1]-p[1]*q[0];},0);
    return area<0?{...o,hull:[...h].reverse()}:o;
  });
}

export function createAirTraffic(sheet) {
  const box=sheet.main&&!sheet.oct&&sheet.system;
  let host=null,shadows=null,cabs=[],view=null,last=null,clock=0,frozen=false,active=false;
  function advance(ms) {
    if(!Number.isFinite(ms))return;
    if(last===null)clock=ms;
    else if(!frozen)clock+=Math.max(0,ms-last);
    last=ms;
  }
  function mount(airGroup,project,k,opts={}) {
    if(!box||!airGroup)return;
    if(!host){
      host=svg('g',{'data-city-scenery':'air-taxis','pointer-events':'none','aria-hidden':'true'});
      const defs=svg('defs',{},host),prefix='neo-cabs-'+(++paintId);
      windshield(defs,prefix);
      cabs=services.map(s=>makeCab(flightPath(s,box),host,defs,prefix));
      shadows=svg('g',{'data-city-scenery':'cab-shadows','aria-hidden':'true','pointer-events':'none'});
      const soft=svg('radialGradient',{id:prefix+'-shadow'},svg('defs',{},shadows));
      for(const [offset,opacity] of [['0%','.49'],['54%','.32'],['84%','.11'],['100%','0']])
        svg('stop',{offset,'stop-color':'#020518','stop-opacity':opacity},soft);
      for(const cab of cabs){
        cab.shadow=svg('ellipse',{rx:1,ry:1,fill:'url(#'+prefix+'-shadow)',opacity:fixed(.86-cab.route.s.z*.0015)},shadows);
      }
    }
    if(host.parentNode!==airGroup)airGroup.append(host);
    if(opts.shadowHost){if(shadows.parentNode!==opts.shadowHost)opts.shadowHost.append(shadows);}
    else shadows.remove();
    advance(opts.elapsedMs);
    view={project,k,co:opts.co??1,si:opts.si??0,sy:opts.sy??.76,sz:opts.sz??.65,
      w:opts.w??Infinity,h:opts.h??Infinity,fast:!!opts.fastView,shadows:!!opts.shadowHost,occluders:frontSilhouettes(opts.occluders||[])};
    frozen=!!(opts.paused||opts.reducedMotion);
    const quiet=!!(opts.flowSelected||opts.filtered);
    shadows.setAttribute('opacity',quiet?'.32':'1');
    // At city scale keep a small readable silhouette; close up, grow with the surrounding architecture.
    const bodyLength=Math.max(11.6+16.8*Math.pow(Math.max(.01,k),.62),22*k);
    for(const [i,cab] of cabs.entries()){
      cab.scale=bounded(bodyLength,14,144)*cab.route.s.size/28;
      cab.enabled=!quiet||i===0||i===3;cab.inView=cab.enabled&&visibleCorridor(cab.route,view,25*cab.scale);
      cab.root.setAttribute('opacity',quiet?'.32':i===0?'.88':'.98');
      draw(cab,view,clock);
    }
    active=!frozen&&cabs.some(c=>c.inView);
  }
  function tick(elapsedMs) {
    if(!active)return;
    advance(elapsedMs);
    for(const cab of cabs)if(cab.inView)draw(cab,view,clock);
  }
  function inspectionPoint(still) {
    if(!box)return null;
    // Prefer a clear, slower-moving cab so there is time to see it fly across the shot.
    const moment=clock+(still?0:1000);
    const visible=cabs.filter(cab=>cab.visible&&!cab.maskVisible);
    const broadside=visible.filter(cab=>{
      const pose=cruise(cab.route,moment);
      return Math.abs(pose.dx*view.co-pose.dy*view.si)>.53;
    });
    const eligible=broadside.length?broadside:visible;
    eligible.sort((a,b)=>a.route.length/a.route.s.period-b.route.length/b.route.s.period);
    const route=eligible[0]?.route||cabs.find(cab=>cab.visible)?.route||cabs.at(-1)?.route||flightPath(services.at(-1),box);
    return cruise(route,moment);
  }
  function reproject(cam,occluders,elapsedMs){
    if(!view)return;advance(elapsedMs);Object.assign(view,cam,{fast:true,occluders});
    const length=bounded(Math.max(11.6+16.8*Math.pow(Math.max(.01,cam.k),.62),22*cam.k),14,144);
    for(const cab of cabs){cab.scale=length*cab.route.s.size/28;cab.inView=cab.enabled;draw(cab,view,clock);}
  }
  return {mount,tick,inspectionPoint,reproject,get moving(){return active;}};
}
