export const $=id=>document.getElementById(id);
export function el(tag,content,cls) {
  const x=document.createElement(tag);if(content!==undefined&&content!==null)x.textContent=content;if(cls)x.className=cls;return x;
}
export function act(text,onClick,cls){
  const b=el('button',text,cls);b.type='button';b.addEventListener('click',onClick);return b;
}
export function anchor(text,url,cls){
  const a=el('a',text,cls);a.href=url;return a;
}
export function dot(color){
  const i=el('span',null,'dot');i.style.setProperty('--swatch',color);return i;
}
export const kinds={component:'Компонент',store:'Хранилище или реестр',external:'Внешний участник',gateway:'Шлюз',channel:'Канал взаимодействия'};
export const types={data:'Основной поток',service:'Технический поток',relation:'Смысловая связь'};
export function selectOptions(s,items,blank){
  s.replaceChildren();if(blank)s.add(new Option(blank,''));for(const [v,t] of items)s.add(new Option(t,v));
}
export function normalize(s){return String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/gi,' ').trim();}
const symbols={
  layers:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
  edit:'<path d="m5 15-1 5 5-1L20 8l-4-4L5 15Zm8-8 4 4"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M12 12 3 7m9 5v10"/>',
  scheme:'<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/><path d="M7 9v9h7m3-3V6h-7"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  filter:'<path d="M3 7h8m4 0h6M3 17h3m4 0h11"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',fit:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
  expand:'<path d="M14 3h7v7m-1-6-6 6M10 21H3v-7m1 6 6-6"/>',
  'rotate-left':'<path d="M4 9h5M4 9V4m0 5a8 8 0 1 1-.25 7"/>','rotate-right':'<path d="M20 9h-5m5 0V4m0 5a8 8 0 1 0 .25 7"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-25 12 12)"/><circle cx="12" cy="12" r="2"/>',
  route:'<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h7a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',pin:'<path d="m12 21 6-8a7 7 0 1 0-12 0l6 8Z"/><circle cx="12" cy="9" r="2"/>'
};
export function icons(scope=document){for(const i of scope.querySelectorAll('i[data-i]')){i.setAttribute('aria-hidden','true');i.innerHTML='<svg viewBox="0 0 24 24">'+(symbols[i.dataset.i]||'')+'</svg>';}}
export function saveFile(name,contents,type='application/json'){
  const url=URL.createObjectURL(contents instanceof Blob?contents:new Blob([contents],{type})),a=anchor('',url);
  a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function takeDialog(title){$('modal-title').textContent=title;const body=$('modal-body');body.replaceChildren();if(!$('modal').open)$('modal').showModal();return body;}
export async function fetchJSON(path){const r=await fetch(path);if(!r.ok)throw Error('Не удалось получить '+path);return r.json();}
