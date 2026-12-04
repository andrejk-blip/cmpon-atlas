import {MONITORING_ID,MONITORING_HEIGHT,surveyPad,surveySockets,mountedSurveyRotors,bindSurveyRotor} from './monitor-hub.js?v=life3';

// Model-space inspection sites. These are places for the crew to visit in the city scene.
// They do not enter the component sheet, edge list, inspector bindings or permissions.
const visits=[
  {id:'HVFeYzdVxzm8WvUPpK7o-1',site:[.63,.37,45],height:61},
  {id:'mSq8nM16Zi0HfZogZoU2-1',site:[.64,.76,28],height:56},
  {id:'fBhfaE9uBFu2pBp2ui5f-7',site:[.29,.34,27],height:41}
];
const period=15600, tau=Math.PI*2,ns='http://www.w3.org/2000/svg';
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const fmt=v=>v.toFixed(2);
const dpath=points=>points.length?'M'+points.map(([x,y])=>fmt(x)+','+fmt(y)).join('L'):'';
function svg(parent,tag,attributes={}){
  const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attributes))el.setAttribute(k,v);
  if(parent)parent.append(el);return el;
}
function show(node,visible){
  if(visible){if(node.hasAttribute('display'))node.removeAttribute('display');}
  else if(node.getAttribute('display')!=='none')node.setAttribute('display','none');
}
const world=(n,[x,y,z])=>[n.x+n.w*x/120,n.y+n.h*y/60,z];
const site=(v)=>[v.node.x+v.node.w*v.site[0],v.node.y+v.node.h*v.site[1],v.site[2]];
const screen=(cam,q)=>cam.project(q,q[2]);

function expedition(n,visit){
  const destination=site(visit),pad=world(n,surveyPad);
  const dx=destination[0]-pad[0],dy=destination[1]-pad[1],length=Math.max(1,Math.hypot(dx,dy));
  const dir=[dx/length,dy/length],side=[-dir[1],dir[0]];
  const offset=(point,forward,aside,z)=>[point[0]+dir[0]*forward+side[0]*aside,point[1]+dir[1]*forward+side[1]*aside,z];
  const arms=surveySockets.map((socket,i)=>({start:world(n,socket),end:offset(destination,i?1.7:-1.6,i?4:-3.3,destination[2]+2.1),
    bow:i?-12:15,lift:i?35:49}));
  return {visit,destination,pad,side,dir,arms,landing:offset(destination,-9,8,destination[2]+10)};
}
function armPoint(run,arm,u,time,which){
  const a=arm.start,b=arm.end,arch=Math.sin(Math.PI*u),s=ease(u),fine=Math.sin(6.6*u-time/1100+which)*1.5*arch;
  // The joint chain bends upwards at both terminals, then sags between its shoulders.
  const sideways=(arm.bow+fine)*Math.sin(tau*u)*arch;
  const lift=arm.lift*arch-10*arch**4+fine;
  return [mix(a[0],b[0],s)+run.side[0]*sideways,mix(a[1],b[1],s)+run.side[1]*sideways,mix(a[2],b[2],s)+lift];
}
function skiffPose(run,t,time){
  const outbound=t<.51,travel=outbound?ease((t-.085)/.325):1-ease((t-.67)/.255);
  const airborne=ease((t-.07)/.085)*(1-ease((t-.883)/.07));
  const a=run.pad,b=run.landing,arch=Math.sin(travel*Math.PI),lateral=arch*(outbound?-16:9);
  const pos=[mix(a[0],b[0],travel)+run.side[0]*lateral,mix(a[1],b[1],travel)+run.side[1]*lateral,
    mix(a[2]+1.6,b[2],travel)+arch*37+airborne*(1.9+.38*Math.sin(time/460))];
  // At the survey point the crew turn gently before returning to their home pad.
  const yaw=Math.atan2(run.dir[1],run.dir[0])+Math.PI*ease((t-.56)/.15)+Math.PI*ease((t-.925)/.065);
  return {pos,yaw,roll:arch*(outbound?-.075:.055),step:ease((t-.405)/.058)*(1-ease((t-.61)/.058))};
}
function armReach(t,i){
  return ease((t-(i?.135:.065))/(i?.25:.30))*(1-ease((t-(i?.635:.69))/(i?.235:.225)));
}
function stage(t){return t<.08?'dock':t<.405?'outbound':t<.655?'inspection':t<.935?'recall':'dock';}

