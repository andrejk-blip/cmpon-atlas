import {material as M, cutPlan} from '../neoseoul-geometry.js?v=sky1';
import {scheduleState} from './records-plan.js?v=modules1';

// The two occurrences have the same IDs in both editions of the component sheet.
export const CATALOGUE_ID = 'd18SSjL6e1AbpBjwYEWA-23';
export const SCHEDULE_ID = 'HVFeYzdVxzm8WvUPpK7o-1';
const catalogueProfile = ['catalogue', 64];
const scheduleProfile = ['schedule', 61];
export function recordProfile(node) {
  if (node?.id === CATALOGUE_ID) return catalogueProfile;
  if (node?.id === SCHEDULE_ID) return scheduleProfile;
}

// These samples belong to the demonstration, separately from the source diagram and the working copy.
export const samples = [
  {type:'Справочник', pages:[
    {title:'Плоский справочник адресов', fields:[['Идентификатор','А-001'],['Адрес','ул. Примерная, д. 1']]},
    {title:'Типы улиц', fields:[['Код','01'],['Наименование','Улица']]}
  ]},
  {type:'Классификатор', pages:[
    {title:'Территориальные единицы', fields:[['Код','01'],['Наименование','Территория А']]},
    {title:'Типы населённых пунктов', fields:[['Код','02'],['Наименование','Посёлок']]}
  ]},
  {type:'Документ', pages:[
    {title:'Паспорт справочника', fields:[['Раздел','Состав записей'],['Содержание','Описание полей и порядок обновления']]},
    {title:'Лист изменений', fields:[['Раздел','Новая редакция'],['Содержание','Перечень изменённых записей']]}
  ]}
];
const catalogues = new WeakMap();
export function recordState(node) {
  if (node.id === SCHEDULE_ID) return scheduleState();
  if (!catalogues.has(node)) catalogues.set(node,{entry:0,pages:[0,0,0],browsed:false});
  return catalogues.get(node);
}

export function recordVisualVersion(node) {
  if(node.id===SCHEDULE_ID)return scheduleState().version;
  if(node.id===CATALOGUE_ID) {
    const state=recordState(node);
    return state.entry+'-'+state.pages.join('')+'-'+Number(state.browsed);
  }
  return '';
}

