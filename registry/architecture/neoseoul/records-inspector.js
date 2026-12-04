import {recordProfile, recordState, samples} from './records-complex.js?v=modules1';
import {addWork, completeWork, removeWork} from './records-plan.js?v=modules1';

function element(tag, text, className) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(className) node.className=className;
  return node;
}
function button(text, className) {
  const node=element('button',text,className);
  node.type='button';
  return node;
}
function catalogue(section,state,updateModel) {
  const choices=element('div',undefined,'record-choices');
  choices.setAttribute('role','group'); choices.setAttribute('aria-label','Разделы картотеки');
  const card=element('div',undefined,'record-sheet');
  card.setAttribute('aria-live','polite');
  const pagination=element('div',undefined,'record-pagination');
  const previous=button('‹'), next=button('›'), page=element('span');
  previous.setAttribute('aria-label','Предыдущая запись'); next.setAttribute('aria-label','Следующая запись');
  pagination.append(previous,page,next);
  function show() {
    const section=samples[state.entry], number=state.pages[state.entry], item=section.pages[number];
    const heading=element('h4',item.title);
    const fields=element('dl');
    for(const [name,value] of item.fields) fields.append(element('dt',name),element('dd',value));
    card.replaceChildren(heading,fields);
    choices.querySelectorAll('button').forEach((choice,index)=>choice.setAttribute('aria-pressed',String(index===state.entry)));
    page.textContent=(number+1)+' из '+section.pages.length;
    previous.disabled=number===0; next.disabled=number===section.pages.length-1;
  }
  function changePage(step) {
    state.pages[state.entry]+=step; state.browsed=true; show(); updateModel();
    const trigger=step>0?next:previous;
    if(trigger.disabled) (step>0?previous:next).focus({preventScroll:true});
  }
  previous.addEventListener('click',()=>changePage(-1)); next.addEventListener('click',()=>changePage(1));
  samples.forEach((item,index)=>{
    const choice=button(item.type);
    choice.addEventListener('click',()=>{
      state.entry=index; state.browsed=true; show(); updateModel();
    });
    choices.append(choice);
  });
  section.append(choices,card,pagination);
  show();
}
function schedule(section,state,updateModel) {
  const note=element('p',undefined,'record-saved-note');
  const list=element('ul',undefined,'record-work-list');
  const add=element('form',undefined,'record-add');
  const title=element('input');
  title.type='text'; title.required=true; title.maxLength=80;
  title.placeholder='Название работы'; title.setAttribute('aria-label','Название работы');
  const week=element('select'); week.setAttribute('aria-label','Неделя выполнения');
  for(let i=1;i<=4;i++) {
    const opt=element('option','Неделя '+i); opt.value=String(i); week.append(opt);
  }
  const submit=button('Добавить работу'); submit.type='submit';
  const action=element('div',undefined,'record-add-actions'); action.append(week,submit);
  add.append(title,action);
  const status=element('span',undefined,'record-announcement'); status.setAttribute('role','status');
  const rows=new Map();
  function makeRow(work) {
    const li=element('li'), label=element('label'); li.dataset.workId=work.id;
    const box=element('input'); box.type='checkbox';
    box.setAttribute('aria-label','Выполнено · '+work.title);
    const name=element('span',work.title,'record-work-title'), deadline=element('small','Нед. '+work.week,'record-week');
    label.append(box,name,deadline); li.append(label);
    box.addEventListener('change',()=>{
      completeWork(work.id,box.checked);
      status.textContent=work.title+' — '+(box.checked?'выполнено':'запланировано');
      reconcile(); updateModel();
    });
    if(work.custom) {
      const remove=button('×','record-remove');
      const hint='Убрать работу «'+work.title+'»';
      remove.setAttribute('aria-label',hint); remove.title=hint;
      remove.addEventListener('click',()=>{
        removeWork(work.id); reconcile(); updateModel();
        rows.get(state.works[state.active]?.id)?.box.focus({preventScroll:true});
        status.textContent='Работа «'+work.title+'» убрана.';
      });
      li.append(remove);
    }
    return {li,box};
  }
  function reconcile() {
    note.textContent=state.durable?'Изменения примера сохраняются в этом браузере.':'Изменения примера доступны до закрытия страницы.';
    const ids=new Set(state.works.map(work=>work.id));
    for(const [id,row] of rows) if(!ids.has(id)) {row.li.remove(); rows.delete(id);}
    state.works.forEach((work,index)=>{
      if(!rows.has(work.id))rows.set(work.id,makeRow(work));
      const row=rows.get(work.id);row.box.checked=work.done;row.li.dataset.done=String(work.done);
      if(list.children[index]!==row.li)list.insertBefore(row.li,list.children[index]||null);
    });
  }
  add.addEventListener('submit',event=>{
    event.preventDefault();
    const name=title.value.trim();
    if(!name) {
      title.setCustomValidity('Введите название работы.'); title.reportValidity(); return;
    }
    const id=addWork(name,Number(week.value));
    if(!id)return;
    reconcile(); list.scrollTop=list.scrollHeight;
    title.value=''; title.focus({preventScroll:true});
    status.textContent='Работа добавлена. '+name+', неделя '+week.value+'.'; updateModel();
  });
  section.addEventListener('records-reloaded',()=>{reconcile();updateModel();});
  title.addEventListener('input',()=>title.setCustomValidity(''));
  section.append(note,list,add,status); reconcile();
}

// The caller refreshes the same source occurrence and its miniature after a local interaction.
export function mountRecordInspector(container,node,updateModel) {
  const profile=recordProfile(node);
  if(!profile)return null;
  const isCatalogue=profile[0]==='catalogue';
  const section=element('section',undefined,'record-demo');
  section.dataset.recordDemo=profile[0];
  const heading=element('h3',isCatalogue?'Образцы записей':'Пример расписания');
  section.setAttribute('aria-label',heading.textContent);
  section.append(heading);container.append(section);
  const state=recordState(node);
  if(isCatalogue)catalogue(section,state,updateModel);
  else schedule(section,state,updateModel);
  return section;
}
