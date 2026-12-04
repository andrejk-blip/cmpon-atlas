import {hearingForum,dispatchOffice,balanceCourt,roofLantern,courtPaving} from './court-annex.js?v=districts1';
import {drawCityPerson} from './people-geometry.js?v=depth1';
import {cutPlan,material as M,ovalPlan} from '../neoseoul-geometry.js?v=sky1';

const limestone=['#e1d7bc','#b8a993','#948b87','#c1b6a2'];
const granite=['#9c9491','#736b70','#595565','#a9a09a'];
const bronze=['#b89266','#8f6e58','#675448','#cbb28c'];
const night=['#485364','#394455','#28354a','#667783'];
const lamp='#ffc778', sea='#a8ded6', wax='#b75540';
const clamp=v=>Math.max(0,Math.min(1,v));
function pathPoint(keys,t){
  for(let i=1;i<keys.length;i++){
    const [end,to]=keys[i];if(t>end)continue;
    const [start,from]=keys[i-1],s=clamp((t-start)/(end-start)),k=s*s*(3-2*s);
    return from.map((a,j)=>a+(to[j]-a)*k);
  }
  return keys.at(-1)[1];
}
const cycle=ms=>((ms/22000+.055)%1+1)%1;
const post=(p,x,y,z0,z1,r,m)=>p.solid(ovalPlan(x,y,r,r*1.52,8),z0,z1,m);
const sheet=(x,y,z,rx,ry)=>[[x-rx,y-ry,z],[x+rx,y-ry,z],[x+rx,y+ry,z],[x-rx,y+ry,z]];

