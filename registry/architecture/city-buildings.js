import {painter,material as M,color as C,cutPlan,ovalPlan} from './neoseoul-geometry.js?v=neoseoul1';

// A profile changes the depiction of one source occurrence. It never creates a selectable child.
const profiles={
  publish:['station',41],process:['factory',56],ocr:['factory',48],intake:['factory',53],gate:['factory',46],
  warehouse:['warehouse',28],'secure-store':['warehouse',26],administrative:['warehouse',27],
  archives:['warehouse',26],indicators:['warehouse',24],objects:['warehouse',23],devices:['warehouse',19],
  assistant:['beacon',38],analytics:['highrise',93],monitor:['watchtower',75],
  collect:['pavilion',30],portal:['pavilion',32],respondent:['hall',23],interviewer:['hall',23],design:['studio',41]
};
const districts={
  esia:'twin',epgu:'harbor',regional:'terrace',ern:'twin',gar:'terrace',zags:'civic',mvd:'twin',
  sfr:'civic',health:'harbor',agriculture:'terrace',agencies:'civic',togs:'harbor',resources:'terrace'
};
const names={
  'Распространение данных':'publish','Обработка':'process','Контур обработки':'intake','СДР (обработка)':'gate',
  'Сбор':'collect','Мониторинг':'monitor','Проектирование + конструктор анкет':'design',
  'ЛК респондента':'respondent','ЛК переписчика':'interviewer','ЛК сотрудника':'interviewer',
  'Портал ОСИ/ЕМИСС 2.0':'portal','ЕСИА':'esia','Региональные порталы':'regional','ЕРН':'ern',
  'ФОИВ системы':'agencies','ФИАС (ГАР)':'gar','ЕДН (ЗАГС)':'zags','МН (МВД)':'mvd','СФР':'sfr'
};
function sourceFunction(n){
  if(n.model)return n.model;
  if(n.id==='aaBTQh9b62-51BmfhF7l-3'&&n.label==='ИИ-ассистент')return 'assistant';
  if(n.kind!=='node')return undefined;
  if(names[n.label])return names[n.label];
  if(/^ЛК на ЕПГУ(?: \(|$)/.test(n.label))return 'epgu';
  if(/^Сервис распозн[ао]вания документов \(OCR\)$/i.test(n.label))return 'ocr';
  if(/^СДР \(обработка\) \+ ID СДР$/.test(n.label))return 'gate';
  return undefined;
}
export function buildingProfile(n){
  if(n.caption||!['node','store','actor'].includes(n.kind))return undefined;
  const fn=sourceFunction(n);
  if(n.kind==='store')return profiles[fn]||profiles.warehouse;
  if(n.kind==='actor')return fn==='assistant'?profiles.assistant:undefined;
  if(districts[fn]&&(n.model||n.inside===false))return ['district',districts[fn]==='twin'?47:39];
  return profiles[fn];
}

export const SDR_LANDMARK_ID='rTouS9m5IaMMF5CkkM4Y-73';
export const SDR_LANDMARK_HEIGHT=166;
export function landmarkFootprint(n){
  const w=Math.min(76,n.w*.56),h=Math.min(45,n.h*.255);
  return {...n,x:n.x+n.w*.52-w/2,y:n.y+Math.min(9,n.h*.05),w,h};
}

function station(p,top){
  p.pavement();
  const deck=4.05;
  for(const v of [.22,.72]){
    if(p.detail){
      const ties=[];
      for(let j=0;j<12;j++){const u=.065+j*.078;ties.push([[u,v-.055,deck],[u,v+.055,deck]]);}
      p.strokes(ties,'#57616a',1);
    }
    for(const delta of [-.03,.03])p.line([[.038,v+delta,deck],[.962,v+delta,deck]],'#bec0b6',1.0);
  }
  for(const v of [.05,.51,.89]){
    p.box(.056,v,.943,v+.063,deck,6.6,M.zinc);
    p.neon([[[.07,v+.02,6.72],[.93,v+.02,6.72]]],C.amber,1.45);
    if(p.detail){
      const lamps=[];
      for(let j=0;j<7;j++){const u=.102+j*.126;lamps.push([[u,v+.021,6.85],[u+.034,v+.021,6.85]]);}
      p.strokes(lamps,C.paper,1.28);
    }
  }
  function train(){
    const x0=.105,x1=.87,y=.737;
    const body=[[x0,y],[x0+.055,y-.067],[x1-.06,y-.067],[x1,y-.018],[x1,y+.024],
      [x1-.065,y+.07],[x0+.055,y+.07]];
    p.solid(body,5.5,12.4,M.silver,{roof:'#c8cacc'});
    const near=p.co>0?y+.071:y-.068;
    p.line([[x0+.069,near,10.05],[x1-.077,near,10.05]],'#213e54',2.45);
    if(p.detail){
      const seams=[];
      for(let j=0;j<5;j++){const x=.22+j*.12;seams.push([[x,near,8.6],[x,near,11.3]]);}
      p.strokes(seams,'#c7e4dc',.95);
    }
    p.neon([[[x0+.08,near,7.1],[x1-.075,near,7.1]]],C.pink,1.0);
    const tip=p.si<0?x0+.019:x1-.022;
    p.circle([tip,y+.025,8.6],Math.max(.7,Math.min(2.4,p.k*.82)),C.paper);
    if(p.detail===2)for(const x of [.28,.54,.73])p.box(x,y-.025,x+.055,y+.025,12.4,13.3,M.steel);
  }
  // Curved trainshed roof. Its exposed front platform and train are visible from the street.
  function trainshed(){
    const x0=.067,x1=.792,y0=.105,y1=.604,eave=17,crown=13;
    for(const x of [.12,.42,.73])for(const y of [y0+.02,y1-.02]){
      p.box(x,y,x+.014,y+.022,6.7,eave,M.steel);
    }
    const contour=[];
    for(let i=0;i<=6;i++){
      const a=i/6*Math.PI;
      contour.push([y0+(y1-y0)*(1-Math.cos(a))/2,eave+crown*Math.sin(a)]);
    }
    for(let i=0;i<contour.length-1;i++){
      const [v,z]=contour[i],[w,q]=contour[i+1];
      p.face([[x0,v,z],[x1,v,z],[x1,w,q],[x0,w,q]],
        ['@glassNight','@canopyBlue','#348aaf','@canopyLight','@canopyBlue','@glassNight'][i],'#4993a7',.55,true);
    }
    const ribs=(p.detail===2?[x0,.15,.24,.33,.42,.51,.60,.69,x1]:[x0,.31,.55,x1])
      .map(x=>contour.map(([y,z])=>[x,y,z+.13]));
    p.strokes(ribs,'#a5e5e3',1.02);
    for(const y of [y0,y1])p.neon([[[x0,y,eave],[x1,y,eave]]],C.aqua,1.27);
  }
  function clock(){
    p.solid(cutPlan(.81,.17,.935,.36,.19),3.9,8,M.zinc);
    p.box(.852,.222,.898,.295,8,top-5,M.indigo,{strip:C.ice});
    // A small enamel station sign, drawn as the Hangul letterforms so it works without a webfont.
    if(p.detail===2){
      const [cx,cy]=p.point([.875,.256,top-20]),unit=Math.min(2.9,p.k)*.88;
      const sign=p.element('g',{transform:'translate('+cx.toFixed(2)+' '+cy.toFixed(2)+') scale('+unit.toFixed(3)+')','pointer-events':'none'});
      const child=(tag,attrs)=>{
        const el=document.createElementNS(sign.namespaceURI||'http://www.w3.org/2000/svg',tag);
        for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);sign.append(el);
      };
      child('rect',{x:-4.8,y:-5.28,width:9.6,height:10.56,rx:.92,fill:'#142b46',stroke:C.aqua,'stroke-width':.54});
      child('circle',{cx:-1.52,cy:-1.64,r:1.55,fill:'none',stroke:'#cafff1','stroke-width':.88});
      child('path',{d:'M2.55 -3.55V.46M.64 -2.52H2.55M.64 -1.05H2.55M-2.85 1.7H2.63V4.04',
        fill:'none',stroke:'#cafff1','stroke-width':.88,'stroke-linejoin':'round'});
    }
    const center=[.875,.256,top-4.1],r=Math.max(1.35,Math.min(14,p.k*3.6));
    p.circle(center,r+Math.max(.4,p.k*.48),'#213345',C.silver,1.06);
    p.circle(center,r*.82,C.paper);
    const [x,y]=p.point(center);
    p.element('path',{d:'M'+(x-r*.36).toFixed(2)+','+(y-r*.18).toFixed(2)+'L'+x.toFixed(2)+','+y.toFixed(2)+
      'L'+(x+r*.08).toFixed(2)+','+(y-r*.56).toFixed(2),fill:'none',stroke:'#273748','stroke-width':Math.max(.55,r*.15),'stroke-linecap':'round'});
  }
  p.layer([[.47,.73,train],[.43,.34,trainshed],[.875,.255,clock]]);
}

