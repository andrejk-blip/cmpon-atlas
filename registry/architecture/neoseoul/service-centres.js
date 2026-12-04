import {material as M, cutPlan} from '../neoseoul-geometry.js?v=sky1';

// A roof lantern, open atrium and continuous glass curtain make the counter hall visible from above.
const stone=['#ddd5be','#aa9e8d','#867e82','#c6bdad'];
const timber=['#dfad79','#ac745b','#815848','#e7c495'];
const umber=['#78565c','#60434d','#423440','#8e7173'];
const schemes={
  public:{accent:'#f2a76e',metal:['#d6996d','#a3664c','#795045','#e4b58e'],seats:'#5aada4',stations:2},
  staff:{accent:'#76e5d6',metal:['#7fc4b9','#498b89','#345d66','#b1e0cf'],seats:'#cd855e',stations:3},
  epgu:{accent:'#9dc9ff',metal:['#85aaca','#577d9f','#43567b','#b2cfe7'],seats:'#b990bd',stations:2}
};
function serviceType(n){
  const name=n.label||n.title||'';
  if(n.model==='epgu'||/ЕПГУ/i.test(name))return 'epgu';
  if(n.model==='interviewer'||/сотрудник|переписчик|интервьюер|супервайзер/i.test(name))return 'staff';
  return 'public';
}

// All moving details use the city's elapsed clock. Translate world distances through the active camera.
function visitor(p,x,y,z,look,action,updates){
  const {coat,skin,hair,seated}=look, height=look.height||(seated?7.3:9.2), skirt=look.skirt;
  const u=Math.min(.022,Math.max(.011,look.width||.017));
  if(p.orbitMesh){
    const shoe=['#344658','#2c3948','#212a39','#354352'];
    const cloth=[coat,coat,coat,coat],face=[skin,skin,skin,skin];
    for(const dx of [-u*.46,u*.46]){
      const knee=seated?.03:0;
      p.box(x+dx-u*.21,y+knee-.012,x+dx+u*.21,y+knee+.012,z,z+height*.43,shoe);
      if(seated)p.box(x+dx-u*.24,y-.009,x+dx+u*.24,y+knee+.01,z+height*.32,z+height*.45,shoe);
    }
    p.box(x-u,y-.017,x+u,y+.017,z+height*.39,z+height*.77,cloth);
    p.box(x-u*.65,y-.012,x+u*.65,y+.012,z+height*.77,z+height,face);
    return;
  }
  const [cx,base]=p.point([x,y,z]),[,head]=p.point([x,y,z+height]);
  const h=Math.max(2.1,base-head),w=h*.32, hu=h*.105;
  // The cut of the coat, the head and the trousers stay readable at a few projected pixels.
  const at=(a,b)=>(cx+a*w).toFixed(2)+','+(base-b*h).toFixed(2);
  const shape=(d,fill)=>p.element('path',{d,fill,'pointer-events':'none'});
  const shoes=seated?shape('M'+at(-.32,.46)+'L'+at(.36,.46)+' '+at(.69,.33)+' '+at(.63,.035)+' '+at(.89,.01)+' '+at(.87,-.015)+' '+at(.38,-.015)+' '+at(.38,.25)+' '+at(.01,.29)+' '+at(.10,.055)+' '+at(.32,.02)+' '+at(.26,-.005)+' '+at(-.19,.01)+' '+at(-.40,.33)+'Z','#30404d'):shape('M'+at(-.33,.46)+'L'+at(.3,.46)+' '+at(.36,.03)+' '+at(.56,.015)+' '+at(.52,-.005)+' '+at(.10,-.005)+' '+at(-.015,.32)+' '+at(-.17,.015)+' '+at(-.56,.012)+' '+at(-.45,.055)+'Z','#30404d');
  const body=shape('M'+at(-.43,.72)+'Q'+at(0,.84)+' '+at(.38,.72)+'L'+at(.53,.46)+' '+at(.36,.41)+' '+at(.20,.61)+' '+at(skirt?.47:.35,.34)+' '+at(skirt?-.48:-.32,.34)+' '+at(-.23,.56)+' '+at(-.38,.42)+' '+at(-.52,.47)+'Z',coat);
  const face=p.element('circle',{cx,cy:base-h*.885,r:hu,fill:skin,'pointer-events':'none'});
  const cap=shape('M'+at(-.34,.88)+'Q'+at(-.37,1.04)+' '+at(.02,1.015)+'Q'+at(.34,1.01)+' '+at(.32,.91)+'L'+at(-.13,.94)+'Z',hair);
  const parts=[shoes,body,face,cap];
  if(seated&&p.detail){
    parts.push(shape('M'+at(-.06,.53)+'L'+at(.32,.52)+' '+at(.72,.60)+' '+at(.39,.66)+'Z','#f4e3bf'));
  }
  if(p.detail===2&&look.bag){
    parts.push(shape('M'+at(.30,.58)+'L'+at(.52,.49)+' '+at(.60,.28)+' '+at(.29,.27)+' '+at(.22,.47)+'Z',look.bag));
  }
  if(!action||!p.detail)return;
  const end=p.point([x+action.dx,y+action.dy,z]),dx=end[0]-cx,dy=end[1]-base;
  updates.push(ms=>{
    const t=((ms/action.period+(action.phase||0))%1+1)%1;
    const v=t<.43?t/.43:t<.60?1:t<.92?1-(t-.60)/.32:0;
    const s=v*v*(3-2*v),step=(v>0&&v<1)?Math.abs(Math.sin(v*Math.PI*5))*h*.027:0;
    const transform='translate('+(dx*s).toFixed(2)+' '+(dy*s-step).toFixed(2)+')';
    for(const part of parts)part.setAttribute('transform',transform);
  });
}
const people=[
  {coat:'#285e6c',skin:'#e6ab83',hair:'#342c35'},
  {coat:'#df925d',skin:'#996348',hair:'#2a2633',bag:'#693e51'},
  {coat:'#ae739c',skin:'#f4cbaa',hair:'#5e4545',skirt:true},
  {coat:'#7fa5b7',skin:'#b78068',hair:'#2e2e39',bag:'#b89468'},
  {coat:'#e0bd79',skin:'#c9906c',hair:'#413337'}
];

