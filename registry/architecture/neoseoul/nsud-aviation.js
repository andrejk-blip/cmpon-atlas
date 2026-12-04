import {NSUD_ID,departureDeck,controlCenter,mountedNsudPanels} from './nsud-complex.js?v=island1';

const svgNS='http://www.w3.org/2000/svg';
const period=14.5,rollStart=.55,rotation=4.4,disappear=12.8;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const f=v=>v.toFixed(2);
const d2=pts=>pts.map(([x,y],i)=>(i?'L':'M')+f(x)+' '+f(y)).join('');
let serial=0;
function svg(parent,tag,attributes={}){
  const node=document.createElementNS(svgNS,tag);
  for(const [name,value] of Object.entries(attributes))node.setAttribute(name,value);
  if(parent)parent.append(node);
  return node;
}

// Two civilian foils depart from the same painted runway, staggered by half a cycle.
function sortie(n,time,index){
  const t=(time+index*period/2)%period;
  const axis=n.y+n.h*departureDeck.axis,alt=departureDeck.z+1.55;
  const start=n.x+n.w*.19,roll=n.w*.75,rollTime=rotation-rollStart,exitSpeed=2*roll/rollTime;
  if(t<=rotation){
    const u=clamp((t-rollStart)/rollTime,0,1);
    return {x:start+roll*u*u,y:axis,z:alt,yaw:0,pitch:.065*u**7,bank:0,
      alpha:clamp(t/.31,0,1),stage:u<.05?'gate':'roll'};
  }
  const elapsed=t-rotation,duration=disappear-rotation,u=clamp(elapsed/duration,0,1);
  const turn=index===0?-1:1;
  const along=exitSpeed*duration*(u-.29*u*u);
  const side=turn*duration*exitSpeed*.34*u*u;
  const climb=exitSpeed*duration*(.08*u+.49*u*u-.20*u*u*u);
  const dx=exitSpeed*(1-.58*u),dy=turn*exitSpeed*.68*u;
  const dz=exitSpeed*(.08+.98*u-.60*u*u);
  return {x:start+roll+along,y:axis+side,z:alt+climb,
    yaw:Math.atan2(dy,dx),pitch:Math.atan2(dz,Math.hypot(dx,dy)),
    bank:turn*.32*Math.sin(Math.PI*u),alpha:clamp((disappear-t)/1.8,0,1),stage:'climb'};
}

