// Only the scene's elapsed time advances these fixtures. Each projection owns its
// own players, so map, catalogue miniature and the next camera pose stay independent.
const NS='http://www.w3.org/2000/svg';
const players=new WeakMap();
export const fmt=n=>n.toFixed(2);
export const between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
export const path=points=>'M'+points.map(pt=>fmt(pt[0])+','+fmt(pt[1])).join('L');
export const closed=points=>path(points)+'Z';

export function child(parent,tag,attributes={}){
  const el=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);
  parent.append(el);
  return el;
}

export function spireClock(p){
  if(p.realtime)return null;
  const marker=p.element('g',{'data-spire-life':'','pointer-events':'none','aria-hidden':'true'});
  const figures=[],banks=Array.from({length:9},()=>[]);
  let lastFigures=-1,lastLights=-1;
  function tick(ms){
    const frame=Math.floor(ms/40),sample=Math.floor(ms/120);
    if(frame!==lastFigures){
      for(const draw of figures)draw(ms);
      lastFigures=frame;
    }
    if(sample!==lastLights){
      for(let i=0;i<banks.length;i++){
        if(!banks[i].length)continue;
        // A bank rises and settles at its own rate. Lit and dark holds separate
        // neighbouring offices, and the zero-slope fades avoid a strobe.
        const period=9800+i*1297,t=(ms/period+i*.381966)%1;
        const shoulder=t<.18?t/.18:t<.48?1:t<.68?(.68-t)/.20:0;
        const lit=shoulder*shoulder*(3-2*shoulder);
        const opacity=fmt(.14+.82*lit);
        for(const node of banks[i])if(node.getAttribute('opacity')!==opacity)node.setAttribute('opacity',opacity);
      }
      lastLights=sample;
    }
  }
  return {
    figure(draw){figures.push(draw);},
    lights(node,circuit){banks[circuit%banks.length].push(node);},
    still(){if(figures.length||banks.some(bank=>bank.length)){players.set(marker,tick);tick(p.elapsedMs||0);}}
  };
}

export function mountSpireLife(buildings,elapsedMs=0,options={}){
  const live=[];
  for(const marker of buildings.querySelectorAll('[data-spire-life]')){
    const tick=players.get(marker);
    if(tick){tick(elapsedMs);live.push(tick);}
  }
  if(!live.length)return null;
  const moving=!options.paused&&!options.reducedMotion&&!options.fastView;
  return {moving,tick(ms){if(moving&&buildings.style?.display!=='none')for(const step of live)step(ms);}};
}