function bench(p,x,y,col){
  p.box(x-.078,y-.026,x+.078,y+.028,5.7,7.2,[col,col,'#435565',col]);
  p.line([[x-.072,y-.029,6.6],[x-.072,y-.029,9.3],[x+.072,y-.029,9.3],[x+.072,y-.029,6.6]],'#637c82',.92);
  if(p.detail===2){
    p.strokes([-.055,.056].map(dx=>[[x+dx,y-.016,5.68],[x+dx,y-.016,4.52]]),'#52606d',1.25);
    p.line([[x-.006,y-.023,7.24],[x-.006,y+.022,7.24]],'#dac9b6',.64);
  }
}
function desk(p,x,y,scheme){
  const w=scheme.stations===3?.122:.153;
  p.box(x-w,y-.035,x+w,y+.045,4.52,10.05,timber);
  p.box(x-w-.006,y-.05,x+w+.006,y+.052,10.0,10.92,stone);
  p.line([[x-w+.015,y+.046,9.1],[x+w-.015,y+.046,9.1]],scheme.accent,1.28);
  // Numbered monitors face the queue. Their housings also mark each staffed desk from afar.
  p.box(x-.025,y-.013,x+.034,y+.0005,10.97,13.55,M.midnight);
  if(p.detail){
    p.face([[x-.021,y+.002,11.44],[x+.03,y+.002,11.44],[x+.03,y+.002,13.15],[x-.021,y+.002,13.15]],'#87cad2');
    p.line([[x-.014,y+.003,12.76],[x+.012,y+.003,12.76]],'#d6f1db',.56);
    if(p.detail===2){
      p.face([[x+.055,y-.01,11.0],[x+.099,y-.007,11.0],[x+.099,y+.028,11.0],[x+.055,y+.023,11.0]],'#fcf1d5');
      p.line([[x+.064,y+.007,11.06],[x+.088,y+.010,11.06]],'#ac9883',.52);
    }
  }
}
function ticketKiosk(p,x,y,scheme){
  p.box(x-.033,y-.026,x+.033,y+.026,4.53,5.18,scheme.metal);
  p.box(x-.023,y-.019,x+.023,y+.019,5.16,12.8,M.midnight);
  const surface=[[x-.028,y+.044,10.6],[x+.028,y+.044,10.6],[x+.028,y+.017,13.4],[x-.028,y+.017,13.4]];
  p.face(surface,'#74c5ce','#d3e2d9',.65);
  if(p.detail===2){
    p.line([[x-.012,y+.021,12.89],[x+.013,y+.021,12.89]],'#eef8e5',.67);
    p.line([[x-.015,y+.0195,9.85],[x+.013,y+.0195,9.85]],scheme.accent,1.0);
  }
}