// All model parts are in the aircraft's local frame: nose +x, starboard +y, up +z.
// Grouping both wings and engines by side gives a clean overlap for end-on views.
function aircraft(index,host,defs,prefix){
  const root=svg(host,'g',{'data-nsud-plane':index+1,'pointer-events':'none','aria-hidden':'true'});
  const masked=svg(root,'g');
  const trail=svg(masked,'path',{d:'',fill:'none',stroke:'#c2e4f2','stroke-width':.62,'stroke-linecap':'round','stroke-opacity':.53});
  const geometry=svg(masked,'g',{'stroke-linejoin':'round','stroke-linecap':'round'});
  const surfaces=[];
  const accent=index===0?'#ea9257':'#6dc8dc';
  const stripe=index===0?'#af5a40':'#408599';
  function face(layer,points,fill,edge='#66818e',width=.25){
    const shape=svg(layer,'path',{fill,stroke:edge,'stroke-width':width});
    surfaces.push({shape,points,closed:true});
  }
  function line(layer,points,stroke,width){
    const shape=svg(layer,'path',{fill:'none',stroke,'stroke-width':width});
    surfaces.push({shape,points,closed:false});
  }
  const wings=[-1,1].map(side=>{
    const layer=svg(geometry,'g');
    const pts=rows=>rows.map(([x,y,z])=>[x,side*y,z]);
    face(layer,pts([[3.1,.85,1.3],[.75,4.0,1.0],[-5.74,11.35,1.0],[-7.05,11.18,.66],[-4.15,4.25,.78],[-3.4,.85,.82]]),'#a7c7d4');
    face(layer,pts([[2.9,1.0,1.33],[.72,4.03,1.08],[-5.74,11.35,1.07],[-5.88,10.84,1.06],[.24,3.8,1.12]]),'#e8f4ec','none',0);
    face(layer,pts([[-5.73,11.2,1.0],[-6.59,11.81,2.77],[-7.55,11.98,3.11],[-7.06,11.14,.65]]),accent,'#85a1aa',.19);
    face(layer,pts([[-6.4,1.0,1.65],[-9.25,4.75,1.8],[-10.34,4.58,1.5],[-8.75,1.01,1.25]]),'#c4d6db');
    // Underslung nacelle and its dark intake are separate from the wing edge.
    face(layer,pts([[1.7,3.03,.82],[2.43,3.33,.68],[2.42,3.95,.58],[.9,4.22,.44],[-1.95,4.12,.34],[-2.25,3.48,.42],[-.85,3.0,.73]]),'#7a9eaf');
    face(layer,pts([[1.62,3.09,.75],[2.44,3.31,.69],[2.44,3.34,-.13],[1.78,3.08,-.08]]),'#324d60','none',0);
    line(layer,pts([[-3.22,5.25,.85],[-6.2,10.21,.86]]),'#708fa1',.22);
    return layer;
  });
  const body=svg(geometry,'g');
  const stations=[[-11,.25,1.19,1.64],[-8.72,.80,.63,2.18],[-4.8,1.36,.00,2.49],
    [3.02,1.42,-.01,2.64],[7.25,1.22,.17,2.63],[9.65,.83,.43,2.29],[11.68,.37,.87,1.52],[12.12,.05,1.1,1.23]];
  const sideFaces=[-1,1].map(side=>{
    const layer=svg(body,'g');
    const shell=stations.map(([x,w,lo,hi])=>[x,side*w,lo+(hi-lo)*.49]);
    const ridge=stations.map(([x,w,lo,hi])=>[x,side*w*.40,hi]);
    const low=stations.map(([x,w,lo])=>[x,side*w*.56,lo]);
    face(layer,[...shell,...low.reverse()],'#7a99ab');
    face(layer,[...shell,...ridge.reverse()],side<0?'#c9dce2':'#b4cfda');
    line(layer,[[-8.7,side*.73,1.40],[-4.3,side*1.35,1.28],[7.3,side*1.18,1.29],[10.37,side*.67,1.32]],stripe,.29);
    for(let i=0;i<5;i++){
      const x=-4.15+i*1.7;
      line(layer,[[x,side*1.20,1.91],[x+.48,side*1.20,1.91]],'#355468',.43);
    }
    return layer;
  });
  const spine=svg(body,'g');
  const shoulders=side=>stations.map(([x,w,lo,hi])=>[x,side*w*.40,hi]);
  face(spine,[...shoulders(-1),...shoulders(1).reverse()],'#edf2e8','#8ca8b1',.17);
  face(spine,[[7.28,-.85,2.32],[8.95,-.61,2.37],[9.78,-.28,2.19],[9.78,.28,2.19],[8.95,.61,2.37],[7.28,.85,2.32],[8.14,0,2.64]],'#274758','#809eae',.19);
  face(spine,[[-9.96,0,1.68],[-10.67,0,5.99],[-9.25,0,6.17],[-5.94,0,2.24],[-6.35,0,1.90]],accent,stripe,.34);
  line(spine,[[-10.05,0,4.65],[-8.84,0,5.12]],'#fbebc9',.39);
  const maskId=prefix+'-'+index;
  const mask=svg(defs,'mask',{id:maskId,maskUnits:'userSpaceOnUse',maskContentUnits:'userSpaceOnUse',x:-44,y:-27,width:75,height:54,style:'mask-type:luminance'});
  svg(mask,'rect',{x:-44,y:-27,width:75,height:54,fill:'white'});
  const cutout=svg(mask,'path',{fill:'black'});
  return {root,masked,geometry,wings,body,sideFaces,spine,trail,surfaces,maskId,cutout,maskVisible:false,near:null,heading:null};
}

