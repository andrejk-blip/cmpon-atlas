'use strict';

const scenarioCollator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
const scCompare = (a, b) => scenarioCollator.compare(a, b);
const scText = s => String(s ?? '').toLocaleLowerCase('ru').replace(/ё/g, 'е');
const scUnique = values => [...new Set(values)];
const scMembers = c => scUnique([c.actor, ...c.participants]);
const scRefs = c => scUnique(Object.values(c.refs).filter(x => typeof x === 'string'));
const scOptionList = (obj) => Object.entries(obj).map(([k, v]) => [k, v.name]).sort((a, b) => scCompare(a[1], b[1]));
const scCaseURL = id => url('case', { id });
const scCaseLink = (id, name) => '<a href="' + esc(scCaseURL(id)) + '">' + esc(name || id) + '</a>';

function scenarioSelection(p) {
  const q = scText(p.q).trim(), code = q.replace(/^фтт[-\s]*/, '');
  return Object.entries(data.cases).filter(([id, c]) => {
    if (p.role && (!scMembers(c).includes(p.role) ||
      (p.who === 'main' && c.actor !== p.role) ||
      (p.who === 'other' && c.actor === p.role))) return false;
    if (p.stage && c.stage !== p.stage || p.component && !c.components.includes(p.component)) return false;
    if (p.req && !scRefs(c).includes(p.req)) return false;
    if (!q) return true;
    if (/^\d+(?:\.\d+)+$/.test(code)) return scRefs(c).includes(code) || Object.hasOwn(c.refs, code);
    const words = [id, c.name, c.stage, c.goal, c.result, c.outcome,
      ...scMembers(c).map(i => data.roles[i].name),
      ...c.components.map(i => data.components[i].name)];
    return words.some(val => scText(val).includes(q));
  });
}

function scSorted(p) {
  const getter = {
    code: ([id]) => id,
    name: ([, c]) => c.name,
    stage: ([, c]) => c.stage,
    actor: ([, c]) => data.roles[c.actor].name,
    participants: ([, c]) => scMembers(c).length - 1,
    components: ([, c]) => c.components.map(k => data.components[k].name).join(', '),
    reqs: ([, c]) => scRefs(c).length
  };
  const pick = Object.hasOwn(getter, p.sort) ? getter[p.sort] : getter.code;
  return scenarioSelection(p).sort((a, b) => {
    const delta = scCompare(String(pick(a)), String(pick(b)));
    return (p.dir === 'desc' ? -delta : delta) || scCompare(a[0], b[0]);
  });
}

function scCompactLinks(items, type) {
  const link = item => {
    if (type === 'role') return roleChip(item);
    if (type === 'component') return componentChip(item);
    return requirementChip(item);
  };
  if (!items.length) return '<span class="sc-dash" aria-label="Нет записей">—</span>';
  if (items.length === 1) return link(items[0]);
  const first = type === 'req' ? 'ФТТ-' + items[0] :
    type === 'role' ? data.roles[items[0]].name : data.components[items[0]].name;
  return '<details class="sc-inline-details"><summary>' + esc(first) + ' <span>+' + (items.length - 1) +
    '</span></summary><div class="sc-tags">' + items.map(link).join('') + '</div></details>';
}

function scSelect(key, title, choices, selected, all, disabled = false) {
  const choicesHTML = [['', all], ...choices].map(([value, name]) =>
    '<option value="' + esc(value) + '"' + ((selected || '') === value ? ' selected' : '') + '>' +
      esc(name) + '</option>').join('');
  return '<label>' + esc(title) + '<select data-sc-param="' + key + '"' +
    (disabled ? ' disabled' : '') + '>' + choicesHTML + '</select></label>';
}

function scFilterParams(p) {
  const out = {};
  for (const k of ['q', 'role', 'who', 'stage', 'component', 'req']) if (p[k]) out[k] = p[k];
  return out;
}