function newArm(host,i){
  const root=svg(host,'g',{'data-survey-manipulator':i+1});
  const band=(fill,stroke,width)=>svg(root,'path',{fill,stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});
  return {root,body:band('#263f49','#142a35',.57),shell:band(i?'#6a9698':'#7d9396','none',0),
    rib:band('none','#d2d7bf',.7),coupling:band('none',i?'#86dccd':'#e5ad67',1),
    claw:band('none','#d8ddd0',1.2),lens:svg(root,'circle',{fill:'#aaffdf',stroke:'#39656a'})};
}
function obscured(p,xy,cam,covers){
  const depth=p[0]*cam.si+p[1]*cam.co;
  for(const item of covers){
    const b=item.box;if(item.depth<=depth+2.5||xy[0]<=b[0]||xy[0]>=b[2]||xy[1]<=b[1]||xy[1]>=b[3])continue;
    if(!item.hull)return true;
    let inside=false;const hull=item.hull;
    for(let i=0,j=hull.length-1;i<hull.length;j=i++){
      const a=hull[i],v=hull[j];if((a[1]>xy[1])!==(v[1]>xy[1])&&xy[0]<(v[0]-a[0])*(xy[1]-a[1])/(v[1]-a[1])+a[0])inside=!inside;
    }
    if(inside)return true;
  }return false;
}
function drawArm(model,run,i,t,time,cam,covers){
  const reach=armReach(t,i),visible=reach>.022;show(model.root,visible);if(!visible)return;
  const arm=run.arms[i],dist=Math.hypot(arm.end[0]-arm.start[0],arm.end[1]-arm.start[1]);
  const count=clamp(Math.ceil((dist+52)*reach/5.6),3,38),parts=[];
  for(let j=0;j<=count;j++){
    const u=j/count*reach,w=armPoint(run,arm,u,time,i),p=screen(cam,w);
    parts.push({u,w,p,show:!obscured(w,p,cam,covers)});
  }
  const ribbon=[],shine=[],ribs=[],couplings=[];
  let outer=[],inner=[],shellOuter=[],shellInner=[];
  function flush(){
    if(outer.length>1){ribbon.push(dpath(outer.concat(inner.reverse()))+'Z');shine.push(dpath(shellOuter.concat(shellInner.reverse()))+'Z');}
    outer=[];inner=[];shellOuter=[];shellInner=[];
  }
  const k=clamp(cam.k,.38,9);let nx=0,ny=1,tx=1,ty=0;
  for(let j=0;j<=count;j++){
    const a=parts[Math.max(0,j-1)].p,b=parts[Math.min(count,j+1)].p,item=parts[j];
    const len=Math.max(.005,Math.hypot(b[0]-a[0],b[1]-a[1]));tx=(b[0]-a[0])/len;ty=(b[1]-a[1])/len;nx=-ty;ny=tx;
    const radius=(i?1.58:2.05)*(1-item.u*.50)*k+.16;
    const v=f=>[item.p[0]+nx*radius*f,item.p[1]+ny*radius*f];
    if(!item.show){flush();continue;}
    outer.push(v(1));inner.push(v(-1));shellOuter.push(v(.70));shellInner.push(v(-.53));
    if(j&&j<count)(j%4===0?couplings:ribs).push(dpath([v(-.96),v(.96)]));
  }
  flush();model.body.setAttribute('d',ribbon.join(''));model.shell.setAttribute('d',shine.join(''));
  model.rib.setAttribute('d',ribs.join(''));model.coupling.setAttribute('d',couplings.join(''));
  model.rib.setAttribute('stroke-width',fmt(Math.max(.45,k*.62)));model.coupling.setAttribute('stroke-width',fmt(Math.max(.60,k*1.08)));
  const last=parts[count];show(model.claw,last.show);show(model.lens,last.show);
  if(last.show){
    const f=(along,side)=>[last.p[0]+(along*tx+side*nx)*k,last.p[1]+(along*ty+side*ny)*k];
    model.claw.setAttribute('d',[-1,1].map(s=>dpath([f(-1,.50*s),f(1.50,1.7*s),f(3.55,1.30*s)])).join(''));
    model.claw.setAttribute('stroke-width',fmt(Math.max(.65,k*.9)));
    const lens=f(1.4,0);model.lens.setAttribute('cx',fmt(lens[0]));model.lens.setAttribute('cy',fmt(lens[1]));
    model.lens.setAttribute('r',fmt(Math.max(.49,k*1.00)));model.lens.setAttribute('stroke-width',fmt(Math.max(.28,k*.27)));
  }
}

