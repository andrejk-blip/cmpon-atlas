// The vehicle advances in source-sheet units, so rotation and zoom never change its place in the exchange.
const NS='http://www.w3.org/2000/svg';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const coord=value=>Number(value.toFixed(2));
const endpointEpsilon=.00001;
let nextPaintId=0;

function svg(tag,attrs={},parent){
  const node=document.createElementNS(NS,tag);
  for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
  if(parent)parent.append(node);
  return node;
}

function pointIsFinite(p){return Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);}

function measureRoute(world,screen){
  if(!world||!screen||world.length!==screen.length||world.length<2||!world.every(pointIsFinite)||!screen.every(pointIsFinite))return null;
  const segments=[];
  let length=0,pixelLength=0;
  for(let i=1;i<world.length;i++){
    const worldLength=Math.hypot(world[i][0]-world[i-1][0],world[i][1]-world[i-1][1]);
    if(worldLength<endpointEpsilon)continue;
    const [x,y]=screen[i-1],dx=screen[i][0]-x,dy=screen[i][1]-y,pixels=Math.hypot(dx,dy);
    segments.push({x,y,dx,dy,pixels,worldLength,from:length,to:length+worldLength,pixelFrom:pixelLength});
    length+=worldLength;pixelLength+=pixels;
  }
  if(!segments.length||pixelLength<endpointEpsilon)return null;
  const d=screen.map(([x,y],i)=>(i?'L':'M')+coord(x)+' '+coord(y)).join('');
  return {segments,length,pixelLength,d};
}

function pointOnRoute(route,pos){
  const at=clamp(pos,0,route.length),items=route.segments;
  let left=0,right=items.length-1;
  while(left<right){
    const mid=(left+right)>>1;
    if(items[mid].to<at)left=mid+1;else right=mid;
  }
  const s=items[left],f=(at-s.from)/s.worldLength;
  return {x:s.x+s.dx*f,y:s.y+s.dy*f,pixels:s.pixelFrom+s.pixels*f,segment:s};
}

function heading(route,at,span,direction,here){
  const before=pointOnRoute(route,at-span),after=pointOnRoute(route,at+span);
  let dx=after.x-before.x,dy=after.y-before.y;
  if(Math.abs(dx)+Math.abs(dy)<endpointEpsilon){dx=here.segment.dx;dy=here.segment.dy;}
  return Math.atan2(dy*direction,dx*direction)*180/Math.PI;
}

const palettes={
  data:{glow:'#42eee8',line:'#82fff1',nose:'#e6fff7',body:'#bcf2fa',shadow:'#347991',glass:'#287389',window:'#a2f6ff',tail:'#ffab90'},
  service:{glow:'#ffac61',line:'#ffda96',nose:'#fff1d2',body:'#ffd6a2',shadow:'#a05c68',glass:'#514c69',window:'#f2cfff',tail:'#fa91c1'}
};

function linearPaint(defs,id,stops){
  const gradient=svg('linearGradient',{id,x1:'10%',x2:'76%',y1:'0%',y2:'100%'},defs);
  stops.forEach(([offset,color])=>svg('stop',{offset,'stop-color':color},gradient));
  return 'url(#'+id+')';
}

