// The skyport is scenery on one setback of the SDR tower. All positions, including
// the passenger threshold and the cab's landing gear, share this physical deck.
import {material} from '../neoseoul-geometry.js?v=sky1';
import {createRoofService,serviceAt} from './sdr-skyport-service.js?v=depth1';
import {roofCovers,makeRoofMask,maskRoofItem} from './sdr-skyport-cover.js?v=port1';

const center=[.715,.686];
const deckPlan=[[-10.6,-2.5],[-8.9,-5.1],[-5.7,-6.8],[5.3,-6.8],[8.95,-5.4],[10.65,-2.65],
  [10.65,2.1],[8.45,4.86],[5.12,6.78],[-4.75,6.78],[-8.68,5.04],[-10.6,2.45]];
const wingColor=['#334d5b','#375568','#1d3244','#70929b'];
const verge=['#a6c1bc','#56878a','#3a636d','#a9c5be'];
const cutBox=(x0,y0,x1,y1,r)=>[[x0+r,y0],[x1-r,y0],[x1,y0+r],[x1,y1-r],[x1-r,y1],[x0+r,y1],[x0,y1-r],[x0,y0+r]];

function landingDeck(n,top){
  return {x:n.x+n.w*center[0],y:n.y+n.h*center[1],z:.730*top,unit:Math.min(n.w/95,n.h/50),n};
}

export function sdrSkyportInspection(ground,top=248){
  const d=landingDeck(ground,top);
  return {x:d.x+1.75*d.unit,y:d.y+.90*d.unit,z:d.z+2.65*d.unit,
    width:43*d.unit,height:25*d.unit,angle:.20,pitch:.66};
}

