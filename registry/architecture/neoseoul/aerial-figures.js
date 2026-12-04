// Decorative airborne figures share the architectural scene's camera and clock.
const NS='http://www.w3.org/2000/svg';
const TAU=Math.PI*2;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const num=value=>String(Math.round(value*100)/100);
const pair=([x,y])=>num(x)+' '+num(y);
const line=points=>'M'+points.map(pair).join('L');
const normalize=v=>{const length=Math.hypot(...v)||1;return v.map(n=>n/length);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
let nextId=0;

// The northern pass and the winding eastern pass skirt the two restricted enclosures.
const routes=[
  {id:'north',x:.38,y:.143,rx:.268,ry:.096,bx:.037,by:.017,phase:.68,period:59000,sign:1,height:169,lift:14,seed:.25,size:1},
  {id:'east',x:.79,y:.615,rx:.141,ry:.244,bx:.025,by:.040,phase:.19,period:51000,sign:-1,height:119,lift:20,seed:1.75,size:.89}
];
function poseAt(box,route,ms){
  const t=(route.phase+route.sign*(ms%route.period)/route.period)*TAU;
  const a=2*t+route.seed, b=2*t-route.seed*.6, c=Math.cos(t),s=Math.sin(t);
  const x=box.x+box.w*(route.x+route.rx*c+route.bx*Math.cos(a));
  const y=box.y+box.h*(route.y+route.ry*s+route.by*Math.sin(b));
  const z=route.height+route.lift*Math.sin(t+.72)+3.3*Math.sin(b+.5);
  const vx=box.w*(-route.rx*s-2*route.bx*Math.sin(a)),vy=box.h*(route.ry*c+2*route.by*Math.cos(b));
  const ax=box.w*(-route.rx*c-4*route.bx*Math.cos(a)),ay=box.h*(-route.ry*s-4*route.by*Math.sin(b));
  const speed=Math.hypot(vx,vy)||1;
  return {x,y,z,dx:route.sign*vx/speed,dy:route.sign*vy/speed,
    pitch:clamp(route.sign*(route.lift*Math.cos(t+.72)+6.6*Math.cos(b+.5))/speed,-.16,.16),
    bank:clamp(route.sign*(vx*ay-vy*ax)*48/(speed**3),-.29,.29)};
}
function svg(tag,attrs={},parent){
  const el=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  if(parent)parent.append(el);
  return el;
}
function path(parent,fill,stroke,width){
  return svg('path',{fill,stroke:stroke||'none','stroke-width':width||0},parent);
}
function writePath(el,d){if(el.getAttribute('d')!==d)el.setAttribute('d',d);}

// Axial cross-sections of the ribbed ovoid. The wider, blunt end carries the optics.
const sections=[[-9.2,1.25,1.35,-.3],[-8.2,2.2,2.04,-.3],[-6.7,2.82,2.55,-.25],[-5.0,3.6,3.01,-.02],
  [-3.65,4.55,3.82,.30],[-1.10,5.25,4.48,.65],[1.8,5.56,4.67,.76],[4.50,5.11,4.20,.49],
  [6.45,4.31,3.59,.23],[7.90,3.16,2.80,-.04],[8.92,1.58,1.49,-.18],[9.20,.14,.14,-.24]];
const panels=14;
function onRing(section,angle,scale=1){
  const [x,width,height,center]=section;
  return [x,width*Math.sin(angle)*scale,center+height*Math.cos(angle)*scale];
}
function sectionAt(x){
  let i=1;while(sections[i][0]<x&&i<sections.length-1)i++;
  const a=sections[i-1],b=sections[i],t=(x-a[0])/(b[0]-a[0]);
  return a.map((v,j)=>v+(b[j]-v)*t);
}
function normalAt(x,t){
  const a=sectionAt(x-.05),b=sectionAt(x+.05),p=sectionAt(x),st=Math.sin(t),ct=Math.cos(t);
  const vy=(b[1]-a[1])*10*st,vz=(b[3]-a[3]+(b[2]-a[2])*ct)*10;
  return normalize([-vy*p[2]*st-vz*p[1]*ct,p[2]*st,p[1]*ct]);
}
function createHead(){
  const rings=sections.map(section=>Array.from({length:panels},(_,i)=>onRing(section,i*TAU/panels)));
  const faces=[],seams=[];
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<panels;j++){
    const next=(j+1)%panels,angle=(j+.5)*TAU/panels,mid=(sections[i][0]+sections[i+1][0])*.5;
    faces.push({index:[i*panels+j,(i+1)*panels+j,(i+1)*panels+next,i*panels+next],normal:normalAt(mid,angle),rear:i<4});
    if([1,3,5,7,9].includes(i)){
      seams.push({a:rings[i][j],b:rings[i][next],n:normalAt(sections[i][0],angle)});
    }
  }
  // Longitudinal plate joints and the separate metallic brows over each bank of lenses.
  for(const angle of [-1.25,-.54,.54,1.25,2.1,-2.1]){
    for(let i=2;i<8;i++)seams.push({a:onRing(sections[i],angle,1.01),b:onRing(sections[i+1],angle,1.01),n:normalAt(sections[i][0],angle)});
  }
  const eyes=[];
  for(const sign of [-1,1])for(const [x,angle,r] of [[2.3,.80,.77],[3.25,1.18,.88],[4.29,.50,.66],[4.95,.87,1.22],
    [5.66,1.37,.78],[6.79,.54,.67],[7.08,1.01,.92],[7.64,1.55,.65],[8.20,.31,.52]]){
    const n=normalAt(x,angle*sign),p=onRing(sectionAt(x),angle*sign,1.035);
    eyes.push({p:p.map((v,i)=>v+n[i]*.23),n,r});
  }
  const carapace=[],sensors=[];
  for(const side of [-1,1]){
    const coords=[[-3.6,.69],[-2.65,.29],[.8,.18],[3.47,.31],[4.01,.46],[2.30,.53],[.83,.60],[-1.81,.94]];
    carapace.push({pts:coords.map(([x,t])=>onRing(sectionAt(x),t*side,1.045)),n:normalAt(.6,.52*side)});
    // Two short, jointed feelers below the forward lens housing break up its smooth outline.
    for(let i=0;i<2;i++){
      const y=side*(2.5+i*1.1);
      sensors.push([[6.7,y,-1.2],[8.65,side*(3.25+i*.95),-1.42],[10.45+i*.58,side*(2.77+i*1.2),-2.45],
        [11.46+i*.58,side*(2.34+i*1.42),-3.66],[10.18+i*.58,side*(2.28+i*1.25),-2.89],[8.39,y,-2.14]]);
    }
  }
  return {points:rings.flat(),faces,seams,eyes,carapace,sensors};
}
const head=createHead();
const armour=['#18232b','#26343e','#344652','#475760','#586970','#6d7f84','#8da2a4','#b0c1bf'];
const bronze=['#1b2028','#292f34','#3b4143','#555754','#696c65','#808781','#9ba6a2','#b9c3bc'];