function paintAircraft(model,pose,view){
  const facing=pose.yaw+Math.atan2(view.si,view.co);
  const last=model.heading;
  if(last&&Math.abs(Math.sin((last.facing-facing)*.5))<.007&&Math.abs(last.pitch-pose.pitch)<.009&&
      Math.abs(last.bank-pose.bank)<.012&&Math.abs(last.sy-view.sy)<.009)return;
  model.heading={facing,pitch:pose.pitch,bank:pose.bank,sy:view.sy};
  const fx=Math.cos(facing),fy=Math.sin(facing),c=Math.cos(pose.pitch),s=Math.sin(pose.pitch);
  const bc=Math.cos(pose.bank),bs=Math.sin(pose.bank);
  const point=([x,y,z])=>{
    const cross=y*bc-z*bs,up=y*bs+z*bc,along=x*c-up*s,height=x*s+up*c;
    return [along*fx-cross*fy,(along*fy+cross*fx)*view.sy-height*view.sz];
  };
  const near=fx>=0?1:0;
  if(near!==model.near){
    model.geometry.insertBefore(model.wings[1-near],model.body);
    model.geometry.append(model.wings[near]);
    model.body.insertBefore(model.sideFaces[1-near],model.sideFaces[near]);
    model.body.append(model.spine);
    model.near=near;
  }
  for(const {shape,points,closed} of model.surfaces){
    shape.setAttribute('d',d2(points.map(point))+(closed?'Z':''));
  }
  model.trail.setAttribute('d',[-1,1].map(side=>d2([[-7.2,side*10.8,.85],[-11.8,side*10.25,.62],[-17,side*9.85,.30],[-21.5,side*9.30,.05]].map(point))).join(''));
}

function outline(points){
  const ordered=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function side(list){
    const result=[];
    for(const p of list){
      while(result.length>1){
        const a=result.at(-2),b=result.at(-1);
        if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;
        result.pop();
      }
      result.push(p);
    }
    result.pop();return result;
  }
  return [...side(ordered),...side(ordered.reverse())];
}
function campusCover(n,view,u0,v0,u1,v1,z0,z1){
  const points=[];
  for(const u of [u0,u1])for(const v of [v0,v1])for(const z of [z0,z1]){
    points.push(view.project([n.x+n.w*u,n.y+n.h*v],z));
  }
  return {hull:outline(points),depth:(n.x+n.w*(u0+u1)/2)*view.si+(n.y+n.h*(v0+v1)/2)*view.co,
    box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};
}
function masks(model,covers,x,y,scale,depth){
  const reach=scale*22,fragments=[];
  for(const cover of covers){
    const b=cover.box;
    if(!b||cover.depth<=depth||b[2]<x-reach||b[0]>x+reach||b[3]<y-reach||b[1]>y+reach)continue;
    const h=cover.hull||[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]];
    fragments.push(d2(h.map(p=>[(p[0]-x)/scale,(p[1]-y)/scale]))+'Z');
  }
  if(fragments.length){
    const d=fragments.join('');
    if(model.cutout.getAttribute('d')!==d)model.cutout.setAttribute('d',d);
    if(!model.maskVisible)model.masked.setAttribute('mask','url(#'+model.maskId+')');
    model.maskVisible=true;
  }else if(model.maskVisible){
    model.masked.removeAttribute('mask');model.maskVisible=false;
  }
}