function fieldResearcher(root,lead){
  const g=svg(root,'g',{'data-survey-researcher':lead?'lead':'pilot','stroke-linejoin':'round','stroke-linecap':'round'});
  const path=(d,fill,stroke,width)=>svg(g,'path',{d,fill,stroke,'stroke-width':width});
  // Oversuit and a small high-visibility helmet, radio backpack, two boots and a handheld meter.
  const fabric=lead?'#dddcc7':'#be825e',trim=lead?'#d18a4d':'#dec7a0';
  path('M-1.10 -2.95L-1.95 -3.1L-2.27 -2.55L-2.18 -.66L-1.19 -.46Z','#54727c','#2e4552',.24);
  path('M-1.94 -2.87L-2.12 -4.01','none',trim,.19);
  path('M-.74 -.48L-1.04 .33L-1.50 .38M.46 -.52L.83 .37L1.33 .36','none','#203946',.58);
  path('M-.89 -2.91Q-.11 -3.24 .68 -2.77L1.09 -1.02L.63 -.37L-.94 -.42L-1.32 -1.32Z',fabric,'#263f4c',.23);
  path('M-.91 -2.51L.41 -1.14M-.98 -.95L.68 -.93','none','#637b7c',.27);
  path('M.56 -2.49L1.15 -1.75L1.80 -2.06','none',trim,.50);
  path('M1.51 -2.30L2.22 -2.49L2.35 -1.98L1.70 -1.81Z','#8ee8d7','#354b55',.16);
  path('M-1.27 -3.31Q-1.39 -4.36 -.45 -4.79Q.45 -5.21 1.03 -4.47L1.24 -3.74L.82 -3.15Q-.30 -2.71 -1.27 -3.31Z',enamel,'#354b55',.28);
  path('M-.72 -4.01Q.21 -4.42 1.03 -4.21L1.12 -3.72Q.21 -3.35 -.56 -3.55Z','#397381','#375562',.16);
  path('M.19 -4.08L.77 -4.11','none','#b4ffed',.18);
  return g;
}
const enamel='#ebdfbc';
function makeSkiff(host){
  const root=svg(host,'g',{'data-survey-vehicle':'research-skiff'}),hull=svg(root,'g'),ramp=svg(root,'path',{fill:'#7f9a98',stroke:'#c7c9a9','stroke-linejoin':'round'});
  const items=[];
  function part(v,fill,stroke='#3e5257',width=.28){items.push({v,fill,stroke,width,shape:svg(hull,'path',{fill:fill||'none',stroke,'stroke-linejoin':'round','stroke-linecap':'round'})});}
  function prism(outline,bottom,top,colors){
    const high=outline.map(([x,y])=>[x,y,top]),low=outline.map(([x,y])=>[x,y,bottom]);
    for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;part([low[i],low[j],high[j],high[i]],colors[1+(i%2)]);}
    part(high,colors[0]);
  }
  for(const s of [-1,1]){
    const runner=[[-4.7,2.52*s],[-3.9,3.8*s],[3.3,3.8*s],[4.3,2.7*s]];
    prism(runner,-.85,.38,['#74959b','#32606b','#415763']);
    part([[-3.6,3.82*s,-.2],[2.65,3.82*s,-.2]],null,'#9bffe6',.43);
  }
  prism([[-5.14,-1.7],[-4.1,-2.7],[2.6,-2.45],[5.60,-.79],[5.77,.57],[2.71,2.42],[-4.1,2.63],[-5.14,1.7]],.23,1.93,['#acb8a8','#bd7848','#684728']);
  part([[1.59,-1.8,1.98],[3.35,-1.24,2.68],[4.46,-.42,2.56],[4.27,1.03,2.3],[1.92,1.66,1.98]],'#75afa9','#dbd9bc',.29);
  prism([[-4.55,-1.56],[-3.04,-1.56],[-3.04,1.42],[-4.55,1.42]],1.95,3.2,['#576c76','#374c5b','#5b7076']);
  part([[-3.99,-1.60,3.23],[-3.88,-1.60,5.94]],null,'#b3c2b9',.27);
  for(const s of [-1,1])part([[-3.45,2.24*s,1.99],[-2.95,2.24*s,2.77],[.36,2.23*s,2.77],[1.34,2.04*s,2.02]],null,enamel,.30);
  const pilot=fieldResearcher(root,false),lead=fieldResearcher(root,true);
  return {root,items,hull,ramp,pilot,lead,order:''};
}
function drawSkiff(model,pose,cam,covers){
  const center=screen(cam,pose.pos),visible=center[0]>-45&&center[1]>-45&&center[0]<cam.w+45&&center[1]<cam.h+45&&!obscured(pose.pos,center,cam,covers);
  show(model.root,visible);if(!visible)return;
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),cr=Math.cos(pose.roll),sr=Math.sin(pose.roll);
  const k=clamp(cam.k,.59,12),vf=c*cam.si+s*cam.co,vs=-s*cam.si+c*cam.co;
  const point=([x,y,z])=>{
    const yy=y*cr-z*sr,zz=z*cr+y*sr;
    return [center[0]+k*(x*(c*cam.co-s*cam.si)+yy*(-s*cam.co-c*cam.si)),center[1]+k*((x*vf+yy*vs)*cam.sy-zz*cam.sz)];
  };
  const ordered=model.items.map((item,i)=>[i,item.v.reduce((sum,[x,y,z])=>sum+(x*vf+y*vs)*cam.sz+z*cam.sy,0)/item.v.length]).sort((a,b)=>a[1]-b[1]);
  const key=ordered.map(([i])=>i).join('.');
  if(key!==model.order){for(const [i] of ordered)model.hull.append(model.items[i].shape);model.order=key;}
  for(const item of model.items){item.shape.setAttribute('d',dpath(item.v.map(point))+(item.fill?'Z':''));item.shape.setAttribute('stroke-width',fmt(Math.max(.23,k*item.width)));}
  const step=pose.step,rampEnd=1.95+4.4*step;
  show(model.ramp,step>.035);
  if(step>.035){model.ramp.setAttribute('d',dpath([[.9,1.9,1.89],[2.55,1.9,1.89],[2.55,rampEnd,1.53],[.9,rampEnd,1.53]].map(point))+'Z');model.ramp.setAttribute('stroke-width',fmt(k*.24));}
  for(const [g,x,y,z] of [[model.pilot,-1.8,-.81,2.55],[model.lead,.87+step*.67,.85+step*4.05,2.45-step*.36]]){
    const q=point([x,y,z]),facing=c*cam.co-s*cam.si>=0?1:-1;
    g.setAttribute('transform','translate('+fmt(q[0])+' '+fmt(q[1])+') scale('+fmt(k*facing)+' '+fmt(k)+')');
  }
}
function newScan(host){
  const root=svg(host,'g',{'data-survey-contact':'optics'});
  const field=svg(root,'path',{fill:'#6be8d6','fill-opacity':'.12',stroke:'none'});
  const ring=svg(root,'path',{fill:'none',stroke:'#a4f5d6','stroke-linecap':'round'});
  const streak=svg(root,'path',{fill:'none',stroke:'#e9cf93','stroke-linecap':'round'});
  return {root,field,ring,streak};
}
function drawScan(scan,run,t,time,cam){
  const amount=ease((t-.382)/.055)*(1-ease((t-.62)/.055));show(scan.root,amount>.035);if(amount<=.035)return;
  const dest=run.destination,radius=3.0+2.6*amount,at=a=>screen(cam,[dest[0]+radius*Math.cos(a),dest[1]+radius*Math.sin(a),dest[2]+.3]);
  const arc=[];for(let i=0;i<=18;i++)arc.push(at(tau*i/18));
  const phase=time/520,tip=screen(cam,[dest[0]+run.dir[0]*2,dest[1]+run.dir[1]*2,dest[2]+4.2]);
  scan.field.setAttribute('d',dpath([tip,...arc])+'Z');scan.ring.setAttribute('d',dpath(arc));
  scan.streak.setAttribute('d',dpath([at(phase),screen(cam,dest),at(phase+2.4)]));
  scan.root.setAttribute('opacity',fmt(amount*.90));scan.ring.setAttribute('stroke-width',fmt(clamp(cam.k*.64,.48,5)));
  scan.streak.setAttribute('stroke-width',fmt(clamp(cam.k*.57,.4,4)));
}

