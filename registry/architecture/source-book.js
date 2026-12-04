// The Draw.io occurrence is the unit of placement. A catalogue ID can describe several occurrences.
export const MAIN='URK8NZP98JunaqSbsnvq';
export const MAIN_TITLE='Компонентная схема ЦМПОН';
export const OCT='october';
const base=new URL('./',import.meta.url).href;
// Draw.io sometimes stores the caption beside its frame. Resolve it in the current edition.
const mainFrames={
  'PB3Rh_WVXNg74qPb1PyF-19':['system','FktC71RaJukbrTjKr6hb-5'],
  'MjGOwNdFPr1vsU2m5obp-28':['channel','TZLa1VwMtRhD4TXfVJar-9'],
  'PB3Rh_WVXNg74qPb1PyF-16':['gateway','TZLa1VwMtRhD4TXfVJar-3'],
  'rTouS9m5IaMMF5CkkM4Y-133':['secure','TZLa1VwMtRhD4TXfVJar-2'],
  'vn9TyxaR26JtDpLWQcsS-5':['open','vn9TyxaR26JtDpLWQcsS-7'],
  'rTouS9m5IaMMF5CkkM4Y-73':['group','rTouS9m5IaMMF5CkkM4Y-74'],
  'MjGOwNdFPr1vsU2m5obp-6':['group','MjGOwNdFPr1vsU2m5obp-7'],
  'PB3Rh_WVXNg74qPb1PyF-20':['group','KN3z0h4ec5h9agDNKDWo-9'],
  'aW_HHuF0CIKw40iSz9X1-7':['group','aW_HHuF0CIKw40iSz9X1-16'],
  'aW_HHuF0CIKw40iSz9X1-21':['group','aW_HHuF0CIKw40iSz9X1-24']
};
const assistantFigure='aaBTQh9b62-51BmfhF7l-3', assistantCaption='d18SSjL6e1AbpBjwYEWA-22';
const captions=new Set([...Object.values(mainFrames).map(([,id])=>id),assistantCaption]);
// These source objects have their own identity. The catalogue classifies their parent or related module.
const contextualCells=new Set([
  'd18SSjL6e1AbpBjwYEWA-21','rTouS9m5IaMMF5CkkM4Y-75','rTouS9m5IaMMF5CkkM4Y-122',
  'MjGOwNdFPr1vsU2m5obp-8','MjGOwNdFPr1vsU2m5obp-13','TZLa1VwMtRhD4TXfVJar-137',
  'MjGOwNdFPr1vsU2m5obp-4','KN3z0h4ec5h9agDNKDWo-7','KN3z0h4ec5h9agDNKDWo-8'
]);
export function bindingType(id){return captions.has(id)?'caption':contextualCells.has(id)?'related':'component';}
export function bindOccurrence(n,component){
  n.relatedModel=contextualCells.has(n.id)?component:undefined;
  n.model=n.relatedModel?undefined:component;
}
const diagramCache=new Map();
export async function diagrams(edition='nov'){
  if(!diagramCache.has(edition)){
    const path=edition===OCT?'sheets/architecture-2026-10-09.drawio':'architecture-2026-11-11.drawio';
    const p=fetch(base+path).then(async response=>{
      if(!response.ok)throw Error('Не удалось загрузить исходный Draw.io');
      const xml=new DOMParser().parseFromString(await response.text(),'application/xml');
      if(xml.querySelector('parsererror'))throw Error('Нарушена структура исходной книги');
      // Name the active sheet in the working book and its exports. Source downloads retain their edition.
      if(edition!==OCT)xml.querySelector('diagram[id="'+MAIN+'"]')?.setAttribute('name',MAIN_TITLE);
      return xml;
    }).catch(e=>{diagramCache.delete(edition);throw e;});
    diagramCache.set(edition,p);
  }
  return diagramCache.get(edition);
}
const decode=document.createElement('textarea');
function plain(v){
  decode.innerHTML=String(v||'').replace(/<br\s*\/?>|<\/div>|<\/p>|<\/li>/gi,' ').replace(/<[^>]*>/g,'').replace(/</g,'&lt;');
  return decode.value.replace(/\s+/g,' ').trim();
}
export const encloses=(a,b,tolerance=1.6)=>b.x>=a.x-tolerance&&b.y>=a.y-tolerance&&b.x+b.w<=a.x+a.w+tolerance&&b.y+b.h<=a.y+a.h+tolerance;
export function bounds(items){
  if(!items.length)return {x:0,y:0,w:1,h:1};
  const x=Math.min(...items.map(n=>n.x)),y=Math.min(...items.map(n=>n.y));
  return {x,y,w:Math.max(...items.map(n=>n.x+n.w))-x,h:Math.max(...items.map(n=>n.y+n.h))-y};
}
const otherFrames={
  '_ZBSCBWDfJlvalZHNOhM-22':['system','weBSN423ED8wOZNe6TOM-1'],
  'ajum7ukY71DjBSZwim_1-29':['secure','ajum7ukY71DjBSZwim_1-30'],
  'R1wWhXEqbFK4hrCTM6Rh-1':['system'],
  'Ic3wPfjF5r38BBrWfj7d-3':['system'],
  '4HglvGLEnl1qdR0exg_b-2':['system'],
  'H1p3uLOr2QdG8r2l-oLV-4':['system'],
  'H1p3uLOr2QdG8r2l-oLV-5':['secure'],
  'H1p3uLOr2QdG8r2l-oLV-3':['open'],
  'IRemty4To-c9dR15dhq1-238':['secure']
};
export function readSheet(diagram,key,catalogue){
  const main=key===MAIN||key===OCT,oct=key===OCT;
  const xmlModel=diagram.querySelector('mxGraphModel');
  const box=document.createElement('div');
  const graph=new mxGraph(box);
  graph.setEnabled(false);graph.view.rendering=false;
  graph.getStylesheet().getDefaultEdgeStyle().endArrow=mxConstants.ARROW_CLASSIC;
  try{
    const isolated=document.implementation.createDocument(null,null);
    isolated.appendChild(isolated.importNode(xmlModel,true));
    new mxCodec(isolated).decode(isolated.documentElement,graph.getModel());
    graph.view.validate();
    const nodes=[],edges=[],edgeLabels=new Map(),types=new Map(),byId=new Map();
    const frameIndex=main?mainFrames:otherFrames;
    const lookup=new Map(catalogue.nodes.flatMap(n=>n.sourceCells.map(id=>[id,n.id])));
    const edgeLookup=new Map(catalogue.edges.filter(e=>e.sourceCell).map(e=>[e.sourceCell,e]));
    for(const element of xmlModel.querySelectorAll('mxCell')){
      const id=element.getAttribute('id'),cell=graph.model.getCell(id),state=cell&&graph.view.getState(cell);
      if(!state)continue;
      const st=state.style, raw=element.getAttribute('style')||'',label=oct?plain(cell.value).replace(/\\([()])/g,'$1'):plain(cell.value);
      if(cell.edge){
        const pts=(state.absolutePoints||[]).filter(Boolean).map(p=>[p.x,p.y]);
        if(pts.length>1)edges.push({id,source:cell.source?.id||'',target:cell.target?.id||'',pts,label,
          start:!!st.startArrow&&st.startArrow!=='none',end:!!st.endArrow&&st.endArrow!=='none',dashed:st.dashed==='1'||st.dashed===1,
          model:!oct&&main?edgeLookup.get(id):undefined,
          lx:state.absoluteOffset.x,ly:state.absoluteOffset.y});
        continue;
      }
      if(!cell.vertex)continue;
      if(cell.parent?.edge){
        if(!edgeLabels.has(cell.parent.id))edgeLabels.set(cell.parent.id,[]);
        edgeLabels.get(cell.parent.id).push({text:label,x:state.x,y:state.y});continue;
      }
      const n={id,parent:cell.parent?.id,x:state.x,y:state.y,w:state.width,h:state.height,label,raw,model:!oct&&main?lookup.get(id):undefined,
        sourceShape:st.shape,fill:st.fillColor||'',stroke:st.strokeColor||'',dashed:!!Number(st.dashed)};
      bindOccurrence(n,n.model);
      const tag=frameIndex[id];const shape=st.shape||'';
      if(tag){n.kind='frame';n.frame=tag[0];}
      else if(/(?:^|;)group(?:;|$)/.test(raw)){n.kind='layout';}
      else if(/(?:^|;)text(?:;|$)|edgeLabel|strokeColor=none.*fillColor=none|fillColor=none;strokeColor=none/.test(raw)||!n.w||!n.h){n.kind='note';}
      else if(/actor|person/i.test(shape)||/shape=image;.*(?:account|person|people)/i.test(raw)){n.kind='actor';}
      else if(/cylinder|database/i.test(shape)){n.kind='store';}
      else if(shape==='note'||shape==='document'){n.kind='document';}
      else n.kind='node';
      n.externalColor=/#fad9d5|#ae4132/i.test(raw);
      n.caption=main&&captions.has(id);
      if(n.kind==='note'&&n.label.startsWith('+'))n.attribute=true;
      nodes.push(n);byId.set(id,n);
    }
    for(const n of nodes){
      if(n.label)continue;
      const captionId=frameIndex[n.id]?.[1]||(main&&n.id===assistantFigure?assistantCaption:null);
      if(captionId)n.label=byId.get(captionId)?.label||'';
    }
    const legend=main?byId.get('TZLa1VwMtRhD4TXfVJar-15'):nodes.find(n=>n.label==='Легенда'&&n.w>200&&n.h>100);
    const visible=nodes.filter(n=>n.kind!=='layout'&&(!legend||!encloses(legend,n))&&(!main||n.id!=='_KJ0TgdzHgzlE6GSRcm0-1'));
    if(!main){
      for(const n of visible){
        if(n.kind!=='node'||n.w<300||n.h<160)continue;
        if(visible.filter(t=>t!==n&&t.kind!=='note'&&t.w*t.h<n.w*n.h*.7&&encloses(n,t)).length>=2){
          n.kind='frame';n.frame='group';
        }
      }
    }
    const frames=visible.filter(n=>n.kind==='frame').sort((a,b)=>b.w*b.h-a.w*a.h);
    const system=frames.find(f=>f.frame==='system');
    for(const n of visible){
      n.frames=frames.filter(f=>f!==n&&encloses(f,n)&&f.w*f.h>n.w*n.h);
      n.inside=system?system===n||encloses(system,n):null;
      n.scope=system?(n.inside?'Внутри ГИС ЦАП':'За границей ГИС ЦАП'):'На исходном листе';
      n.path=[system&&n.inside?'ГИС ЦАП':n.scope,...n.frames.filter(f=>f!==system&&f.label).map(f=>f.label)].join(' › ');
      types.set(n.id,n);
    }
    const displayEdges=edges.filter(e=>!legend||!e.pts.every(([x,y])=>encloses(legend,{x,y,w:0,h:0})));
    for(const e of displayEdges){
      e.children=edgeLabels.get(e.id)||[];
      e.annotation=main&&e.id==='TZLa1VwMtRhD4TXfVJar-27';
      e.label=e.label||e.children.map(c=>c.text).filter(Boolean).join(' · ');
      const source=byId.get(e.source),target=byId.get(e.target);
      e.crosses=!!system&&source?.inside!=null&&target?.inside!=null&&source.inside!==target.inside;
    }
    const union=bounds([...visible.filter(n=>!n.caption).map(n=>n),...displayEdges.flatMap(e=>e.pts.map(([x,y])=>({x,y,w:0,h:0})))]);
    return {key,title:diagram.getAttribute('name'),main,oct,diagram,nodes:visible,byId:types,edges:displayEdges,frames,system,bounds:union,rawCount:edges.length};
  }finally{graph.destroy();}
}
export function placeName(n){return n?.label||({frame:'Область на листе',actor:'Участник',document:'Документ',store:'Хранилище',node:'Объект без подписи'}[n?.kind])||'Точка на листе';}
export function terminals(edge){return edge.start&&!edge.end?[edge.target,edge.source]:[edge.source,edge.target];}
export function edgeDirection(sheet,edge){
  const [a,b]=terminals(edge);
  const label=id=>id?(sheet.byId.has(id)?placeName(sheet.byId.get(id)):'Объект исходного листа'):'Точка на листе';
  return label(a)+(edge.start&&edge.end?' ↔ ':edge.start||edge.end?' → ':' · ')+label(b);
}
const plates=new Map();
export async function flatPlate(sheet){
  if(!sheet.main)return null;
  const stem=sheet.oct?'oct':'nov';
  if(!plates.has(stem))plates.set(stem,(async()=>{
    const r=await fetch(base+'sheets/'+stem+'.svg.gz');if(!r.ok)throw Error('Нет векторного листа');
    const buf=await r.arrayBuffer(),bytes=new Uint8Array(buf);let data=buf;
    if(bytes[0]===31&&bytes[1]===139){
      if(!window.DecompressionStream)return null;
      data=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    const url=URL.createObjectURL(new Blob([data],{type:'image/svg+xml'}));
    const image=new Image();image.src=url;await image.decode();
    const [left,top,width,height]=sheet.oct?[186.1151,431.4707,1258.2764,752.9164]:[189.30542,440.91144,1188.26953,736.16461];
    const sx=sheet.system.w/width,sy=sheet.system.h/height;
    return {url,image,x:sheet.system.x-left*sx,y:sheet.system.y-top*sy,w:1727.03992*sx,h:1219.91992*sy};
  })().catch(()=>null));
  return plates.get(stem);
}

const nativePlates=new Map();
export function nativePlate(sheet){
  if(nativePlates.has(sheet.key))return nativePlates.get(sheet.key);
  const isolated=document.implementation.createDocument(null,null);
  isolated.appendChild(isolated.importNode(sheet.diagram.querySelector('mxGraphModel'),true));
  const box=document.createElement('div');box.style.cssText='position:fixed;left:-20000px;top:0;width:1500px;height:1100px;visibility:hidden;pointer-events:none';
  document.body.append(box);
  const graph=new mxGraph(box);graph.setEnabled(false);graph.setHtmlLabels(false);
  try{
    Object.assign(graph.getStylesheet().getDefaultVertexStyle(),{fillColor:'#ffffff',strokeColor:'#25292a',fontColor:'#182228',fontFamily:'Arial',fontSize:12});
    Object.assign(graph.getStylesheet().getDefaultEdgeStyle(),{strokeColor:'#303839',fontColor:'#182228',fontFamily:'Arial',fontSize:11,endArrow:'classic'});
    const coreShape={cylinder3:'cylinder',umlActor:'actor',note:'rectangle',document:'rectangle'};
    for(const cell of isolated.querySelectorAll('mxCell')){
      let style=cell.getAttribute('style')||'';
      if(style.includes('image=')){
        style=style.replace(/(?:^|;)image=[^;]*/g,';').replace(/shape=image/g,'shape=actor');
      }
      style=style.replace(/light-dark\((#[a-f0-9]+)\s*,\s*[^)]+\)/gi,'$1').replace(/(fillColor|strokeColor|fontColor)=default;?/g,'');
      style=style.replace(/shape=(cylinder3|umlActor|note|document)(?=;|$)/g,(_,name)=>'shape='+coreShape[name]);
      cell.setAttribute('style',style.replace(/html=1/g,'html=0'));
      if(cell.hasAttribute('value'))cell.setAttribute('value',String(cell.getAttribute('value')).replace(/<br\s*\/?>|<\/div>|<\/p>|<\/li>/gi,'\n').split('\n').map(plain).join('\n').trim());
    }
    new mxCodec(isolated).decode(isolated.documentElement,graph.getModel());graph.view.validate();
    const r=graph.getGraphBounds(),drawing=graph.view.drawPane.cloneNode(true);
    for(const n of drawing.querySelectorAll('[cursor]'))n.removeAttribute('cursor');
    drawing.setAttribute('pointer-events','none');drawing.setAttribute('aria-hidden','true');
    const plate={native:drawing,x:r.x,y:r.y,w:r.width,h:r.height};nativePlates.set(sheet.key,plate);return plate;
  }finally{graph.destroy();box.remove();}
}
