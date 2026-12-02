'use strict';

// The city is a schematic view of the 11 November component drawing. Functional blocks
// retain their catalogue IDs. External parties, stores, the gateway and the two SDR
// contours have distinct outlines. Streets carry only explicitly documented exchanges.
const cityBounds = [0, 0, 1510, 1000];
const cityDistricts = {
  channels: {name:'Контур доступа', box:[219,26,881,120], color:'access'},
  collection: {name:'Кабинеты и сбор', box:[213,230,671,144], color:'collect'},
  service: {name:'Персонал и документы',box:[903,230,376,144],color:'common'},
  protected: {name:'Защищённая часть СДР',box:[213,408,327,236],color:'protected'},
  border: {name:'Межконтурный обмен',short:'Граница контуров',box:[556,408,182,236],color:'border'},
  production: {name:'Обработка и выдача результатов',box:[755,408,524,236],color:'common'},
  registers: {name:'Данные и реестры',box:[213,693,447,244],color:'common'},
  planning: {name:'Планирование и проектирование',box:[677,693,345,244],color:'common'},
  open: {name:'СДР открытого контура',box:[1039,693,240,244],color:'open'}
};

// x, y, width, height describe the front of the building; labels are deliberately
// abbreviated on the map only. The accessible name and details use the full title.
const cityBuildings = {
  access:     ['channels',552,84,191,47,['Управление','доступом · IAM']],
  'lk-public':['collection',234,294,143,53,['ЛК','респондента']],
  collection: ['collection',399,294,134,53,['Сбор']],
  ocr:        ['collection',555,294,118,53,['OCR']],
  'lk-staff': ['collection',695,294,161,53,['ЛК сотрудника']],
  staff:      ['service',922,294,176,53,['Временный','персонал']],
  sign:       ['service',1124,294,128,53,['ОЮЗД']],
  secure:     ['protected',235,492,144,65,['Защищённый','СДР']],
  vault:      ['protected',402,492,113,65,['ХД СДР']],
  gateway:    ['border',575,492,140,65,['Шлюз и СДР','(обработка)']],
  processing: ['production',773,472,137,53,['Обработка']],
  publish:    ['production',932,472,146,53,['Распространение','данных']],
  portal:     ['production',1100,472,153,53,['Портал ОСИ','ЕМИСС 2.0']],
  analytics:  ['production',773,563,137,53,['Аналитика']],
  quality:    ['production',932,563,146,53,['Мониторинг']],
  nsud:       ['production',1100,563,153,53,['Витрина НСУД']],
  'admin-data':['registers',239,753,189,56,['Административные','и большие данные']],
  store:      ['registers',450,753,178,56,['Хранилище данных']],
  nsi:        ['registers',239,848,189,56,['НСИ']],
  rp:         ['registers',450,848,178,56,['Реестр показателей']],
  fpsr:       ['planning',698,753,131,56,['ФПСР']],
  design:     ['planning',851,753,143,56,['Проектирование']],
  ron:        ['planning',698,848,296,56,['Реестр объектов наблюдения']],
  open:       ['open',1063,757,189,57,['Открытый СДР']]
};
const cityOuter = {
  ern:{name:'ЕРН',box:[17,470,158,58],lines:['ЕРН'],desc:'Источник сведений ЕРН для защищённой обработки.'},
  suppliers:{name:'Источники административных данных',box:[17,693,158,142],lines:['ГАР · СФР','ЕДН · МВД','Минсельхоз'],desc:'На исходной схеме потоки ГАР, СФР, ЕДН, МВД и Минсельхоза России связаны с компонентом АД и БД. ЕРН имеет отдельный путь.'},
  archive:{name:'Архивы прошлых переписей',box:[17,853,158,77],lines:['Архивы прошлых','переписей'],desc:'Первоначальный перенос исторических данных в ХД.'},
  sur:{name:'СУР',box:[1121,71,157,60],lines:['СУР'],desc:'Внешняя система управления ресурсами. Передаёт признак наличия договора по схеме.'},
  recipients:{name:'Получатели результатов',box:[1327,459,164,143],lines:['Потребители ОСИ','ЛК на ЕПГУ','Системы ФОИВ','Сайт ТОГС'],desc:'Потребители ОСИ, ЛК на ЕПГУ, системы ФОИВ и сайт ТОГС используют разные каналы получения результатов.'}
};
const cityContextLabels = {
  channels:[[242,65,'Респондент'],[242,96,'ЕСИА · региональные'],[242,117,'порталы · ЕПГУ'],[775,69,'Полевой персонал'],[775,99,'Web · мобильное приложение']],
  protected:[[234,598,'Идентифицирующие данные ЕРН'],[234,621,'Доступ по отдельному назначению']],
  border:[[578,598,'Обезличивание']],
  open:[[1063,852,'ВСТЕ · адреса'],[1063,876,'Д/Х · семейные ячейки'],[1063,900,'Совокупности и выборки']]
};

