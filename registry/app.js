(() => {
'use strict';
const $=id=>document.getElementById(id);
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
document.querySelectorAll('[data-icon]').forEach(e=>fillIcon(e,e.dataset.icon));
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(text,cls,action)=>{const e=el('button',cls,text);e.type='button';if(action)e.addEventListener('click',action);return e};
const fmt=new Intl.NumberFormat('ru-RU'), n=x=>fmt.format(x), alphabet=(a,b)=>a.localeCompare(b,'ru'), normalize=x=>String(x||'').toLocaleLowerCase('ru').replaceAll('ё','е');
const GENERAL='Общие требования', statuses=['clear','screened','review','issue','unknown'];
const labels={clear:'Признак подтверждён',screened:'Проверено по формальным признакам',review:'Проверить',issue:'Выявлен дефект',unknown:'Недостаточно данных'};
const viewNames={map:'Карта требований',registry:'Реестр требований',questions:'Вопросы к коллегам'};
viewNames.integrations='Таблицы интеграций';
viewNames.porting='Портирование функций';
const descriptions={integrations:'Системы, участники, направления обмена и состав сведений из таблиц 6, 8 и А.1 ФТТ ГИС ЦАП.',porting:'Требования, в которых предусмотрен перенос функций или программных модулей. В первую очередь проверьте объём переноса и результат, по которому можно принять работы.',map:'Одна ячейка соответствует одному требованию. Выберите её, чтобы открыть формулировку, оценку и связи.',registry:'Исходные формулировки, ответственные аналитики и оценка по выбранному критерию.',questions:'Десять решений по сводной редакции ФТТ. В карточках указаны адресаты и затронутые пункты.'};
const authorColors=['#9faef9','#73c6bc','#e9ba76','#8fb9e4','#cf9eeb','#dc9cb3','#abc980','#d3b6a3','#8bbab6'];
const state={view:'map',group:'section',criterion:'atomicity',section:'',author:'',status:'',coverage:'',query:'',zoom:1,page:0,question:'',current:'',ready:false,columns:3};
let doc,ql,trace,manual={reviews:{},links:[]},readonly=true,byId,sectionTitles,groupMembers,searchText,authorCounts=new Map(),authorTint=new Map(),active=[],statusScope=[],storeLoaded=false,confirmedTests=new Set(),observer,watchColumns=0,lastHashView='map';
function assigned(r){const a=manual.reviews?.[r.id]?.assignee?.trim();return a?[a]:(r.authors?.length?r.authors:[GENERAL])}
function assessment(r,c=state.criterion){return manual.reviews?.[r.id]?.criteria?.[c]?.status || ql.items[r.id]?.[c]?.status || 'unknown'}
const coverageLabels = {
 reviewed: 'Есть оценка рецензента по критерию', unreviewed: 'Нет оценки рецензента по критерию',
 tested: 'Есть подтверждённая связь с испытанием', untested: 'Нет подтверждённой связи с испытанием'
};
function indexConfirmedTests() {
 confirmedTests = new Set(manual.links.filter(link => link.type === 'test' && link.status === 'confirmed').map(link => link.from));
}
function hasReview(id, criterion) { return Boolean(manual.reviews[id]?.criteria?.[criterion]?.status); }
function matchesCoverage(r) {
 if (!state.coverage) return true;
 if (!storeLoaded) return false;
 if (state.coverage === 'reviewed') return hasReview(r.id,state.criterion);
 if (state.coverage === 'unreviewed') return !hasReview(r.id,state.criterion);
 return state.coverage === 'tested' ? confirmedTests.has(r.id) : !confirmedTests.has(r.id);
}
function caption(id){return ql.criteria.find(c=>c.id===id)?.label || id}
function qReviewers(q){return Array.isArray(q.reviewers)?q.reviewers.join(', '):String(q.reviewers||'')}
const portLabels={all:'Все отмеченные', high:'В первую очередь'};
const byUid = new Map();
const byPreviousCode = new Map();
function setupIndexes(){
 byId=new Map(doc.requirements.map(r=>[r.id,r]));sectionTitles=new Map(doc.sections.map(s=>[s.id,s.title]));
 searchText=new Map(doc.requirements.map(r=>[r.id,normalize([r.id,r.code,r.text,...r.context.map(c=>c.text),...r.path.map(h=>h.title),...r.authors].join(' '))]));
 byUid.clear();
 byPreviousCode.clear();
 for (const r of doc.requirements) {
  byUid.set(r.uid, r);
  for (const code of r.previousCodes || []) byPreviousCode.set(code, r);
 }
 updateAuthors();
}
function updateAuthors(){authorCounts=new Map();groupMembers={section:new Map(),author:new Map()};for(const r of doc.requirements){
 const sc=groupMembers.section;if(!sc.has(r.section))sc.set(r.section,[]);sc.get(r.section).push(r);
 for(const a of assigned(r)){authorCounts.set(a,(authorCounts.get(a)||0)+1);const ag=groupMembers.author;if(!ag.has(a))ag.set(a,[]);ag.get(a).push(r)}
}
const authors=[...authorCounts.keys()].filter(a=>a!==GENERAL).sort(alphabet);authorTint=new Map(authors.map((a,i)=>[a,authorColors[i%authorColors.length]]));authorTint.set(GENERAL,'#91a0b7');
}
function strMatch(hay,query=state.query){return !query || normalize(query).trim().split(/\s+/).every(t=>hay.includes(t))}
function requestedCode(query) {
 const match = query.trim().match(/^(?:(\d+\.\d+)\s*:\s*)?(?:ФТТ\s*[-‐‑–—]?\s*)?([0-9А-ЯA-Z]+(?:\.\d+)+)$/iu);
 if (!match) return null;
 const [, edition, rawCode] = match;
 const code = rawCode.toUpperCase();
 if (edition === doc.previousEdition?.version) return {row:byPreviousCode.get(code), retired:doc.previousEdition.unnumbered?.[code], code, edition};
 if (edition && doc.editionHistory?.[edition]) {const old=doc.editionHistory[edition];return {row:byId.get(old.codes[code]),retired:old.unnumbered?.[code],code,edition};}
 if (edition && edition !== doc.version) return {row:null};
 // Incomplete numbers can also describe a whole section.
 if (!edition && !byId.has(code)) return null;
 return {row:byId.get(code)};
}
function matchesPort(r) {
 const filter = state.port || (state.view === 'porting' ? 'all' : '');
 return !filter || (r.porting && (filter !== 'high' || r.porting.priority === 'high'));
}
function matches(r, lookup) {
 return matchesPort(r) && (!state.section || r.section === state.section) &&
  (!state.author || assigned(r).includes(state.author)) && matchesCoverage(r) &&
  (lookup ? lookup.row === r : !state.query || strMatch(searchText.get(r.id)+' '+normalize(manual.reviews?.[r.id]?.assignee)));
}
function selectOptions(element,pairs,value){element.replaceChildren(...pairs.map(([v,t])=>new Option(t,v)));element.value=value}
function dot(status){const t=el('span','swatch');t.dataset.status=status;return t}
function statusLabel(status){const s=el('span','status-label');s.append(dot(status),labels[status]||status);return s}
function sourceMenu(){const a=[...authorCounts.keys()].filter(v=>v!==GENERAL).sort(alphabet);return [...a,...authorCounts.has(GENERAL)?[GENERAL]:[]]}
function setFilter(k,value){state[k]=value;state.page=0;if(k==='criterion'&&state.view==='questions')return;
 if(k==='query' && state.view==='integrations'){integrationState.query=value;history.replaceState(null,'','#integrations');}
 render()}
function reset(){Object.assign(state,{section:'',author:'',status:'',coverage:'',port:'',query:'',page:0});$('search').value='';render()}
function navAuthor(a){if(state.view==='questions'||state.view==='integrations'){state.view='map';lastHashView='map';history.replaceState(null,'','#map')}state.author=state.author===a?'':a;state.page=0;toggleMenu(false);render()}
function renderAuthorNav(){const nav=$('authorNav');nav.replaceChildren();const a=sourceMenu();for(const name of a){const b=btn('','',()=>navAuthor(name));b.setAttribute('aria-pressed',String(state.author===name));b.title=name;const dot=el('i','avatar-dot');dot.style.setProperty('--avatar',authorTint.get(name));const label=el('span','author-short',name===GENERAL?'Общие требования':shortName(name));b.append(dot,label,el('span','nav-num',n(authorCounts.get(name))));nav.append(b)}}
function shortName(name){if(name==='Костюк Андрей'||name==='Зонов Валентин')return name;const list=name.split(/\s+/);if(list.length>=2)return list[list.length-1]+' '+list[0][0]+'.';return name}
function renderControls(){
 const all=sourceMenu();selectOptions($('authorFilter'),[['','Все аналитики'],...all.map(a=>[a,a])],state.author);
 selectOptions($('sectionFilter'),[['','Все разделы'],...doc.sections.map(s=>[s.id,s.id+' · '+s.title])],state.section);
 const cs=ql.criteria.map(c=>[c.id,c.label]);selectOptions($('criterionFilter'),cs,state.criterion);selectOptions($('mapCriterion'),cs,state.criterion);
 selectOptions($('coverageFilter'),[['','Любое покрытие'],...Object.entries(coverageLabels)],state.coverage);$('coverageFilter').disabled=!storeLoaded;
 selectOptions($('statusFilter'),[['','Все оценки'],...statuses.map(s=>[s,labels[s]])],state.status);
 selectOptions($('portingFilter'),[['','Все требования'],...Object.entries(portLabels)],state.port||'');
 const filters=[['port',portLabels[state.port]],['section',state.section&&('Раздел '+state.section)],['author',state.author],['status',state.status&&labels[state.status]],['coverage',state.coverage&&coverageLabels[state.coverage]],['query',state.query&&('Поиск: '+state.query)]].filter(([,v])=>v);
 $('activeFilters').replaceChildren(...filters.map(([key,label])=>{const b=btn(label+'  ×','',()=>{if(key==='query')$('search').value='';setFilter(key,'')});b.setAttribute('aria-label','Снять фильтр: '+label);return b}));
 $('filterCount').textContent=String(filters.length);$('filterCount').hidden=!filters.length;
 renderAuthorNav();
}
function metric(label,value,ic,bg,fg){const a=el('div','metric'),ico=icon(ic);ico.classList.add('metric-icon');a.style.setProperty('--metric-bg',bg);a.style.setProperty('--metric-fg',fg);a.append(el('span','label',label),ico,el('strong','',n(value)));return a}
function renderStats(){const people=new Set();let links=0;const has=new Set(active.map(r=>r.id));for(const r of active)for(const a of assigned(r))if(a!==GENERAL)people.add(a);for(const e of trace.edges)if(has.has(e.from))links++;for(const e of manual.links||[])if(has.has(e.from))links++;const secs=new Set(active.map(r=>r.section));
 $('stats').replaceChildren(metric('Требования',active.length,'list','#edf0ff','#5866bf'),metric('Разделы',secs.size,'layers','#edf3fb','#527fab'),metric('Аналитики',people.size,'authors','#f2eefb','#9178b1'),metric('Связи',links,'branch','#e9f5f0','#4f967c'));
}
function tally(records, criterion) {
 const counts = Object.fromEntries(statuses.map(status => [status,0]));
 for (const r of records) counts[assessment(r,criterion)]++;
 return counts;
}
function renderLegend(){
 const counts = tally(statusScope,state.criterion);
 const wrap = $('legend');
 wrap.replaceChildren(...statuses.map(status => {
  const b = btn('', '', () => setFilter('status',state.status === status ? '' : status));
  b.append(dot(status),el('span','legend-label',labels[status]),el('strong','legend-count',n(counts[status])));
  b.setAttribute('aria-pressed',String(status===state.status));
  b.setAttribute('aria-label',labels[status] + ' · ' + n(counts[status]));
  return b;
 }));
}
function buildBars(){
 $('qualityScope').textContent = 'В выборке ' + n(active.length);
 const box = $('qualityBars');
 const header = el('div','quality-headings');
 header.append(el('span','','Критерий'),el('span','','К разбору'),el('span','','Без данных'));
 box.replaceChildren(header);
 for (const criterion of ql.criteria) {
  const counts = tally(active,criterion.id);
  const b = btn('','quality-row',()=>setFilter('criterion',criterion.id));
  b.setAttribute('aria-pressed',String(criterion.id===state.criterion));
  const numberLine = el('span','quality-line');
  numberLine.append(el('span','bar-title',criterion.label),
   el('span','quality-number',n(counts.review+counts.issue)),el('span','quality-number',n(counts.unknown)));
  const bar = el('span','bar');
  b.setAttribute('aria-label',criterion.label + '. ' + statuses.map(s=>labels[s]+' — '+ n(counts[s])).join(', '));
  for (const status of statuses) if (counts[status]) {
   const segment = el('span','bar-seg'); segment.dataset.status=status;
   segment.style.width=String(counts[status]/active.length*100)+'%'; bar.append(segment);
  }
  b.append(numberLine,bar);box.append(b);
 }
 $('portingCount').textContent=n(active.filter(r=>r.porting).length);
 const metrics=$('workCoverage');metrics.replaceChildren();
 if (!storeLoaded) {
  metrics.append(el('p','coverage-fallback','Данные о сохранённых рецензиях и подтверждённых испытаниях в эту публикацию не входят.'));return;
 }
 const reviewed=active.filter(r=>hasReview(r.id,state.criterion)).length;
 const tested=active.filter(r=>confirmedTests.has(r.id)).length;
 function appendMetric(label,count,filter,hint) {
  const row=btn('','coverage-row',()=>setFilter('coverage',state.coverage===filter?'':filter));
  const value=n(count)+' из '+n(active.length);
  row.append(el('span','',label),el('strong','',value));
  row.title=hint;row.setAttribute('aria-label',hint+'. '+value);row.setAttribute('aria-pressed',String(state.coverage===filter));
  metrics.append(row);
 }
 appendMetric('Оценил рецензент',reviewed,'reviewed','Решение рецензента по критерию «'+caption(state.criterion)+'»');
 appendMetric('Связано с испытанием',tested,'tested','Есть хотя бы одна подтверждённая связь с испытанием');
 $('coverageCriterion').textContent=caption(state.criterion);
}
function renderPorting(){
 const list = $('portRequirements');
 list.replaceChildren();
 $('portAll').setAttribute('aria-pressed', String(state.port !== 'high'));
 $('portHigh').setAttribute('aria-pressed', String(state.port === 'high'));
 $('portTotals').textContent = 'Требований: ' + n(active.length);
 const ranked = [...active].sort((a,b)=> Number(b.porting.priority==='high') - Number(a.porting.priority==='high'));
 for (const r of ranked) {
  const flag = r.porting, item = el('article','port-row'), head = el('div','port-row-head');
  const link = el('a','port-id',r.code);
  link.href = linkTo(r.id);
  const badge = el('span','port-tag',flag.priority==='high'?'В первую очередь':'Проверить состав функций');
  head.append(link,badge,el('span','port-place',r.section+' · абз. '+flag.paragraph));
  item.append(head,el('p','port-text',r.text));
  if(flag.scope==='context' && flag.evidence!==r.text) {
   item.append(el('blockquote','d-evidence',flag.evidence));
  }
  item.append(el('p','port-why',flag.reason));
  list.append(item);
 }
 if (!ranked.length) list.append(el('p','empty-block','По заданным условиям требований о портировании нет.'));
 const passages = (doc.portingLocations||[]).filter(p=>(state.port!=='high'||p.priority==='high')&&(!state.section||p.section===state.section||p.section?.startsWith(state.section+'.'))&&strMatch(normalize(p.section+' '+p.text)));
 $('portPassageCount').textContent = 'Заголовки и абзацы без номера · '+n(passages.length);
 const box = $('portLocations'); box.replaceChildren();
 for(const p of passages){
  const article=el('article','port-row');
  article.append(el('strong','port-place','Пункт '+p.section+' · абз. '+p.paragraph),el('p','port-text',p.text),el('p','port-why',p.reason));
  box.append(article);
 }
 $('portPassages').hidden=!passages.length||Boolean(state.author||state.status||state.coverage);
}
function renderAttention(){const box=$('attentionList');box.replaceChildren();for(const q of trace.questions.slice(0,3)){const b=btn('','attention-list-item',()=>openQuestion(q.id));b.append(el('span','',q.location||'Вопрос к редакции'),el('b','',q.title));box.append(b)}}
let drawnMap;
function groupCols(width=$('mapGroups').getBoundingClientRect().width){return width>980?4:width>575?3:width>315?2:1}
function paintTile(button, row) {
 const status=assessment(row);
 if(button.dataset.status===status)return;
 button.dataset.status=status;
 button.setAttribute('aria-label',row.code+' · '+labels[status]+'. '+row.text.slice(0,100));
}
function renderMap(){
 const root=$('mapGroups'), width=root.getBoundingClientRect().width;
 const groups=groupMembers[state.group], columnsCount=groupCols(width), cell=[7,9,12,16][state.zoom];
 const sameLayout=drawnMap&&drawnMap.groups===groups&&drawnMap.author===state.author&&drawnMap.columns===columnsCount&&drawnMap.zoom===state.zoom;
 if(sameLayout&&active.length===drawnMap.active.length&&active.every((row,index)=>row===drawnMap.active[index])){
  if(drawnMap.criterion!==state.criterion){
   for(const button of root.querySelectorAll('.tile'))paintTile(button,byId.get(button.dataset.id));
   drawnMap.criterion=state.criterion;
  }
  return;
 }
 state.columns=columnsCount;
 root.style.setProperty('--cols',columnsCount);root.style.setProperty('--cell',cell+'px');
 drawnMap={groups,author:state.author,columns:columnsCount,zoom:state.zoom,active,criterion:state.criterion};
 if(!active.length){root.replaceChildren(el('p','map-empty','По этим условиям требований нет. Измените фильтры или поиск.'));return}
 const has=new Set(active.map(r=>r.id)),filtered=active.length!==doc.requirements.length||state.author;
 const columns=Array.from({length:columnsCount},()=>el('div','map-column')),heights=Array(columnsCount).fill(0);
 const capacity=Math.max(5,Math.floor((width/columnsCount-42)/(cell+2)));
 for(const [id,rows] of groups){if(state.group==='author'&&state.author&&state.author!==id)continue;const cnt=filtered?rows.reduce((a,r)=>a+(has.has(r.id)?1:0),0):rows.length;if(!cnt)continue;
 const item=el('section','map-block');const heading=el('h3','block-heading'),name=state.group==='section'?sectionTitles.get(id):id;
 if(state.group==='section')heading.append(el('span','group-no',id));
 heading.append(el('span','group-title',name),el('small','',cnt===rows.length?n(cnt):n(cnt)+'/'+n(rows.length)));heading.title=(state.group==='section'?id+' · ':'')+name;item.append(heading);
 const grid=el('div','tiles');grid.setAttribute('role','group');grid.setAttribute('aria-label',heading.title);let first=true;
 for(const r of rows){const b=el('button','tile');b.type='button';b.dataset.id=r.id;paintTile(b,r);const visible=has.has(r.id);if(!visible){b.classList.add('dim');b.disabled=true;b.setAttribute('aria-hidden','true')}b.tabIndex=visible&&first?0:-1;if(visible)first=false;grid.append(b)}
 item.append(grid);const k=heights.indexOf(Math.min(...heights));columns[k].append(item);heights[k]+=Math.ceil(rows.length/capacity)*(cell+2)+55;
 }
 root.replaceChildren(...columns);
}
function showTip(target){if(!target?.dataset?.id||target.disabled)return;const t=$('mapTip'),r=byId.get(target.dataset.id);if(!r)return;t.replaceChildren(el('b','',r.code+' · '+labels[assessment(r)]),el('span','',r.text));t.hidden=false;const b=target.getBoundingClientRect();const tw=t.offsetWidth,th=t.offsetHeight;t.style.left=Math.max(4,Math.min(innerWidth-tw-6,b.x))+'px';t.style.top=(b.bottom+th+12>innerHeight?Math.max(5,b.top-th-6):b.bottom+7)+'px'}
function hideTip(){$('mapTip').hidden=true}
function moveTile(e){const current=e.target.closest('.tile');if(!current)return;const grid=current.parentElement,keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];if(!keys.includes(e.key))return;e.preventDefault();const nodes=[...grid.children],i=nodes.indexOf(current);const cols=getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length;const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols,Home:1,End:-1}[e.key];let j=e.key==='Home'?0:e.key==='End'?nodes.length-1:i+step;
 while(j>=0&&j<nodes.length&&nodes[j].disabled)j+=step;
 if(nodes[j]){current.tabIndex=-1;nodes[j].tabIndex=0;nodes[j].focus()}
}
function linkTo(id){return '#req/'+encodeURIComponent(byId.get(id).uid)}
function renderRegistry(){
 $('regCount').textContent=n(active.length)+' · '+caption(state.criterion);const host=$('registry');host.replaceChildren();const per=40;const pages=Math.max(1,Math.ceil(active.length/per));state.page=Math.min(state.page,pages-1);
 if(active.length){const t=el('table','reg-table'),tr=el('tr'),head=el('thead');for(const [name,cls] of [['Код','rc'],['Формулировка',''],['Аналитик','ra'],[caption(state.criterion),'rq']]){const h=el('th',cls,name);h.scope='col';tr.append(h)}head.append(tr);t.append(head);const body=el('tbody');
 for(const r of active.slice(state.page*per,(state.page+1)*per)){const row=el('tr'),cell=el('td'),a=el('a','',r.code);a.href=linkTo(r.id);cell.append(a);const tt=el('td');tt.append(el('span','',r.text));const mobileGrade=el('small','mobile-reg-grade');mobileGrade.append(caption(state.criterion)+' · ',statusLabel(assessment(r)));tt.append(mobileGrade);const au=el('td','small',assigned(r).join(', '));const score=el('td');score.append(statusLabel(assessment(r)));row.append(cell,tt,au,score);body.append(row)}t.append(body);host.append(t)}else host.append(el('p','empty-block','Требования по этим условиям не найдены.'));
 const pg=$('pagination');pg.replaceChildren();if(pages>1){const change=d=>{state.page+=d;renderRegistry();$('registryView').scrollIntoView({block:'start'})};const prev=btn('Назад','',()=>change(-1)),next=btn('Далее','',()=>change(1));prev.disabled=state.page===0;next.disabled=state.page===pages-1;pg.append(prev,el('span','',n(state.page+1)+' из '+n(pages)),next)}
}
function openQuestion(id){state.question=id;goHash('#questions/'+encodeURIComponent(id))}
function showQuestions(){const box=$('questions');box.replaceChildren();const query=normalize(state.query);const qs=trace.questions.filter(q=>!query||strMatch(normalize([q.id,q.title,q.text,qReviewers(q),q.location,...q.requirements||[],...q.sections||[]].join(' ')),query));
 for(const [i,q] of qs.entries()){const article=el('article','q-card');article.dataset.question=q.id;const full=trace.questions.indexOf(q)+1;article.append(el('div','q-meta','Вопрос '+full+' · '+q.location),el('h2','',q.title),el('p','',q.text),el('p','q-meta','Кому: '+qReviewers(q)));const actions=el('div','q-actions');
 for(const ref of q.requirements||[])if(byId.has(ref)){const a=el('a','q-tag',byId.get(ref).code);a.href=linkTo(ref);actions.append(a)}
 for(const sec of q.sections||[]){const key=sec.replace(/^section:/,'');const can=doc.requirements.some(r=>r.path.some(p=>p.id===key)||r.section===key);if(can){const a=btn('Пункт '+key,'q-focus',()=>{goSection(key)});actions.append(a)}}
 article.append(actions);box.append(article);if(q.id===state.question){article.classList.add('highlight');requestAnimationFrame(()=>article.scrollIntoView({block:'center'}))}
 }
 const dl=el('a','panel-link','Скачать исходные вопросы к ФТТ 5.7 (.docx)');dl.href='./sources/questions-5.7.docx';dl.download='';box.append(dl);if(!qs.length)box.prepend(el('p','empty-block','Вопросов по этому поиску нет.'));
}
function goSection(key){state.query='';$('search').value='';state.section=sectionTitles.has(key)?key:'';state.author='';state.status='';state.coverage='';state.page=0;state.scope=state.section?'':key;goHash('#registry')}
function viewChanged(view){state.view=view;lastHashView=view;state.page=0;toggleMenu(false)}
function render(){
 if(!state.ready)return;
 const lookup=requestedCode(state.query);
 statusScope=doc.requirements.filter(r=>matches(r,lookup)&&(!state.scope||r.path.some(p=>p.id===state.scope)));
 active=state.status?statusScope.filter(r=>assessment(r)===state.status):statusScope;$('mapView').hidden=state.view!=='map';$('registryView').hidden=state.view!=='registry';$('questionsView').hidden=state.view!=='questions';$('stats').hidden=state.view==='questions';$('filtersBtn').hidden=state.view==='questions';
 if(state.view==='questions'){$('filters').hidden=true;$('filtersBtn').setAttribute('aria-expanded','false')}
 $('viewTitle').textContent=viewNames[state.view];$('crumb').textContent=viewNames[state.view];$('viewDesc').textContent=descriptions[state.view];document.title=viewNames[state.view]+' · ГИС ЦАП';
 document.querySelectorAll('[data-view]').forEach(a=>{if(a.dataset.view===state.view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 renderControls();
 if (lookup?.retired && state.view !== 'questions') {
  $('activeFilters').append(btn('Открыть абзац без номера в ФТТ '+doc.version, '', () => goHash('#old/'+encodeURIComponent(lookup.edition)+'/'+encodeURIComponent(lookup.code))));
 }
 if(state.scope&&state.view!=='questions')$('activeFilters').append(btn('Пункт '+state.scope+'  ×','',()=>{state.scope='';render()}));$('activeFilters').hidden=state.view==='questions';
 if(state.view!=='questions')renderStats();
 if(state.view==='map'){document.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===state.group)));$('zoomValue').textContent=['75%','100%','135%','175%'][state.zoom];$('zoomOut').disabled=state.zoom===0;$('zoomIn').disabled=state.zoom===3;renderLegend();buildBars();renderAttention();renderMap()}
 const integrations=state.view==='integrations';
 $('search').closest('.search-wrap').hidden=integrations;
 if(!integrations && state.view!=='questions' && state.query.trim()){
  const integrationMatches=(doc.integrationTables||[]).some(table=>table.rows.some(row=>strMatch(normalize(row.cells.join(' ')),state.query)));
  if(integrationMatches){
   const jump=el('a','q-tag','Найдено в таблицах интеграций');
   jump.href='#integrations/q='+encodeURIComponent(state.query);
   $('activeFilters').append(jump);
  }
 }
 $('integrationsView').hidden=!integrations;
 if(integrations){
  $('stats').hidden=true;$('filtersBtn').hidden=true;$('filters').hidden=true;
  $('activeFilters').hidden=true;$('filtersBtn').setAttribute('aria-expanded','false');
  showIntegrations();
 }
 $('portingView').hidden=state.view!=='porting';if(state.view==='porting')renderPorting();
 if(state.view==='registry')renderRegistry();if(state.view==='questions')showQuestions();
}
const integrationState={query:'',table:''};
function showIntegrations(){
 const tables=doc.integrationTables || [];
 const term=normalize(integrationState.query).trim();
 const selected=integrationState.table;
 const host=$('integrationResults');
 host.replaceChildren();
 $('integrationSearch').value=integrationState.query;
 selectOptions($('integrationTable'),[['','Все таблицы'],...tables.map(table=>[table.id,'Таблица '+table.id])],selected);
 if(/(?:епгу|госуслуг)/i.test(term)){
  const links=[
   ['3c1d17e0-fea0-5abe-8a6d-ea57cd102109','История участия и статусы анкет в ЛК ЕПГУ'],
   ['e2607f5c-dceb-596e-8360-b80d38638f79','Услуга предоставления ОСИ через НСУД и СМЭВ 4']
  ];
  const panel=el('section','panel int-result');
  panel.append(el('h2','','Связанные требования по ЕПГУ'));
  const list=el('ul');
  for(const [uid,label] of links){
   const req=byUid.get(uid); if(!req)continue;
   const a=el('a','int-anchor',req.code+' · '+label);
   a.href=linkTo(req.id); const li=el('li');li.append(a);list.append(li);
  }
  if(list.childElementCount){panel.append(list);host.append(panel);}
 }
 let count=0;
 for(const table of tables){
  if(selected && selected!==table.id)continue;
  const rows=table.rows.filter(row=>strMatch(normalize(row.cells.join(' ')),term));
  if(!rows.length) continue;
  count+=rows.length;
  const panel=el('section','panel int-result');
  const anchor=el('a','int-anchor','Таблица '+table.id);
  anchor.href='#integrations/'+encodeURIComponent(table.id);
  panel.append(anchor,el('h2','',table.title.replace(/^Таблица\s+[А-ЯA-Z0-9.]+\s*[:.–—-]?\s*/iu,'')));
  const origin=[table.section,table.source].filter(Boolean).join(' · ');
  if(origin) panel.append(el('p','int-source',origin));
  const region=el('div','int-scroll'),grid=el('table','int-grid'),thead=el('thead'),tr=el('tr');
  region.tabIndex=0;region.setAttribute('role','region');region.setAttribute('aria-label','Таблица '+table.id);
  for(const key of table.headers){const th=el('th','',key);th.scope='col';tr.append(th)}
  thead.append(tr);grid.append(thead);
  const body=el('tbody');
  for(const row of rows){
   const tr=el('tr');tr.id='int-'+row.id;
   row.cells.forEach((text,i)=>{
    const cell=el('td','',text);
    if(i===0 && row.source && row.source!==table.source){
     const details=el('details','int-source-row'),summary=el('summary','','Источник');
     details.append(summary,el('span','',row.source));cell.append(details);
    }
    tr.append(cell);
   });
   body.append(tr);
  }
  grid.append(body);region.append(grid);panel.append(region);host.append(panel);
 }
 $('integrationCount').textContent='Строк обмена: '+n(count);
 if(!count) host.append(el('p','empty-block','По этим условиям строки обмена не найдены.'));
}
function openIntegrationScope(param){
 const matching=(doc.integrationTables||[]).find(table=>table.id===param);
 integrationState.query=param==='epgu'?'ЕПГУ':param==='egrn'?'ЕГРН':param?.startsWith('q=')?param.slice(2):'';
 integrationState.table=matching?.id||'';
}
function goHash(hash){if(location.hash===hash)route();else location.hash=hash}
function openReq(id){goHash(linkTo(id))}
function closeDetail(){const dialog=$('detailDialog');if(dialog.open)dialog.close();if(/^#(?:req|old)\//.test(location.hash))history.replaceState(null,'','#'+lastHashView);state.current='';document.body.classList.remove('modal-open')}
function showFormerRequirement(code, item, edition=doc.previousEdition.version) {
 const dialog = $('detailDialog');
 state.current = '';
 hideTip();
 const heading = el('h2','', 'ФТТ- '+code+' в версии '+edition);
 heading.id = 'd-active-title';
 const close = btn('×','d-close',closeDetail);
 close.setAttribute('aria-label','Закрыть карточку');
 const header = el('header','d-head');
 header.append(heading, close);
 const content = el('section','d-card');
 content.append(el('h3','','Абзац без номера в ФТТ '+doc.version), el('p','d-fragment',item.text));
 const place = [item.section && ('Раздел '+item.section), item.paragraph && ('Абзац '+item.paragraph)].filter(Boolean).join(' · ');
 if (place) content.append(el('p','d-meta',place));
 const download = el('a','panel-link','Скачать ФТТ '+doc.version+' (.docx)');
 download.download = '2026 11 30 ФТТ ГИС ЦАП Костюк А.А. версия 5.9.docx';
 download.href = './sources/'+encodeURIComponent(download.download)+'?rev=4';
 content.append(download);
 const body = el('div','d-body');
 body.append(content);
 $('detail').replaceChildren(header, body);
 document.body.classList.add('modal-open');
 dialog.setAttribute('aria-labelledby','d-active-title');
 if (!dialog.open) dialog.showModal();
}
function showDetail(id){
 const req=byId.get(id),d=$('detailDialog');if(!req){d.removeAttribute('aria-labelledby');$('detail').replaceChildren(el('p','empty-block','Требование с таким кодом отсутствует в ФТТ '+doc.version+'.'),btn('Закрыть','d-close',closeDetail));if(!d.open)d.showModal();return}
 state.current=id;hideTip();document.body.classList.add('modal-open');
 const store=window.SUTRStore;const update=()=>{indexConfirmedTests();updateAuthors();render()};const ctx={req,quality:ql.items[id],criteria:ql.criteria,doc,trace,storeState:manual,readonly,go:openReq,close:closeDetail,repaint:()=>{update();showDetail(id)},
 saveReview:async(key,fields,v)=>{const result=await store.saveReview(key,fields,v);manual.reviews[key]=result;update();return result},
 addLink:async fields=>{const result=await store.addLink(fields);if(!manual.links.some(l=>l.id===result.id))manual.links.push(result);update();return result},
 updateLink:async(key,fields,v)=>{const result=await store.updateLink(key,fields,v);const ix=manual.links.findIndex(l=>l.id===key);if(ix>=0)manual.links[ix]=result;update();return result}
 };
 window.SUTRDetail.render($('detail'),ctx);d.setAttribute('aria-labelledby','d-active-title');if(!d.open)d.showModal();
}
function route(){if(!state.ready)return;const value=location.hash.slice(1);let part,param;try{[part,param]=value.split('/').map(decodeURIComponent)}catch{part='map'}
 if (part === 'old' && param) {
  const code=decodeURIComponent(value.split('/')[2]||''), record=requestedCode(param+': '+code);
  if (record?.row) return goHash(linkTo(record.row.id));
  if (record?.retired) {if (!$('mapGroups').childElementCount) render();return showFormerRequirement(code,record.retired,param);}
  return showDetail(null);
 }
 if (part === 'req' && param) {
  if (!$('app').hidden && !$('mapGroups').childElementCount && state.view === 'map') render();
  const retired=doc.retiredUids?.[param];
  if(retired?.newCode && byId.has(retired.newCode)) {
   const current=byId.get(retired.newCode);
   history.replaceState(null,'',linkTo(current.id));showDetail(current.id);return;
  }
  const passage=retired && doc.previousEdition?.unnumbered?.[retired.oldCode];
  if(passage) {showFormerRequirement(retired.oldCode,passage);return;}
  const legacy = doc.editionHistory?.['5.7'];
  const req = byUid.get(param) || byId.get(legacy?.codes?.[param]) || (!legacy?.unnumbered?.[param] && byPreviousCode.get(param));
  if (req) {
   if (param !== req.uid) history.replaceState(null,'',linkTo(req.id));
   showDetail(req.id);
  } else if (legacy?.unnumbered?.[param]) {
   showFormerRequirement(param,legacy.unnumbered[param],'5.7');
  } else if (doc.previousEdition?.unnumbered?.[param]) {
   showFormerRequirement(param, doc.previousEdition.unnumbered[param]);
  } else {
   showDetail(null);
  }
  return;
 }
 if($('detailDialog').open)$('detailDialog').close();document.body.classList.remove('modal-open');state.current='';
 if(Object.hasOwn(viewNames,part)){viewChanged(part);if(part==='integrations')openIntegrationScope(param);state.question=part==='questions'?(param||''):''}else viewChanged('map');render();
}
function toggleMenu(open){document.body.classList.toggle('menu-open',open);$('scrim').hidden=!open;$('mobileToggle').setAttribute('aria-expanded',String(open))}
function method(){const b=$('methodBody');b.replaceChildren(el('p','','У каждого требования есть первичная оценка по каждому критерию. Статус «Проверено по формальным признакам» означает, что выполнена описанная в карточке проверка. Подтверждение исполнимости требует данных о реализации, а вывод о непротиворечивости зависит от круга сопоставленных требований.'));for(const c of ql.criteria){const t=el('section','d-card');t.append(el('h3','',c.label),el('p','',c.description));b.append(t)}
 const legend=el('section','d-card');legend.append(el('h3','','Как читать счётчики'),el('p','','Легенда карты показывает число требований каждого статуса с учётом поиска, раздела и аналитика. Нажмите статус, чтобы выделить эти требования. В сводке качества значения пересчитаются для выделенной выборки.'));b.append(legend);
 const work=el('section','d-card');work.append(el('h3','','Рецензирование и испытания'),el('p','','Счётчик рецензирования учитывает требования, для которых аналитик сохранил оценку по выбранному критерию. Покрытие испытаниями учитывает требования с подтверждённой связью с проверкой или пунктом ПМИ. Каждое требование учитывается один раз. Знаменатель — число требований в текущей выборке.'));b.append(work);
 const s=el('section','d-card');s.append(el('h3','','Группировка по аналитикам'),el('p','','При наличии ответственного требование показывается в его группе. До назначения используются авторы формулировки в Word. Требования без указанного автора или ответственного собраны в общей группе.'));b.append(s);$('methodDialog').showModal()}
async function load(){
 try{
 const [requirements,quality,tr]=await Promise.all(['requirements','quality','trace'].map(window.AtlasReadData));
 const storeState=null;
 if(!requirements.requirements?.length||!quality.items||!tr.edges)throw new Error('В наборе данных отсутствует реестр или связи.');
 doc=requirements;ql=quality;trace=tr;Object.assign(labels,ql.statuses);if(storeState){manual={reviews:storeState.reviews||{},links:storeState.links||[]};storeLoaded=true;readonly=storeState.readOnly!==false;indexConfirmedTests()}
 $('version').textContent=doc.version;setupIndexes();state.ready=true;$('app').hidden=false;$('loading').hidden=true;
 
 if(!storeState){$('app').prepend(el('p','notice','Версия для просмотра. Здесь опубликованы документ, оценки и связи с источниками. Сохранённые вручную рецензии доступны только в рабочей системе.'))}
 route();if('ResizeObserver' in window){observer=new ResizeObserver(()=>{if(state.view!=='map'||!state.ready)return;const cols=groupCols();if(cols!==state.columns)renderMap()});observer.observe($('mapGroups'))}
 }catch(e){const box=$('loading');box.replaceChildren(el('p','error',e.message||'Не удалось открыть реестр.'),btn('Повторить','btn-filter',()=>location.reload()));}
}
$('integrationSearch').addEventListener('input',event=>{
 integrationState.query=event.target.value;
 if(location.hash!=='#integrations')history.replaceState(null,'','#integrations');
 showIntegrations();
});
$('integrationTable').addEventListener('change',event=>{
 integrationState.table=event.target.value;
 if(!integrationState.query)history.replaceState(null,'','#integrations'+(integrationState.table?'/'+encodeURIComponent(integrationState.table):''));
 showIntegrations();
});
$('integrationReset').addEventListener('click',()=>goHash('#integrations'));
$('portAll').addEventListener('click',()=>setFilter('port','all'));
$('portHigh').addEventListener('click',()=>setFilter('port','high'));
$('filtersBtn').addEventListener('click',()=>{const p=$('filters');p.hidden=!p.hidden;$('filtersBtn').setAttribute('aria-expanded',String(!p.hidden))});
$('resetFilters').addEventListener('click',()=>{state.scope='';reset()});$('filters').addEventListener('submit',e=>e.preventDefault());
for(const [id,key] of [['sectionFilter','section'],['authorFilter','author'],['statusFilter','status'],['coverageFilter','coverage'],['portingFilter','port'],['criterionFilter','criterion'],['mapCriterion','criterion']])$(id).addEventListener('change',e=>{if(key==='section')state.scope='';setFilter(key,e.target.value)});
document.querySelectorAll('[data-group]').forEach(b=>b.addEventListener('click',()=>{state.group=b.dataset.group;render()}));
$('zoomOut').addEventListener('click',()=>{state.zoom=Math.max(0,state.zoom-1);render()});$('zoomIn').addEventListener('click',()=>{state.zoom=Math.min(3,state.zoom+1);render()});
let typing;$('search').addEventListener('input',e=>{clearTimeout(typing);const v=e.target.value;typing=setTimeout(()=>setFilter('query',v),120)});
const map=$('mapGroups');map.addEventListener('click',e=>{const b=e.target.closest('.tile');if(b&&!b.disabled)openReq(b.dataset.id)});map.addEventListener('pointerover',e=>{const b=e.target.closest('.tile');if(b&&e.pointerType!=='touch')showTip(b);else hideTip()});map.addEventListener('pointerleave',hideTip);map.addEventListener('focusin',e=>showTip(e.target));map.addEventListener('focusout',hideTip);map.addEventListener('keydown',moveTile);window.addEventListener('scroll',hideTip,{passive:true});
$('detailDialog').addEventListener('cancel',e=>{e.preventDefault();closeDetail()});$('detailDialog').addEventListener('click',e=>{if(e.target===$('detailDialog'))closeDetail()});
$('methodBtn').addEventListener('click',()=>{if(state.ready){toggleMenu(false);method()}});$('methodClose').addEventListener('click',()=>$('methodDialog').close());
$('mobileToggle').addEventListener('click',()=>toggleMenu(!document.body.classList.contains('menu-open')));$('scrim').addEventListener('click',()=>toggleMenu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu-open'))toggleMenu(false);const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);if((e.key==='/'&&!typing||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'))&&!$('detailDialog').open&&!$('methodDialog').open){e.preventDefault();$(state.view==='integrations'?'integrationSearch':'search').focus()}});
window.addEventListener('hashchange',route);load();
})();
