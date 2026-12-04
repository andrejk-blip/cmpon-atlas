import {cityName,appearanceTerms} from './neoseoul/city-places.js?v=infra1';
import {writeCityTip,bindCityScreen,updateMotionControl} from './neoseoul/view-controls.js?v=life1';
import {$,el,act,anchor,dot,icons,types,normalize,takeDialog,selectOptions,fetchJSON} from './common.js?v=city5';
import {MAIN,MAIN_TITLE,OCT,readSheet,diagrams,placeName,bindOccurrence,terminals,edgeDirection} from './source-book.js?v=depth1';
import {SourceScene,mountCityActions,mountCityVisits,maxCityZoom} from './source-scene.js?v=cutaway1';
import {cityAppearance,landmarks,miniature} from './neoseoul/guide.js?v=cutaway1';
import {mountRecordInspector} from './neoseoul/records-inspector.js?v=modules1';
import {DATA_SWITCH_ID} from './neoseoul/network-models.js?v=modules1';
import {showSources} from './sources.js?v=depth1';
import {editor,localCopy,validateModel} from './editor.js?v=depth1';
import {matrixURL,matrixPage,matrixDestination,currentProfiles,scenarioList} from './role-source.js?v=matrix1';
const tabTitles={summary:'Обзор',flows:'Потоки',roles:'Роли',requirements:'Требования'};
const traceLabels={exact:'Текст совпадает',source:'Указан источник ДТ',fragment:'Совпадает фрагмент',candidate:'Возможное соответствие'};
const frameColors={system:'#65d9df',channel:'#66cad5',gateway:'#f4bb72',secure:'#b3a5e3',open:'#83c8ad',group:'#7e9cad'};
let original,model,permissions,sheets,sheet,byId,currentRole,dt,trace,dtFailed=false;
let draft=false,selected='',cell='',view='city',tab='summary',area='',roleId='',type='',routeId='';
let activeRoute=null,routeEdges=null,liveRoles=false,rolesPending,pendingSheet=0;
const cache=new Map();
const scene=new SourceScene($('source-scene'),{pick:pickCell,tip:showTip,clear:clearSelection,motion:()=>updateMotionControl($('city-motion'),scene),camera:({percent})=>{
  $('zoom-value').textContent=percent+'%';$('zoom-in').disabled=percent>=maxCityZoom*100;$('zoom-out').disabled=percent<=45;
}});
const keyName=id=>sheets?.find(v=>v.id===id)?.title||MAIN_TITLE;
const catalogueNode=()=>byId?.get(selected);
const currentPlace=()=>sheet?.byId.get(cell);
const currentEdge=()=>sheet?.edges.find(e=>e.id===cell);
const groups=()=>new Map(model.groups.map(g=>[g.id,g]));
function displayName(n){return view==='city'?cityName(n)||placeName(n):placeName(n);}
function sheetName(id){const place=occurrences(id)[0];return place?.label||byId.get(id)?.short||id;}
function matrixLink(node,r){return matrixPage('map',{component:node.module,role:r?.id});}
const previousMatrixView=new URLSearchParams(location.search).get('matrix');
function updateMatrixReturn(){
  const link=$('matrix-return');
  link.href=matrixDestination(previousMatrixView);
  if(previousMatrixView?.startsWith('#'))link.textContent='Вернуться в матрицу полномочий';
}
function operation(n,r=currentRole){return n?.module&&r?r.operations[n.module]:null;}
function relationToRole(n){if(!n||!currentRole)return '';return operation(n)?'operation':scenarioList(permissions,n.module,currentRole).length?'scenario':'';}
function refreshRoles(){
  if(!rolesPending)rolesPending=(async()=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
    try{const response=await fetch(new URL('atlas.json',matrixURL),{mode:'cors',credentials:'omit',signal:controller.signal});
      if(!response.ok)return;permissions={...permissions,...currentProfiles(await response.json())};liveRoles=true;
      if(roleId&&!permissions.roles.some(r=>String(r.id)===roleId))roleId='';
      selectOptions($('role-filter'),permissions.roles.map(r=>[r.id,r.title+' · '+r.level]),'Все роли');sync(false);
    }catch{}finally{clearTimeout(timer);}
  })();
  return rolesPending;
}
function isDim(n){
  if(n.kind==='frame')return false;
  const item=byId.get(n.model);
  return !!((area&&item?.group!==area)||(currentRole&&!relationToRole(item)));
}
function edgeVisible(e){
  if(type==='cross')return e.crosses&&!e.annotation;
  if(type==='service')return e.dashed&&!e.annotation;
  if(type==='data')return !e.dashed&&!e.annotation;
  return true;
}
async function loadSheet(key){
  const turn=++pendingSheet;
  if(!cache.has(key)){
    const book=await diagrams(key===OCT?OCT:'nov');
    const page=[...book.querySelectorAll('diagram')].find(d=>d.id===(key===OCT?MAIN:key)||d.getAttribute('id')===(key===OCT?MAIN:key));
    if(!page)throw Error('Лист отсутствует в книге');
    cache.set(key,readSheet(page,key,model));
  }
  if(turn!==pendingSheet)return false;
  sheet=cache.get(key);scene.setSheet(sheet);$('sheet').value=key;return true;
}
function occurrences(id){return sheet.nodes.filter(n=>!n.caption&&n.model===id&&n.kind!=='note');}
async function readHash(){
  const p=new URLSearchParams(location.hash.slice(1)),key=p.get('sheet');
  const useKey=key===OCT||sheets.some(s=>s.id===key)?key:MAIN;
  if(sheet?.key!==useKey&&!await loadSheet(useKey))return;
  view=p.get('view')==='plan'?'plan':'city';cell='';selected='';
  const hit=p.get('cell'),node=p.get('node'),module=p.get('module');
  if(hit&&sheet.byId.has(hit)){cell=hit;selected=sheet.byId.get(hit).model||'';}
  else if(hit&&sheet.edges.some(e=>e.id===hit)){cell=hit;}
  else if(useKey===MAIN){
    const n=byId.get(node)||model.nodes.find(x=>module&&x.module===module);
    if(n){selected=n.id;cell=occurrences(n.id)[0]?.id||'';}
  }
  tab=Object.hasOwn(tabTitles,p.get('tab'))?p.get('tab'):'summary';
  area=useKey===MAIN&&groups().has(p.get('area'))?p.get('area'):'';
  roleId=useKey===MAIN&&permissions.roles.some(r=>String(r.id)===p.get('role'))?p.get('role'):'';
  type=['cross','service','data'].includes(p.get('type'))?p.get('type'):'';
  routeId=useKey===MAIN&&model.routes.find(r=>r.id===p.get('route'))?.steps.includes(selected)?p.get('route'):'';
  scene.flowMode=['none','focus'].includes(p.get('flows'))?p.get('flows'):'all';
  if(p.get('focus')==='1'&&(currentPlace()||currentEdge()))scene.focus(currentPlace()||currentEdge(),view);
  sync(false);
  if(view==='city'&&useKey===MAIN){
    if(p.has('visit'))scene.inspectVisit(p.get('visit'),false);
    else if(p.get('detail')==='1'&&currentPlace())scene.focusStreetDetail(currentPlace());
  }
}
function writeHash(){
  if(!sheet)return;
  const p=new URLSearchParams({view});if(sheet.key!==MAIN)p.set('sheet',sheet.key);
  if(selected)p.set('node',selected);if(cell)p.set('cell',cell);
  if(tab!=='summary')p.set('tab',tab);if(area)p.set('area',area);if(roleId)p.set('role',roleId);if(type)p.set('type',type);
  if(routeId)p.set('route',routeId);if(scene.flowMode!=='all')p.set('flows',scene.flowMode);
  if(scene.focusRect&&cell)p.set('focus','1');
  if(location.hash!=='#'+p)history.replaceState(null,'','#'+p);
}
function sync(write=true){
  if(!sheet||!model)return;
  const linked=sheet.key===MAIN;
  if(roleId||tab==='roles')refreshRoles();currentRole=permissions.roles.find(r=>String(r.id)===roleId);
  activeRoute=linked?model.routes.find(r=>r.id===routeId)||null:null;routeEdges=null;
  if(activeRoute){routeEdges=new Set();for(let i=1;i<activeRoute.steps.length;i++){const a=activeRoute.steps[i-1],b=activeRoute.steps[i],edge=model.edges.find(e=>(e.source===a&&e.target===b)||(e.bidirectional&&e.source===b&&e.target===a));if(edge?.sourceCell)routeEdges.add(edge.sourceCell);}}
  $('city-mode').setAttribute('aria-pressed',String(view==='city'));$('plan-mode').setAttribute('aria-pressed',String(view==='plan'));$('scene').classList.toggle('flat',view==='plan');
  $('orbit-tools').hidden=view==='plan';$('building-key').hidden=view==='plan'||!linked;$('city-motion').hidden=view==='plan';updateMotionControl($('city-motion'),scene);
  $('source-scene').setAttribute('aria-label',(view==='city'?'3D-город':'Инженерная схема')+' · '+sheet.title);
  $('city-visit-picker').hidden=view!=='city'||!linked;
  $('map-meta').textContent=sheet.oct?'09.10.2026':'11.11.2026';
  $('sheet').value=sheet.key;$('group-filter').value=area;$('role-filter').value=roleId;$('type-filter').value=type;$('flow-mode').value=scene.flowMode;
  $('group-filter').parentElement.hidden=!linked;$('role-filter').parentElement.hidden=!linked;
  $('route').hidden=!linked;$('route-label').hidden=!linked;$('route').value=routeId;
  $('draft-open').hidden=!linked;$('draft-open').lastChild.textContent=draft?' Моя рабочая копия':' Рабочая копия';
  $('type-filter').querySelector('[value="cross"]').disabled=!sheet.system;
  const count=[area,roleId,type].filter(Boolean).length;$('filter-count').hidden=!count;$('filter-count').textContent=count;
  $('model-date').textContent=sheet.title+' · '+$('map-meta').textContent;
  const n=sheet.edges.filter(e=>!e.annotation).length;
  $('summary').textContent=(sheet.main?'Связей предметной части':'Соединений на листе')+' · '+n;
  const key=document.querySelector('.scene-key');key.hidden=!sheet.main;
  const notes=[];if(currentRole)notes.push(currentRole.title+'. Круг у объекта обозначает операцию, ромб обозначает участие в сценарии.');
  if(area)notes.push('Выделена область «'+groups().get(area).title+'».');
  if(type==='cross')notes.push('Показаны потоки с закреплёнными концами по разные стороны границы ГИС ЦАП.');
  if(activeRoute&&activeRoute.steps.includes('design')&&activeRoute.steps.includes('collect'))notes.push('В рабочем маршруте переход от проектирования к сбору сопоставлен по расположению концов линии «электронная анкета ГС ВСХП».');
  if(draft&&linked)notes.push('Открыта локальная рабочая копия карточек.');
  $('status').textContent=notes.join(' ');
  if(write)writeHash();updateMatrixReturn();
  scene.setState({view,cell,routeEdges,edgeVisible,isDim,filtered:!!count,roleMatch:n=>relationToRole(byId.get(n.model))});
  renderInspector();renderRoute();showTip(null);
}
function clearSelection(){
  if(!cell&&!selected&&!routeId)return;
  cell='';selected='';routeId='';tab='summary';sync();
}
function pickCell(id,opt={}){
  const n=sheet.byId.get(id),e=sheet.edges.find(x=>x.id===id);if(!n&&!e)return;
  selected=n?.model||'';cell=id;
  if(!opt.keepRoute)routeId='';
  tab=opt.tab||(e?'flows':'summary');
  if(opt.focus){if(view==='city')scene.flyTo(n||e);else scene.focus(n||e,view);}
  if(area&&byId.get(selected)?.group!==area)area='';
  hideSearch();sync();
  if(opt.focus)scene.reveal();
}
function choose(id,opt={}){
  const n=byId.get(id);if(!n)return;
  selected=id;cell=occurrences(id)[0]?.id||'';tab=opt.tab||'summary';
  if(!opt.keepRoute)routeId='';hideSearch();sync();
}
function renderRoute(){
  $('route-strip').hidden=!activeRoute;$('step-nav').hidden=!activeRoute;const strip=$('route-strip');strip.replaceChildren();if(!activeRoute)return;
  const i=activeRoute.steps.indexOf(selected);$('prev').disabled=i<=0;$('next').disabled=i>=activeRoute.steps.length-1;$('step-count').textContent=(i+1)+' / '+activeRoute.steps.length;
  for(const [j,id] of activeRoute.steps.entries()){const b=act((j+1)+'. '+sheetName(id),()=>choose(id,{keepRoute:true}));if(i===j)b.setAttribute('aria-current','step');strip.append(b);}
}
function showTip(id,x,y){
  const tip=$('tip'),n=sheet?.byId.get(id),e=!n&&sheet?.edges.find(e=>e.id===id);
  if(!id||!n&&!e){writeCityTip(tip,null);return;}
  const item=byId.get(n?.model);
  writeCityTip(tip,id,n?n.path:e.annotation?'Выноска':e.dashed?'Технический поток':'Основной поток',
    n?displayName(n):e.label||'Связь без подписи',e?directionText(e):n.kind!=='document'?item?.description:'',x,y);
}
function directionText(e){return edgeDirection(sheet,e);}
function direct(n){return sheet.edges.filter(e=>!e.annotation&&(e.source===n.id||e.target===n.id)&&edgeVisible(e));}
function linkRow(e){
  const b=act('',()=>pickCell(e.id,{focus:view==='city'}),'flow-line'),s=el('span');
  s.append(el('b',directionText(e)),el('small',e.label||'Состав потока на листе не подписан'));
  b.append(s);return b;
}
function sourceAction(id,body){
  const b=act('Открыть в инженерном виде',()=>{view='plan';pickCell(id,{focus:true});},'text-btn');body.append(b);
}
function regionButton(n){
  const b=act('',()=>pickCell(n.id,{focus:true}));const mark=el('i');mark.style.setProperty('--tone',frameColors[n.frame]||'#98bcc9');b.append(mark,el('span',placeName(n)));return b;
}
function overview(panel){
  const h=el('div',null,'inspect-head');h.append(el('div',sheet.oct?'Редакция от 9 октября':'Исходный лист','eyeline'),el('h2',sheet.system?'Граница ГИС ЦАП':sheet.title));
  const body=el('div',null,'panel-body');if(sheet.main){
    const city=view==='city'&&sheet.key===MAIN;
    body.append(el('p',city?'Край острова обозначает границу ГИС ЦАП. Выберите объект, чтобы приблизиться к нему и посмотреть его связи.':'За левой границей расположены источники данных, сверху показаны участники и каналы доступа, справа получатели и внешние системы.'));
  }
  else body.append(el('p',sheets.find(s=>s.id===sheet.key)?.description||sheet.title));
  if(view==='city'&&sheet.key===MAIN){
    body.append(el('h3','Объекты на карте'));
    const primary=el('div',null,'city-landmarks'),others=el('div',null,'city-landmarks');
    for(const [index,id] of landmarks.entries()){
      const place=sheet.byId.get(id),look=cityAppearance(place);
      if(!look)continue;
      const b=act('',()=>pickCell(place.id,{focus:true}));
      b.title='Приблизить · '+look.title;
      b.append(miniature(look),el('span',look.title));
      (index<7?primary:others).append(b);
    }
    const more=el('details',null,'more-places');
    more.append(el('summary','Другие объекты'),others);
    const airActions=el('div',null,'city-air-actions');
    airActions.append(act('Рассмотреть аэротакси',()=>scene.inspectAirTaxi(),'text-btn'),act('Рассмотреть преследователя',()=>scene.inspectAerialFigure(),'text-btn'));
    body.append(primary,more,airActions);
    const example=sheet.edges.find(e=>e.id==='rTouS9m5IaMMF5CkkM4Y-131');
    if(example)body.append(act('Проследить обмен ЕРН → Контур обработки',()=>{type='';scene.flowMode='focus';pickCell(example.id,{focus:true});},'text-btn'));
  }
  if(sheet.frames.length){body.append(el('h3','Области на листе'));const list=el('div',null,'scope-tools');
    sheet.frames.filter(f=>f.frame!=='group'&&f.label).forEach(n=>list.append(regionButton(n)));body.append(list);}
  body.append(act('Открыть каталог объектов',()=>openCatalog(),'text-btn'));
  if(sheet.main)body.append(anchor('Исходная схема · PDF','./architecture/architecture-2026-'+(sheet.oct?'10-09':'11-11')+'.pdf','as-button'));
  panel.append(h,body);
}
function edgeCard(e,panel){
  const h=el('div',null,'inspect-head');h.append(el('div',e.annotation?'Пояснение к схеме':e.dashed?'Технический поток':'Основной поток','eyeline'),el('h2',e.label||(e.annotation?'Выноска':'Связь без подписи')));
  const body=el('div',null,'panel-body');body.append(el('p',directionText(e),'source-path'));
  if(e.crosses)body.append(el('p','Пересекает границу ГИС ЦАП.','excerpt'));
  if(!e.label&&!e.annotation)body.append(el('p','Состав передаваемых данных на исходнике не подписан.'));
  const [a,b]=terminals(e),two=e.start&&e.end,tag=!e.start&&!e.end?'Конец связи':two?'Сторона обмена':'Источник';
  for(const [label,id] of [[tag,a],[two?tag:!e.start&&!e.end?tag:'Получатель',b]]){
    const n=sheet.byId.get(id);body.append(el('h3',label));if(n)body.append(act(placeName(n),()=>pickCell(id),'text-btn'),el('p',n.path,'source-note'));else body.append(el('p','Конец задан координатами на листе.','source-note'));
  }
  body.append(el('p',e.id,'source-ref'));sourceAction(e.id,body);
  panel.append(h,body);
}
function renderInspector(){
  const panel=$('inspector');panel.replaceChildren();const edge=currentEdge(),place=currentPlace(),n=catalogueNode();
  if(edge){edgeCard(edge,panel);return;}if(!place&&!n){overview(panel);return;}
  const h=el('div',null,'inspect-head');
  h.append(el('div',place?.scope||'Карточка рабочей копии','eyeline'),el('h2',place?displayName(place):n.short));
  if(place){const trail=place.frames.filter(f=>f.label).map(f=>f.label).join(' › ');if(trail)h.append(el('p',trail,'source-path'));}
  if(place&&place.kind!=='note')h.append(act('Приблизить объект',()=>{scene.flyTo(place);writeHash();},'focus-object'));
  const tabs=el('div',null,'tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Разделы карточки');
  const allowed=Object.entries(tabTitles).filter(([id])=>n||id==='summary'||id==='flows');
  if(!allowed.some(([id])=>id===tab))tab='summary';
  for(const [id,title] of allowed){const b=act(title,()=>{tab=id;if(id==='roles')refreshRoles();sync();panel.querySelector('[data-tab="'+id+'"]')?.focus({preventScroll:true});});b.dataset.tab=id;b.setAttribute('aria-pressed',String(id===tab));tabs.append(b);}
  const content=el('div',null,'panel-body');
  if(tab==='summary'){
    const look=view==='city'&&sheet.key===MAIN&&cityAppearance(place);
    if(look){
      const display=el('figure',null,'city-model');
      display.append(miniature(look));
      if(look.caption){const caption=el('figcaption');caption.append(el('small',look.caption));display.append(caption);}
      else display.classList.add('model-single');
      content.append(display);
      mountCityActions(content,scene,place);
      mountRecordInspector(content,place,()=>{
        display.firstElementChild.replaceWith(miniature(look));
        scene.invalidate();
      });
    }
    if(place?.kind==='frame'){
      const inner=sheet.nodes.filter(t=>!t.caption&&t.kind!=='note'&&t.frames.at(-1)?.id===place.id);
      if(inner.length){content.append(el('h3','Непосредственно внутри области'));const list=el('div',null,'scope-tools');for(const t of inner)list.append(regionButton(t));content.append(list);}
    }else if(place){
      const shape=place.id==='rTouS9m5IaMMF5CkkM4Y-75'?'Запись респондента в СДР':place.model==='assistant'?'Сервис ИИ-ассистента':place.kind==='actor'?'Участник':place.kind==='document'?'Носитель или документ':place.kind==='store'?'База данных':place.externalColor?'Внешняя система по легенде':place.kind==='note'?'Подпись на листе':'Объект схемы';
      content.append(el('p',shape,'source-note'));
    }
    if(n){
      content.append(el('h3','Функции по карточке СУТ'),el('p',n.description));
      if(n.features?.length){const list=el('ul');for(const f of n.features)list.append(el('li',f));content.append(list);}
    }
    if(place?.relatedModel&&byId.has(place.relatedModel)){
      const owner=byId.get(place.relatedModel);
      content.append(el('h3','Связанный компонент СУТ'),act(sheetName(owner.id),()=>choose(owner.id),'text-btn'));
    }
    if(place){const other=selected?occurrences(selected).filter(t=>t.id!==place.id):[];
      if(other.length){const rows=el('div',null,'source-actions');content.append(el('h3','Другие вхождения этой карточки'));for(const t of other)rows.append(act(placeName(t)+' · '+t.path,()=>pickCell(t.id,{focus:true})));content.append(rows);}
      const edges=direct(place);if(edges.length){const list=el('div',null,'source-actions');content.append(el('h3','Связи выбранного объекта'));edges.slice(0,2).forEach(e=>list.append(linkRow(e)));content.append(list,act('Все связи объекта · '+edges.length,()=>{tab='flows';sync();},'text-btn'));}
    }else content.append(el('p','Размещение для этой карточки на исходном листе не задано.','source-note'));
  }else if(tab==='flows'){
    const edges=place?direct(place):[];const items=el('div',null,'source-actions');
    if(!edges.length)content.append(el('p','Для выбранного вхождения и фильтра закреплённые линии отсутствуют.','source-note'));
    for(const e of edges)items.append(linkRow(e));content.append(items);
    const extras=n?model.edges.filter(e=>!e.sourceCell&&(e.source===n.id||e.target===n.id)):[];
    if(extras.length){const details=el('details');details.append(el('summary','Дополнительные связи карточки · '+extras.length));
      for(const e of extras){details.append(el('p',sheetName(e.source)+' → '+sheetName(e.target)+' · '+e.label,'source-note'));if(e.requirement)details.append(anchor('ДТ 2.7 · ФТ-'+e.requirement,'./cmpon.html#ft-'+encodeURIComponent(e.requirement)));}
      content.append(details);}
  }else if(tab==='roles'){
    content.append(el('p','Полномочия относятся к компоненту «'+n.short+'».','source-note'));
    if(!n.module)content.append(el('p','В матрице полномочий для этого узла отдельный объект не выделен.','source-note'),anchor('Открыть матрицу полномочий',matrixDestination(previousMatrixView)));
    else{
      content.append(el('h3',permissions.modules[n.module]||n.short));
      const provenance=liveRoles?anchor('Матрица полномочий',matrixLink(n),'source-note'):anchor('Редакция карты · '+permissions.revision.slice(0,7),'https://github.com/'+permissions.repository+'/tree/'+permissions.revision,'source-note');
      content.append(provenance);
      if(['secure','vault','gateway'].includes(n.module))content.append(el('p','Доступ к сведениям ЕРН и идентифицирующим связям зависит от специального назначения. Условия указаны в ДТ 2.7, пп. 404–409.','excerpt'));
      const roles=(currentRole?[currentRole]:permissions.roles).filter(r=>!!operation(n,r));
      content.append(el('h3','Операции профилей ФТТ'));
      if(!roles.length)content.append(el('p','Для этого отбора отдельная операция в профиле не выделена.','source-note'));
      for(const r of roles){
        const row=el('div',null,'trace-entry');row.append(anchor(r.title,matrixLink(n,r)),el('p',operation(n,r),'req-snippet'));
        if(r.uid)row.append(anchor('ФТТ-'+r.source,'./#req/'+encodeURIComponent(r.uid),'tag'));content.append(row);
      }
      const cases=scenarioList(permissions,n.module,currentRole);
      content.append(el('h3','Сценарии обследования · '+cases.length));
      for(const c of cases.slice(0,5)){const a=anchor('',matrixPage('case',{id:c.id}),'detail-row'),label=el('span');label.append(el('b',c.name),el('small',c.id+' · '+c.stage));a.append(label);content.append(a);}
      if(cases.length>5)content.append(anchor('Все сценарии компонента',matrixPage('cases',{component:n.module,role:currentRole?.id}),'as-button'));
      if(!cases.length)content.append(el('p','В перечне сценариев для этого отбора записей нет.','source-note'));
      content.append(anchor('Открыть компонент в матрице полномочий',matrixLink(n,currentRole),'as-button'));
    }
  }else{
    if(!n.requirements.length)content.append(el('p','Предметная привязка к пункту ДТ для этого узла пока не установлена.','source-note'));
    else{
      content.append(el('p','Подборка пунктов ДТ по функциям компонента. Связи с ФТТ взяты из трассировки СУТ.','source-note'));
      for(const code of n.requirements){
        const entry=el('div',null,'trace-entry');entry.append(anchor('ДТ 2.7 · ФТ-'+code,'./cmpon.html#ft-'+encodeURIComponent(code)));
        if(dt?.has(code))entry.append(el('p',dt.get(code).text,'req-snippet'));
        const targets=el('div',null,'target-links');
        for(const [uid,kind] of trace?.links?.[code]||[]){const t=trace.targets[uid];if(!t)continue;const a=anchor(t.code+' · '+(traceLabels[kind]||kind),'./#req/'+encodeURIComponent(uid));a.title=t.text;targets.append(a);}
        if(trace&&!targets.childNodes.length)targets.append(el('span','Сопоставление с ФТТ не установлено.','source-note'));
        entry.append(targets);content.append(entry);
      }
      if(!dt||!trace)content.append(el('p',dtFailed?'Полную формулировку и трассировку можно открыть по ссылкам в реестре.':'Загружаются формулировки и связи…','source-note'));
    }
  }
  const foot=el('div',null,'panel-foot');
  if(place){if(place.kind==='note')foot.append(act('Приблизить объект',()=>{scene.flyTo(place);writeHash();},'text-btn'));
    const src=el('details');src.append(el('summary','Объект в исходнике'),el('p',sheet.title+' · '+$('map-meta').textContent,'source-note'),el('p',place.id,'source-ref'));content.append(src);}
  foot.append(act(view==='city'?'На инженерную схему':'В 3D-город',()=>{setView(view==='city'?'plan':'city');},'text-btn'));
  panel.append(h,tabs,content,foot);
}
function hideSearch(){$('matches').hidden=true;$('search').value='';}
function listItems(q){
  const terms=normalize(q).split(' ').filter(Boolean);
  const hits=sheet.nodes.filter(n=>!n.caption&&!n.attribute&&n.label&&(n.kind!=='note'||!sheet.main)).map(n=>({place:n,item:byId.get(n.model)}));
  if(sheet.key===MAIN)for(const item of model.nodes.filter(n=>!n.sourceCells.length))hits.push({item});
  if(!terms.length)return hits;
  const query=terms.join(' ');
  return hits.map(hit=>{
    const {place:p,item:n}=hit,title=normalize((p&&displayName(p))||n?.short);
    const alias=p?.id===DATA_SWITCH_ID?'адбд':'';
    const rank=title===query||alias===query?0:title.startsWith(query)?1:terms.every(t=>title.includes(t))?2:3;
    const hay=normalize([title,p?.label,alias,view==='city'?appearanceTerms(p):'',p?.path,n?.id,n?.short,n?.title,n?.description,...(n?.requirements||[]).map(x=>'ФТ '+x)].join(' '));
    return {hit,rank,matches:terms.every(t=>hay.includes(t))};
  }).filter(x=>x.matches).sort((a,b)=>a.rank-b.rank).map(x=>x.hit);
}
function choice(hit,modal=false){
  const {place:p,item:n}=hit,b=act('',()=>{if(modal)$('modal').close();if(p)pickCell(p.id,{focus:true});else choose(n.id);},'list-entry');
  const t=el('span');t.append(el('b',p?displayName(p):n.short),el('small',p?.path||'Без размещения в исходнике'));b.append(dot(p?.externalColor?'#dca69a':p?.kind==='frame'?frameColors[p.frame]:'#86b8c5'),t);return b;
}
function search(){
  const q=$('search').value.trim(),box=$('matches');box.replaceChildren();box.hidden=!q;if(!q)return;
  const hits=listItems(q);for(const h of hits.slice(0,16))box.append(choice(h));if(!hits.length)box.append(el('p','Совпадений нет.','source-note'));
}
function openCatalog(){
  const body=takeDialog('Объекты исходного листа'),q=el('input',null,'modal-search');q.type='search';q.placeholder='Название, область или пункт ДТ';q.setAttribute('aria-label','Поиск в каталоге');
  const grid=el('div',null,'catalog-grid');body.append(q,grid);
  function paint(){grid.replaceChildren();const hits=listItems(q.value);hits.forEach(h=>grid.append(choice(h,true)));if(!hits.length)grid.append(el('p','Совпадений нет.'));}
  q.oninput=paint;paint();
}
function setView(v){view=v;hideSearch();sync();}
function applyModel(next,isDraft,target){
  model=next||original;draft=isDraft;byId=new Map(model.nodes.map(n=>[n.id,n]));
  const bindings=new Map(model.nodes.flatMap(n=>n.sourceCells.map(id=>[id,n.id])));
  for(const entry of cache.values())if(entry.key===MAIN)for(const obj of entry.nodes)bindOccurrence(obj,bindings.get(obj.id));
  selectOptions($('group-filter'),model.groups.map(g=>[g.id,g.title]),'Все области');selectOptions($('route'),model.routes.map(r=>[r.id,r.name]),'Выбрать маршрут');
  if(target&&sheet)choose(target);else if(sheet)sync(false);
}
function wire(){
  const visitPicker=mountCityVisits($('scene'),kind=>{
    if(!scene.inspectVisit(kind))return;
    const params=new URLSearchParams(location.hash.slice(1));
    params.set('visit',kind);
    history.replaceState(null,'','#'+params);
    updateMatrixReturn();
  });
  visitPicker.id='city-visit-picker';
  $('city-mode').onclick=()=>setView('city');$('plan-mode').onclick=()=>setView('plan');
  $('sheet').onchange=async e=>{if(!await loadSheet(e.target.value))return;cell='';selected='';area='';roleId='';routeId='';type='';tab='summary';scene.flowMode='all';hideSearch();sync();};
  $('filters').onclick=()=>{const open=$('filterbar').hidden;if(open&&sheet.key===MAIN)refreshRoles();$('filterbar').hidden=!open;$('filters').setAttribute('aria-expanded',String(open));};
  $('clear-filters').onclick=()=>{area='';roleId='';type='';sync();};$('group-filter').onchange=e=>{area=e.target.value;sync();};
  $('role-filter').onchange=e=>{roleId=e.target.value;sync();};$('type-filter').onchange=e=>{type=e.target.value;sync();};
  $('flow-mode').onchange=e=>{scene.flowMode=e.target.value;sync();};
  $('route').onchange=e=>{routeId=e.target.value;const r=model.routes.find(r=>r.id===routeId);if(r){type='';area='';scene.flowMode='focus';choose(r.steps[0],{keepRoute:true});}else sync();};
  const move=d=>{const id=activeRoute?.steps[activeRoute.steps.indexOf(selected)+d];if(id)choose(id,{keepRoute:true});};
  $('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('search').oninput=search;$('catalog').onclick=openCatalog;
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-wrap'))hideSearch();});
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.target.closest('input,textarea,select')&&!$('modal').open){e.preventDefault();$('search').focus();}if(e.key==='Escape')hideSearch();});
  $('search').onkeydown=e=>{if(e.key==='ArrowDown'&&!$('matches').hidden){e.preventDefault();$('matches').querySelector('button')?.focus();}if(e.key==='Enter'&&$('matches').querySelector('button')){$('matches').querySelector('button').click();}};
  $('versions').onclick=()=>showSources();$('draft-open').onclick=()=>editor(()=>({model,selected,draft,modules:Object.entries(permissions.modules),codes:dt,onChange:(m,d,id)=>{applyModel(m,d,id);writeHash();}}));
  $('close-modal').onclick=()=>$('modal').close();$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=$('modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('modal').close();}});
  $('zoom-in').onclick=()=>scene.stepCamera('in');$('zoom-out').onclick=()=>scene.stepCamera('out');
  $('turn-left').onclick=()=>scene.stepCamera('left');$('turn-right').onclick=()=>scene.stepCamera('right');
  $('city-motion').onclick=()=>scene.setPaused(!scene.paused);
  $('camera-reset').onclick=()=>{scene.stepCamera('fit');cell='';selected='';routeId='';tab='summary';sync();};
  bindCityScreen($('scene'),$('fullscreen'));
  window.addEventListener('hashchange',()=>readHash().catch(report));
}
function report(err){$('status').replaceChildren(el('span','Не удалось открыть схему. '+err.message+' '),anchor('Исходная схема в PDF','./architecture/architecture-2026-11-11.pdf'));}
async function start(){
  icons();
  try{
    [original,permissions,sheets]=await Promise.all([fetchJSON('./architecture/model.json?v=2'),fetchJSON('./architecture/permissions.json'),fetchJSON('./architecture/sheets.json?v=depth1')]);validateModel(original);
    const stored=localCopy();applyModel(stored||original,!!stored);
    selectOptions($('sheet'),[[MAIN,keyName(MAIN)],...sheets.filter(s=>s.id!==MAIN).map(s=>[s.id,s.title]),[OCT,'Компонентная схема · 9 октября']]);
    selectOptions($('role-filter'),permissions.roles.map(r=>[r.id,r.title+' · '+r.level]),'Все роли');wire();
    await readHash();
    Promise.all([window.AtlasReadData('cmpon27'),window.AtlasReadData('cmponTrace59')]).then(([source,t])=>{
      dt=new Map(source.sections.flatMap(s=>s.blocks.filter(b=>b.kind==='requirement').map(b=>[b.code,b])));
      if(t.sourceSha256===source.sourceSha256)trace=t;else dtFailed=true;if(tab==='requirements')renderInspector();
    }).catch(()=>{dtFailed=true;if(tab==='requirements')renderInspector();});
  }catch(error){report(error);}
}
start();
