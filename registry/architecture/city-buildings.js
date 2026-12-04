import {painter,material as M,color as C,cutPlan,ovalPlan} from './neoseoul-geometry.js?v=sky1';
import {ANALYTICS_ID,ANALYTICS_HEIGHT,drawElectronicBrain} from './neoseoul/electronic-brain.js?v=life3';
import {MONITORING_ID,MONITORING_HEIGHT,drawMonitoringHub} from './neoseoul/monitor-hub.js?v=life3';
import {drawSdrSpire} from './neoseoul/sdr-spire.js?v=life3';
import {drawNsudComplex,NSUD_ID,NSUD_HEIGHT} from './neoseoul/nsud-complex.js?v=island1';

import {recordProfile,drawRecords} from './neoseoul/records-complex.js?v=modules1';
import {ADDRESS_ID,ADDRESS_HEIGHT,DATA_SWITCH_ID,DATA_SWITCH_HEIGHT,addressDistrictFootprint,drawAddressDistrict,drawDataSwitch} from './neoseoul/network-models.js?v=modules1';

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
  if(n.id==='aaBTQh9b62-51BmfhF7l-3')return 'assistant';
  if(n.kind!=='node')return undefined;
  if(names[n.label])return names[n.label];
  if(/^ЛК на ЕПГУ(?: \(|$)/.test(n.label))return 'epgu';
  if(/^Сервис распозн[ао]вания документов \(OCR\)$/i.test(n.label))return 'ocr';
  if(/^СДР \(обработка\) \+ ID СДР$/.test(n.label))return 'gate';
  return undefined;
}
export function buildingProfile(n){
  if(n.caption||!['node','store','actor'].includes(n.kind))return undefined;
  if(n.model==='nsud'&&n.id===NSUD_ID)return ['showcase',NSUD_HEIGHT];
  if(n.id===DATA_SWITCH_ID)return ['data-switch',DATA_SWITCH_HEIGHT];
  if(n.model==='analytics'&&n.id===ANALYTICS_ID)return ['electronic-brain',ANALYTICS_HEIGHT];
  if(n.model==='monitor'&&n.id===MONITORING_ID)return ['observation-hub',MONITORING_HEIGHT];
  const records=recordProfile(n);
  if(records)return records;
  const fn=sourceFunction(n);
  if(n.kind==='store')return profiles[fn]||profiles.warehouse;
  if(n.kind==='actor')return fn==='assistant'?profiles.assistant:undefined;
  if(districts[fn]&&(n.model||n.inside===false))return ['district',districts[fn]==='twin'?47:39];
  return profiles[fn];
}

export const SDR_LANDMARK_ID='rTouS9m5IaMMF5CkkM4Y-73';
export const SDR_LANDMARK_HEIGHT=248;
export function landmarkFootprint(n){
  const w=Math.min(95,n.w*.64),h=Math.min(50,n.h*.28);
  return {...n,x:n.x+n.w*.52-w/2,y:n.y+Math.min(6,n.h*.035),w,h};
}

export function frameBuilding(node){
  if(node.kind!=='frame')return null;
  if(node.id===SDR_LANDMARK_ID)return {profile:['spire',SDR_LANDMARK_HEIGHT],footprint:landmarkFootprint(node)};
  if(node.id===ADDRESS_ID)return {profile:['address-district',ADDRESS_HEIGHT],footprint:addressDistrictFootprint(node)};
  return null;
}

