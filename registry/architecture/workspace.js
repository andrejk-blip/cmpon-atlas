import {$,el,act,anchor,dot,icons,kinds,types,normalize,takeDialog,selectOptions,fetchJSON} from './common.js';
import {City} from './city.js';
import {Plan} from './plan.js';
import {showSources} from './sources.js?v=2';
import {editor,localCopy,validateModel} from './editor.js?v=2';

import {matrixURL,matrixPage,matrixDestination,currentProfiles,scenarioList} from './role-source.js?v=matrix1';
const tabTitles={summary:'Обзор',flows:'Потоки',roles:'Роли',requirements:'Требования'};
const traceLabels={exact:'Текст совпадает',source:'Указан источник ДТ',fragment:'Совпадает фрагмент',candidate:'Возможное соответствие'};
let original,model,permissions,byId,byGroup,currentRole,dt,trace,dtFailed=false;
let draft=false,selected='collect',view='city',tab='summary',area='',roleId='',type='',routeId='';
let activeRoute=null,routeEdges=null,liveRoles=false,rolesPending;
function refreshRoles(){
  if(!rolesPending)rolesPending=(async()=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
    try{
      const response=await fetch(new URL('atlas.json',matrixURL),{mode:'cors',credentials:'omit',signal:controller.signal});
      if(!response.ok)return;
      permissions={...permissions,...currentProfiles(await response.json())};liveRoles=true;
      if(roleId&&!permissions.roles.some(r=>String(r.id)===roleId))roleId='';
      selectOptions($('role-filter'),permissions.roles.map(r=>[r.id,r.title+' · '+r.level]),'Все роли');
      sync(false);
    }catch{ /* The versioned snapshot also works offline. */ }
    finally{clearTimeout(timer);}
  })();
  return rolesPending;
}
const plan=new Plan($('blueprint'),{select:choose,inspect:()=>{tab='flows';sync();},openGroup:id=>openCatalog(id)});
const city=new City($('city'),{select:choose,district:chooseArea,tip:showTip});
function groupOf(node){return byGroup.get(node.group);}
function edgesOf(id){return model.edges.filter(e=>e.source===id||e.target===id);}
function visibleEdge(e){return !type||e.type===type;}
function operation(n,r=currentRole){return n.module&&r?r.operations[n.module]:null;}
function relationToRole(n){
  if(!currentRole)return '';
  if(operation(n))return 'operation';
  return scenarioList(permissions,n.module,currentRole).length?'scenario':'';
}
function isDim(n){
  if(area&&n.group!==area)return true;
  return !!currentRole&&!relationToRole(n);
}
function matrixLink(node,r){return matrixPage('map',{component:node.module,role:r?.id});}
const previousMatrixView=new URLSearchParams(location.search).get('matrix');
function updateMatrixReturn(){
  const link=$('matrix-return');
  link.href=matrixDestination(previousMatrixView);
  if(previousMatrixView?.startsWith('#'))link.textContent='Вернуться в матрицу полномочий';
}
updateMatrixReturn();
function routeForHash(){
  const p=new URLSearchParams(location.hash.slice(1));view=p.get('view')==='plan'?'plan':'city';
  const linkedModule=model.nodes.find(n=>n.module && n.module===p.get('module'));
  selected=byId.has(p.get('node'))?p.get('node'):(linkedModule?.id || (byId.has('collect')?'collect':model.nodes[0].id));
  tab=Object.hasOwn(tabTitles,p.get('tab'))?p.get('tab'):'summary';
  area=byGroup.has(p.get('area'))?p.get('area'):'';roleId=permissions.roles.some(r=>String(r.id)===p.get('role'))?p.get('role'):'';
  type=Object.hasOwn(types,p.get('type'))?p.get('type'):'';
  const route=model.routes.find(r=>r.id===p.get('route'));routeId=route&&route.steps.includes(selected)?route.id:'';
  plan.overview=p.get('overview')==='1';sync(false);
}
function writeHash(){
  const p=new URLSearchParams({view,node:selected});if(tab!=='summary')p.set('tab',tab);if(area)p.set('area',area);if(roleId)p.set('role',roleId);if(type)p.set('type',type);if(routeId)p.set('route',routeId);if(view==='plan'&&plan.overview)p.set('overview','1');
  const hash='#'+p.toString();if(location.hash!==hash)history.replaceState(null,'',hash);
  updateMatrixReturn();
}
function sync(write=true){
  if(!model)return;if(roleId||tab==='roles')refreshRoles();currentRole=permissions.roles.find(r=>String(r.id)===roleId);activeRoute=model.routes.find(r=>r.id===routeId)||null;
  routeEdges=null;
  if(activeRoute){routeEdges=new Set();for(let i=1;i<activeRoute.steps.length;i++){const a=activeRoute.steps[i-1],b=activeRoute.steps[i];const edge=model.edges.find(e=>(e.source===a&&e.target===b)||(e.bidirectional&&e.source===b&&e.target===a));if(edge)routeEdges.add(edge.id);}}
  $('city-mode').setAttribute('aria-pressed',String(view==='city'));$('plan-mode').setAttribute('aria-pressed',String(view==='plan'));
  $('city').hidden=view!=='city';$('blueprint').hidden=view!=='plan';$('scene').classList.toggle('flat',view==='plan');$('camera-hint').hidden=view!=='city';
  $('stage-title').textContent=view==='city'?'Город компонентов':'Инженерная схема';
  $('map-meta').textContent=draft?'Рабочая копия':area?byGroup.get(area).title:model.groups.length+' '+plural(model.groups.length,['функциональная область','функциональные области','функциональных областей']);
  $('group-filter').value=area;$('role-filter').value=roleId;$('type-filter').value=type;$('route').value=routeId;
  const count=[area,roleId,type].filter(Boolean).length;$('filter-count').hidden=!count;$('filter-count').textContent=count;
  $('model-date').textContent=draft?'Рабочая копия на основе схемы от 11.11.2026':'Компонентная схема от 11.11.2026 · ДТ 2.7 · ФТТ 5.9';
  $('summary').textContent=model.nodes.length+' '+plural(model.nodes.length,['узел','узла','узлов'])+' · '+model.edges.length+' '+plural(model.edges.length,['связь','связи','связей']);
  $('draft-open').lastChild.textContent=draft?' Моя рабочая копия':' Рабочая копия';
  let note='';if(currentRole)note=currentRole.title+'. Выделены операции профиля и участие в сценариях. Круг у узла обозначает операцию, ромб обозначает участие только в сценарии.';
  if(type)note+=(note?' ':'')+'Показаны связи вида «'+types[type]+'».';
  if(draft)note+=(note?' ':'')+'Открыта локальная рабочая копия.';
  $('status').textContent=note;
  const s={selected,area,view,isDim,roleMatch:relationToRole,routeEdges,edgeVisible:visibleEdge};
  if(write)writeHash();else updateMatrixReturn();
  city.setState(s);plan.setState(s);renderDistricts();renderInspector();renderRoute();
  showTip(null);
}
function plural(x,forms){return forms[(x%10===1&&x%100!==11)?0:(x%10>=2&&x%10<=4&&(x%100<12||x%100>14))?1:2];}
function choose(id,options={}){
  if(!byId.has(id))return;selected=id;if(!options.journey)routeId='';
  if(area&&byId.get(id).group!==area)area='';
  if(options.tab)tab=options.tab;if(options.newView)view=options.newView;
  plan.focus();hideSearch();sync();
}
function chooseArea(id){
  routeId='';area=area===id?'':id;
  if(area&&byId.get(selected).group!==area)selected=model.nodes.find(n=>n.group===area).id;
  sync();
}
function setView(v){view=v;hideSearch();if(v==='plan')plan.focus();sync();}
function renderDistricts(){
  const list=$('districts');list.replaceChildren();
  for(const g of model.groups){const b=act('',()=>chooseArea(g.id));b.setAttribute('aria-pressed',String(g.id===area));b.title=g.description||g.title;
    b.append(dot(g.color),el('span',g.title),el('small',String(model.nodes.filter(n=>n.group===g.id).length)));list.append(b);}
}
function renderRoute(){
  $('route-strip').hidden=!activeRoute;$('step-nav').hidden=!activeRoute;
  const strip=$('route-strip');strip.replaceChildren();if(!activeRoute)return;
  const i=activeRoute.steps.indexOf(selected);$('prev').disabled=i<=0;$('next').disabled=i>=activeRoute.steps.length-1;
  $('step-count').textContent=(i+1)+' / '+activeRoute.steps.length;
  for(const [j,id] of activeRoute.steps.entries()){const b=act((j+1)+'. '+byId.get(id).short,()=>choose(id,{journey:true}));if(i===j)b.setAttribute('aria-current','step');strip.append(b);}
}
function changeStep(delta){if(activeRoute){const id=activeRoute.steps[activeRoute.steps.indexOf(selected)+delta];if(id)choose(id,{journey:true});}}
function showTip(id,x,y){
  const tip=$('tip');if(!id||!byId?.has(id)){tip.hidden=true;return;}
  const n=byId.get(id);if(tip.dataset.id!==id){tip.replaceChildren(el('small',groupOf(n).title),el('strong',n.short),el('span',n.description));tip.dataset.id=id;}
  tip.hidden=false;const w=$('scene').clientWidth,h=$('scene').clientHeight;
  tip.style.left=Math.max(4,Math.min(x+14,w-tip.offsetWidth-6))+'px';tip.style.top=Math.max(4,Math.min(y+13,h-tip.offsetHeight-8))+'px';
}
function flowRow(e,node){
  const out=e.source===node.id,id=out?e.target:e.source,target=byId.get(id),b=act('',()=>choose(id,{tab:'flows'}),'flow-line');
  const direction=e.bidirectional?'↔':out?'→':'←';const text=el('span');text.append(el('b',target.short),el('small',e.label),el('small',types[e.type]));
  b.append(text,el('span',direction,'dir'));b.title=(e.bidirectional?'Двусторонняя связь':out?'Исходящая связь':'Входящая связь')+' · '+e.label;return b;
}
function renderInspector(){
  const n=byId.get(selected),g=groupOf(n),panel=$('inspector');panel.replaceChildren();
  const head=el('div',null,'inspect-head'),eyeline=el('div',null,'eyeline');
  eyeline.append(dot(g.color),el('span',g.title));head.append(eyeline,el('h2',n.short));
  const sub=el('div',null,'zone');sub.append(el('span',kinds[n.kind]+(n.zone?' · '+n.zone:'')));head.append(sub);
  const tabs=el('div',null,'tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Разделы карточки');
  for(const [id,title] of Object.entries(tabTitles)){const b=act(title,()=>{tab=id;if(id==='roles')refreshRoles();writeHash();renderInspector();panel.querySelector('[data-tab="'+id+'"]').focus({preventScroll:true});});b.dataset.tab=id;b.setAttribute('aria-pressed',String(id===tab));tabs.append(b);}
  const content=el('div',null,'panel-body');content.id='component-details';
  if(tab==='summary'){
    if(n.title!==n.short)content.append(el('h3',n.title));content.append(el('p',n.description));
    if(n.features?.length){const list=el('ul');for(const f of n.features)list.append(el('li',f));content.append(list);}
    const links=edgesOf(n.id).filter(visibleEdge);
    if(links.length){content.append(el('h3','Связанные компоненты'));for(const e of links.slice(0,2))content.append(flowRow(e,n));if(links.length>2)content.append(act('Все связи · '+links.length,()=>{tab='flows';sync();},'text-btn'));}
    if(currentRole)content.append(el('p',currentRole.title+' · '+(operation(n)|| (relationToRole(n)?'Участие в сценарии':'Для узла связь не указана')),'excerpt'));
  }else if(tab==='flows'){
    const list=edgesOf(n.id).filter(visibleEdge);
    const groups=[['Входит в компонент',e=>e.target===n.id&&!e.bidirectional],['Выходит из компонента',e=>e.source===n.id&&!e.bidirectional],['Двусторонний обмен',e=>e.bidirectional]];
    for(const [name,test] of groups){const group=list.filter(test);if(group.length){content.append(el('h3',name));group.forEach(e=>{
        content.append(flowRow(e,n));
        if(e.sourceCell)content.append(act('Связь в Draw.io',()=>showSources('sheets',model.sourceSheet,e.sourceCell),'text-btn'));
        else if(e.requirement)content.append(anchor('Основание · ДТ 2.7, ФТ-'+e.requirement,'./cmpon.html#ft-'+encodeURIComponent(e.requirement),'source-note'));
      });}}
    if(!list.length)content.append(el('p',type?'При выбранном фильтре связей нет.':'Для узла на рабочем листе отдельный поток не указан.','empty-note'));
  }else if(tab==='roles'){
    if(!n.module)content.append(el('p','В матрице для этого узла отдельный объект не выделен.','source-note'),anchor('Открыть матрицу полномочий',matrixPage()));
    else{
      content.append(el('h3',permissions.modules[n.module]||n.short));
      const provenance=liveRoles?anchor('Матрица полномочий',matrixLink(n),'source-note'):anchor('Редакция матрицы · '+permissions.revision.slice(0,7),'https://github.com/'+permissions.repository+'/tree/'+permissions.revision,'source-note');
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
  if(n.sourceCells.length)foot.append(act('Объект в исходнике',()=>showSources('sheets',model.sourceSheet,n.sourceCells[0]),'text-btn'));else foot.append(el('span','Добавлен в рабочей копии'));
  foot.append(act(view==='city'?'На схему':'В 3D-город',()=>{setView(view==='city'?'plan':'city');if(innerWidth<841)$('scene').scrollIntoView({block:'center'});},'text-btn'));
  panel.append(head,tabs,content,foot);
}
function matching(query,items=model.nodes){
  const words=normalize(query).split(' ').filter(Boolean);
  return items.filter(n=>{const hay=normalize([n.title,n.short,n.id,n.module||'',n.zone||'',n.description,...n.requirements.map(x=>'ФТ '+x)].join(' '));return words.every(w=>hay.includes(w));});
}
function itemButton(n,fn){
  const b=act('',fn,'list-entry'),s=el('span');s.append(el('b',n.short),el('small',groupOf(n).title));b.append(dot(groupOf(n).color),s);return b;
}
function hideSearch(){$('matches').hidden=true;$('search').value='';}
function search(){
  const q=$('search').value.trim(),box=$('matches');box.replaceChildren();box.hidden=!q;if(!q)return;
  const list=matching(q);if(!list.length){box.append(el('p','Совпадений нет.','source-note'));return;}
  for(const n of list.slice(0,12))box.append(itemButton(n,()=>choose(n.id)));
}
function openCatalog(group=''){
  const body=takeDialog(group?byGroup.get(group).title:'Каталог компонентов'),q=el('input',null,'modal-search');
  q.type='search';q.placeholder='Название, функция или пункт ДТ';q.setAttribute('aria-label','Поиск в каталоге');
  const grid=el('div',null,'catalog-grid');grid.style.marginTop='.65rem';body.append(q,grid);
  function paint(){grid.replaceChildren();const results=matching(q.value,model.nodes.filter(n=>!group||n.group===group));for(const n of results)grid.append(itemButton(n,()=>{$('modal').close();choose(n.id);}));if(!results.length)grid.append(el('p','Совпадений нет.'));}
  q.oninput=paint;paint();
}
function setModel(next,isDraft,target){
  model=next||original;draft=isDraft;byId=new Map(model.nodes.map(n=>[n.id,n]));byGroup=new Map(model.groups.map(g=>[g.id,g]));
  selected=byId.has(target)?target:byId.has(selected)?selected:model.nodes[0].id;if(!byGroup.has(area))area='';
  if(!model.routes.some(r=>r.id===routeId&&r.steps.includes(selected)))routeId='';
  selectOptions($('group-filter'),model.groups.map(g=>[g.id,g.title]),'Все области');
  selectOptions($('route'),model.routes.map(r=>[r.id,r.name]),'Выбрать маршрут');
  city.setModel(model);plan.setModel(model);sync(false);
}
function wire(){
  $('city-mode').onclick=()=>setView('city');$('plan-mode').onclick=()=>setView('plan');
  $('filters').onclick=()=>{const open=$('filterbar').hidden;if(open)refreshRoles();$('filterbar').hidden=!open;$('filters').setAttribute('aria-expanded',String(open));};
  $('clear-filters').onclick=()=>{area='';roleId='';type='';sync();};
  $('all-domains').onclick=()=>{area='';sync();};
  $('group-filter').onchange=e=>{area=e.target.value;routeId='';if(area&&byId.get(selected).group!==area)selected=model.nodes.find(n=>n.group===area).id;sync();};
  $('role-filter').onchange=e=>{roleId=e.target.value;sync();};$('type-filter').onchange=e=>{type=e.target.value;routeId='';sync();};
  $('catalog').onclick=()=>openCatalog(area);$('search').oninput=search;
  $('search').onkeydown=e=>{if(e.key==='Escape')hideSearch();if(e.key==='Enter'||e.key==='ArrowDown'){const b=$('matches').querySelector('button');if(b){e.preventDefault();if(e.key==='Enter')b.click();else b.focus();}}};
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search-wrap'))hideSearch();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hideSearch();if(e.key==='/'&&!$('modal').open&&!e.target.closest('input,textarea,select')){e.preventDefault();$('search').focus();}});
  $('prev').onclick=()=>changeStep(-1);$('next').onclick=()=>changeStep(1);$('route').onchange=e=>{routeId=e.target.value;const r=model.routes.find(r=>r.id===routeId);if(r){area='';type='';choose(r.steps[0],{journey:true,tab:'summary'});}else sync();};
  $('versions').onclick=()=>showSources();$('draft-open').onclick=()=>editor(()=>({model,selected,draft,modules:Object.entries(permissions.modules),codes:dt,onChange:(m,d,id)=>{setModel(m,d,id);writeHash();}}));
  $('close-modal').onclick=()=>$('modal').close();$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=$('modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('modal').close();}});
  $('zoom-in').onclick=()=>(view==='city'?city:plan).scale(1.2);$('zoom-out').onclick=()=>(view==='city'?city:plan).scale(1/1.2);
  $('camera-reset').onclick=()=>{(view==='city'?city:plan).reset();writeHash();};
  const card=document.querySelector('.map-card');const fullText=()=>{const label=document.fullscreenElement||card.classList.contains('expanded')?'Свернуть карту':'Развернуть карту';$('fullscreen').title=label;$('fullscreen').setAttribute('aria-label',label);};
  $('fullscreen').onclick=async()=>{if(document.fullscreenElement){await document.exitFullscreen();}else if(card.classList.contains('expanded')){card.classList.remove('expanded');}else try{await card.requestFullscreen();}catch{card.classList.add('expanded');}fullText();};
  document.addEventListener('fullscreenchange',fullText);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&card.classList.contains('expanded')){card.classList.remove('expanded');fullText();}});
  window.addEventListener('hashchange',routeForHash);
}
async function start(){
  icons();
  try{
    [original,permissions]=await Promise.all([fetchJSON('./architecture/model.json'),fetchJSON('./architecture/permissions.json')]);validateModel(original);
    const stored=localCopy();selectOptions($('role-filter'),permissions.roles.map(r=>[r.id,r.title+' · '+r.level]),'Все роли');
    setModel(stored||original,!!stored);wire();routeForHash();
    if(!city.ctx){view='plan';sync();$('status').textContent='Открыта инженерная схема. Этот браузер не поддерживает рисование на холсте.';}
    Promise.all([window.AtlasReadData('cmpon27'),window.AtlasReadData('cmponTrace59')]).then(([source,t])=>{
      dt=new Map(source.sections.flatMap(s=>s.blocks.filter(b=>b.kind==='requirement').map(b=>[b.code,b])));
      if(t.sourceSha256===source.sourceSha256)trace=t;else dtFailed=true;
      if(tab==='requirements')renderInspector();
    }).catch(()=>{dtFailed=true;if(tab==='requirements')renderInspector();});
  }catch(error){$('status').replaceChildren(el('span','Не удалось открыть модель. '+error.message+' '),anchor('Исходная схема в PDF','./architecture/architecture-2026-11-11.pdf'));}
}
start();
