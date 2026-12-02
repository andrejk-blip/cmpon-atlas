'use strict';

const app = document.getElementById('app');
const registry = location.pathname.includes('/registry/matrix') ? new URL('../',location.href).href : 'https://cmpon-atlas.layero.dev/registry/';
const compare = [
  ['Методолог_ФУ','r357','Совпадает профиль'],['Администратор_ФУ','r358','Сверить функции администратора процесса'],
  ['Технический_специалист_ФУ',null,'Уточнить операции и профиль'],['Администратор_ГИС_ЦАП','r360','Сверить технические назначения'],
  ['Методолог_РУ','r361','Совпадает профиль'],['Администратор_РУ','r362','Сверить функции администратора процесса'],
  ['Технический_специалист_РУ',null,'Уточнить операции и профиль'],['Контроллер_районного_уровня','r364','Сверить с функциями координатора сбора'],
  ['Контроллер_полевого_уровня','r365','Совпадает профиль'],['Регистратор','r367','Совпадает профиль'],
  ['Переписчик_интервьюер','r366','Совпадает профиль'],['Сотрудник_ФОИВ','r369','Совпадает профиль'],
  ['Администратор_ИБ','r370','Сверить организационную область назначения'],['Разработчик_ГИС_ЦАП',null,'Разграничить разработку и сопровождение']
];
let data;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pairs = Object.entries;
const chip = (href,label) => '<a class="chip" href="'+esc(href)+'">'+esc(label)+'</a>';
const empty = text => '<div class="empty">'+esc(text)+'</div>';
const options = (values, active) => values.map(([key,label]) => '<option value="'+esc(key)+'"'+(key===active?' selected':'')+'>'+esc(label)+'</option>').join('');
const named = obj => pairs(obj).map(([k,v])=>[k,v.name]);