// A lamp lies on the painted part itself, so a response stays anchored during orbit.
function lampStrip(p,parts,color,width,kind){
  if(!parts.length)return;
  const d=parts.map(part=>'M'+part.map(v=>p.point(v).map(x=>x.toFixed(2)).join(',')).join('L')).join('');
  return p.element('path',{d,fill:'none',stroke:color,'stroke-width':p.pen*width,
    'stroke-linecap':'round','pointer-events':'none','data-neo-lamp':kind});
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
      const seams=[],cabins=[];
      for(let j=0;j<5;j++){const x=.22+j*.12;seams.push([[x,near,8.6],[x,near,11.3]]);}
      p.strokes(seams,'#c7e4dc',.95);
      for(let j=0;j<8;j++){const x=.2+j*.075;cabins.push([[x,near,10.4],[x+.038,near,10.4]]);}
      lampStrip(p,cabins,'#ffe0a2',1.18,'station');
    }
    p.neon([[[x0+.08,near,7.1],[x1-.075,near,7.1]]],C.pink,1.0);
    const tip=p.si<0?x0+.019:x1-.022;
    p.circle([tip,y+.025,8.6],Math.max(.7,Math.min(2.4,p.k*.82)),C.paper).setAttribute('data-neo-lamp','station');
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
  function platform(){
    const v=.925;
    p.strokes([[[.57,v,6.6],[.57,v,15.2]],[[.72,v,6.6],[.72,v,15.2]]],'#7a97a6',1.25);
    p.box(.552,v-.016,.738,v+.015,12,16,M.midnight,{rim:'#728b91'});
    const face=v+(p.co>0?.016:-.017);
    p.neon([[[.568,face,14.7],[.61,face,14.7]],[[.63,face,14.7],[.716,face,14.7]]],C.amber,1);
    lampStrip(p,[[[.57,face,14.75],[.61,face,14.75]],[[.63,face,14.75],[.715,face,14.75]]],C.amber,1.12,'station');
    if(p.detail===2){
      p.strokes([[[.568,face,13.4],[.59,face,13.4]],[[.63,face,13.4],[.686,face,13.4]]],C.ice,.86);
      for(const x of [.18,.354]){
        p.strokes([[[x+.018,v,6.65],[x+.018,v,8.05]],[[x+.073,v,6.65],[x+.073,v,8.05]]],C.steel,1.15);
        p.box(x,v-.019,x+.09,v+.015,7.9,8.75,M.copper);
        p.line([[x,v+.016,10.05],[x+.09,v+.016,10.05]],'#c6946c',1.5);
      }
    }
    const posts=[],heads=[];
    for(const x of [.095,.86]){
      posts.push([[x,v,6.65],[x,v,16.9],[x+.016,v-.035,18.3],[x+.046,v-.035,18.3]]);
      heads.push([[x+.016,v-.035,18.1],[x+.046,v-.035,18.1]]);
    }
    p.strokes(posts,C.steel,1.15);p.neon(heads,C.paper,1.65);
  }
  const parts=[[.47,.73,train],[.43,.34,trainshed],[.875,.255,clock]];
  if(p.detail)parts.push([.54,.925,platform]);
  p.layer(parts);
}

function flue(p,x,y,rx,ry,z0,z1){
  const low=ovalPlan(x,y,rx,ry),neck=ovalPlan(x,y,rx*.74,ry*.74);
  const mid=z0+(z1-z0)*.43;
  p.solid(low,z0,mid,M.steel);
  p.solid(neck,mid,z1,M.copper,{roof:'#283746'});
  p.solid(ovalPlan(x,y,rx*.84,ry*.84),z1-4,z1-2.7,M.ceramic,{strip:C.amber});
  if(p.detail===2){
    const nearY=y+ry*(p.co>=0?.76:-.76),a=x-rx*.32,b=x+rx*.32;
    const ladder=[[[a,nearY,mid+.3],[a,nearY,z1-3.5]],[[b,nearY,mid+.3],[b,nearY,z1-3.5]]];
    for(let i=1;i<=5;i++){const z=mid+(z1-mid-3.5)*i/6;ladder.push([[a,nearY,z],[b,nearY,z]]);}
    p.strokes(ladder,'#abb8ae',.65);
  }
}