function flue(p,x,y,rx,ry,z0,z1){
  const low=ovalPlan(x,y,rx,ry),neck=ovalPlan(x,y,rx*.74,ry*.74);
  const mid=z0+(z1-z0)*.43;
  p.solid(low,z0,mid,M.steel);
  p.solid(neck,mid,z1,M.copper,{roof:'#283746'});
  p.solid(ovalPlan(x,y,rx*.84,ry*.84),z1-4,z1-2.7,M.ceramic,{strip:C.amber});
  if(p.detail===2)p.line([[x-rx*.71,y,mid+1],[x-rx*.71,y,z1-5]],C.amber,.8);
}

function factory(p,top,gate){
  p.pavement();
  p.box(.057,.16,.782,.87,3.8,6.1,M.steel);
  function hall(){
    const x0=.075,x1=.732,y0=.17,y1=.83,wall=top*.345,peak=top*.625;
    p.box(x0,y0,x1,y1,6.1,wall,M.steel,{bands:1,windows:true,light:C.amber,fins:6});
    const bays=3;
    for(let j=0;j<bays;j++){
      const a=x0+j*(x1-x0)/bays,b=x0+(j+1)*(x1-x0)/bays,finish=b-.011;
      p.face([[a,y0,wall],[finish,y0,peak],[finish,y1,peak],[a,y1,wall]],j%2?'@steelRoof':'@alloyRoof','#84a4ac',.77,true);
      const clear=p.face([[finish,y0,wall],[finish,y1,wall],[finish,y1,peak],[finish,y0,peak]],'@copperRoof','#9f865f',.75,true);
      p.face([[finish,y1,wall],[a,y1,wall],[finish,y1,peak]],'#334754','#778d97',.7,true);
      p.face([[a,y0,wall],[finish,y0,wall],[finish,y0,peak]],'#2c4056','#637f8e',.7,true);
      const ay=(p.co>0?y1+.001:y0-.001),l=a+(finish-a)*.53,r=finish-(finish-a)*.09;
      p.neon([[[l,ay,wall+2.2],[r,ay,wall+2.2]]],C.amber,1.65);
      if(clear)p.neon([[[finish+.001,y0+.018,wall+2.1],[finish+.001,y1-.018,wall+2.1]]],C.amber,1.28);
      p.line([[finish,y0,peak],[finish,y1,peak]],'#a2d4d8',1.05);
      if(p.detail===2){
        const seams=[];
        for(const v of [.26,.53,.74])seams.push([[a,v,wall+.17],[finish,v,peak+.17]]);
        p.strokes(seams,'#a8b7b4',.69);
      }
    }
  }
  function stacks(){
    p.box(.745,.15,.937,.55,3.8,10.6,M.zinc);
    const pair=[[.804,.29,top],[.884,.43,top*.77]].map(([x,y,h])=>
      [x,y,()=>flue(p,x,y,.037,.062,10.6,h)]);
    p.layer(pair);
  }
  function aprons(){
    p.box(.756,.67,.934,.815,3.8,12.2,M.copper,{bands:1});
    if(gate){
      p.box(.765,.856,.803,.943,3.8,12.1,M.steel);
      p.box(.895,.856,.933,.943,3.8,12.1,M.steel);
      p.box(.762,.86,.936,.913,11,13.4,M.alloy,{strip:C.amber});
    }else if(p.detail){
      p.line([[.755,.85,5],[.86,.85,5],[.918,.85,9]],C.amber,1.25);
    }
  }
  p.layer([[.4,.51,hall],[.839,.36,stacks],[.846,.78,aprons]]);
}

