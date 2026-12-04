import {el,act} from './common.js';
const ns='http://www.w3.org/2000/svg';
function svg(tag,attrs={},text){
  const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text)n.textContent=text;return n;
}
function style(cell){
  const s={};for(const item of (cell.getAttribute('style')||'').split(';')){const p=item.indexOf('=');if(p<0)s[item]=true;else s[item.slice(0,p)]=item.slice(p+1);}return s;
}
function paint(c,fallback){
  if(!c)return fallback;if(c==='none')return 'none';const m=String(c).match(/#[a-f\d]{3,8}/i);return m?m[0]:fallback;
}
function content(cell){
  const raw=(cell.getAttribute('value')||'').replace(/<br\s*\/?>|<\/div>|<\/p>|<\/li>/gi,'\n').replace(/<[^>]*>/g,'');
  const box=el('textarea');box.innerHTML=raw.replace(/</g,'&lt;');return box.value.replace(/\u00a0/g,' ').trim();
}
function wrap(text,cap){
  const lines=[];for(const p of text.split('\n').filter(Boolean)){let line='';for(const w of p.trim().split(/\s+/)){if(line&&line.length+w.length+1>cap){lines.push(line);line=w;}else line+=line?' '+w:w;}if(line)lines.push(line);}return lines;
}
function coords(x){return [Number(x?.getAttribute('x')||0),Number(x?.getAttribute('y')||0)];}
function dimensions(g){return [Number(g?.getAttribute('width')||0),Number(g?.getAttribute('height')||0)];}
function draw(diagram,focus){
  const all=[...diagram.getElementsByTagName('mxCell')], table=new Map(all.map(c=>[c.getAttribute('id'),c])),rects=new Map(),edges=new Map();
  function rect(c){
    if(!c)return null;const id=c.getAttribute('id');if(rects.has(id))return rects.get(id);
    const g=c.querySelector(':scope > mxGeometry'),[cx,cy]=coords(g),[w,h]=dimensions(g), parent=table.get(c.getAttribute('parent'));
    const pr=parent?.getAttribute('vertex')==='1'?rect(parent):null;
    const relative=pr&&g?.getAttribute('relative')==='1';const off=g?.querySelector(':scope > mxPoint[as="offset"]'),[dx,dy]=coords(off);
    const r={x:(pr?.x||0)+(relative?cx*pr.w:cx)+dx,y:(pr?.y||0)+(relative?cy*pr.h:cy)+dy,w,h};rects.set(id,r);return r;
  }
  function boundary(r,other,fx,fy){
    if(!r)return null;const x=r.x+r.w/2,y=r.y+r.h/2;
    if(fx!==undefined&&fy!==undefined)return [r.x+r.w*Number(fx),r.y+r.h*Number(fy)];
    const dx=other[0]-x,dy=other[1]-y,k=1/Math.max(1,Math.abs(dx)/(r.w/2||1),Math.abs(dy)/(r.h/2||1));
    return [x+dx*k,y+dy*k];
  }
  function lineFor(c){
    const s=style(c),g=c.querySelector(':scope > mxGeometry'),a=table.get(c.getAttribute('source')),b=table.get(c.getAttribute('target')),ar=rect(a),br=rect(b);
    const par=table.get(c.getAttribute('parent')),origin=par?.hasAttribute('vertex')?rect(par):null;
    const convert=p=>{const [x,y]=coords(p);return [x+(origin?.x||0),y+(origin?.y||0)];};
    const sp=g?.querySelector(':scope > mxPoint[as="sourcePoint"]'),tp=g?.querySelector(':scope > mxPoint[as="targetPoint"]');
    const way=[...(g?.querySelectorAll('Array[as="points"] > mxPoint')||[])].map(convert);
    let start=ar?[ar.x+ar.w/2,ar.y+ar.h/2]:sp?convert(sp):null,end=br?[br.x+br.w/2,br.y+br.h/2]:tp?convert(tp):null;
    if(!start||!end)return [];
    start=boundary(ar,way[0]||end,s.exitX,s.exitY)||start;end=boundary(br,way.at(-1)||start,s.entryX,s.entryY)||end;
    if(!way.length&&s.edgeStyle?.includes?.('orthogonal')&&Math.abs(start[0]-end[0])>1&&Math.abs(start[1]-end[1])>1){
      const x=(start[0]+end[0])/2;way.push([x,start[1]],[x,end[1]]);
    }
    return [start,...way,end];
  }
  // Compute edge-label positions against the actual routed polyline.
  function pointOn(path,t){
    const lengths=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1]));
    let distance=lengths.reduce((a,b)=>a+b,0)*t;
    for(let i=0;i<lengths.length;i++){if(distance>lengths[i]||!lengths[i]){distance-=lengths[i];continue;}const f=distance/lengths[i];return [path[i][0]*(1-f)+path[i+1][0]*f,path[i][1]*(1-f)+path[i+1][1]*f];}
    return path.at(-1)||[0,0];
  }
  const visible=all.filter(c=>c.hasAttribute('vertex')&&!table.get(c.getAttribute('parent'))?.hasAttribute('edge'));
  const rr=visible.map(rect).filter(r=>r.w||r.h);
  for(const c of all.filter(c=>c.hasAttribute('edge')))edges.set(c.getAttribute('id'),lineFor(c));
  const points=[...edges.values()].flat();let left=Math.min(...rr.map(r=>r.x),...points.map(p=>p[0]))-50,top=Math.min(...rr.map(r=>r.y),...points.map(p=>p[1]))-55;
  const w=Math.max(...rr.map(r=>r.x+r.w),...points.map(p=>p[0]))-left+55,h=Math.max(...rr.map(r=>r.y+r.h),...points.map(p=>p[1]))-top+55;
  const root=svg('svg',{viewBox:[left,top,w,h].join(' '),'aria-label':diagram.getAttribute('name'),role:'img'});root.style.background='white';
  const defs=svg('defs'),arrow=svg('marker',{id:'drawio-preview-end',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto-start-reverse'});
  arrow.append(svg('path',{d:'M0 0 10 5 0 10 2 5Z',fill:'#586470'}));defs.append(arrow);root.append(defs);
  const shapes=svg('g'),wires=svg('g'),texts=svg('g');root.append(shapes,wires,texts);
  function label(c,r,edgeLabel=false){
    const s=style(c),value=content(c);if(!value)return;const font=Math.min(32,Number(s.fontSize)||12);
    const rows=wrap(value,Math.max(7,(r.w||140)/(font*.52))),leftAlign=s.align==='left',x=leftAlign?r.x+3:r.x+(r.w||0)/2;
    const y=s.verticalAlign==='top'?r.y+font+1:r.y+(r.h||0)/2-(rows.length-1)*font*.55+font*.33;
    const label=svg('text',{'font-family':'Arial, sans-serif','font-size':font,fill:paint(s.fontColor,'#293943'),'text-anchor':leftAlign?'start':'middle','font-weight':(Number(s.fontStyle)&1)?'bold':'normal'});
    if(edgeLabel){label.setAttribute('paint-order','stroke');label.setAttribute('stroke','#fff');label.setAttribute('stroke-width','2.8');}
    rows.forEach((v,i)=>label.append(svg('tspan',{x,y:y+i*font*1.12},v)));texts.append(label);
  }
  visible.forEach(c=>{
    const s=style(c),r=rect(c),{x,y,w,h}=r;
    if(!s.group&&!s.text&&w&&h){
      const at={fill:paint(s.fillColor,'#fff'),stroke:paint(s.strokeColor,'#727f87'),'stroke-width':Math.min(4,Number(s.strokeWidth)||1)};
      if(s.dashed==='1')at['stroke-dasharray']='6 4';
      let obj;
      if(s.shape==='cylinder3'){obj=svg('path',{...at,d:'M'+x+' '+(y+6)+' Q '+(x+w/2)+' '+(y-5)+' '+(x+w)+' '+(y+6)+' V '+(y+h-6)+' Q '+(x+w/2)+' '+(y+h+5)+' '+x+' '+(y+h-6)+'Z M'+x+' '+(y+6)+' Q '+(x+w/2)+' '+(y+16)+' '+(x+w)+' '+(y+6)});}
      else if(s.rhombus||s.shape==='rhombus')obj=svg('polygon',{...at,points:[[x+w/2,y],[x+w,y+h/2],[x+w/2,y+h],[x,y+h/2]].map(p=>p.join(',')).join(' ')});
      else if(s.shape==='umlActor'||s.shape==='actor'){
        obj=svg('g',{...at,fill:'none'});obj.append(svg('circle',{cx:x+w/2,cy:y+h*.16,r:Math.min(w,h)*.15}),svg('path',{d:'M'+(x+w/2)+' '+(y+h*.29)+'v'+(h*.38)+'m0 0 '+(-w*.36)+' '+(h*.32)+'m'+(w*.36)+' '+(-h*.32)+'l'+(w*.36)+' '+(h*.32)+'M'+x+' '+(y+h*.44)+'h'+w}));
      }else if(s.shape==='parallelogram')obj=svg('polygon',{...at,points:[[x+w*.15,y],[x+w,y],[x+w*.85,y+h],[x,y+h]].map(p=>p.join(',')).join(' ')});
      else obj=svg('rect',{...at,x,y,width:w,height:h,rx:s.rounded==='1'?5:0});
      shapes.append(obj);
    }
    label(c,r);
  });
  for(const [id,path] of edges){if(path.length<2)continue;const c=table.get(id),s=style(c),a={points:path.map(p=>p.join(',')).join(' '),fill:'none',stroke:paint(s.strokeColor,'#5c6872'),'stroke-width':1.2};
    if(s.endArrow!=='none')a['marker-end']='url(#drawio-preview-end)';if(s.startArrow&&s.startArrow!=='none')a['marker-start']='url(#drawio-preview-end)';if(s.dashed==='1')a['stroke-dasharray']='6 4';wires.append(svg('polyline',a));}
  all.filter(c=>edges.has(c.getAttribute('parent'))).forEach(c=>{
    const path=edges.get(c.getAttribute('parent'));if(!path.length)return;
    const g=c.querySelector('mxGeometry'),[x,y]=coords(g),[ox,oy]=coords(g?.querySelector('mxPoint[as="offset"]'));
    const [px,py]=pointOn(path,Math.min(1,Math.max(0,(x+1)/2)));label(c,{x:px+ox,y:py+oy+y-4,w:0,h:0},true);
  });
  const selectedPath=focus?edges.get(focus):null;
  let selected=focus&&!selectedPath?rects.get(focus):null;
  if(selectedPath?.length){
    const xs=selectedPath.map(q=>q[0]),ys=selectedPath.map(q=>q[1]);selected={x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
    root.append(svg('polyline',{points:selectedPath.map(q=>q.join(',')).join(' '),fill:'none',stroke:'#c25419','stroke-width':4}));
  }
  if(selected&&!selectedPath){const {x,y,w,h}=selected;root.append(svg('rect',{x:x-5,y:y-5,width:Math.max(w,15)+10,height:Math.max(h,15)+10,rx:4,fill:'none',stroke:'#c25419','stroke-width':4}));}
  return {root,selected,left,top,w,h};
}
export function attachSheetView(container,d,focus){
  const data=draw(d,focus),tools=el('div',null,'action-row'),frame=el('div',null,'sheet-preview');
  let scale=1;function set(k){scale=Math.max(1,Math.min(18,k));data.root.style.width=(100*scale)+'%';}
  function center(){if(!data.selected)return;const r=data.selected;set(Math.max(2,Math.min(12,data.w/(frame.clientWidth||600))));
    frame.scrollLeft=(r.x+r.w/2-data.left)/data.w*data.root.clientWidth-frame.clientWidth/2;
    frame.scrollTop=(r.y+r.h/2-data.top)/data.h*data.root.clientHeight-frame.clientHeight/2;}
  tools.append(act('Весь лист',()=>{set(1);frame.scrollTo(0,0);}),act('Увеличить',()=>set(scale*1.7)),act('Уменьшить',()=>set(scale/1.7)));
  if(data.selected)tools.append(act('К объекту',center));
  frame.append(data.root);container.append(tools,frame);if(data.selected)requestAnimationFrame(center);
}