function scenarioFilters(p, mode) {
  const stages = scUnique(Object.values(data.cases).map(c => c.stage));
  const reqs = scUnique(Object.values(data.cases).flatMap(scRefs)).sort(scCompare);
  const scope = scFilterParams(p);
  const chooseUC = mode === 'sankey' ? scSelect('uc', 'Сценарий', scenarioSelection(p).map(([k, c]) => [k, k + ' · ' + c.name]), p.uc, 'Все сценарии выборки') : '';
  return '<div class="tools sc-filters">' +
    (mode === 'cases' ? searchBox(p.q || '', 'Код, название, роль или номер ФТТ') : chooseUC) +
    scSelect('role', 'Роль', scOptionList(data.roles), p.role, 'Все роли') +
    scSelect('who', 'Участие выбранной роли', [['main', 'Основной актор'], ['other', 'Другой участник']],
      p.who, 'Любое участие', !p.role) +
    scSelect('stage', 'Направление', stages.map(s => [s, s]), p.stage, 'Все направления') +
    scSelect('component', 'Компонент', scOptionList(data.components), p.component, 'Все компоненты') +
    scSelect('req', 'Требование ФТТ 5.9', reqs.map(i => [i, 'ФТТ-' + i]), p.req, 'Все пункты') +
    (mode === 'sankey' && p.q ? '<span class="sc-query">Поиск: ' + esc(p.q) + '</span>' : '') +
    (Object.keys(scope).length || p.uc ? chip(url(mode), 'Сбросить фильтры') : '') + '</div>';
}

function scHeading(p, key, label) {
  const active = (p.sort || 'code') === key;
  const dir = active && p.dir !== 'desc' ? 'desc' : 'asc';
  const hint = dir === 'asc' ? 'Сортировать по возрастанию' : 'Сортировать по убыванию';
  return '<th scope="col"' + (active ? ' aria-sort="' + (p.dir === 'desc' ? 'descending' : 'ascending') + '"' : '') +
    '><a href="' + esc(url('cases', {...p, sort:key, dir})) + '" title="' + hint + '">' + esc(label) +
    '<span aria-hidden="true">' + (active ? (p.dir === 'desc' ? ' ↓' : ' ↑') : ' ↕') + '</span></a></th>';
}

function scenarioTableView(p = {}) {
  const records = scSorted(p), total = Object.keys(data.cases).length;
  return head('Сценарии использования', 'Основной актор, участники, компоненты и пункты ФТТ для каждой операции.',
    chip(url('sankey', scFilterParams(p)), 'Диаграмма связей') + '<button type="button" data-sc-csv>Скачать CSV</button>') +
    scenarioFilters(p, 'cases') + '<p class="sc-count" aria-live="polite">Показано ' + records.length + ' из ' + total + '</p>' +
    (!records.length ? empty('По выбранным условиям сценариев нет.') :
    '<div class="sc-scroll" tabindex="0" role="region" aria-label="Таблица сценариев использования"><table class="sc-table"><thead><tr>' +
    [['code','Код'],['name','Сценарий'],['stage','Направление'],['actor','Основной актор'],['participants','Другие участники'],['components','Компоненты'],['reqs','Требования ФТТ 5.9']].map(([k,n])=>scHeading(p,k,n)).join('') +
    '</tr></thead><tbody>' + records.map(([id,c]) => '<tr><th scope="row">' + scCaseLink(id) + '</th><td class="sc-name">' + scCaseLink(id,c.name) +
    '</td><td>' + esc(c.stage) + '</td><td>' + roleChip(c.actor) + '</td><td>' +
    scCompactLinks(scMembers(c).filter(k=>k!==c.actor), 'role') + '</td><td>' + scCompactLinks(c.components, 'component') +
    '</td><td>' + scCompactLinks(scRefs(c), 'req') + '</td></tr>').join('') + '</tbody></table></div>');
}

