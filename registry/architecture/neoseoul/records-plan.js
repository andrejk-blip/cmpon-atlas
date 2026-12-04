// The two city entry points share this example on their own origin. Official plan data is never written here.
const prefix='sut.city.fpsr.example.v1.';
const initial=[
  {id:'sample1',title:'Подготовить анкету',week:1,done:true},
  {id:'sample2',title:'Согласовать календарь',week:2,done:false},
  {id:'sample3',title:'Собрать сведения',week:3,done:false},
  {id:'sample4',title:'Проверить результаты',week:4,done:false}
];
let plan, storage, lastSnapshot=new Map();
const volatileChanges=new Map();
function uniqueId() {
  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
}
function snapshot() {
  if(storage) {
    try {
      const current=new Map();
      for(let i=0;i<storage.length;i++) {
        const key=storage.key(i);
        if(!key?.startsWith(prefix))continue;
        const value=storage.getItem(key);
        if(value!==null)current.set(key.slice(prefix.length),value);
      }
      lastSnapshot=current;
    } catch {storage=null;plan.durable=false;}
  }
  const combined=new Map(lastSnapshot);
  for(const [key,value] of volatileChanges) {
    if(value===null)combined.delete(key);
    else combined.set(key,value);
  }
  return combined;
}
function refresh(activeId) {
  const values=snapshot(), added=[];
  for(const [key,value] of values) {
    if(!/^work\.u-[a-z0-9-]+$/.test(key))continue;
    try {
      const row=JSON.parse(value);
      if(!row||typeof row.title!=='string'||!row.title.trim()||!Number.isInteger(row.week)||row.week<1||row.week>4||!Number.isFinite(row.created))continue;
      added.push({id:key.slice(5),title:row.title.trim().slice(0,80),week:row.week,created:row.created,done:false,custom:true});
    } catch { /* An incomplete entry is isolated from other rows. */ }
  }
  added.sort((a,b)=>a.created-b.created||a.id.localeCompare(b.id));
  const previous=plan.works[plan.active]?.id;
  plan.works=[...initial,...added].map(work=>{
    const override=values.get('done.'+work.id);
    return {...work,done:override==='1'||(override!=='0'&&work.done)};
  });
  const index=plan.works.findIndex(work=>work.id===(activeId||previous||'sample2'));
  plan.active=index<0?Math.min(plan.active,plan.works.length-1):index;
  plan.version++;
}
function write(key,value) {
  if(storage) {
    try {
      if(value===null)storage.removeItem(prefix+key);
      else storage.setItem(prefix+key,value);
      volatileChanges.delete(key);
      return;
    } catch {plan.durable=false;}
  }
  volatileChanges.set(key,value);
}
export function scheduleState() {
  if(plan)return plan;
  plan={works:[],active:1,version:0,durable:false};
  try {
    storage=globalThis.localStorage;
    const probe='sut.city.fpsr.probe.'+uniqueId();
    storage.setItem(probe,'1');storage.removeItem(probe);plan.durable=true;
  } catch { /* Private or restricted storage falls back to this page's example. */ }
  refresh();
  globalThis.addEventListener?.('storage',event=>{
    if(!storage||event.storageArea!==storage||(event.key!==null&&!event.key.startsWith(prefix)))return;
    refresh();
    for(const panel of document.querySelectorAll('[data-record-demo="schedule"]'))panel.dispatchEvent(new Event('records-reloaded'));
  });
  return plan;
}
export function addWork(title,week) {
  const name=title.trim().slice(0,80);
  if(!name||!Number.isInteger(week)||week<1||week>4)return null;
  scheduleState();
  const id='u-'+uniqueId();
  // Immutable line and independent completion flag keep concurrent inserts from overwriting one another.
  write('work.'+id,JSON.stringify({title:name,week,created:Date.now()}));
  refresh(id);return id;
}
export function completeWork(id,done) {
  const state=scheduleState();
  if(!state.works.some(work=>work.id===id))return;
  write('done.'+id,done?'1':'0');refresh(id);
}
export function removeWork(id) {
  const state=scheduleState();
  if(!state.works.some(work=>work.id===id&&work.custom))return;
  // A stale checkbox in another tab can only write the flag. It cannot recreate a deleted work.
  write('work.'+id,null);write('done.'+id,null);refresh();
}