function framePoints(n,run){
  const pts=[];
  function parcel(node){for(const x of [node.x,node.x+node.w])for(const y of [node.y,node.y+node.h])pts.push([x,y,4]);}
  parcel(n);pts.push(world(n,[42,15,MONITORING_HEIGHT]),world(n,[55,25,64]),world(n,[97,13,48]));
  if(run){
    const v=run.visit;parcel(v.node);pts.push([v.node.x+v.node.w*.48,v.node.y+v.node.h*.47,v.height]);
    for(let i=0;i<=18;i++){
      const u=i/18;
      for(const [which,arm] of run.arms.entries())pts.push(armPoint(run,arm,u,0,which));
      for(const phase of [.085+.325*u,.67+.255*u]){
        const p=skiffPose(run,phase,0).pos;pts.push([p[0],p[1],p[2]+6.5]);
      }
    }
  }return pts;
}
function onScreen(cam,points){
  let left=true,right=true,above=true,below=true;const margin=14+cam.k*13;
  for(const q of points){const [x,y]=screen(cam,q);left&&=x< -margin;right&&=x>cam.w+margin;above&&=y< -margin;below&&=y>cam.h+margin;
    if(!left&&!right&&!above&&!below)return true;}
  return false;
}
function projectionFrame(cam,points){
  const {co,si,sy,sz}=cam;let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const [x,y,z] of points){const sx=x*co-y*si,screenY=(x*si+y*co)*sy-z*sz;
    left=Math.min(left,sx);right=Math.max(right,sx);top=Math.min(top,screenY);bottom=Math.max(bottom,screenY);}
  const w=Math.max(92,(right-left+12)*1.12),h=Math.max(60,(bottom-top+12)*1.15);
  const u=(right+left)*.5,v=(top+bottom)*.5/sy;
  return {x:u*co+v*si-w*.5,y:-u*si+v*co-h*.5,w,h,projected:true};
}
function punctualCover(cam,n,x0,y0,x1,y1,z0,z1){
  const xx=[],yy=[];
  for(const x of [x0,x1])for(const y of [y0,y1])for(const z of [z0,z1]){const q=screen(cam,world(n,[x,y,z]));xx.push(q[0]);yy.push(q[1]);}
  const center=world(n,[(x0+x1)/2,(y0+y1)/2,0]);
  return {depth:center[0]*cam.si+center[1]*cam.co,box:[Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy)]};
}
function routeCovers(cam,n,run,covers){
  const target=run.visit.node,depth=(target.x+target.w*.5)*cam.si+(target.y+target.h*.5)*cam.co;
  const corners=[screen(cam,world(n,[0,0,0])),screen(cam,world(n,[120,60,75])),screen(cam,run.landing),screen(cam,run.destination)];
  const x=corners.map(v=>v[0]),y=corners.map(v=>v[1]),m=94*cam.k;
  const box=[Math.min(...x)-m,Math.min(...y)-m,Math.max(...x)+m,Math.max(...y)+m];
  const relevant=covers.filter(o=>o.box&&o.kind!=='observation-hub'&&Math.abs(o.depth-depth)>1.4&&o.box[0]<box[2]&&o.box[2]>box[0]&&o.box[1]<box[3]&&o.box[3]>box[1]);
  // Small actual structures on the hub may mask equipment passing behind them. Its
  // full occurrence bounds would incorrectly hide a crew standing on the open pad.
  relevant.push(punctualCover(cam,n,35,11,77,39,5.25,24.5),punctualCover(cam,n,47,19,62,31,34,52));
  return relevant;
}