function scDownload(p) {
  const header = ['Код','Направление','Сценарий','Основной актор','Другие участники','Компоненты','Цель','Результат',
    'Образ результата','Исходные пункты ФТТ 5.8','Соответствие ФТТ 5.8 → ФТТ 5.9'];
  const records = scSorted(p).map(([id,c]) => [id, c.stage, c.name, data.roles[c.actor].name,
    scMembers(c).filter(k => k !== c.actor).map(k => data.roles[k].name).join(', '),
    c.components.map(k => data.components[k].name).join(', '), c.goal, c.result, c.outcome, c.original,
    Object.entries(c.refs).map(([old,v]) => old+' → '+(typeof v==='string' ? v : v?.context ? 'поясняющий абзац' : 'требует сверки')).join('; ')]);
  const text = '\uFEFF' + [header, ...records].map(row => row.map(v => '"' + String(v ?? '').replace(/"/g,'""') + '"').join(';')).join('\r\n');
  const obj=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=obj;a.download='ЦМПОН_сценарии_ФТТ_5.9.csv';a.click();setTimeout(()=>URL.revokeObjectURL(obj),1000);
}

// Few cases per diagram keep individual requirement numbers legible without merging unlike requirements.
function scBatches(cases, focusReq) {
  const batches=[]; let current=[], ids=new Set();
  for(const entry of cases){
    const refs = focusReq ? [focusReq] : scRefs(entry[1]);
    const combined=new Set([...ids,...refs]);
    if(current.length && (current.length>=4 || combined.size>12)){
      batches.push(current);current=[];ids=new Set();
    }
    current.push(entry);for(const r of refs)ids.add(r);
  }
  if(current.length)batches.push(current);
  return batches;
}

function scWrap(text, max) {
  const parts=[];
  for(const word of String(text).split(/\s+/)){
    const last=parts[parts.length-1];
    if(last && last.length+1+word.length<=max)parts[parts.length-1]+=' '+word;
    else parts.push(word);
  }
  return parts;
}

function scDiagramModel(records, p) {
  const roles=new Map(), ucs=[], refs=new Map();
  const add=(map,id,name,caseIndex,share)=>{
    if(!map.has(id))map.set(id,{id,name,weight:0,indices:[]});
    const v=map.get(id);v.weight+=share;v.indices.push(caseIndex);
  };
  records.forEach(([id,c],i)=>{
    const members=p.role ? [p.role] : scMembers(c);
    const requirements=p.req ? [p.req] : scRefs(c);
    for(const k of members)add(roles,k,data.roles[k].name,i,1/members.length);
    for(const k of requirements)add(refs,k,'ФТТ-'+k,i,1/requirements.length);
    ucs.push({id,name:c.name,weight:1,c,members,requirements});
  });
  const avg=n=>n.indices.reduce((sum,x)=>sum+x,0)/n.indices.length;
  const ordered=m=>[...m.values()].sort((a,b)=>avg(a)-avg(b)||scCompare(a.name,b.name));
  return [ordered(roles),ucs,ordered(refs)];
}

function scDiagram(records, p){
  const [roles,ucs,refs]=scDiagramModel(records,p);
  const cols=[roles,ucs,refs], xs=[16,405,864], ws=[244,287,194], spacing=8, scale=34;
  let height=0;
  cols.forEach((nodes,col)=>{
    let sum=0;
    for(const n of nodes){
      n.lines=scWrap(n.name,col===0?27:col===1?32:22);
      n.h=Math.max(26,n.lines.length*15+(col===1?27:12),n.weight*scale+8);
      sum+=n.h;
    }
    height=Math.max(height,sum+Math.max(0,nodes.length-1)*spacing);
  });
  cols.forEach(nodes=>{
    const room=height-nodes.reduce((s,n)=>s+n.h,0);
    const gap=nodes.length>1 ? Math.min(42, room/(nodes.length-1)):0;
    let y=40+(room-gap*Math.max(0,nodes.length-1))/2;
    for(const n of nodes){n.y=y;n.out=n.in=y+(n.h-n.weight*scale)/2;y+=n.h+gap;}
  });
  const edges=[];
  function band(left,right,col,w,color,title,caseId,peerKey){
    const x1=xs[col]+ws[col], x2=xs[col+1], xm=(x1+x2)/2, y1=left.out, y2=right.in;
    left.out+=w;right.in+=w;
    const d='M '+x1+' '+y1+' C '+xm+' '+y1+' '+xm+' '+y2+' '+x2+' '+y2+
      ' v '+w+' C '+xm+' '+(y2+w)+' '+xm+' '+(y1+w)+' '+x1+' '+(y1+w)+' Z';
    edges.push('<path class="sc-band '+color+'" data-flow-uc="'+esc(caseId)+'" data-flow-peer="'+esc(peerKey)+'" d="'+d+'"><title>'+esc(title)+'</title></path>');
  }
  for(const u of ucs){
    for(const r of roles.filter(r=>u.members.includes(r.id))){
      const main=r.id===u.c.actor;
      band(r,u,0,scale/u.members.length,main?'main':'secondary',r.name+' · '+(main?'основной актор':'другой участник')+' · '+u.id,u.id,'r:'+r.id);
    }
    for(const r of refs.filter(r=>u.requirements.includes(r.id))){
      band(u,r,1,scale/u.requirements.length,'basis',u.id+' · '+r.name,u.id,'q:'+r.id);
    }
  }
  const skeleton=cols.map((nodes,col)=>nodes.map(n=>{
    const key=(col===0?'r:':col===1?'u:':'q:')+n.id, labelY=n.y+n.h/2-(n.lines.length-1)*7.5+(col===1?11:4);
    const dest=col===0?url('role',{id:n.id}):col===1?scCaseURL(n.id):url('requirement',{id:n.id});
    const hint=col===2 ? data.requirements[n.id]?.text||n.name : col===1?n.id+' · '+n.name:n.name;
    return '<a href="'+esc(dest)+'" class="sc-node sc-node-'+col+'" data-flow-node="'+esc(key)+'" tabindex="0" aria-label="'+esc(col===2?'Требование '+n.id:col===1?n.id+' '+n.name:'Роль '+n.name)+'"><title>'+esc(hint)+'</title>'+
      '<rect class="sc-box" x="'+xs[col]+'" y="'+n.y+'" width="'+ws[col]+'" height="'+n.h+'" rx="5"/>'+
      '<rect class="sc-accent" x="'+xs[col]+'" y="'+(n.y+4)+'" width="3" height="'+(n.h-8)+'" rx="1"/>'+
      (col===1?'<text class="sc-node-code" x="'+(xs[col]+12)+'" y="'+(labelY-16)+'">'+esc(n.id)+'</text>':'')+
      '<text class="sc-label" x="'+(xs[col]+12)+'" y="'+labelY+'">'+n.lines.map((s,i)=>'<tspan x="'+(xs[col]+12)+'" dy="'+(i?15:0)+'">'+esc(s)+'</tspan>').join('')+'</text></a>';
  }).join('')).join('');
  return '<div class="sc-diagram-scroll" tabindex="0" role="region" aria-label="Диаграмма связей, доступна горизонтальная прокрутка"><svg class="sc-diagram" role="group" aria-label="Связи участников, сценариев и требований" viewBox="0 0 1074 '+(height+56)+'">'+
    ['Роли','Сценарии','Требования ФТТ 5.9'].map((s,i)=>'<text class="sc-col-heading" x="'+xs[i]+'" y="22">'+s+'</text>').join('')+
    edges.join('')+skeleton+'</svg></div>';
}

function sankeyView(p={}){
  const all=scenarioSelection(p);
  const records=p.uc?all.filter(([k])=>k===p.uc):all;
  const batches=scBatches(records,p.req), pg=Math.min(batches.length,Math.max(1,parseInt(p.page,10)||1));
  const batch=batches[pg-1]||[], common=scFilterParams(p);
  const pageLink=(n,label)=>'<a class="btn" href="'+esc(url('sankey',{...common,page:n}))+'">'+esc(label)+'</a>';
  const badge=p.uc?chip(url('sankey',common),'Вся выборка'):'';
  const start=head('Диаграмма связей','Выберите роль, сценарий или требование. Нажатие на узел открывает его карточку.',
    chip(url('cases',common),'Таблица сценариев'))+scenarioFilters(p,'sankey');
  if(!batch.length)return start+empty('Для этой выборки связей нет.')+badge;
  const bar='<div class="sc-graph-bar"><span>'+
    (p.uc?esc(p.uc):esc(batch[0][0])+(batch.length>1?' – '+esc(batch.at(-1)[0]):''))+
    ' · сценариев в выборке: '+records.length+'</span><div class="sc-pagebar">'+badge+
    (batches.length>1?(pg>1?pageLink(pg-1,'← Назад'):'')+'<span>Группа '+pg+' из '+batches.length+'</span>'+(pg<batches.length?pageLink(pg+1,'Далее →'):''):'')+'</div></div>';
  const alternate='<details class="sc-alternate"><summary><span class="sc-to-table">Связи таблицей</span><span class="sc-to-chart">Вернуться к диаграмме</span></summary>'+
    '<div class="sc-scroll"><table class="sc-table sc-alt-table"><thead><tr><th>Сценарий</th><th>Основной актор</th><th>Другие участники</th><th>Пункты ФТТ 5.9</th></tr></thead><tbody>'+
    batch.map(([k,c])=>'<tr><th scope="row">'+scCaseLink(k,k+' · '+c.name)+'</th><td data-title="Основной актор">'+(p.role&&p.role!==c.actor?'—':roleChip(c.actor))+'</td><td data-title="Другие участники">'+
      scCompactLinks(scMembers(c).filter(r=>r!==c.actor&&(!p.role||p.role===r)),'role')+'</td><td data-title="Пункты ФТТ 5.9"><div class="sc-tags">'+
      (p.req?[p.req]:scRefs(c)).map(requirementChip).join('')+'</div></td></tr>').join('')+'</tbody></table></div></details>';
  return start+'<section class="sc-graph-panel">'+bar+alternate+'<div class="sc-graph-content">'+
    '<p class="sc-mobile-guide">Роли → Сценарии → Требования. Листайте диаграмму вправо.</p>'+
    scDiagram(batch,p)+'<div class="sc-graph-legend"><span><i class="main"></i>Основной актор</span><span><i class="secondary"></i>Другой участник</span><span><i class="basis"></i>Пункт ФТТ</span></div>'+
    '<p class="sc-graph-note">Каждому сценарию соответствует одна единица. Её ширина поровну распределена между показанными участниками слева и требованиями справа. Полномочия участников указаны в матрице.</p></div></section>';
}

document.addEventListener('change',e=>{
  const key=e.target.dataset.scParam;if(!key)return;
  const {page,p}=route(),next={...p,[key]:e.target.value};
  delete next.page;
  if(key!=='uc')delete next.uc;
  if(key==='role' && !next.role)delete next.who;
  navigate(url(page,next),true);
  app.querySelector('[data-sc-param="'+CSS.escape(key)+'"]')?.focus({preventScroll:true});
});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-sc-csv]'))scDownload(route().p);
});

