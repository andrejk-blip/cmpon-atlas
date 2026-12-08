(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined && value !== null) node.textContent = value;
    return node;
  };
  const button = (label, cls, action) => {
    const b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  };
  const types = {
    group: ['Ветвь', 'Ветви', '#6576b2'], uc: ['Сценарий', 'Сценарии', '#4661ab'],
    ftt: ['ФТТ 5.9', 'ФТТ 5.9', '#33745c'], scheme: ['Схема To-Be', 'Схемы To-Be', '#087d86'],
    catalog: ['Каталог To-Be', 'Каталог To-Be', '#3667a4'], actor: ['Актор', 'Акторы', '#99532e'],
    outcome: ['Образ результата', 'ОР', '#926092'], legacy: ['ФТТ 57.1', 'ФТТ 57.1', '#65734b'],
    asis: ['As-Is', 'As-Is', '#885979'], source: ['Источник', 'Источники', '#716251']
  };
  const kinds = {hierarchy:'Входит в иерархию', ftt:'Связь с ФТТ 5.9', scheme:'Операция на схеме To-Be', catalog:'Процесс каталога To-Be', actor:'Участие актора', outcome:'Образ результата', legacy:'Преемственность с ФТТ 57.1', asis:'Соответствие As-Is', source:'Исходный сценарий'};
  const typeInfo = type => types[type] || [type, type, '#667487'];
  const ord = new Intl.Collator('ru', {numeric:true, sensitivity:'base'});
  const fmt = new Intl.NumberFormat('ru');
  const normal = value => String(value || '').toLocaleLowerCase('ru').replaceAll('ё','е').replace(/[‐‑–—]/g,'-');
  let nodes, edges, index, adj, children, parents, roots, allTypes, selected, activeType, page, chosen, mode, queryLimit, activeResult, familyRows, graphData, scenarios;
  const branchCache = new Map(), pageSize = 7;

  function typePill(type) {
    const wrapper = el('span','type-pill');
    wrapper.style.setProperty('--tone',typeInfo(type)[2]);
    wrapper.append(el('span','dot'),document.createTextNode(typeInfo(type)[0]));
    return wrapper;
  }
  function code(node) { return node.code || (node.id.includes(':')?'':node.id); }
  function summary(node) { return node.title || code(node); }
  function shortLabel(node) { return node.code ? code(node) : summary(node); }
  function kindName(edge) { return edge.evidence || kinds[edge.kind] || edge.kind || 'Связь'; }
  function isHierarchy(e) {return e.kind === 'hierarchy';}
  function ordered(a,b) {return ord.compare(code(a),code(b)) || ord.compare(summary(a),summary(b));}
  function urlFor(node) {
    if (!node.url) return null;
    try {
      const url = new URL(node.url,location.href);
      return ['https:','http:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }
  function indexData(data) {
    graphData=data;
    nodes = data.nodes;
    scenarios=nodes.filter(n=>n.type==='uc').sort(ordered);
    edges = data.edges;
    index = new Map(nodes.map(n => [n.id,n]));
    if(index.size !== nodes.length) throw Error('Повторяются коды узлов.');
    adj = new Map(); children = new Map(); parents = new Map();
    for(const n of nodes){adj.set(n.id,[]);children.set(n.id,[]);parents.set(n.id,[]);}
    for(const [i,e] of edges.entries()){
      if(!index.has(e.from) || !index.has(e.to)) throw Error('В матрице есть связь без узла.');
      adj.get(e.from).push(i); if(e.from!==e.to) adj.get(e.to).push(i);
      if(isHierarchy(e)){children.get(e.from).push(e.to);parents.get(e.to).push(e.from);}
    }
    const groupNodes = nodes.filter(n=>n.type==='group');
    roots = groupNodes.filter(n=>parents.get(n.id).length===0).sort(ordered);
    if(roots.length===1 && children.get(roots[0].id).filter(id=>index.get(id).type==='group').length>1)
      roots=children.get(roots[0].id).map(id=>index.get(id)).sort(ordered);
    if(!roots.length) roots=nodes.filter(n=>n.type==='uc' && parents.get(n.id).length===0).sort(ordered);
    allTypes = Object.keys(types).filter(t=>nodes.some(n=>n.type===t));
    for(const item of nodes) if(!allTypes.includes(item.type)) allTypes.push(item.type);
  }
  function branch(id) {
    if(branchCache.has(id)) return branchCache.get(id);
    const members = new Set([id]), stack=[id], rels=new Set(), targets = new Map();
    while(stack.length){for(const sub of children.get(stack.pop())) if(!members.has(sub)){members.add(sub);stack.push(sub);}}
    for(const member of members){
      for(const i of adj.get(member)){
        const e=edges[i], peer=index.get(e.from===member?e.to:e.from);
        if(isHierarchy(e) && !members.has(peer.id)) continue;
        rels.add(i);
        if(isHierarchy(e)) {
          const child=index.get(e.to);
          if(child.id!==id){if(!targets.has(child.type)) targets.set(child.type,new Set());targets.get(child.type).add(child.id);}
        } else {
          if(members.has(peer.id)) continue;
          if(!targets.has(peer.type)) targets.set(peer.type,new Set());
          targets.get(peer.type).add(peer.id);
        }
      }
    }
    const out={members,rels,targets};branchCache.set(id,out);return out;
  }
  function buildOverview(){
    const choices=allTypes.filter(t=>t!=='group');
    const table=el('table','matrix'), head=el('thead'), hr=el('tr');
    const first=el('th','', 'Ветвь сценариев');first.scope='col';hr.append(first);
    for(const t of choices){const h=el('th','',typeInfo(t)[1]);h.scope='col';hr.append(h);}
    head.append(hr);table.append(head);
    const tbody=el('tbody');
    for(const root of roots){
      const tr=el('tr'), th=el('th');th.scope='row';
      const open=button('','branch-btn',()=>route(root.id));
      if(code(root) && code(root)!==summary(root))open.append(el('span','',code(root)));open.append(document.createTextNode(summary(root)));th.append(open);tr.append(th);
      const b=branch(root.id);
      for(const t of choices){
        const td=el('td'), count=b.targets.get(t)?.size || 0;
        if(!count) td.append(el('span','zero','—'));
        else {
          const heat=button(fmt.format(count),'heat',()=>route(root.id,t));
          heat.style.backgroundColor=typeInfo(t)[2]+(count<=2?'1c':count<=8?'2b':count<=20?'38':'48');
          heat.setAttribute('aria-label',summary(root)+', '+typeInfo(t)[1]+', '+count);td.append(heat);
        }
        tr.append(td);
      }
      tbody.append(tr);
    }
    table.append(tbody);byId('matrix').replaceChildren(table);
  }
  function route(id,type='',view=''){
    const hash=id?'node='+encodeURIComponent(id)+(type?'&type='+encodeURIComponent(type):'')+(view?'&view='+encodeURIComponent(view):''):'';
    if(location.hash.slice(1)===hash){readRoute();return;}
    location.hash=hash;
  }
  function readRoute(){
    const p=new URLSearchParams(location.hash.slice(1)), id=p.get('node'), t=p.get('type') || '';
    byId('trace-query').value='';byId('hits').hidden=true;
    const desired=p.get('view');
    mode=id && index.get(id)?.type==='uc' && ['uml','card'].includes(desired) ? desired : id?'graph':'overview';
    if(mode==='graph' && !index.has(id)){
      byId('notice').textContent='Узел по этой ссылке не найден. Выберите ветвь в матрице.';
      byId('notice').hidden=false;mode='overview';
    } else byId('notice').hidden=true;
    byId('overview').hidden=mode!=='overview';byId('focus').hidden=mode!=='graph';
    byId('uml').hidden=mode!=='uml';byId('case-card').hidden=mode!=='card';
    byId('scenario-choice').hidden=!['card','uml'].includes(mode);
    if(id && index.has(id))selected=id;
    for(const v of ['uml','card']){
      const b=byId('mode-'+v);b.setAttribute('aria-pressed',String(mode===v));
      b.disabled=mode!=='overview' && index.get(id)?.type!=='uc';
      b.title=b.disabled?'Доступно для сценариев использования':'';
    }
    if(['card','uml'].includes(mode)){
      byId('scenario-picker').value=id;
      if(mode==='uml')window.AKUml.render(byId('uml'),index.get(id),graphData);
      if(mode==='card')window.AKCaseCard.render(byId('case-card'),index.get(id),graphData);
    }
    byId('mode-over').setAttribute('aria-pressed',String(mode==='overview'));
    byId('mode-graph').setAttribute('aria-pressed',String(mode==='graph'));
    if(mode==='graph'){selected=id;activeType=allTypes.includes(t)?t:'';page=0;chosen=null;renderFocus();}
  }
  function relationsFor(node){
    const rows=[];
    if(node.type!=='group' || !activeType){
      for(const i of adj.get(node.id)){
        const e=edges[i], peer=index.get(e.from===node.id?e.to:e.from);
        rows.push({i,peer,via:null});
      }
    } else {
      const b=branch(node.id);
      for(const i of b.rels){
        const e=edges[i];
        if(isHierarchy(e)){
          const peer=index.get(e.to);
          if(peer.id!==node.id) rows.push({i,peer,via:e.from===node.id?null:index.get(e.from)});
        } else {
          const fromIn=b.members.has(e.from);
          const peer=index.get(fromIn?e.to:e.from);
          const via=index.get(fromIn?e.from:e.to);
          rows.push({i,peer,via:via.id===node.id?null:via});
        }
      }
    }
    return rows.sort((a,b)=>allTypes.indexOf(a.peer.type)-allTypes.indexOf(b.peer.type) || ordered(a.peer,b.peer) || ord.compare(a.via?.code||'',b.via?.code||''));
  }
  function familyButton(label,t,count){
    const b=button('','',()=>route(selected,t));b.setAttribute('aria-pressed',String(activeType===t));
    if(t){const dot=el('span','dot');dot.style.setProperty('--tone',typeInfo(t)[2]);b.append(dot);}
    b.append(document.createTextNode(label),el('span','',fmt.format(count)));return b;
  }
  function showFamilies(node) {
    const counts=new Map();
    if(node.type==='group'){
      for(const [type,items] of branch(node.id).targets) counts.set(type,items.size);
    }else{
      for(const i of adj.get(node.id)){const e=edges[i], peer=index.get(e.from===node.id?e.to:e.from);counts.set(peer.type,(counts.get(peer.type)||0)+1);}
    }
    const panel=byId('families');panel.replaceChildren(familyButton(node.type==='group'?'Прямые связи':'Все связи','',adj.get(node.id).length));
    for(const t of allTypes){if(counts.has(t))panel.append(familyButton(typeInfo(t)[1],t,counts.get(t)));}
  }
  function ancestry(node){
    const chain=[], visited=new Set([node.id]);let id=node.id;
    while(parents.get(id)?.length){
      id=parents.get(id)[0];if(visited.has(id))break;visited.add(id);chain.unshift(index.get(id));
    }
    return chain;
  }
  function renderFocus() {
    const n=index.get(selected), heading=byId('focus-head'), crumb=byId('breadcrumbs');
    crumb.replaceChildren(button('Вся матрица','',()=>route('')));
    for(const a of ancestry(n)){crumb.append(el('span','','›'),button(shortLabel(a),'',()=>route(a.id)));}
    const cap=el('div','node-line');cap.append(typePill(n.type),el('span','code',code(n)));
    heading.replaceChildren(cap,el('h2','focus-heading',summary(n)));
    if(n.detail && n.detail!==n.title)heading.append(el('p','',n.detail));
    const url=urlFor(n);if(url){const a=el('a','origin-link',n.type==='ftt'?'Открыть в реестре ФТТ 5.9':'Открыть источник');a.href=url;const actions=el('div','focus-actions');actions.append(a);heading.append(actions);}
    showFamilies(n);
    let rels=relationsFor(n);
    if(activeType)rels=rels.filter(r=>r.peer.type===activeType);
    familyRows=rels;
    const kindsHere=[...new Set(rels.map(r=>kindName(edges[r.i])))].sort(ord.compare);
    const select=byId('trace-kind');select.replaceChildren();
    const any=el('option','','Все виды');any.value='';select.append(any);
    for(const k of kindsHere){const o=el('option','',k);o.value=k;select.append(o);}
    byId('kind-bar').hidden=kindsHere.length<2;
    activeResult=rels;showGraph();
  }
  function showGraph(){
    const n=index.get(selected), rels=activeResult;
    const dia=byId('diagram'), nav=byId('paging');dia.replaceChildren();nav.replaceChildren();byId('evidence').hidden=true;
    if(!rels.length){dia.append(el('p','empty-focus','Для выбранного объекта в этой категории нет связей.'));return;}
    const anchor=el('div','node-anchor'), line=el('div','node-line');
    line.append(typePill(n.type),el('span','code',code(n)));anchor.append(line,el('b','',summary(n)));
    if(n.type==='group' && activeType) anchor.append(el('small','','Включая вложенные сценарии'));
    const stack=el('div','neighbor-stack');
    for(const r of rels.slice(page*pageSize,(page+1)*pageSize)){
      const peer=r.peer, e=edges[r.i];
      const b=button('','neighbor',()=>{
        chosen=r.i;
        for(const v of stack.children)v.setAttribute('aria-pressed',String(v.dataset.edge===String(r.i)));
        showEvidence(r);
        requestAnimationFrame(drawPaths);
      });
      b.dataset.edge=r.i;b.setAttribute('aria-pressed',String(r.i===chosen));b.style.setProperty('--tone',typeInfo(peer.type)[2]);
      const row=el('div','node-line');row.append(typePill(peer.type),el('span','code',code(peer)));
      b.append(row,el('span','neighbor-title',summary(peer)),el('div','neighbor-hint',r.via?'Через '+shortLabel(r.via)+' · '+kindName(e):kindName(e)));
      stack.append(b);
    }
    dia.append(anchor,stack);requestAnimationFrame(drawPaths);
    if(rels.length>pageSize){const p=el('div','pager');
      const prev=button('Назад','',()=>{page--;chosen=null;showGraph();}),next=button('Далее','',()=>{page++;chosen=null;showGraph();});
      prev.disabled=page===0;next.disabled=(page+1)*pageSize>=rels.length;
      p.append(prev,el('span','',fmt.format(page*pageSize+1)+'–'+fmt.format(Math.min((page+1)*pageSize,rels.length))+' из '+fmt.format(rels.length)),next);nav.append(p);
    }
    const current=rels.find(r=>r.i===chosen);if(current)showEvidence(current);
  }
  const ns='http://www.w3.org/2000/svg';
  function drawPaths(){
    const diagram=byId('diagram'), anchor=diagram.querySelector('.node-anchor');
    if(!anchor || byId('focus').hidden)return;
    const rect=diagram.getBoundingClientRect(), left=anchor.getBoundingClientRect();
    let svg=diagram.querySelector('svg');
    if(!svg){svg=document.createElementNS(ns,'svg');svg.setAttribute('aria-hidden','true');diagram.prepend(svg);}
    svg.replaceChildren();svg.setAttribute('width',String(rect.width));svg.setAttribute('height',String(rect.height));
    const startX=left.right-rect.left,startY=left.top+left.height/2-rect.top;
    for(const b of diagram.querySelectorAll('.neighbor')){
      const r=b.getBoundingClientRect(), x=r.left-rect.left, y=r.top+r.height/2-rect.top, mid=(x+startX)/2;
      const path=document.createElementNS(ns,'path');path.setAttribute('d','M'+startX+' '+startY+' C'+mid+' '+startY+' '+mid+' '+y+' '+x+' '+y);
      path.setAttribute('fill','none');path.setAttribute('stroke',Number(b.dataset.edge)===chosen?'#273f76':'#8c9fb8');path.setAttribute('stroke-width',Number(b.dataset.edge)===chosen?'2.9':'1.4');svg.append(path);
    }
  }
  function showEvidence(r){
    const e=edges[r.i], region=byId('evidence');
    region.hidden=false;region.replaceChildren(el('h2','','Выбранная связь'));
    const path=el('div','evidence-path'), from=index.get(e.from), to=index.get(e.to);
    for(const [i,n] of [from,to].entries()){
      if(i)path.append(el('span','relation-kind',kindName(e)));
      const b=button(shortLabel(n),'',()=>route(n.id));b.title=summary(n);path.append(b);
    }
    region.append(path,el('p','',summary(r.peer)));
    if(e.note)region.append(el('p','relation-kind',e.note));
    const open=button('Перейти к объекту '+shortLabel(r.peer),'text-action',()=>route(r.peer.id));region.append(open);
    const url=urlFor(r.peer);if(url){const a=el('a','origin-link','Открыть источник');a.href=url;region.append(a);}
    if(!region.matches(':focus-within')) region.scrollIntoView({block:'nearest'});
  }
  function search(){
    const query=normal(byId('trace-query').value).trim(), hits=byId('hits');hits.hidden=!query;
    if(!query)return;
    const words=query.split(/\s+/);
    const results=nodes.map(n=>({n,a:normal(code(n)),b:normal(summary(n)),c:normal([n.id,n.oldCode,n.uc,n.actor].filter(Boolean).join(' ')),d:normal(n.detail)}))
      .filter(x=>words.every(w=>(x.a+' '+x.b+' '+x.c+' '+x.d).includes(w)))
      .sort((a,b)=>rank(a)-rank(b)||ordered(a.n,b.n));
    function rank(x){
      if(x.n.type==='uc' && [x.n.id,x.n.oldCode,x.n.uc,x.n.code].some(v=>normal(v)===query))return -1;
      return x.a===query||x.c===query?0:x.a.startsWith(query)?1:x.b.startsWith(query)?2:3;
    }
    hits.replaceChildren(el('h2','',results.length?'Найдено объектов: '+fmt.format(results.length):'Совпадений нет'));
    for(const {n} of results.slice(0,queryLimit)){
      const b=button('','result-row',()=>route(n.id,'',n.type==='uc' && ['uml','card'].includes(mode)?mode:''));b.append(el('span','code',[code(n),n.uc].filter(Boolean).join(' · ')),el('span','',summary(n)),el('span','result-type',typeInfo(n.type)[0]));hits.append(b);
    }
    if(results.length>queryLimit) hits.append(button('Показать ещё','text-action hit-more',()=>{queryLimit+=25;search();}));
  }
  async function loadData(){
    const r=await fetch('trace-data-39f28ff8215f.json.gz');if(!r.ok)throw Error('Не удалось загрузить матрицу.');
    const bytes=new Uint8Array(await r.arrayBuffer());
    if(bytes[0]!==31 || bytes[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));
    if('DecompressionStream' in window){
      const inflated=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(inflated).json();
    }
    if(!window.pako){
      await new Promise((resolve,reject)=>{
        const dep=el('script');dep.src='./vendor/pako_inflate.min.js';dep.onload=resolve;dep.onerror=()=>reject(Error('Не удалось прочитать данные матрицы.'));document.head.append(dep);
      });
    }
    return JSON.parse(new TextDecoder().decode(window.pako.ungzip(bytes)));
  }
  async function init(){
    try{
      const data=window.TRACE_INLINE_DATA || await loadData();
      indexData(data);
      const count=nodes.filter(n=>n.type==='uc').length;
      byId('subtitle').textContent='Сценарии использования: '+fmt.format(count)+' · Связи в матрице: '+fmt.format(edges.length);
      byId('trace-kind').addEventListener('change',()=>{
        const k=byId('trace-kind').value;
        activeResult=k?familyRows.filter(r=>kindName(edges[r.i])===k):familyRows;
        page=0;chosen=null;showGraph();
      });
      for(const n of scenarios){const o=el('option','',code(n)+' · '+summary(n)+(n.uc?' ('+n.uc+')':''));o.value=n.id;byId('scenario-picker').append(o);}
      byId('scenario-picker').addEventListener('change',()=>route(byId('scenario-picker').value,'',mode));
      for(const v of ['uml','card']){
        byId('mode-'+v).addEventListener('click',()=>route(index.get(selected)?.type==='uc'?selected:scenarios[0]?.id,'',v));
      }
      byId('mode-over').addEventListener('click',()=>route(''));
      byId('mode-graph').addEventListener('click',()=>route(selected || roots[0]?.id || nodes[0]?.id));
      byId('trace-query').addEventListener('input',()=>{queryLimit=12;search();});
      byId('trace-query').addEventListener('keydown',e=>{if(e.key==='Escape'){byId('trace-query').value='';search();}});
      window.addEventListener('hashchange',readRoute);
      if('ResizeObserver' in window) new ResizeObserver(drawPaths).observe(byId('diagram'));else window.addEventListener('resize',drawPaths);
      buildOverview();byId('trace-app').hidden=false;readRoute();
    }catch(error){byId('notice').textContent='Не удалось открыть матрицу. '+error.message;}
  }
  init();
})();