// The projection below retains a depth component for face shading, eye sockets and limb overlap.
function bodyView(pose,view){
  const sx=pose.dx*view.co-pose.dy*view.si,depth=pose.dx*view.si+pose.dy*view.co;
  const pc=Math.cos(pose.pitch),ps=Math.sin(pose.pitch),bc=Math.cos(pose.bank),bs=Math.sin(pose.bank);
  function map(u,v,z){
    const side=v*bc-z*bs,up=v*bs+z*bc,forward=u*pc-up*ps,high=u*ps+up*pc;
    const d=forward*depth+side*sx;
    return [forward*sx-side*depth,d*view.sy-high*view.sz,d*view.sz+high*view.sy];
  }
  const ux=map(1,0,0),vy=map(0,1,0),zz=map(0,0,1);
  return {yaw:Math.atan2(depth,sx),map:([u,v,z])=>[u*ux[0]+v*vy[0]+z*zz[0],u*ux[1]+v*vy[1]+z*zz[1],u*ux[2]+v*vy[2]+z*zz[2]],
    eye:[ux[2],vy[2],zz[2]]};
}
function drawHead(figure,axes,detailed){
  const shape=figure.body,vertices=head.points.map(axes.map),inks=armour.map(()=>''),rear=bronze.map(()=>'');
  writePath(shape.sensors,head.sensors.map(pts=>line(pts.map(axes.map))+'Z').join(''));
  let backing='';
  for(const face of head.faces){
    const n=axes.map(face.normal);
    if(n[2]<-.04)continue;
    const shade=clamp(Math.round((.23-.34*n[0]-.51*n[1]+.27*n[2])*7),0,7);
    const patch=line(face.index.map(i=>vertices[i]))+'Z';
    (face.rear?rear:inks)[shade]+=patch;backing+=patch;
  }
  writePath(shape.backing,backing);
  for(let i=0;i<armour.length;i++){writePath(shape.plates[i],inks[i]);writePath(shape.vertebrae[i],rear[i]);}
  let joins='',reflections='',brows='';
  for(const seam of head.seams){
    const n=axes.map(seam.n);
    if(n[2]<.07)continue;
    const segment=line([axes.map(seam.a),axes.map(seam.b)]);
    joins+=segment;
    if(n[1]<-.28&&n[0]<.3)reflections+=segment;
  }
  for(const plate of head.carapace)if(dot(plate.n,axes.eye)>.02)brows+=line(plate.pts.map(axes.map))+'Z';
  writePath(shape.brows,brows);writePath(shape.joints,joins);writePath(shape.rim,detailed?reflections:'');
  for(const eye of shape.eyes){
    const front=dot(eye.n,axes.eye),show=front>-.025;
    if(eye.shown!==show){eye.el.setAttribute('display',show?'inline':'none');eye.shown=show;}
    if(!show)continue;
    const [x,y]=axes.map(eye.p), tilt=clamp(.65+.37*front,.61,1);
    eye.el.setAttribute('transform','translate('+num(x)+' '+num(y)+') scale('+num(eye.r)+' '+num(eye.r*tilt)+')');
  }
}