// A sprite is projected once, then translated along a route in world space. Mesh views retain its real geometry.
function sprite(p,origin,faces,lines,where,tasks,name){
  const t=cycle(p.elapsedMs||0),center=where?where(t):origin;
  const at=(a,v)=>[v[0]+a[0],v[1]+a[1],v[2]+a[2]];
  if(p.orbitMesh){
    for(const [fill,shape] of faces)p.face(shape.map(v=>at(center,v)),fill);
    for(const [ink,width,parts] of lines)p.strokes(parts.map(path=>path.map(v=>at(center,v))),ink,width);
    return;
  }
  const elements=[],xy=v=>p.point(at(origin,v)).map(c=>c.toFixed(2)).join(',');
  for(const [fill,shape] of faces)elements.push(p.element('path',{d:'M'+shape.map(xy).join('L')+'Z',fill,'pointer-events':'none','data-court-part':name}));
  for(const [ink,width,parts] of lines)elements.push(p.element('path',{d:parts.map(path=>'M'+path.map(xy).join('L')).join(''),fill:'none',stroke:ink,'stroke-width':Math.max(.4,p.pen*width),'stroke-linecap':'round','stroke-linejoin':'round','pointer-events':'none','data-court-part':name}));
  if(where){
    const from=p.point(origin),tick=t=>{const to=p.point(where(t)),tr='translate('+(to[0]-from[0]).toFixed(2)+' '+(to[1]-from[1]).toFixed(2)+')';for(const el of elements)el.setAttribute('transform',tr);};
    tasks.push(tick);tick(t);
  }
  return elements;
}
function walker(p,n,origin,jacket,skin,bag,where,tasks,height=7.6){
  const seed=Math.round(origin[0]*701+origin[1]*491);
  function frame(t){
    const at=where(t),before=where(Math.max(0,t-.003)),after=where(Math.min(1,t+.003));
    const dx=(after[0]-before[0])*n.w,dy=(after[1]-before[1])*n.h;
    const moving=Math.abs(dx)+Math.abs(dy)>.006;
    return {at,yaw:moving?Math.atan2(dx,dy):Math.PI-.12,pose:moving?'walk':'carry',phase:t*92+seed};
  }
  const start=where?frame(cycle(p.elapsedMs||0)):null;
  const actor=drawCityPerson(p,n,start?.at||origin,{height,seed,coat:jacket,skin,hairStyle:seed%4?'short':'bun',
    trousers:'#3b4658',accessory:bag?'tablet':where?'bag':'badge',accent:'#d9bc8b',yaw:start?.yaw??(bag?Math.PI-.20:.26),pose:start?.pose||(bag?'carry':'work'),phase:start?.phase||0});
  actor.root?.setAttribute('data-court-part','visitor');
  if(where&&!p.orbitMesh)tasks.push(t=>{const state=frame(t);actor.update(state.at,{yaw:state.yaw,pose:state.pose,phase:state.phase});});
}
function column(p,x,y,eave){
  const r=.021;
  p.box(x-.034,y-.046,x+.034,y+.046,9.1,10.45,granite);
  p.box(x-.029,y-.038,x+.029,y+.038,10.42,11.38,limestone);
  post(p,x,y,11.3,eave-2.1,r,limestone);
  if(p.detail){
    const ribs=[];
    for(let i=0;i<8;i++){
      const a=i/8*2*Math.PI,c=Math.cos(a),s=Math.sin(a);
      if(!p.orbitMesh&&p.si*c+p.co*s<.05)continue;
      ribs.push([[x+c*r,y+s*r*1.52,11.55],[x+c*r,y+s*r*1.52,eave-2.28]]);
    }
    p.strokes(ribs,'#b1a088',.76);
  }
  post(p,x,y,eave-2.15,eave-.98,r*1.28,bronze);
  p.box(x-.035,y-.042,x+.035,y+.042,eave-1.08,eave+.10,limestone);
}
function pediment(p,eave,peak){
  const front=.423,back=.105,l=.123,r=.877,mid=.50;
  // The perimeter fascia supports a pitched roof. Keeping the space under the
  // roof open also lets the software orbit sort the near and far eaves independently.
  for(const yy of [back,front-.025]){
    p.box(.106,yy,.894,yy+.025,eave,eave+1.55,limestone);
    p.box(.118,yy-.005,.882,yy+.032,eave+1.53,eave+2.42,bronze);
  }
  for(const xx of [.106,.870])p.box(xx,back+.025,xx+.024,front-.025,eave,eave+1.6,limestone);
  const y=p.co>=0?front:back,base=eave+2.4;
  if(p.orbitMesh){
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const roof=(u,v)=>[l+(r-l)*u,back+(front-back)*v,base+(peak-base)*(1-Math.abs(2*u-1))];
      p.face([roof(i/6,j/3),roof((i+1)/6,j/3),roof((i+1)/6,(j+1)/3),roof(i/6,(j+1)/3)],i<3?'#4f686e':'#6e8c88');
    }
  }else{
    p.face([[l,front,base],[mid,front,peak],[mid,back,peak],[l,back,base]],'#4f686e','#98aaa1',.8);
    p.face([[mid,front,peak],[r,front,base],[r,back,base],[mid,back,peak]],'#6e8c88','#a1b9ad',.8);
  }
  p.face([[l,y,base],[r,y,base],[mid,y,peak]],'#b49f83','#d6c6a9',.9);
  const forward=p.co>=0?.0015:-.0015, plane=y+forward;
  p.face([[.175,plane,base+.6],[.825,plane,base+.6],[mid,plane,peak-1.70]],'#53676d','#d5ba91',.8);
  const sealZ=base+(peak-base)*.34,rx=.034,rz=(peak-base)*.22;
  const seal=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return [mid+rx*Math.cos(a),plane+forward,sealZ+rz*Math.sin(a)];});
  p.face(seal,'#d7ae6d','#f4e3ba',.66);
  p.line([[mid-.019,plane+2*forward,sealZ],[mid-.005,plane+2*forward,sealZ-rz*.5],[mid+.019,plane+2*forward,sealZ+rz*.42]],'#485960',1.17);
  if(p.detail){
    p.strokes([[[.165,plane,base+.15],[mid,plane,peak-.65],[.836,plane,base+.15]]],'#f4dfb2',1.05);
    const grooves=[];for(let i=0;i<9;i++){const y=back+(front-back)*(i+.5)/9;grooves.push([[l+.006,y,base+.20],[mid,y,peak+.06],[r-.006,y,base+.20]]);}
    p.strokes(grooves,'#95aaa4',.63);
  }
}
function wing(p,x,top){
  const l=x-.077,r=x+.077;
  p.solid(cutPlan(l,.08,r,.592,.10),7.8,top,granite,{bands:p.detail?2:0});
  p.solid(cutPlan(l-.006,.072,r+.006,.602,.1),top,top+1.6,night);
  p.box(l+.025,.124,r-.025,.482,top+1.62,top+3.1,bronze);
  const y=p.co>=0?.594:.078;
  for(const a of [x-.038,x+.013]){
    p.face([[a,y,12],[a+.024,y,12],[a+.024,y,top-3],[a,y,top-3]],'#255364','#80b9b8',.52);
    if(p.detail)p.line([[a+.014,y,14],[a+.014,y,top-4]],'#abddcf',.76);
  }
}
function reviewRoom(p,n,tasks,eave){
  // The recessed council bay is visible through the opening between the centre columns.
  const y=.328;
  p.box(.365,.196,.635,.310,9.52,10.05,bronze);
  for(const x of [.408,.497,.580])walker(p,n,[x,y-.025,10.06],'#636574',x<.45?'#ac755c':'#dcae89',false,null,tasks,7.85);
  p.solid(cutPlan(.360,y-.008,.637,y+.065,.12),10.02,13.3,bronze);
  p.solid(cutPlan(.354,y-.012,.644,y+.071,.10),13.3,13.78,limestone);
  if(p.detail){
    p.face(sheet(.435,y+.027,13.84,.029,.017),'#fff0c9');
    p.face(sheet(.57,y+.027,13.84,.027,.016),'#d0ddd1');
    p.strokes([[[.384,y+.072,12.41],[.616,y+.072,12.41]]],'#6b594b',.85);
    // Clerestory lights pick out the depth of the recess behind the colonnade.
    p.strokes([.345,.406,.591,.650].map(x=>[[x,.316,eave-4.1],[x+.026,.316,eave-4.1]]),sea,.90);
  }
}
function tables(p){
  p.solid(cutPlan(.214,.543,.792,.663,.08),9.2,12.85,night);
  p.solid(cutPlan(.199,.533,.809,.676,.08),12.8,13.55,bronze);
  p.face(sheet(.500,.60,13.58,.22,.038),'#667579');
  p.line([[.23,.674,13.03],[.777,.674,13.03]],'#f6d49c',1.2);
  for(const [x,ink] of [[.274,lamp],[.493,'#f3dbb6'],[.727,sea]]){
    p.line([[x-.036,.658,13.60],[x+.036,.658,13.60]],ink,1.25);
    if(p.detail){
      p.face(sheet(x,.557,13.61,.042,.016),'#afb9ae');
      p.line([[x-.032,.547,13.65],[x+.032,.547,13.65],[x+.032,.566,13.65]],'#d3d3bc',.61);
    }
  }
  if(p.detail===2){
    p.box(.402,.534,.417,.542,13.57,16.3,bronze);
    p.line([[.41,.538,16.3],[.423,.556,17.1],[.445,.561,16.86]],'#dfcfab',1.25);
    p.line([[.439,.562,16.65],[.453,.562,16.65]],lamp,1.15);
  }
}
function forecourt(p){
  const stairs=p.detail?5:3;
  for(let i=0;i<stairs;i++){
    const edge=.885-i*(.168/stairs),z=3.82+(i+1)*5.38/stairs;
    const tread=i===stairs-1?.691:edge-.168/stairs;
    p.box(.120+i*.006,tread,.844-i*.006,edge,3.8,z,limestone);
    if(p.detail)p.line([[.142+i*.006,edge+.001,z-.19],[.822-i*.006,edge+.001,z-.19]],'#ece2c6',.72);
  }
  p.solid(cutPlan(.051,.053,.95,.710,.065),4.12,9.2,granite);
  p.solid(cutPlan(.062,.065,.937,.705,.062),9.18,9.55,limestone);
  p.solid(ovalPlan(.891,.774,.080,.098,12),3.83,6.45,night);
  const ring=ovalPlan(.891,.774,.069,.083,12).map(([x,y])=>[x,y,6.48]);p.line([...ring,ring[0]],sea,1.0);
  if(p.detail){
    p.strokes([[[.857,.774,6.50],[.879,.807,6.50],[.923,.733,6.50]],[[.073,.875,3.93],[.160,.875,3.93]]],sea,1.04);
    p.strokes([.345,.619].map(x=>[[x,.881,5.6],[x,.723,10.5]]),'#a88a6d',.87);
  }
}

