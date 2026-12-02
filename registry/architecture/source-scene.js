import {bounds,flatPlate,nativePlate,placeName} from './source-book.js';

const NS='http://www.w3.org/2000/svg';
const colors={system:'#65d9df',channel:'#66cad5',gateway:'#f4bb72',secure:'#b3a5e3',open:'#83c8ad',group:'#7e9cad'};
const dark='#10212e';
const create=(name,attrs={},text)=>{
  const e=document.createElementNS(NS,name);
  for(const [k,v] of Object.entries(attrs))if(v!=null)e.setAttribute(k,v);
  if(text!==undefined)e.textContent=text;
  return e;
};
const pt=([x,y])=>x.toFixed(2)+','+y.toFixed(2);
const points=arr=>arr.map(pt).join(' ');
const polygon=(root,arr,attrs)=>root.appendChild(create('polygon',{points:points(arr),...attrs}));
const polyline=(root,arr,attrs)=>root.appendChild(create('polyline',{points:points(arr),fill:'none',...attrs}));
const caps=(v,min,max)=>Math.min(max,Math.max(min,v));
function tone(hex,k){return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');}
function crop(s,n){return s.length>n?s.slice(0,n-1).trimEnd()+'…':s;}
const priorities=['ГИС ЦАП','Защищённый канал','Шлюз с обезличиванием','Защищённый контур','СДР (открытый контур)','ЕРН','СУР (Система управления ресурсами)','Сбор','Обработка','Портал ОСИ/ЕМИСС 2.0','ЛК сотрудника','ЛК респондента','АД и БД','ХД','Мониторинг','Витрина НСУД','ЕСИА','Сайт ТОГС'];
const shortTitle={'СУР (Система управления ресурсами)':'СУР','Портал ОСИ/ЕМИСС 2.0':'Портал ОСИ / ЕМИСС','Переписчик регистратор (временный персонал)':'Переписчик / регистратор','Управление доступом (IAM)':'IAM','ЛК на ЕПГУ (перечень анкет, статусы, достижения)':'ЛК на ЕПГУ','Базовый массив (ТВМН) + выборочные совокупности':'Базовый массив','РП (реестр показателей) +реестр вопросов':'Реестр показателей','Проектирование + конструктор анкет':'Проектирование'};
function resolveColor(n){
  if(n.kind==='frame')return colors[n.frame]||colors.group;
  if(n.externalColor)return '#e5a89d';
  if(n.kind==='actor')return '#e4cb98';
  if(n.kind==='document')return '#b5c5d0';
  if(n.kind==='store')return '#92bfda';
  if(n.frames?.some(f=>f.frame==='secure'))return '#beb2df';
  if(n.frames?.some(f=>f.frame==='gateway'))return '#edc283';
  if(n.inside===false)return '#a2b3c9';
  return '#91c9ce';
}
function footprint(n,margin=0){
  return [[n.x+margin,n.y+margin],[n.x+n.w-margin,n.y+margin],[n.x+n.w-margin,n.y+n.h-margin],[n.x+margin,n.y+n.h-margin]];
}
function splitLabel(s,width,max=6){
  const words=s.split(/\s+/),lines=[''];for(const w of words){const k=lines.length-1,old=lines[k];if(old&&old.length+1+w.length>width){lines.push(w);}else lines[k]=old?old+' '+w:w;}
  if(lines.length>max){lines.length=max;lines[max-1]=crop(lines[max-1],Math.max(3,width-1))+'…';}
  return lines;
}
export class SourceScene{
  constructor(svg,cb){
    this.svg=svg;this.cb=cb;this.view='city';this.zoom=1;this.origin=[0,0];this.angle=-.15;this.pitch=.86;
    this.focusRect=null;this.pick='';this.pointer=new Map();this.flowMode='all';this.state={};this.scheduled=0;
    new ResizeObserver(()=>this.invalidate()).observe(svg);
    this.events();
  }
  async setSheet(sheet){
    this.sheet=sheet;this.plate=null;this.focusRect=null;this.origin=[0,0];this.zoom=1;this.angle=-.15;this.pitch=.86;
    this.invalidate();
    if(sheet.main){const plate=await flatPlate(sheet);if(this.sheet===sheet&&plate){this.plate=plate;this.invalidate();}}
  }
  setState(s){this.state=s;this.view=s.view;this.pick=s.cell||'';this.invalidate();}
  invalidate(){if(!this.scheduled)this.scheduled=requestAnimationFrame(()=>{this.scheduled=0;this.draw();});}
  reset(){this.focusRect=null;this.zoom=1;this.origin=[0,0];this.angle=-.15;this.pitch=.86;this.invalidate();}
  focus(n){
    if(!n){this.reset();return;}
    const r=n.pts?bounds(n.pts.map(([x,y])=>({x,y,w:0,h:0}))):n;
    const minSide=this.sheet.bounds.w*.13;
    this.focusRect={x:r.x+r.w/2-Math.max(r.w*1.16,minSide)/2,y:r.y+r.h/2-Math.max(r.h*1.18,minSide*.66)/2,w:Math.max(r.w*1.16,minSide),h:Math.max(r.h*1.18,minSide*.66)};
    this.zoom=1;this.origin=[0,0];this.invalidate();
  }
  scale(k,p){
    const old=this.zoom;this.zoom=caps(old*k,.55,32);
    if(p){const ratio=this.zoom/old;
      this.origin=this.origin.map((o,i)=>p[i]-(p[i]-o)*ratio);
    }
    this.invalidate();
  }
  turn(k){this.angle+=k;this.invalidate();}
  events(){
    const s=this.svg;let movement=null;
    const local=e=>{const r=s.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
    const target=e=>e.target.closest?.('[data-cell]')?.getAttribute('data-cell');
    s.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      const p=local(e);this.pointer.set(e.pointerId,p);
      if(this.pointer.size===1){movement={start:p,last:p,moved:false,cell:target(e),rotate:e.altKey||e.shiftKey||this.cb.rotate()};}
      else if(movement)movement.moved=true;
      s.setPointerCapture(e.pointerId);this.cb.tip(null);
    });
    s.addEventListener('pointermove',e=>{
      const p=local(e);
      if(!this.pointer.has(e.pointerId)){
        this.cb.tip(target(e),p[0],p[1]);return;
      }
      const prev=[...this.pointer.values()];this.pointer.set(e.pointerId,p);
      if(!movement)return;
      if(this.pointer.size===2){
        const curr=[...this.pointer.values()],distance=q=>Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]);
        this.scale(distance(curr)/Math.max(1,distance(prev)));movement.moved=true;return;
      }
      const [x,y]=movement.last,dx=p[0]-x,dy=p[1]-y;
      if(Math.hypot(p[0]-movement.start[0],p[1]-movement.start[1])>4)movement.moved=true;
      if(movement.moved){
        if(movement.rotate&&this.view==='city'){this.angle+=dx*.005;this.pitch=caps(this.pitch+dy*.004,.42,1.42);}
        else{this.origin[0]+=dx;this.origin[1]+=dy;}
        this.invalidate();
      }
      movement.last=p;
    });
    const up=(e,cancel)=>{
      if(!this.pointer.has(e.pointerId))return;this.pointer.delete(e.pointerId);
      if(!cancel&&movement&&!movement.moved&&movement.cell)this.cb.pick(movement.cell);
      if(this.pointer.size){movement.last=[...this.pointer.values()][0];movement.start=movement.last;movement.moved=true;}else movement=null;
    };
    s.addEventListener('pointerup',e=>up(e,false));s.addEventListener('pointercancel',e=>up(e,true));
    s.addEventListener('pointerleave',()=>this.cb.tip(null));
    s.addEventListener('wheel',e=>{
      if(!e.ctrlKey&&!s.contains(document.activeElement)&&document.activeElement!==s)return;
      e.preventDefault();const p=local(e);this.scale(Math.exp(-Math.sign(e.deltaY)*.15),[p[0]-this.width/2,p[1]-this.height/2]);
    },{passive:false});
    s.addEventListener('keydown',e=>{
      const id=target(e);if((e.key==='Enter'||e.key===' ')&&id){e.preventDefault();this.cb.pick(id);return;}
      if(['+','=','-','Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();
        if(e.key==='Home')this.reset();else if(['+','=','-'].includes(e.key))this.scale(e.key==='-'?.83:1.2);
        else if(this.view==='city'&&['ArrowLeft','ArrowRight'].includes(e.key))this.turn(e.key==='ArrowLeft'?-.13:.13);
        else{const [x,y]={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key];this.origin[0]+=x;this.origin[1]+=y;this.invalidate();}
      }
    });
  }
  draw(){
    const sheet=this.sheet,svg=this.svg,w=svg.clientWidth,h=svg.clientHeight;
    if(!sheet||!w||!h)return;this.width=w;this.height=h;
    const flat=this.view==='plan';
    if(flat&&!sheet.main&&!this.plate){try{this.plate=nativePlate(sheet);}catch{this.plate={fallback:true,...sheet.bounds};}}
    const r=this.focusRect||(flat&&this.plate?this.plate:sheet.bounds);
    const yaw=flat?0:this.angle,sy=flat?1:Math.sin(this.pitch),sz=flat?0:Math.cos(this.pitch);
    const co=Math.cos(yaw),si=Math.sin(yaw),sizeW=Math.abs(co)*r.w+Math.abs(si)*r.h,sizeH=(Math.abs(si)*r.w+Math.abs(co)*r.h)*sy;
    const k=Math.min((w-(flat?10:w<500?24:48))/Math.max(sizeW,1),(h-(flat?12:65))/Math.max(sizeH,1))*this.zoom;
    const cx=r.x+r.w/2,cy=r.y+r.h/2,ox=w/2+this.origin[0],oy=h/2+this.origin[1]+(flat?0:8);
    const project=([x,y],z=0)=>[ox+((x-cx)*co-(y-cy)*si)*k,oy+(((x-cx)*si+(y-cy)*co)*sy-z*sz)*k];
    const depth=n=>(n.x+n.w/2)*si+(n.y+n.h/2)*co;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.dataset.sheet=sheet.key;svg.dataset.view=this.view;
    const root=create('g');const defs=create('defs');root.append(defs);
    const def=(id,col)=>{
      const m=create('marker',{id,viewBox:'0 0 8 8',refX:7,refY:4,markerWidth:5.2,markerHeight:5.2,orient:'auto-start-reverse'});
      m.append(create('path',{d:'M0 0 8 4 0 8 2 4Z',fill:col}));defs.append(m);
    };
    for(const [s,c] of Object.entries({wire:flat?'#485a60':'#8baebb',active:flat?'#a44714':'#ffce83',service:flat?'#556686':'#97a5ce'}))def('arrow-'+s,c);
    for(const [frame,angle,step] of [['secure',-43,8],['gateway',43,8],['channel',-43,13]]){
      const p=create('pattern',{id:'hatch-'+frame,patternUnits:'userSpaceOnUse',width:step,height:step,patternTransform:'rotate('+angle+')'});
      p.append(create('path',{d:'M0 0V'+step,stroke:colors[frame],'stroke-width':frame==='secure'?1.5:1,'stroke-opacity':.3,'stroke-dasharray':frame==='channel'?'3 3':null}));defs.append(p);
    }
    const grid=create('g'),ground=create('g'),links=create('g'),buildings=create('g'),labels=create('g');root.append(grid,ground,links,buildings,labels);
    const photo=flat&&this.plate&&!this.plate.fallback&&this.flowMode==='all'&&!this.state.filtered;
    if(photo){
      const b=this.plate,tl=project([b.x,b.y]);
      if(b.native){
        const layer=create('g',{transform:'translate('+(ox-cx*k)+' '+(oy-cy*k)+') scale('+k+')','pointer-events':'none'});
        layer.append(b.native);ground.append(layer);
      }else{
        this.backdrop ||= create('image',{'pointer-events':'none'});const image=this.backdrop;
        for(const [key,value] of Object.entries({href:b.url,x:tl[0],y:tl[1],width:b.w*k,height:b.h*k}))image.setAttribute(key,value);ground.append(image);
      }
    }
    if(!flat){
      const r=sheet.bounds,step=Math.max(50,Math.round(r.w/35/25)*25),loX=Math.floor((r.x-r.w)/step)*step,loY=Math.floor((r.y-r.h)/step)*step;
      for(let x=loX;x<r.x+r.w*2;x+=step)polyline(grid,[[x,loY],[x,r.y+r.h*2]].map(p=>project(p,-8)),{stroke:'#8fb8bd','stroke-opacity':.09,'stroke-width':.8});
      for(let y=loY;y<r.y+r.h*2;y+=step)polyline(grid,[[loX,y],[r.x+r.w*2,y]].map(p=>project(p,-8)),{stroke:'#8fb8bd','stroke-opacity':.09,'stroke-width':.8});
    }
    const candidates=[];
    function tag(g,id,title){g.setAttribute('data-cell',id);g.setAttribute('role','button');g.setAttribute('aria-label',title);g.setAttribute('tabindex','-1');}
    function labelCandidate(n,loc,level,frame=false){
      if(!n.label)return;
      candidates.push({n,loc,level,frame});
    }
    for(const n of sheet.frames){
      const a=footprint(n),tint=resolveColor(n),active=n.id===this.pick;
      const fs=n.frame==='system',sub=n.frame!=='group',high=fs?10:4;
      const g=create('g');tag(g,n.id,n.label||'Область на листе');ground.append(g);
      if(!photo&&!flat)for(let i=0;i<4;i++){const j=(i+1)%4;polygon(g,[project(a[i],-high),project(a[j],-high),project(a[j]),project(a[i])],{fill:tone(tint,fs?.32:.23),stroke:tone(tint,.48),'stroke-width':.65});}
      const top=a.map(p=>project(p));
      polygon(g,top,{fill:photo?'transparent':flat?fs?'#fbfdfd':'#ebf2f2':fs?'#1e404e':n.frame==='secure'?'#34334b':n.frame==='gateway'?'#3e3b32':n.frame==='channel'?'#20474e':n.frame==='open'?'#254843':'#2a414e',stroke:active?'#e79231':photo?'none':flat?'#62767b':tint,'stroke-width':fs?2.7:1.05,'stroke-dasharray':!fs&&sub?'6 4':null});
      if(!photo&&['channel','secure','gateway'].includes(n.frame))polygon(g,top,{fill:'url(#hatch-'+n.frame+')','pointer-events':'none'});
      if(!photo&&n.label)labelCandidate(n,project([n.x+Math.min(16,n.w*.035),n.y+Math.min(15,n.h*.1)]),fs?990:sub?850:240,true);
    }
    const edgeSelected=sheet.edges.find(e=>e.id===this.pick);
    const related=e=>(!!this.pick&&(e.source===this.pick||e.target===this.pick||e===edgeSelected))||this.state.routeEdges?.has(e.id);
    for(const e of sheet.edges){
      const interest=related(e), chosen=e.id===this.pick;
      if(!this.state.edgeVisible(e)||this.flowMode==='none'||(this.flowMode==='focus'&&!interest))continue;
      const path=e.pts.map(p=>project(p,flat?0:1.5)),g=create('g');tag(g,e.id,e.label||'Соединение исходного листа');links.append(g);
      const sty=interest?'active':e.dashed?'service':'wire';
      const opacity=interest?1:flat?.9:.65;
      if(!photo||interest)polyline(g,path,{stroke:interest?(flat?'#b0511e':'#ffce83'):e.dashed?(flat?'#66748b':'#9eaac9'):(flat?'#52616a':'#93b7c1'),
        'stroke-width':interest?2.4:flat?1.05:1.05,'stroke-opacity':opacity,'stroke-dasharray':e.dashed?'4 3':null,
        'marker-start':e.start?'url(#arrow-'+sty+')':null,'marker-end':e.end?'url(#arrow-'+sty+')':null});
      if(interest&&!flat&&(e.end||e.start))polyline(g,e.start&&!e.end?[...path].reverse():path,{class:'current-flow',stroke:'#fff8df','stroke-width':2.8,'stroke-dasharray':'3 42','pointer-events':'none'});
      polyline(g,path,{stroke:'transparent','stroke-width':7,'pointer-events':'stroke'});
      if(!photo&&(chosen||k>.89||!sheet.main&&flat))for(const t of e.children.length?e.children:e.label?[{text:e.label,x:e.lx,y:e.ly}]:[]){
        const [x,y]=project([t.x,t.y]);labels.append(create('text',{x,y,fill:flat?'#374750':'#dde8e3',class:'flow-text','font-size':caps(11*k,8,15),'text-anchor':'middle',stroke:flat?'white':dark,'stroke-width':3,'paint-order':'stroke','pointer-events':'none'},crop(t.text,95)));
      }
    }
    const visible=sheet.nodes.filter(n=>n.kind!=='frame'&&!n.caption).sort((a,b)=>depth(a)-depth(b));
    for(const n of visible){
      if(!n.w&&!n.h&&n.kind==='note'&&!n.label)continue;
      const isSel=n.id===this.pick,dim=this.state.isDim(n),col=resolveColor(n);
      const g=create('g',{opacity:dim?.24:1});tag(g,n.id,placeName(n));buildings.append(g);
      const a=footprint(n),foot=a.map(p=>project(p)),middle=[n.x+n.w/2,n.y+n.h/2];
      if(n.kind==='note'){
        if(!photo&&(flat||!sheet.main||k>1)&&n.label){const p=project(middle);labelCandidate(n,p,15);}
        continue;
      }
      const frameChild=n.parent!=='1'&&sheet.byId.get(n.parent);
      const towers={collect:52,process:43,monitor:52,publish:34,design:46,portal:37,analytics:42,interviewer:32,respondent:32,gate:40};
      const height=flat?0:frameChild?4:n.kind==='actor'?18:n.kind==='store'?35:n.kind==='document'?5:towers[n.model]||Math.min(35,Math.max(9,Math.min(n.w*.22,n.h*.47)));
      const roof=a.map(p=>project(p,height));
      if(photo){polygon(g,foot,{fill:isSel?'#e8b05233':'transparent',stroke:isSel?'#b8581c':'none','stroke-width':2.3});}
      else if(n.kind==='actor'){
        const [x,y]=project(middle,height);const size=caps(n.h*k*(flat?.38:.5),5,27);
        g.append(create('ellipse',{cx:x,cy:y+size*.7,rx:size*.52,ry:size*.19,fill:flat?'#a7b3b5':'#081e26',opacity:.8}));
        const body='M'+x+' '+(y-size*.34)+'v'+(size*.66)+'m0 0l'+(-size*.37)+' '+(size*.44)+'m'+(size*.37)+' '+(-size*.44)+'l'+(size*.37)+' '+(size*.44)+'M'+(x-size*.46)+' '+(y-size*.12)+'h'+(size*.92);
        g.append(create('path',{d:body,fill:'none',stroke:flat?'#424f54':col,'stroke-width':caps(size*.112,1.1,3),'stroke-linecap':'round'}),create('circle',{cx:x,cy:y-size*.56,r:size*.22,fill:flat?'#fff':tone(col,.55),stroke:flat?'#404b52':col,'stroke-width':1.2}));
        polygon(g,foot,{fill:'transparent',stroke:isSel?'#ffe2a2':'none'});
      }else if(n.kind==='store'){
        const ring=(z)=>Array.from({length:28},(_,i)=>{const a=i/28*2*Math.PI;return project([middle[0]+Math.cos(a)*n.w*.5,middle[1]+Math.sin(a)*n.h*.42],z);});
        if(flat){polygon(g,foot,{fill:'#fff',stroke:'#6f7a82','stroke-width':.9});}
        else {const low=ring(0),upper=ring(height);
          for(let i=0;i<28;i++){const j=(i+1)%28;polygon(g,[low[i],low[j],upper[j],upper[i]],{fill:tone(col,.45+.12*Math.sin(i/28*Math.PI*2)),stroke:tone(col,.42),'stroke-width':.55});}
          for(const z of [height*.28,height*.65])polygon(g,ring(z),{fill:'none',stroke:tone(col,.75),'stroke-width':.55});
          polygon(g,upper,{fill:tone(col,.79),stroke:isSel?'#ffe8ae':col,'stroke-width':isSel?2:1.05});
        }
      }else{
        if(!flat){
          for(let i=0;i<4;i++){const j=(i+1)%4,dx=(a[i][0]+a[j][0])/2-middle[0],dy=(a[i][1]+a[j][1])/2-middle[1];
            if(dx*si+dy*co<-.00001)continue;
            polygon(g,[foot[i],foot[j],roof[j],roof[i]],{fill:tone(col,i%2?.40:.53),stroke:tone(col,.62),'stroke-width':.65});
            if(n.kind==='document'||n.h<35||k<.18)continue;
            const faceLength=Math.hypot(a[j][0]-a[i][0],a[j][1]-a[i][1]),bays=Math.min(10,Math.floor(faceLength/17));
            for(let u=0;u<bays;u++){const p=t=>[a[i][0]+(a[j][0]-a[i][0])*t,a[i][1]+(a[j][1]-a[i][1])*t];
              polyline(g,[project(p((u+.20)/bays),height*.62),project(p((u+.77)/bays),height*.62)],{stroke:tone(col,.9),'stroke-width':caps(height*k*.10,.6,2.4)});}
          }
        }
        polygon(g,roof,{fill:flat?(n.externalColor?'#fad9d5':'#fff'):tone(col,n.kind==='document'?.8:.76),stroke:isSel?'#ffd78b':flat?(n.externalColor?'#ae4132':'#53646a'):tone(col,.98),'stroke-width':isSel?2.3:.85,'stroke-dasharray':n.dashed?'4 2':null});
        if(!flat&&towers[n.model]&&n.kind==='node'){
          const inset=Math.min(n.w,n.h)*.17,cap=footprint(n,inset),top=cap.map(p=>project(p,height+Math.min(12,height*.25))),bottom=cap.map(p=>project(p,height));
          for(let i=0;i<4;i++){const j=(i+1)%4;polygon(g,[bottom[i],bottom[j],top[j],top[i]],{fill:tone(col,i%2?.54:.65),stroke:tone(col,.72),'stroke-width':.45});}
          polygon(g,top,{fill:tone(col,.89),stroke:col,'stroke-width':.6});
        }else if(!flat&&n.w>60&&n.h>43&&n.kind==='node'){
          const inset=Math.min(7,n.w*.08,n.h*.12);polygon(g,footprint(n,inset).map(p=>project(p,height+.9)),{fill:'none',stroke:tone(col,.9),'stroke-width':.8});
        }
      }
      if(!photo&&n.label){
        let s=priorities.indexOf(n.label);s=s<0?100:650-s*9;
        labelCandidate(n,project(middle,height),isSel?1010:s);
      }
      if(isSel&&!photo){polygon(g,foot,{fill:'none',stroke:'#ffdf9a','stroke-width':2.1});}
      const role=this.state.roleMatch(n);
      if(role){const [x,y]=project(a[1],height+2);
        if(role==='operation')g.append(create('circle',{cx:x,cy:y,r:3.4,fill:'#ffe08c',stroke:'#343f53'}));
        else polygon(g,[[x,y-4],[x+4,y],[x,y+4],[x-4,y]],{fill:'#d7b1ee',stroke:'#343f53'});}
    }
    const occupied=[];
    for(const entry of candidates.sort((a,b)=>b.level-a.level)){
      const {n,level,frame}=entry;
      if(this.state.isDim(n)&&level<800)continue;
      let [x,y]=entry.loc;const selected=n.id===this.pick;
      let name=shortTitle[n.label]||n.label;
      if(!sheet.main&&!frame&&flat&&k>.35)name=n.label;
      if(photo||!name||x<-32||x>w+32||y<-16||y>h+16)continue;
      const isScope=frame&&n.frame!=='group';
      const font=flat?caps(k*13,8,17):isScope?(n.frame==='system'?15:11.5):caps(8.7+k*2,8.9,14);
      let title=(flat&&!sheet.main&&k>.40)?splitLabel(name,Math.max(12,n.w*k/(font*.52)),6):[crop(name,selected||k>1?54:31)];
      const lineH=font*1.13;
      const width=Math.min(w-6,Math.max(12,...title.map(v=>v.length*font*.57))+(isScope?15:7));
      const height=title.length*lineH+(isScope?7:3);
      if(frame){x+=width*.50+2;y+=height*.50+1;}
      else if(!flat)y-=.5;
      const anchorX=x,anchorY=y;
      x=caps(x,width/2+3,w-width/2-3);
      const positions=(!flat&&!frame&&level>=510)?[[0,0],[0,-height-4],[0,height+4],[width*.3,-height-3]]:[[0,0]];
      const boxAt=(xx,yy)=>[xx-width/2-2,yy-height/2-1,xx+width/2+2,yy+height/2+1];
      const free=positions.find(([dx,dy])=>{const r=boxAt(x+dx,y+dy);return selected||!occupied.some(b=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]);});
      if(!free)continue;x+=free[0];y+=free[1];const rect=boxAt(x,y);
      if(!flat&&Math.abs(y-anchorY)>8)polyline(labels,[[anchorX,anchorY],[x,y]],{stroke:'#b6cfd3','stroke-width':.75,'pointer-events':'none'});
      if(x+width/2<1||x-width/2>w-1)continue;
      occupied.push(rect);const tagGroup=create('g',{'pointer-events':'none'});labels.append(tagGroup);
      if(isScope||selected||!flat&&level>=100){tagGroup.append(create('rect',{x:x-width/2,y:y-height/2,width,height,rx:isScope?3:2,fill:selected?'#fee0a5':flat?'#eef4f3':isScope?'#153b49':'#0d2430','fill-opacity':isScope||selected?.97:.88,stroke:isScope?resolveColor(n):'none','stroke-width':1}));}
      const text=create('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','font-size':font,'font-weight':isScope||selected?700:550,fill:selected?'#3d321f':flat?'#233745':isScope?resolveColor(n):'#e2f1f0'});
      title.forEach((v,i)=>text.append(create('tspan',{x,y:y+(i-(title.length-1)/2)*lineH},v)));tagGroup.append(text);
    }
    svg.replaceChildren(root);
  }
}
