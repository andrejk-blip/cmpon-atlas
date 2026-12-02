import {el,act,takeDialog,selectOptions,saveFile,types,kinds} from './common.js';
const key='sut.architecture.draft.1';
const isId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,80}$/.test(x);
const textField=(x,max=6000)=>typeof x==='string'&&x.trim()&&x.length<=max;
export function validateModel(m){
  if(!m||m.schemaVersion!==1||!Array.isArray(m.groups)||!m.groups.length||m.groups.length>30||!Array.isArray(m.nodes)||!m.nodes.length||m.nodes.length>1000||!Array.isArray(m.edges)||m.edges.length>5000||!Array.isArray(m.routes)||m.routes.length>100)throw Error('Ожидается JSON компонентной модели версии 1 с областями, узлами, связями и маршрутами.');
  function unique(rows,label){const ids=new Set();for(const r of rows){if(!r||!isId(r.id)||ids.has(r.id))throw Error('Проверьте идентификаторы: '+label+'.');ids.add(r.id);}return ids;}
  const groups=unique(m.groups,'области'),nodes=unique(m.nodes,'узлы');unique(m.edges,'связи');unique(m.routes,'маршруты');
  for(const g of m.groups)if(!textField(g.title,130)||!/^#[0-9a-f]{6}$/i.test(g.color))throw Error('Проверьте названия и цвета областей.');
  for(const n of m.nodes)if(!textField(n.title,240)||!textField(n.short,100)||!textField(n.description)||!Object.hasOwn(kinds,n.kind)||!groups.has(n.group)||!Array.isArray(n.requirements)||n.requirements.some(c=>typeof c!=='string'||!/^\d+(?:\.\d+)*$/.test(c))||!Array.isArray(n.sourceCells)||n.sourceCells.some(c=>!textField(c,180))||(n.features&&(!Array.isArray(n.features)||n.features.some(f=>!textField(f))))||(n.module&&!textField(n.module,180))||(n.zone&&!textField(n.zone,160)))throw Error('Проверьте поля и ссылки узла '+n.id+'.');
  const pairs=new Set();
  for(const e of m.edges){
    if(!nodes.has(e.source)||!nodes.has(e.target)||e.source===e.target||!textField(e.label,400)||!Object.hasOwn(types,e.type)||typeof e.bidirectional!=='boolean')throw Error('Проверьте концы и вид связи '+e.id+'.');
    pairs.add(e.source+'|'+e.target);if(e.bidirectional)pairs.add(e.target+'|'+e.source);
  }
  for(const r of m.routes)if(!textField(r.name,160)||!Array.isArray(r.steps)||r.steps.length<2||r.steps.some((id,i)=>!nodes.has(id)||(i&&!pairs.has(r.steps[i-1]+'|'+id))))throw Error('Этапы маршрута '+r.id+' должны быть соединены в направлении движения.');
  return m;
}
export function localCopy(){try{const raw=localStorage.getItem(key);return raw?validateModel(JSON.parse(raw)):null;}catch{return null;}}
function generatedId(prefix,rows){const ids=new Set(rows.map(n=>n.id));let n=1;while(ids.has(prefix+n))n++;return prefix+n;}
export function editor(context,page='home'){
  const {model,selected,draft,onChange}=context();
  const body=takeDialog('Рабочая копия модели'),feedback=el('p',null,'feedback');feedback.setAttribute('role','status');
  body.append(el('p',draft?'Открыта локальная рабочая копия. Для передачи изменений коллеге выгрузите JSON.':'Можно изменить карточку, добавить узел или связь и передать коллеге изменённый JSON. Правки сохраняются в этом браузере.','source-note'));
  const actions=el('div',null,'action-row');body.append(actions);
  for(const [id,title] of [['edit','Править компонент'],['new','Добавить компонент'],['edge','Добавить связь'],['edit-edge','Править связь']])actions.append(act(title,()=>editor(context,id),id===page?'primary':''));
  const persist=(next,id)=>{
    validateModel(next);
    try{localStorage.setItem(key,JSON.stringify(next));}catch{throw Error('Браузер не смог сохранить копию. Проверьте доступное место и разрешение на локальное хранение.');}
    onChange(next,true,id);editor(context);const p=document.querySelector('#modal-body .feedback');if(p)p.textContent='Рабочая копия сохранена в браузере.';
  };
  if(page==='home'){
    const second=el('div',null,'action-row');
    second.append(act('Выгрузить JSON',()=>saveFile('ЦМПОН_'+(draft?'рабочая_копия':'2026-11-11')+'.json',JSON.stringify(model,null,2))));
    second.append(act('Выгрузить схему Draw.io',async()=>{try{const {modelToDrawio}=await import('./drawio-export.js?v=source4');saveFile('ЦМПОН_'+(draft?'рабочая_копия':'инженерная_схема')+'.drawio',await modelToDrawio(model),'application/xml');}catch{feedback.textContent='Не удалось выгрузить файл Draw.io.';}}));
    const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;second.append(act('Открыть файл JSON',()=>file.click()),file);
    file.onchange=async()=>{try{const f=file.files[0];if(!f)return;if(f.size>8e6)throw Error('Размер файла превышает 8 МБ.');persist(JSON.parse(await f.text()));}catch(e){feedback.classList.add('error');feedback.textContent='Файл не принят. '+e.message;}};
    if(draft)second.append(act('Вернуться к исходной модели',()=>{
      body.replaceChildren(el('p','Вернуться к опубликованной модели и удалить локальную копию из этого браузера? Выгруженный файл JSON сохранится.'));
      const row=el('div',null,'action-row');row.append(act('Сохранить копию и вернуться',()=>{saveFile('ЦМПОН_рабочая_копия.json',JSON.stringify(model,null,2));localStorage.removeItem(key);onChange(null,false);editor(context);}),act('Отмена',()=>editor(context)));body.append(row);
    }));
    body.append(second,feedback);return;
  }
  const form=el('form',null,'form-grid'),values={};body.append(form);
  function field(key,label,kind='input',initial='',options=null,wide=false){
    const l=el('label',label,wide?'wide':'');const input=el(kind);input.name=key;
    if(options)selectOptions(input,options);input.value=initial;if(kind==='textarea')input.rows=3;
    l.append(input);form.append(l);values[key]=input;return input;
  }
  const node=model.nodes.find(n=>n.id===selected)||model.nodes[0];
  const list=model.nodes.map(n=>[n.id,n.short]),source=page==='edit'?node:null;
  const editingEdge=page==='edit-edge', edgeForm=editingEdge||page==='edge';
  if(edgeForm){
    let picker;
    if(editingEdge){
      const names=new Map(list);picker=field('edgeId','Связь','select',model.edges[0]?.id,
        model.edges.map(e=>[e.id,names.get(e.source)+' / '+names.get(e.target)+' · '+e.label]),true);
    }
    field('source','Источник','select',node.id,list);field('target','Получатель','select',list.find(([id])=>id!==node.id)?.[0],list);
    field('type','Вид связи','select','data',Object.entries(types));
    field('both','Направление','select','one',[['one','От источника к получателю'],['both','В обе стороны']]);
    field('label','Что передаётся или связывается','input','',null,true).required=true;
    if(picker){
      const loadEdge=()=>{const e=model.edges.find(item=>item.id===picker.value);if(!e)return;for(const k of ['source','target','type','label'])values[k].value=e[k];values.both.value=e.bidirectional?'both':'one';};
      picker.onchange=loadEdge;loadEdge();
    }
  }else{
    field('title','Полное наименование','input',source?.title||'',null,true).required=true;
    field('short','Подпись на схеме','input',source?.short||'').required=true;
    field('group','Область','select',source?.group||model.groups[0].id,model.groups.map(g=>[g.id,g.title]));
    field('kind','Тип узла','select',source?.kind||'component',Object.entries(kinds));
    field('zone','Контур или канал','input',source?.zone||'');
    field('description','Функции','textarea',source?.description||'',null,true).required=true;
    field('requirements','Пункты ДТ 2.7 через пробел','input',(source?.requirements||[]).join(' '));
    field('module','Модуль в матрице','select',source?.module||'',[['','Отдельного соответствия нет'],...context().modules]);
  }
  const buttons=el('div',null,'action-row wide'),submit=el('button','Сохранить в рабочей копии','primary');submit.type='submit';buttons.append(submit,act('Отмена',()=>editor(context)));form.append(buttons);body.append(feedback);
  form.onsubmit=e=>{
    e.preventDefault();const next=structuredClone(model),v=Object.fromEntries(Object.entries(values).map(([k,x])=>[k,x.value.trim()]));
    try{
      let show=selected;
      if(edgeForm){
        const edge=editingEdge?next.edges.find(item=>item.id===v.edgeId):{id:generatedId('custom-edge-',next.edges)};
        if(!edge)throw Error('Выберите связь.');
        Object.assign(edge,{source:v.source,target:v.target,type:v.type,label:v.label,bidirectional:v.both==='both'});
        if(editingEdge){const before=model.edges.find(item=>item.id===edge.id);if(before&&(before.source!==v.source||before.target!==v.target||before.bidirectional!==edge.bidirectional||before.type!==v.type))delete edge.sourceCell;}
        if(!editingEdge)next.edges.push(edge);show=v.source;
      }else{
        const n=page==='new'?{id:generatedId('custom-node-',next.nodes),sourceCells:[]}:next.nodes.find(x=>x.id===node.id);
        const codes=v.requirements.split(/[\s,]+/).filter(Boolean);
        if(codes.length&&!context().codes)throw Error('Реестр требований загружается. Повторите сохранение.');
        if(codes.some(c=>!context().codes.has(c)))throw Error('Указан отсутствующий номер ДТ 2.7.');
        Object.assign(n,v,{requirements:codes});if(page==='new')next.nodes.push(n);show=n.id;
      }persist(next,show);
    }catch(error){feedback.textContent=error.message;feedback.classList.add('error');}
  };
}