// A wheeled postal cart and a flying dispatch carrier use opposite ends of the same exchange counter.
const cartKeys=[[0,[.040,.923,3.92]],[.142,[.204,.891,3.92]],[.28,[.204,.891,3.92]],[.45,[.045,.923,3.92]],[1,[.045,.923,3.92]]];
const flyerKeys=[[0,[.924,.242,25]],[.53,[.937,.340,25]],[.65,[.902,.731,13.5]],[.70,[.891,.774,8.7]],[.87,[.891,.774,8.7]],[.99,[.937,.211,25]],[1,[.924,.242,25]]];
const clerkKeys=[[0,[.188,.889,4.0]],[.155,[.188,.889,4.0]],[.20,[.211,.84,5.86]],[.25,[.232,.766,8.1]],[.31,[.271,.694,9.2]],[.42,[.271,.694,9.2]],[.48,[.227,.775,8.1]],[.62,[.188,.889,4.0]],[1,[.188,.889,4.0]]];
function mailCart(p,tasks){
  const vehicle=t=>pathPoint(cartKeys,t);
  const cart=[['#30394b',[[-.035,-.027,1.2],[.044,-.027,1.2],[.044,.025,1.2],[-.035,.025,1.2]]],
    ['#b98860',[[-.035,.025,1.0],[.044,.025,1.0],[.044,.025,4.1],[-.035,.025,4.1]]],
    ['#deb884',[[-.035,-.027,4.1],[.044,-.027,4.1],[.044,.025,4.1],[-.035,.025,4.1]]],
    ['#658a91',[[.009,-.026,4.0],[.045,-.026,4.0],[.041,.001,5.9],[.014,.001,5.9]]]];
  const lines=[['#33404c',1.80,[[[-.024,.027,.75],[-.014,.027,.75]],[[.021,.027,.75],[.032,.027,.75]]]],['#ecd5a4',.64,[[[-.03,.026,3.15],[.039,.026,3.15]]]]];
  sprite(p,cartKeys[0][1],cart,lines,vehicle,tasks,'mail-cart');
  if(p.detail){
    const wheelLines=[];
    for(const x of [-.025,.028]){
      const loop=Array.from({length:9},(_,i)=>{const a=i*Math.PI/4;return [x+.008*Math.cos(a),.028,1.02+.83*Math.sin(a)];});wheelLines.push(loop);
    }
    sprite(p,cartKeys[0][1],[['#253e52',[[.006,.026,2.4],[.033,.026,2.4],[.033,.026,3.8],[.006,.026,3.8]]]],
      [['#65818b',.92,wheelLines],['#fff0ce',.77,[[[-.033,.005,3.4],[-.033,.019,3.4]]]]],vehicle,tasks,'mail-cart-detail');
  }
}
function dispatchCarrier(p,tasks){
  const flyer=t=>pathPoint(flyerKeys,t);
  const drone=[['#364b59',[[-.032,-.023,1.4],[.034,-.023,1.4],[.034,.025,1.4],[-.032,.025,1.4]]],
    ['#ccaa77',[[-.032,.025,1.4],[.034,.025,1.4],[.034,.025,3.7],[-.032,.025,3.7]]],
    ['#9ec2ba',[[-.032,-.023,3.7],[.034,-.023,3.7],[.034,.025,3.7],[-.032,.025,3.7]]]];
  const rings=[],booms=[];
  for(const dx of [-.045,.045])for(const dy of [-.042,.042]){
    const circle=ovalPlan(dx,dy,.020,.023,8).map(([x,y])=>[x,y,4.25]);rings.push([...circle,circle[0]]);booms.push([[dx*.42,dy*.36,3.55],[dx,dy,4.16]]);
  }
  sprite(p,flyerKeys[0][1],drone,[['#648387',1.10,booms],[sea,.85,rings]],flyer,tasks,'dispatch-carrier');
}
function lifecycle(p,tasks){
  function location(t){
    if(t<.157){const [x,y,z]=pathPoint(cartKeys,t);return [x-.007,y+.002,z+4.18];}
    if(t<.292){const [x,y,z]=pathPoint(clerkKeys,t);return [x+.015,y-.002,z+3.93];}
    if(t>.85){const [x,y,z]=pathPoint(flyerKeys,t);return [x,y,z+3.9];}
    return pathPoint([[.292,[.27,.696,13.13]],[.345,[.274,.607,14.01]],[.42,[.274,.607,14.01]],
      [.50,[.486,.599,14.16]],[.635,[.486,.599,14.16]],[.724,[.713,.60,14.02]],
      [.775,[.734,.628,14.02]],[.85,[.891,.774,12.6]]],t);
  }
  const w=p.detail===2?.029:.028,h=.032,points=[[-w,-h,0],[w*.66,-h,0],[w,-h*.35,0],[w,h,0],[-w,h,0]];
  const paper=sprite(p,location(0),[['#fff1c7',points],['#d7bf94',[[w*.63,-h,.03],[w,-h*.32,.03],[w*.63,-h*.32,.03]]]],
    [['#9c8068',.66,[[[-w*.69,-h*.43,.08],[w*.37,-h*.43,.08]],[[-w*.69,-h*.06,.08],[w*.25,-h*.06,.08]]]]],location,tasks,'dossier');
  const markLine=[[-w*.04,h*.48,.18],[w*.17,h*.74,.18],[w*.66,-h*.13,.18]];
  if(p.orbitMesh){
    const t=cycle(p.elapsedMs||0),position=location(t);
    if(t>=.604)p.line(markLine.map(a=>a.map((v,i)=>v+position[i])),'#087766',1.25);
  }else{
    const mark=sprite(p,location(0),[],[['#087766',1.85,[markLine]]],location,tasks,'approval-mark');
    let stamped,opacity;
    function change(t){
      const sealed=t>=.604;
      if(sealed!==stamped){
        stamped=sealed;for(const e of mark)e.setAttribute('display',sealed?'inline':'none');
        paper[0].setAttribute('fill',sealed?'#ceefcd':'#fff1c7');
      }
      const fade=Math.min(clamp(t/.018),clamp((1-t)/.032)).toFixed(2);
      if(fade!==opacity){for(const e of [...mark,...paper])e.setAttribute('opacity',fade);opacity=fade;}
    }
    tasks.push(change);change(cycle(p.elapsedMs||0));
  }
  const stamp=t=>pathPoint([[0,[.498,.593,18.05]],[.535,[.498,.593,18.05]],[.604,[.498,.593,14.42]],
    [.624,[.498,.593,14.42]],[.67,[.498,.593,18.05]],[1,[.498,.593,18.05]]],t);
  sprite(p,stamp(0),[[wax,sheet(0,0,.2,.018,.023)],['#a3624e',[[-.013,.018,.2],[.013,.018,.2],[.013,.018,1.08],[-.013,.018,1.08]]]],
    [['#765847',1.22,[[[0,0,.90],[0,0,2.25],[.009,0,2.43]]]]],stamp,tasks,'stamp');
}