export function createMonitoringActivity(sheet){
  const n=sheet.main&&!sheet.oct&&sheet.byId.get(MONITORING_ID);if(!n)return null;
  const runs=visits.map(spec=>({...spec,node:sheet.byId.get(spec.id)})).filter(spec=>spec.node&&!spec.node.caption).map(v=>expedition(n,v));
  const frames=runs.map(run=>framePoints(n,run)),home=framePoints(n,null);
  let shell,arms,crew,scan,rotorLayer,orbitRotor,settledRotors=[],view,covers=[],relevant=[],coverIndex=-1;
  let epoch=-1850,firstTarget=0,commands=0,paused=false,reduced=false,quiet=false,orbit=false,visible=false,last=NaN,lastRotor=NaN;
  function phase(time){
    const elapsed=Math.max(0,time-epoch);return {i:runs.length?(firstTarget+Math.floor(elapsed/period))%runs.length:0,t:(elapsed%period)/period};
  }
  function render(time){
    if(!view||!shell||!visible||quiet||time===last)return;
    if(!orbit&&view.k<.45&&time>last&&time-last<34)return;
    last=time;
    // The small lidar needs few attribute writes. The airborne objects use the full scene clock.
    if(orbit||!Number.isFinite(lastRotor)||Math.abs(time-lastRotor)>48){
      if(orbit)orbitRotor(time,local=>screen(view,world(n,local)));
      else for(const paint of settledRotors)paint(time);
      lastRotor=time;
    }
    if(!runs.length)return;
    const {i,t}=phase(time),run=runs[i];
    if(coverIndex!==i){relevant=routeCovers(view,n,run,covers);coverIndex=i;shell.setAttribute('data-survey-target',run.visit.id);}
    const stageNow=stage(t);if(shell.getAttribute('data-survey-stage')!==stageNow)shell.setAttribute('data-survey-stage',stageNow);
    drawScan(scan,run,t,time,view);drawArm(arms[0],run,0,t,time,view,relevant);drawArm(arms[1],run,1,t,time,view,relevant);
    drawSkiff(crew,skiffPose(run,t,time),view,relevant);
  }
  function projectView(cam,occluders,time,liveOrbit){
    view=cam;covers=occluders||[];coverIndex=-1;orbit=liveOrbit;
    visible=onScreen(cam,home)||frames.some(points=>onScreen(cam,points));
    show(shell,visible&&!quiet);show(rotorLayer,liveOrbit&&visible&&!quiet);
    last=NaN;lastRotor=NaN;render(time);
  }
  function mount(host,buildings,cam,options={}){
    if(!host||!cam){visible=false;return;}
    if(!shell){
      shell=svg(null,'g',{'data-city-scenery':'monitoring-expeditions','pointer-events':'none','aria-hidden':'true'});
      rotorLayer=svg(shell,'g',{'data-survey-orbit-equipment':''});orbitRotor=bindSurveyRotor(rotorLayer);
      scan=newScan(shell);arms=[newArm(shell,0),newArm(shell,1)];crew=makeSkiff(shell);
      if(!runs.length){show(scan.root,false);for(const arm of arms)show(arm.root,false);show(crew.root,false);}
    }
    if(shell.parentNode!==host)host.append(shell);
    settledRotors=mountedSurveyRotors(buildings);paused=!!options.paused;reduced=!!options.reducedMotion;quiet=!!(options.flowSelected||options.filtered);
    projectView(cam,options.occluders,options.elapsedMs||0,false);
  }
  return {mount,
    tick(time){if(!paused&&!reduced)render(time);},
    reproject(cam,occluders,time){if(shell&&cam)projectView(cam,occluders,time,true);},
    activate(time=0){
      if(!runs.length)return null;
      const current=phase(time);firstTarget=commands?(current.i+1)%runs.length:0;
      commands++;epoch=time-period*((paused||reduced) ? .49 : .18);
      last=NaN;coverIndex=-1;render(time);return runs[firstTarget].visit.node.label;
    },
    focusRect(cam,time=0){return cam?projectionFrame(cam,frames[phase(time).i]||home):null;},
    get moving(){return visible&&!quiet&&!paused&&!reduced;}
  };
}
