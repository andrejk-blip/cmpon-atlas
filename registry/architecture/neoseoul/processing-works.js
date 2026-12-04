import {material as M, cutPlan, ovalPlan} from '../neoseoul-geometry.js?v=sky1';

// The assembly yard is open to the street. Each line uses one circulating set of carriers.
const finishes={
  process:{signal:'#ffb059',metal:'#485d6c',box:'#e5af78',side:'#9d6243'},
  gate:{signal:'#c6a9ff',metal:'#4d546e',box:'#a7bccf',side:'#64748e'},
  intake:{signal:'#69efce',metal:'#406570',box:'#a2d4c6',side:'#5d978f'},
  ocr:{signal:'#87d7ff',metal:'#496778',box:'#fff0cc',side:'#b0a896'}
};
function variant(n){
  const name=n.label||'';
  if(n.model==='ocr'||/OCR|распозн/i.test(name))return 'ocr';
  if(n.model==='gate'||/СДР/.test(name))return 'gate';
  if(n.model==='intake'||/контур обработки/i.test(name))return 'intake';
  return 'process';
}
const fmt=v=>v.toFixed(2);
const coords=pts=>pts.map(q=>q.map(fmt).join(',')).join(' ');

function machineHall(p,top,f){
  const eave=top*.38,crest=top*.63;
  const wall=['#73838a',f.metal,'#233c4c','#82949d'];
  p.box(.065,.11,.73,.49,3.8,eave,wall);
  for(let i=0;i<3;i++){
    const left=.065+i*.222,right=left+.22;
    p.face([[left,.11,eave],[right,.11,crest],[right,.49,crest],[left,.49,eave]],i===1?'#779197':'#607b84','#9ab6b8',.8);
    p.face([[right,.11,eave],[right,.49,eave],[right,.49,crest],[right,.11,crest]],'#284854','#66838e',.7,true);
    p.face([[right,.49,eave],[left,.49,eave],[right,.49,crest]],'#3f5b69','#82969c',.68,true);
    p.face([[left,.11,eave],[right,.11,eave],[right,.11,crest]],'#344f61','#768992',.68,true);
    const glazing=[[right,.15,eave+1.5],[right,.45,eave+1.5],[right,.45,crest-1.6],[right,.15,crest-1.6]];
    if(p.detail)p.face(glazing,'#87d2cd','#b9e2d9',.48,true);
    if(p.detail===2){
      const seams=[.18,.27,.36,.44].map(y=>[[left+.012,y,eave+.9],[right-.01,y,crest-.25]]);
      p.strokes(seams,'#9badaf',.70);
    }
  }
  if(p.detail){
    const front=p.co>0?.491:.109,bottom=eave*.52;
    const mullions=[];
    for(let i=0;i<6;i++){
      const x=.096+i*.101;
      p.face([[x,front,bottom],[x+.075,front,bottom],[x+.075,front,eave-2.0],[x,front,eave-2.0]],i%3===0?'#f9d99d':'#7da9ab','#213743',.7);
      mullions.push([[x+.0375,front,bottom],[x+.0375,front,eave-2.0]]);
    }
    p.strokes(mullions,'#344f58',.72);
    p.line([[.085,front,eave-.65],[.72,front,eave-.65]],f.signal,1.15);
  }
}
function chimney(p,x,y,h,f){
  const ring=(rx,ry)=>ovalPlan(x,y,rx,ry,8);
  p.solid(ring(.042,.065),4.6,h*.58,M.steel);
  p.solid(ring(.029,.049),h*.58,h,M.ceramic,{roof:'#273946'});
  p.solid(ring(.032,.052),h*.79,h*.86,M.copper,{roof:f.signal});
  p.solid(ring(.031,.051),h-.9,h,M.steel,{roof:'#162a36'});
  if(p.detail===2){
    const side=p.co>0?.049:-.049;
    const ladder=[[[x-.008,y+side,h*.60],[x-.008,y+side,h*.99]],[[x+.008,y+side,h*.60],[x+.008,y+side,h*.99]]];
    for(let i=0;i<6;i++){
      const z=h*(.62+i*.064);ladder.push([[x-.008,y+side,z],[x+.008,y+side,z]]);
    }
    p.strokes(ladder,'#d7cdb5',.64);
  }
}
function coolingVapour(p,x,y,z){
  if(p.orbitMesh||p.detail!==2)return;
  const mist=p.element('path',{fill:'none',stroke:'#c2e9ea','stroke-width':Math.min(7,Math.max(1.3,p.k*1.35)),
    'stroke-opacity':.25,'stroke-linecap':'round','pointer-events':'none'});
  const at=(u,v,h)=>p.point([u,v,h]).map(fmt).join(',');
  const origin=at(x,y,z),tip=at(x+.11,y-.016,z+12);
  p.animate(ms=>{
    const bend=Math.sin(ms/1400)*.023;
    const shoulder=at(x-.019+bend,y,z+6),curl=at(x+.084+bend,y-.013,z+7);
    mist.setAttribute('d',`M${origin} Q${shoulder} ${curl} T${tip}`);
    mist.setAttribute('stroke-opacity',fmt(.22+.07*Math.sin(ms/1400+.5)));
  });
}
function gantry(p,x,f){
  const h=14.9,posts=[.64,.865];
  for(const y of posts)p.box(x-.015,y-.013,x+.015,y+.013,3.9,h,M.steel);
  p.box(x-.021,.62,x+.021,.883,h-1.6,h,M.copper,{roof:f.signal});
  const lamp=p.circle([x,.88,h+.4],Math.max(.75,Math.min(3.2,p.k*.9)),'#ffdf96');
  lamp.setAttribute('data-neo-lamp','factory');
  if(p.detail===2)p.line([[x,.66,h-1.9],[x,.838,h-1.9]],'#bff7ec',1.25);
}
function conveyorBed(p,f){
  for(const x of [.14,.43,.70,.87])p.box(x-.012,.692,x+.012,.82,3.8,7.3,M.zinc);
  p.box(.062,.666,.936,.847,7,9.3,['#344851',f.metal,'#192e3c','#728794']);
  p.face([[.073,.682,9.48],[.921,.682,9.48],[.921,.831,9.48],[.073,.831,9.48]],'#1b2d38');
  const rollers=[];
  const count=p.detail===2?27:p.detail===1?17:8;
  for(let i=0;i<count;i++){
    const x=.08+i*.834/(count-1);rollers.push([[x,.688,9.57],[x,.824,9.57]]);
  }
  p.strokes(rollers,'#7d9296',p.detail===2?.75:.62);
  for(const y of [.677,.838])p.line([[.066,y,9.62],[.933,y,9.62]],'#bbcbcb',.97);
  const near=p.co>0?.848:.665;
  const arrows=[.21,.48,.75].map(x=>[[x,near,7.55],[x+.018,near,8.2],[x,near,8.85]]);
  p.strokes(arrows,f.signal,1.24);
}

