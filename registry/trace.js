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
    group: ['Направление', 'Направления', '#6576b2'], uc: ['Цель', 'Цели', '#4661ab'], step: ['Шаг', 'Шаги', '#4b7493'], reuse:['Повторно используемая цель','Общие цели','#886797'],
    ftt: ['ФТТ 5.9', 'ФТТ 5.9', '#33745c'], scheme: ['Схема To-Be', 'Схемы To-Be', '#087d86'],
    catalog: ['Каталог To-Be', 'Каталог To-Be', '#3667a4'], actor: ['Актор', 'Акторы', '#99532e'],
    outcome: ['Образ результата', 'ОР', '#926092'], legacy: ['ФТТ 57.1', 'ФТТ 57.1', '#65734b'],
    asis: ['As-Is', 'As-Is', '#885979'], source: ['Источник', 'Источники', '#716251']
  };
  const kinds = {hierarchy:'Входит в иерархию', step:'Шаг сценария', reuse:'Повторно используемая цель', ftt:'Связь с ФТТ 5.9', scheme:'Операция на схеме To-Be', catalog:'Процесс каталога To-Be', actor:'Участие актора', outcome:'Образ результата', legacy:'Преемственность с ФТТ 57.1', asis:'Соответствие As-Is', source:'Исходный сценарий'};
  const typeInfo = type => types[type] || [type, type, '#667487'];
  const ord = new Intl.Collator('ru', {numeric:true, sensitivity:'base'});
  const fmt = new Intl.NumberFormat('ru');
  const normal = value => String(value || '').toLocaleLowerCase('ru').replaceAll('ё','е').replaceAll('cmpon','цмпон').replace(/[‐‑–—]/g,'-');
  let nodes, edges, index, adj, children, parents, roots, allTypes, selected, activeType, page, chosen, mode, queryLimit, activeResult, familyRows, graphData, scenarios, topGoals, scope, aliases, aliasWords, facets, redirects;
  const branchCache = new Map(), openRows=new Set(), pageSize = 7;

  function typePill(type) {
    const wrapper = el('span','type-pill');
    wrapper.style.setProperty('--tone',typeInfo(type)[2]);
    wrapper.append(el('span','dot'),document.createTextNode(typeInfo(type)[0]));
    return wrapper;
  }
  function code(node) { return node.code || (node.id.includes(':')?'':node.id); }
  function summary(node) { return node.title || code(node); }
  function shortLabel(node) { return node.code ? code(node) : summary(node); }
  function kindName(edge) {
    if(edge.kind==='hierarchy' && index.get(edge.from)?.type==='step' && index.get(edge.to)?.type==='step')return 'Детализация в исходном перечне';
    return edge.evidence || kinds[edge.kind] || edge.kind || 'Связь';
  }
  function sourceCode(n) {return typeof n.uc==='string' && !n.uc.includes(',') ? n.uc : '';}
  function isHierarchy(e) {
    const from=index.get(e.from)?.type,to=index.get(e.to)?.type;
    return (e.kind==='hierarchy' && ['uc','group'].includes(from) && to==='uc') || (from==='uc' && to==='step');
  }
  function scopeLabel(value) {
    return {own:'Собственные шаги',inherited:'Через вложенные цели',mixed:'Собственные и вложенные шаги'}[value] || '';
  }
  function canExpand(node) {return ['group','uc'].includes(node.type) && (children.get(node.id).length>0 || (adj.get(node.id)||[]).some(i=>edges[i].kind==='reuse' && edges[i].from===node.id));}
  function owningGoal(id) {
    let candidate=index.get(id);
    const visited=new Set();
    while(candidate && !visited.has(candidate.id)){
      if(candidate.type==='uc')return candidate;
      visited.add(candidate.id);
      const next=parents.get(candidate.id)?.find(v=>index.get(v)?.type==='uc');
      candidate=index.get(next);
    }
    return null;
  }
  function ordered(a,b) {return ord.compare(code(a),code(b)) || ord.compare(summary(a),summary(b));}
  function urlFor(node) {
    if (!node.url && !node.sourceUrl) return null;
    try {
      const url = new URL(node.url || node.sourceUrl,location.href);
      return ['https:','http:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }
  function indexData(data) {
    graphData=data;
    redirects=new Map(Object.entries(data.redirects||{}).map(([id,obj])=>[normal(id),{...obj,original:id}]));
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
    branchCache.clear();
    for(const n of scenarios){
      for(const row of n.steps || []){
        const id=typeof row==='string'?row:row.id;
        if(!index.has(id) || children.get(n.id).includes(id))continue;
        children.get(n.id).push(id);parents.get(id).push(n.id);
      }
    }
    roots=nodes.filter(n=>n.type==='group' && !(parents.get(n.id)||[]).some(id=>index.get(id)?.type==='group')).sort(ordered);
    topGoals=scenarios.filter(n=>!(parents.get(n.id)||[]).some(id=>index.get(id)?.type==='uc'));
    scope='goal';
    indexAliases(data);
    allTypes = Object.keys(types).filter(t=>nodes.some(n=>n.type===t));
    for(const item of nodes) if(!allTypes.includes(item.type)) allTypes.push(item.type);
    facets=allTypes.slice();if(edges.some(e=>e.kind==='reuse'))facets.splice(Math.max(0,facets.indexOf('uc')+1),0,'reuse');
  }
  function indexAliases(data){
    aliases=new Map();aliasWords=new Map(scenarios.map(n=>[n.id,new Set()]));
    const add=(alias,owner,step,first=false)=>{
      if(typeof alias!=='string' || !alias.trim() || !owner || owner.type!=='uc')return;
      const key=normal(alias.trim());
      aliasWords.get(owner.id).add(alias);
      const list=aliases.get(key)||[];
      const same=list.find(x=>x.owner.id===owner.id);
      if(same){if(step && !same.step)same.step=step;if(first){list.splice(list.indexOf(same),1);list.unshift(same);}}
      else {const v={owner,step};if(first)list.unshift(v);else list.push(v);}
      aliases.set(key,list);
    };
    for(const n of scenarios){
      const ids=[...(n.aliases||[]),n.oldCode,sourceCode(n),...(n.sourceCodes||[])];
      ids.forEach(raw=>add(raw,n,null));
      for(const row of n.steps||[]){
        const step=index.get(typeof row==='string'?row:row.id);
        if(!step)continue;
        const keys=[step.oldCode,step.uc,step.code,...(step.aliases||[]),typeof row==='string'?'':row.oldCode];
        if(step.id.startsWith('step:'))keys.push(step.id.slice(5));
        keys.forEach(raw=>add(raw,n,step));
      }
    }
    for(const [name,value] of Object.entries(data.aliases||{})){
      const arr=Array.isArray(value)?value:[value];
      for(const row of arr.slice().reverse()){
        const id=typeof row==='string'?row:row?.target || row?.owner || row?.id;
        const peer=index.get(id), owner=owningGoal(id);
        const step=typeof row==='object' && row?index.get(row.step):null;
        add(name,owner,step || (peer?.type==='step'?peer:null),true);
      }
    }
  }
  function aliasNotice(was,matches){
    const panel=byId('alias-note');panel.replaceChildren();panel.hidden=!matches?.length;
    if(panel.hidden)return;
    const {owner,step}=matches[0];
    panel.append(el('b','',was),document.createTextNode('Прежняя запись входит в сценарий '+code(owner)+' «'+summary(owner)+'». '));
    if(step){const a=el('a','','Трассировка шага «'+summary(step)+'»');a.href='#node='+encodeURIComponent(step.id);panel.append(a);}
    if(matches.length>1){
      const row=el('div','alias-links','Другие сценарии по этому исходнику: ');
      for(const v of matches.slice(1)){const a=el('a','',code(v.owner)+' · '+summary(v.owner));a.href='#node='+encodeURIComponent(v.owner.id)+'&view=card';row.append(a);}
      panel.append(row);
    }
  }
  function branch(id) {
    if(branchCache.has(id)) return branchCache.get(id);
    const members = new Set([id]), stack=[id], rels=new Set(), targets = new Map();
    while(stack.length){for(const sub of children.get(stack.pop())) if(!members.has(sub)){members.add(sub);stack.push(sub);}}
    for(const member of members){
      for(const i of adj.get(member)){
        const e=edges[i], peer=index.get(e.from===member?e.to:e.from);
        if(isHierarchy(e) && !members.has(peer.id)) continue;
        if(e.kind==='reuse'){
          if(e.from===member){
            rels.add(i);if(!targets.has('reuse'))targets.set('reuse',new Set());targets.get('reuse').add(e.to);
          }
          continue;
        }
        if(!isHierarchy(e) && (members.has(peer.id) || ['uc','step'].includes(peer.type)))continue;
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
  function buildOverview(focusToggle=''){
    const scopeTools=byId('view-scope');scopeTools.replaceChildren();
    for(const [id,title] of [['goal','По целям'],['component','По направлениям']]){
      if(id==='component' && !roots.length)continue;
      const b=button(title,'',()=>{scope=id;buildOverview();});b.setAttribute('aria-pressed',String(scope===id));scopeTools.append(b);
    }
    const items=[];
    const gather=(node,depth,ancestors)=>{
      if(ancestors.has(node.id))return;
      const sub=(children.get(node.id)||[]).map(id=>index.get(id)).filter(n=>n.type==='uc' || n.type==='group').sort(ordered);
      items.push({node,depth,sub});
      if(!openRows.has(scope+'|'+node.id))return;
      const seen=new Set(ancestors);seen.add(node.id);
      for(const n of sub)gather(n,depth+1,seen);
    };
    (scope==='goal'?topGoals:roots).forEach(n=>gather(n,0,new Set()));
    let restoreFocus=null;
    const choices=facets.filter(t=>t!=='group');
    const table=el('table','matrix'), head=el('thead'), hr=el('tr');
    const first=el('th','',scope==='goal'?'Самостоятельная цель':'Направление');first.scope='col';hr.append(first);
    for(const t of choices){const h=el('th','',t==='uc' && scope==='goal'?'Вложенные цели':t==='step'?'Шаги ветви':typeInfo(t)[1]);h.scope='col';hr.append(h);}
    head.append(hr);table.append(head);
    const tbody=el('tbody');
    for(const {node:root,depth,sub} of items){
      const tr=el('tr'), th=el('th');th.scope='row';
      const open=button('','branch-btn',()=>route(root.id,'',root.type==='uc'?'card':''));
      if(code(root) && code(root)!==summary(root))open.append(el('span','',code(root)));open.append(document.createTextNode(summary(root)));
      const rowHead=el('div','tree-row-head');rowHead.style.setProperty('--level',depth);
      if(sub.length){
        const rowKey=scope+'|'+root.id,isOpen=openRows.has(rowKey);
        const toggle=button(isOpen?'−':'+','tree-toggle',()=>{
          if(isOpen)openRows.delete(rowKey);else openRows.add(rowKey);buildOverview(rowKey);
        });toggle.setAttribute('aria-expanded',String(isOpen));toggle.setAttribute('aria-label',(isOpen?'Свернуть':'Раскрыть')+' вложенные цели: '+summary(root));
        rowHead.append(toggle);if(rowKey===focusToggle)restoreFocus=toggle;
      }else rowHead.append(el('span','tree-spacer'));
      rowHead.append(open);th.append(rowHead);tr.append(th);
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
    table.append(tbody);byId('matrix').replaceChildren(table);if(restoreFocus)restoreFocus.focus();
  }
  function route(id,type='',view=''){
    const hash=id?'node='+encodeURIComponent(id)+(type?'&type='+encodeURIComponent(type):'')+(view?'&view='+encodeURIComponent(view):''):'';
    if(location.hash.slice(1)===hash){readRoute();return;}
    location.hash=hash;
  }
  function redirectTargets(record){
    if(!record)return [];
    return (record.targets||[]).map(t=>({node:index.get(typeof t==='string'?t:t.id),reason:typeof t==='string'?'':t.reason})).filter(t=>t.node?.type==='uc');
  }
  function showChoices(panel,record,choices,desired){
    panel.replaceChildren(el('h2','',record.title || 'Прежний сценарий'));
    panel.append(el('p','',choices.length?'Содержание прежней карточки распределено между следующими сценариями. Выберите нужный результат.':'Для этой записи доступна общая проверка процессов.'));
    const list=el('ul'),view=['uml','card'].includes(desired)?'&view='+desired:'';
    for(const {node,reason} of choices){
      const li=el('li'),a=el('a','',code(node)+' · '+summary(node));a.href='#node='+encodeURIComponent(node.id)+view;li.append(a);
      if(reason || node.result)li.append(el('small','',reason || node.result));
      list.append(li);
    }
    if(choices.length)panel.append(list);
    const link=el('a','origin-link',choices.length?'Проверить связанные операции':'Открыть проверку процессов');
    link.href=choices.length?'#coverage&goal='+encodeURIComponent(record.original):'#coverage';panel.append(link);
  }
  function readRoute(){
    const p=new URLSearchParams(location.hash.slice(1)), original=p.get('node'), t=p.get('type') || '';
    const rec=original && !index.has(original)?redirects.get(normal(original)):null,desired=p.get('view');
    if(rec?.view==='coverage'){
      const hash=rec.workflowId?'#coverage&goal='+encodeURIComponent(rec.workflowId):'#coverage';
      history.replaceState(null,'',hash);readRoute();return;
    }
    const choices=redirectTargets(rec);
    const needsChoice=!!rec && choices.length!==1;
    const matches=original && !index.has(original) && !rec?aliases.get(normal(original)):null;
    const id=choices.length===1?choices[0].node.id:matches?.[0].owner.id || original;
    aliasNotice(original,matches || (choices.length===1?[{owner:choices[0].node}]:null));
    byId('trace-query').value='';byId('hits').hidden=true;
    const coverageRequested=(p.has('coverage') || desired==='coverage') && !!graphData.coverage?.rows?.length;
    mode=needsChoice?'choices':coverageRequested?'coverage':(id && index.get(id)?.type==='uc' && ['uml','card'].includes(desired)?desired:id?'graph':'overview');
    const oldPanel=byId('legacy-choices');oldPanel.hidden=mode!=='choices';
    if(needsChoice)showChoices(oldPanel,rec,choices,desired);
    if(mode==='graph' && !index.has(id)){
      byId('notice').textContent='Узел по этой ссылке не найден. Выберите цель в матрице.';
      byId('notice').hidden=false;mode='overview';
    } else byId('notice').hidden=true;
    byId('overview').hidden=mode!=='overview';byId('focus').hidden=mode!=='graph';
    byId('coverage').hidden=mode!=='coverage';
    byId('mode-coverage').setAttribute('aria-pressed',String(mode==='coverage'));
    if(mode==='coverage')window.AKProcessCoverage.render(byId('coverage'),graphData,p.get('goal') || '');
    byId('uml').hidden=mode!=='uml';byId('case-card').hidden=mode!=='card';
    byId('scenario-choice').hidden=!['card','uml'].includes(mode);
    if(id && index.has(id))selected=id;
    for(const v of ['uml','card']){
      const b=byId('mode-'+v);b.setAttribute('aria-pressed',String(mode===v));
      b.disabled=!['overview','coverage'].includes(mode) && index.get(id)?.type!=='uc';
      b.title=b.disabled?'Доступно для сценариев использования':'';
    }
    if(['card','uml'].includes(mode)){
      byId('scenario-picker').value=id;
      const coverageLink=byId('case-coverage');
      coverageLink.hidden=!(graphData.coverage?.rows||[]).some(r=>r.goalKeys?.includes(id) || r.workflowIds?.includes(id));
      coverageLink.href='#coverage&goal='+encodeURIComponent(id);
      if(mode==='uml')window.AKUml.render(byId('uml'),index.get(id),graphData);
      if(mode==='card'){
        const card=byId('case-card');window.AKCaseCard.render(card,index.get(id),graphData);
        const step=matches?.[0].step;
        if(step) for(const entry of card.querySelectorAll('[data-step-id]')) if(entry.dataset.stepId===step.id){
          const details=entry.matches('details')?entry:entry.querySelector('details') || entry.closest('details');if(details)details.open=true;
          entry.classList.add('matched-step');
        }
      }
    }
    byId('mode-over').setAttribute('aria-pressed',String(mode==='overview'));
    byId('mode-graph').setAttribute('aria-pressed',String(mode==='graph'));
    if(mode==='graph'){selected=id;activeType=facets.includes(t)?t:'';page=0;chosen=null;renderFocus();}
  }
  function relationsFor(node){
    const rows=[];
    const aggregated=node.type==='uc' && activeType && (adj.get(node.id)||[]).some(i=>{
      const edge=edges[i],peer=index.get(edge.from===node.id?edge.to:edge.from);
      return edge.aggregate && peer.type===activeType;
    });
    if(!canExpand(node) || !activeType || aggregated){
      for(const i of adj.get(node.id)){
        const e=edges[i], peer=index.get(e.from===node.id?e.to:e.from);
        rows.push({i,peer,via:null});
      }
    } else {
      const b=branch(node.id);
      for(const i of b.rels){
        const e=edges[i];
        if(e.kind==='reuse'){const via=index.get(e.from);rows.push({i,peer:index.get(e.to),via:via.id===node.id?null:via});continue;}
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
    if(canExpand(node)){
      for(const [type,items] of branch(node.id).targets) counts.set(type,items.size);
    }else{
      for(const i of adj.get(node.id)){const e=edges[i], peer=index.get(e.from===node.id?e.to:e.from);counts.set(peer.type,(counts.get(peer.type)||0)+1);}
    }
    const panel=byId('families');panel.replaceChildren(familyButton(canExpand(node)?'Прямые связи':'Все связи','',adj.get(node.id).length));
    for(const t of facets){if(counts.has(t))panel.append(familyButton(typeInfo(t)[1],t,counts.get(t)));}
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
    const url=urlFor(n);if(url){const a=el('a','origin-link',n.type==='ftt'?'Открыть в реестре ФТТ 5.9':n.type==='actor'?'Открыть роль в матрице':n.type==='uc'?'Открыть строку на листе АК':'Открыть источник');a.href=url;const actions=el('div','focus-actions');actions.append(a);heading.append(actions);}
    if(n.type==='uc' && n.result){const result=el('p','goal-result');result.append(el('strong','','Результат. '),document.createTextNode(n.result));heading.append(result);}
    if(n.type==='step' && n.actor)heading.append(el('p','',n.actor));
    const owner=owningGoal(n.id);
    if(owner){
      const links=el('div','trace-inline-actions');
      for(const [v,label] of [['card',n.type==='step'?'Карточка цели '+code(owner):'Карточка цели'],['uml','Диаграмма UML']]){
        const a=el('a','',label);a.href='#node='+encodeURIComponent(owner.id)+'&view='+v;links.append(a);
      }
      if((graphData.coverage?.rows||[]).some(row=>row.goalKeys?.includes(owner.id) || row.workflowIds?.includes(owner.id))){
        const a=el('a','','Проверка по процессам');a.href='#coverage&goal='+encodeURIComponent(owner.id);links.append(a);
      }
      heading.append(links);
    }
    if(window.AKSourceLinks){const sources=window.AKSourceLinks.panel(n);if(sources)heading.append(sources);}
    showFamilies(n);
    let rels=relationsFor(n);
    if(activeType)rels=rels.filter(r=>activeType==='reuse'?edges[r.i].kind==='reuse':r.peer.type===activeType && !(activeType==='uc' && canExpand(n) && edges[r.i].kind==='reuse'));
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
    if(canExpand(n) && activeType) anchor.append(el('small','','Включая вложенные цели и шаги'));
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
      const note=[r.via?'Через '+shortLabel(r.via):'',kindName(e),scopeLabel(e.scope)].filter(Boolean).join(' · ');
      b.append(row,el('span','neighbor-title',summary(peer)),el('div','neighbor-hint',note));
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
    if(e.scope)region.append(el('strong','source-alias',scopeLabel(e.scope)));
    if(e.note)region.append(el('p','relation-kind',e.note));
    if(Array.isArray(e.basis) && e.basis.length){
      const cover=el('details','basis-list');cover.append(el('summary','','Основания по шагам'));
      for(const item of e.basis){
        const line=el('div','basis-item');
        const meta=[scopeLabel(item.scope),item.evidence].filter(Boolean).join(' · ');
        if(meta)line.append(el('strong','source-alias',meta));
        if(item.note)line.append(el('p','',item.note));
        const links=el('div','basis-steps');
        for(const raw of [...(item.steps||[]),...(item.goals||[])]){const sid=typeof raw==='string'?raw:raw.id;const candidate=index.get(sid)||index.get('step:'+sid);
          if(candidate){const a=el('a','',shortLabel(candidate)+' · '+summary(candidate));a.href='#node='+encodeURIComponent(candidate.id)+(candidate.type==='uc'?'&view=card':'');links.append(a);}
        }
        line.append(links);cover.append(line);
      }region.append(cover);
    }
    const open=button('Перейти к объекту '+shortLabel(r.peer),'text-action',()=>route(r.peer.id));region.append(open);
    const url=urlFor(r.peer);if(url){const a=el('a','origin-link','Открыть источник');a.href=url;region.append(a);}
    if(!region.matches(':focus-within')) region.scrollIntoView({block:'nearest'});
  }
  function search(){
    const query=normal(byId('trace-query').value).trim(), hits=byId('hits');hits.hidden=!query;
    if(!query)return;
    const words=query.split(/\s+/);
    const results=nodes.map(n=>({n,a:normal(code(n)),b:normal(summary(n)),c:normal([n.id,n.oldCode,sourceCode(n),n.actor,n.component,n.module,...typeInfo(n.type).slice(0,2),...(aliasWords.get(n.id)||[])].filter(Boolean).join(' ')),d:normal([n.detail,n.value,n.result].filter(Boolean).join(' '))}))
      .filter(x=>words.every(w=>(x.a+' '+x.b+' '+x.c+' '+x.d).includes(w)))
      .sort((a,b)=>rank(a)-rank(b)||ordered(a.n,b.n));
    function rank(x){
      if(x.n.type==='uc' && aliases.get(query)?.[0]?.owner.id===x.n.id)return -2;
      if(x.n.type==='uc' && [x.n.id,x.n.oldCode,sourceCode(x.n),x.n.code,...(aliasWords.get(x.n.id)||[])].some(v=>normal(v)===query))return -1;
      return x.a===query||x.c===query?0:x.a.startsWith(query)?1:x.b.startsWith(query)?2:3;
    }
    const archived=[...redirects.values()].filter(r=>words.every(w=>normal((r.original||'')+' '+(r.title||'')).includes(w)));
    const total=results.length+archived.length;
    hits.replaceChildren(el('h2','',total?'Найдено объектов: '+fmt.format(total):'Совпадений нет'));
    for(const r of archived.slice(0,6)){
      const b=button('','result-row',()=>route(r.original,'',mode==='uml'?'uml':'card'));
      b.append(el('span','code',r.original),el('span','',r.title||r.original),el('span','result-type',r.view==='coverage'?'Маршрут процесса':'Прежняя карточка'));hits.append(b);
    }
    for(const {n} of results.slice(0,queryLimit)){
      const aliasMatch=aliases.get(query)?.[0]?.owner.id===n.id;
      const b=button('','result-row',()=>route(aliasMatch?query:n.id,'',n.type==='uc'?(mode==='uml'?'uml':'card'):''));b.append(el('span','code',[code(n),sourceCode(n)].filter(Boolean).join(' · ')),el('span','',summary(n)),el('span','result-type',typeInfo(n.type)[0]));hits.append(b);
    }
    if(results.length>queryLimit) hits.append(button('Показать ещё','text-action hit-more',()=>{queryLimit+=25;search();}));
  }
  async function loadData(){
    const r=await fetch('trace-data-088d6b85cea5.json.gz');if(!r.ok)throw Error('Не удалось загрузить матрицу.');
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
      const stepCount=nodes.filter(n=>n.type==='step').length;
      byId('subtitle').textContent=['Основные цели: '+fmt.format(topGoals.length),'Вложенные цели: '+fmt.format(count-topGoals.length),'Шаги: '+fmt.format(stepCount),'Связи: '+fmt.format(edges.length)].join(' · ');
      byId('trace-kind').addEventListener('change',()=>{
        const k=byId('trace-kind').value;
        activeResult=k?familyRows.filter(r=>kindName(edges[r.i])===k):familyRows;
        page=0;chosen=null;showGraph();
      });
      for(const n of scenarios){const o=el('option','',code(n)+' · '+summary(n)+(sourceCode(n)?' ('+sourceCode(n)+')':''));o.value=n.id;byId('scenario-picker').append(o);}
      byId('scenario-picker').addEventListener('change',()=>route(byId('scenario-picker').value,'',mode));
      for(const v of ['uml','card']){
        byId('mode-'+v).addEventListener('click',()=>route(index.get(selected)?.type==='uc'?selected:scenarios[0]?.id,'',v));
      }
      byId('mode-coverage').hidden=!graphData.coverage?.rows?.length;
      byId('mode-coverage').addEventListener('click',()=>{if(location.hash==='#coverage')readRoute();else location.hash='coverage';});
      byId('mode-over').addEventListener('click',()=>route(''));
      byId('mode-graph').addEventListener('click',()=>route(selected || topGoals[0]?.id || roots[0]?.id || nodes[0]?.id));
      byId('trace-query').addEventListener('input',()=>{queryLimit=12;search();});
      byId('trace-query').addEventListener('keydown',e=>{if(e.key==='Escape'){byId('trace-query').value='';search();}});
      window.addEventListener('hashchange',readRoute);
      if('ResizeObserver' in window) new ResizeObserver(drawPaths).observe(byId('diagram'));else window.addEventListener('resize',drawPaths);
      buildOverview();byId('trace-app').hidden=false;readRoute();
    }catch(error){byId('notice').textContent='Не удалось открыть матрицу. '+error.message;}
  }
  init();
})();
