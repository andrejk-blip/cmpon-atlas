(() => {
'use strict';
const icons={
 map:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
 list:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 9v11M8 14h13"/>',
 question:'<path d="M21 11a8 8 0 0 1-8 8H8l-5 3v-6a8 8 0 0 1-1-5 9 9 0 1 1 19 0Z"/><path d="M9 8a2.7 2.7 0 0 1 5 .8c0 1.8-2.6 1.9-2.6 3.6m0 2.8h.02"/>',
 book:'<path d="M3 4c4-1 6 0 9 2 3-2 6-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Z"/><path d="M12 6v15"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',search:'<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 5 5"/>',
 filter:'<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 palette:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',chart:'<path d="M4 19V5m0 14h17M8 15v-4m5 4V7m5 8V9"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',authors:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3.2 3.2 0 0 1 0 6m2 3c2 1 3 3 3 6"/>',
 branch:'<circle cx="6" cy="5" r="2.3"/><circle cx="18" cy="7" r="2.3"/><circle cx="6" cy="19" r="2.3"/><path d="M6 7.3v9.4m0-2.7h4a8 8 0 0 0 7.6-4.8"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
};
function icon(name){const e=document.createElement('i');e.className='icon';fillIcon(e,name);return e}
function fillIcon(e,name){if(icons[name])e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';e.setAttribute('aria-hidden','true')}
function shortName(name){if(name==='Костюк Андрей'||name==='Зонов Валентин')return name;const list=name.split(/\s+/);if(list.length>=2)return list[list.length-1]+' '+list[0][0]+'.';return name}
const authorColors=['#9faef9','#73c6bc','#e9ba76','#8fb9e4','#cf9eeb','#dc9cb3','#abc980','#d3b6a3','#8bbab6'];
const page = document.body.dataset.sutPage;
const registryBase = new URL('.', document.currentScript.src);
const home = page === 'registry' ? '' : new URL('index.html', registryBase).href;
const sidebar = document.getElementById('sidebar');
sidebar.innerHTML = `
  <a class="brand" href="${home}#map" aria-label="СУТ ГИС ЦАП, на главную"><span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>СУТ<span class="brand-project">ГИС ЦАП</span></span></a>
  <div class="nav-caption">Рабочая область</div>
  <nav class="navigation" aria-label="Рабочая область">
    <div class="nav-tree">
      <div class="nav-tree-heading">
        <a href="${home}#map" id="requirements-map-link" data-view="map"><i data-icon="map" aria-hidden="true"></i>Карта требований</a>
        <button type="button" class="nav-tree-toggle" aria-label="Свернуть подразделы карты требований" aria-expanded="true" aria-controls="requirement-links"><i data-icon="chevron" aria-hidden="true"></i></button>
      </div>
      <ul class="nav-subtree" id="requirement-links" aria-labelledby="requirements-map-link">
        <li><a href="./cmpon.html" data-nav-page="cmpon"><i data-icon="map" aria-hidden="true"></i>Карта требований ЦМПОН</a></li>
        <li><a href="${home}#registry" data-view="registry"><i data-icon="list" aria-hidden="true"></i>Реестр</a></li>
        <li><a href="${home}#integrations" data-view="integrations"><i data-icon="layers" aria-hidden="true"></i>Таблицы интеграций</a></li>
        <li><a href="./trace.html" data-nav-page="trace"><i data-icon="branch" aria-hidden="true"></i>Матрица трассировки</a></li>
        <li><a href="./trace-3d.html" data-nav-page="trace3d"><i data-icon="branch" aria-hidden="true"></i>3D-карта трассировки</a></li>
        <li><a href="${home}#porting" data-view="porting"><i data-icon="branch" aria-hidden="true"></i>Портирование функций</a></li>
      </ul>
    </div>
    <a href="./matrix/" data-nav-page="permissions"><i data-icon="list" aria-hidden="true"></i>Матрица полномочий</a>
    <a href="./architecture.html" data-nav-page="architecture"><i data-icon="branch" aria-hidden="true"></i>Архитектура ЦМПОН</a>
  </nav>
  <div class="nav-caption author-caption">Аналитики</div><div class="author-nav" id="authorNav"></div>
  <div class="sidebar-end"><nav class="project-links" aria-label="Другие ресурсы проекта"><a href="../atlas.html#cmpon/map" title="Сопоставление от 2 ноября">Атлас ЦМПОН</a><a href="./sources/2026 11 30 ФТТ ГИС ЦАП Костюк А.А. версия 5.9.docx?rev=4" download="2026 11 30 ФТТ ГИС ЦАП Костюк А.А. версия 5.9.docx">Скачать ФТТ 5.9</a><a href="./resources.html" data-nav-page="resources">Ресурсы проекта</a><a href="./resources.html#documents">Документы СУТ</a></nav><button id="methodBtn"><i data-icon="book"></i>Методика оценки</button><div class="version"><i></i>ФТТ ГИС ЦАП <b id="version">5.9</b></div></div>
`;
// Keep the same sidebar destinations on nested registry pages.
for (const link of sidebar.querySelectorAll('a[href^="."]')) {
  link.href = new URL(link.getAttribute('href'), registryBase).href;
}
document.querySelectorAll('[data-icon]').forEach(node => fillIcon(node, node.dataset.icon));
const current = sidebar.querySelector('[data-nav-page="' + page + '"]');
if (current) current.setAttribute('aria-current','page');

const branchButton=sidebar.querySelector('.nav-tree-toggle');
const branchLinks=document.getElementById('requirement-links');
const childRoutes=new Set([...branchLinks.querySelectorAll('a[data-view]')].map(link=>link.dataset.view));
const preferenceKey='sut-requirement-links-open';
if(page==='registry'){
  const route=location.hash.slice(1).split('/')[0]||'map';
  const link=[...sidebar.querySelectorAll('a[data-view]')].find(item=>item.dataset.view===route);
  if(link)link.setAttribute('aria-current','page');
}
function showBranch(open){
  branchLinks.hidden=!open;
  branchButton.setAttribute('aria-expanded',String(open));
  branchButton.setAttribute('aria-label',(open?'Свернуть':'Развернуть')+' подразделы карты требований');
}
function routeIsChild(){
  return page==='cmpon'||page==='trace'||page==='registry'&&childRoutes.has(location.hash.slice(1).split('/')[0]);
}
let preferredOpen=true;
try { preferredOpen=sessionStorage.getItem(preferenceKey)!=='false'; } catch { /* Storage is optional. */ }
showBranch(preferredOpen||routeIsChild());
branchButton.addEventListener('click',()=>{
  const open=branchLinks.hidden;
  showBranch(open);
  try { sessionStorage.setItem(preferenceKey,String(open)); } catch {}
});
window.addEventListener('hashchange',()=>{if(routeIsChild())showBranch(true);});

const toggle = document.getElementById('mobileToggle');
const scrim = document.getElementById('scrim');
function toggleMenu(open) {
  const wasOpen = document.body.classList.contains('menu-open');
  document.body.classList.toggle('menu-open',open);
  toggle.setAttribute('aria-expanded',String(open));
  scrim.hidden = !open;
  if (open) sidebar.querySelector('a').focus();
  else if (wasOpen && getComputedStyle(toggle).display !== 'none') toggle.focus();
}
toggle.addEventListener('click',() => toggleMenu(!document.body.classList.contains('menu-open')));
scrim.addEventListener('click',() => toggleMenu(false));
document.addEventListener('keydown',event => {
  if (!document.body.classList.contains('menu-open')) return;
  if (event.key === 'Escape') toggleMenu(false);
  if (event.key === 'Tab') {
    const targets = [...sidebar.querySelectorAll('a[href],button:not(:disabled)')].filter(el=>el.getClientRects().length);
    if (event.shiftKey && document.activeElement === targets[0]) { event.preventDefault(); targets.at(-1).focus(); }
    else if (!event.shiftKey && document.activeElement === targets.at(-1)) { event.preventDefault(); targets[0].focus(); }
  }
});
matchMedia('(max-width:730px)').addEventListener('change',() => toggleMenu(false));
sidebar.addEventListener('click',event => {
  if (event.target.closest('a') && document.body.classList.contains('menu-open')) toggleMenu(false);
});
window.SUTNavigation = {icon, fillIcon, shortName, authorColors, toggleMenu};
if (page === 'registry') return;
document.getElementById('methodBtn').addEventListener('click',() => location.assign(home + '#method'));
const authors = document.getElementById('authorNav');
window.AtlasReadData('requirements').then(doc => {
  const general = 'Общие требования';
  const counts = new Map();
  for (const row of doc.requirements) {
    for (const name of row.authors?.length ? row.authors : [general]) counts.set(name,(counts.get(name) || 0) + 1);
  }
  const names = [...counts.keys()].filter(name => name !== general).sort((a,b) => a.localeCompare(b,'ru'));
  if (counts.has(general)) names.push(general);
  names.forEach((name,i) => {
    const link = document.createElement('a');
    link.href = home + '#author/' + encodeURIComponent(name);
    link.title = name;
    const dot = document.createElement('i');
    dot.className = 'avatar-dot';
    dot.style.setProperty('--avatar',name === general ? '#91a0b7' : authorColors[i % authorColors.length]);
    const label = document.createElement('span');
    label.className = 'author-short';
    label.textContent = name === general ? name : shortName(name);
    const count = document.createElement('span');
    count.className = 'nav-num';
    count.textContent = counts.get(name).toLocaleString('ru');
    link.append(dot,label,count);
    authors.append(link);
  });
}).catch(() => {
  const link = document.createElement('a');
  link.href = home + '#map';
  link.textContent = 'Аналитики на общей карте';
  authors.append(link);
});
})();