// The carriers translate along one projected axis: their face geometry never needs rebuilding.
function carrier(p,kind,f,offset,cycle){
  const front=p.co>0?.807:.708,right=p.si>=0?.123:.062;
  const base=9.7,h=kind==='ocr'?11.7:14.1;
  const top=[[.062,.708,h],[.123,.708,h],[.123,.807,h],[.062,.807,h]];
  const faces=[
    [[ [.062,front,base],[.123,front,base],[.123,front,h],[.062,front,h] ],f.side],
    [[ [right,.708,base],[right,.807,base],[right,.807,h],[right,.708,h] ],'#63777a'],
    [top,f.box]
  ];
  const band=kind==='gate'?'#62788f':kind==='ocr'?'#bbb69f':'#e7d4a0';
  faces.push([[[.092,.708,h+.03],[.101,.708,h+.03],[.101,.807,h+.03],[.092,.807,h+.03]],band]);
  if(p.orbitMesh){
    const x=((offset+(p.elapsedMs||0)/cycle)%1)*.79;
    for(const [poly,fill] of faces)p.face(poly.map(([u,v,z])=>[u+x,v,z]),fill);
    return;
  }
  const load=p.element('g',{'pointer-events':'none','data-production-load':kind});
  for(const [poly,fill] of faces)load.append(p.element('polygon',{points:coords(poly.map(p.point)),fill}));
  const start=p.point([0,0,base]),end=p.point([.79,0,base]);
  p.animate(ms=>{
    const t=(offset+ms/cycle)%1;
    const transform=`translate(${fmt((end[0]-start[0])*t)} ${fmt((end[1]-start[1])*t)})`;
    load.setAttribute('transform',transform);
  });
}
function manipulator(p,x,y,offset,accent){
  const near=y>.75?-1:1;
  p.solid(ovalPlan(x,y,.031,.040,8),3.8,6.2,M.zinc);
  p.box(x-.015,y-.022,x+.015,y+.022,6.2,9.2,M.copper);
  const shoulder=[x,y,9.1],scale=Math.min(1.48,Math.max(.4,p.k));
  const pose=ms=>{
    const t=ms/1250+offset,angle=Math.sin(t),reach=(1+Math.cos(t))/2;
    const elbow=[x+.032*angle,y-.018*near,15.2+reach*1.6];
    const wrist=[x+.064*angle,y+near*(.059+.077*reach),14.7+2.7*(1-reach)];
    const gap=.007+.010*(1-reach),tip=wrist[2]-1.7;
    const claw=[[[wrist[0]-gap,wrist[1],tip-.8],[wrist[0]-gap,wrist[1],tip],[wrist[0],wrist[1],wrist[2]],
      [wrist[0]+gap,wrist[1],tip],[wrist[0]+gap,wrist[1],tip-.8]]];
    return {link:[shoulder,elbow,wrist],claw};
  };
  if(p.orbitMesh){
    const {link,claw}=pose(p.elapsedMs||0);
    p.line(link,'#de9c64',1.9);p.strokes(claw,'#ddeadf',1);
    p.circle(link[1],1.2,'#b3cbd1');return;
  }
  const width=Math.max(1.05,Math.min(7.5,p.k*1.71+.28));
  const line=(color,w)=>p.element('polyline',{fill:'none',stroke:color,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round','pointer-events':'none'});
  const outline=line('#192d38',width+scale*1.05),arm=line(accent,width),claw=line('#c8d8d1',scale*.91);
  const joint=p.element('circle',{r:width*.56,fill:'#c8ddda',stroke:'#263b4a','stroke-width':scale*.43,'pointer-events':'none','data-production-joint':'elbow'});
  const pivot=p.element('circle',{r:width*.30,fill:'#263b4a','pointer-events':'none'});
  p.animate(ms=>{
    const state=pose(ms),points=state.link.map(p.point),hull=coords(points);
    outline.setAttribute('points',hull);arm.setAttribute('points',hull);claw.setAttribute('points',coords(state.claw[0].map(p.point)));
    for(const circle of [joint,pivot]){circle.setAttribute('cx',fmt(points[1][0]));circle.setAttribute('cy',fmt(points[1][1]));}
  });
}

export function drawProcessingWorks(p,top,n){
  const kind=variant(n),f=finishes[kind];
  p.pavement();
  p.box(.039,.071,.962,.935,3.8,4.1,M.zinc,{roof:'#354957'});
  if(p.detail===2){
    const hazard=[];
    for(let i=0;i<8;i++){
      const x=.14+i*.10;hazard.push([[x,.902,4.2],[x+.024,.881,4.2]]);
    }
    p.strokes(hazard,'#d7ad64',1.14);
  }
  const scene=[
    [.412,.30,()=>machineHall(p,top,f)],
    [.83,.25,()=>{
      p.box(.75,.11,.954,.46,4.1,7.0,M.steel);
      p.layer([[.808,.20,()=>chimney(p,.808,.20,top,f)],[.899,.356,()=>{chimney(p,.899,.356,top*.71,f);coolingVapour(p,.899,.356,top*.71+.5);}]]);
    }],
    [.50,.75,()=>{
      conveyorBed(p,f);
      const cells=[[.13,.753,()=>gantry(p,.13,f)],[.864,.753,()=>gantry(p,.864,f)]];
      const cycle=kind==='ocr'?6100:7900;
      cells.push([.52,.756,()=>{for(const t of [.09,.42,.75])carrier(p,kind,f,t,cycle);}]);
      if(p.detail>0)cells.push([.37,.59,()=>manipulator(p,.37,.59,.9,'#ed9357')]);
      if(p.detail===2)cells.push([.66,.917,()=>manipulator(p,.66,.917,3.6,'#f1bc72')]);
      p.layer(cells);
    }]
  ];
  if(p.detail)scene.push([.80,.51,()=>{
    p.solid(cutPlan(.751,.472,.884,.563,.12),4.2,8.3,M.indigo);
    p.line([[.78,.53,8.5],[.86,.53,8.5]],f.signal,1.35);
    if(p.detail===2){
      const vanes=[.770,.788,.806,.824,.842,.860].map(x=>[[x,.485,8.47],[x,.519,8.47]]);
      p.strokes(vanes,'#b4c6c3',.78);
    }
    p.strokes([[[.775,.47,7.4],[.775,.43,10.1],[.81,.39,10.1]],[[.806,.47,7.4],[.806,.44,8.6],[.847,.40,8.6]]],'#a0b7bc',1.15);
  }]);
  p.layer(scene);
}