function floorPlant(p,x,y){
  p.solid(cutPlan(x-.03,y-.032,x+.03,y+.032,.22),4.52,6.45,stone);
  for(const [dx,dy,h,tint] of [[-.052,-.014,9.3,'#509487'],[.043,-.021,10.05,'#78a88a'],[.006,.030,10.85,'#527e72'],[.035,.035,8.48,'#92b791']]){
    p.face([[x-.009,y,6.42],[x+dx*.6-.007,y+dy*.6,h-.63],[x+dx,y+dy,h],[x+dx*.57+.007,y+dy*.62,h-.82],[x+.009,y,6.42]],tint);
  }
}
const digitStrokes=[[[0,1],[1,1]],[[1,1],[1,.52]],[[1,.46],[1,0]],[[1,0],[0,0]],[[0,0],[0,.46]],[[0,.52],[0,1]],[[0,.5],[1,.5]]];
const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
// Two-sided numbered blade signs keep the desks identifiable from either side of the glass hall.
function stationSign(p,x,y,index,scheme){
  const front=p.co>=0,side=front?1:-1,z0=14.9,z1=19.0;
  p.line([[x,y,5.1],[x,y,z0]],'#758a86',.98);
  p.box(x-.047,y-.008,x+.047,y+.008,z0,z1,umber);
  const sheet=y+side*.009;
  p.face([[x-.046,sheet,z0+.05],[x+.046,sheet,z0+.05],[x+.046,sheet,z1-.05],[x-.046,sheet,z1-.05]],'#294750');
  p.line([[x-.042,sheet,z1-.2],[x+.042,sheet,z1-.2]],scheme.accent,.75);
  const strokes=[];
  for(const [d,number] of [0,index+1].entries())for(const letter of segments[number]){
    const digit=digitStrokes[letter.charCodeAt(0)-97];
    strokes.push(digit.map(([u,v])=>[x+side*(-.034+d*.041+u*.028),sheet+side*.0006,z0+.55+v*2.95]));
  }
  p.strokes(strokes,'#fff5d5',p.detail===2?1.18:.82);
}
function divider(p,x,y0,y1){
  p.box(x-.006,y0,x+.006,y1,4.52,8.35,timber);
  const pts=[[x,y0,8.35],[x,y1,8.35],[x,y1,13.5],[x,y0,13.5]];
  if(!p.orbitMesh)p.face(pts,'#99c9c4',null,0,false,.24);
  p.line([pts[0],pts[3],pts[2],pts[1]],'#7d9e9b',.82);
}
function queueBoard(p,roof,accent,updates){
  const y=.246,z=roof-1.18;
  p.face([[.58,y,z-4.3],[.85,y,z-4.3],[.85,y,z],[.58,y,z]],'#263b48','#829e9d',.58);
  for(let d=0;d<3;d++){
    const x=.602+d*.058;
    p.strokes(digitStrokes.map(line=>line.map(([u,v])=>[x+u*.034,y+.001,z-3.52+v*2.7])),'#456168',.50);
  }
  const route=phase=>{
    const number=String(42+phase%6).padStart(3,'0'),lines=[];
    for(let d=0;d<3;d++)for(const letter of segments[Number(number[d])]){
      const x=.602+d*.058;
      lines.push(digitStrokes[letter.charCodeAt(0)-97].map(([u,v])=>[x+u*.034,y+.002,z-3.52+v*2.7]));
    }
    return lines;
  };
  if(p.orbitMesh){p.strokes(route(0),accent,.74);return;}
  const digits=p.element('path',{fill:'none',stroke:accent,'stroke-width':p.pen*.75,'stroke-linecap':'round','pointer-events':'none'});
  let last=-1;
  updates.push(ms=>{
    const phase=Math.floor(ms/6800)%6;
    if(phase===last)return;
    last=phase;
    digits.setAttribute('d',route(phase).map(line=>'M'+line.map(pt=>p.point(pt).map(c=>c.toFixed(2)).join(',')).join('L')).join(''));
  });
}

