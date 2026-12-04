// Light is projected with the model. The same city clock drives windows, reflections
// and short responses; pausing the scene also freezes their exact phase.
const NS='http://www.w3.org/2000/svg';
const pigments={
  ice:['#a4fff7','#35d8e6','#177baf'], amber:['#ffe6ad','#ffaf53','#da6247'],
  orchid:['#ffd4ed','#ee83bb','#9365cc']
};
const circuits={station:'ice',factory:'amber',warehouse:'amber',district:'orchid',spire:'ice',watchtower:'ice',highrise:'ice',beacon:'orchid'};
const durations={spire:3100,station:2400,factory:2350,warehouse:2600,district:2500};
const lampDelays={spire:.54,district:.47,station:.40};
let serial=0;
function add(parent,name,attributes={}){
  const node=document.createElementNS(NS,name);
  for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
  parent.append(node);return node;
}
const fmt=n=>n.toFixed(2);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function valueAt(t,from,to){
  if(t<=from||t>=to)return 0;
  return Math.sin(Math.PI*(t-from)/(to-from))**2;
}
function identity(id){
  let h=0;
  for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;
  return h%137;
}
export function reactionDuration(kind){return durations[kind]||0;}

function makeReaction(group,n,kind,height,project,k,paint,request){
  const duration=durations[kind];
  const lampNodes=Array.from(group.querySelectorAll('[data-neo-lamp="'+kind+'"]'));
  if(kind==='district')lampNodes.push(...Array.from(group.querySelectorAll('[data-city-windows]')).slice(0,5));
  const lamps=lampNodes.filter(node=>node.matches('path,circle,ellipse,rect,polyline,polygon')).slice(0,22).map((node,i)=>{
    const glow=node.cloneNode(false);
    for(const key of ['class','id','style','data-neo-lamp','data-neo-tier','data-city-windows'])glow.removeAttribute(key);
    const color=pigments[circuits[kind]][0],stroke=node.getAttribute('stroke');
    if(stroke&&stroke!=='none'){
      glow.setAttribute('stroke',color);glow.setAttribute('stroke-opacity','1');
      glow.setAttribute('stroke-width',Math.max(1.45,Number(node.getAttribute('stroke-width')||1)*1.75));
    }
    if(node.getAttribute('fill')!=='none')glow.setAttribute('fill',color);
    glow.setAttribute('opacity','0');glow.setAttribute('pointer-events','none');glow.setAttribute('aria-hidden','true');
    node.after(glow);
    const tier=node.getAttribute('data-neo-tier');
    return {glow,order:tier!==null?Number(tier)/3:i/Math.max(1,lampNodes.length-1)};
  });
  const point=(u,v,z)=>project([n.x+n.w*u,n.y+n.h*v],z);
  const overlay=add(group,'g',{'pointer-events':'none','aria-hidden':'true','data-neo-response':kind});
  const fork=group.querySelector('[data-neo-lift="fork"]'),liftPixels=point(.6,.86,0)[1]-point(.6,.86,4.2)[1];
  let lens,spotA,spotB;
  if(kind==='spire'||kind==='station'||kind==='factory'){
    if(kind==='spire'){spotA=spotB=point(.502,.515,height);}
    if(kind==='station'){spotA=point(.15,.923,8);spotB=point(.85,.923,8);}
    if(kind==='factory'){spotA=spotB=point(.42,.82,height*.38);}
    const radius=clamp((kind==='spire'?11:8)*k,kind==='spire'?7:4,24);
    lens=add(overlay,'g');
    add(lens,'circle',{r:radius*1.35,fill:paint,opacity:.85});
    if(kind==='spire'){
      const d='M'+fmt(-radius*.9)+' 0H'+fmt(radius*.9)+'M0 '+fmt(-radius*.43)+'V'+fmt(radius*.43);
      add(lens,'path',{d,fill:'none',stroke:'#e8ffff','stroke-width':.85,'stroke-linecap':'round'});
    }
    add(lens,'circle',{r:clamp(k*.8,.7,2.4),fill:'#fff1d2'});
  }
  function finish(){
    for(const {glow} of lamps)glow.remove();
    fork?.removeAttribute('transform');overlay.remove();
  }
  function tick(time,still){
    const t=still ? .5 : clamp((time-request.start)/duration,0,1);
    if(!still&&t>=1){finish();return false;}
    for(const {glow,order} of lamps){
      const offset=order*(lampDelays[kind]??.12);
      const weight=still ? .68 : valueAt(t,offset,offset+(kind==='spire' ? .44 : .51));
      glow.setAttribute('opacity',fmt(weight));
    }
    if(fork)fork.setAttribute('transform','translate(0 '+fmt(-liftPixels*(still ? .55 : valueAt(t,.04,.96)))+')');
    if(lens){
      const path=kind==='station'?t*t*(3-2*t):0;
      const x=spotA[0]+path*(spotB[0]-spotA[0]),y=spotA[1]+path*(spotB[1]-spotA[1]);
      let power=Math.min(1,t*9,(1-t)*9);
      if(kind==='spire')power=valueAt(t,.54,1);
      if(kind==='factory')power=valueAt(t,.13,.89);
      if(still)power=.6;
      lens.setAttribute('transform','translate('+fmt(x)+' '+fmt(y)+')');
      lens.setAttribute('opacity',fmt(power));
    }
    return true;
  }
  return {tick};
}

