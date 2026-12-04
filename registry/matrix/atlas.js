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
let architectureModules = new Set();
let architectureCatalogue;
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
// Keep bookmarked, shared and previously visited routes usable while the draft
// section is unpublished. Public roles, component links and filters keep their URLs.
function publicHash(hash){
  const [path,query='']=hash.slice(1).split('?');
  const first=path.replace(/^[/!]+/,'').split(/[/&:=]/)[0].toLowerCase();
  if(/^(?:cases?|scenarios?|use[-_]?cases?|sankey|process|uc(?:[-_]?\d+)?)$/.test(first))return '#roles';
  const params=new URLSearchParams(query);
  let stripped=false;
  for(const key of ['uc','case','cases','scenario','scenarios','usecase']){
    if(params.has(key)){params.delete(key);stripped=true;}
  }
  if(params.get('sort')==='cases'){params.delete('sort');stripped=true;}
  return stripped?url(path||'roles',Object.fromEntries(params)):hash;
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
function profileDescription(r) {
  return r.source || r.description!=='Обозначение участника из перечня сценариев ЦМПОН.' ? r.description : '';
}
function operation(r,c){return data.roles[r]?.links.find(([id])=>id===c)?.[1];}
function roleIntro(id) {
  const r=data.roles[id],description=profileDescription(r);
  return roleAvatar(id,{size:'card'})+'<p class="over">'+esc(r.kind)+'</p><h3>'+esc(r.name)+'</h3>'+(description?'<p>'+esc(description)+'</p>':'')+
    '<div class="chipset">'+chip(url('role',{id}),'Карточка роли →')+'</div>'+
    '<h3>Операции на карте</h3><div class="chipset">'+(r.links.length?r.links.map(([k])=>componentChip(k,id)).join(''):'Место выполнения уточняется.')+'</div>';
}
function componentArchitectureLink(component,role) {
  if (!architectureModules.has(component)) return '';
  const destination = new URL('architecture.html', registry);
  const selection = new URLSearchParams({view:'plan',module:component,tab:'roles'});
  if (role) selection.set('role',role);
  destination.searchParams.set('matrix',currentHash());
  destination.hash = selection.toString();
  return chip(destination.href,'Компонент на инженерной схеме');
}
function componentDetail(k,r,sourceOccurrence){
  const c=data.components[k], ops=pairs(data.roles).filter(([id])=>(!r||r===id)&&operation(id,k));
  return '<p class="over">'+esc(c.group)+'</p><h2>'+esc(sourceOccurrence?.title||c.name)+'</h2><p>'+esc(c.description)+'</p>'+(sourceOccurrence?.link||componentArchitectureLink(k,r))+
    (r?'<p class="tag">'+esc(data.roles[r].name)+'</p>':'')+
    (c.dt?'<details><summary>Основание в ДТ 2.7</summary><p>Приложение Б, строка '+c.dt+'. '+esc(data.appendix[c.dt][0])+'</p><small>'+esc(data.appendix[c.dt][1])+'</small></details>':'')+
    (c.figures.length?'<div class="chipset">'+c.figures.map(n=>chip(url('figure',{id:n}),'ФТТ · рис. Б.'+n)).join('')+'</div>':'')+
    '<h3>Операции по профилям ФТТ</h3>'+(ops.length?ops.map(([id,v])=>'<p class="small">'+roleChip(id)+' '+esc(operation(id,k))+' '+requirementChip(v.source)+'</p>').join(''):empty('Отдельная операция для этого отбора в профилях не выделена.'));
}
const norm = v=>String(v||'').toLocaleLowerCase('ru').replace(/ё/g,'е');
function roleView(id){
  const r=data.roles[id],description=profileDescription(r);
  return '<div class="trace-detail-head">'+roleAvatar(id,{size:'card'})+head(r.name,r.kind,chip(url('map',{role:id}),'На карте компонентов')+chip(url('coverage',{role:id}),'Полномочия по компонентам'))+'</div>'+
    '<section class="panel">'+(description?'<h3>Назначение профиля</h3><p>'+esc(description)+'</p>':'')+
    (r.source?'<p>'+(id.startsWith('s')?'Таблица специальных ролей при п. 7.15.430. ':'')+requirementChip(r.source)+'</p>':'')+
    '<h3>Операции и компоненты</h3>'+(r.links.length?r.links.map(([k,a])=>'<p>'+componentChip(k,id)+' '+esc(a)+'</p>').join(''):empty('Отдельная привязка операции к блоку схемы требует уточнения.'))+'</section>';
}
function reqView(id){
  const r=data.requirements[id],rs=pairs(data.roles).filter(([,v])=>v.source===id);
  return head('ФТТ-'+id,'ФТТ ГИС ЦАП · редакция 5.9',chip(reqURL(id),'Карточка требования в СУТ ↗'))+
    '<section class="panel"><h3>Формулировка</h3><p>'+esc(r.text)+'</p>'+(rs.length?'<h3>Профили</h3><div class="chipset">'+rs.map(([k])=>roleChip(k)).join('')+'</div>':'')+'</section>';
}
function matrixView(p){
  const rs=pairs(data.roles).filter(([id])=>!p.role||p.role===id), cols=pairs(data.components).filter(([id])=>!p.component||p.component===id);
  return head('Матрица ролей и компонентов','«ФТТ» открывает операцию профиля. Прочерк означает, что операция для этого компонента пока не указана.', '<button data-export="matrix">Скачать CSV</button><button data-print>Печать</button>')+
    '<div class="tools">'+field('role','Роль или участник',named(data.roles),p.role)+field('component','Компонент',named(data.components),p.component)+chip('#matrix','Сбросить')+'</div>'+
    '<div class="scroll-table" tabindex="0" aria-label="Матрица с горизонтальной прокруткой"><table class="matrix"><thead><tr><th>Роль / компонент</th>'+cols.map(([k,c])=>'<th><a href="'+url('map',{component:k})+'">'+esc(c.name)+'</a></th>').join('')+'</tr></thead><tbody>'+rs.map(([id,r])=>'<tr><th><a href="'+url('role',{id})+'">'+esc(r.name)+'</a></th>'+cols.map(([k])=>{const op=operation(id,k);return '<td>'+(op?'<a class="badge-op" title="'+esc(op)+'" href="'+esc(url('map',{role:id,component:k}))+'">ФТТ</a>':'—')+'</td>';}).join('')+'</tr>').join('')+'</tbody></table></div><p class="note">Выдачу доступа определяет действующее назначение на конкретную операцию и объект. Ограничения '+requirementChip('7.15.377')+' '+requirementChip('7.15.383')+'</p>';
}
function sourcesView(){
  return head('Источники и редакции','Редакции документов, схемы и основания для сопоставления ролей.')+
    '<div class="twocol"><section class="panel"><h3>Компонентная схема ЦМПОН · 11.11.2026</h3><p>Векторная карта компонентов построена по исходному листу от 11 ноября. Здесь доступны оригиналы в PDF и draw.io.</p><div class="download"><a download href="sources/cmpon-2026-11-11.pdf">Скачать PDF</a><a download href="sources/cmpon-2026-11-11.drawio">Скачать лист draw.io</a></div>'+
    '<h3>ФТТ ГИС ЦАП · 5.9 от 30.11.2026</h3><p>Раздел 7.15 задаёт границы компонентов, функции ролей и специальные назначения. В приложении Б приведены подписи к рисункам Б.13–Б.15. Графический оригинал ЦМПОН взят из файла от 11 ноября.</p><a href="'+registry+'sources/ftt-5.9.docx">Скачать ФТТ 5.9 · DOCX</a>'+
    '<h3>Дополнительные требования ЦМПОН · 2.7 от 27.11.2026</h3><p>В приложении Б указано, какие разделы и требования относятся к каждому элементу схемы.</p><div class="download"><a href="'+registry+'sources/cmpon-dt-2.7.docx">Скачать ДТ 2.7 · DOCX</a><a href="'+registry+'cmpon.html">Открыть перечень ДТ</a></div>'+
    '</section>'+
    '<section class="panel"><h3>Структурные диаграммы ФТТ</h3><div class="list">'+pairs(data.figures).map(([k,v])=>'<a href="'+url('figure',{id:k})+'"><b>Б.'+k+'</b> · '+esc(v)+'</a>').join('')+'</div></section></div>'+
    '<section class="panel section-title"><h3>Сверка с исходной матрицей</h3><p>Ранее в матрице было 14 ролей и 17 модулей. Для неоднозначных соответствий указано, что требуется проверить. Исходные коды операций доступны в таблице ролей и полномочий.</p><a href="#roles">Открыть таблицу ролей и полномочий</a><div class="scroll-table"><table><thead><tr><th>Исходное название</th><th>Профиль ФТТ 5.9 для сверки</th><th>Результат</th></tr></thead><tbody>'+compare.map(([name,id,status])=>'<tr><td>'+esc(name)+'</td><td>'+(id?roleChip(id):'Открытый вопрос')+'</td><td>'+esc(status)+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function figureView(id){
  return head('Рисунок Б.'+id,data.figures[id],chip('#sources','Все источники'))+'<section class="panel"><a href="sources/b'+id+'.webp"><img class="fig" alt="'+esc(data.figures[id])+'" src="sources/b'+id+'.webp"></a><div class="chipset">'+pairs(data.components).filter(([,c])=>c.figures.includes(Number(id))).map(([k])=>componentChip(k)).join('')+'</div></section>';
}
function csv(mode,p){
  if(mode!=='matrix')return;
  const rows=[['Роль','Компонент','Операция профиля','Пункт ФТТ 5.9']];
  for(const [id,r] of pairs(data.roles))for(const [k,c] of pairs(data.components)){
    if((p.role&&p.role!==id)||(p.component&&p.component!==k))continue;
    const op=operation(id,k);rows.push([r.name,c.name,op,op?r.source:'']);
  }
  const bytes='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const obj=URL.createObjectURL(new Blob([bytes],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=obj;a.download='cmpon-'+mode+'-ftt-5.9.csv';a.click();setTimeout(()=>URL.revokeObjectURL(obj),1000);
}
const sections = {roles:'Роли и полномочия',matrix:'Роли и полномочия',profiles:'Профили ФТТ',coverage:'Полномочия по ФТТ',role:'Профиль роли',map:'Карта компонентов',sources:'Источники',figure:'Диаграмма ФТТ',requirement:'Требование ФТТ'};
const defaultParent = {role:'profiles',figure:'sources',requirement:'profiles',coverage:'profiles'};
const sectionNav = document.getElementById('nav');
const currentHash = () => location.hash || '#roles';
let lastRendered = '';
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
  const rawOrigin=history.state?.matrixFrom;
  const origin=rawOrigin?.startsWith('#')?publicHash(rawOrigin):'';
  if(origin&&origin!==currentHash())return origin;
  if((page==='matrix'||page==='roles')&&(p.row||p.col))return url(page,{...p,row:null,col:null});
  return defaultParent[page]?url(defaultParent[page]):'';
}
function render(){
  const target=publicHash(currentHash());
  if(target!==currentHash())history.replaceState(null,'',target);
  const {page,p}=route(), id=p.id;
  const table=page==='coverage'||page==='matrix'&&(p.role||p.component);
  const views={map:vectorMapView,roles:p.kind?tableProfiles:tableHome,profiles:tableProfiles,matrix:table?matrixView:tableHome,coverage:matrixView,sources:sourcesView};
  const details={role:[data.roles,roleView],requirement:[data.requirements,reqView],figure:[data.figures,figureView]};
  if(Object.hasOwn(views,page)) app.innerHTML=views[page](p);
  else if(Object.hasOwn(details,page)&&Object.hasOwn(details[page][0],id)) app.innerHTML=details[page][1](id);
  else app.innerHTML=head('Страница не найдена','Выберите раздел в меню или вернитесь к таблице ролей.',chip('#roles','К ролям и полномочиям'));
  const current=table||page==='roles'&&p.kind?'profiles':({matrix:'roles',role:'profiles',requirement:'profiles',figure:'sources'}[page]||page);
  for(const a of sectionNav.querySelectorAll('[data-tab]'))if(a.dataset.tab===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  const label=sections[page]||'Навигация';
  document.title=label+' · Матрица полномочий ГИС ЦАП';
  const actions=document.getElementById('context-actions'),back=returnHref(page,p);
  actions.replaceChildren();
  if(back){
    const a=document.createElement('a');a.href=back;a.dataset.return='';a.textContent='← Назад';a.title='Вернуться к предыдущей выборке';actions.append(a);
  }
  if(Object.keys(p).length){
    const button=document.createElement('button');button.type='button';
    button.className='copy-selection';button.textContent='Скопировать ссылку';
    button.title='Скопировать ссылку на текущую выборку';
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
  if(hash===currentHash())return;
  const old=route(),from=currentHash();
  saveCurrent();
  const prior=history.state||{};
  if(replace)history.replaceState({...prior,matrixPos:null},'',hash);
  else history.pushState({matrixFrom:from},'',hash);
  render();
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
  render();
  const pos=history.state?.matrixPos||screenMemo.get(currentHash());
  if(pos)place(pos);else window.scrollTo(0,0);
}
window.addEventListener('popstate',onBrowserNavigation);
window.addEventListener('hashchange',onBrowserNavigation);
window.addEventListener('pagehide',saveCurrent);
if('scrollRestoration' in history)history.scrollRestoration='manual';
async function start(){
  try{
    const [roles, architecture] = await Promise.all([
      fetch('atlas.json?v=2').then(r=>{if(!r.ok)throw Error('load');return r.json();}),
      fetch(new URL('architecture/model.json',registry)).then(r=>r.ok?r.json():null).catch(()=>null)
    ]);
    architectureCatalogue=architecture;
    architectureModules = new Set((architecture?.nodes || []).filter(n=>n.module && n.sourceCells?.length).map(n=>n.module));
    data=roles;render();
    place(history.state?.matrixPos);
  }catch(error){
    console.error('Matrix could not load',error);
    app.innerHTML=head('Не удалось открыть матрицу','Повторите загрузку или откройте исходную таблицу.',chip('legacy.html','Исходная таблица'))+'<button id="retry">Повторить загрузку</button>';
    document.getElementById('retry').onclick=start;
  }
}
start();