function shuttle(parent,p,paints,service){
  const shell=svg('g',{},parent);
  if(service){
    svg('path',{d:'M-7.5-2.8 -4.7-4.1 3.7-4.1 7.5-1.6 7.5 2.2 4.7 4.1H-5.8L-7.5 2.5Z',fill:paints.hull,stroke:'#101f32','stroke-width':.85},shell);
    svg('path',{d:'M-5.7-2.8H-.9V2.8H-5.7Z',fill:'#5c4260',stroke:'#c89b99','stroke-width':.45},shell);
    svg('path',{d:'M-4.4-2V2M-2.8-2V2',stroke:'#efc198','stroke-width':.55},shell);
    svg('path',{d:'M1.1-2.95H3.5L6.45-1.25V1.25L3.8 2.65H1.1Z',fill:paints.cabin,stroke:p.window,'stroke-width':.45},shell);
    svg('rect',{x:-1.15,y:-1.45,width:1.55,height:2.9,rx:.5,fill:p.glow},shell);
  }else{
    svg('path',{d:'M-9.5-1.55 -7.3-3.1 -3.1-3.65 3.5-3.5 8.15-1.8 10.1-.55 10.1.55 8.15 1.8 3.5 3.5 -4.7 3.5 -8.7 2.6 -9.5 1.45Z',fill:paints.hull,stroke:'#0b2338','stroke-width':.83},shell);
    svg('path',{d:'M-6.75-1.25 -3.9-2.35 2.7-2.35 6.7-.98 7.5 0 5.85 1.2 2.6 2.05 -3.85 2.05 -6.75 1.15Z',fill:paints.cabin,stroke:p.window,'stroke-width':.48},shell);
    svg('path',{d:'M-2.55-2.13 -2.05 1.94M.15-2.13 .8 1.94M3.3-1.95 4.35 1.52',fill:'none',stroke:'#a4e6f3','stroke-width':.48},shell);
    svg('path',{d:'M-6.6 2.5 1.8 2.87 5.5 2.15',fill:'none',stroke:'#fc97c6','stroke-width':.72,'stroke-linecap':'round'},shell);
  }
  const front=service?7.3:8.5,rear=service?-6.65:-8.05;
  svg('path',{d:'M'+front+' -1.65l3.9 1.65 -3.9 1.65Z',fill:p.glow,opacity:.27},shell);
  svg('path',{d:'M'+front+' -1.3v2.6',stroke:p.nose,'stroke-width':1.32,'stroke-linecap':'round'},shell);
  svg('path',{d:'M'+rear+' -1.7v.7m0 1.9v.7',stroke:p.tail,'stroke-width':.88,'stroke-linecap':'round'},shell);
  return shell;
}

function arrow(parent,p){
  return svg('path',{d:'M0 0 -7.5 -3.7 -5.3 0 -7.5 3.7Z',fill:p.nose,stroke:'#143442','stroke-width':.8,'stroke-linejoin':'round'},parent);
}

function makeRoute(edge){
  const p=edge.dashed?palettes.service:palettes.data;
  const root=svg('g',{'data-transit-edge':edge.id,'pointer-events':'none','aria-hidden':'true'});
  const defs=svg('defs',{},root),prefix='city-transit-'+(++nextPaintId)+'-';
  const paints={
    hull:linearPaint(defs,prefix+'hull',[['0%',p.nose],['49%',p.body],['80%',p.shadow],['100%','#23384a']]),
    cabin:linearPaint(defs,prefix+'cabin',[['0%',p.window],['35%',p.glass],['100%','#183049']])
  };
  const track=svg('g',{fill:'none','stroke-linejoin':'round','stroke-linecap':'round'},root);
  const rails=[
    svg('path',{stroke:p.glow,'stroke-opacity':.21},track),
    svg('path',{stroke:'#0c2032','stroke-opacity':.93},track),
    svg('path',{stroke:p.line},track)
  ];
  const trails=svg('g',{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},root);
  const vehicles=svg('g',{},root),terminals=svg('g',{},root),riders=[];
  const both=edge.start&&edge.end;
  for(const direction of [1,-1]){
    if(direction===1?!edge.end:!edge.start)continue;
    const trail=svg('g',{stroke:p.glow},trails);
    const lines=[svg('path',{'stroke-opacity':.28,'stroke-width':3.7},trail),svg('path',{stroke:p.nose,'stroke-opacity':.91,'stroke-width':1.25},trail)];
    const anchor=svg('g',{'data-transit-vehicle':direction===1?'forward':'reverse'},vehicles);
    const vehicle=shuttle(anchor,p,paints,edge.dashed);
    riders.push({direction,anchor,vehicle,trail,lines,arrow:arrow(terminals,p)});
  }
  const neutral=!riders.length?svg('path',{d:'M0-3.1 3.1 0 0 3.1 -3.1 0Z',fill:'#143241',stroke:p.line,'stroke-width':1.3},vehicles):null;
  return {id:edge.id,root,dashed:edge.dashed,start:edge.start,end:edge.end,both,rails,riders,neutral};
}

