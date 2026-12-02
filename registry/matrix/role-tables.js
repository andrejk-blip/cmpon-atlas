'use strict';

const permissionLevels = new Map([
  ['ФУ','Федеральный уровень'],
  ['РУ','Региональный уровень'],
  ['Районный','Районный уровень'],
  ['Полевой','Полевой уровень'],
  ['Внешний','Внешние участники']
]);

// A column may correspond to several new elements; its permission codes stay in the source matrix.
const permissionComponents = [
  ['fpsr'], ['nsi'], ['rp'], ['ron'], ['collection'], ['admin-data'], ['design'],
  ['processing'], [], ['publish'], ['nsud'], ['portal'], ['analytics'], ['sign'],
  ['store'], ['quality'], ['open', 'secure', 'gateway']
];
const permissionShortNames = [
  'ФПСР','НСИ','РП','РОН','Сбор','АД и БД','Проект.','Обраб.','АП',
  'Распростр.','НСУД','ОСИ','Аналит.','ОЮЗД','ХД','Монит.','СДР'
];
const permissionFilters = [
  ['R','Чтение (R)'],['C','Создание (C)'],['U','Изменение (U)'],['D','Удаление (D)'],
  ['S','Согласование (S)'],['E','Экспорт (E)'],['only-read','Только чтение'],
  ['actions','Действия с данными'],['?','Требует уточнения'],['-','Нет доступа']
];
function permissionPage() { return route().page === 'matrix' ? 'matrix' : 'roles'; }
function permissionURL(p, overrides={}) { return esc(url(permissionPage(),{...p,...overrides})); }
function permissionLabel(role) {
  // Correct the display spelling while retaining the verbatim source in the downloadable data.
  return role.id === 9 ? 'Контролёр полевого уровня' : role.id === 8 ? 'Контролёр районного уровня' : role.title;
}
function permissionMeaning(value) {
  if(value === '?') return 'Полномочия требуют уточнения';
  if(value === '-') return 'Нет доступа';
  return [...value].map(code=>sourcePermissions.legend.find(item=>item.code===code)?.title || code).join(', ');
}
function permissionMatch(value, filter) {
  if(!filter) return true;
  if(filter==='only-read') return value==='R';
  if(filter==='actions') return /[CUEDS]/.test(value);
  return value.includes(filter);
}
function permissionColumns(p) {
  const columns = sourcePermissions.components.map((_,i)=>i);
  return p.module ? columns.filter(i=>String(i+1)===p.module) : columns;
}
function permissionRows(p, columns) {
  const q = norm(p.q).trim(), sort = p.sort || 'source';
  const rows = sourcePermissions.roles.filter(r=>
    (!p.level || r.level===p.level) && (!p.org || r.org===p.org) &&
    (!p.class || String(r.universal)===p.class) &&
    (!q || norm([r.title,permissionLabel(r),r.name,r.name.replaceAll('_',' '),r.org,permissionLevels.get(r.level)].join(' ')).includes(q)) &&
    (!p.right || columns.some(i=>permissionMatch(r.permissions[i],p.right)))
  );
  return rows.sort((a,b)=>{
    if(sort==='name') return permissionLabel(a).localeCompare(permissionLabel(b),'ru') || a.row-b.row;
    if(sort==='name-desc') return permissionLabel(b).localeCompare(permissionLabel(a),'ru') || a.row-b.row;
    if(sort==='org') return a.org.localeCompare(b.org,'ru') || a.row-b.row;
    if(sort==='gaps') return columns.filter(i=>b.permissions[i]==='?').length-columns.filter(i=>a.permissions[i]==='?').length || a.row-b.row;
    return a.row-b.row;
  });
}
function permissionGroup(p, roles) {
  const groups = new Map();
  for(const r of roles){
    const key=p.group==='org'?r.org:p.group==='flat'?'':r.level;
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(r);
  }
  if(p.group==='org')return [...groups].sort(([a],[b])=>a.localeCompare(b,'ru'));
  if(p.group==='flat')return [...groups];
  return [...permissionLevels.keys()].filter(k=>groups.has(k)).map(k=>[k,groups.get(k)]);
}
function permissionSwitch(active) {
  return '<div class="pt-switch" aria-label="Редакция ролевой модели">'+
    '<a href="#roles"'+(active==='source'?' aria-current="page"':'')+'>Исходная матрица</a>'+
    '<a href="#profiles"'+(active==='ftt'?' aria-current="page"':'')+'>Профили ФТТ 5.9</a></div>';
}
function permissionSelect(key,label,values,current,choice) {
  const choices=choice ? [['',choice], ...values] : values;
  return '<label>'+esc(label)+'<select data-param="'+key+'">'+options(choices,current??'')+'</select></label>';
}
function permissionBadge(value, quiet=false) {
  const style = value==='?'?'gap':value==='-'?'none':value==='R'?'read':'action';
  return '<span class="pt-code pt-'+style+(quiet?' pt-faint':'')+'">'+esc(value==='-'?'−':value)+'</span>';
}
let permissionSettingsOpen = false;
function permissionControls(p) {
  const orgs=[...new Set(sourcePermissions.roles.map(r=>r.org))].map(a=>[a,a]);
  const sortBy=[['source','Исходный порядок'],['name','Роль · А—Я'],['name-desc','Роль · Я—А'],['org','Организация · А—Я'],['gaps','Больше неуточнённых прав']];
  return '<div class="pt-tools">'+searchBox(p.q,'Роль или организация')+
    permissionSelect('level','Уровень',[...permissionLevels],p.level,'Все уровни')+
    permissionSelect('right','Операция',permissionFilters,p.right,'Все операции')+
    permissionSelect('module','Компонент',sourcePermissions.components.map((n,i)=>[String(i+1),n]),p.module,'Все компоненты')+
    '<details class="pt-more"'+(permissionSettingsOpen?' open':'')+'><summary>Настройка таблицы</summary><div>'+
    permissionSelect('org','Организация',orgs,p.org,'Все организации')+
    permissionSelect('class','Тип роли',[['1','Универсальная'],['0','Специализированная']],p.class,'Все типы')+
    permissionSelect('group','Группировать',[['level','По уровню'],['org','По организации'],['flat','Без группировки']],p.group||'level')+
    permissionSelect('sort','Сортировка',sortBy,p.sort||'source')+
    permissionSelect('labels','Названия ролей',[['both','Роль и название в ГИС ЦАП'],['title','Только роль'],['name','Только название в ГИС ЦАП']],p.labels||'both')+
    '</div></details>'+
    (['q','level','right','module','org','class','group','sort','labels'].some(k=>p[k])?'<a class="pt-reset" href="'+permissionURL({})+'">Сбросить</a>':'')+
    '</div>';
}
function permissionLinks(keys) {
  return keys.map(k=>componentChip(k)).join('');
}
function permissionProfile(row) {
  const old=compare.find(([name])=>name===row.name);
  return old ? {key:old[1],status:old[2],matches:old[2]==='Совпадает профиль'} : {key:null,status:'Сверка с ФТТ открыта',matches:false};
}
function permissionCrosswalk(row) {
  const match=permissionProfile(row);
  return '<section><h3>Соответствие ФТТ 5.9</h3><p>'+esc(match.status)+'</p>'+
    (match.key?'<div class="chipset">'+roleChip(match.key)+(match.matches?chip(url('cases',{role:match.key}),'Сценарии профиля'):'')+'</div>':'')+
    '</section>';
}
function permissionRoleDetail(row) {
  return '<section><p class="pt-meta">'+esc(permissionLevels.get(row.level))+' · '+esc(row.org)+' · '+(row.universal?'Универсальная роль':'Специализированная роль')+'</p>'+
    '<h3>Назначение роли</h3><p>'+esc(row.description)+'</p>'+
    (row.comment?'<p class="pt-comment"><b>Ограничение из матрицы</b> '+esc(row.comment)+'</p>':'')+'</section>';
}
function permissionModuleDetail(col) {
  const info=sourcePermissions.componentInfo[col], related=permissionComponents[col];
  const note=col===16?'Исходный столбец СДР объединяет несколько элементов. Для каждого контура требуется собственное основание доступа.':col===8?'Административное производство указано в ДТ 2.7 как смежный компонент. См. приложение Б, строка 18.':'';
  return '<section><h3>Компонент</h3><p>'+esc(info.description)+'</p>'+
    (note?'<p>'+esc(note)+'</p>':'')+
    (related.length?'<div class="chipset">'+permissionLinks(related)+'</div>':chip('#sources','Источники матрицы'))+
    (info.items.length?'<details><summary>Состав компонента</summary><ul>'+info.items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>':'')+'</section>';
}
function permissionDetail(p) {
  const row=sourcePermissions.roles.find(r=>String(r.id)===p.row);
  const col=sourcePermissions.components.findIndex((_,i)=>String(i+1)===p.col);
  if(!row && col<0)return '';
  const label=col<0?permissionLabel(row):sourcePermissions.components[col];
  const heading=row && col>=0?permissionLabel(row)+' · '+label:label;
  const close='<a class="pt-close" href="'+permissionURL(p,{row:null,col:null})+'">К таблице ↑</a>';
  const op=row&&col>=0?row.permissions[col]:null;
  const exp=op?'<p class="pt-explained">'+permissionBadge(op)+' '+esc(permissionMeaning(op))+'</p>':'';
  const body=row?permissionRoleDetail(row)+permissionCrosswalk(row):'';
  return '<article class="pt-detail" id="pt-inspect" aria-label="Выбранная строка или ячейка"><div class="pt-detail-top"><div><p class="pt-meta">Исходная матрица'+(row?' · строка '+row.row:'')+'</p><h2>'+esc(heading)+'</h2></div>'+close+'</div>'+exp+
    '<div class="pt-detail-grid">'+(row?'<div class="pt-portrait">'+roleAvatar('legacy-'+row.id,{size:'card'})+'</div>':'')+body+(col>=0?permissionModuleDetail(col):'')+'</div></article>';
}
function permissionLegend() {
  const legend=sourcePermissions.legend.map(x=>[x.code,x.title]).concat([['?','Требует уточнения']]);
  return '<div class="pt-legend" aria-label="Коды полномочий">'+legend.map(([k,t])=>'<span><b>'+esc(k==='-'?'−':k)+'</b> '+esc(t)+'</span>').join('')+'</div>';
}
function permissionThumbnail(id) {
  return '<span class="pt-thumbnail">'+roleAvatar(id,{size:'mini'})+'</span>';
}
function permissionRoleName(r, labels) {
  return '<span class="pt-avatar-row">'+permissionThumbnail('legacy-'+r.id)+'<span><span class="pt-role-name">'+(labels==='name'?esc(r.name).replaceAll('_','_<wbr>'):esc(permissionLabel(r)).replaceAll('/','/<wbr>'))+'</span>'+
    ((labels && labels!=='both') || r.name===permissionLabel(r)?'':'<small>'+esc(r.name).replaceAll('_','_<wbr>')+'</small>')+'</span></span>';
}
function permissionRow(p,r,cols) {
  const chosen=String(r.id)===p.row;
  const name='<a class="pt-role-link" href="'+permissionURL(p,{row:r.id,col:null})+'" title="'+esc(r.description)+'">'+permissionRoleName(r,p.labels)+'</a>';
  return '<tr class="pt-row'+(chosen?' pt-selected-row':'')+'"><th scope="row">'+name+'</th>'+
    '<td class="pt-org">'+esc(r.org)+'</td>'+cols.map(i=>{
      const value=r.permissions[i], selected=chosen&&p.col===String(i+1);
      const title=permissionLabel(r)+' · '+sourcePermissions.components[i]+' · '+permissionMeaning(value);
      return '<td class="pt-right-cell"><a class="pt-cell'+(selected?' pt-selected-cell':'')+'" aria-label="'+esc(title)+'" title="'+esc(title)+'" href="'+permissionURL(p,{row:r.id,col:i+1})+'">'+permissionBadge(value,!!p.right&&!permissionMatch(value,p.right))+'</a></td>';
    }).join('')+'</tr>';
}
function tableHome(p) {
  const cols=permissionColumns(p), roles=permissionRows(p,cols), grouped=permissionGroup(p,roles);
  const selectionVisible=(!p.row || roles.some(r=>String(r.id)===p.row)) && (!p.col || cols.some(i=>String(i+1)===p.col));
  const pending=roles.reduce((n,r)=>n+cols.filter(i=>r.permissions[i]==='?').length,0);
  const pendingLink=pending?' · <a href="'+permissionURL(p,{right:p.right==='?'?null:'?',row:null,col:null})+'">Требуют уточнения · '+pending+'</a>':'';
  const shown=roles.length+' из '+sourcePermissions.roles.length+' ролей · '+cols.length+' из '+sourcePermissions.components.length+' компонентов';
  const colNames=cols.map(i=>'<th scope="col"><a href="'+permissionURL(p,{row:null,col:i+1})+'" title="'+esc(sourcePermissions.components[i])+'" aria-label="Компонент '+esc(sourcePermissions.components[i])+'">'+esc(permissionShortNames[i])+'</a></th>').join('');
  const groups=grouped.map(([k,rs])=>{
    const title=p.group==='org'?k:permissionLevels.get(k);
    const groupRow=k?'<tr class="pt-group"><th scope="rowgroup" colspan="'+(2+cols.length)+'"><span>'+esc(title)+'<small>'+rs.length+'</small></span></th></tr>':'';
    return '<tbody>'+groupRow+rs.map(r=>permissionRow(p,r,cols)).join('')+'</tbody>';
  }).join('');
  const table=roles.length&&cols.length?'<div class="pt-viewport" tabindex="0" role="region" aria-label="Таблица ролей и полномочий. Для остальных компонентов прокрутите вправо."><table class="pt-matrix"'+(cols.length===1?' data-single="true"':'')+'><thead><tr><th scope="col" class="pt-role-head"><a href="'+permissionURL(p,{sort:p.sort==='name'?'name-desc':'name'})+'" title="Изменить сортировку по роли">Роль '+(p.sort==='name'?'↑':p.sort==='name-desc'?'↓':'↕')+'</a></th><th scope="col" class="pt-org">Организация</th>'+colNames+'</tr></thead>'+groups+'</table></div>':empty('По выбранным условиям совпадений нет.');
  return '<div class="permissions">'+head('Роли и полномочия','Полномочия по компонентам ГИС ЦАП из исходной ролевой матрицы. Выберите код операции для расшифровки.', '<button type="button" data-permission-export>Скачать CSV</button><button type="button" data-print>Печать</button>')+
    permissionSwitch('source')+permissionControls(p)+'<div class="pt-count">'+esc(shown)+pendingLink+'</div>'+(selectionVisible?permissionDetail(p):'')+table+permissionLegend()+'</div>';
}
function tableProfiles(p) {
  const kinds=[...new Set(Object.values(data.roles).map(r=>r.kind))];
  const roleStages=id=>casesFor('',id).length;
  const find=norm(p.q).trim(), rows=pairs(data.roles).filter(([,r])=>(!p.kind||r.kind===p.kind)&&norm(r.name+' '+r.description).includes(find));
  if(p.sort==='name')rows.sort(([,a],[,b])=>a.name.localeCompare(b.name,'ru'));
  if(p.sort==='cases')rows.sort(([a],[b])=>roleStages(b)-roleStages(a));
  const body=rows.map(([id,r])=>{
    const code = r.source?requirementChip(r.source):'Перечень сценариев';
    const old=sourcePermissions.roles.filter(item=>permissionProfile(item).key===id);
    const trace=old.map(item=>'<a href="'+esc(url('roles',{row:item.id}))+'">'+esc(item.name)+'</a><small>'+esc(permissionProfile(item).status)+'</small>').join('');
    return '<tr><th scope="row"><span class="pt-avatar-row">'+permissionThumbnail(id)+roleChip(id)+'</span></th><td>'+esc(r.kind)+'</td><td>'+code+'</td><td>'+trace+'</td><td><a href="'+esc(url('cases',{role:id}))+'">'+roleStages(id)+'</a></td></tr>';
  }).join('');
  return '<div class="permissions">'+head('Профили и участники','Функции по ФТТ 5.9, рабочие роли из сценариев и их соответствие строкам исходной матрицы.',chip('#coverage','Полномочия по компонентам'))+
    permissionSwitch('ftt')+'<div class="pt-tools">'+searchBox(p.q,'Название или функция')+field('kind','Тип записи',kinds.map(k=>[k,k]),p.kind)+
    permissionSelect('sort','Сортировка',[['source','Исходный порядок'],['name','Название · А—Я'],['cases','Больше сценариев']],p.sort||'source')+'</div>'+
    '<p class="pt-count">Записей в выборке · '+rows.length+'</p>'+
    (rows.length?'<div class="pt-viewport" tabindex="0" role="region" aria-label="Профили ФТТ и участники сценариев"><table class="pt-profiles"><thead><tr><th>Название</th><th>Тип</th><th>Основание</th><th>Исходная роль</th><th>Сценарии</th></tr></thead><tbody>'+body+'</tbody></table></div>':empty('Роли по запросу не найдены.'))+'</div>';
}
function exportPermissionRows(p) {
  const columns=permissionColumns(p), rows=permissionGroup(p,permissionRows(p,columns)).flatMap(([,rows])=>rows);
  const result=[
    ['Роль','Название роли в ГИС ЦАП','Уровень','Организация','Универсальность',...columns.map(i=>sourcePermissions.components[i]),'Комментарий','Строка исходной матрицы'],
    ...rows.map(r=>[r.title,r.name,r.level,r.org,r.universal,...columns.map(i=>r.permissions[i]),r.comment,r.row])
  ];
  const csvText=result.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
  const obj=URL.createObjectURL(new Blob(['\uFEFF',csvText],{type:'text/csv;charset=utf-8'}));
  const anchor=document.createElement('a');anchor.href=obj;anchor.download='ЦМПОН_Исходная_матрица_полномочий.csv';anchor.click();
  setTimeout(()=>URL.revokeObjectURL(obj),1000);
}
document.addEventListener('toggle',e=>{
  if(e.target.matches?.('details.pt-more') && e.target.isConnected)permissionSettingsOpen=e.target.open;
},true);
document.addEventListener('click',e=>{
  if(e.target.closest('[data-permission-export]'))exportPermissionRows(route().p);
});