function warehouse(p,top,fn){
  p.pavement();
  const x0=.047,x1=.938,y0=.105,y1=.738,mid=.394,wall=top*.77;
  const roof=fn==='secure-store'?M.indigo:M.zinc;
  function shed(){
    p.box(x0,y0,x1,y1,4,wall,M.steel,{docks:true});
    p.face([[x0,y0,wall],[x1,y0,wall],[x1,mid,top],[x0,mid,top]],roof[0],roof[3],.95,true);
    p.face([[x0,mid,top],[x1,mid,top],[x1,y1,wall],[x0,y1,wall]],roof[1],roof[3],.95,true);
    p.face([[x1,y0,wall],[x1,y1,wall],[x1,mid,top]],roof[2],roof[3],.85,true);
    p.face([[x0,y1,wall],[x0,y0,wall],[x0,mid,top]],roof[2],roof[3],.85,true);
    p.line([[x0,mid,top+.1],[x1,mid,top+.1]],'#ccd1c4',1.0);
    if(p.detail){
      const seams=[];
      const count=p.detail===2?9:4;
      for(let j=1;j<=count;j++){
        const x=x0+(x1-x0)*j/(count+1);
        seams.push([[x,y0,wall+.1],[x,mid,top+.1],[x,y1,wall+.1]]);
      }
      p.strokes(seams,'#9ea9ac',.65);
      // Low rooflights follow the actual slope of the roof.
      const z=v=>top-(top-wall)*(v-mid)/(y1-mid);
      for(const x of [.24,.46,.68]){
        const v=mid+.04,w=mid+.105;
        p.face([[x,v,z(v)+.23],[x+.105,v,z(v)+.23],[x+.105,w,z(w)+.23],[x,w,z(w)+.23]],
          '#558196','#a1b6bb',.65,true);
      }
    }
  }
  function yard(){
    const freight=fn==='archives'?M.copper:M.indigo;
    p.box(.065,.804,.233,.94,3.8,9,freight,{fins:5});
    if(p.detail)p.box(.25,.802,.397,.94,3.8,7.9,M.copper,{fins:4});
    if(p.detail===2){
      const lines=[];
      for(let j=0;j<4;j++){const x=.44+j*.123;lines.push([[x,.787,3.94],[x,.935,3.94]]);}
      p.strokes(lines,C.amber,.8,.82);
    }
  }
  p.layer([[.495,.418,shed],[.26,.875,yard]]);
}