function setGeometry(view,route,k){
  const glyph=clamp(.65+.37*Math.sqrt(Math.max(.02,k)),.75,1.52);
  const scale=Math.min(glyph,route.pixelLength/(view.both?29:19)), pen=clamp(glyph,.85,1.16);
  const widths=[7.4,4.2,2.1], pattern=view.dashed?(5.1*pen).toFixed(2)+' '+(3.6*pen).toFixed(2):'none';
  view.rails.forEach((rail,i)=>{
    rail.setAttribute('d',route.d);rail.setAttribute('stroke-width',widths[i]*pen);
    rail.setAttribute('stroke-dasharray',pattern);
  });
  if(view.neutral){
    const mid=pointOnRoute(route,route.length*.5);
    view.neutral.setAttribute('transform','translate('+coord(mid.x)+' '+coord(mid.y)+') scale('+coord(glyph)+')');
  }
  for(const rider of view.riders){
    const forward=rider.direction===1,pos=forward?route.length:0,endpoint=pointOnRoute(route,pos);
    const index=forward?route.segments.length-1:0,s=route.segments[index];
    const direction=Math.atan2(s.dy*rider.direction,s.dx*rider.direction)*180/Math.PI;
    const arrowScale=Math.min(pen,route.pixelLength/(view.both?16:9));
    rider.arrow.setAttribute('transform','translate('+coord(endpoint.x)+' '+coord(endpoint.y)+') rotate('+coord(direction)+') scale('+coord(arrowScale)+')');
    // Two opposing vehicles occupy the two sides of the same highlighted centreline.
    rider.vehicle.setAttribute('transform','scale('+scale.toFixed(3)+') translate(0 '+(view.both?1.18:0)+')');
    rider.tail=Math.min(13*glyph,route.pixelLength*.19);
    for(const line of rider.lines){
      line.setAttribute('d',route.d);
      line.setAttribute('stroke-dasharray',coord(rider.tail)+' '+coord(route.pixelLength+rider.tail*2+10));
    }
  }
}

function easeTravel(t){
  // Constant cruising speed with matching acceleration and braking at the terminals.
  const ramp=.13;
  if(t<ramp)return t*t/(2*ramp*(1-ramp));
  if(t>1-ramp){const tLeft=1-t;return 1-tLeft*tLeft/(2*ramp*(1-ramp));}
  return (t-ramp*.5)/(1-ramp);
}

function placeRiders(view,route,time,frozen){
  const travel=Math.max(2100,route.length/85*1000),boarding=290,arrival=460,cycle=boarding+travel+arrival+150;
  const turnSpan=Math.min(route.length*.09,9*route.length/route.pixelLength);
  for(const rider of view.riders){
    const forward=rider.direction===1,phase=(time+travel*(forward?.19:.37)+boarding)%cycle;
    const t=clamp((phase-boarding)/travel,0,1),progress=easeTravel(t);
    const d=(forward?progress:1-progress)*route.length,at=pointOnRoute(route,d);
    const angle=heading(route,d,turnSpan,rider.direction,at);
    const opacity=frozen?1:clamp(Math.min(phase/boarding,1-(phase-boarding-travel)/arrival),0,1);
    rider.anchor.setAttribute('transform','translate('+coord(at.x)+' '+coord(at.y)+') rotate('+coord(angle)+')');
    rider.anchor.setAttribute('opacity',coord(opacity));
    rider.trail.setAttribute('stroke-dashoffset',coord(-(forward?at.pixels-rider.tail:at.pixels)));
    rider.trail.setAttribute('opacity',coord(opacity*(frozen?.52:1)));
  }
}

/** Mount into the foreground of the existing city. SourceScene owns the single animation clock. */
export function createTransit(){
  let view=null,route=null,playhead=0,last=null,frozen=false;
  function advance(now){
    if(!Number.isFinite(now))return;
    if(last!==null&&!frozen)playhead+=Math.max(0,now-last);
    last=now;
  }
  function clear(){
    view?.root.remove();
    view=null;route=null;playhead=0;last=null;frozen=false;
  }
  return {
    mount(host,edge,points,k=1,{elapsedMs,reducedMotion=false,paused=false}={}){
      const next=edge&&!edge.annotation&&host?measureRoute(edge.pts,points):null;
      if(!next){clear();return;}
      if(!view||view.id!==edge.id||view.dashed!==edge.dashed||view.start!==edge.start||view.end!==edge.end){
        clear();view=makeRoute(edge);
      }
      if(view.root.parentNode!==host)host.append(view.root);
      route=next;advance(elapsedMs);frozen=!!(reducedMotion||paused);
      setGeometry(view,route,k);placeRiders(view,route,playhead,frozen);
    },
    tick(elapsedMs){
      if(!view)return;
      advance(elapsedMs);
      if(!frozen&&view.riders.length)placeRiders(view,route,playhead,false);
    },
    get moving(){return !!(view?.riders.length&&!frozen&&route.pixelLength>3);},
    clear
  };
}