export function drawSdrSkyport(p,top,ground,sections=[]){
  const port=landingDeck(ground,top),s=port.unit,z=port.z;
  const local=(x,y,h=0)=>[center[0]+x*s/ground.w,center[1]+y*s/ground.h,z+h*s];
  const plan=points=>points.map(([x,y])=>local(x,y).slice(0,2));
  const solid=(foot,low,high,m,style={})=>p.solid(plan(foot),z+low*s,z+high*s,m,style);
  const line=(points,color,width,opacity)=>p.line(points.map(q=>local(...q)),color,width,opacity);
  const lines=(parts,color,width,opacity)=>p.strokes(parts.map(part=>part.map(q=>local(...q))),color,width,opacity);
  const plane=(points,color,edge,width)=>p.face(points.map(q=>local(...q)),color,edge,width);
  const spine=[[-13.2,-6.1],[-12.6,-8.6],[-4.8,-3.3],[-5.9,-.85]];
  // A pair of cantilevers and a load-bearing ring tie the platform back into the wing.
  for(const [x,y,t] of [[-2,-4.5,-11],[4,2.3,-9.6],[-1.6,4.9,-8.4]]){
    plane([[-12.4,t*.44,-10],[x,y,-1.7],[x+1.4,y,-1.7],[-12.4,t*.44,-11.15]],'#527c87','#80a5aa',.5);
    line([[-10.8,t*.44,-7.6],[x-.2,y,-1.9]],'#a2bfc1',.47);
  }
  solid(spine,-1.38,.05,material.alloy,{roof:'#6b8286',rim:'#9cb8b4'});
  solid(deckPlan.map(([x,y])=>[x*.89,y*.88]),-2.22,-1.36,wingColor,{roof:'#456973',rim:'#87afb3'});
  solid(deckPlan,-1.38,0,wingColor,{roof:'#4b6870',rim:'#cedeCD',width:1.04});
  const pad=cutBox(-4.83,-5.68,9.12,1.94,1.58);
  plane(pad.map(([x,y])=>[x,y,.035]),'#273d4a','#759b9b',.65);
  lines([[[5.9,-3.70,.065],[7.25,-2.00,.065],[5.9,-.30,.065]],
    [[-3.68,-3.16,.065],[-2.65,-2.0,.065],[-3.68,-.84,.065]]],'#a2b5ae',.64);
  // Kerb markings, inset runway lamps and windows along the outboard skirt.
  const markers=[],windows=[],braces=[];
  for(let i=0;i<deckPlan.length;i++){
    const a=deckPlan[i],b=deckPlan[(i+1)%deckPlan.length];
    const v=(f,h,shrink=1)=>[(a[0]+(b[0]-a[0])*f)*shrink,(a[1]+(b[1]-a[1])*f)*shrink,h];
    markers.push([v(.16,.055,.946),v(.45,.055,.946)]);
    if((b[1]-a[1])*p.si-(b[0]-a[0])*p.co>0){
      windows.push([v(.11,-.68),v(.72,-.68)]);
      if(p.detail)braces.push([v(.22,-1.31),v(.33,-.24)],[v(.52,-1.31),v(.63,-.24)]);
    }
  }
  lines(markers,'#ffc471',.78,.93);
  lines(windows,'#92d8d1',.8,.93);
  if(p.detail){
    lines(braces,'#28424e',.57,.96);
    const dashed=[],threshold=[];
    for(const x of [-3.6,-1.3,1,3.3,5.6]){
      dashed.push([[x,-5.25,.075],[x+1.06,-5.25,.075]]);
      threshold.push([[x,2.06,.08],[x+.96,2.06,.08]]);
    }
    lines(dashed,'#83e3d7',.65,.90);lines(threshold,'#f3d09a',.74,.94);
    // Broad inlaid paint and individual rim insets retain their true physical
    // widths at the close inspection scale.
    for(let i=0;i<deckPlan.length;i++){
      const a=deckPlan[i],b=deckPlan[(i+1)%deckPlan.length];
      const dot=(t,inside)=>[(a[0]+(b[0]-a[0])*t)*inside,(a[1]+(b[1]-a[1])*t)*inside,.065];
      plane([dot(.15,.915),dot(.42,.915),dot(.42,.899),dot(.15,.899)],i%3===0?'#ead39c':'#8fc2bf');
      if((b[1]-a[1])*p.si-(b[0]-a[0])*p.co>0){
        const side=(t,h)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,h];
        plane([side(.13,-.39),side(.82,-.39),side(.76,-.85),side(.13,-.85)],'#203844','#63818a',.36);
        plane([side(.17,-.53),side(.41,-.53),side(.41,-.67),side(.17,-.67)],i%3===1?'#e7b578':'#9ddcd5');
      }
    }
    const tactile=[];
    for(let i=0;i<6;i++)tactile.push([[-4.1+i*.54,2.48,.08],[-4.03+i*.54,2.96,.08]]);
    lines(tactile,'#dae9de',.65,.85);
    for(const side of [-1,1]){
      const a=[-12.65+side*.62,-6.85+side*.77],b=[-7.25+side*.62,-3.02+side*.77];
      line([[...a,1.40],[...b,1.40]],'#b1ccca',.66);
    }
    // A sheltered lift exit opens directly onto the waiting apron. The sides stay
    // transparent so passengers can be seen leaving the vestibule in a close view.
    const porch=cutBox(-7.74,-.50,-4.71,2.07,.42);
    solid(porch,.05,.28,verge,{roof:'#779a9b'});
    plane([[-7.48,-.22,.29],[-4.91,-.22,.29],[-4.91,-.22,2.73],[-7.48,-.22,2.73]],'#446674','#93b3b4',.47);
    lines([[[-7.47,-.22,.29],[-7.47,-.22,2.8]],[[-7.44,1.72,.29],[-7.44,1.72,2.8]],
      [[-4.98,1.75,.29],[-4.98,1.75,2.8]]],'#bdd1c7',.72);
    solid(porch.map(([x,y])=>[x*.994,y*1.11]),2.67,2.97,material.alloy,{roof:'#819d9c',rim:'#b4cdc3'});
    line([[-7.18,2.26,2.77],[-5.18,2.26,2.77]],'#fbe5a7',.91);
    const vents=[];
    for(const x of [-7.17,-6.84,-6.51,-6.18,-5.85,-5.52])vents.push([[x,.00,3.00],[x,1.12,3.00]]);
    lines(vents,'#547579',.71,.86);
    for(const [x,y] of [[-4.19,4.48],[2.98,3.62]]){
      solid(cutBox(x-.27,y-.22,x+.27,y+.22,.08),.035,.13,material.alloy);
      solid(cutBox(x-.16,y-.15,x+.16,y+.15,.05),.13,1.12,wingColor,{roof:'#a4bab1'});
    }
  }
  // In the SVG view passengers are painted between the deck and the foreground
  // railing. In the orbit mesh the same deck is emitted as real 3D geometry.
  if(!p.orbitMesh){
    const mount=p.element('g',{'data-sdr-skyport-motion':'','pointer-events':'none','aria-hidden':'true'});
    mount._skyport={...port,sections};
  }
  const railIndices=[7,8,9,10],rails=[],posts=[];
  for(const i of railIndices){
    const a=deckPlan[i],b=deckPlan[(i+1)%deckPlan.length];
    const point=(u,h)=>[(a[0]+(b[0]-a[0])*u)*.966,(a[1]+(b[1]-a[1])*u)*.958,h];
    rails.push([point(.07,.96),point(.91,.96)]);
    if(p.detail)posts.push([point(.08,.05),point(.08,.99)],[point(.90,.05),point(.90,.99)]);
  }
  lines(posts,'#829ea1',.59);lines(rails,'#aac1bc',.69,.81);
}