const districtPlans={
  twin:[ [.19,.38,.77,'shaft'],[.47,.40,1,'spire'],[.76,.39,.66,'shaft'],[.35,.76,.32,'court'],[.78,.74,.36,'court'] ],
  civic:[ [.2,.36,.51,'shaft'],[.51,.40,.90,'court'],[.813,.38,.62,'shaft'],[.29,.79,.34,'court'],[.73,.78,.39,'court'] ],
  harbor:[ [.19,.38,.57,'court'],[.43,.38,1,'spire'],[.77,.35,.72,'shaft'],[.32,.76,.30,'court'],[.70,.78,.43,'shaft'] ],
  terrace:[ [.19,.43,.62,'court'],[.46,.33,.93,'shaft'],[.76,.44,.69,'court'],[.31,.79,.37,'court'],[.67,.81,.39,'court'] ]
};
function district(p,top,fn){
  const districtType=districts[fn]||'civic',plan=districtPlans[districtType];
  const accent=districtType==='twin'?C.ice:districtType==='terrace'?C.pink:districtType==='civic'?C.amber:C.aqua;
  p.pavement(M.midnight);
  if(p.detail){
    p.neon([[[.095,.91,4.0],[.24,.91,4.0]],[[.79,.105,4.0],[.895,.105,4.0]]],accent,.93);
  }
  const parts=[];
  for(const [index,[x,y,t,form]] of plan.entries()){
    parts.push([x,y,()=>{
      const u=form==='court'?.105:.080,v=form==='court'?.13:.128;
      const hue=[C.aqua,accent,C.amber,C.pink,C.ice][index],h=4+(top-4)*t;
      const body=form==='court'?(index%2?M.indigo:M.steel):M.glass;
      const cut=districtType==='civic'?.075:districtType==='twin'?.22:index%2?.32:.12;
      p.solid(cutPlan(x-u*1.16,y-v*1.13,x+u*1.16,y+v*1.13),3.8,7.1,M.midnight);
      if(form==='court'){
        p.solid(cutPlan(x-u,y-v,x+u,y+v,cut),7.1,h*.72,M.alloy,{bands:2,windows:true,light:hue});
        p.solid(cutPlan(x-u*.73,y-v*.7,x+u*.73,y+v*.7,cut),h*.72,h,body,{bands:1,strip:index%2?hue:undefined});
      }else{
        const upper=form==='spire'?h*.78:h-3.1;
        p.solid(cutPlan(x-u,y-v,x+u,y+v,cut),7.1,upper,body,{bands:5,windows:true,fins:2,light:hue});
        p.solid(cutPlan(x-u*.7,y-v*.75,x+u*.7,y+v*.75,cut),upper,form==='spire'?h-4:h,M.indigo,{strip:index!==4?hue:undefined});
        if(form==='spire')p.line([[x,y,h-4],[x,y,h]],hue,1.25);
        if(index===1||index===2){
          const vFace=y+(p.co>=0?v:-v);
          p.neon([[[x-u*.38,vFace,Math.max(8,upper*.46)],[x-u*.38,vFace,upper-1.0]]],hue,1.18);
        }
      }
    }]);
  }
  if(p.detail>0&&(districtType==='twin'||districtType==='harbor')){
    parts.push([.607,.34,()=>p.box(.52,.333,.70,.386,top*.36,top*.44,M.glass,{strip:accent})]);
  }
  p.layer(parts);
}