// One gateway in a facade of structural glass. The mesh draws the frame and leaves the panes open.
function glaze(p,a,b,roof,isDoor){
  const at=(t,z)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z];
  const segs=isDoor?[[0,.29],[.71,1]]:[[0,1]];
  for(const [l,r] of segs){
    if(!p.orbitMesh)p.face([at(l,5),at(r,5),at(r,roof-.55),at(l,roof-.55)],'#8adedf',null,0,false,.075);
    p.strokes([[at(l,roof-1.6),at(r,roof-1.6)],[at(l,6.0),at(r,6.0)]],'#86b4bd',.72);
    if(p.detail){
      p.line([at((l+r)*.5,5),at((l+r)*.5,roof-.6)],'#93c6c6',.80);
      if(p.detail===2)p.strokes([[at(l+(r-l)*.13,roof*.49),at(l+(r-l)*.22,roof*.72)],
        [at(l+(r-l)*.17,roof*.47),at(l+(r-l)*.225,roof*.61)]],'#aadfdc',.66,.68);
    }
  }
  if(!isDoor)return;
  p.line([at(.29,4.55),at(.29,roof-1.32),at(.71,roof-1.32),at(.71,4.55)],'#c7cebd',.95);
}
function doors(p,roof,updates){
  const y=.836,z0=4.57,z1=roof*.70;
  const at=(x,z)=>[x,y,z];
  const xyz=pnt=>p.point(pnt).map(v=>v.toFixed(2)).join(',');
  for(const side of [-1,1]){
    const z=z1-.15, outer=.5+side*.16, inner=.5+side*.014;
    const corners=[at(outer,z0),at(inner,z0),at(inner,z),at(outer,z)];
    if(p.orbitMesh){p.line([corners[1],corners[2],corners[3]],'#9bcac9',.85);continue;}
    const pane=p.element('polygon',{points:corners.map(xyz).join(' '),fill:'#a6e2d8','fill-opacity':.10,stroke:'#9fc7bf','stroke-width':p.pen*.75,'pointer-events':'none'});
    if(!p.detail)continue;
    const ax=p.point(corners[1]),bx=p.point(at(inner+side*.10,z0));
    updates.push(ms=>{
      const t=((ms/9000+.13)%1+1)%1, open=t<.20?0:t<.31?(t-.20)/.11:t<.66?1:t<.79?1-(t-.66)/.13:0;
      const s=open*open*(3-2*open);pane.setAttribute('transform','translate('+((bx[0]-ax[0])*s).toFixed(2)+' '+((bx[1]-ax[1])*s).toFixed(2)+')');
    });
  }
}

// Cyrillic МФЦ in the fascia; the strokes rotate with the building like channel letters.
function sign(p,z,accent){
  const near=p.co>=0,y=near?.18:.096,x0=.117,x1=.357,z0=z-4.1,z1=z-.12;
  p.face([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],'#453c49','#cdb68f',.58);
  const at=(x,h)=>[near?.136+x*.201:.337-x*.201,y+(near?.001:-.001),z0+.45+h*2.85];
  const glyphs=[[[0,0],[0,1],[.12,.45],[.24,1],[.24,0]],[[.50,0],[.50,1]],[[.48,.21],[.39,.27],[.36,.52],[.39,.76],[.5,.81],[.607,.76],[.637,.52],[.603,.29],[.50,.21]],[[.725,1],[.725,.07],[.945,.07],[.945,1]],[[.945,.07],[1,.07],[1,-.12]]];
  p.strokes(glyphs.map(g=>g.map(([x,h])=>at(x,h))),accent,p.detail===2?1.38:1.04);
}