let serial=0;
export function createSdrSkyport(){
  let model,overlay,port,view,covers,deckMask,cabMask,mode='scene',inFrame=false;
  let active=false,still=false,reduced=false,epoch=-2130,last=NaN,freezeAt,dim=1;
  function geometry(cam,occluders){
    view=cam;
    const at=cam.project([port.x,port.y],port.z);
    const radius=62*port.unit*cam.k+5;
    inFrame=at[0]>-radius&&at[0]<cam.w+radius&&at[1]>-radius&&at[1]<cam.h+radius;
    const far=(port.x-port.n.x-port.n.w*.50)*cam.si+(port.y-port.n.y-port.n.h*.515)*cam.co<4*port.unit;
    covers=mode==='orbit'||far?roofCovers(port,cam,occluders||[]):[];
    if(inFrame)model.root.removeAttribute('display');else model.root.setAttribute('display','none');
    last=NaN;
  }
  function render(time){
    if(!model||!port||!inFrame||last===time)return;
    last=time;
    const t=Number.isFinite(freezeAt)?freezeAt:serviceAt(time-epoch);
    const frame=model.draw(t,port,view);
    // The full SVG already clips to the correct storey. During an orbit its static
    // walls move to the depth buffer; finite projected wall panels mask the live SVG.
    maskRoofItem(deckMask,covers,view,port.x,port.y+1.8*port.unit,port.z+.72*port.unit,13*port.unit);
    maskRoofItem(cabMask,covers,view,frame.x,frame.y,frame.z,8.2*port.unit);
  }
  function mount(buildings,cam,options={}){
    active=false;
    const marker=buildings?.querySelector('[data-sdr-skyport-motion]');
    overlay=options.overlay;
    const wasReduced=reduced;reduced=Boolean(options.reducedMotion);
    still=Boolean(options.paused||reduced);
    if(reduced&&!wasReduced)freezeAt=5.65;
    if(!still&&Number.isFinite(freezeAt)){epoch=(options.elapsedMs||0)-freezeAt*1000;freezeAt=undefined;}
    if(!marker?._skyport||!cam){if(model)model.root.remove();inFrame=false;return;}
    port=marker._skyport;
    if(!model){
      model=createRoofService(++serial);
      deckMask=makeRoofMask(model.defs,model.deckGroups,'sdr-deck-cut-'+serial);
      cabMask=makeRoofMask(model.defs,[model.cabGroup],'sdr-taxi-cut-'+serial);
    }
    if(model.root.parentNode!==marker)marker.append(model.root);
    dim=marker.closest('[data-pick-owner]')?.getAttribute('opacity')||'1';
    mode='scene';model.root.removeAttribute('opacity');
    geometry(cam,options.occluders);render(options.elapsedMs||0);active=!still&&inFrame;
  }
  function reproject(cam,occluders,time){
    if(!model||!port||!overlay)return;
    if(model.root.parentNode!==overlay)overlay.append(model.root);
    mode='orbit';model.root.setAttribute('opacity',dim);
    geometry(cam,occluders);render(time);active=!still&&inFrame;
  }
  function inspect(time,hold=false){
    epoch=time-1610;freezeAt=hold?5.65:undefined;last=NaN;render(time);
  }
  return {mount,reproject,inspect,tick(time){if(active)render(time);},get moving(){return active;}};
}