function wingShape(scale,lengths){
  const cx=.5,cy=.515,base=.19*scale,plan=[];
  for(let i=0;i<3;i++){
    const a=-Math.PI*.48+i*Math.PI*2/3,l=lengths[i]*scale*.458;
    const v=[Math.cos(a),Math.sin(a)],u=[-v[1],v[0]];
    const xy=(r,w)=>[cx+r*v[0]+w*u[0],cy+r*v[1]+w*u[1]];
    plan.push(xy(base*.69,-base*.67),xy(l*.83,-base*.46),xy(l,-base*.16),
      xy(l,base*.16),xy(l*.83,base*.46),xy(base*.69,base*.67));
  }
  return plan;
}
function landmark(p,top){
  p.solid(ovalPlan(.50,.515,.476,.455,16),0,3.4,M.glass,{rim:C.ice,width:1.04});
  const tiers=[
    [3.4,22,1,[.98,1,.97]],[22,44,.91,[.98,.83,.88]],
    [44,66,.78,[.82,.95,.81]],[66,86,.65,[.88,.8,.98]],
    [86,106,.51,[.84,.96,.8]],[106,123,.37,[.95,.79,.84]],[123,134,.23,[.84,.89,.98]]
  ];
  for(const [z0,z1,scale,lengths] of tiers){
    const from=z0*top/166,to=z1*top/166,plan=wingShape(scale,lengths);
    p.solid(plan,from,to,M.silver,{bands:p.detail===2?4:2,fins:1,
      finsColor:'#bad4df',roof:'@silverRoof',rim:'#cce9e9',width:.7});
    const forward=[0,1,2].sort((a,b)=>{
      const u=plan[a*6+2],v=plan[b*6+2];
      return (v[0]-u[0])*76*p.si+(v[1]-u[1])*45*p.co;
    })[0];
    const start=plan[forward*6+2],end=plan[forward*6+3];
    p.neon([[[...start,from+.8],[...start,to-.6],[...end,to-.6]]],C.ice,1.16);
  }
  const cap=ovalPlan(.5,.515,.037,.039,6);
  p.solid(cap,top*.807,top*.87,M.alloy);
  const apex=[.502,.515,top];
  p.neon([[[.50,.515,top*.857],[.50,.515,top*.939],apex]],'#b8f5f6',1.8);
  p.line([[.5,.515,top*.927],apex],'#f2fff7',.96);
  p.circle(apex,Math.max(1,Math.min(2.15,p.k*.8)),C.paper);
}

function signal(p,top){
  p.pavement();
  p.solid(ovalPlan(.5,.53,.30,.22,10),3.8,8.5,M.indigo,{rim:C.aqua});
  p.solid(ovalPlan(.5,.53,.105,.09),8.5,13.2,M.glass,{strip:C.ice});
  const c=[.5,.53],belt=ovalPlan(...c,.235,.17,6);
  for(let i=0;i<belt.length;i++){
    const j=(i+1)%belt.length;
    p.face([[...belt[j],top*.65],[...belt[i],top*.65],[...c,top*.335]],
      i%2?'#314557':'#3e5b72',C.pink,.95,true);
  }
  for(let i=0;i<belt.length;i++){
    const j=(i+1)%belt.length;
    p.face([[...belt[i],top*.65],[...belt[j],top*.65],[...c,top]],i%2?'#598da4':'#81a9b5',C.ice,1.12,true);
  }
  if(p.detail>1){
    const orbit=ovalPlan(.5,.53,.325,.215,32).map(([x,y])=>[x,y,top*.59+(x-.5)*8]);
    p.line([...orbit,orbit[0]],C.pink,.9,.82);
  }
}

