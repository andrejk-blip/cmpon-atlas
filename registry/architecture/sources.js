import {attachSheetView} from './sheetview.js?v=modules1';
import {$,el,act,anchor,takeDialog,fetchJSON,saveFile,selectOptions} from './common.js';
const directory='./architecture/';
let sheetsPromise;
import {diagrams,MAIN,readSheet} from './source-book.js?v=modules1';
function downloadLink(label,file){const a=anchor(label,directory+file,'as-button');a.download=file;return a;}
const engineeringFile='20261202_Компонентная_схема_ЦМПОН_АК_V2.drawio';
async function downloadEngineering(){
  const [{modelToDrawio},model]=await Promise.all([import('./drawio-export.js?v=source4'),fetchJSON(directory+'model.json?v=2')]);
  saveFile(engineeringFile,await modelToDrawio(model),'application/xml');
}
async function exportProjection(){
  const [book,catalogue]=await Promise.all([diagrams(),fetchJSON(directory+'model.json?v=2')]);
  const d=[...book.querySelectorAll('diagram')].find(page=>page.getAttribute('id')===MAIN);
  const scene=readSheet(d,MAIN,catalogue);
  const nodes=scene.nodes.map(n=>({id:n.id,label:n.label,x:n.x,y:n.y,w:n.w,h:n.h,inside:n.inside,frames:n.frames.map(f=>f.id)}));
  const edges=scene.edges.map(({id,source,target,pts,start,end,dashed,annotation,crosses,label})=>({id,source,target,pts,start,end,dashed,annotation,crosses,label}));
  saveFile('20261111_Проверка_проекции_ЦМПОН.json',JSON.stringify({key:MAIN,nodes,edges},null,2));
}
function originalPages(body){
  const grid=el('div',null,'source-grid');
  for(const [date,label,note] of [['2026-11-11','11 ноября 2026','Рабочая редакция · PDF'],['2026-10-09','9 октября 2026','Предыдущая редакция · PDF']]){
    const a=anchor('',directory+'architecture-'+date+'.pdf','source-card');a.target='_blank';a.rel='noopener';
    const img=el('img');img.src=directory+'preview-'+date+'.webp';img.alt='Компонентная схема от '+label;
    a.append(img,el('b',label),el('small',note));grid.append(a);
  }
  body.append(grid,el('h3','Что изменилось на основном листе'));
  const ul=el('ul');for(const s of ['В ноябре отдельно подписаны открытая и защищённая части СДР.','«ЛК переписчика» переименован в «ЛК сотрудника». В управлении временным персоналом показаны реестры сотрудников, кандидатов и устройств, а также связь с СУР.','Добавлены ЕГИСЗ и поток медицинских свидетельств. В составе РОН уточнена генеральная совокупность ВСХП.'])ul.append(el('li',s));
  body.append(ul,el('p','В обоих видах каждый объект занимает своё место на выбранном листе. Граница ГИС ЦАП и вложенные области взяты из Draw.io. Рабочая книга сохраняет авторскую геометрию десяти листов и содержит привязки к карточкам СУТ.', 'source-note'));
  const audit=el('details');audit.append(el('summary','Инженерная проверка основного листа'),el('p','Сверка с Draw.io и PDF от 11.11.2026 охватила 29 размещений и все 76 соединений. На предметной схеме 73 связи. Два образца стрелок находятся в легенде, ещё одна линия относится к пояснительной надписи.'),
    el('p','У четырёх предметных связей один или оба конца заданы координатами. В карточках таких связей указана точка на листе. Принадлежность объекта системе определяется рамкой на выбранном листе. Владелец и права доступа требуют отдельного источника.'));audit.append(act('Выгрузить геометрию для проверки · JSON',async()=>{try{await exportProjection();}catch{audit.append(el('p','Не удалось выгрузить геометрию.','error'));}},'as-button'));body.append(audit);
  const actions=el('div',null,'action-row');actions.append(act('Инженерная модель · Draw.io',async e=>{const b=e.currentTarget;b.disabled=true;try{await downloadEngineering();}catch{body.append(el('p','Не удалось выгрузить инженерную модель. Повторите загрузку.','error'));}finally{b.disabled=false;}}),downloadLink('Ноябрьская схема · PDF','architecture-2026-11-11.pdf'),downloadLink('Октябрьская схема · PDF','architecture-2026-10-09.pdf'),downloadLink('Вся книга · Draw.io','architecture-2026-11-11.drawio'),downloadLink('Модель для работы · JSON','model.json'));body.append(actions);
}
function cellText(cell){
  const raw=(cell.getAttribute('value')||'').replace(/<[^>]*>/g,' ');const t=document.createElement('textarea');t.innerHTML=raw.replace(/</g,'&lt;');return t.value.replace(/\s+/g,' ').trim();
}
function sheetArchive(body,initial,focusCell){
  const hold=el('div','Загружаются листы…');body.append(hold);
  if(!sheetsPromise)sheetsPromise=fetchJSON(directory+'sheets.json').catch(e=>{sheetsPromise=null;throw e;});
  Promise.all([sheetsPromise,diagrams()]).then(([sheets,xml])=>{
    if(!hold.isConnected)return;hold.replaceChildren();
    const select=el('select',null,'sheet-select');select.setAttribute('aria-label','Лист исходной книги');selectOptions(select,sheets.map(s=>[s.id,s.title]));select.value=initial||sheets[8].id;
    const container=el('div');hold.append(select,container);
    function show(){
      const entry=sheets.find(s=>s.id===select.value),d=[...xml.getElementsByTagName('diagram')].find(x=>x.id===entry.id||x.getAttribute('id')===entry.id);
      if(!d)return;container.replaceChildren(el('p',entry.description));
      const cells=[...d.getElementsByTagName('mxCell')],v=cells.filter(c=>c.hasAttribute('vertex')),edges=cells.filter(c=>c.hasAttribute('edge'));
      container.append(el('p',v.length+' графических элементов · '+edges.length+' соединений в исходном Draw.io','muted'));
      if(focusCell){const cell=cells.find(c=>c.getAttribute('id')===focusCell);if(cell)container.append(el('p','Объект на исходном листе · '+(cellText(cell)||(cell.hasAttribute('edge')?'Соединение':'Выделенная область'))+' · '+focusCell,'excerpt'));}
      const actions=el('div',null,'action-row');actions.append(act('Скачать выбранный лист · Draw.io',()=>{
        const doc=document.implementation.createDocument(null,'mxfile',null);doc.documentElement.append(doc.importNode(d,true));
        saveFile('20261111_'+entry.title.replace(/[^\p{L}\p{N}-]+/gu,'_')+'.drawio',new XMLSerializer().serializeToString(doc),'application/xml');
      }),downloadLink('Скачать книгу · 10 листов','architecture-2026-11-11.drawio'));container.append(actions);
      attachSheetView(container,d,focusCell);
      if(entry.id===sheets[8].id)container.append(anchor('Открыть исходный вид в PDF',directory+'architecture-2026-11-11.pdf','as-button'));
      const labels=[...new Set(v.filter(c=>c.getAttribute('parent')==='1').map(cellText).filter(t=>t.length>2))];
      const section=el('details');section.append(el('summary','Обозначения на листе · '+labels.length));const list=el('ul');for(const name of labels)list.append(el('li',name));section.append(list);container.append(section);
    }
    select.onchange=()=>{focusCell=null;show();};show();
  }).catch(()=>{hold.textContent='Не удалось прочитать листы. ';hold.append(downloadLink('Скачать исходную книгу','architecture-2026-11-11.drawio'));});
}
export function showSources(section='versions',sheet,cell){
  const body=takeDialog('Редакции и исходники'),tabs=el('div',null,'tabs modal-tabs'),content=el('div');
  const version=act('Две редакции',()=>showSources()),archive=act('Листы Draw.io',()=>showSources('sheets',sheet,cell));
  version.setAttribute('aria-pressed',String(section==='versions'));archive.setAttribute('aria-pressed',String(section==='sheets'));tabs.append(version,archive);body.append(tabs,content);
  if(section==='versions')originalPages(content);else sheetArchive(content,sheet,cell);
}