// A pair may represent a group of endpoints only where the drawing explicitly
// terminates at the containing frame (open SDR, staff registers, secure processing).
const cityFlows = [
  ['ern','secure','Сведения ЕРН для защищённой обработки'],
  ['suppliers','admin-data','Адреса, актовые записи и административные сведения'],
  ['archive','store','Перенос исторических массивов'],
  ['sur','staff','Признак наличия договора'],
  ['lk-public','collection','Первичные данные с ПДн'],
  ['lk-staff','collection','Данные полевого опроса'],
  ['lk-staff','ocr','Бумажные анкеты для распознавания'],
  ['ocr','collection','Результат распознавания'],
  ['collection','gateway','Первичные данные с ПДн для обработки в СДР'],
  ['gateway','vault','Обогащение первичными данными'],
  ['gateway','processing','Обезличенные ПИФ и ОИФ'],
  ['gateway','store','Данные после обработки в СДР'],
  ['processing','analytics','Микроданные'],
  ['processing','publish','Микроданные и итоговые таблицы'],
  ['processing','store','Хранение результатов обработки'],
  ['store','publish','Шаблоны формирования запросов'],
  ['publish','portal','Результаты для Портала ОСИ / ЕМИСС 2.0'],
  ['publish','nsud','Результаты для витрины НСУД'],
  ['portal','lk-public','Микроданные'],
  ['portal','recipients','Потребители официальной статистической информации'],
  ['nsud','recipients','ЛК на ЕПГУ и информационные системы ФОИВ'],
  ['publish','recipients','Сайт ТОГС'],
  ['admin-data','nsi','Справочные сведения'],
  ['nsi','open','Адреса'],
  ['nsi','gateway','Справочные данные'],
  ['fpsr','design','Карточка обследования и календарный план'],
  ['nsi','design','Справочники'],
  ['rp','design','Показатели и вопросы'],
  ['ron','design','Объекты наблюдения'],
  ['open','design','Выборочная совокупность']
];
const cityDefaultRoads = new Set(['ern/secure','lk-public/collection','ocr/collection','gateway/processing','processing/publish','publish/portal','fpsr/design','admin-data/nsi']);
const cityPlaces = Object.fromEntries([
  ...Object.entries(cityBuildings).map(([k,b])=>[k,b.slice(1,5)]),
  ...Object.entries(cityOuter).map(([k,o])=>[k,o.box])
]);
function cityTargetName(k){return data.components[k]?.name || cityOuter[k]?.name || '';}
function cityViewUrl(p, patch) {
  const values={...p,...patch,mode:"city"};delete values.id;
  return url('map',values);
}
function cityText(x,y,lines,cls,dy=21,extra=''){
  return '<text x="'+x+'" y="'+y+'" class="'+cls+'" '+extra+'>'+lines.map((s,i)=>'<tspan x="'+x+'" dy="'+(i?dy:0)+'">'+esc(s)+'</tspan>').join('')+'</text>';
}
function cityZoneMarkup([id,d],p) {
  const [x,y,w,h]=d.box, cameraZone=id===p.zone && !p.component;
  const titleY=y+(id==='channels'?24:29);
  return '<g class="city-zone cz-'+d.color+(cameraZone?' cz-chosen':'')+'">'+
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10"/>'+
    '<a href="'+esc(cityViewUrl(p,{zone:id,component:'',external:''}))+'" aria-label="Приблизить: '+esc(d.name)+'">'+
    cityText(id==='channels'?x+330:x+14,titleY,[d.short||d.name],'city-zone-title',18,'data-fit="'+(w-24)+'"')+'</a>'+
    (cityContextLabels[id]||[]).map(([tx,ty,t])=>cityText(tx,ty,[t],'city-context')).join('')+'</g>';
}
function cityBuildingMarkup([id,b], p){
  const [district,x,y,w,h,lines]=b;
  const role=data.roles[p.role] ? p.role : '';
  const status=role ? operation(role,id)?'op':casesFor(id,role).length?'uc':'dim':'';
  const selected=p.component===id;
  const depth=7, left=-depth;
  const right= w+depth;
  const lift=11;
  const face='M0 0 H'+w+' V'+h+' H0 Z';
  const roof='M0 0 L'+depth+' '+(-lift)+' H'+right+' L'+w+' 0 Z';
  const side='M'+w+' 0 l'+depth+' '+(-lift)+' v'+h+' l'+left+' '+lift+' Z';
  const cls='city-building cb-'+cityDistricts[district].color+(status?' cb-'+status:'')+(selected?' cb-selected':'');
  const label=cityTargetName(id);
  const textY=h/2+6-(lines.length-1)*10;
  return '<a class="'+cls+'" transform="translate('+x+' '+y+')" href="'+esc(cityViewUrl(p,{component:id,external:''}))+'" aria-label="'+esc(label)+'"'+(selected?' aria-current="true"':'')+'><title>'+esc(label)+'</title>'+
    '<path class="cb-shadow" d="'+face+'" transform="translate(4 5)"/><path class="cb-roof" d="'+roof+'"/><path class="cb-side" d="'+side+'"/><path class="cb-front" d="'+face+'"/>'+
    cityText(w/2,textY,lines,'city-block-label',21,'text-anchor="middle" data-fit="'+(w-12)+'"')+
    (role && status!=='dim'?'<circle class="cb-marker" cx="8" cy="8" r="4"/>':'')+'</a>';
}
function cityOuterMarkup([id,c],p){
  const [x,y,w,h]=c.box;
  return '<a href="'+esc(cityViewUrl(p,{external:id,component:''}))+'" aria-label="'+esc(c.name)+'" class="city-outer'+(p.external===id?' co-selected':'')+'"><title>'+esc(c.name)+'</title><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8"/>'+
    cityText(x+w/2,y+h/2+6-(c.lines.length-1)*11,c.lines,'city-external-label',22,'text-anchor="middle" data-fit="'+(w-14)+'"')+'</a>';
}
function cityRoadPorts(box){
  const [x,y,w,h]=box;
  return [[x,y+h/2,-1,0],[x+w+7,y+h/2,1,0],[x+w/2,y-9,0,-1],[x+w/2,y+h,0,1]];
}
const cityRouteCache=new Map();
function cityRoute(from,to){
  const key=from+'/'+to;
  if(cityRouteCache.has(key))return cityRouteCache.get(key);
  const obstacles=Object.values(cityPlaces).map(([x,y,w,h])=>[x-3,y-13,x+w+10,y+h+3]);
  const lanesX=[188,387,543,548,681,745,916,1090,1311],
    lanesY=[157,207,389,451,544,659,676,738,825,961];
  const endsA=cityRoadPorts(cityPlaces[from]),endsB=cityRoadPorts(cityPlaces[to]);
  let best,scoreBest=Infinity;
  function candidate(route){
    const points=route.filter((p,i)=>!i||p[0]!==route[i-1][0]||p[1]!==route[i-1][1]);
    for(let i=1;i<points.length-1;i++){
      const [x,y]=points[i],[px,py]=points[i-1],[nx,ny]=points[i+1];
      if((x-px)*(nx-x)+(y-py)*(ny-y)<0)return;
    }
    let score=points.length*7;
    for(let i=1;i<points.length;i++){
      const [x1,y1]=points[i-1],[x2,y2]=points[i];
      score+=Math.abs(x1-x2)+Math.abs(y1-y2);
      if(score>=scoreBest)return;
      if(i===1||i===points.length-1)continue;
      for(const [l,t,r,b] of obstacles) {
        const intersects=x1===x2 ? x1>l&&x1<r&&Math.min(y1,y2)<b&&Math.max(y1,y2)>t :
          y1>t&&y1<b&&Math.min(x1,x2)<r&&Math.max(x1,x2)>l;
        if(intersects)score+=5000;
      }
    }
    if(score<scoreBest){scoreBest=score;best=points;}
  }
  for(const [ax,ay,adx,ady] of endsA)for(const [bx,by,bdx,bdy] of endsB){
    const a=[ax,ay],b=[bx,by],a1=[ax+adx*14,ay+ady*14],b1=[bx+bdx*14,by+bdy*14];
    if((ax===bx&&adx===0&&bdy===-ady&&Math.sign(by-ay)===ady)||(ay===by&&ady===0&&bdx===-adx&&Math.sign(bx-ax)===adx)){
      // Direct ports are useful for short gaps, but must not cross an intervening building.
      const free=Object.entries(cityPlaces).filter(([id])=>id!==from&&id!==to).every(([,box])=>{
        const [x,y,w,h]=box;
        return ax===bx ? ax<x||ax>x+w+7||Math.max(ay,by)<y-11||Math.min(ay,by)>y+h : ay<y-11||ay>y+h||Math.max(ax,bx)<x||Math.min(ax,bx)>x+w+7;
      });
      if(free)candidate([a,b]);
    }
    candidate([a,a1,[a1[0],b1[1]],b1,b]);candidate([a,a1,[b1[0],a1[1]],b1,b]);
    for(const x of lanesX)candidate([a,a1,[x,a1[1]],[x,b1[1]],b1,b]);
    for(const y of lanesY)candidate([a,a1,[a1[0],y],[b1[0],y],b1,b]);
  }
  // Round orthogonal corners while keeping the final segment tangent to its port.
  let path='M'+best[0].join(' ');
  for(let i=1;i<best.length-1;i++){
    const [x,y]=best[i],[px,py]=best[i-1],[nx,ny]=best[i+1];
    const radius=Math.min(5,Math.hypot(x-px,y-py)/2,Math.hypot(nx-x,ny-y)/2);
    path+=' L'+(x+Math.sign(px-x)*radius)+' '+(y+Math.sign(py-y)*radius)+
      ' Q'+x+' '+y+' '+(x+Math.sign(nx-x)*radius)+' '+(y+Math.sign(ny-y)*radius);
  }
  path+=' L'+best[best.length-1].join(' ');
  cityRouteCache.set(key,path);return path;
}
function cityRoadMarkup(flow,chosen){
  const [from,to,desc]=flow;
  const mode=to===chosen?'incoming':from===chosen?'outgoing':'neutral';
  return '<path class="city-road cr-'+mode+'" d="'+cityRoute(from,to)+'" marker-end="url(#city-arrow-'+mode+')"><title>'+esc(cityTargetName(from)+' → '+cityTargetName(to)+'. '+desc)+'</title></path>';
}
function cityRoadList(id,p){
  const selected=cityFlows.filter(([a,b])=>a===id||b===id);
  if(!selected.length)return '';
  return '<section class="city-relations"><h3>Потоки на исходной схеме</h3><ul>'+selected.map(([a,b,d])=>{
    const incoming=b===id,other=incoming?a:b;
    const dest=cityOuter[other]?{external:other,component:'',zone:'all'}:{component:other,external:'',zone:'all'};
    return '<li><span class="city-direction">'+(incoming?'Приём от':'Передача в')+'</span><a href="'+esc(cityViewUrl(p,dest))+'">'+esc(cityTargetName(other))+'</a><small>'+esc(d)+'</small></li>';
  }).join('')+'</ul></section>';
}
const cityFrames={
  all:cityBounds,protected:[182,389,576,286],open:[1005,669,305,290],channels:[192,2,1127,396],
  collection:[185,204,724,194],service:[873,203,431,198],border:[525,382,242,291],
  production:[730,382,578,286],registers:[184,664,506,307],planning:[651,664,401,307]
};
const cityViewNames={
  all:'Вся карта',channels:'Каналы и кабинеты',collection:'Кабинеты и сбор',service:'Персонал и документы',
  protected:'Защищённая часть и шлюз',border:'Межконтурный обмен',production:'Обработка и выдача',
  registers:'Данные и реестры',planning:'Планирование',open:'Открытая часть СДР'
};
function cityRoleMarker(p){
  if(!p.role || typeof roleAvatar!=='function')return '';
  const direct=data.roles[p.role].links.map(([k])=>k).filter(k=>cityBuildings[k]);
  const id=p.component ? (direct.includes(p.component)||casesFor(p.component,p.role).length?p.component:'') :
    (!p.external ? direct.find(k=>p.zone==='all'||cityBuildings[k][0]===p.zone) : '');
  if(!id||!cityBuildings[id])return '';
  const [,x,y,w]=cityBuildings[id],markerX=x+w-6,markerY=y-52;
  return '<g class="city-actor" aria-hidden="true" pointer-events="none" transform="translate('+markerX+' '+markerY+')"><ellipse cx="22" cy="45" rx="14" ry="3" fill="#354541" opacity=".22"/><foreignObject x="0" y="0" width="46" height="48"><div xmlns="http://www.w3.org/1999/xhtml" class="city-character">'+roleAvatar(p.role,{size:'city'})+'</div></foreignObject></g>';
}
function cityMapSvg(p){
  const chosen=p.component||p.external;
  const roleComponents=new Set(data.roles[p.role]?.links.map(([id])=>id)||[]);
  const roads=p.roads==='off'?[]:cityFlows.filter(([a,b])=>chosen?a===chosen||b===chosen:p.role?roleComponents.has(a)||roleComponents.has(b):cityDefaultRoads.has(a+'/'+b));
  return '<svg class="city-svg" viewBox="'+cityFrames[p.zone||'all'].join(' ')+'" role="group" aria-labelledby="city-title city-desc">'+
    '<title id="city-title">Карта компонентов ГИС ЦАП для ЦМПОН</title><desc id="city-desc">Компоненты размещены внутри границы ГИС ЦАП и разделены по назначению. Слева источники, справа потребители. Выбор здания открывает операции, сценарии и потоки.</desc>'+
    '<defs>'+[['-neutral','#415e77'],['-incoming','#175098'],['-outgoing','#a3450b']].map(([s,c])=>'<marker id="city-arrow'+s+'" viewBox="0 0 9 9" refX="8" refY="4.5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M1 1L8 4.5L1 8Z" fill="'+c+'"/></marker>').join('')+'</defs>'+
    '<rect class="city-boundary" x="195" y="175" width="1103" height="784" rx="14"/>'+
    cityText(214,211,['ГИС ЦАП'],'city-system-title')+
    cityText(20,428,['Внешние','источники'],'city-out-heading',21)+cityText(1328,428,['Внешние','получатели'],'city-out-heading',21)+
    Object.entries(cityDistricts).map(x=>cityZoneMarkup(x,p)).join('')+
    '<g class="city-roads">'+roads.map(([a,b])=>'<path class="city-road-halo" d="'+cityRoute(a,b)+'"/>').join('')+roads.map(f=>cityRoadMarkup(f,chosen)).join('')+'</g>'+
    Object.entries(cityBuildings).map(x=>cityBuildingMarkup(x,p)).join('')+
    Object.entries(cityOuter).map(x=>cityOuterMarkup(x,p)).join('')+cityRoleMarker(p)+'</svg>';
}
function vectorMapView(params){
  return params.mode==='city'?compactCityView(params):sourceMapView(params);
}
function compactCityView(params){
  const p={...params,role:Object.hasOwn(data.roles,params.role)?params.role:'',
    component:Object.hasOwn(data.components,params.component)?params.component:'',
    external:Object.hasOwn(cityOuter,params.external)?params.external:'',
    zone:Object.hasOwn(cityFrames,params.zone)?params.zone:'all'};
  if(p.component)p.external='';
  const c=p.component&&data.components[p.component],o=p.external&&cityOuter[p.external];
  const inspector=c?componentDetail(p.component,p.role):o?'<p class="over">Внешняя сторона</p><h2>'+esc(o.name)+'</h2><p>'+esc(o.desc)+'</p>':p.role?roleIntro(p.role):'';
  const cm=cityMapSvg(p);
  queueMicrotask(()=>cityMount(p));
  return head('Карта компонентов','Компактный вид · функциональные группы и основные обмены')+planModeBar('city',p)+
    '<div class="tools city-filters">'+field('role','Роль',named(data.roles),p.role,'Все роли')+field('component','Компонент',named(data.components),p.component,'Все компоненты')+
    '<label>Фрагмент карты<select data-city-zone>'+options(Object.entries(cityViewNames),p.zone)+'</select></label>'+
    (p.component||p.external||p.role?chip('#map?mode=city','Сбросить выбор'):'')+'</div>'+
    '<div class="city-workspace"><div class="city-mapbar"><div class="city-key">'+(p.role&&typeof roleAvatar==='function'?'<span class="city-role-key">'+roleAvatar(p.role,{size:'city'})+esc(data.roles[p.role].name)+'</span>':'')+'<span><i class="ck-building"></i>Компонент</span><span><i class="ck-out"></i>Внешняя сторона</span>'+
    (c||o?'<span><i class="pl-dot pd-incoming"></i>Входящий</span><span><i class="pl-dot pd-outgoing"></i>Исходящий</span>':'')+(p.role?'<span><i class="ck-op"></i>Операция ФТТ</span><span><i class="ck-uc"></i>Участие в сценарии</span>':'')+'</div>'+
    (c||o?'<a class="city-jump" href="#city-inspector" data-city-inspect>'+esc((c||o).name)+' · карточка ↓</a>':'')+
    '<div class="city-controls"><label><input type="checkbox" data-city-roads '+(p.roads==='off'?'':'checked')+'> Потоки</label><button data-city-zoom="minus" aria-label="Уменьшить карту">−</button><output class="city-percent">100%</output><button data-city-zoom="plus" aria-label="Увеличить карту">+</button><button data-city-zoom="fit">Вся карта</button></div></div>'+
    '<div class="city-viewport" tabindex="0" aria-label="Карта компонентов. Стрелки перемещают карту, плюс и минус меняют масштаб.">'+cm+'</div>'+
    '<div class="city-status"><span>Перетаскивайте карту для перемещения. Выберите здание, чтобы открыть его связи.</span>'+
    (c||o?'<a href="#city-inspector" data-city-inspect>К карточке ↓</a>':'')+'</div></div>'+
    (inspector?'<div class="city-info" id="city-inspector" tabindex="-1"><section class="detail">'+inspector+(c&&!cityBuildings[p.component]?'<p class="small">Отдельное здание на исходной схеме не обозначено.</p>':'')+'</section>'+cityRoadList(p.component||p.external,p)+'</div>':'');
}

