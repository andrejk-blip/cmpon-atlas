(() => {
  'use strict';
  const create=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const known=['Покрыто','Частично','Пробел','Внешний шаг','Не требуется'];
  const labels={'Покрыто':'Покрыто','Частично':'Частично','Пробел':'Пробелы','Внешний шаг':'Внешние шаги','Не требуется':'Не требуется'};
  const key=s=>String(s||'').trim();
  const external=(s)=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.href:null;}catch{return null;}};
  let savedFlow='',savedFilter='all',savedGoal='';
  function cardLink(n){const l=create('a','',n.code || n.id);l.href='#node='+encodeURIComponent(n.id)+'&view=card';l.title=n.title;return l;}
  function sources(row){
    const refs=[...(row.sourceRefs||[]),...(row.catalogRefs||[])];
    if(!refs.length || row.sourceUrl && !refs.some(ref=>ref.url===row.sourceUrl)) refs.push({url:row.sourceUrl,code:row.sourceLabel});
    const result=[],seen=new Set();
    for(const ref of refs){
      const href=external(ref.url),text=key(ref.label || ref.code || ref.title);
      const id=href||text;if(!id || seen.has(id))continue;seen.add(id);
      if(!href){result.push(create('span','coverage-source',text));continue;}
      const a=create('a','coverage-source',text || 'Открыть источник');a.href=href;a.title=ref.title || text;a.target='_blank';a.rel='noopener noreferrer';result.push(a);
    }
    return result;
  }
  function status(s){const pill=create('span','coverage-status',s);pill.dataset.kind=String(known.indexOf(s));return pill;}
  const needs=row=>['Частично','Пробел'].includes(row.status);
  const externalStep=row=>row.status==='Внешний шаг';
  const exempt=row=>row.status==='Не требуется';
  function filtered(rows,flow,filter){
    return rows.filter(r=>(!flow || r.flow===flow) && (filter==='issues'?needs(r):filter==='external'?externalStep(r):filter==='exempt'?exempt(r):true));
  }
  function table(rows,index){
    const wrap=create('div','coverage-table-wrap'),t=create('table','coverage-table'),head=create('thead'),hr=create('tr'),body=create('tbody');
    for(const name of ['Этап процесса','Проверяемая операция или результат','Сценарии','Статус','Основание оценки']){
      const h=create('th','',name);h.scope='col';hr.append(h);
    }head.append(hr);t.append(head);
    for(const r of rows){
      const tr=create('tr'),stage=create('th','',r.stage || 'Этап не указан');stage.scope='row';
      const operation=create('td'),uc=create('td'),st=create('td'),basis=create('td');
      operation.append(create('span','coverage-operation',r.operation));
      if(r.result && r.result!==r.operation)operation.append(create('p','coverage-source',r.result));
      const ids=[...new Set(r.goalKeys || [])],links=ids.map(id=>index.get(id)).filter(n=>n?.type==='uc');
      if(links.length && r.status==='Пробел')uc.append(create('small','coverage-source','Цель для уточнения'));
      for(const node of links)uc.append(cardLink(node));
      if(!links.length)uc.append(create('span','empty',(externalStep(r)||exempt(r))?'Вне состава UC':'Связь не установлена'));
      st.append(status(r.status));
      if(r.beforeStatus && r.beforeStatus!==r.status)st.append(create('small','coverage-source','До уточнения: '+r.beforeStatus));
      if(r.why)basis.append(create('span','',r.why));basis.append(...sources(r));
      tr.append(stage,operation,uc,st,basis);body.append(tr);
    }t.append(body);wrap.append(t);return wrap;
  }
  function bucket(container,title,rows,index,fold){
    if(!rows.length)return;
    const node=fold?create('details','trace-panel coverage-fold'):create('section','trace-panel coverage-group');
    const head=fold?create('summary','',title+' · '+rows.length):create('h3','',title+' · '+rows.length);node.append(head,table(rows,index));container.append(node);
  }
  function render(container,data,goalId=''){
    container.replaceChildren();const allRows=data.coverage?.rows || [],index=new Map(data.nodes.map(n=>[n.id,n]));
    const goal=index.get(goalId),hasGoal=goal?.type==='uc';
    const workflows=new Map((data.coverage?.workflows||[]).map(w=>[w.id,w.title||w.id]));
    for(const entry of Object.values(data.redirects||{})){
      if(entry.view==='coverage' && entry.workflowId && !workflows.has(entry.workflowId))workflows.set(entry.workflowId,entry.title || entry.workflowId);
    }
    const archived=data.redirects?.[goalId],hasWorkflow=workflows.has(goalId) || allRows.some(r=>r.workflowIds?.includes(goalId));
    const targets=(archived?.targets||[]).map(t=>typeof t==='string'?t:t.id).filter(k=>index.has(k));
    if(goalId!==savedGoal){savedGoal=goalId;savedFilter='all';savedFlow='';}
    const requestedIds=new Set([goalId,archived?.workflowId,...targets].filter(Boolean));
    const rows=goalId?allRows.filter(r=>[...(r.goalKeys||[]),...(r.workflowIds||[])].some(id=>requestedIds.has(id))):allRows;
    if(goalId){
      const hint=create('aside','trace-panel alias-note');
      if(hasGoal)hint.append(create('b','','Проверка для цели'),cardLink(goal),document.createTextNode(' '+goal.title+' '));
      else if(hasWorkflow)hint.append(create('b','','Маршрут процесса'),document.createTextNode((workflows.get(goalId)||goalId)+' '));
      else if(archived)hint.append(create('b','','Проверка по прежней цели'),document.createTextNode((archived.title||goalId)+' '));
      else hint.append(create('b','','Запрошенная цель'),document.createTextNode(goalId+' '));
      const reset=create('a','','Полная проверка процессов');reset.href='#coverage';hint.append(reset);container.append(hint);
    }
    if(!rows.length){container.append(create('p','empty',goalId?'В проверке нет операций для этой цели или её маршрута.':'Оценки процессов отсутствуют.'));return;}
    const flows=[...new Set(rows.map(r=>r.flow).filter(Boolean))];
    const priority=f=>f==='Выборочное обследование'?0:f.startsWith('Сплошное обследование')?1:2;
    flows.sort((a,b)=>priority(a)-priority(b)||a.localeCompare(b,'ru'));
    if(!flows.includes(savedFlow))savedFlow='';
    const main=create('section','trace-panel coverage-head'),intro=create('div','section-head');
    intro.append(create('h2','','Полнота процессов'),create('p','','Статус показывает, как операция из каталога или схемы To-Be представлена в сценариях и их шагах.'));
    if(data.coverage.note)intro.append(create('p','coverage-note',data.coverage.note));
    const filters=create('div','coverage-filters');
    const flowLabel=create('label','','Процесс'),flow=create('select');
    for(const name of ['',...flows]){const opt=create('option','',name || 'Все процессы');opt.value=name;flow.append(opt);}flow.value=savedFlow;flowLabel.append(flow);
    const filterLabel=create('label','','Показать'),filter=create('select');
    for(const [id,title] of [['all','Все оценки'],['issues','Требует уточнения'],['external','Внешние шаги'],['exempt','Не требуется']]){
      const opt=create('option','',title);opt.value=id;filter.append(opt);
    }filter.value=savedFilter;filterLabel.append(filter);filters.append(flowLabel,filterLabel);
    const metrics=create('div','coverage-metrics'),out=create('div','coverage-results');out.setAttribute('aria-live','polite');
    main.append(intro);
    if(!goalId && workflows.size){
      const nav=create('nav','workflow-chips');nav.setAttribute('aria-label','Сквозные маршруты процессов');nav.append(create('span','','Маршруты'));
      for(const [id,title] of workflows){
        const a=create('a','',title);a.href='#coverage&goal='+encodeURIComponent(id);nav.append(a);
      }
      main.append(nav);
    }
    main.append(filters,metrics);container.append(main,out);
    function refresh(){
      savedFlow=flow.value;savedFilter=filter.value;metrics.replaceChildren();out.replaceChildren();
      const scope=filtered(rows,savedFlow,'all'),visible=filtered(rows,savedFlow,savedFilter);
      const checked=[['Проверено',scope.length]];
      if(scope.some(r=>typeof r.required==='boolean'))checked.push(['Обязательные',scope.filter(r=>r.required).length]);
      for(const [name,count] of [...checked,...known.map(s=>[labels[s],scope.filter(r=>r.status===s).length])]){
        const v=create('div','coverage-metric');v.append(create('span','',name),create('strong','',String(count)));metrics.append(v);
      }
      if(!visible.length){out.append(create('p','coverage-empty','В выбранном процессе операций с таким статусом нет.'));return;}
      for(const name of (savedFlow?[savedFlow]:flows)){
        const list=visible.filter(r=>r.flow===name);if(!list.length)continue;
        let dest=out, standalone=true;
        if(!savedFlow && !goalId && visible.length>32){
          const section=create('details','trace-panel coverage-fold coverage-flow'),header=create('summary');
          header.append(create('span','coverage-flow-title',name));
          const parts=[list.length+' оп.'];
          const partial=list.filter(r=>r.status==='Частично').length,holes=list.filter(r=>r.status==='Пробел').length;
          if(partial)parts.push('Частично '+partial);if(holes)parts.push('Пробелы '+holes);
          header.append(create('span','coverage-flow-count',parts.join(' · ')));section.append(header);out.append(section);dest=section;standalone=false;
        }
        if(savedFilter==='all'){
          bucket(dest,standalone?name:'Операции модели',list.filter(r=>!externalStep(r)&&!exempt(r)),index,false);
          bucket(dest,standalone?name+' · Внешние шаги':'Внешние шаги',list.filter(externalStep),index,true);
          bucket(dest,standalone?name+' · Не требуется':'Не требуется',list.filter(exempt),index,true);
        }else bucket(dest,standalone?name:'Операции',list,index,false);
      }
    }
    flow.addEventListener('change',refresh);filter.addEventListener('change',refresh);refresh();
  }
  window.AKProcessCoverage={render};
})();