export function createNightLights(defs,ground,project,options){
  const {k,w,h,fastView,flowSelected,filtered,request,elapsedMs,reducedMotion,paused}=options;
  const prefix='neo-light-'+(++serial)+'-',gradients={},windows=[];
  let pools=0,lastBucket=-1,response=null;
  for(const [name,colors] of Object.entries(pigments)){
    const gradient=add(defs,'radialGradient',{id:prefix+name});
    const core=add(gradient,'stop',{offset:'0%','stop-color':colors[0],'stop-opacity':.82});
    add(gradient,'stop',{offset:'34%','stop-color':colors[1],'stop-opacity':.46});
    add(gradient,'stop',{offset:'77%','stop-color':colors[2],'stop-opacity':.12});
    add(gradient,'stop',{offset:'100%','stop-color':colors[2],'stop-opacity':0});
    gradients[name]={core,fill:'url(#'+prefix+name+')'};
  }
  function lightBuilding(group,n,profile,dim){
    const [kind,height]=profile,circuit=circuits[kind];if(!circuit)return;
    const seed=identity(n.id),paint=gradients[circuit].fill;
    const spire=kind==='spire';
    const point=(u,v,z=0)=>project([n.x+n.w*u,n.y+n.h*v],z);
    const u=spire ? .5 : .48, v=spire ? .75 : .96;
    const anchor=point(u,v);
    const inView=anchor[0]>-90&&anchor[0]<w+90&&anchor[1]>-70&&anchor[1]<h+70;
    if(inView&&!dim&&(!fastView||spire)){
      const radiusX=Math.min(spire?90:72,Math.max(13,n.w*(spire ? .74 : .53)));
      const radiusY=Math.min(spire?54:39,Math.max(8,n.h*(spire ? .60 : .38)));
      const xAxis=point(u+radiusX/n.w,v);
      const yAxis=point(u,v+radiusY/n.h);
      const matrix=[xAxis[0]-anchor[0],xAxis[1]-anchor[1],yAxis[0]-anchor[0],yAxis[1]-anchor[1],...anchor];
      const power=flowSelected||filtered ? .29 : (spire ? .74 : .57);
      const pool=add(ground,'g',{transform:'matrix('+matrix.map(fmt).join(' ')+')',opacity:power});
      add(pool,'ellipse',{cx:0,cy:0,rx:1,ry:1,fill:paint});
      if(!fastView&&k*radiusX>16){
        // Broken glints in the wet apron stay parallel to the street, under its occupants.
        const streaks='M-.57 .08l.28 .015m.14 -.025l.43 .013M-.35 .26l.20 .012m.16 -.025l.24 .01M-.17 .47l.24 .007';
        add(pool,'path',{d:streaks,fill:'none',stroke:pigments[circuit][0],'stroke-width':.025,'stroke-linecap':'round',opacity:.39});
      }
      pools++;
    }
    if(!dim&&!fastView&&windows.length<14){
      const bank=group.querySelector('[data-city-windows]')||group.querySelector('[data-neo-lamp]');
      if(bank)windows.push({node:bank,phase:seed*.68});
    }
    if(request?.id===n.id&&durations[kind]&&(request.still||reducedMotion||elapsedMs-request.start<durations[kind])){
      response=makeReaction(group,n,kind,height,project,k,paint,request);
    }
  }
  function tick(time){
    const bucket=Math.floor(time/150);
    if(bucket!==lastBucket&&(pools||windows.length)){
      const phase=bucket*.15;
      let index=0;
      for(const {core} of Object.values(gradients)){
        core.setAttribute('stop-opacity',fmt(.73+.15*Math.sin(phase*.56+index*2.15)));index++;
      }
      for(const {node,phase:shift} of windows){
        node.setAttribute('opacity',fmt(.77+.21*Math.sin(phase*.63+shift)));
      }
      lastBucket=bucket;
    }
    if(response&&!response.tick(time,request.still||reducedMotion))response=null;
  }
  return {lightBuilding,tick,get moving(){return !paused&&!reducedMotion&&(pools>0||windows.length>0||!!response);}};
}
