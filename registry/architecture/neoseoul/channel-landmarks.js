import {cutPlan, material as M} from '../neoseoul-geometry.js?v=sky1';

// Work in the plane of the handset. Its corner radii stay circular even on a wide source cell.
function roundedPanel(x0,z0,x1,z1,rx,rz,segments=3){
  const points=[];
  for(const [cx,cz,start] of [[x1-rx,z1-rz,0],[x0+rx,z1-rz,90],[x0+rx,z0+rz,180],[x1-rx,z0+rz,270]]){
    for(let i=0;i<=segments;i++){
      const a=(start+i*90/segments)*Math.PI/180;
      points.push([cx+rx*Math.cos(a),cz+rz*Math.sin(a)]);
    }
  }
  return points;
}
function lens(cx,cz,rx,rz,sides=12){
  return Array.from({length:sides},(_,i)=>{
    const a=2*Math.PI*i/sides;return [cx+rx*Math.cos(a),cz+rz*Math.sin(a)];
  });
}

export function drawMobileTower(p,top,n){
  const bottom=9, height=top-bottom;
  const width=Math.min(.87,height*.50/n.w),thickness=Math.min(.22,height*.055/n.h);
  const centerY=.46,front=centerY+thickness/2,back=centerY-thickness/2;
  const body=(u,v,y)=>[.5+(u-.5)*width,y,bottom+v*height];
  const hull=roundedPanel(0,0,1,1,.115,.056);
  const bezel=roundedPanel(.027,.013,.973,.987,.10,.048);
  const display=roundedPanel(.052,.026,.948,.974,.088,.043);
  const panel=(pattern,y,fill,edge,weight=.6)=>p.face(pattern.map(([u,v])=>body(u,v,y)),fill,edge,weight);
  const rule=(points,y,paint,weight)=>p.line(points.map(([u,v])=>body(u,v,y)),paint,weight);
  const level=(offset)=>front+thickness*offset;
  const base=cutPlan(.5-width*.60,.23,.5+width*.60,.76,.14);
  p.pavement();p.solid(base,3.8,6.6,M.midnight,{rim:'#6b8090'});
  p.box(.5-width*.31,.37,.5+width*.31,.60,6.6,bottom+3,M.glass);
  if(p.detail&&p.co>0){
    const sides=[-.23,-.09,.09,.23].map(u=>.5+u*width);
    p.strokes(sides.map(x=>[[x,.602,6.8],[x,.602,bottom+2.7]]),'#a6c8c8',.72);
    p.face([[sides[1],.604,6.7],[sides[2],.604,6.7],[sides[2],.604,bottom+1.35],[sides[1],.604,bottom+1.35]],'#254b58','#9ec0c0',.55);
    p.line([[.5,.606,6.7],[.5,.606,bottom+1.35]],'#b2c7c1',.60);
    p.line([[sides[0],.606,bottom+2.4],[sides[3],.606,bottom+2.4]],'#83ebd9',1.14);
  }
  // Brushed rim wraps around both sides, including the curved crown visible from above.
  for(let i=0;i<hull.length;i++){
    const [u,v]=hull[i],[r,s]=hull[(i+1)%hull.length];
    p.face([body(u,v,back),body(r,s,back),body(r,s,front),body(u,v,front)],
      v+s>1.82?'#c5d6d3':u+r<.4?'#809bac':'#56677e');
  }
  if(p.co>=0){
    panel(hull,front,'#b4c9cc','#d0dfde',.65);
    panel(bezel,level(.012),'#101824');
    panel(display,level(.023),'#142342');
    // Broad luminous ribbons give the glass elevation a recognizable phone wallpaper at city scale.
    const ribbons=[
      ['#264576',[[.055,.33],[.22,.47],[.39,.53],[.58,.57],[.77,.64],[.946,.76],[.946,.58],[.82,.50],[.66,.44],[.46,.40],[.26,.34],[.055,.19]]],
      ['#307e8f',[[.055,.27],[.24,.41],[.43,.47],[.59,.50],[.80,.58],[.945,.69],[.945,.61],[.80,.51],[.62,.45],[.42,.41],[.24,.35],[.055,.21]]],
      ['#80d9ce',[[.055,.24],[.24,.375],[.42,.435],[.61,.474],[.80,.55],[.945,.654],[.945,.633],[.80,.535],[.61,.46],[.42,.422],[.24,.361],[.055,.226]]]
    ];
    for(const [paint,pattern] of ribbons)panel(pattern,level(.034),paint);
    panel(roundedPanel(.35,.884,.65,.930,.044,.023),level(.05),'#090f1a');
    rule([[.36,.06],[.64,.06]],level(.045),'#e1f4ec',1.25);
    if(p.detail){
      panel(lens(.60,.907,.014,.007,8),level(.064),'#48677a');
      // A street-map widget and a compact instruction card behind the glass.
      panel(roundedPanel(.13,.695,.48,.837,.031,.015),level(.04),'#294965');
      rule([[.15,.72],[.24,.76],[.32,.741],[.45,.797]],level(.054),'#88c3ba',1.05);
      rule([[.21,.821],[.28,.783],[.39,.787]],level(.054),'#608499',.75);
      panel(lens(.33,.75,.023,.011,7),level(.062),'#ffb570');
      panel(roundedPanel(.52,.695,.86,.837,.031,.015),level(.04),'#3b3e62');
      for(const [v,end] of [[.80,.76],[.77,.81],[.738,.69]])rule([[.56,v],[end,v]],level(.054),'#c4cbd7',.8);
      panel(roundedPanel(.133,.087,.867,.173,.055,.026),level(.043),'#2f495d');
      for(const [i,tile] of ['#75b7ac','#d59691','#d8bc8a','#888fbc'].entries()){
        const x=.189+i*.176;
        panel(roundedPanel(x,.104,x+.095,.154,.019,.009,2),level(.052),tile);
      }
      if(p.detail===2){
        rule([[.85,.918],[.886,.918],[.886,.927],[.85,.927],[.85,.918]],level(.053),'#c2d5da',.67);
        p.strokes([.18,.20,.22].map((x,i)=>[body(x,.92,level(.055)),body(x,.923+i*.003,level(.055))]),'#b3d2cb',.72);
      }
    }
  }else{
    const outside=back-thickness*.02, opt=back-thickness*.15;
    panel(hull,back,'#6d8294','#adbfca');
    panel(roundedPanel(.035,.018,.965,.982,.086,.042),outside,'#576d80');
    panel(roundedPanel(.10,.648,.63,.943,.062,.032),opt,'#748b99','#b2c2cb');
    for(const [cx,cz] of [[.255,.854],[.48,.797],[.255,.72]]){
      panel(lens(cx,cz,.095,.047),opt-thickness*.035,'#c7ced0');
      panel(lens(cx,cz,.078,.038),opt-thickness*.05,'#172436');
      panel(lens(cx,cz,.047,.023),opt-thickness*.066,'#304b64');
      if(p.detail)panel(lens(cx-.013,cz+.009,.016,.008,8),opt-thickness*.08,'#81b5be');
    }
    panel(lens(.485,.888,.034,.016),opt-thickness*.03,'#ffecb8');
  }
  if(p.detail){
    const near=p.si<0?0:1;
    const marks=near===0?[[.50,.57],[.61,.68],[.73,.756]]:[[.56,.68]];
    for(const [v0,v1] of marks){
      p.face([body(near,v0,back+thickness*.30),body(near,v1,back+thickness*.30),
        body(near,v1,front-thickness*.26),body(near,v0,front-thickness*.26)],'#3c4d5e','#b7cad0',.50);
    }
  }
}