const svgNS = 'http://www.w3.org/2000/svg';
const materials = {
  oak:['#916948','#80563f','#553c37','#ab8972'],
  bronze:['#c29b67','#a57a4c','#795b42','#d9b780'],
  apron:['#2e5a59','#2c4449','#20373e','#7c9f96'],
  fjord:['#54888b','#3e656f','#294b56','#86b0ac']
};
const bookColors = ['#57998e','#c37c55','#737fa8'];
const tabColors = ['#b2dfc1','#ffcb8b','#c7cfee'];
function svg(parent, name, attributes, text) {
  const node=document.createElementNS(svgNS,name);
  for(const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
  if(text !== undefined) node.textContent=text;
  parent.append(node);
  return node;
}

// Draw the printed surface in paper coordinates. Cull the back side and keep the text upright in the world.
function sheetSurface(p, tl, tr, bl, width, height, attributes) {
  const a=p.point(tl), b=p.point(tr), c=p.point(bl);
  const ax=(b[0]-a[0])/width, ay=(b[1]-a[1])/width;
  const bx=(c[0]-a[0])/height, by=(c[1]-a[1])/height;
  if(ax*by-ay*bx<=.00005) return null;
  return p.element('g', {
    transform:'matrix('+[ax,ay,bx,by,a[0],a[1]].map(v=>v.toFixed(5)).join(' ')+')',
    'pointer-events':'none','aria-hidden':'true',...attributes
  });
}

function drawers(p) {
  const near=p.co>=0?.887:.113, inset=p.co>=0?-.002:.002;
  p.solid(cutPlan(.047,.11,.953,.89,.075),4,18,materials.oak,{rim:'#bb9b77'});
  const fronts=[],handles=[],labels=[];
  for(let i=0;i<5;i++) {
    const l=.095+i*.165, r=l+.149, mid=(l+r)/2;
    fronts.push([[l,near,5.6],[r,near,5.6],[r,near,16.3],[l,near,16.3],[l,near,5.6]]);
    if(p.detail) handles.push([[mid-.022,near-inset,8.2],[mid-.022,near-inset,9.2],[mid+.022,near-inset,9.2],[mid+.022,near-inset,8.2]]);
    labels.push([[mid-.030,near-inset,13.3],[mid+.030,near-inset,13.3]]);
  }
  p.strokes(fronts,'#4e3933',.95);
  p.strokes(handles,'#e1c397',1.25);
  p.strokes(labels,'#f1ddb3',2.45);
  p.solid(cutPlan(.035,.09,.965,.91,.065),17.9,19.5,materials.bronze);
  p.box(.065,.14,.935,.85,19.45,20.7,materials.apron);
  if(p.detail) {
    const guides=[];
    for(const y of [.235,.46,.66]) {
      guides.push([[.082,y-.029,20.8],[.918,y-.029,20.8]],[[.082,y+.029,20.8],[.918,y+.029,20.8]]);
    }
    p.strokes(guides,'#b99364',.94);
  }
}

// Each divider is a single notched outline; the pale sheet, printed rules and stepped tabs
// remain distinguishable even when the outlines have shrunk to a few screen pixels.
function folder(p, index, state, selected) {
  const row=[.235,.46,.66][index], left=.101+index*.014, right=.9-index*.017;
  const active=index===state.entry, high=[56.5,47,37.5][index]+(active&&selected?3:0);
  const tabX=left+(right-left)*[.06,.40,.71][index], tabWidth=.174;
  const points=[[left,20],[right,20],[right,high],[tabX+tabWidth+.021,high],
    [tabX+tabWidth,high+4.4],[tabX+.010,high+4.4],[tabX,high],[left,high]];
  const facing=p.co>=0?1:-1, front=row+facing*.022, back=row-facing*.022;
  const edge=(x,z)=>[x,front,z];
  // The bevel follows the notch around the tab; its light strip survives at overview scale.
  for(let i=2;i<points.length-1;i++) {
    const [x,z]=points[i], [u,h]=points[i+1];
    p.face([[x,back,z],[u,back,h],[u,front,h],[x,front,z]],tabColors[index]);
  }
  const x0=left+.044, x1=right-.044, z0=22.3, z1=high-2.2;
  if(p.orbitMesh) {
    // Print both physical sides once; the depth buffer chooses the visible pages as the camera turns.
    for(const sign of [-1,1]) {
      const y=row+sign*.022, printed=y+sign*.004, left=sign>0?x0:x1, span=(x1-x0)*sign;
      const at=(u,z)=>[left+span*u,printed+sign*.003,z];
      p.face(points.map(([x,z])=>[x,y,z]),bookColors[index],tabColors[index],.82);
      p.face([[x0,printed,z0],[x1,printed,z0],[x1,printed,z1-.8],[x0,printed,z1]],'#eee1c1');
      const rule=(u,v,z)=>[at(u,z),at(v,z)];
      p.strokes([rule(.12,.55,z1-2.25),rule(.12,.85,z1-4.3),rule(.12,.63,z1-6.1)],'#778b76',1.14);
    }
    return;
  }
  p.face(points.map(([x,z])=>edge(x,z)),bookColors[index],active&&selected?'#fff0c8':'#c6bda1',.84);
  p.line([edge(tabX+.021,high+2.3),edge(tabX+tabWidth-.022,high+2.3)],tabColors[index],1.6);
  p.face([edge(x0,z0),edge(x1,z0),edge(x1,z1-2.6),edge(x1-.028,z1),edge(x0,z1)],
    index===1?'#ead6ae':'#f1e5c7','#bbbc9b',.52);
  p.line([edge(x1-.028,z1),edge(x1-.028,z1-2.6),edge(x1,z1-2.6)],'#b6aa89',.65);
  const xl=facing>0?x0:x1, xr=facing>0?x1:x0;
  const page=sheetSurface(p,edge(xl,z1-.4),edge(xr,z1-.4),edge(xl,z0),100,24,
    {'data-catalogue-card':index,'data-open':active&&selected?'true':'false'});
  if(!page)return;
  svg(page,'path',{d:'M5 5.2H10M5 8.3H10',stroke:'#607b73','stroke-width':1.32});
  if(p.detail===2) {
    const title=samples[index].pages[state.pages[index]].title;
    svg(page,'text',{x:14,y:7.8,fill:'#354c4a','font-family':'"IBM Plex Sans",sans-serif','font-weight':650,'font-size':5.3},samples[index].type);
    svg(page,'text',{x:14,y:13.6,fill:'#54695e','font-family':'"IBM Plex Sans",sans-serif','font-size':3.75},title);
    svg(page,'path',{d:index===2?'M14 17H78M14 20.2H66':'M14 17H79M14 20.2H64M57 15.4V21.3',fill:'none',stroke:'#9ba48e','stroke-width':.85});
  } else {
    svg(page,'path',{d:'M14 6.7H51',fill:'none',stroke:'#617c70','stroke-width':1.8});
    svg(page,'path',{d:'M14 12H83M14 15.8H66',fill:'none',stroke:'#9ba48e','stroke-width':.85});
  }
}
function readingDesk(p, selected, entry) {
  const y0=.725, y1=.892;
  // The open volume rests on the entrance desk, in front of the last row.
  const x0=.31,x1=.69,mid=.5, gutter=22.2, lip=25.4;
  p.box(x0-.025,y0-.016,x1+.025,y1+.015,19.6,21.5,materials.apron);
  for(const [a,b] of [[x0,mid],[x1,mid]]) {
    p.face([[a,y0,lip],[b,y0,gutter],[b,y1,gutter],[a,y1,lip]],'#f6e8c8','#a08f71',.65);
  }
  if(p.detail) {
    const rules=[];
    for(let i=1;i<=3;i++) {
      const v=y0+(y1-y0)*i/4;
      rules.push([[x0+.025,v,lip-.38],[mid-.02,v,gutter+.35]],[[mid+.02,v,gutter+.35],[x1-.035,v,lip-.50]]);
    }
    p.strokes(rules,'#a8a994',.62);
  }
  p.line([[mid,y0,gutter+.12],[mid,y1,gutter+.12]],selected?bookColors[entry]:'#a78971',1.2);
}
function drawCatalogue(p, state, selected) {
  p.pavement(M.midnight);
  drawers(p);
  p.layer([[.5,.235,()=>folder(p,0,state,selected)],[.5,.46,()=>folder(p,1,state,selected)],
    [.5,.66,()=>folder(p,2,state,selected)],[.5,.81,()=>readingDesk(p,selected,state.entry)]]);
}

function schedulePage(p, tl, tr, bl, state, side) {
  if(p.orbitMesh) {
    const at=(x,y,offset=.13)=>tl.map((v,i)=>v+(tr[i]-v)*x/120+(bl[i]-v)*y/56+(i===2?offset:0));
    const strip=(x,y,w,h,ink,lift)=>p.face([at(x,y,lift),at(x+w,y,lift),at(x+w,y+h,lift),at(x,y+h,lift)],ink);
    strip(0,0,120,56,'#efe3c5',0);strip(1.6,1.6,116.8,7.2,'#315e60',.14);
    const grid=[];
    for(let i=0;i<=4;i++) {
      grid.push([at(41+18.45*i,10),at(41+18.45*i,53)],[at(4,17.4+i*8.6),at(116,17.4+i*8.6)]);
    }
    p.strokes(grid,'#9aa99b',.72);
    const start=Math.max(0,Math.min(state.active-2,state.works.length-4));
    const visible=state.works.slice(start,start+4);
    visible.forEach((work,i)=>{
      const y=22.1+i*8.6, ink=work.done?'#357969':'#b36642';
      strip(7,y-2.2,4.4,4.4,work.done?ink:'#a7aaa0',.29);
      strip(14,y-.5,i%2?17:20,1.0,'#84958c',.23);
      strip(43.2+(work.week-1)*18.45,y-1.95,14.05,3.9,ink,.25);
      if(work.done)p.line([at(7.7,y,.40),at(8.7,y+1.2,.40),at(10.9,y-1.25,.40)],'#fff4d9',1.12);
    });
    return;
  }
  const panel=sheetSurface(p,tl,tr,bl,120,56,{'data-schedule-face':side});
  if(!panel)return;
  svg(panel,'rect',{x:0,y:0,width:120,height:56,rx:1.55,fill:'#f1e6c9',stroke:'#b89b72','stroke-width':1.45});
  svg(panel,'path',{d:'M2 9H118V4Q118 2 116 2H4Q2 2 2 4Z',fill:'#305e60'});
  if(p.detail===2) {
    svg(panel,'text',{x:6,y:7.5,fill:'#f1ecd4','font-family':'"IBM Plex Sans",sans-serif','font-weight':650,'font-size':4.7},'ФПСР');
  } else svg(panel,'path',{d:'M6 5.6H24',stroke:'#cfdfc9','stroke-width':1.7});
  const column=18.45, first=41, right=first+4*column;
  const rules=['M4 17.4H116'];
  for(let i=0;i<=4;i++)rules.push('M'+(first+i*column)+' 10.5V53');
  for(let i=0;i<4;i++) {
    const mid=first+(i+.5)*column;
    if(p.detail===2) svg(panel,'text',{x:mid,y:14.9,fill:'#547073','font-size':3.7,'font-weight':620,'font-family':'"IBM Plex Sans",sans-serif','text-anchor':'middle'},String(i+1));
    else rules.push('M'+(mid-2)+' 13h4');
    rules.push('M4 '+(26+i*8.6)+'H116');
  }
  svg(panel,'path',{d:rules.join(''),stroke:'#9caba1','stroke-width':.65,fill:'none'});
  const start=Math.max(0,Math.min(state.active-2,state.works.length-4));
  const shown=state.works.slice(start,start+4);
  shown.forEach((work,i)=>{
    const y=22.1+i*8.6, ink=work.done?'#357969':'#b36642';
    const line=svg(panel,'g',{'data-work':start+i,'data-work-id':work.id,'data-done':String(work.done)});
    if(start+i===state.active)svg(line,'path',{d:'M3 '+(y-3.1)+'v6.2',fill:'none',stroke:'#3c8791','stroke-width':1.8});
    svg(line,'rect',{x:7,y:y-2.2,width:4.4,height:4.4,rx:.7,fill:work.done?ink:'#e9e3ce',stroke:ink,'stroke-width':.72});
    if(work.done)svg(line,'path',{d:'M7.8 '+y+'l.94 1.0 2.0 -2.3',stroke:'#fcf5dd','stroke-width':.88,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'});
    if(p.detail===2) {
      const short=work.title.length>13?work.title.slice(0,12)+'…':work.title;
      svg(line,'text',{x:13,y:y+1.15,fill:'#395554','font-family':'"IBM Plex Sans",sans-serif','font-size':3.25},short);
    } else svg(line,'path',{d:'M14 '+y+'h'+(i%2?15:19),stroke:'#84958c','stroke-width':1.12});
    const x=first+(work.week-1)*column+2.2, width=Math.min(right-x-2,column-4.4);
    svg(line,'rect',{x,y:y-1.95,width,height:3.9,rx:1.5,fill:ink});
  });
}
function binding(p) {
  // Three brass wire loops bind the two leaves at their common ridge.
  const loops=[];
  for(const x of [.21,.51,.80]) {
    const points=[];
    for(let i=0;i<=10;i++) {
      const a=i/10*Math.PI;
      points.push([x,.45+Math.cos(a)*.057,54.1+Math.sin(a)*6.55]);
    }
    loops.push(points);
  }
  p.strokes(loops,'#6d5640',2.55);
  p.strokes(loops,'#ecc587',1.55);
}
function drawSchedule(p, state) {
  p.pavement(M.midnight);
  p.solid(cutPlan(.055,.105,.945,.94,.085),3.7,7.4,materials.fjord,{rim:'#b1c7bb'});
  const ridge=.45,front=.875,back=.14,x0=.083,x1=.917,top=55,foot=15;
  for(const x of [.104,.866]) p.box(x,.13,x+.029,.90,7.3,15.2,materials.bronze);
  for(const x of [x0,x1]) {
    p.face([[x,back,foot],[x,ridge,top],[x,front,foot]],'@glassShade','#8ea8a0',.85);
    if(p.detail) {
      const rim=[[x,back+.055,foot+1],[x,ridge,top-5],[x,front-.066,foot+1]];
      p.strokes([rim,[[x,back+.032,foot+1.5],[x,front-.037,foot+1.5]]],'#92aaa0',.84);
      const mullions=[], transoms=[];
      for(const v of [.25,.375,.5,.625,.75]) {
        const roof=v<ridge?(v-back)/(ridge-back):(front-v)/(front-ridge);
        mullions.push([[x,v,foot+2.4],[x,v,foot+(top-foot)*roof-3.3]]);
      }
      for(const fraction of [.21,.45,.69]) {
        const left=back+(ridge-back)*fraction+.025, right=front-(front-ridge)*fraction-.036;
        transoms.push([[x,left,foot+(top-foot)*fraction],[x,right,foot+(top-foot)*fraction]]);
      }
      p.strokes(mullions,'#739c9d',.78);
      p.strokes(transoms,'#6b8f94',.72);
      p.line([[x,back+.108,foot+4.4],[x,back+.214,foot+4.4]],'#d6ba88',1.25);
    }
  }
  function leaf(y, side) {
    const reverse=side==='back', l=reverse?x1:x0, r=reverse?x0:x1;
    const t=[l,ridge,top], u=[r,ridge,top], v=[l,y,foot];
    schedulePage(p,t,u,v,state,side);
  }
  p.layer([[.5,(front+ridge)/2,()=>leaf(front,'front')],[.5,(back+ridge)/2,()=>leaf(back,'back')]]);
  binding(p);
}

export function drawRecords(p, node, kind, selected=false) {
  const state=recordState(node);
  if(kind==='catalogue') drawCatalogue(p,state,selected||state.browsed);
  if(kind==='schedule') drawSchedule(p,state);
}