function vapour(p,x,y,z,height){
  const strands=p.detail===2?2:1;
  for(let i=0;i<strands;i++){
    const offset=i*.008;
    const trajectory=[[x+offset,y,z],[x-.014,y,z+height*.31],[x+.06,y-.016,z+height*.50],[x+.046+offset,y-.025,z+height]];
    const [a,b,c,d]=trajectory.map(q=>p.point(q).map(v=>v.toFixed(2)).join(','));
    p.element('path',{d:'M'+a+'C'+b+' '+c+' '+d,fill:'none',stroke:'#c3e4eb','stroke-width':Math.max(1.05,Math.min(7,p.k*(1.15+i*.39))),
      'stroke-linecap':'round','pointer-events':'none','stroke-opacity':i?.17:.32,pathLength:1,
      class:i?'works-vapour secondary-vapour':'works-vapour'});
  }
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
      lampStrip(p,[[[l,ay,wall+2.23],[r,ay,wall+2.23]]],'#ffc781',1.35,'factory');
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
    const pair=[[.804,.29,top],[.884,.43,top*.77]].map(([x,y,h],i)=>
      [x,y,()=>{
        flue(p,x,y,.037,.062,10.6,h);
        if(i===1&&p.detail)vapour(p,x,y,h+.5,top*.23);
      }]);
    p.layer(pair);
  }
  function aprons(){
    p.box(.756,.67,.934,.815,3.8,12.2,M.copper,{bands:1});
    if(p.detail){
      const outlets=[];
      for(let j=0;j<4;j++){const v=.69+j*.032;outlets.push([[.785,v,12.35],[.90,v,12.35]]);}
      p.strokes(outlets,'#3f505c',1.4);
      const pipes=[];
      for(const u of [.793,.86])pipes.push([[u,.51,10.7],[u,.551,10.7],[u,.583,8.3],[u,.645,8.3],[u,.675,10.4]]);
      p.strokes(pipes,'#2d3746',2.45);p.strokes(pipes,'#a4a7a5',1.32);
      if(p.detail===2){
        const fans=[];
        for(const x of [.803,.879]){
          const grille=ovalPlan(x,.737,.027,.049,12);
          p.face(grille.map(([u,v])=>[u,v,12.55]),'#273c4d','#a0adb0',.85);
          for(let j=0;j<3;j++){
            const a=j*Math.PI*2/3;
            fans.push([[x,.737,12.7],[x+Math.cos(a+.3)*.008,.737+Math.sin(a+.3)*.014,12.7],
              [x+Math.cos(a)*.021,.737+Math.sin(a)*.038,12.7]]);
          }
        }
        p.strokes(fans,'#a9b5b2',1.12);
      }
    }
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
    p.box(x0,y0,x1,y1,4,wall,M.steel,{docks:fn==='secure-store'?'closed':'working'});
    p.face([[x0,y0,wall],[x1,y0,wall],[x1,mid,top],[x0,mid,top]],roof[0],roof[3],.95,true);
    p.face([[x0,mid,top],[x1,mid,top],[x1,y1,wall],[x0,y1,wall]],roof[1],roof[3],.95,true);
    p.face([[x1,y0,wall],[x1,y1,wall],[x1,mid,top]],roof[2],roof[3],.85,true);
    p.face([[x0,y1,wall],[x0,y0,wall],[x0,mid,top]],roof[2],roof[3],.85,true);
    p.line([[x0,mid,top+.1],[x1,mid,top+.1]],'#ccd1c4',1.0);
    const loadingSide=p.co>=0?y1+.002:y0-.002;
    const lamps=(p.detail?[.18,.39,.61,.82]:[.30,.72])
      .map(x=>[[x-.020,loadingSide,wall-1.6],[x+.020,loadingSide,wall-1.6]]);
    lampStrip(p,lamps,'#ffd6a2',1.5,'warehouse');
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
      const lines=[],stops=[];
      for(let j=0;j<4;j++){const x=.44+j*.123;lines.push([[x,.787,3.94],[x,.935,3.94]]);}
      p.strokes(lines,C.amber,.8,.82);
      for(const x of [.448,.572,.82])stops.push([[x,.766,4.35],[x+.050,.766,4.35]]);
      p.strokes(stops,'#47505b',2.55);p.strokes(stops,'#d7c391',1.13);
    }
    if(p.detail)liftTruck();
  }
  function liftTruck(){
    const a=.624,v=.863,ground=4.05;
    p.box(a-.066,v-.044,a+.055,v+.04,ground+1.15,ground+4.3,M.copper,{roof:'#e3a745'});
    const nearY=v+(p.co>=0?.045:-.046);
    for(const x of [a-.04,a+.036]){
      const wheel=Array.from({length:10},(_,i)=>{
        const theta=i*Math.PI/5;return [x+.015*Math.cos(theta),nearY,ground+1.72+1.72*Math.sin(theta)];
      });
      p.face(wheel,'#17243a','#526173',.65);
    }
    const uprights=[];
    for(const u of [a-.044,a+.023])for(const w of [v-.033,v+.032])uprights.push([[u,w,ground+4.3],[u,w,ground+8.65]]);
    p.strokes(uprights,'#273b50',1.25);
    p.box(a-.052,v-.041,a+.03,v+.039,ground+8.4,ground+9.2,M.copper,{roof:'#efb654'});
    const forks=[];
    for(const d of [-.026,.026]){
      p.line([[a+.059,v+d,ground+8.8],[a+.061,v+d,ground+1.25]],'#849aa8',1.32);
      forks.push([[a+.064,v+d,ground+3.1],[a+.065,v+d,ground+1.62],[a+.137,v+d,ground+1.62]]);
    }
    forks.push([[a+.065,v-.028,ground+2.55],[a+.065,v+.028,ground+2.55]]);
    const d=forks.map(blade=>'M'+blade.map(pos=>p.point(pos).map(value=>value.toFixed(2)).join(',')).join('L')).join('');
    p.element('path',{d,fill:'none',stroke:'#c4c7af','stroke-width':p.pen*1.35,'stroke-linecap':'round',
      'stroke-linejoin':'round','pointer-events':'none','data-neo-lift':'fork'});
  }
  p.layer([[.495,.418,shed],[.26,.875,yard]]);
}