const boardMat=['#77503a','#73452e','#49333a','#bc8b60'];
const paperMat=['#e9dfc5','#d6c6aa','#b7ad9d','#faf1d8'];
const steelClip=['#a2b3b0','#68808b','#3e5164','#d4e4dd'];
const paperBase=[[.12,.14],[.88,.14],[.88,.866],[.85,.91],[.12,.91]];

// A questionnaire and its reverse are printed in paper coordinates so the rules follow the curl.
function formMarks(detail){
  const marks=[{ink:'#527471',width:1.55,parts:[[[.12,.14],[.55,.14]]]},
    {ink:'#91a29c',width:.75,parts:[[[.12,.21],[.83,.21]],[[.12,.32],[.68,.32]],[[.12,.78],[.83,.78]]]}];
  if(detail){
    const rows=[],boxes=[];
    for(let i=0;i<(detail===2?6:3);i++){
      const y=.405+i*(detail===2?.054:.108);
      boxes.push([[.13,y],[.154,y],[.154,y+.024],[.13,y+.024],[.13,y]]);
      rows.push([[.196,y+.016],[i%3===0?.68:.82,y+.016]]);
    }
    marks.push({ink:'#8da29c',width:.65,parts:rows},{ink:'#517b79',width:.72,parts:boxes});
    if(detail===2)marks.push({ink:'#b66756',width:.88,parts:[[[.70,.837],[.82,.808],[.83,.86],[.71,.89],[.70,.837]],[[.73,.855],[.80,.836]]]});
  }
  return marks;
}
function svgPath(parts,coord,point){
  return parts.map(part=>'M'+part.map(([u,v])=>point(coord(u,v)).map(x=>x.toFixed(2)).join(',')).join('L')).join(' ');
}

