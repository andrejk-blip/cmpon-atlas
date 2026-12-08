(() => {
  'use strict';
  const ns='http://www.w3.org/2000/svg';
  const palette={ink:'#223957',edge:'#687f9b',include:'#346e66',extend:'#955b40',boundary:'#97a9bf'};
  const create=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=value;return e;};
  const svg=(tag,attrs={},text)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!=null)e.textContent=text;return e;};
  const getCode=n=>n.code||n.id;
  const getTitle=n=>n.title||getCode(n);
  const component=n=>n.component||'ЦМПОН';
  const route=(n,view='uml')=>'#node='+encodeURIComponent(n.id)+(view?'&view='+view:'');
  const key=s=>String(s||'').trim().toLowerCase();
  const relationType=k=>{
    const v=key(k);
    if(v.includes('include') || v.includes('обязательное включение'))return 'include';
    if(v.includes('extend') || v.includes('условное расширение'))return 'extend';
    if(v.includes('generalization') || v.includes('обобщение') || v.includes('специализация'))return 'generalization';
    if(v.includes('связанные цели') || v==='related')return 'related';
    return '';
  };
  const names={include:'«include»',extend:'«extend»',generalization:'Обобщение',related:'Связанная цель'};
  let textCtx;
  function width(s,size){
    if(!textCtx)textCtx=document.createElement('canvas').getContext('2d');
    if(!textCtx) return s.length*size*.57;
    textCtx.font=size+'px Arial';return textCtx.measureText(s).width;
  }
  function wrap(text,max,size){
    const out=[];let line='';
    for(const word of String(text||'').split(/\s+/)){
      if(line && width(line+' '+word,size)>max){out.push(line);line='';}
      if(width(word,size)>max){
        for(const letter of word){if(line && width(line+letter,size)>max){out.push(line);line='';}line+=letter;}
      }else line+=(line?' ':'')+word;
    }
    if(line)out.push(line);return out.length?out:[''];
  }
  function multi(g,lines,x,y,size,weight,color,lineHeight=size+3){
    const t=svg('text',{x,y,fill:color,'text-anchor':'middle','font-size':size,'font-weight':weight});
    lines.forEach((v,i)=>t.append(svg('tspan',{x,dy:i?lineHeight:0},v)));g.append(t);
  }
  function ellipsePlan(n,x,nested=false){
    const lines=wrap(getTitle(n),204,14), codes=wrap(getCode(n),190,12);
    return {n,x,nested,rx:143,ry:Math.max(39,(lines.length*17+codes.length*15+(nested?15:0))/2+15),lines,codes,y:0};
  }
  function ellipse(g,o,focus){
    const n=o.n, cont=focus?svg('g'):svg('a',{href:route(n),'aria-label':getCode(n)+' '+getTitle(n)});
    cont.append(svg('title',{},getCode(n)+' · '+getTitle(n)),svg('ellipse',{cx:o.x,cy:o.y,rx:o.rx,ry:o.ry,fill:focus?'#e7edf9':'#fff',stroke:focus?'#4963a2':'#788eae','stroke-width':focus?2.1:1.6}));
    cont.setAttribute('data-uc-id',n.id);
    if(o.nested)cont.setAttribute('data-child-id',n.id);
    const total=o.codes.length*15+o.lines.length*17+(o.nested?15:0),top=o.y-total/2;
    if(o.nested)multi(cont,['Вложенная цель'],o.x,top+11,11,580,'#536782',15);
    multi(cont,o.codes,o.x,top+(o.nested?15:0)+12,12,700,'#36517d',15);
    multi(cont,o.lines,o.x,top+(o.nested?15:0)+o.codes.length*15+14,14,500,palette.ink,17);
    g.append(cont);
  }
  function actorPlan(a){return {...a,lines:wrap(getTitle(a.node),147,13),x:89,y:0};}
  function actor(g,a){
    const x=a.x,y=a.y,n=a.node;
    const source=window.AKSourceLinks?.webUrl(n.roleSources?.find(r=>r.url)?.url || n.url);
    const cont=a.fallback?svg('g'):svg('a',{href:source || route(n,''),'aria-label':getTitle(n)});
    if(source){cont.setAttribute('target','_blank');cont.setAttribute('rel','noopener noreferrer');}
    cont.append(svg('title',{},[getTitle(n),...a.notes].join(' · ')));
    cont.append(svg('circle',{cx:x,cy:y-18,r:8,fill:'#fff',stroke:palette.ink,'stroke-width':2}));
    cont.append(svg('path',{d:'M'+x+' '+(y-10)+'v20 M'+(x-12)+' '+(y-2)+'H'+(x+12)+' M'+x+' '+(y+10)+'l-10 14 M'+x+' '+(y+10)+'l10 14',fill:'none',stroke:palette.ink,'stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'}));
    multi(cont,a.lines,x,y+42,13,580,palette.ink,15);
    g.append(cont);
  }
  function marker(defs,type,color){
    const m=svg('marker',{id:'ak-uml-'+type,viewBox:'0 0 12 12',refX:'10',refY:'6',markerWidth:'9',markerHeight:'9',orient:'auto-start-reverse'});
    m.append(svg('path',{d:type==='generalization'?'M1 1L11 6L1 11Z':'M1 1L10 6L1 11',fill:type==='generalization'?'white':'none',stroke:color,'stroke-width':1.4}));defs.append(m);
  }
  function refsFor(n,data) {
    const index=new Map(data.nodes.map(x=>[x.id,x])), actors=new Map(), deps=[], related=[], parents=[], children=[], reused=[], usedBy=[];
    for(const e of data.edges){
      if(e.from!==n.id && e.to!==n.id)continue;
      const peer=index.get(e.from===n.id?e.to:e.from);
      if(!peer || peer.id===n.id)continue;
      if(peer.type==='actor'){
        if(!actors.has(peer.id))actors.set(peer.id,{node:peer,notes:new Set()});
        if(e.note)actors.get(peer.id).notes.add(e.note);continue;
      }
      if(peer.type!=='uc')continue;
      if(e.kind==='reuse'){(e.from===n.id?reused:usedBy).push(peer);continue;}
      if(e.kind==='hierarchy'){
        const targets=e.to===n.id?parents:children;
        targets.push(peer);continue;
      }
      const type=relationType(e.kind);if(!type)continue;
      const r={peer,e,type,outgoing:e.from===n.id};
      if(type==='related')related.push(r);else deps.push(r);
    }
    const cmp=(a,b)=>getCode(a.peer).localeCompare(getCode(b.peer),'ru',{numeric:true});
    const result=[...actors.values()].map(a=>({...a,notes:[...a.notes]}));
    result.sort((a,b)=>Number(b.notes.some(t=>/основн|главн/iu.test(t)))-Number(a.notes.some(t=>/основн|главн/iu.test(t))) || getTitle(a.node).localeCompare(getTitle(b.node),'ru'));
    const byNumber=(a,b)=>getCode(a).localeCompare(getCode(b),'ru',{numeric:true});
    return {actors:result, deps:deps.sort(cmp),related:related.sort(cmp),parents:parents.sort(byNumber),children:children.sort(byNumber),reused:reused.sort(byNumber),usedBy:usedBy.sort(byNumber)};
  }
  function box(g,x,y,w,h,title,external){
    g.append(svg('rect',{x,y,width:w,height:h,rx:3,fill:external?'#faf8fc':'#f6f8fc',stroke:palette.boundary,'stroke-width':1.3}));
    const label=wrap(title,w-36,14);
    for(const [i,t] of label.entries())g.append(svg('text',{x:x+14,y:y+23+i*16,'font-size':14,'font-weight':650,fill:palette.ink},t));
  }
  function branch(g,a,target,focus,r,lane) {
    const incoming=!r.outgoing;
    const ex=target.x-target.rx, ey=target.y;
    const sy=focus.y+Math.max(-focus.ry*.43,Math.min(focus.ry*.43,(ey-focus.y)*.13));
    const sx=focus.x+focus.rx*Math.sqrt(1-((sy-focus.y)/focus.ry)**2);
    const bend=sx+(ex-sx)*(.32+lane*.05);
    const color=palette[r.type]||palette.edge;
    const path=svg('path',{d:'M'+sx+' '+sy+' C'+bend+' '+sy+' '+bend+' '+ey+' '+ex+' '+ey,fill:'none',stroke:color,'stroke-width':'1.65'});
    path.setAttribute('data-related-id',r.peer.id);
    if(r.type!=='generalization')path.setAttribute('stroke-dasharray','7 5');
    path.setAttribute(incoming?'marker-start':'marker-end','url(#ak-uml-'+r.type+')');
    path.append(svg('title',{},getCode(r.outgoing?focus.n:target.n)+' '+names[r.type]+' '+getCode(r.outgoing?target.n:focus.n)));
    g.append(path);
    const labelX=ex-49,labelY=ey-9;
    a.append(svg('text',{x:labelX,y:labelY,'text-anchor':'middle',fill:color,'font-size':13,'font-weight':660,stroke:'#fbfcff','stroke-width':4,'paint-order':'stroke'},names[r.type]));
  }
  function diagram(n,actorRows,dependencyRows){
    const gfx=svg('svg',{xmlns:ns,role:'img','font-family':'Arial, sans-serif','aria-label':'Диаграмма UML '+getCode(n)+'. '+getTitle(n)});
    gfx.append(svg('title',{},getCode(n)+' · '+getTitle(n)));
    const defs=svg('defs');for(const t of ['include','extend','generalization'])marker(defs,t,palette[t]||palette.edge);gfx.append(defs);
    const boundaries=svg('g'), wires=svg('g'), labels=svg('g'), symbols=svg('g');
    const grouped=new Map();
    for(const r of dependencyRows){
      const label=component(r.peer);if(!grouped.has(label))grouped.set(label,[]);
      grouped.get(label).push({...ellipsePlan(r.peer,842,r.nested),r});
    }
    const base=component(n), same=grouped.get(base)||[]; grouped.delete(base);
    const roles=actorRows.map(actorPlan), roleH=a=>Math.max(88,62+a.lines.length*15);
    const actorSpace=roles.reduce((sum,a)=>sum+roleH(a),0);
    const focus=ellipsePlan(n,same.length||grouped.size?411:555);
    let cursor=54;
    for(const a of same){a.y=cursor+a.ry;cursor+=2*a.ry+24;}
    const mainH=Math.max(184, cursor+8,actorSpace+38,2*focus.ry+80);
    focus.y=(mainH+25)/2;
    box(boundaries,176,10,826,mainH,base,false);
    const others=[];
    let nextY=mainH+34;
    for(const [name,items] of grouped){
      const labelLines=wrap(name,388,14).length;
      let y=nextY+35+(labelLines-1)*16;
      for(const o of items){o.y=y+o.ry;y+=2*o.ry+18;others.push(o);}
      box(boundaries,635,nextY,367,y-nextY,name,true);nextY=y+15;
    }
    const targets=[...same,...others];
    targets.forEach((o,i)=>{if(o.r.type!=='contained')branch(wires,labels,o,focus,o.r,i);});
    let roleY=(mainH-actorSpace)/2+45;
    roles.forEach(a=>{
      a.y=roleY;roleY+=roleH(a);
      wires.append(svg('path',{d:'M'+(a.x+14)+' '+a.y+' L'+(focus.x-focus.rx)+' '+focus.y,fill:'none',stroke:palette.edge,'stroke-width':1.6}));
      actor(symbols,a);
    });
    ellipse(symbols,focus,true);
    targets.forEach(o=>ellipse(symbols,o,false));
    gfx.setAttribute('viewBox','0 0 1017 '+Math.max(nextY+3,mainH+32));
    gfx.append(boundaries,wires,labels,symbols);return gfx;
  }
  function pageBar(section,tag,count,page,step,update){
    if(count<=step)return;
    const bar=create('div','pager uml-pages');bar.append(create('span','pg-title',tag));
    for(const dir of [-1,0,1]){
      if(!dir){bar.append(create('span','',String(page*step+1)+'–'+Math.min((page+1)*step,count)+' из '+count));continue;}
      const b=create('button','',dir<0?'Назад':'Далее');b.type='button';b.disabled=dir<0?page===0:(page+1)*step>=count;b.addEventListener('click',()=>update(page+dir));bar.append(b);
    }section.append(bar);
  }
  function anchor(n){const l=create('a','',getCode(n)+' · '+getTitle(n));l.href=route(n);return l;}
  function render(container,n,data) {
    const refs=refsFor(n,data);
    const childIds=new Set(refs.children.map(v=>v.id));
    const nested=refs.children.flatMap(peer=>{
      const links=refs.deps.filter(link=>link.peer.id===peer.id);
      return links.length?links.map(r=>({...r,nested:true})):[{peer,type:'contained',nested:true}];
    });
    const relations=[...nested,...refs.deps.filter(r=>!childIds.has(r.peer.id))];
    let actorPage=0,depPage=0;const step=4,relationLimit=Math.max(5,nested.length);
    function draw(){
      container.replaceChildren();
      const head=create('div','section-head');
      if(refs.parents.length){
        const trail=create('div','uml-parent');
        trail.append(create('span','','Вложенная цель сценария'));
        refs.parents.forEach(p=>trail.append(anchor(p)));head.append(trail);
      }
      head.append(create('div','code',[getCode(n),typeof n.uc==='string' && !n.uc.includes(',')?n.uc:''].filter(Boolean).join(' · ')),create('h2','focus-heading',getTitle(n)));
      if(window.AKSourceLinks){const sources=window.AKSourceLinks.panel(n);if(sources)head.append(sources);}
      container.append(head);
      const legend=create('div','uml-legend');
      const items=[['','Ассоциация актора']];
      if(refs.children.length)items.push(['nested','Вложенная цель в иерархии']);
      if(refs.deps.some(e=>e.type==='include'))items.push(['inc','«include» — обязательное включение']);
      if(refs.deps.some(e=>e.type==='extend'))items.push(['ext','«extend» — условное расширение']);
      for(const [cls,t] of items){
        const v=create('span');v.append(create('i',cls),document.createTextNode(t));legend.append(v);
      }
      container.append(legend);
      const visActors=refs.actors.slice(actorPage*step,(actorPage+1)*step), visDeps=relations.slice(depPage*relationLimit,(depPage+1)*relationLimit);
      const wrap=create('div','uml-wrap');wrap.append(diagram(n,visActors,visDeps));container.append(wrap);
      pageBar(container,'Акторы',refs.actors.length,actorPage,step,p=>{actorPage=p;draw();});
      pageBar(container,'Цели на диаграмме',relations.length,depPage,relationLimit,p=>{depPage=p;draw();});
      if(!refs.actors.length && n.actor){const text=create('p','uml-limit','Роль в реестре: '+n.actor);container.append(text);}
      if(refs.actors.length || refs.deps.length){
        const d=create('details','uml-notes'),s=create('summary','','Участники и основания связей'),ul=create('ul','uml-note');
        for(const r of refs.actors){const li=create('li','',getTitle(r.node)+(r.notes.length?' — '+r.notes.join(' · '):''));ul.append(li);}
        for(const r of refs.deps){
          const from=r.outgoing?n:r.peer,to=r.outgoing?r.peer:n;
          const li=create('li');li.append(document.createTextNode(getCode(from)+' '+names[r.type]+' '+getCode(to)+(r.e.note?' — '+r.e.note+' ': ' ')),anchor(r.peer));ul.append(li);
        }
        d.append(s,ul);container.append(d);
      }
      if(refs.children.length){
        const list=create('div','uml-links');list.append(create('h3','','Вложенные самостоятельные цели'));
        for(const child of refs.children){const row=create('div');row.append(anchor(child));if(child.result)row.append(create('span','uml-note',child.result));list.append(row);}
        container.append(list);
      }
      for(const [title,goals] of [['Повторно используемые цели',refs.reused],['Используется в целях',refs.usedBy]]){
        if(!goals.length)continue;
        const list=create('div','uml-links');list.append(create('h3','',title));
        for(const target of goals){const row=create('div');row.append(anchor(target),create('span','uml-note',component(target)));list.append(row);}
        container.append(list);
      }
      if(refs.related.length){
        const rel=create('div','uml-links');rel.append(create('h3','','Связанные цели'));
        for(const r of refs.related){const row=create('div');row.append(anchor(r.peer));if(component(r.peer)!==component(n))row.append(create('span','uml-note',component(r.peer)));rel.append(row);}
        container.append(rel);
      }
    }
    draw();
  }
  window.AKUml={render};
})();
