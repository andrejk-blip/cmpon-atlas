'use strict';

// The matrix adds role assignments to the same Draw.io occurrences used in the architecture workspace.
const matrixMap = {
  loading:null, scene:null, svg:null, host:null, key:'', params:null,
  sheet:null, source:null, catalogue:null, portrait:null, cameras:new Map(), focusKey:''
};
const matrixExternalBookmarks = {
  ern:['ern'], sur:['resources'], archive:['archives'],
  suppliers:['gar','sfr','zags','mvd','agriculture'],
  recipients:['epgu','agencies','togs']
};
const matrixAreaBookmarks = {
  channels:['iam','esia','respondent','interviewer'], collection:['collect','respondent','interviewer','ocr'],
  service:['personnel','legal'], protected:['secure','secure-store'], border:['gate'],
  production:['process','publish','portal','analytics','monitor','nsud'],
  registers:['administrative','warehouse','standards','indicators'], planning:['plan','design','objects'], open:['open']
};
const matrixSvgNS='http://www.w3.org/2000/svg';
function matrixMapURL(p,patch={}){
  const next={...p,...patch};
  const edge=matrixMap.sheet?.edges.find(e=>e.id===next.cell);
  const node=edge?(next.node||matrixMapSelection(p).node?.id):next.cell;
  return url('map',{mode:'city',role:next.role,component:next.component,node,edge:edge?.id,area:next.area,direction:next.direction,zone:next.zone,external:next.external,roads:next.roads});
}
function matrixArchitectureURL(p,tab){
  const destination=new URL('architecture.html',registry);
  const choice=new URLSearchParams({view:p.view==='plan'?'plan':'city'});
  if(p.cell)choice.set('cell',p.cell);
  else if(architectureModules.has(p.component))choice.set('module',p.component);
  if(p.role)choice.set('role',p.role);
  if(tab)choice.set('tab',tab);
  destination.searchParams.set('matrix',currentHash());
  destination.hash=choice.toString();
  return destination.href;
}
function matrixMapParams(params){
  return {
    role:Object.hasOwn(data.roles,params.role)?params.role:'',
    component:Object.hasOwn(data.components,params.component)?params.component:'',
    external:Object.hasOwn(matrixExternalBookmarks,params.external)?params.external:'',
    cell:params.edge||params.node||params.cell||'',node:params.node||'',area:params.area||'',direction:params.direction||'',zone:params.zone==='all'?'':params.zone||'',
    roads:['off','focus'].includes(params.roads)?params.roads:''
  };
}
function matrixLoadMx(){
  if(window.mxGraph)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    window.mxLoadResources=false;window.mxLoadStylesheets=false;window.mxForceIncludes=false;
    window.mxBasePath=new URL('architecture/vendor',registry).href;
    script.src=new URL('architecture/vendor/mxgraph-4.2.2.min.js',registry).href;
    script.onload=()=>window.mxGraph?resolve():reject(Error('Не удалось открыть библиотеку Draw.io'));
    script.onerror=()=>reject(Error('Не удалось открыть библиотеку Draw.io'));
    document.head.append(script);
  });
}
function matrixMapSource(){
  if(!matrixMap.loading){
    matrixMap.loading=(async()=>{
      const [book,graphics,controls,records,,catalogue]=await Promise.all([
        import(new URL('architecture/source-book.js?v=depth1',registry)),
        import(new URL('architecture/source-scene.js?v=cast2',registry)),import(new URL('architecture/neoseoul/view-controls.js?v=life1',registry)),
        import(new URL('architecture/neoseoul/records-inspector.js?v=modules1',registry)),matrixLoadMx(),
        architectureCatalogue || fetch(new URL('architecture/model.json',registry)).then(r=>{if(!r.ok)throw Error('Недоступен каталог компонентов');return r.json();})
      ]);
      const xml=await book.diagrams();
      const diagram=Array.from(xml.querySelectorAll('diagram')).find(page=>page.getAttribute('id')===book.MAIN);
      if(!diagram)throw Error('В книге отсутствует компонентный лист');
      matrixMap.sheet=book.readSheet(diagram,book.MAIN,catalogue);
      matrixMap.mountCityActions=graphics.mountCityActions;matrixMap.mountCityVisits=graphics.mountCityVisits;matrixMap.source=book;matrixMap.controls=controls;matrixMap.records=records;
      matrixMap.catalogue=new Map(catalogue.nodes.map(n=>[n.id,n]));
      return graphics.SourceScene;
    })().catch(error=>{matrixMap.loading=null;throw error;});
  }
  return matrixMap.loading;
}
function matrixMapNode(n){return n && !n.caption && matrixMap.catalogue.get(n.model);}
function matrixMapModule(n){return matrixMapNode(n)?.module||'';}
function matrixActorRoles(n){
  if(n?.kind!=='actor')return [];
  return planRoles(sourcePlanModel.nodes.find(record=>record.id===n.id)).filter(id=>Object.hasOwn(data.roles,id));
}
function matrixMapPlaces(){return matrixMap.sheet.nodes.filter(n=>!n.caption && n.kind!=='note');}
function matrixMapMatch(n,role){
  const module=matrixMapModule(n);
  if(!role||!module)return '';
  return operation(role,module)?'operation':'';
}
function matrixLegacyPlaces(groups,external){
  if(!groups)return [];
  return matrixMapPlaces().filter(n=>groups.includes(n.model)&&(!external||
    n.inside===false && (n.model!=='epgu'||n.label==='ЛК на ЕПГУ')));
}
function matrixMapSelection(p){
  const sheet=matrixMap.sheet;
  if(p.cell){
    const node=sheet.byId.get(p.cell);
    if(node&&!node.caption)return {node,places:[node]};
    const edge=sheet.edges.find(e=>e.id===p.cell);
    if(edge)return {edge,places:[]};
  }
  if(p.component){
    const places=matrixMapPlaces().filter(n=>matrixMapModule(n)===p.component);
    return {node:places[0],places};
  }
  if(p.external){
    const places=matrixLegacyPlaces(matrixExternalBookmarks[p.external],true);
    return {node:places.length===1?places[0]:null,places};
  }
  return {places:[]};
}
function matrixObjectCaption(node){
  const same=matrixMapPlaces().filter(n=>n.label===node.label);
  let fragment=node.path;
  if(same.length>1&&same.every(n=>n.path===fragment))fragment+=' · '+(same.findIndex(n=>n.id===node.id)+1);
  return matrixMap.source.placeName(node)+' · '+fragment;
}
function matrixCellLink(p,id,caption){
  const node=matrixMap.sheet.byId.get(id);
  return chip(matrixMapURL(p,{cell:id,component:matrixMapModule(node),external:''}),caption);
}
function matrixMapDetails(p,selected){
  const {sheet,source}=matrixMap,{node,edge,places}=selected;
  const module=node?matrixMapModule(node):p.component;
  const geometryLink=(id,tab)=>chip(matrixArchitectureURL({...p,cell:id,view:'plan'},tab),'Открыть на инженерной схеме');
  const flowName=e=>source.edgeDirection(sheet,e);
  const flowDetail=e=>e.label||'Состав потока на листе не подписан';
  if(edge){
    const ids=source.terminals(edge);
    const links=ids.map(id=>sheet.byId.has(id)?matrixCellLink(p,id,source.placeName(sheet.byId.get(id))):'').filter(Boolean);
    const free=[];
    if(!edge.source)free.push(edge.pts[0]);
    if(!edge.target)free.push(edge.pts.at(-1));
    return '<section class="detail"><p class="over">'+(edge.annotation?'Выноска':edge.dashed?'Технический поток':'Основной поток')+'</p><h2>'+esc(flowName(edge))+'</h2><p>'+esc(flowDetail(edge))+'</p>'+
      (edge.crosses?'<p class="small">Пересекает границу ГИС ЦАП.</p>':'')+
      (free.length?'<p class="small">Конец задан координатами Draw.io · '+free.map(([x,y])=>[x,y].map(v=>+v.toFixed(2)).join(', ')).join(' / ')+'</p>':'')+
      '<div class="chipset">'+links.join('')+geometryLink(edge.id,'flows')+'</div></section>';
  }
  const parts=[];
  if(module && data.components[module]){
    parts.push('<section class="detail">'+(node?'<p class="map-source-path">'+esc(node.path)+'</p>':'')+componentDetail(module,p.role,node?{title:source.placeName(node),link:geometryLink(node.id,'roles')}:null)+
      (!node?'<p class="small">Самостоятельное размещение для этого модуля на основном листе не указано.</p>':'')+'</section>');
  }else if(node){
    const roles=matrixActorRoles(node);
    parts.push('<section class="detail"><p class="over">'+esc(node.path)+'</p><h2>'+esc(source.placeName(node))+'</h2>'+geometryLink(node.id,'summary')+
      (roles.length?'<h3>Профили ФТТ</h3><div class="chipset">'+roles.map(roleChip).join('')+'</div>':'')+'</section>');
  }else if(places.length){
    parts.push('<section class="detail"><h2>Объекты на исходном листе</h2><div class="chipset">'+places.map(n=>matrixCellLink(p,n.id,source.placeName(n))).join('')+'</div></section>');
  }else if(p.role){
    parts.push('<section class="detail">'+roleIntro(p.role)+'</section>');
  }
  if(node){
    const incident=sheet.edges.filter(e=>!e.annotation && (e.source===node.id||e.target===node.id));
    const allModulePlaces=module?matrixMapPlaces().filter(n=>matrixMapModule(n)===module):[];
    parts.push('<section class="city-relations">'+(allModulePlaces.length>1?'<h3>Вхождения компонента</h3><div class="chipset">'+allModulePlaces.map(n=>matrixCellLink(p,n.id,matrixObjectCaption(n))).join('')+'</div>':'')+
      '<h3>Связи выбранного объекта · '+incident.length+'</h3>'+(incident.length?'<ul>'+incident.map(e=>'<li><a data-focus-flow href="'+esc(matrixMapURL(p,{cell:e.id,component:'',external:''}))+'">'+esc(flowName(e))+'</a><small>'+esc(flowDetail(e))+'</small></li>').join('')+'</ul>':'<p class="small">К этому объекту на листе не закреплены стрелки.</p>')+'</section>');
  }
  return parts.join('');
}
function vectorMapView(params){
  const legacyCity=(params.external||params.zone||params.roads)&&!params.node&&!params.edge;
  return params.mode==='city'||legacyCity?sourceCityView(params):sourceMapView(params);
}
function sourceCityView(params){
  const p=matrixMapParams(params);
  queueMicrotask(()=>mountMatrixMap(p));
  const button=(action,title,text)=>'<button type="button" data-camera="'+action+'" aria-label="'+title+'" title="'+title+'">'+text+'</button>';
  return head('Карта компонентов','Компонентная схема ЦМПОН от 11 ноября 2026 года · операции выбранной роли',chip(matrixArchitectureURL(p),'Архитектура ЦМПОН'))+planModeBar('city',params)+
    '<div class="tools city-filters">'+field('role','Роль',named(data.roles),p.role,'Все роли')+
    '<label>Компонент матрицы<select id="matrix-map-component">'+options([['','Все компоненты'],...named(data.components)],p.component)+'</select></label>'+
    '<label>Область листа<select id="matrix-map-zone"><option value="">Весь лист</option></select></label>'+
    '<label>Объект на листе<select id="matrix-map-object"><option value="">Выбрать объект</option></select></label></div>'+
    '<section id="matrix-source-map" class="city-workspace" aria-label="Компонентная схема ЦМПОН">'+
    '<div class="city-mapbar"><span class="map-caption">ЦМПОН в ГИС ЦАП</span>'+
    '<div class="city-controls"><label>Потоки<select id="matrix-map-flows">'+options([['','Все на листе'],['focus','Выбранного объекта'],['off','Скрыты']],p.roads)+'</select></label>'+
    button('left','Повернуть влево','↶')+button('right','Повернуть вправо','↷')+
    button('out','Уменьшить карту','−')+'<output class="city-percent">100%</output>'+button('in','Увеличить карту','+')+
    button('fit','Показать весь лист','Весь лист')+'<button type="button" class="map-motion" aria-label="Приостановить движение"><span class="motion-glyph" aria-hidden="true"></span></button></div></div>'+
    '<div class="city-viewport"><button class="city-screen-action" type="button" aria-label="На весь экран"><span class="fs-glyph" aria-hidden="true"></span><span class="city-fs-name">На весь экран</span></button><p class="map-loading" role="status">Загружаем компонентную схему…</p><div class="map-tooltip" role="tooltip" hidden></div></div>'+
    '<div class="city-status">'+(p.role?'<span class="city-role-key">'+roleAvatar(p.role,{size:'city'})+esc(data.roles[p.role].name)+'</span><span><i class="map-dot"></i> Операция по ФТТ</span>':'<span>Край острова обозначает границу ГИС ЦАП. Вложенные контуры выделены на поверхности.</span>')+'</div></section>'+
    '<div id="city-inspector" class="city-info" tabindex="-1"></div>';
}
function matrixMapTip(id,x,y){
  const tip=matrixMap.host?.querySelector('.map-tooltip');
  if(!tip)return;
  const n=matrixMap.sheet.byId.get(id),e=!n&&matrixMap.sheet.edges.find(e=>e.id===id);
  const ui=matrixMap.controls;
  if(!id||!n&&!e){ui.writeCityTip(tip,null);return;}
  ui.writeCityTip(tip,id,n?n.path:e.annotation?'Выноска':e.dashed?'Технический поток':'Основной поток',
    n?matrixMap.source.placeName(n):e.label||'Связь без подписи',
    n?matrixMap.catalogue.get(n.model)?.description:matrixMap.source.edgeDirection(matrixMap.sheet,e),x,y);
}
function matrixDrawAvatar(root,camera,sheet){
  const portrait=matrixMap.portrait;
  if(!portrait)return;
  const lot=sheet.byId.get(portrait.node.id)||portrait.node;
  const world=[lot.x+lot.w*.5,lot.y+lot.h+3,0],height=20;
  // The animated matrix sprite stands on the pavement at the chosen component.
  function update(view){
    const [x,y]=view.project(world);
    const h=height*view.k*view.sz, w=h*135/183;
    portrait.element.setAttribute('width',w);
    portrait.element.setAttribute('height',h);
    portrait.element.setAttribute('x',x-w*.5);
    portrait.element.setAttribute('y',y-h*portrait.baseline/183);
  }
  update(camera);
  root.append(portrait.element);
  return {element:portrait.element,world,height,update};
}
function matrixSelectCell(id,focus=false){
  const p=matrixMap.params,n=matrixMap.sheet.byId.get(id);
  if(!p)return;
  const key=matrixMapURL(p,{cell:id,component:matrixMapModule(n),external:''});
  if(focus)matrixMap.focusKey=key;
  navigate(key);
  matrixMap.svg.focus({preventScroll:true});
}
function matrixMapPortrait(node,p){
  if(!p.role||!roleAvatarId(p.role))return null;
  // Each actor occurrence carries its own city likeness (including the respondent at the market).
  if(node?.kind==='actor'||!node&&matrixMapPlaces().some(n=>matrixActorRoles(n).includes(p.role)))return null;
  const candidate=node ? (matrixMapMatch(node,p.role)?node:null) :
    data.roles[p.role].links.map(([m])=>matrixMapPlaces().find(n=>n.kind!=='actor'&&matrixMapModule(n)===m)).find(Boolean);
  if(!candidate)return null;
  const wrapper=document.createElementNS(matrixSvgNS,'foreignObject');
  wrapper.setAttribute('aria-hidden','true');wrapper.setAttribute('pointer-events','none');
  const div=document.createElement('div');div.className='map-character';div.innerHTML=roleAvatar(p.role,{size:'city'});wrapper.append(div);
  return {element:wrapper,node:candidate,baseline:p.role==='system'?175:179};
}
function matrixMapCamera(scene){
  return {origin:[...scene.origin],zoom:scene.zoom,angle:scene.angle,pitch:scene.pitch,focusRect:scene.focusRect&&{...scene.focusRect}};
}
async function mountMatrixMap(p){
  const host=document.getElementById('matrix-source-map'),key=currentHash();
  if(!host)return;
  const change=(patch)=>navigate(matrixMapURL(p,patch),true);
  const component=document.getElementById('matrix-map-component');
  component.onchange=()=>{change({component:component.value,cell:'',external:'',zone:''});document.getElementById('matrix-map-component')?.focus({preventScroll:true});};
  const roads=document.getElementById('matrix-map-flows');
  roads.onchange=()=>change({roads:roads.value});
  const viewport=host.querySelector('.city-viewport');
  let Scene;
  try{Scene=await matrixMapSource();}catch(error){
    if(host.isConnected)viewport.querySelector('.map-loading').innerHTML='Не удалось загрузить карту. '+chip(matrixArchitectureURL(p),'Открыть архитектуру')+' <button type="button" class="map-retry">Повторить</button>';
    host.querySelector('.map-retry')?.addEventListener('click',()=>render());
    return;
  }
  if(!host.isConnected||currentHash()!==key)return;
  const {sheet,source}=matrixMap;
  const previous=matrixMap.params;
  const selected=matrixMapSelection(p),node=selected.node,edge=selected.edge,id=node?.id||edge?.id||'';
  // The role catalogue can refer to several occurrences. Switch to the exact
  // occurrence the city resolved, even if the user selected a module by name.
  const modes=host.parentElement.querySelector('.plan-modes');
  if(modes){
    const [planLink,cityLink]=modes.querySelectorAll('a');
    planLink.setAttribute('href',planRoute({role:p.role,component:node?matrixMapModule(node):p.component,
      node:node?.id||p.node,edge:edge?.id,area:p.area,direction:p.direction}));
    cityLink.setAttribute('href',key);
  }
  if(matrixMap.key&&matrixMap.scene){
    matrixMap.cameras.set(matrixMap.key,matrixMapCamera(matrixMap.scene));
    if(matrixMap.cameras.size>60)matrixMap.cameras.delete(matrixMap.cameras.keys().next().value);
  }
  matrixMap.host=host;matrixMap.params=p;matrixMap.key=key;
  matrixMap.portrait=edge||p.external&&!node||p.component&&!node?null:matrixMapPortrait(node,p);
  if(!matrixMap.scene){
    const svg=document.createElementNS(matrixSvgNS,'svg');svg.classList.add('city-svg');
    svg.setAttribute('tabindex','0');svg.setAttribute('role','group');
    matrixMap.svg=svg;
    matrixMap.scene=new Scene(svg,{pick:matrixSelectCell,tip:matrixMapTip,decorate:matrixDrawAvatar,
      clear:()=>{const q=matrixMap.params;if(q&&(q.cell||q.component||q.external))navigate(matrixMapURL(q,{cell:'',component:'',external:''}),true);},
      motion:()=>matrixMap.controls.updateMotionControl(matrixMap.host?.querySelector('.map-motion'),matrixMap.scene),
      camera:({percent})=>{const label=matrixMap.host?.querySelector('.city-percent');if(label)label.textContent=percent+'%';}});
    matrixMap.scene.setSheet(sheet);
  }
  const scene=matrixMap.scene;
  viewport.querySelector('.map-loading').remove();
  viewport.prepend(matrixMap.svg);
  matrixMap.mountCityVisits(viewport,kind=>scene.inspectVisit(kind));
  matrixMap.svg.setAttribute('aria-label','3D-город · '+sheet.title);
  const recorded=matrixMap.cameras.get(key);
  const region=sheet.frames.find(n=>n.id===p.zone);
  const normalizedZone=p.zone||p.area;
  const matrixAreas={access:'channels',sources:'suppliers',outputs:'recipients',protected:'protected',open:'open'};
  if(recorded){Object.assign(scene,recorded);}
  else if(!previous || previous.area!==p.area || previous.zone!==p.zone || previous.external!==p.external || (!p.cell&&previous.component!==p.component)){
    const legacyArea=matrixAreas[normalizedZone]||normalizedZone;
    const areaNodes=matrixAreaBookmarks[legacyArea]||matrixExternalBookmarks[legacyArea];
    const oldArea=matrixLegacyPlaces(areaNodes,!!matrixExternalBookmarks[legacyArea]),standalone=node||edge;
    if(region)scene.focus(region);
    else if(normalizedZone&&oldArea.length&&!standalone)scene.focus(source.bounds(oldArea));
    else if(selected.places.length>1)scene.focus(source.bounds(selected.places));
    else if(standalone)scene.focus(standalone);
    else scene.reset();
  }
  const roleMatches=new Map(),actors=new Set();
  if(p.role)for(const n of matrixMapPlaces()){
    const match=matrixMapMatch(n,p.role);if(match)roleMatches.set(n.id,match);
    if(matrixActorRoles(n).includes(p.role))actors.add(n.id);
  }
  scene.flowMode=p.roads==='off'?'none':p.roads==='focus'?'focus':'all';
  scene.setState({view:'city',cell:id,filtered:!!p.role,
    edgeVisible:()=>true,roleMatch:n=>roleMatches.get(n.id),isDim:n=>!!p.role&&n.kind!=='frame'&&!roleMatches.has(n.id)&&!actors.has(n.id)});
  const motion=host.querySelector('.map-motion');
  motion.onclick=()=>scene.setPaused(!scene.paused);matrixMap.controls.updateMotionControl(motion,scene);
  matrixMap.controls.bindCityScreen(document.getElementById('app'),host.querySelector('.city-screen-action'));
  const camera=scene.cameraGeometry();
  if(camera)host.querySelector('.city-percent').textContent=camera.percent+'%';
  const objects=document.getElementById('matrix-map-object');
  const items=matrixMapPlaces().filter(n=>n.label).sort((a,b)=>a.label.localeCompare(b.label,'ru'));
  objects.innerHTML=options([['','Выбрать объект'],...items.map(n=>[n.id,matrixObjectCaption(n)])],id);
  objects.onchange=()=>{if(objects.value)matrixSelectCell(objects.value,true);else change({cell:'',component:'',external:''});};
  const zones=document.getElementById('matrix-map-zone');
  zones.innerHTML=options([['','Весь лист'],...sheet.frames.map(n=>[n.id,source.placeName(n)])],region?.id);
  zones.onchange=()=>change({zone:zones.value,area:'',cell:'',component:'',external:''});
  const panel=document.getElementById('city-inspector');panel.innerHTML=matrixMapDetails(p,selected);
  if(node){
    const section=panel.querySelector('section')||panel;
    matrixMap.mountCityActions(section,scene,node);
    matrixMap.records.mountRecordInspector(section,node,()=>scene.invalidate());
  }
  panel.addEventListener('click',event=>{
    const link=event.target.closest('a[data-focus-flow]');
    if(link&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)matrixMap.focusKey=link.hash;
  });
  for(const b of host.querySelectorAll('[data-camera]')){
    b.addEventListener('click',()=>{
      const op=b.dataset.camera;
      scene.stepCamera(op);
      if(op==='fit'&&(p.zone||p.area))change({zone:'',area:'',cell:'',component:'',external:''});
    });
  }
  if(id){
    const focusSelection=()=>{scene.flyTo(node||edge);scene.reveal();};
    const fit=document.createElement('button');fit.type='button';fit.textContent='Приблизить к выбору';fit.onclick=focusSelection;
    host.querySelector('.city-controls:last-child').append(fit);
    if(matrixMap.focusKey===key){matrixMap.focusKey='';focusSelection();}
  }else if(!p.role&&!p.component&&!p.external){
    const actions=document.createElement('div');actions.className='city-air-actions';
    for(const [name,look] of [['Рассмотреть аэротакси',()=>scene.inspectAirTaxi()],['Рассмотреть преследователя',()=>scene.inspectAerialFigure()]]){
      const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=look;actions.append(b);
    }
    host.querySelector('.city-status').append(actions);
  }
}