// Camera coordinates use the same SVG units as every label and edge. Each map URL
// keeps its last viewport so Back from a role or scenario restores the selected place.
const cityCameras=new Map();
let cityLastCamera=null;
function cityMount(p){
  const root=document.querySelector('.city-workspace');
  if(!root || root.dataset.mounted)return;
  root.dataset.mounted='true';
  const viewport=root.querySelector('.city-viewport'),svg=root.querySelector('.city-svg');
  const output=root.querySelector('.city-percent'),key=location.hash;
  const zone=p.zone||'all',frame=cityFrames[zone];
  svg.querySelectorAll('text[data-fit]').forEach(label=>{
    const longest=Math.max(...Array.from(label.children,s=>s.getComputedTextLength()));
    if(longest>Number(label.dataset.fit))label.style.fontSize=(parseFloat(getComputedStyle(label).fontSize)*Number(label.dataset.fit)/longest)+'px';
  });
  let camera=[...frame];
  const boxCenter=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
  const recenter=(c,w,h)=>[c[0]-w/2,c[1]-h/2,w,h];
  const canonical=rect=>{
    const w=Math.min(cityBounds[2],Math.max(145,rect[2])),h=w*rect[3]/rect[2];
    return [Math.max(-24,Math.min(cityBounds[2]+24-w,rect[0])),Math.max(-20,Math.min(cityBounds[3]+20-h,rect[1])),w,h];
  };
  function show(view){
    camera=canonical(view);
    svg.setAttribute('viewBox',camera.join(' '));
    output.textContent=Math.round(100*cityBounds[2]/camera[2])+'%';
    cityCameras.set(key,[...camera]);cityLastCamera={zone,camera:[...camera],selected:p.component||p.external};
    if(cityCameras.size>60)cityCameras.delete(cityCameras.keys().next().value);
  }
  const chosen=cityPlaces[p.component||p.external];
  if(cityCameras.has(key))camera=cityCameras.get(key);
  else {
    if(cityLastCamera?.zone===zone)camera=[...cityLastCamera.camera];
    if(chosen){
      const [cx,cy]=boxCenter(chosen);
      const small=viewport.clientWidth<620;
      if(small && (cityLastCamera?.selected!==(p.component||p.external) || camera[2]>610)){
        const width=Math.min(490,Math.max(390,viewport.clientWidth*1.14));
        camera=recenter([cx,cy],width,width*viewport.clientHeight/viewport.clientWidth);
      }else if(cx<camera[0]||cx>camera[0]+camera[2]||cy<camera[1]||cy>camera[1]+camera[3]){
        camera=recenter([cx,cy],camera[2],camera[3]);
      }
    }
  }
  show(camera);
  function modelPoint(x,y){
    const m=svg.getScreenCTM();
    if(!m)return boxCenter(camera);
    const point=new DOMPoint(x,y).matrixTransform(m.inverse());return [point.x,point.y];
  }
  function scaleAt(factor,point=boxCenter(camera)){
    const w=Math.max(145,Math.min(cityBounds[2],camera[2]*factor)),frac=w/camera[2];
    const h=camera[3]*frac;
    show([point[0]-(point[0]-camera[0])*frac,point[1]-(point[1]-camera[1])*frac,w,h]);
  }
  root.querySelectorAll('[data-city-zoom]').forEach(button=>button.addEventListener('click',()=>{
    const action=button.dataset.cityZoom;
    if(action==='fit'){
      if(zone!=='all'){const target=cityViewUrl(p,{zone:'all',component:'',external:''});cityCameras.set(target,[...cityBounds]);location.hash=target;return;}
      show(cityBounds);return;
    }
    scaleAt(action==='plus'?.78:1/.78);
  }));
  document.querySelector('[data-city-zone]')?.addEventListener('change',e=>{
    const newZone=e.target.value,target=cityViewUrl(p,{zone:newZone,component:'',external:''});
    cityCameras.set(target,[...cityFrames[newZone]]);location.hash=target;
  });
  root.querySelector('[data-city-roads]').addEventListener('change',e=>{
    location.hash=cityViewUrl(p,{roads:e.target.checked?'':'off'});
  });
  const inspector=document.querySelector('#city-inspector');
  root.querySelectorAll('[data-city-inspect]').forEach(a=>a.addEventListener('click',e=>{
    e.preventDefault();inspector?.focus({preventScroll:true});inspector?.scrollIntoView({block:'start'});
  }));
  svg.querySelectorAll('.city-building,.city-outer').forEach(node=>node.addEventListener('keydown',e=>{
    if(e.key===' '){e.preventDefault();location.hash=node.getAttribute('href');}
  }));
  viewport.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey)return;
    e.preventDefault();scaleAt(e.deltaY<0?.88:1/.88,modelPoint(e.clientX,e.clientY));
  },{passive:false});
  viewport.addEventListener('keydown',e=>{
    const actions={'+':()=>scaleAt(.78),'=':()=>scaleAt(.78),'-':()=>scaleAt(1/.78),'Home':()=>show(cityBounds)};
    const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]();return;}
    if(Object.hasOwn(offsets,e.key)){
      e.preventDefault();const [x,y]=offsets[e.key];show([camera[0]+camera[2]*.12*x,camera[1]+camera[3]*.12*y,camera[2],camera[3]]);
    }
  });
  const pointers=new Map();
  let start=null,pinch=null,blockClick=false;
  viewport.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);blockClick=false;
    if(pointers.size===1){start={id:e.pointerId,x:e.clientX,y:e.clientY,camera:[...camera]};}
    if(pointers.size===2){
      const [a,b]=[...pointers.values()];pinch={distance:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
      pointers.forEach((v,id)=>viewport.setPointerCapture(id));blockClick=true;
    }
  });
  viewport.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointers.size===2 && pinch){
      const [a,b]=[...pointers.values()],d=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));
      scaleAt(pinch.distance/d,modelPoint((a[0]+b[0])/2,(a[1]+b[1])/2));pinch.distance=d;return;
    }
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!blockClick && Math.hypot(dx,dy)<5)return;
    viewport.setPointerCapture(e.pointerId);viewport.classList.add('cv-drag');blockClick=true;
    const m=svg.getScreenCTM();if(!m)return;
    const [x,y,w,h]=start.camera;show([x-dx/m.a,y-dy/m.d,w,h]);
  });
  function up(e){
    pointers.delete(e.pointerId);if(viewport.hasPointerCapture(e.pointerId))viewport.releasePointerCapture(e.pointerId);
    pinch=null;start=null;viewport.classList.remove('cv-drag');
    if(pointers.size===1){const [[id,[x,y]]]=pointers.entries();start={id,x,y,camera:[...camera]};}
  }
  viewport.addEventListener('pointerup',up);viewport.addEventListener('pointercancel',up);
  viewport.addEventListener('pointerleave',e=>{if(!viewport.hasPointerCapture(e.pointerId)&&pointers.has(e.pointerId))up(e);});
  viewport.addEventListener('click',e=>{
    if(blockClick){e.preventDefault();e.stopImmediatePropagation();blockClick=false;}
  },true);
}