const districtPlans={
  twin:[ [.19,.38,.77,'shaft'],[.47,.40,1,'spire'],[.76,.39,.66,'shaft'],[.35,.76,.32,'court'],[.78,.74,.36,'court'] ],
  civic:[ [.2,.36,.51,'shaft'],[.51,.40,.90,'court'],[.813,.38,.62,'shaft'],[.29,.79,.34,'court'],[.73,.78,.39,'court'] ],
  harbor:[ [.19,.38,.57,'court'],[.43,.38,1,'spire'],[.77,.35,.72,'shaft'],[.32,.76,.30,'court'],[.70,.78,.43,'shaft'] ],
  terrace:[ [.19,.43,.62,'court'],[.46,.33,.93,'shaft'],[.76,.44,.69,'court'],[.31,.79,.37,'court'],[.67,.81,.39,'court'] ]
};
function plaza(p,type,accent){
  const x=.524,y=.785,deck=4.05;
  p.face([[x-.084,y-.118,deck],[x+.084,y-.118,deck],[x+.084,y+.12,deck],[x-.084,y+.12,deck]],
    type==='terrace'?'#345453':'#42516a','#536779',.55);
  if(type==='civic'){
    for(let i=0;i<3;i++){
      const dy=.06-i*.024;
      p.box(x-.078,y-.081,x+.078,y+dy,deck+i*1.1,deck+(i+1)*1.1,M.alloy);
    }
    const columns=[-.056,0,.056].map(dx=>[[x+dx,y-.016,7.35],[x+dx,y-.016,14.4]]);
    p.strokes(columns,'#c6c9bf',1.82);
    p.box(x-.081,y-.055,x+.081,y+.011,14.4,15.8,M.midnight,{strip:accent});
  }else if(type==='terrace'){
    for(const [u,v,h] of [[x-.035,y+.035,9.3],[x+.021,y-.069,12.4]]){
      p.box(u-.023,v-.028,u+.023,v+.028,deck,5.25,M.midnight);
      p.line([[u,v,5.2],[u,v,h-2]],'#7c7261',1.08);
      const skirt=ovalPlan(u,v,.026,.041,6);
      for(let j=0;j<skirt.length;j++){
        p.face([[...skirt[j],h-2.8],[...skirt[(j+1)%skirt.length],h-2.8],[u-.003,v,h]],j%2?'#4c9188':'#5fafa0','#39756f',.38,true);
      }
    }
  }else if(type==='twin'){
    const arch=Array.from({length:13},(_,i)=>{
      const angle=Math.PI*i/12;
      return [x+.065*Math.cos(angle),y-.014,deck+1+Math.sin(angle)*11.3];
    });
    p.strokes([arch],'#527689',2.55);
    p.neon([arch.slice(2,-2)],accent,.98);
    if(p.detail===2)for(const d of [-1,1])p.box(x+d*.064-.012,y-.037,x+d*.064+.012,y+.013,deck,6.45,M.steel);
  }else{
    const uprights=[x-.058,x+.058].map(u=>[[u,y,deck],[u,y,10.8]]);
    p.strokes(uprights,'#7f99a5',1.7);
    p.face([[x-.082,y-.058,11.8],[x+.082,y-.058,11.8],[x+.082,y+.036,10.9],[x-.082,y+.036,10.9]],
      '@canopyBlue','#81b7c1',.75);
    p.neon([[[x-.073,y+.037,10.9],[x+.073,y+.037,10.9]]],accent,1.02);
  }
  if(p.detail===2){
    p.strokes([-.052,-.026,0,.026,.052].map(dx=>[[x+dx,y+.079,deck+.12],[x+dx+.009,y+.104,deck+.12]]),'#a2acaf',.74,.8);
  }
}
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
          lampStrip(p,[[[x-u*.38,vFace,Math.max(8,upper*.46)],[x-u*.38,vFace,upper-1.0]]],hue,1.05,'district');
        }
      }
    }]);
  }
  if(p.detail>0&&(districtType==='twin'||districtType==='harbor')){
    parts.push([.607,.34,()=>p.box(.52,.333,.70,.386,top*.36,top*.44,M.glass,{strip:accent})]);
  }
  if(p.detail>0)parts.push([.524,.785,()=>plaza(p,districtType,accent)]);
  p.layer(parts);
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
  if(p.detail===2){
    const terrace=top*.88;
    p.box(.64,.36,.699,.485,terrace,terrace+2.35,M.steel);
    const grille=[.648,.662,.676,.69].map(x=>[[x,.376,terrace+2.45],[x,.467,terrace+2.45]]);
    p.strokes(grille,'#283d53',.88);
    p.strokes([[[.642,.53,terrace+.15],[.661,.53,terrace+4.4],[.68,.53,terrace+.15]],
      [[.661,.53,terrace+4.4],[.661,.53,terrace+7.6]]],'#a4b8c2',.93);
  }
}
function watchtower(p,top){
  p.pavement();
  p.solid(cutPlan(.23,.18,.77,.82,.22),3.8,10.4,M.steel);
  p.solid(cutPlan(.382,.319,.615,.69,.22),10.4,top*.66,M.glass,{bands:4,fins:3});
  if(p.detail>0){
    const ring=cutPlan(.15,.16,.85,.835,.26);
    p.solid(ring,top*.644,top*.665,M.alloy);
    if(p.detail===2){
      const z=top*.71;
      p.strokes(ring.map(([x,y])=>[[x,y,top*.665],[x,y,z]]),'#a6bbc1',.72);
      p.line([...ring,ring[0]].map(([x,y])=>[x,y,z]),'#abc1c5',.8);
    }
  }
  p.solid(cutPlan(.18,.20,.82,.80,.25),top*.66,top*.81,M.glass,{bands:1,fins:6,strip:C.amber});
  p.solid(cutPlan(.256,.244,.748,.746,.24),top*.81,top*.86,M.alloy);
  p.line([[.5,.49,top*.86],[.5,.49,top]],C.silver,1.5);
  const marker=p.circle([.5,.49,top],Math.max(1,Math.min(2.4,p.k*1.25)),C.amber);
  if(p.detail)marker.setAttribute('class','observation-beacon');
}
function studio(p,top){
  p.pavement();
  function wing(x0,y0,x1,y1,h){
    const u=(x1-x0)*.20;
    const plan=[[x0+u,y0],[x1,y0],[x1-u*.4,y1],[x0,y1]];
    p.solid(plan,4,h,M.glass,{windows:true,bands:2,fins:4,strip:C.pink});
    p.face([[x0+u,y0,h],[x1,y0,h],[x1-u*.4,y1,h+3],[x0,y1,h+3]],M.alloy[0],M.alloy[3],.95,true);
    if(p.detail===2){
      const z=v=>h+3*(v-y0)/(y1-y0)+.16, a=y0+(y1-y0)*.2,b=y0+(y1-y0)*.62;
      for(let j=0;j<3;j++){
        const x=x0+(x1-x0)*(.28+j*.2),w=(x1-x0)*.116;
        p.face([[x,a,z(a)],[x+w,a,z(a)],[x+w-u*.15,b,z(b)],[x-u*.15,b,z(b)]],'@glassRoof','#a1bfc5',.73,true);
      }
    }
  }
  p.layer([[.34,.40,()=>wing(.06,.12,.65,.64,top*.85)],
    [.67,.65,()=>wing(.35,.38,.95,.89,top*.57)]]);
  p.line([[.18,.13,top*.85],[.62,.13,top*.85]],C.ice,1.1);
}
function pavilion(p,top,hall){
  p.pavement();
  function lobby(){
    p.solid(cutPlan(.10,.10,.9,.71,.12),3.8,top*.72,M.glass,{bands:2,windows:true,fins:6});
    if(p.detail&&p.co>0){
      p.face([[.38,.713,4.2],[.62,.713,4.2],[.62,.713,top*.60],[.38,.713,top*.60]],'@canopyBlue','#aec9cd',.75);
      p.strokes([[[.5,.714,4.2],[.5,.714,top*.60]],[[.38,.714,top*.515],[.62,.714,top*.515]]],'#738c9f',.82);
    }
  }
  function portico(){
    if(p.detail){
      p.box(.30,.75,.70,.965,3.9,4.85,M.alloy);
      p.box(.35,.732,.65,.915,4.85,5.75,M.steel);
      p.neon([[[.365,.917,5.55],[.635,.917,5.55]]],hall?C.pink:C.aqua,1.18);
    }
    for(const x of [.15,.51,.84])p.box(x,.80,x+.026,.858,3.8,top*.75,M.alloy);
  }
  p.layer([[.50,.40,lobby],[.50,.81,portico]]);
  p.solid(cutPlan(.045,.06,.955,.9,.08),top*.72,top*.82,M.indigo,{strip:hall?C.pink:C.aqua});
  p.solid(cutPlan(.18,.125,.79,.60,.21),top*.82,top,M.glass,{roof:hall?'#7295a0':'#6698a2'});
  if(p.detail){
    const lines=[];
    for(const x of [.33,.47,.61])lines.push([[x,.14,top+.16],[x-.025,.58,top+.16]]);
    p.strokes(lines,C.silver,.8,.82);
  }
}
export function drawBuilding(group,n,profile,camera){
  const [kind,top]=profile,fn=sourceFunction(n),p=camera.painter||painter(group,n,camera);
  if(camera.elapsedMs!==undefined)p.elapsedMs=camera.elapsedMs;
  if(kind==='electronic-brain')p.brainRequest=camera.brainRequest;
  group.setAttribute('data-building',kind);
  switch(kind){
    case 'catalogue':case 'schedule':drawRecords(p,n,kind,camera.selected);break;
    case 'address-district':drawAddressDistrict(p,top);break;
    case 'data-switch':drawDataSwitch(p,top);break;
    case 'electronic-brain':drawElectronicBrain(p,top);break;
    case 'observation-hub':drawMonitoringHub(p,top);break;
    case 'showcase':drawNsudComplex(p,top);break;
    case 'station':station(p,top);break;
    case 'factory':factory(p,top,fn==='gate');break;
    case 'warehouse':warehouse(p,top,fn);break;
    case 'district':district(p,top,fn);break;
    case 'spire':drawSdrSpire(p,top,n);break;
    case 'beacon':signal(p,top);break;
    case 'highrise':highrise(p,top);break;
    case 'watchtower':watchtower(p,top);break;
    case 'studio':studio(p,top);break;
    case 'hall':case 'pavilion':pavilion(p,top,kind==='hall');break;
  }
}