function scHighlight(svg,key){
  const edges=svg.querySelectorAll('[data-flow-uc]'),nodes=svg.querySelectorAll('[data-flow-node]');
  if(!key){for(const x of [...edges,...nodes])x.classList.remove('sc-dim');return;}
  const ucKey=key.startsWith('u:'), connected=new Set();
  for(const edge of edges)if(ucKey?'u:'+edge.dataset.flowUc===key:edge.dataset.flowPeer===key)connected.add(edge.dataset.flowUc);
  const lit=new Set([key]);
  for(const edge of edges){
    const visible=connected.has(edge.dataset.flowUc);
    edge.classList.toggle('sc-dim',!visible);
    if(visible){lit.add('u:'+edge.dataset.flowUc);lit.add(edge.dataset.flowPeer);}
  }
  for(const n of nodes)n.classList.toggle('sc-dim',!lit.has(n.dataset.flowNode));
}
for(const ev of ['pointerover','focusin','pointerout','focusout']){
  document.addEventListener(ev,e=>{
    const node=e.target.closest?.('[data-flow-node]');if(!node)return;
    const svg=node.closest('svg');
    const active=ev==='pointerout'||ev==='focusout'?e.relatedTarget?.closest?.('[data-flow-node]'):node;
    scHighlight(svg,active?.dataset.flowNode);
  });
}