export function drawPaperClipboard(p,top,n){
  p.pavement();
  const tilt=Math.min(top*.23,n.h*.17), low=8;
  const deck=y=>low+(1-y)*tilt;
  const board=cutPlan(.056,.035,.944,.965,.065);
  const upper=board.map(([u,v])=>[u,v,deck(v)]);
  for(let i=0;i<board.length;i++){
    const [u,v]=board[i],[a,b]=board[(i+1)%board.length];
    p.face([[u,v,4],[a,b,4],[a,b,deck(b)],[u,v,deck(v)]],i%3===0?boardMat[1]:boardMat[2]);
  }
  p.face(upper,boardMat[0],boardMat[3],.95);
  if(p.detail){
    // Inset clerestory bays turn the thickness of the writing board into occupied floors.
    const bayX=p.si<0?.055:.945;
    for(let i=0;i<5;i++){
      const a=.23+i*.117,b=a+.081,head=Math.min(deck(a),deck(b))-1.15;
      p.face([[bayX,a,5.25],[bayX,b,5.25],[bayX,b,head],[bayX,a,head]],i===1||i===4?'#aab597':'#688681','#445b58',.45);
    }
  }
  // Chamfered paper corners, colored index tabs and separate folio edges.
  const stackZ=y=>deck(y)+3.6;
  for(let i=0;i<paperBase.length;i++){
    const [a,b]=paperBase[i],[x,y]=paperBase[(i+1)%paperBase.length];
    p.face([[a,b,deck(b)+.45],[x,y,deck(y)+.45],[x,y,stackZ(y)],[a,b,stackZ(b)]],i===1?paperMat[1]:paperMat[2]);
  }
  p.face(paperBase.map(([x,y])=>[x,y,stackZ(y)]),paperMat[0]);
  if(p.detail){
    const foreEdges=[];
    for(const dz of [1.1,2.25])foreEdges.push([[.126,.91,deck(.91)+dz],[.85,.91,deck(.91)+dz],[.879,.866,deck(.866)+dz],[.879,.23,deck(.23)+dz]]);
    p.strokes(foreEdges,'#938c80',.55);
    for(const [v,fill] of [[.47,'#d58f6b'],[.60,'#719f99'],[.70,'#aa8ea2']]){
      p.face([[.85,v,stackZ(v)-1],[.914,v,stackZ(v)-1],[.914,v+.054,stackZ(v+.054)-1],[.85,v+.054,stackZ(v+.054)-1]],fill);
    }
  }
  const marks=formMarks(p.detail);
  const onStack=(u,v)=>{const y=.215+v*.65;return [.133+u*.738,y,stackZ(y)+.07];};
  for(const {parts,ink,width} of marks)p.strokes(parts.map(part=>part.map(([u,v])=>onStack(u,v))),ink,width);
  // The free edge lifts towards the clip, bows lengthwise and falls into the rear tray.
  const hinge=.223, rise=Math.min(top-stackZ(hinge)-1.4,n.h*.62);
  const phaseAt=ms=>{
    const cycle=(ms/6600+.27)%1;
    const t=Math.max(0,Math.min(1,(cycle-.11)/.78));return t*t*(3-2*t);
  };
  function sheetPoint(u,v,phase){
    const arch=Math.sin(phase*Math.PI);
    const angle=Math.PI*phase+arch*(.67*(1-v)+.20*(u-.5));
    const c=Math.cos(angle),s=Math.sin(angle);
    const y=hinge+v*c*(c>=0?.646:.151);
    return [.134+.736*u+v*.012*arch,y,stackZ(y)+.23+v*s*rise+.34*v*phase];
  }
  const strips=p.detail===2?7:p.detail===1?5:3;
  const strip=(i)=>[[0,i/strips],[1,i/strips],[1,(i+1)/strips],[0,(i+1)/strips]];
  const shade=(i,phase)=>{
    const reverse=phase>.50;
    return (reverse?['#dae1d7','#e7e9dc','#f1eede']:['#fff3d4','#fff6df','#faf0d7'])[Math.min(2,Math.floor(i/strips*3))];
  };
  if(p.orbitMesh){
    const phase=phaseAt(p.elapsedMs||0),at=(u,v)=>sheetPoint(u,v,phase);
    for(let i=0;i<strips;i++)p.face(strip(i).map(([u,v])=>at(u,v)),shade(i,phase));
    for(const {parts,ink,width} of marks)p.strokes(parts.map(part=>part.map(([u,v])=>at(u,v))),ink,width);
  }else{
    const panels=Array.from({length:strips},(_,i)=>p.element('polygon',{'data-paper-fold':i,'pointer-events':'none'}));
    const print=marks.map(({ink,width})=>p.element('path',{fill:'none',stroke:ink,'stroke-width':p.pen*width,'stroke-linecap':'round','pointer-events':'none'}));
    const rim=p.element('path',{fill:'none',stroke:'#c5b99d','stroke-width':p.pen*.65,'pointer-events':'none'});
    const update=ms=>{
      const phase=phaseAt(ms),at=(u,v)=>sheetPoint(u,v,phase);
      const opacity=phase<.90?1:(1-phase)*10;
      panels.forEach((face,i)=>{
        face.setAttribute('points',strip(i).map(([u,v])=>p.point(at(u,v)).map(x=>x.toFixed(2)).join(',')).join(' '));
        face.setAttribute('fill',shade(i,phase));face.setAttribute('opacity',opacity);
      });
      print.forEach((path,i)=>{path.setAttribute('d',svgPath(marks[i].parts,at,p.point));path.setAttribute('opacity',opacity*(phase>.54?.42:1));});
      rim.setAttribute('d',svgPath([[[0,1],[1,1]],Array.from({length:strips+1},(_,i)=>[1,i/strips])],at,p.point));
      rim.setAttribute('opacity',opacity);
    };
    update(p.elapsedMs||0);p.animate?.(update);
  }
  // The clamp stays in front of the hinge while the free edge rolls over its jaws.
  const clipZ=stackZ(.18);
  p.solid(cutPlan(.294,.09,.706,.207,.19),clipZ-.40,clipZ+1.65,steelClip,{rim:'#d7e3dd'});
  const bow=[[.331,.114,clipZ+1.68],[.367,.071,clipZ+5.25],[.403,.062,clipZ+6.05],
    [.597,.062,clipZ+6.05],[.633,.071,clipZ+5.25],[.669,.114,clipZ+1.68]];
  p.line(bow,'#384b56',2.5);p.line(bow,'#d4dfd8',1.23);
  p.line([[.32,.207,clipZ+1.67],[.68,.207,clipZ+1.67]],'#f6f1d8',1.0);
}
