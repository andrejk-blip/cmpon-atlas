const ns='http://www.w3.org/2000/svg';
function svg(tag, attrs, value){
  const n=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,v);
  if(value!==undefined)n.textContent=value;
  return n;
}
function lines(value,limit,max=3){
  const result=[]; let current='';
  for(const word of value.split(/\s+/)){
    if(current&&current.length+word.length+1>limit){result.push(current);current=word;}else current=current?current+' '+word:word;
  }
  if(current)result.push(current);
  if(result.length>max){result.length=max;result[max-1]=result[max-1].replace(/[,. ]+$/,'')+'…';}
  return result;
}
const color={data:'#287b79',service:'#597caa',relation:'#8b62a0'};
const dash={data:'',service:'7 4',relation:'2 4'};
function link(layer,d,type,both=false){
  const a={d,fill:'none',stroke:color[type],'stroke-width':1.7,'marker-end':'url(#arch-end-'+type+')'};
  if(dash[type])a['stroke-dasharray']=dash[type];if(both)a['marker-start']='url(#arch-end-'+type+')';
  layer.append(svg('path',a));
}
function text(g,x,y,content,cls){
  g.append(svg('text',{x,y,class:cls},content));
}
function active(g,action,title){
  g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',title);
  g.append(svg('title',{},title));g.addEventListener('click',action);
  g.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();action();}});
}
export class Plan{
  constructor(box,callbacks){this.box=box;this.cb=callbacks;this.zoom=1;this.overview=false;}
  setModel(model){this.model=model;this.byId=new Map(model.nodes.map(n=>[n.id,n]));this.group=new Map(model.groups.map(g=>[g.id,g]));}
  setState(state){this.state=state;if(state.view==='plan')this.render();}
  reset(){this.zoom=1;this.overview=true;this.render();}
  fit(){this.zoom=1;this.render();}
  scale(k){this.zoom=Math.max(.65,Math.min(2.4,this.zoom*k));this.render();}
  focus(){this.overview=false;this.zoom=1;}
  render(){
    const saved=this.box.querySelector('.plan-scroll'), oldX=saved?.scrollLeft||0,oldY=saved?.scrollTop||0;
    this.box.replaceChildren();const bar=document.createElement('div');bar.className='plan-bar';
    const make=(name,action,pressed)=>{const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(pressed));b.onclick=action;return b;};
    bar.append(make('Вся схема',()=>{this.overview=true;this.zoom=1;this.render();},this.overview),make('Связи узла',()=>{this.overview=false;this.zoom=1;this.render();},!this.overview));
    const key=document.createElement('div');key.className='line-key';
    for(const [t,label] of [['data','Данные'],['service','Техническая'],['relation','Смысловая']]){const e=document.createElement('span');e.className=t;e.textContent=label;key.append(e);}bar.append(key);this.box.append(bar);
    const scroller=document.createElement('div');scroller.className='plan-scroll';this.box.append(scroller);
    const diagram=svg('svg',{class:'blueprint-drawing',role:'group','aria-label':this.overview?'Обзор функциональных областей':'Связи выбранного компонента'});
    const defs=svg('defs');for(const mode of Object.keys(color)){const marker=svg('marker',{id:'arch-end-'+mode,viewBox:'0 0 8 8',refX:6.5,refY:4,markerWidth:6,markerHeight:6,orient:'auto-start-reverse'});marker.append(svg('path',{d:'M0 0 L8 4 L0 8 Z',fill:color[mode]}));defs.append(marker);}diagram.append(defs);
    const height=this.overview?this.drawOverview(diagram):this.drawNode(diagram);
    diagram.setAttribute('viewBox','0 0 840 '+height);diagram.style.width='max('+Math.round(100*this.zoom)+'%, '+Math.round((this.overview?650:710)*this.zoom)+'px)';
    scroller.append(diagram);scroller.scrollLeft=oldX;scroller.scrollTop=oldY;
  }
  card(layer,{x,y,w=225,h=70,node,label,primary=false,edge=null,cb}){
    const g=svg('g',{class:'plan-node'+(node&&this.state.isDim(node)?' dimmed':'')});
    const group=this.group.get(node?.group);const top=group?.color||'#83c9cb';
    g.append(svg('rect',{x,y,width:w,height:h,rx:9,fill:primary?'#163c4b':'#ffffff',stroke:primary?'#317d81':'#b8cbd1','stroke-width':primary?2:1.2}));
    g.append(svg('rect',{x:x+2,y:y+11,width:4,height:h-22,rx:2,fill:top}));
    const titleLines=lines(label||node.short,primary?21:25,2);
    titleLines.forEach((s,i)=>text(g,x+14,y+23+i*17,s,primary?'mid-label':'node-label'));
    let yy=y+23+titleLines.length*17;
    if(edge)for(const l of lines(edge.label,33,2)){text(g,x+14,yy,l,'edge-type');yy+=15;}
    else if(primary)for(const l of lines(node.zone||group.title,24,2)){text(g,x+14,yy,l,'mid-sub');yy+=15;}
    const match=node&&this.state.roleMatch(node);
    if(match==='operation')g.append(svg('circle',{cx:x+w-10,cy:y+10,r:4,fill:'#cca343'}));
    if(match==='scenario')g.append(svg('path',{d:'M'+(x+w-10)+' '+(y+5)+'l5 5-5 5-5-5Z',fill:'#ac79c6'}));
    active(g,cb||(()=>this.cb.select(node.id)),(node?.title||label)+(edge?' · '+edge.label:''));layer.append(g);
  }
  drawNode(root){
    const node=this.byId.get(this.state.selected)||this.model.nodes[0];
    const edges=this.model.edges.filter(e=>this.state.edgeVisible(e)&&(e.source===node.id||e.target===node.id));
    const left=edges.filter(e=>e.target===node.id),right=edges.filter(e=>e.source===node.id);
    const n=Math.max(left.length,right.length,2),gap=84,top=46,h=n*gap+62,mid=top+(n-1)*gap/2+34;
    text(root,20,25,'Входящие связи','column-label');text(root,321,25,'Выбранный узел','column-label');text(root,592,25,'Исходящие связи','column-label');
    const cardW=228,centerX=319,centerW=198,curves=svg('g'),cards=svg('g');root.append(curves,cards);
    [left,right].forEach((list,k)=>{
      if(!list.length){text(cards,k?601:20,mid,'Связей этого вида нет','edge-type');return;}
      list.forEach((e,i)=>{
        const id=k?e.target:e.source,other=this.byId.get(id),x=k?592:18,y=mid-(list.length-1)*gap/2-34+i*gap;
        const yy=y+36, hub=mid+(i-(list.length-1)/2)*Math.min(8,50/list.length);
        const d=k?'M '+(centerX+centerW)+' '+hub+' C 557 '+hub+' 557 '+yy+' '+(x-3)+' '+yy:'M '+(x+cardW+2)+' '+yy+' C 282 '+yy+' 282 '+hub+' '+(centerX-3)+' '+hub;
        link(curves,d,e.type,e.bidirectional);
        this.card(cards,{x,y,w:cardW,h:73,node:other,edge:e});
      });
    });
    this.card(cards,{x:centerX,y:mid-44,w:centerW,h:88,node,primary:true,cb:()=>this.cb.inspect()});
    return h;
  }
  drawOverview(root){
    const coords={suppliers:[30,70],preparation:[309,46],field:[590,70],register:[30,240],results:[309,270],support:[590,240]};
    const groups=this.model.groups,links=new Map(), curves=svg('g'),cards=svg('g');root.append(curves,cards);
    for(const e of this.model.edges.filter(e=>this.state.edgeVisible(e))){
      const a=this.byId.get(e.source).group,b=this.byId.get(e.target).group;if(a===b)continue;
      const key=[a,b].sort().join('|');if(!links.has(key))links.set(key,{a,b,t:e.type,n:0,back:false});
      const v=links.get(key);v.n++;if(e.type==='data')v.t='data';if(v.a===b||e.bidirectional)v.back=true;
    }
    const position=(g,i)=>coords[g]||[30+(i%3)*280,70+Math.floor(i/3)*165];
    for(const v of links.values()){
      const a=position(v.a,groups.findIndex(g=>g.id===v.a)),b=position(v.b,groups.findIndex(g=>g.id===v.b));
      const dx=b[0]-a[0],dy=b[1]-a[1],side=Math.abs(dx)>Math.abs(dy)*1.8;
      const start=[a[0]+106+(side?Math.sign(dx)*107:0),a[1]+42+(!side?Math.sign(dy)*43:0)];
      const end=[b[0]+106-(side?Math.sign(dx)*109:0),b[1]+42-(!side?Math.sign(dy)*45:0)];
      const far=side&&Math.abs(dx)>400;
      const d=far?'M '+start+' Q '+((start[0]+end[0])/2)+' '+(a[1]<180?-65:435)+' '+end:'M '+start+' C '+start[0]+' '+((start[1]+end[1])/2)+' '+end[0]+' '+((start[1]+end[1])/2)+' '+end;
      link(curves,d,v.t,v.back);
    }
    groups.forEach((g,i)=>{
      const [x,y]=position(g.id,i),nodes=this.model.nodes.filter(n=>n.group===g.id),box=svg('g',{class:'plan-node'+(this.state.area&&this.state.area!==g.id?' dimmed':'')});
      box.append(svg('rect',{x,y,width:212,height:84,rx:9,fill:'#fff',stroke:'#9cafb9'}));
      box.append(svg('rect',{x:x+12,y:y+13,width:16,height:5,rx:2,fill:g.color}));
      lines(g.title,24,2).forEach((l,j)=>text(box,x+12,y+38+j*15,l,'node-label'));
      text(box,x+12,y+70,'Узлов в области: '+nodes.length,'edge-type');
      active(box,()=>this.cb.openGroup(g.id),g.title);cards.append(box);
    });
    return 374;
  }
}