export function drawServiceCentre(p,top,n){
  const variant=serviceType(n),scheme=schemes[variant],floor=4.52,roof=top-3.0;
  p.pavement();
  p.solid(cutPlan(.047,.07,.950,.933,.045),3.79,floor,stone,{rim:'#dfd6bd'});
  const wallX0=.081,wallX1=.919,wallY0=.135,wallY1=.836;
  if(p.detail){
    const joints=[];
    for(let i=1;i<=5;i++){const x=.08+i*.137;joints.push([[x,.14,floor+.015],[x,.83,floor+.015]]);}
    for(const y of [.30,.46,.62,.78])joints.push([[.082,y,floor+.015],[.919,y,floor+.015]]);
    p.strokes(joints,'#b4a798',.45,.75);
    p.line([[.50,.919,floor+.06],[.50,.76,floor+.06],[.73,.76,floor+.06],[.73,.56,floor+.06]],scheme.seats,1.4);
  }
  const walls=[[[wallX0,wallY0],[wallX1,wallY0],-p.co,false],[[wallX0,wallY1],[wallX1,wallY1],p.co,true],
    [[wallX0,wallY0],[wallX0,wallY1],-p.si,false],[[wallX1,wallY0],[wallX1,wallY1],p.si,false]];
  function wall([a,b,,entry]){
    glaze(p,a,b,roof,entry);
    if(entry)doors(p,roof,updates);
  }
  const updates=[],furnish=[];
  for(const w of walls)if(w[2]<0)wall(w);
  const staffXs=scheme.stations===3?[.204,.50,.796]:[.30,.70];
  const guest=(x,y,look,action=null)=>furnish.push([x,y,()=>visitor(p,x,y,floor,look,action,updates)]);
  for(const [i,x] of staffXs.entries()){
    guest(x,.249,{...people[0],skin:i%2?'#a16b50':'#e6b18c',height:9.5});
    furnish.push([x,.369,()=>desk(p,x,.369,scheme)]);
    if(p.detail)furnish.push([x+.068,.211,()=>stationSign(p,x+.068,.211,i,scheme)]);
  }
  furnish.push([.192,.634,()=>bench(p,.192,.634,scheme.seats)],
    [.803,.565,()=>ticketKiosk(p,.803,.565,scheme)]);
  guest(.306,.473,people[2]);
  guest(.568,.636,people[1],{dx:.064,dy:-.088,period:12400,phase:.10});
  if(p.detail){
    for(let i=1;i<staffXs.length;i++){
      const x=(staffXs[i-1]+staffXs[i])*.5;
      furnish.push([x,.272,()=>divider(p,x,.189,.35)]);
    }
    furnish.push([.824,.756,()=>bench(p,.824,.756,scheme.seats)]);
    guest(.167,.655,{...people[4],seated:true});
    guest(.799,.777,{...people[2],seated:true});
    guest(.724,.47,{...people[3],coat:'#81a6a8'});
    guest(.663,.548,{...people[1],coat:'#846d91',height:8.7});
    guest(.461,.812,people[3],{dx:.056,dy:-.105,period:9000,phase:.66});
    if(p.detail===2){
      furnish.push([.145,.765,()=>floorPlant(p,.145,.765)],[.849,.208,()=>floorPlant(p,.849,.208)]);
      guest(.861,.776,{...people[3],seated:true,height:6.25});
      guest(.213,.654,{...people[1],seated:true});
      guest(.708,.654,{...people[4],coat:'#ac775a'});
      if(variant==='staff')guest(.502,.47,people[4]);
    }
    if(variant==='epgu')furnish.push([.17,.51,()=>ticketKiosk(p,.17,.51,scheme)]);
  }
  p.layer(furnish);
  for(const w of walls)if(w[2]>=0)wall(w);
  // The slim colonnade is load bearing. Only service desks sit under a solid canopy.
  const columns=[];
  for(const x of [wallX0,wallX1])for(const y of [wallY0,wallY1])columns.push([[x,y,floor],[x,y,roof]]);
  p.strokes(columns,'#556675',p.detail?1.68:1.15);
  p.box(.056,.097,.944,.18,roof-.5,roof+1.6,scheme.metal);
  p.box(.056,.18,.09,.838,roof-.9,roof+1.02,scheme.metal);
  p.box(.91,.18,.944,.838,roof-.9,roof+1.02,scheme.metal);
  p.box(.056,.824,.944,.851,roof-.48,roof+.5,scheme.metal);
  if(!p.orbitMesh){
    p.face([[.10,.25,roof],[.91,.25,roof],[.91,.804,roof],[.10,.804,roof]],'#a7e8e4',null,0,false,.047);
  }
  if(p.detail){
    const ribs=[.26,.50,.74].map(x=>[[x,.244,roof+.28],[x,.808,roof+.28]]);
    p.strokes(ribs,'#89a5a8',.8,.85);
    p.line([[.065,.852,roof-.21],[.938,.852,roof-.21]],scheme.accent,1.55);
    p.box(.535,.11,.68,.165,roof+1.61,top,umber);
    if(p.detail===2){
      p.strokes([.55,.575,.60,.625,.65].map(x=>[[x,.118,top+.035],[x,.16,top+.035]]),'#aaa3a0',.7);
      // Queue display in the upper, shaded zone of the rear bank of counters.
      queueBoard(p,roof,scheme.accent,updates);
    }
  }
  sign(p,top,'#fff0d3');
  if(updates.length){
    const tick=ms=>{for(const update of updates)update(ms);};
    tick(p.elapsedMs||0);
    p.animate?.(tick);
  }
}
