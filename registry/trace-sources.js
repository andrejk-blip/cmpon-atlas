(() => {
  'use strict';
  function webUrl(value) {
    if(!value)return '';
    try{
      const url=new URL(value,location.href);
      return ['https:','http:'].includes(url.protocol)?url.href:'';
    }catch{return '';}
  }
  function list(refs){
    if(!Array.isArray(refs) || !refs.length)return null;
    const ul=document.createElement('ul'),seen=new Set();ul.className='trace-source-list';
    for(const ref of refs){
      if(!ref || !ref.title)continue;
      const url=webUrl(ref.url),key=[ref.title,url,ref.detail].join('|');
      if(seen.has(key))continue;seen.add(key);
      const li=document.createElement('li'),label=document.createElement(url?'a':'strong');
      label.textContent=ref.title;
      if(url){label.href=url;label.target='_blank';label.rel='noopener noreferrer';}
      li.append(label);
      if(ref.detail){const detail=document.createElement('small');detail.textContent=ref.detail;li.append(detail);}
      ul.append(li);
    }
    return ul.children.length?ul:null;
  }
  function panel(node){
    const wrapper=document.createElement('div');wrapper.className='trace-source-panel';
    for(const [caption,refs] of [['Роль в матрице полномочий',node.roleSources],['Схема и каталог процесса To-Be',node.schemeSources]]){
      const entries=list(refs);if(!entries)continue;
      const details=document.createElement('details'),label=document.createElement('summary');label.textContent=caption;
      details.append(label,entries);wrapper.append(details);
    }
    return wrapper.children.length?wrapper:null;
  }
  window.AKSourceLinks={list,panel,webUrl};
})();