function highrise(p,top){
  p.pavement();
  p.solid(cutPlan(.10,.1,.91,.9,.13),3.8,11,M.steel,{strip:C.ice});
  p.solid(cutPlan(.18,.16,.76,.80,.13),11,top*.68,M.glass,{bands:7,windows:true,fins:5});
  p.solid(cutPlan(.245,.205,.712,.746,.16),top*.68,top*.88,M.glass,{bands:3,windows:true,fins:3,strip:C.aqua});
  p.solid(cutPlan(.32,.259,.635,.675,.23),top*.88,top,M.alloy,{bands:1,fins:3,roof:'#95bac3'});
  p.line([[.325,.264,top*.915],[.325,.264,top],[.573,.264,top]],C.ice,1.42);
}
function watchtower(p,top){
  p.pavement();
  p.solid(cutPlan(.23,.18,.77,.82,.22),3.8,10.4,M.steel);
  p.solid(cutPlan(.382,.319,.615,.69,.22),10.4,top*.66,M.glass,{bands:4,fins:3});
  p.solid(cutPlan(.18,.20,.82,.80,.25),top*.66,top*.81,M.glass,{bands:1,fins:6,strip:C.amber});
  p.solid(cutPlan(.256,.244,.748,.746,.24),top*.81,top*.86,M.alloy);
  p.line([[.5,.49,top*.86],[.5,.49,top]],C.silver,1.5);
  p.circle([.5,.49,top],Math.max(1,Math.min(2.4,p.k*1.25)),C.amber);
}
function studio(p,top){
  p.pavement();
  function wing(x0,y0,x1,y1,h){
    const u=(x1-x0)*.20;
    const plan=[[x0+u,y0],[x1,y0],[x1-u*.4,y1],[x0,y1]];
    p.solid(plan,4,h,M.glass,{windows:true,bands:2,fins:4,strip:C.pink});
    p.face([[x0+u,y0,h],[x1,y0,h],[x1-u*.4,y1,h+3],[x0,y1,h+3]],M.alloy[0],M.alloy[3],.95,true);
  }
  p.layer([[.34,.40,()=>wing(.06,.12,.65,.64,top*.85)],
    [.67,.65,()=>wing(.35,.38,.95,.89,top*.57)]]);
  p.line([[.18,.13,top*.85],[.62,.13,top*.85]],C.ice,1.1);
}
function pavilion(p,top,hall){
  p.pavement();
  p.solid(cutPlan(.10,.10,.9,.71,.12),3.8,top*.72,M.glass,{bands:2,windows:true,fins:6});
  for(const x of [.15,.51,.84])p.box(x,.80,x+.026,.858,3.8,top*.75,M.alloy);
  p.solid(cutPlan(.045,.06,.955,.9,.08),top*.72,top*.82,M.indigo,{strip:hall?C.pink:C.aqua});
  p.solid(cutPlan(.18,.125,.79,.60,.21),top*.82,top,M.glass,{roof:hall?'#7295a0':'#6698a2'});
  if(p.detail){
    const lines=[];
    for(const x of [.33,.47,.61])lines.push([[x,.14,top+.16],[x-.025,.58,top+.16]]);
    p.strokes(lines,C.silver,.8,.82);
  }
}
export function drawBuilding(group,n,profile,camera){
  const [kind,top]=profile,fn=sourceFunction(n),p=painter(group,n,camera);
  group.setAttribute('data-building',kind);
  switch(kind){
    case 'station':station(p,top);break;
    case 'factory':factory(p,top,fn==='gate');break;
    case 'warehouse':warehouse(p,top,fn);break;
    case 'district':district(p,top,fn);break;
    case 'spire':landmark(p,top);break;
    case 'beacon':signal(p,top);break;
    case 'highrise':highrise(p,top);break;
    case 'watchtower':watchtower(p,top);break;
    case 'studio':studio(p,top);break;
    case 'hall':case 'pavilion':pavilion(p,top,kind==='hall');break;
  }
}