function mainHall(p,top,n){
  const eave=top*.55,peak=top*.775,tasks=[];
  forecourt(p);
  const layers=[];
  layers.push([.5,.20,()=>{
    p.solid(cutPlan(.168,.065,.834,.315,.10),9.4,eave-1.1,night);
    const y=p.co>=0?.317:.062;
    for(const x of [.30,.50,.70]){
      p.face([[x-.065,y,10.4],[x+.065,y,10.4],[x+.065,y,eave-2.5],[x-.065,y,eave-2.5]],'#356775','#82b0a8',.80);
      if(p.detail)p.strokes([[[x,y,10.5],[x,y,eave-2.5]],[[x-.064,y,eave-8.3],[x+.064,y,eave-8.3]]],'#b4b8a3',.73);
    }
  }]);
  for(const x of [.115,.878])layers.push([x,.32,()=>wing(p,x,eave*.68)]);
  layers.push([.50,.473,()=>{
    const portico=[[.50,.340,()=>reviewRoom(p,n,tasks,eave)]];
    for(const x of [.162,.309,.691,.838])portico.push([x,.410,()=>column(p,x,.410,eave)]);
    if(p.detail===2)for(const x of [.262,.738])portico.push([x,.318,()=>column(p,x,.318,eave)]);
    p.layer(portico);
  }]);
  // The receiving and review staff stand behind a public counter. Documents remain visible on its front shelf.
  for(const [x,coat,skin] of [[.284,'#475d6b','#d3ac88'],[.473,'#6d7172','#b68360'],[.712,'#47646b','#e8be95']])layers.push([x,.492,()=>walker(p,n,[x,.492,9.55],coat,skin,false,null,tasks,7.85)]);
  layers.push([.5,.602,()=>tables(p)]);
  if(p.detail){
    for(const [x,y,z,coat,skin] of [[.395,.708,9.26,'#a3747a','#cb966d'],[.615,.736,8.94,'#826587','#e5bd91'],[.544,.856,5.87,'#558585','#c69776']])layers.push([x,y,()=>walker(p,n,[x,y,z],coat,skin,true,null,tasks)]);
  }
  if(p.detail){
    const visitorPath=[[0,[.72,.906,4.0]],[.16,[.685,.813,6.6]],[.31,[.668,.721,9.3]],[.40,[.661,.693,9.55]],
      [.61,[.661,.693,9.55]],[.77,[.697,.830,6.50]],[.90,[.72,.906,4.0]],[1,[.72,.906,4.0]]];
    layers.push([.682,.765,()=>walker(p,n,visitorPath[0][1],'#8d827b','#b08068',true,t=>pathPoint(visitorPath,t),tasks,7.6)]);
  }
  layers.push([.146,.90,()=>mailCart(p,tasks)],
    [.203,.811,()=>walker(p,n,clerkKeys[0][1],'#d99c67','#deb98d',false,t=>pathPoint(clerkKeys,t),tasks,7.2)],
    [.899,.749,()=>dispatchCarrier(p,tasks)]);
  // Near the entrance, animated paper belongs on top of the counters, clerk and vehicles.
  // From the back the portico must occlude the exchange, preserving the depth of the scene.
  if(p.co<0)layers.push([.50,.699,()=>lifecycle(p,tasks)]);
  p.layer(layers);
  pediment(p,eave,peak);roofLantern(p,top);
  if(p.co>=0)lifecycle(p,tasks);
  if(tasks.length){const tick=ms=>{const t=cycle(ms);for(const update of tasks)update(t);};if(p.animate)p.animate(tick);else tick(p.elapsedMs||0);}
}