export function createNsudActivity(sheet){
  const n=sheet.main&&!sheet.oct&&sheet.byId.get(NSUD_ID);
  let host,planes=[],covers=[],screens=[],view,epoch=-1.85*1000,last=NaN,watchSky=false,quiet=false,active=false;
  function render(time){
    if(time===last)return;
    last=time;
    for(const paint of screens)paint(time);
    if(!watchSky)return;
    const t=Math.max(0,(time-epoch)/1000);
    const scale=clamp(view.k,.56,7.5);
    for(const [i,plane] of planes.entries()){
      const pose=sortie(n,t,i),[x,y]=view.project([pose.x,pose.y],pose.z),margin=23*scale;
      const visible=pose.alpha>.015&&x>-margin&&y>-margin&&x<view.w+margin&&y<view.h+margin&&(!quiet||i===0);
      if(plane.visible!==visible){
        plane.visible=visible;
        if(visible)plane.root.removeAttribute('display');else plane.root.setAttribute('display','none');
      }
      if(!visible)continue;
      plane.root.setAttribute('transform','translate('+f(x)+' '+f(y)+') scale('+scale.toFixed(3)+')');
      plane.root.setAttribute('opacity',f(pose.alpha*(quiet?.30:1)));
      if(plane.stage!==pose.stage){
        plane.stage=pose.stage;plane.root.setAttribute('data-flight-stage',pose.stage);
        plane.trail.setAttribute('display',pose.stage==='climb'?'inline':'none');
      }
      masks(plane,covers,x,y,scale,pose.x*view.si+pose.y*view.co);
      paintAircraft(plane,pose,view);
    }
  }
  function mount(airGroup,buildings,cam,options){
    active=false;
    if(!n||!airGroup||!cam)return;
    if(!host){
      host=svg(null,'g',{'data-city-scenery':'nsud-departures','pointer-events':'none','aria-hidden':'true'});
      const defs=svg(host,'defs'),prefix='nsud-aircraft-'+(++serial);
      planes=[aircraft(0,host,defs,prefix),aircraft(1,host,defs,prefix)];
    }
    if(host.parentNode!==airGroup)airGroup.append(host);
    view=cam;quiet=options.flowSelected||options.filtered;
    screens=mountedNsudPanels(buildings);
    // A conservative projection of the two departure lanes, including off-screen take-offs.
    const envelope=[];
    for(const i of [0,1])for(let t=0;t<=13;t+=.65){
      const pose=sortie(n,t,i);
      envelope.push(cam.project([pose.x,pose.y],pose.z));
    }
    const pad=26*Math.max(.56,cam.k);
    watchSky=!envelope.every(p=>p[0]<-pad)&&!envelope.every(p=>p[0]>cam.w+pad)&&
      !envelope.every(p=>p[1]<-pad)&&!envelope.every(p=>p[1]>cam.h+pad);
    if(watchSky){
      host.removeAttribute('display');
      // The runway on its lower wing is visible beside the media hall. Mask each mass
      // separately so an aircraft is not hidden by its own airfield's bounding box.
      covers=(options.occluders||[]).filter(o=>o.kind!=='showcase').concat([
        campusCover(n,cam,.075,.105,.75,.602,5.6,50),
        campusCover(n,cam,controlCenter.x-.084,controlCenter.y-.143,controlCenter.x+.084,controlCenter.y+.13,6,39.6),
        campusCover(n,cam,.048,.684,.165,.946,17.2,22.7)
      ]);
    }else host.setAttribute('display','none');
    last=NaN;render(options.elapsedMs);
    active=!options.paused&&!options.reducedMotion&&(screens.length>0||watchSky);
  }
  function reproject(cam,occluders,time){
    if(!host||!n)return;view=cam;watchSky=true;host.removeAttribute('display');
    covers=occluders.filter(o=>o.kind!=='showcase').concat([
      campusCover(n,cam,.075,.105,.75,.602,5.6,50),
      campusCover(n,cam,controlCenter.x-.084,controlCenter.y-.143,controlCenter.x+.084,controlCenter.y+.13,6,39.6),
      campusCover(n,cam,.048,.684,.165,.946,17.2,22.7)]);
    last=NaN;render(time);
  }
  return {mount,reproject,tick(time){if(active)render(time);},
    activate(time){epoch=time-(rotation-.72)*1000;last=NaN;},
    get moving(){return active;}};
}