const arms=Array.from({length:10},(_,i)=>{
  const angle=(i+.28)*TAU/10,side=Math.sin(angle),up=Math.cos(angle);
  return {i,side,up,phase:.58*i+.79*Math.sin(i*1.7),length:28+((i*11)%21),sweep:6.5+((i*13)%6),thickness:.87+.15*Math.cos(i*1.5)};
});
function armPoint(arm,t,seconds,bend){
  const {side,up,phase,length,sweep}=arm;
  const envelope=t*(1.55-.55*t),flare=Math.sin(Math.PI*t)*.81+t*.63;
  const wave=seconds*1.85+phase-7.9*t,second=seconds*.91-phase-5.7*t;
  const u=-4.5-.85*up-length*t+.72*envelope*Math.sin(wave+side);
  const v=side*(4.15+sweep*flare)+envelope*(3.25*Math.sin(wave)+1.55*Math.cos(second))+bend*t*t;
  const z=.4+up*(3.04+(5.2+1.6*side)*flare)-4.5*t+envelope*(2.85*Math.cos(wave*.89+side)+1.24*Math.sin(second));
  return [u,v,z];
}
function armLayers(parent){
  const base=path(parent,'none','#0d1924',1.45);base.setAttribute('stroke-linecap','round');
  const steel=path(parent,'#75888d'),edge=path(parent,'none','#bccac5',.25),joint=path(parent,'none','#b18f7e',.38);
  const tips=path(parent,'#c2cac2');
  return {base,steel,edge,joint,tips};
}
function drawArms(figure,axes,time,pose,detail){
  const output=Array.from({length:2},()=>({base:'',steel:'',edge:'',joint:'',tips:''}));
  const steps=detail?13:7,seconds=time*.001+figure.route.seed;
  for(const arm of arms){
    if(!detail&&(arm.i===1||arm.i===5||arm.i===8))continue;
    const root=armPoint(arm,0,seconds,0),near=dot(axes.eye,root)>2;
    const out=output[near?1:0],points=[];
    for(let j=0;j<=steps;j++)points.push(axes.map(armPoint(arm,j/steps,seconds,pose.bank*19)));
    // Each graphite tendon has individual overlapping steel vertebrae, with a bright edge and a dark hinge.
    out.base+=line(points);
    for(let j=0;j<steps;j++){
      const a=points[j],b=points[j+1],dx=b[0]-a[0],dy=b[1]-a[1],span=Math.hypot(dx,dy)||1;
      const normal=[-dy/span,dx/span];
      if(normal[1]>0){normal[0]*=-1;normal[1]*=-1;}
      const width=arm.thickness*(1.18-.88*j/steps)*(detail?1:1.04);
      const offset=(u,d)=>[a[0]+dx*u+normal[0]*d*width,a[1]+dy*u+normal[1]*d*width];
      const crown=offset(.26,1),lip=offset(.82,.59);
      out.steel+=line([offset(.05,.27),crown,lip,offset(.96,-.14),offset(.78,-.60),offset(.16,-.51)])+'Z';
      if(detail){
        out.edge+=line([offset(.12,.43),crown,lip]);
        if(j<5)out.joint+=line([offset(.01,-.25),offset(.02,.4)]);
      }
      if(j===steps-1){
        const middle=offset(.87,0),tip=offset(1.34,.42);
        out.tips+=line([middle,offset(1.04,.61),tip,offset(1.04,.07),offset(1.15,-.63),offset(1.02,-.48)])+'Z';
      }
    }
  }
  for(const [i,layers] of figure.limbs.entries())for(const key of Object.keys(output[i]))writePath(layers[key],output[i][key]);
}
function makeFigure(parent,defs,id,route,box,lens){
  const root=svg('g',{'data-sky-figure':route.id},parent),masked=svg('g',{},root);
  const far=armLayers(svg('g',{'data-figure-part':'far-arms'},masked));
  const shell=svg('g',{'data-figure-part':'shell','stroke-linejoin':'round','stroke-linecap':'round'},masked);
  const sensors=path(shell,'#617478','#a2afa9',.23),backing=path(shell,'#25323a','#53636b',.35);
  const plates=armour.map(color=>path(shell,color)),vertebrae=bronze.map(color=>path(shell,color));
  const joints=path(shell,'none','#182932',.39),brows=path(shell,'#667b80','#aebdb6',.3),rim=path(shell,'none','#bac5be',.22);
  const eyes=head.eyes.map(eye=>{
    const el=svg('g',{},shell);
    svg('circle',{r:1.22,fill:'#161d24',stroke:'#9ba4a0','stroke-width':.22},el);
    svg('circle',{r:.89,fill:lens},el);
    return {...eye,el};
  });
  const near=armLayers(svg('g',{'data-figure-part':'near-arms'},masked));
  const maskId=id+'-cover-'+route.id;
  const mask=svg('mask',{id:maskId,x:-64,y:-64,width:128,height:128,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',style:'mask-type:luminance'},defs);
  svg('rect',{x:-64,y:-64,width:128,height:128,fill:'white'},mask);
  const cutout=path(mask,'black');
  const samples=Array.from({length:48},(_,i)=>poseAt(box,route,route.period*i/48));
  return {route,root,masked,limbs:[far,near],body:{sensors,backing,plates,vertebrae,joints,brows,rim,eyes},
    samples,mask:'url(#'+maskId+')',cutout,covered:false,bodyState:null,armFrame:-1};
}
function visible(figure,show){
  if(figure.shown!==show){figure.root.setAttribute('display',show?'inline':'none');figure.shown=show;}
}
function screenOccluders(list){
  return list.filter(o=>o.box).map(o=>{
    const b=o.box,rect=!o.hull||o.hull.length<3;
    let pts=rect?[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]:o.hull;
    if(!rect){
      const area=pts.reduce((a,p,i)=>{const q=pts[(i+1)%pts.length];return a+p[0]*q[1]-p[1]*q[0];},0);
      if(area<0)pts=[...pts].reverse();
    }
    return {box:b,depth:o.depth,pts,rect};
  });
}
function clipFacades(figure,view,pose,cx,cy,reach){
  const depth=pose.x*view.si+pose.y*view.co,scale=figure.scale;
  let d='';
  for(const o of view.occluders){
    const b=o.box;
    if(o.depth<=depth||cx+reach<b[0]||cx-reach>b[2]||cy+reach<b[1]||cy-reach>b[3])continue;
    if(o.rect&&cx-reach>=b[0]&&cx+reach<=b[2]&&cy-reach>=b[1]&&cy+reach<=b[3])return false;
    d+=line(o.pts.map(p=>[(p[0]-cx)/scale,(p[1]-cy)/scale]))+'Z';
  }
  const covered=!!d;
  if(covered)writePath(figure.cutout,d);
  if(covered!==figure.covered){
    if(covered)figure.masked.setAttribute('mask',figure.mask);else figure.masked.removeAttribute('mask');
    figure.covered=covered;
  }
  return true;
}
function passesViewport(figure,view,margin){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const p of figure.samples){
    const [x,y]=view.project([p.x,p.y],p.z);left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  return right>=-margin&&left<=view.w+margin&&bottom>=-margin&&top<=view.h+margin;
}
function drawShadow(figure,view,pose){
  if(!view.shadows)return;
  const [x,y]=view.project([pose.x-pose.z*.23,pose.y+pose.z*.17],0),scale=figure.scale,r=47*scale;
  if(x+r<0||x-r>view.w||y+r<0||y-r>view.h){figure.shadow.setAttribute('display','none');return;}
  const u=(pose.dx*view.co-pose.dy*view.si)*scale,v=(pose.dx*view.si+pose.dy*view.co)*scale;
  figure.shadow.removeAttribute('display');
  figure.shadow.setAttribute('transform','matrix('+[u,v*view.sy,-v,u*view.sy,x,y].map(num).join(' ')+')');
}
function drawFigure(figure,box,view,ms){
  if(!figure.inView){visible(figure,false);figure.shadow?.setAttribute('display','none');return;}
  const pose=poseAt(box,figure.route,ms),[x,y]=view.project([pose.x,pose.y],pose.z),reach=58*figure.scale;
  drawShadow(figure,view,pose);
  if(x+reach<0||x-reach>view.w||y+reach<0||y-reach>view.h||!clipFacades(figure,view,pose,x,y,reach)){
    visible(figure,false);return;
  }
  visible(figure,true);
  figure.root.setAttribute('transform','translate('+num(x)+' '+num(y)+') scale('+figure.scale.toFixed(3)+')');
  const axes=bodyView(pose,view),detail=figure.scale>.91&&!view.fast,prev=figure.bodyState;
  const refresh=!prev||detail!==prev.detail||Math.abs(axes.yaw-prev.yaw)>(detail ? .026 : .067)||Math.abs(view.sy-prev.tilt)>.012||
    Math.abs(pose.bank-prev.bank)>.022||Math.abs(pose.pitch-prev.pitch)>.016;
  if(refresh){
    drawHead(figure,axes,detail);
    figure.bodyState={detail,yaw:axes.yaw,bank:pose.bank,pitch:pose.pitch,tilt:view.sy};
  }
  const frame=Math.floor(ms/(detail?32:80));
  if(refresh||frame!==figure.armFrame){drawArms(figure,axes,ms,pose,detail);figure.armFrame=frame;}
}

export function createAerialFigures(sheet){
  const box=sheet.main&&!sheet.oct&&sheet.system;
  let scene=null,shadows=null,figures=[],view=null,last=null,clock=0,frozen=false,active=false;
  function advance(ms){
    if(!Number.isFinite(ms))return;
    if(last===null)clock=ms;else if(!frozen)clock+=Math.max(0,ms-last);
    last=ms;
  }
  function mount(host,project,k,opts={}){
    if(!box||!host)return;
    if(!scene){
      scene=svg('g',{'data-city-scenery':'aerial-figures','pointer-events':'none','aria-hidden':'true'});
      const defs=svg('defs',{},scene),id='aerial-figure-'+(++nextId),lensId=id+'-optic';
      const lens=svg('radialGradient',{id:lensId,cx:'34%',cy:'28%',r:'80%'},defs);
      for(const [offset,color] of [['0%','#fff0d6'],['16%','#ffb297'],['36%','#ff6258'],['60%','#e32d43'],['83%','#8f1936'],['100%','#491c31']])
        svg('stop',{offset,'stop-color':color},lens);
      figures=routes.map(route=>makeFigure(scene,defs,id,route,box,'url(#'+lensId+')'));
      shadows=svg('g',{'data-city-scenery':'aerial-figure-shadows','aria-hidden':'true','pointer-events':'none'});
      const paint=svg('radialGradient',{id:id+'-shadow'},svg('defs',{},shadows));
      for(const [offset,alpha] of [['0%','.50'],['48%','.34'],['82%','.10'],['100%','0']])
        svg('stop',{offset,'stop-color':'#020b18','stop-opacity':alpha},paint);
      for(const figure of figures){
        figure.shadow=svg('g',{fill:'url(#'+id+'-shadow)'},shadows);
        svg('ellipse',{cx:0,cy:0,rx:14,ry:9.5},figure.shadow);
        for(const [tilt,opacity] of [[-13,.63],[2,.75],[16,.58]])
          svg('ellipse',{cx:-19,cy:0,rx:23,ry:4.7,transform:'rotate('+tilt+')',opacity},figure.shadow);
      }
    }
    if(scene.parentNode!==host)host.append(scene);
    if(opts.shadowHost){if(shadows.parentNode!==opts.shadowHost)opts.shadowHost.append(shadows);}else shadows.remove();
    advance(opts.elapsedMs);frozen=!!(opts.paused||opts.reducedMotion);
    view={project,k,co:opts.co??1,si:opts.si??0,sy:opts.sy??.76,sz:opts.sz??.65,
      w:opts.w??Infinity,h:opts.h??Infinity,fast:!!opts.fastView,shadows:!!opts.shadowHost,occluders:screenOccluders(opts.occluders||[])};
    const quiet=!!(opts.flowSelected||opts.filtered);
    shadows.setAttribute('opacity',quiet?'.17':'.74');
    for(const [i,figure] of figures.entries()){
      figure.scale=clamp(Math.max(.49+.26*Math.sqrt(Math.max(0,k)),k*.84),.5,4.4)*figure.route.size;
      figure.enabled=!quiet||i===0;
      figure.inView=figure.enabled&&passesViewport(figure,view,58*figure.scale);
      figure.root.setAttribute('opacity',quiet?'.20':i?'.94':'1');
      drawFigure(figure,box,view,clock);
    }
    active=!frozen&&figures.some(f=>f.inView);
  }
  function tick(elapsedMs){
    if(!active)return;
    advance(elapsedMs);
    for(const figure of figures)if(figure.inView)drawFigure(figure,box,view,clock);
  }
  function inspectionPoint(still){
    if(!box)return null;
    const time=clock+(still?0:800);
    let route=routes[0],best=-Infinity;
    for(const f of figures){
      if(!f.enabled)continue;
      const p=poseAt(box,f.route,time),side=Math.abs(p.dx*view.co-p.dy*view.si),front=p.dx*view.si+p.dy*view.co;
      const score=(f.shown?3:0)+(f.shown&&!f.covered?2:0)+side*.95+front*.30;
      if(score>best){best=score;route=f.route;}
    }
    const p=poseAt(box,route,time);
    // Place the eye cluster just off centre to leave the long trailing limbs in frame.
    return {...p,x:p.x-p.dx*9,y:p.y-p.dy*9};
  }
  function reproject(cam,occluders,elapsedMs){
    if(!view)return;advance(elapsedMs);Object.assign(view,cam,{fast:true,occluders:screenOccluders(occluders)});
    const scale=clamp(Math.max(.49+.26*Math.sqrt(Math.max(0,cam.k)),cam.k*.84),.5,4.4);
    for(const f of figures){f.scale=scale*f.route.size;f.inView=f.enabled;drawFigure(f,box,view,clock);}
  }
  return {mount,tick,inspectionPoint,reproject,get moving(){return active;}};
}