function url(tab, params={}) {
  const q = new URLSearchParams(Object.entries(params).filter(([,v])=>v !== '' && v != null));
  return '#'+tab+(q.size?'?'+q:'');
}
function route() {
  const [page, query] = location.hash.slice(1).split('?');
  return {page:page || 'roles', p:Object.fromEntries(new URLSearchParams(query))};
}
function field(key,title,values,selected,all='Все') {
  return '<label>'+esc(title)+'<select data-param="'+key+'">'+options([['',all],...values],selected || '')+'</select></label>';
}
function searchBox(value,placeholder) {
  return '<label>Поиск<input type="search" data-search value="'+esc(value)+'" placeholder="'+esc(placeholder)+'"></label>';
}
function head(title,subtitle,actions='') {
  return '<div class="heading"><div><h2>'+esc(title)+'</h2><p>'+esc(subtitle)+'</p></div><div class="row">'+actions+'</div></div>';
}
function reqURL(code) { return registry+'#req/'+data.requirements[code].uid; }
function requirementChip(code) {return chip(url('requirement',{id:code}),'ФТТ-'+code);}
function roleChip(id){return chip(url('role',{id}),data.roles[id].name);}
function componentChip(id,role=''){return chip(url('map',{component:id,role}),data.components[id].name);}
function caseEntries(cases, role='') {
  if(!cases.length)return empty('В перечне сценариев для этого отбора записей нет.');
  return '<div class="list">'+cases.map(([id,c])=>'<a class="entry" href="'+url('case',{id})+'"><span class="id">'+id+' · '+esc(c.stage)+'</span><strong>'+esc(c.name)+'</strong><small>Основной актор · '+esc(data.roles[c.actor].name)+(role && role!==c.actor?' · Выбранная роль участвует':'')+'</small></a>').join('')+'</div>';
}
function casesFor(c,r) {
  return pairs(data.cases).filter(([,v])=>(!c||v.components.includes(c)) && (!r || v.participants.includes(r) || v.actor===r));
}
function operation(r,c){return data.roles[r]?.links.find(([id])=>id===c)?.[1];}
function roleIntro(id) {
  const r=data.roles[id]; return roleAvatar(id,{size:'card'})+'<p class="over">'+esc(r.kind)+'</p><h3>'+esc(r.name)+'</h3><p>'+esc(r.description)+'</p>'+
    '<div class="chipset">'+chip(url('role',{id}),'Карточка роли →')+chip(url('cases',{role:id}),'Сценарии роли')+'</div>'+
    '<h3>Операции на карте</h3><div class="chipset">'+(r.links.length?r.links.map(([k])=>componentChip(k,id)).join(''):'Место выполнения уточняется.')+'</div>';
}
function componentDetail(k,r){
  const c=data.components[k], relevant=casesFor(k,r), ops=pairs(data.roles).filter(([id])=>(!r||r===id)&&operation(id,k));
  return '<p class="over">'+esc(c.group)+'</p><h2>'+esc(c.name)+'</h2><p>'+esc(c.description)+'</p>'+
    (r?'<p class="tag">'+esc(data.roles[r].name)+'</p>':'')+
    (c.dt?'<details><summary>Основание в ДТ 2.7</summary><p>Приложение Б, строка '+c.dt+'. '+esc(data.appendix[c.dt][0])+'</p><small>'+esc(data.appendix[c.dt][1])+'</small></details>':'')+
    (c.figures.length?'<div class="chipset">'+c.figures.map(n=>chip(url('figure',{id:n}),'ФТТ · рис. Б.'+n)).join('')+'</div>':'')+
    '<h3>Операции по профилям ФТТ</h3>'+(ops.length?ops.map(([id,v])=>'<p class="small">'+roleChip(id)+' '+esc(operation(id,k))+' '+requirementChip(v.source)+'</p>').join(''):empty('Отдельная операция для этого отбора в профилях не выделена.'))+
    '<h3>Сценарии · '+relevant.length+'</h3>'+caseEntries(relevant.slice(0,4),r)+(relevant.length>4?'<p>'+chip(url('cases',{component:k,role:r}),'Все сценарии ('+relevant.length+')')+'</p>':'');
}
const norm = v=>String(v||'').toLocaleLowerCase('ru').replace(/ё/g,'е');
function processView(){
  const stages=[...new Set(Object.values(data.cases).map(c=>c.stage))];
  return head('Процесс обследования','Направления рабочего перечня. В каждом можно перейти к актору, результату операции и пункту ФТТ.')+
    '<div class="grid">'+stages.map(stage=>{
      const cases=filteredCases({stage}), ids=[...new Set(cases.map(([,c])=>c.actor))];
      const comps=[...new Set(cases.flatMap(([,c])=>c.components))];
      return '<section class="panel"><p class="over">'+cases[0][0]+' – '+cases[cases.length-1][0]+'</p><h3>'+esc(stage)+'</h3><p class="small">'+esc(ids.map(k=>data.roles[k].name).join(', '))+'</p><div class="chipset">'+comps.map(k=>componentChip(k)).join('')+'</div>'+chip(url('cases',{stage}),'Открыть сценарии · '+cases.length)+'</section>';
    }).join('')+'</div>';
}
function roleView(id){
  const r=data.roles[id], cs=casesFor('',id);
  return '<div class="trace-detail-head">'+roleAvatar(id,{size:'card'})+head(r.name,r.kind,chip(url('map',{role:id}),'На карте компонентов')+chip(url('sankey',{role:id}),'Связи роли')+chip(url('coverage',{role:id}),'Полномочия по компонентам'))+'</div>'+
    '<div class="twocol"><section class="panel"><h3>Назначение профиля</h3><p>'+esc(r.description)+'</p>'+
    (r.source?'<p>'+(id.startsWith('s')?'Таблица специальных ролей при п. 7.15.430. ':'')+requirementChip(r.source)+'</p>':'')+
    '<h3>Операции и компоненты</h3>'+(r.links.length?r.links.map(([k,a])=>'<p>'+componentChip(k,id)+' '+esc(a)+'</p>').join(''):empty('Отдельная привязка операции к блоку схемы требует уточнения.'))+
    '</section><section class="panel"><h3>Сценарии · '+cs.length+'</h3>'+caseEntries(cs,id)+'</section></div>';
}
function filteredCases(p){
  const q=norm(p.q).trim(),qCode=q.replace(/^фтт[-\s]*/,'');
  return casesFor(p.component,p.role).filter(([id,c])=>(!p.stage||p.stage===c.stage)&&(!q||norm([id,c.name,c.goal,c.result].join(' ')).includes(q)||Object.values(c.refs).includes(qCode)||Object.hasOwn(c.refs,qCode)));
}
function caseView(id){
  const c=data.cases[id];return head(c.name,id+' · '+c.stage,chip(url('sankey',{uc:id}),'Связи сценария'))+
    '<div class="twocol"><div class="panel"><h3>Основной актор</h3>'+roleChip(c.actor)+'<h3>Цель</h3><p>'+esc(c.goal)+'</p><h3>Результат</h3><p>'+esc(c.result)+'</p><h3>Охватываемые роли</h3><div class="chipset">'+c.participants.map(roleChip).join('')+'</div><h3>Компоненты по содержанию сценария</h3><div class="chipset">'+c.components.map(k=>componentChip(k,c.actor)).join('')+'</div>'+(c.outcome?'<h3>Образ результата</h3><p>'+esc(c.outcome)+'</p>':'')+'</div>'+
    '<section class="panel"><h3>Трассировка требований</h3><p class="note">Исходная нумерация сохранена из перечня сценариев. Соответствие редакции 5.9 взято из истории требований СУТ.</p><table><thead><tr><th>ФТТ 5.8</th><th>ФТТ 5.9</th></tr></thead><tbody>'+pairs(c.refs).map(([old,v])=>'<tr><td>'+old+'</td><td>'+(typeof v==='string'?requirementChip(v):v?.context?'<details><summary>Поясняющий абзац</summary>'+esc(v.context)+'</details>':'Требуется сверка')+'</td></tr>').join('')+'</tbody></table></section></div>';
}
function reqView(id){
  const r=data.requirements[id],cs=pairs(data.cases).filter(([,c])=>Object.values(c.refs).includes(id));
  const rs=pairs(data.roles).filter(([,v])=>v.source===id);
  return head('ФТТ-'+id,'ФТТ ГИС ЦАП · редакция 5.9',chip(url('sankey',{req:id}),'Связи требования')+chip(reqURL(id),'Карточка требования в СУТ ↗'))+'<div class="twocol"><section class="panel"><h3>Формулировка</h3><p>'+esc(r.text)+'</p>'+(rs.length?'<h3>Профили</h3><div class="chipset">'+rs.map(([k])=>roleChip(k)).join('')+'</div>':'')+'</section><section class="panel"><h3>Связанные сценарии · '+cs.length+'</h3>'+caseEntries(cs)+'</section></div>';
}
function matrixView(p){
  const rs=pairs(data.roles).filter(([id])=>!p.role||p.role===id), cols=pairs(data.components).filter(([id])=>!p.component||p.component===id);
  return head('Матрица ролей и компонентов','«ФТТ» открывает операцию профиля. «СЦ» указывает на участие в сценарии. Прочерк означает, что связь пока не установлена.', '<button data-export="matrix">Скачать CSV</button><button data-print>Печать</button>')+
    '<div class="tools">'+field('role','Роль или участник',named(data.roles),p.role)+field('component','Компонент',named(data.components),p.component)+chip('#matrix','Сбросить')+'</div>'+
    '<div class="scroll-table" tabindex="0" aria-label="Матрица с горизонтальной прокруткой"><table class="matrix"><thead><tr><th>Роль / компонент</th>'+cols.map(([k,c])=>'<th><a href="'+url('map',{component:k})+'">'+esc(c.name)+'</a></th>').join('')+'</tr></thead><tbody>'+rs.map(([id,r])=>'<tr><th><a href="'+url('role',{id})+'">'+esc(r.name)+'</a></th>'+cols.map(([k])=>{const op=operation(id,k),n=casesFor(k,id).length;return '<td>'+(op?'<a class="badge-op" title="'+esc(op)+'" href="'+esc(url('map',{role:id,component:k}))+'">ФТТ</a> ':'')+(n?'<a class="badge-uc" href="'+esc(url('cases',{role:id,component:k}))+'">СЦ '+n+'</a>':'')+(!n&&!op?'—':'')+'</td>';}).join('')+'</tr>').join('')+'</tbody></table></div><p class="note">Выдачу доступа определяет действующее назначение на конкретную операцию и объект. Ограничения '+requirementChip('7.15.377')+' '+requirementChip('7.15.383')+'</p>';
}
function sourcesView(){
  return head('Источники и редакции','Редакции документов, схемы и основания для сопоставления ролей.')+
    '<div class="twocol"><section class="panel"><h3>Компонентная схема · 11.11.2026</h3><p>PDF и лист «Компонентная схема ЦМПОН ОЕ» из draw.io. По этому листу построена векторная карта компонентов.</p><div class="download"><a download href="sources/cmpon-2026-11-11.pdf">Скачать PDF</a><a download href="sources/cmpon-2026-11-11.drawio">Скачать лист draw.io</a></div>'+
    '<h3>ФТТ ГИС ЦАП · 5.9 от 30.11.2026</h3><p>Раздел 7.15 задаёт границы компонентов, функции ролей и специальные назначения. В приложении Б приведены подписи к рисункам Б.13–Б.15. Графический оригинал ЦМПОН взят из файла от 11 ноября.</p><a href="'+registry+'sources/ftt-5.9.docx">Скачать ФТТ 5.9 · DOCX</a>'+
    '<h3>Дополнительные требования ЦМПОН · 2.7 от 27.11.2026</h3><p>В приложении Б указано, какие разделы и требования относятся к каждому элементу схемы.</p><div class="download"><a href="'+registry+'sources/cmpon-dt-2.7.docx">Скачать ДТ 2.7 · DOCX</a><a href="'+registry+'cmpon.html">Открыть перечень ДТ</a></div>'+
    '<h3>Перечень сценариев использования ЦМПОН</h3><p>73 записи. Коды, акторы, цели, результаты и ссылки на ФТТ 5.8 перенесены из рабочего перечня. Компоненты сопоставлены по содержанию операций. Ссылки на ФТТ 5.9 прослеживаются до каждого исходного номера.</p><button data-export="all-cases">Скачать перечень · CSV</button></section>'+
    '<section class="panel"><h3>Структурные диаграммы ФТТ</h3><div class="list">'+pairs(data.figures).map(([k,v])=>'<a href="'+url('figure',{id:k})+'"><b>Б.'+k+'</b> · '+esc(v)+'</a>').join('')+'</div></section></div>'+
    '<section class="panel section-title"><h3>Сверка с исходной матрицей</h3><p>Ранее в матрице было 14 ролей и 17 модулей. Для неоднозначных соответствий указано, что требуется проверить. Исходные коды операций доступны в таблице ролей и полномочий.</p><a href="#roles">Открыть таблицу ролей и полномочий</a><div class="scroll-table"><table><thead><tr><th>Исходное название</th><th>Профиль ФТТ 5.9 для сверки</th><th>Результат</th></tr></thead><tbody>'+compare.map(([name,id,status])=>'<tr><td>'+esc(name)+'</td><td>'+(id?roleChip(id):'Открытый вопрос')+'</td><td>'+esc(status)+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function figureView(id){
  return head('Рисунок Б.'+id,data.figures[id],chip('#sources','Все источники'))+'<section class="panel"><a href="sources/b'+id+'.webp"><img class="fig" alt="'+esc(data.figures[id])+'" src="sources/b'+id+'.webp"></a><div class="chipset">'+pairs(data.components).filter(([,c])=>c.figures.includes(Number(id))).map(([k])=>componentChip(k)).join('')+'</div></section>';
}
function csv(mode,p){
  let rows;
  if(mode==='matrix'){
    rows=[['Роль','Компонент','Операция профиля','Пункт ФТТ 5.9','Сценарии']];
    for(const [id,r] of pairs(data.roles))for(const [k,c] of pairs(data.components)){
      if((p.role&&p.role!==id)||(p.component&&p.component!==k))continue;
      const op=operation(id,k);rows.push([r.name,c.name,op,op?r.source:'',casesFor(k,id).map(([i])=>i).join(', ')]);
    }
  }else{
    rows=[['Код','Направление','Сценарий','Основной актор','Участники','Цель','Результат','Компоненты','ФТТ 5.8','Соответствие 5.8 → 5.9','Образ результата']];
    for(const [id,c] of filteredCases(mode==='all-cases'?{}:p))rows.push([id,c.stage,c.name,data.roles[c.actor].name,c.participants.map(r=>data.roles[r].name).join(', '),c.goal,c.result,c.components.map(k=>data.components[k].name).join(', '),c.original,pairs(c.refs).map(([old,v])=>old+' → '+(typeof v==='string'?v:v?.context?'поясняющий абзац':'требует сверки')).join('; '),c.outcome]);
  }
  const bytes='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const obj=URL.createObjectURL(new Blob([bytes],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=obj;a.download='cmpon-'+mode+'-ftt-5.9.csv';a.click();setTimeout(()=>URL.revokeObjectURL(obj),1000);
}
const sections = {roles:'Роли и полномочия',matrix:'Роли и полномочия',profiles:'Профили ФТТ',coverage:'Полномочия по ФТТ',role:'Профиль роли',cases:'Сценарии',case:'Сценарий',sankey:'Связи',map:'Карта компонентов',process:'Направления обследования',sources:'Источники',figure:'Диаграмма ФТТ',requirement:'Требование ФТТ'};
const defaultParent = {role:'profiles',case:'cases',figure:'sources',requirement:'cases',coverage:'profiles',process:'cases'};
const menu = document.getElementById('matrix-menu'), toggle = document.getElementById('matrix-toggle');
const currentHash = () => location.hash || '#roles';
let lastRendered = '';
function setMenu(open){
  document.body.classList.toggle('menu-open',open);
  document.getElementById('menu-scrim').hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
  if(open)menu.querySelector('[aria-current],a').focus();else if(menu.contains(document.activeElement))toggle.focus();
}
toggle.addEventListener('click',()=>setMenu(!document.body.classList.contains('menu-open')));
document.getElementById('menu-scrim').addEventListener('click',()=>setMenu(false));
document.addEventListener('keydown',e=>{
  if(!document.body.classList.contains('menu-open'))return;
  if(e.key==='Escape')setMenu(false);
  if(e.key==='Tab'){
    const links=menu.querySelectorAll('a[href]');
    if(e.shiftKey&&document.activeElement===links[0]){e.preventDefault();links[links.length-1].focus();}
    if(!e.shiftKey&&document.activeElement===links[links.length-1]){e.preventDefault();links[0].focus();}
  }
});
matchMedia('(min-width:881px)').addEventListener('change',()=>setMenu(false));
for(const a of document.querySelectorAll('[data-sut]'))a.href=registry+a.dataset.sut;
function regionOffsets(){
  const nodes=app.querySelectorAll('[tabindex="0"],.scroll-table,.table-scroll,details');
  return Array.from(nodes,(n,i)=>[i,n.scrollLeft,n.scrollTop,n.tagName==='DETAILS'&&n.open]).filter(([,x,y,open])=>x||y||open);
}
const screenMemo=new Map();
function focusToken(){
  const el=document.activeElement;
  if(!el||!app.contains(el))return null;
  for(const key of ['data-param','data-sc-param','data-search','href','id']){
    if(el.hasAttribute(key))return [key,el.getAttribute(key)];
  }
  return null;
}
function restoreFocus(token){
  if(!token)return;
  const [key,value]=token;
  if(!['data-param','data-sc-param','data-search','href','id'].includes(key))return;
  app.querySelector('['+key+'="'+CSS.escape(value)+'"]')?.focus({preventScroll:true});
}
function focusHeading(el){
  if(el){el.tabIndex=-1;el.focus({preventScroll:true});}
}
function readPosition(){
  return {x:window.scrollX,y:window.scrollY,regions:regionOffsets(),focus:focusToken()};
}
function saveCurrent(){
  if(!lastRendered)return;
  const pos=readPosition();screenMemo.set(lastRendered,pos);
  if(lastRendered===currentHash())history.replaceState({...history.state,matrixPos:pos},'');
}
function place(pos){
  if(!pos)return;
  const regions=app.querySelectorAll('[tabindex="0"],.scroll-table,.table-scroll,details');
  for(const [i,x,y,open] of pos.regions||[]){
    const el=regions[i];if(!el)continue;
    if(el.tagName==='DETAILS')el.open=open;
    if(x||y)el.scrollTo(x,y);
  }
  window.scrollTo(pos.x||0,pos.y||0);restoreFocus(pos.focus);
}
function returnHref(page,p){
  const origin=history.state?.matrixFrom;
  if(origin&&origin!==currentHash())return origin;
  if((page==='matrix'||page==='roles')&&(p.row||p.col))return url(page,{...p,row:null,col:null});
  return defaultParent[page]?url(defaultParent[page]):'';
}
function render(){
  const {page,p}=route(), id=p.id;
  const table=page==='coverage'||page==='matrix'&&(p.role||p.component);
  const views={map:vectorMapView,roles:p.kind?tableProfiles:tableHome,profiles:tableProfiles,matrix:table?matrixView:tableHome,coverage:matrixView,process:processView,cases:scenarioTableView,sankey:sankeyView,sources:sourcesView};
  const details={role:[data.roles,roleView],case:[data.cases,caseView],requirement:[data.requirements,reqView],figure:[data.figures,figureView]};
  if(Object.hasOwn(views,page)) app.innerHTML=views[page](p);
  else if(Object.hasOwn(details,page)&&Object.hasOwn(details[page][0],id)) app.innerHTML=details[page][1](id);
  else app.innerHTML=head('Страница не найдена','Выберите раздел в меню или вернитесь к таблице ролей.',chip('#roles','К ролям и полномочиям'));
  const current=table||page==='roles'&&p.kind?'profiles':({matrix:'roles',role:'profiles',case:'cases',requirement:'cases',figure:'sources',process:'cases'}[page]||page);
  for(const a of menu.querySelectorAll('[data-tab]'))if(a.dataset.tab===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  const label=sections[page]||'Навигация';
  document.getElementById('route-label').textContent=label;
  document.title=label+' · Матрица полномочий ГИС ЦАП';
  const actions=document.getElementById('context-actions'),back=returnHref(page,p);
  actions.replaceChildren();
  if(back){
    const a=document.createElement('a');a.href=back;a.dataset.return='';a.textContent='← Назад';a.title='Вернуться к предыдущей выборке';actions.append(a);
  }
  if(Object.keys(p).length){
    const button=document.createElement('button');button.type='button';
    button.className='copy-selection';button.textContent='Скопировать ссылку';
    button.title='Скопировать ссылку на выбранную роль, сценарий или фильтры';
    button.addEventListener('click',async()=>{
      try{
        await navigator.clipboard.writeText(location.href);
        button.textContent='Ссылка скопирована';button.setAttribute('aria-live','polite');
      }catch{
        const input=document.createElement('input');input.type='text';input.readOnly=true;
        input.value=location.href;input.setAttribute('aria-label','Ссылка на текущую выборку');
        button.replaceWith(input);input.select();
      }
    });
    actions.append(button);
  }
  const ref=new URLSearchParams(location.search);
  if(ref.get('from')==='architecture'){
    const a=document.createElement('a'), state=ref.get('arch')||'';
    const target=new URL('architecture.html', registry);target.searchParams.set('matrix',currentHash());
    if(state.startsWith('#'))target.hash=state.slice(1);
    a.href=target.href;a.textContent='К архитектуре ЦМПОН';actions.append(a);
  }
  const heading=app.querySelector('.heading h2');
  if(heading){const h=document.createElement('h1');h.textContent=heading.textContent;heading.replaceWith(h);}
  lastRendered=currentHash();
}
function navigate(hash,replace=false){
  if(hash===currentHash()){setMenu(false);return;}
  const old=route(),from=currentHash();
  saveCurrent();
  const prior=history.state||{};
  if(replace)history.replaceState({...prior,matrixPos:null},'',hash);
  else history.pushState({matrixFrom:from},'',hash);
  setMenu(false);render();
  if(!replace){
    const next=route();
    if(old.page===next.page&&(next.p.row||next.p.col)){
      // The grid remains visible when inspecting a cell, including its horizontal position.
      const saved=screenMemo.get(from);
      if(saved)place(saved);
      app.querySelector('#pt-inspect')?.scrollIntoView({block:'nearest'});focusHeading(app.querySelector('#pt-inspect h2'));
    }else if(old.page!==next.page){window.scrollTo(0,0);focusHeading(app.querySelector('.heading h1'));}
  }
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest('a');if(!a)return;
  const dest=a.getAttribute('href');
  if(!dest||a.hasAttribute('download'))return;
  if(dest==='#workspace-main'){e.preventDefault();document.getElementById('workspace-main').focus();return;}
  if(!dest.startsWith('#')){saveCurrent();return;}
  e.preventDefault();
  if(a.hasAttribute('data-return')&&history.state?.matrixFrom===dest){saveCurrent();history.back();return;}
  if(a.classList.contains('pt-close')&&history.state?.matrixFrom===dest){saveCurrent();history.back();return;}
  navigate(dest);
});
app.addEventListener('change',e=>{
  const key=e.target.dataset.param;if(!key)return;
  const {page,p}=route();
  navigate(url(page,{...p,[key]:e.target.value,page:key==='page'?e.target.value:null}),true);restoreFocus(['data-param',key]);
});
app.addEventListener('input',e=>{
  if(!e.target.matches('[data-search]'))return;
  const {page,p}=route(),val=e.target.value,pos=e.target.selectionStart;
  navigate(url(page,{...p,q:val,page:null}),true);
  const input=app.querySelector('[data-search]');if(input){input.focus({preventScroll:true});input.setSelectionRange(pos,pos);}
});
app.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b?.dataset.export)csv(b.dataset.export,route().p);
  if(b?.hasAttribute('data-print'))window.print();
});
function onBrowserNavigation(){
  if(!data||lastRendered===currentHash())return;
  if(lastRendered)screenMemo.set(lastRendered,readPosition());
  render();setMenu(false);
  const pos=history.state?.matrixPos||screenMemo.get(currentHash());
  if(pos)place(pos);else window.scrollTo(0,0);
}
window.addEventListener('popstate',onBrowserNavigation);
window.addEventListener('hashchange',onBrowserNavigation);
window.addEventListener('pagehide',saveCurrent);
if('scrollRestoration' in history)history.scrollRestoration='manual';
async function start(){
  try{
    const response=await fetch('atlas.json?v=2');if(!response.ok)throw Error('load');
    data=await response.json();render();
    place(history.state?.matrixPos);
  }catch(error){
    console.error('Matrix could not load',error);
    app.innerHTML=head('Не удалось открыть матрицу','Повторите загрузку или откройте исходную таблицу.',chip('legacy.html','Исходная таблица'))+'<button id="retry">Повторить загрузку</button>';
    document.getElementById('retry').onclick=start;
  }
}
start();
