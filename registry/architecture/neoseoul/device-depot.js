import {cutPlan,material as M} from '../neoseoul-geometry.js?v=cutaway1';

// Physical layout of one 75 × 31 source lot. Each bay has one tracked picker, one
// reserved shelf slot and one charging cradle. The tablet moves with the gripper.
const W=75,H=31,period=15400;
const point=([x,y,z])=>[x/W,y/H,z];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=t=>t*t*(3-2*t);
function sample(keys,t){
  for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){
    const [a,v]=keys[i-1],[b,w]=keys[i];return mix(v,w,smooth((t-a)/(b-a)));
  }
  return keys.at(-1)[1];
}
const slot=[15.8,8,14.18],out=[15.8,12.25,14.18],raised=[20,16,15.2];
const dock=[24.5,23,7.36],above=[24.5,22.8,11.25];
// The tool only moves the tablet after closing its jaws, and only leaves it
// after it is supported by a shelf or the cradle. The dock has a side connector.
const transfer=[
  [0,slot],[.12,slot],[.20,out],[.30,raised],[.37,above],[.425,dock],
  [.695,dock],[.75,above],[.83,raised],[.90,out],[.955,slot],[1,slot]
];
const jaws=[
  [0,[1.35,1.05]],[.05,[0,1.05]],[.105,[0,0]],[.425,[0,0]],
  [.455,[0,1]],[.487,[1.9,1]],[.64,[1.9,1]],[.675,[0,1]],
  [.695,[0,0]],[.955,[0,0]],[.98,[0,1.05]],[1,[1.35,1.05]]
];
const plugTravel=[[0,[0]],[.47,[0]],[.505,[1]],[.602,[1]],[.637,[0]],[1,[0]]];
const amber={side:'#bc7141',top:'#efb46f',dark:'#875641',edge:'#eacf9e'};
const blue={side:'#44848e',top:'#8bd7d1',dark:'#365c71',edge:'#b1e4dc'};
const metal={side:'#577383',top:'#adc5c8',dark:'#374b59',edge:'#d0dfd9'};
const graphite={side:'#273b4a',top:'#425d69',dark:'#162b38',edge:'#7c969a'};
const dark=['#425763','#344a58','#243844','#607782'];
const shell=['@steelRoof','#587380','#385363','#7996a0'];
const trim=['#dea16b','#a36846','#764a3b','#e2b68a'];
const teal=['#72a5aa','#447c85','#385968','#83b6bd'];
const box=(p,x0,y0,x1,y1,z0,z1,m,style)=>p.box(x0/W,y0/H,x1/W,y1/H,z0,z1,m,style);
const line=(p,pts,col,width)=>p.line(pts.map(point),col,width);
const face=(p,pts,col,edge,width)=>p.face(pts.map(point),col,edge,width);
const fmt=p=>p.map(c=>c.toFixed(2)).join(',');
const offset=(a,d)=>a.map((v,i)=>v+d[i]);
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=p=>{const m=Math.hypot(...p)||1;return p.map(v=>v/m);};
function cuboid(emit,x,y,z,w,d,h,m){
  const ring=[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]];
  const lo=ring.map(q=>[...q,z]),hi=ring.map(q=>[...q,z+h]);
  emit(hi,m.top);emit(lo.slice().reverse(),m.dark);
  for(let i=0;i<4;i++){const j=(i+1)%4;emit([lo[i],lo[j],hi[j],hi[i]],i===1||i===2?m.side:m.dark);}
}
function link(emit,from,to,r0,r1,metal,sides=5){
  const dir=unit(minus(to,from)),a=unit(cross(Math.abs(dir[2])>.94?[0,1,0]:[0,0,1],dir)),b=cross(dir,a);
  const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
    const t=i*Math.PI*2/sides;
    return p.map((c,j)=>c+r*(a[j]*Math.cos(t)+b[j]*Math.sin(t)));
  });
  const lo=ring(from,r0),hi=ring(to,r1);
  for(let i=0;i<sides;i++){const j=(i+1)%sides;emit([lo[i],lo[j],hi[j],hi[i]],i===0?metal.top:i<3?metal.side:metal.dark);}
  emit(hi,metal.edge);emit(lo.reverse(),metal.dark);
}
function display(emit,center,live,detail){
  // The screen leans against the shelf back at the same angle as its connector.
  const at=(x,z,thick=0)=>[center[0]+x,center[1]-.12*z+thick,center[2]+z];
  const outline=(w,h)=>[[-w+.23,-h],[-w,-h+.23],[-w,h-.23],[-w+.23,h],[w-.23,h],[w,h-.23],[w,-h+.23],[w-.23,-h]];
  const profile=outline(2.46,1.98),front=profile.map(([x,z])=>at(x,z,.20)),rear=profile.map(([x,z])=>at(x,z,-.20));
  emit(rear.slice().reverse(),'#647d85');emit(front,'#132b38');
  for(let i=0;i<8;i++){
    const j=(i+1)%8;emit([rear[i],rear[j],front[j],front[i]],i<4?'#b9cbca':'#647f88');
  }
  emit(outline(2.18,1.62).map(([x,z])=>at(x,z,.225)),live?'#448a92':'#355b72');
  if(detail){
    emit([at(-1.9,-1.34,.235),at(-1.9,1.37,.235),at(-.63,1.37,.235),at(-1.43,-1.34,.235)],live?'#6da8a6':'#51758a');
    emit([at(-.59,1.79,.235),at(-.59,1.85,.235),at(.59,1.85,.235),at(.59,1.79,.235)],'#b9c9bf');
  }
  if(!live)return;
  // A segmented battery is legible even when the small scene is paused.
  for(let i=0;i<3;i++){
    const x=-1.05+i*.74;
    emit([at(x,-.38,.25),at(x,.36,.25),at(x+.54,.36,.25),at(x+.54,-.38,.25)],'#c6ffe0');
  }
}
function rack(p,origin,colour){
  const x=origin,front=10.05,columns=[5.55,15.8,26.05];
  const enclosure=()=>{
    box(p,x+.26,1.7,x+31.5,3.8,4.12,18.75,dark);
    if(p.co<=0){
      const grilles=[];
      for(let j=0;j<3;j++)for(let i=0;i<4;i++){
        const a=x+2.5+j*10.0,b=9+i*1.35;grilles.push([[a,1.68,b],[a+5.25,1.68,b]]);
      }
      p.strokes(grilles.map(s=>s.map(point)),'#6d8b94',.82);
    }
  };
  const stock=()=>{
    for(const level of [4.85,11.65]){
      box(p,x+.30,3.83,x+31.4,front,level-.60,level,shell);
      for(const [i,c] of columns.entries()){
        const empty=level>10&&i===1;
        const restY=empty?8:7.6;
        box(p,x+c-2.67,restY-.35,x+c+2.67,restY+.66,level,level+.55,dark);
        if(!empty){
          const at=[x+c,7.6,level+2.53];
          display((poly,paint)=>p.face(poly.map(point),paint,null,0,true),at,false,p.detail===2);
        }
        if(p.detail)line(p,[[x+c-3,front+.075,level-.29],[x+c-1.6,front+.075,level-.29]],empty?'#edb573':'#b0dfcb',.96);
      }
    }
    for(const u of [.55,10.55,20.92,31.12])
      box(p,x+u-.22,3.9,x+u+.22,front-.30,4.25,18.50,dark);
  };
  p.layer([[.5,2.4/H,enclosure],[.5,7.3/H,stock]]);
  // The open rack overhang shades the slots. Thin lights under the lip reveal
  // the backing and side walls without a solid front masking its interior.
  box(p,x+.10,1.60,x+31.7,7.25,18.55,19.65,colour);
  box(p,x+1.00,1.85,x+30.8,4.6,19.67,20.12,shell);
  line(p,[[x+.5,7.26,19.08],[x+31.1,7.26,19.08]],'#e4e6bc',1.12);
}
function station(p,x,accent){
  const u=x+dock[0];
  box(p,u-4.9,20.5,u+6.6,25.9,4.11,4.88,dark);
  box(p,u-3.1,21.9,u+3.1,24.45,4.89,5.27,M.alloy);
  for(const d of [-1,1])box(p,u+2.64*d-.19,22.35,u+2.64*d+.19,23.7,5.28,6.42,M.zinc);
  box(p,u+5.15,21.45,u+6.5,24.15,4.89,7.75,shell);
  if(p.detail){
    line(p,[[u-3.5,25.92,4.52],[u+.27,25.92,4.52]],accent,.94);
    line(p,[[u-4.2,21.05,4.92],[u-4.2,25.1,4.92]],'#b9c3aa',.7);
  }
}
// A pair of cantilever trusses, a rack bridge and return cases make the two
// cells one distribution hall while leaving the charging aisle open from above.
function endTruss(p,x,finish){
  for(const y of [2.4,25.9]){
    box(p,x-.9,y-1.0,x+.9,y+1.0,4.11,4.95,dark);
    box(p,x-.42,y-.46,x+.42,y+.46,4.95,18.75,shell);
  }
  box(p,x-.60,1.87,x+.60,26.55,18.68,19.36,shell);
  box(p,x-.79,1.72,x+.79,26.65,20.18,20.92,finish);
  const braces=[];
  for(let i=0;i<5;i++){
    const a=2.05+i*4.85;
    braces.push([[x,a,19.32],[x,a+2.42,20.20],[x,a+4.85,19.32]]);
  }
  p.strokes(braces.map(b=>b.map(point)),'#9bafb4',.84);
  for(const y of [13,22])line(p,[[x-.56,y-1.0,18.64],[x-.56,y+1.0,18.64]],'#ffe0a2',1.06);
}
function returnCases(p){
  box(p,35.35,20.3,39.75,26.3,4.12,4.75,M.zinc);
  for(const z of [4.78,6.52]){
    box(p,35.55,20.63,39.54,25.86,z,z+1.60,shell);
    box(p,35.42,20.52,39.63,25.98,z+1.15,z+1.47,dark);
    line(p,[[37,26.0,z+1.31],[38.1,26.0,z+1.31]],'#e0c49d',.94);
  }
}
function robot(emit,t,colour,detail){
  const tablet=sample(transfer,t),[lift,gap]=sample(jaws,t);
  const connected=sample(plugTravel,t)[0],working=t>=.505&&t<=.602;
  const cx=tablet[0]-2.3,cy=16.1;
  cuboid(emit,cx,cy,4.18,5.8,4.2,1.23,graphite);
  cuboid(emit,cx,cy,5.41,5.25,3.80,.91,colour);
  if(detail){
    for(const dx of [-1.87,1.87])for(const dy of [-1.86,1.86]){
      const axle=[cx+dx,cy+dy,4.99];link(emit,offset(axle,[0,-.32,0]),offset(axle,[0,.32,0]),.76,.76,graphite,6);
    }
    cuboid(emit,cx-1.25,cy+1.93,5.68,1.6,.12,.32,{...metal,side:'#a5fae7'});
  }
  const base=[cx+.18,cy,6.31],shoulder=[cx+.18,cy,8.52];
  link(emit,base,shoulder,1.42,1.06,metal,6);
  // A high pivot lets the elbow pass below the raised lip and over the cradle.
  const reach=tablet[1]-cy,elbow=[cx-1.45,cy+reach*.48,tablet[2]+3.95+lift*.43];
  const wrist=[tablet[0],tablet[1]+.06,tablet[2]+2.53+lift];
  link(emit,shoulder,elbow,.82,.61,colour);
  link(emit,elbow,wrist,.62,.40,metal);
  link(emit,offset(elbow,[-.76,0,0]),offset(elbow,[.76,0,0]),.81,.81,colour,6);
  cuboid(emit,wrist[0],wrist[1],wrist[2]-.26,5.92+gap*.5,.86,.54,graphite);
  for(const direction of [-1,1]){
    const fx=wrist[0]+direction*(2.61+gap*.73);
    cuboid(emit,fx,wrist[1]-.12,wrist[2]-2.28,.34,.81,2.25,metal);
    cuboid(emit,fx-direction*.13,wrist[1]-.12,wrist[2]-2.3,.39,.86,.56,graphite);
  }
  if(detail){
    cuboid(emit,cx-1.43,cy+.47,6.30,1.82,1.72,1.64,colour);
    cuboid(emit,cx-1.43,cy+1.36,6.91,1.38,.13,.61,graphite);
    for(const d of [-.35,.35])cuboid(emit,cx-1.43+d,cy+1.45,7.12,.28,.13,.18,{...metal,side:'#aeffe6'});
  }
  display(emit,tablet,working,detail);
  const x=dock[0]+4.98-connected*1.95,y=dock[1],z=dock[2]-.33;
  link(emit,[x-.56,y,z],[x+.42,y,z],.27,.45,metal,6);
  cuboid(emit,x+.54,y,z-.41,.84,.97,.84,colour);
  if(detail){
    const c1=[dock[0]+5.98,21.35,6.12],c2=[dock[0]+6.2,20.78,5.5],c3=[x+1.33,21.22,5.25],c4=[x+1.16,y,z];
    link(emit,c1,c2,.20,.20,graphite,4);
    link(emit,c2,c3,.20,.20,graphite,4);
    link(emit,c3,c4,.20,.20,graphite,4);
  }
  cuboid(emit,dock[0]+5.83,23.15,7.76,.75,.9,.15,working?{...metal,top:'#9affc2'}:{...metal,top:'#f2b976'});
}
function workingBay(p,x,colour,phase,detail){
  const emitWorld=(poly,col)=>p.face(poly.map(([u,v,z])=>point([x+u,v,z])),col);
  if(p.orbitMesh){
    robot(emitWorld,((p.elapsedMs||0)/period+phase)%1,colour,detail);return;
  }
  const root=p.element('g',{'pointer-events':'none','data-depot-picker':phase?'east':'west'});
  const zero=p.point([0,0,0]),up=p.point([0,0,1]);
  const sz=Math.min(1,Math.abs(up[1]-zero[1])/p.k),sy=Math.sqrt(Math.max(0,1-sz*sz));
  let nodes=[],last=-Infinity;
  p.animate(ms=>{
    if(ms>=last&&ms-last<(p.detail===2?42:p.detail?76:152))return;
    last=ms;
    const visible=[];
    robot((pts,col)=>{
      const screen=pts.map(([u,v,z])=>p.point(point([x+u,v,z])));
      let area=0,depth=0;
      for(let i=0;i<pts.length;i++){
        const q=screen[i],r=screen[(i+1)%pts.length],v=pts[i];
        area+=q[0]*r[1]-q[1]*r[0];depth+=(v[0]*p.si+v[1]*p.co)*sz+v[2]*sy;
      }
      if(area>.001)visible.push({col,depth:depth/pts.length,screen});
    },((ms/period+phase)%1),colour,detail);
    visible.sort((a,b)=>a.depth-b.depth);
    for(const [idx,f] of visible.entries()){
      let item=nodes[idx];
      if(!item){item=p.element('polygon',{'stroke-linejoin':'round'});root.append(item);nodes.push(item);}
      item.setAttribute('points',f.screen.map(fmt).join(' '));
      if(item.getAttribute('fill')!==f.col){item.setAttribute('fill',f.col);item.setAttribute('stroke',f.col);}
      item.setAttribute('stroke-width','.28');
    }
    while(nodes.length>visible.length)nodes.pop().remove();
  });
}
export function drawDeviceDepot(p,top){
  p.pavement();
  box(p,1.22,1.1,73.75,29.8,3.8,4.1,M.zinc,{roof:'#3f5260'});
  p.floorLevel?.(4.10);
  const cells=[
    [2.15/W,.46,()=>endTruss(p,2.15,trim)],[72.95/W,.46,()=>endTruss(p,72.95,teal)],
    [.5,.75,()=>returnCases(p)],
    [.49,.09,()=>{
      box(p,33.5,2.1,40.5,4.35,18.85,19.55,shell);
      for(const x of [34.3,36.4,38.5])line(p,[[x,2.1,19.58],[x+.6,4.3,19.58]],'#8ea3a0',.7);
    }]
  ];
  for(const [x,colour,finish,phase] of [[3,amber,trim,0],[39.8,blue,teal,.52]]){
    const cx=(x+16)/W;
    for(const y of [14.3,17.92])line(p,[[x+2.3,y,4.18],[x+29.33,y,4.18]],'#9aaeb0',.86);
    if(p.detail){
      const stripes=[];
      for(let i=0;i<8;i++){
        const a=x+2.2+i*3.48;stripes.push([[a,27.05,4.16],[a+1,26.40,4.16]]);
      }
      p.strokes(stripes.map(s=>s.map(point)),'#d7ad72',.83);
      line(p,[[x+1.1,27.89,4.16],[x+30.88,27.89,4.16]],'#8f9b9b',.65);
    }
    cells.push([cx,.21,()=>rack(p,x,finish)],
      [cx,.74,()=>station(p,x,colour.top)],
      [cx,.55,()=>workingBay(p,x,colour,phase,p.detail>0)]);
  }
  p.layer(cells);
}
