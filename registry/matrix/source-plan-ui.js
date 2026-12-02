'use strict';

// Coordinates follow the PDF sheet. The separate catalogue contains the role,
// scenario and requirement relationships and never supplies inferred diagram edges.
const planAreaNames = {
  all:'Вся схема', access:'Участники и каналы доступа', protected:'Защищённый контур',
  open:'Открытый контур', sources:'Внешние источники', outputs:'Получатели результатов'
};
const planCameraHistory = new Map();
const planFlowStyles = {neutral:'#385674', incoming:'#175098', outgoing:'#a3450b', both:'#694091', selected:'#733694'};
const planSourceBase = 'sources/cmpon-2026-11-11';
function planModeBar(mode,p){
  const state=planNodeSet(planIndex(),p);
  const common={role:p.role,component:p.component,node:p.node||state.selected?.id,edge:p.edge,area:p.area,direction:p.direction};
  const links=[['plan',url('map',common),'Исходная схема'],['city',url('map',{mode:'city',...common}),'Город компонентов']];
  return '<div class="plan-switchbar"><nav class="plan-modes" aria-label="Вид карты">'+links.map(([key,href,title])=>'<a href="'+esc(href)+'"'+(mode===key?' aria-current="page"':'')+'>'+title+'</a>').join('')+'</nav><div class="plan-downloads"><span>Скачать</span> <a href="'+planSourceBase+'.pdf" download>PDF</a> <a href="'+planSourceBase+'.drawio" download>draw.io</a></div></div>';
}
function planRoute(p,patch={}){
  const keys=['role','component','node','edge','area','direction'];
  const next={...p,...patch};
  return url('map',Object.fromEntries(keys.map(key=>[key,next[key]])));
}
function planNodeRoute(p,n){return planRoute(p,{node:n.id,component:n.component||'',edge:'',direction:'',area:''});}
function planEdgeRoute(p,e){return planRoute(p,{edge:e.id});}
function planRoles(n){return n?(Array.isArray(n.role)?n.role:[n.role]).filter(Boolean):[];}
function planArrowEnds(edge){
  if(edge.direction==='reverse')return [edge.to,edge.from];
  return [edge.from,edge.to];
}
function planDirection(edge,id){
  if(!id)return 'neutral';
  if(edge.direction==='both'||edge.from===edge.to&&edge.from===id&&edge.direction!=='none')return 'both';
  if(edge.direction==='none')return 'neutral';
  return planArrowEnds(edge)[0]===id?'outgoing':'incoming';
}
const planDirNames={incoming:'Входящие',outgoing:'Исходящие',both:'Двусторонние',neutral:'Без направления'};
function planKind(n){
  if(n.component&&data.components[n.component])return 'Компонент';
  if(planRoles(n).length||n.kind==='actor')return 'Участник';
  return ({external:'Внешняя система',container:'Группа',frame:'Граница',zone:'Контур',channel:'Канал',storage:'Хранилище',store:'Хранилище',database:'Хранилище',group:'Группа'})[n.kind]||'Объект схемы';
}
function planIndex(){
  const nodes=sourcePlanModel.nodes.filter(n=>n.name&&n.kind!=='legend');
  const edges=sourcePlanModel.edges.filter(e=>e.kind==='main'||e.kind==='technical');
  return {nodes,edges,byId:new Map(nodes.map(n=>[n.id,n])),edgeById:new Map(edges.map(e=>[e.id,e]))};
}
function planNodeSet(index,p){
  const role=data.roles[p.role]&&p.role;
  const occurrences=index.nodes.filter(n=>p.component&&p.component===n.component);
  const actors=role?index.nodes.filter(n=>planRoles(n).includes(role)):[];
  const selected=index.byId.get(p.node)||occurrences[0]||(!p.area&&actors[0]);
  return {selected,actors,occurrences,role};
}
function planFreeName(edge,id,side){
  if(id)return 'Объект без подписи';
  return (side==='from'?edge.fromName:edge.toName)||'Точка без привязки в draw.io';
}
function planFlowEndpoints(edge,index){
  const [a,b]=planArrowEnds(edge),reverse=edge.direction==='reverse';
  const first=index.byId.get(a)?.name||planFreeName(edge,a,reverse?'to':'from');
  const second=index.byId.get(b)?.name||planFreeName(edge,b,reverse?'from':'to');
  const sign=edge.direction==='both'?' ↔ ':edge.direction==='none'?' — ':' → ';
  return {first,second,sign,text:first+sign+second};
}
function planFlowLabel(edge){return edge.label||(edge.kind==='technical'?'Технический обмен без подписи':'Поток без подписи');}
function planSvgBox(rect,pad=0){const [x,y,w,h]=rect;return 'x="'+(x-pad)+'" y="'+(y-pad)+'" width="'+(w+2*pad)+'" height="'+(h+2*pad)+'"';}
function planMarkers(){
  return Object.entries(planFlowStyles).map(([id,color])=>'<marker id="plan-tip-'+id+'" viewBox="0 0 12 12" markerWidth="8" markerHeight="8" refX="11" refY="6" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M1 1L11 6L1 11L3 6Z" fill="'+color+'" stroke="white" stroke-width=".65"/></marker>').join('');
}
function planLine(edge,style,context){
  if(!edge.path)return '';
  const start=['both','reverse'].includes(edge.direction),end=['both','forward'].includes(edge.direction);
  const tip='url(#plan-tip-'+style+')';
  return '<path class="plan-line'+(context?' pl-context':'')+'" d="'+esc(edge.path)+'" stroke="'+planFlowStyles[style]+'"'+(start?' marker-start="'+tip+'"':'')+(end?' marker-end="'+tip+'"':'')+(edge.kind==='technical'?' stroke-dasharray="3 2.8"':'')+'/>';
}
function planGraph(index,p,state){
  const {selected,actors,role}=state, edge=index.edgeById.get(p.edge);
  const textRects=sourcePlanModel.textRects||sourcePlanModel.labels.map(l=>l.rect);
  const overlayMask='<mask id="plan-text-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="'+sourcePlanModel.width+'" height="'+sourcePlanModel.height+'"><rect width="'+sourcePlanModel.width+'" height="'+sourcePlanModel.height+'" fill="white"/>'+textRects.map(r=>'<rect '+planSvgBox(r)+' fill="black"/>').join('')+'</mask>';
  const related=selected?index.edges.filter(e=>e.from===selected.id||e.to===selected.id):[];
  const shown=related.filter(e=>!p.direction||planDirection(e,selected.id)===p.direction);
  const active=edge?[edge]:shown, adjacent=new Set(active.flatMap(e=>[e.from,e.to]).filter(Boolean));
  const selectedId=selected?.id;
  const outline=(n,cls)=>'<rect class="plan-outline '+cls+'" '+planSvgBox(n.rect,1.3)+' rx="2"/>';
  const markRoles=role?index.nodes.filter(n=>n.component&&operation(role,n.component)):[];
  const lines=active.map(e=>e.path?'<path class="plan-line-halo" d="'+esc(e.path)+'"/>'+planLine(e,edge?'selected':planDirection(e,selectedId),false):'').join('');
  const labelHits=new Map();
  for(const label of sourcePlanModel.labels){
    if(!labelHits.has(label.edge))labelHits.set(label.edge,[]);
    labelHits.get(label.edge).push('<rect '+planSvgBox(label.rect)+'/>');
  }
  const hitNodes=index.nodes.slice().sort((a,b)=>b.rect[2]*b.rect[3]-a.rect[2]*a.rect[3]);
  return '<svg class="plan-svg" viewBox="0 0 '+sourcePlanModel.width+' '+sourcePlanModel.height+'" role="group" aria-label="Компонентная схема ЦМПОН в ГИС ЦАП"><defs>'+planMarkers()+overlayMask+'</defs>'+
    '<use class="plan-sheet" href="sources/cmpon-plan.svg#cmpon-sheet" aria-hidden="true"/>'+
    '<g mask="url(#plan-text-mask)" aria-hidden="true" pointer-events="none">'+(edge||selected?'':index.edges.map(e=>planLine(e,'neutral',true)).join(''))+
    markRoles.map(n=>outline(n,'pl-role')).join('')+actors.filter(n=>n!==selected).map(n=>outline(n,'pl-actor')).join('')+
    [...adjacent].filter(id=>id!==selectedId&&index.byId.has(id)).map(id=>outline(index.byId.get(id),'pl-neighbor')).join('')+lines+
    (selected?outline(selected,'pl-selected'):'')+'</g>'+
    '<g class="plan-hits">'+hitNodes.map(n=>'<a href="'+esc(planNodeRoute(p,n))+'" tabindex="-1" data-plan-node="'+esc(n.id)+'" aria-label="'+esc(n.name)+'"><rect '+planSvgBox(n.rect)+'/><title>'+esc(n.name)+'</title></a>').join('')+'</g>'+
    '<g class="plan-flow-hits">'+(edge||selected?active:index.edges).filter(e=>e.path).map(e=>'<a href="'+esc(planEdgeRoute(p,e))+'" tabindex="-1" aria-label="'+esc(planFlowLabel(e)+' · '+planFlowEndpoints(e,index).text)+'"><path d="'+esc(e.path)+'" mask="url(#plan-text-mask)"/>'+(labelHits.get(e.id)||[]).join('')+'<title>'+esc(planFlowLabel(e)+' · '+planFlowEndpoints(e,index).text)+'</title></a>').join('')+'</g></svg>';
}
function planAreaFor(n){
  const [x,y,w,h]=n.rect,cx=x+w/2,cy=y+h/2;
  return Object.entries(sourcePlanModel.areas).filter(([id])=>id!=='all').sort((a,b)=>a[1][2]*a[1][3]-b[1][2]*b[1][3]).find(([,r])=>cx>=r[0]&&cx<=r[0]+r[2]&&cy>=r[1]&&cy<=r[1]+r[3])?.[0];
}
function planFlowList(index,p,state){
  const node=state.selected, edge=index.edgeById.get(p.edge);
  if(!node&&!edge)return '';
  if(edge){
    const [a,b]=planArrowEnds(edge);
    const ends=planFlowEndpoints(edge,index);
    const end=(id,name)=>index.byId.has(id)?chip(planNodeRoute(p,index.byId.get(id)),name):'<span>'+esc(name)+'</span>';
    return '<section class="plan-detail"><p class="over">'+(edge.kind==='technical'?'Дополнительный поток · пунктир':'Основной поток')+'</p><h3>'+esc(planFlowLabel(edge))+'</h3><div class="plan-endpoints">'+end(a,ends.first)+'<b>'+ends.sign+'</b>'+end(b,ends.second)+'</div>'+
      (edge.note?'<p>'+esc(edge.note)+'</p>':'')+(edge.direction==='none'?'<p class="small">В источнике у этой линии нет наконечника.</p>':'')+
      (node?chip(planRoute(p,{edge:''}),'Все связи объекта'):'')+'</section>';
  }
  const related=index.edges.filter(e=>e.from===node.id||e.to===node.id);
  const dirs=['incoming','outgoing','both','neutral'].map(key=>[key,related.filter(e=>planDirection(e,node.id)===key)]).filter(([,arr])=>arr.length);
  const nav=dirs.length>1?'<nav class="plan-dirnav" aria-label="Направление потока">'+[['','Все',related.length],...dirs.map(([k,a])=>[k,planDirNames[k],a.length])].map(([key,title,count])=>'<a href="'+esc(planRoute(p,{node:node.id,direction:key,edge:''}))+'"'+((p.direction||'')===key?' aria-current="true"':'')+'>'+esc(title)+' <b>'+count+'</b></a>').join('')+'</nav>':'';
  return '<section class="plan-detail"><p class="over">'+esc(planKind(node))+'</p><h3>'+esc(node.name)+'</h3>'+nav+
    (!related.length?'<p>У этого объекта нет непосредственно привязанных стрелок в draw.io.</p>':'')+
    dirs.filter(([k])=>!p.direction||k===p.direction).map(([key,items])=>'<div class="plan-flow-group"><h4><i class="pl-dot pd-'+key+'"></i>'+planDirNames[key]+'</h4><ul>'+items.map(e=>{
      const ends=planFlowEndpoints(e,index);
      return '<li><a href="'+esc(planEdgeRoute({...p,node:node.id},e))+'"><strong>'+esc(planFlowLabel(e))+'</strong><span>'+esc(ends.text)+'</span></a></li>';
    }).join('')+'</ul></div>').join('')+'</section>';
}
function sourceMapView(p){
  const index=planIndex(),state=planNodeSet(index,p),{selected,role}=state,edge=index.edgeById.get(p.edge);
  const component=selected?.component||p.component;
  const card=data.components[component]?componentDetail(component,role):role?roleIntro(role):'';
  const area=Object.hasOwn(planAreaNames,p.area)?p.area:'all';
  const selection=edge?'<strong>'+esc(planFlowLabel(edge))+'</strong><span>'+esc(planFlowEndpoints(edge,index).text)+'</span>':selected?'<strong>'+esc(selected.name)+'</strong><span>Связей на схеме · '+index.edges.filter(e=>e.from===selected.id||e.to===selected.id).length+'</span>':'';
  const selectedRole=selected&&!role?planRoles(selected).filter(id=>data.roles[id]):[];
  queueMicrotask(()=>planMount(index,p,state));
  return head('Карта компонентов','ЦМПОН в ГИС ЦАП · компонентная схема от 11 ноября 2026 года')+planModeBar('plan',p)+
    '<div class="plan-toolbar"><div class="plan-search"><label for="plan-search">Поиск по схеме</label><input id="plan-search" type="search" autocomplete="off" placeholder="Участник, компонент или поток" aria-controls="plan-search-results"><div id="plan-search-results" class="plan-results" hidden></div></div>'+
    '<label>Фрагмент<select data-plan-area>'+options(Object.entries(planAreaNames),area)+'</select></label>'+
    '<label>Роль ФТТ и рабочие роли<select data-plan-role>'+options([['','Все роли'],...named(data.roles)],role||'')+'</select></label></div>'+
    '<section class="plan-workspace" aria-label="Просмотр схемы"><div class="plan-mapbar">'+
    '<div class="plan-summary" aria-live="polite">'+(role?'<span class="city-role-key">'+roleAvatar(role,{size:'city'})+(data.roles[role].name===selected?.name?'':esc(data.roles[role].name))+'</span>':'')+(selection||'<strong>'+esc(planAreaNames[area])+'</strong>')+(selected||edge||role||p.component?'<a href="#map">Сбросить выбор</a>':'')+'</div><div class="plan-controls"><button data-plan-action="minus" aria-label="Уменьшить масштаб">−</button><output class="plan-percent" aria-label="Масштаб">100%</output><button data-plan-action="plus" aria-label="Увеличить масштаб">+</button><button data-plan-action="fit">Вся схема</button></div></div>'+
    '<div class="plan-viewport" tabindex="0" aria-label="Просмотр карты. Стрелки перемещают, плюс и минус меняют масштаб. Для выбора объекта используйте поиск.">'+planGraph(index,p,state)+'</div>'+
    '<div class="plan-footer"><span><i class="pl-dot pd-neutral"></i> Поток'+(selected?' &nbsp; <i class="pl-dot pd-incoming"></i> Входящий &nbsp; <i class="pl-dot pd-outgoing"></i> Исходящий':'')+'</span>'+
    ((selected||edge||card)?'<button data-plan-details>К связям и карточке ↓</button>':'<span>Выберите объект или стрелку</span>')+'</div></section>'+
    (selected||edge||card?'<div class="plan-details" id="plan-details" tabindex="-1">'+planFlowList(index,p,state)+(selectedRole.length?'<div class="plan-profile-links">Профили ФТТ '+selectedRole.map(roleChip).join(' ')+'</div>':'')+
    (card?'<section class="detail plan-catalog">'+(component&&!state.occurrences.length&&!selected?'<p class="small">У компонента нет отдельного обозначения на исходной схеме.</p>':'')+card+'</section>':'')+'</div>':'');
}
function planMount(index,p,state){
  const root=document.querySelector('.plan-workspace');if(!root||root.dataset.mounted)return;
  root.dataset.mounted='true';
  const search=document.getElementById('plan-search'), results=document.getElementById('plan-search-results');
  const viewport=root.querySelector('.plan-viewport'),svg=root.querySelector('.plan-svg');
  const percent=root.querySelector('.plan-percent'), edge=index.edgeById.get(p.edge),key=location.hash;
  const full=[0,0,sourcePlanModel.width,sourcePlanModel.height];
  const selected=state.selected, area=sourcePlanModel.areas[p.area]||full;
  const size=()=>[viewport.clientWidth||800,viewport.clientHeight||540];
  const center=([x,y,w,h])=>[x+w/2,y+h/2];
  const [ww,hh]=size();
  const fitScale=()=>Math.min(viewport.clientWidth/full[2],viewport.clientHeight/full[3]);
  let view={x:full[2]/2,y:full[3]/2,scale:Math.min(ww/full[2],hh/full[3])};
  const markers=svg.querySelectorAll('marker');
  function show(x,y,scale){
    const [w,h]=size(), fit=fitScale()||.2;
    scale=Math.max(fit,Math.min(12,scale));
    const vw=w/scale,vh=h/scale;
    const clamp=(n,span,extent)=>span>=extent?extent/2:Math.min(extent-span/2,Math.max(span/2,n));
    x=clamp(x,vw,full[2]);y=clamp(y,vh,full[3]);
    view={x,y,scale};
    svg.setAttribute('viewBox',[x-vw/2,y-vh/2,vw,vh].join(' '));
    percent.textContent=Math.round(100*scale/fit)+'%';
    // Arrowheads stay visible at overview scale and do not cover the endpoint text at high zoom.
    const tip=Math.max(selected||edge?6:3,Math.min(selected||edge?13:7,(selected||edge?11:6)/scale));
    for(const marker of markers){marker.setAttribute('markerWidth',tip);marker.setAttribute('markerHeight',tip);}
    planCameraHistory.set(key,{...view});
    if(planCameraHistory.size>120)planCameraHistory.delete(planCameraHistory.keys().next().value);
  }
  function frame(rect,margin=0,maxScale=12){
    const [cx,cy]=center(rect),[w,h]=size();
    show(cx,cy,Math.min(w/(rect[2]+2*margin),h/(rect[3]+2*margin),maxScale));
  }
  function edgeRect(e){
    const boxes=[];
    const ink=svg.querySelector('.plan-line:not(.pl-context)');
    if(ink&&e.path){const b=ink.getBBox();boxes.push([b.x,b.y,Math.max(1,b.width),Math.max(1,b.height)]);}
    for(const id of [e.from,e.to]){
      const n=index.byId.get(id);
      if(n&&n.rect[2]<=320&&n.rect[3]<=175)boxes.push(n.rect);
    }
    for(const l of sourcePlanModel.labels)if(l.edge===e.id)boxes.push(l.rect);
    if(!boxes.length)return full;
    const x=Math.min(...boxes.map(r=>r[0])),y=Math.min(...boxes.map(r=>r[1]));
    return [x,y,Math.max(...boxes.map(r=>r[0]+r[2]))-x,Math.max(...boxes.map(r=>r[1]+r[3]))-y];
  }
  const cached=planCameraHistory.get(key);
  if(cached)show(cached.x,cached.y,cached.scale);
  else if(edge)frame(edgeRect(edge),16,4.2);
  else if(selected){const [x,y,w,h]=selected.rect;frame([x,y,w,h],Math.max(30,Math.min(80,ww/20)),4.5);}
  else frame(area,area===full?0:8);
  function pointerPoint(x,y){
    const bounds=viewport.getBoundingClientRect();return [view.x+(x-bounds.x-bounds.width/2)/view.scale,view.y+(y-bounds.y-bounds.height/2)/view.scale];
  }
  function zoom(factor,point=[view.x,view.y]){
    const next=Math.max(fitScale(),Math.min(12,view.scale*factor));
    show(point[0]-(point[0]-view.x)*view.scale/next,point[1]-(point[1]-view.y)*view.scale/next,next);
  }
  root.querySelectorAll('[data-plan-action]').forEach(button=>button.onclick=()=>{
    const mode=button.dataset.planAction;
    if(mode==='fit'){frame(full);return;}
    zoom(mode==='plus'?1.45:1/1.45);
  });
  root.querySelector('[data-plan-details]')?.addEventListener('click',()=>{
    const d=document.getElementById('plan-details');d.focus({preventScroll:true});d.scrollIntoView({block:'start'});
  });
  // A result chosen below the drawing should bring its enlarged endpoints back on screen.
  const jumpToMap=e=>{
    const a=e.target.closest('a[href^="#map"]');
    if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();navigate(a.getAttribute('href'));
    queueMicrotask(()=>{
      const view=document.querySelector('.plan-workspace');if(!view)return;
      view.querySelector('.plan-viewport').focus({preventScroll:true});view.scrollIntoView({block:'start'});
    });
  };
  results.addEventListener('click',jumpToMap);
  document.getElementById('plan-details')?.addEventListener('click',jumpToMap);
  const areaSelect=document.querySelector('[data-plan-area]');
  areaSelect.onchange=()=>{
    const area=areaSelect.value,hash=planRoute(p,{area,node:'',component:'',edge:'',direction:''});
    planCameraHistory.delete(hash);navigate(hash);document.querySelector('[data-plan-area]')?.focus({preventScroll:true});
  };
  const roleSelect=document.querySelector('[data-plan-role]');
  roleSelect.onchange=()=>{
    navigate(url('map',{role:roleSelect.value}));document.querySelector('[data-plan-role]')?.focus({preventScroll:true});
  };
  const entries=[...index.nodes.map(n=>({title:n.name,meta:[planKind(n),planAreaNames[planAreaFor(n)]].filter(Boolean).join(' · '),alias:planRoles(n).map(id=>data.roles[id]?.name||'').join(' '),href:planNodeRoute(p,n)})),
    ...index.edges.map(e=>({title:planFlowLabel(e),meta:planFlowEndpoints(e,index).text,alias:'',href:planEdgeRoute({...p,node:'',component:'',direction:''},e)}))];
  let limit=18;
  function searchNow(){
    const q=norm(search.value.trim());
    if(!q){results.hidden=true;return;}
    const terms=q.split(/\s+/).filter(Boolean);
    const ranked=entries.map(item=>{
      const title=norm(item.title), hay=norm([item.title,item.alias,item.meta].join(' '));
      return {item,score:terms.every(t=>hay.includes(t))?(title===q?4:title.startsWith(q)?3:terms.every(t=>title.includes(t))?2:1):0};
    }).filter(row=>row.score).sort((a,b)=>b.score-a.score);
    results.innerHTML='<div class="plan-result-count" role="status">'+(ranked.length?'Найдено · '+ranked.length:'Совпадений нет')+'</div>'+ranked.slice(0,limit).map(({item})=>'<a href="'+esc(item.href)+'"><strong>'+esc(item.title)+'</strong><span>'+esc(item.meta)+'</span></a>').join('')+(ranked.length>limit?'<button type="button">Показать ещё</button>':'');
    results.hidden=false;
  }
  search.addEventListener('input',()=>{limit=18;searchNow();});search.addEventListener('focus',searchNow);
  results.onclick=e=>{if(e.target.closest('button')){limit+=30;searchNow();results.querySelectorAll('a')[limit-30]?.focus();}};
  const group=search.closest('.plan-search');group.addEventListener('focusout',e=>{if(!group.contains(e.relatedTarget))results.hidden=true;});
  // Pressing Enter can use a result without traversing the vector sheet's hundreds of marks.
  group.addEventListener('keydown',e=>{
    const links=[...results.querySelectorAll('a')],at=links.indexOf(document.activeElement);
    if(e.key==='Escape'){search.focus();results.hidden=true;return;}
    if(e.key==='ArrowDown'&&links.length){e.preventDefault();results.hidden=false;links[Math.min(at+1,links.length-1)].focus();}
    if(e.key==='ArrowUp'&&at>=0){e.preventDefault();(at?links[at-1]:search).focus();}
    if(e.key==='Enter'&&e.target===search&&links[0]){e.preventDefault();links[0].click();}
  });
  viewport.addEventListener('keydown',e=>{
    const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(Object.hasOwn(offsets,e.key)){e.preventDefault();const [x,y]=offsets[e.key];show(view.x+viewport.clientWidth*x*.18/view.scale,view.y+viewport.clientHeight*y*.18/view.scale,view.scale);}
    else if(['+','=','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')frame(full);else zoom(e.key==='-'?1/1.45:1.45);}
  });
  viewport.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(e.deltaY<0?1.18:1/1.18,pointerPoint(e.clientX,e.clientY));}},{passive:false});
  const pointers=new Map();let start=null,pinch=null,blockClick=false;
  function begin(){
    const positions=[...pointers.values()];
    if(positions.length===1){const [[x,y]]=positions;start={x,y,view:{...view}};pinch=null;}
    if(positions.length===2){
      const [[x,y],[xx,yy]]=positions;
      pinch={distance:Math.max(1,Math.hypot(x-xx,y-yy)),point:pointerPoint((x+xx)/2,(y+yy)/2),scale:view.scale};start=null;
    }
  }
  viewport.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    if(!pointers.size)blockClick=false;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);begin();
    if(pinch){for(const id of pointers.keys())viewport.setPointerCapture(id);blockClick=true;}
  });
  viewport.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch&&pointers.size===2){
      const [[x,y],[xx,yy]]=[...pointers.values()],bound=viewport.getBoundingClientRect();
      const s=Math.max(fitScale(),Math.min(12,pinch.scale*Math.hypot(x-xx,y-yy)/pinch.distance));
      show(pinch.point[0]-((x+xx)/2-bound.left-bound.width/2)/s,pinch.point[1]-((y+yy)/2-bound.top-bound.height/2)/s,s);return;
    }
    if(!start)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!blockClick&&Math.hypot(dx,dy)<5)return;
    blockClick=true;viewport.setPointerCapture(e.pointerId);viewport.classList.add('pv-drag');
    show(start.view.x-dx/start.view.scale,start.view.y-dy/start.view.scale,start.view.scale);
  });
  function end(e){pointers.delete(e.pointerId);start=null;pinch=null;viewport.classList.remove('pv-drag');begin();}
  viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);
  viewport.addEventListener('pointerleave',e=>{if(pointers.has(e.pointerId)&&!viewport.hasPointerCapture(e.pointerId))end(e);});
  viewport.addEventListener('click',e=>{if(blockClick){blockClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);
  // A new route disconnects the old element. The observer avoids retaining
  // old sheets through global resize listeners when the inspector is used repeatedly.
  let prevWidth=viewport.clientWidth,prevHeight=viewport.clientHeight;
  const observer=new ResizeObserver(()=>{
    if(!viewport.isConnected){observer.disconnect();return;}
    if(viewport.clientWidth===prevWidth&&viewport.clientHeight===prevHeight)return;
    const oldFit=Math.min(prevWidth/full[2],prevHeight/full[3]);
    prevWidth=viewport.clientWidth;prevHeight=viewport.clientHeight;
    if(Math.abs(view.scale-oldFit)<.001)frame(full);else show(view.x,view.y,view.scale);
  });observer.observe(viewport);
}