// The source building is deeper in the city. Preserve the main hall's plan proportions
// behind the square, so the court's original courier, tabletops and stairs still meet.
function hallPainter(p,extent){
  const point=([x,y,...rest])=>[x,y*extent,...rest];
  const line=path=>path.map(point);
  return {...p,point:q=>p.point(point(q)),
    solid:(plan,...style)=>p.solid(line(plan),...style),
    box:(x0,y0,x1,y1,...style)=>p.box(x0,y0*extent,x1,y1*extent,...style),
    face:(plan,...style)=>p.face(line(plan),...style),
    strokes:(paths,...style)=>p.strokes(paths.map(line),...style),
    line:(path,...style)=>p.line(line(path),...style),
    layer:parts=>p.layer(parts.map(([x,y,draw])=>[x,y*extent,draw]))};
}
export function drawApprovalCourt(p,top,n){
  const extent=.615,inside=hallPainter(p,extent);
  p.floorLevel?.(3.90);
  p.pavement();courtPaving(p);
  const street=[];
  p.layer([[.5,.29,()=>mainHall(inside,top,{...n,h:n.h*extent})],
    [.243,.795,()=>hearingForum(p,n,street)],[.801,.785,()=>dispatchOffice(p,n,street)],
    [.566,.79,()=>balanceCourt(p,n,street)]]);
  if(street.length){
    const show=ms=>{for(const update of street)update(ms);};
    if(p.animate)p.animate(show);else show(p.elapsedMs||0);
  }
}
