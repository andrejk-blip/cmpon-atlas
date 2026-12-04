// The respondent's parcel is a covered night market. The central pedestrian lane
// stays open all the way from the tiled entrance to the two rows of counters.
import {material as M, cutPlan} from '../neoseoul-geometry.js?v=sky1';

const street = ['#34475a','#253546','#152332','#4b5c69'];
const tile = ['#39766e','#29615f','#194446','#81c9ae'];
const lacquer = ['#b54744','#883332','#58292f','#cc7c60'];
const sign = ['#264551','#163a47','#132d3c','#83d9cd'];
// Small pictograms appear as ink printed directly on the sloping canvas.
const stallMarks = {
  citrus:[[[.14,.55],[.23,.25],[.52,.19],[.71,.41],[.62,.76],[.32,.83],[.14,.55]],[[.44,.2],[.54,.06],[.72,.08]]],
  textiles:[[[.12,.28],[.29,.17],[.48,.35],[.66,.19],[.86,.31]],[[.12,.50],[.29,.39],[.48,.58],[.66,.42],[.86,.54]],[[.12,.72],[.29,.61],[.48,.80],[.66,.64],[.86,.76]]],
  greens:[[[.20,.85],[.24,.42],[.46,.17],[.81,.15],[.77,.5],[.55,.76],[.20,.85]],[[.21,.85],[.67,.31]]],
  kitchen:[[[.07,.51],[.89,.51],[.71,.8],[.31,.8],[.07,.51]],[[.31,.42],[.37,.28],[.30,.1]],[[.55,.42],[.59,.24],[.54,.08]]],
  pottery:[[[.34,.16],[.65,.16],[.56,.36],[.7,.58],[.65,.79],[.37,.79],[.28,.6],[.40,.36],[.34,.16]]],
  buns:[[[.13,.72],[.22,.47],[.42,.27],[.56,.20],[.79,.44],[.90,.72],[.13,.72]],[[.37,.66],[.46,.42]],[[.58,.65],[.54,.40]]]
};
const stalls = [
  {roof:'#c34f43', edge:'#702f39', cord:'#ffa96a', counter:'#e2a264', goods:'#ffc75d', type:'citrus'},
  {roof:'#267677', edge:'#22505b', cord:'#79eee3', counter:'#a08469', goods:'#fa8993', type:'textiles'},
  {roof:'#c87c35', edge:'#674835', cord:'#ffe39b', counter:'#a48364', goods:'#b2dd9d', type:'greens'},
  {roof:'#5b537f', edge:'#3c375c', cord:'#e8a2df', counter:'#c9a790', goods:'#ffda96', type:'kitchen'},
  {roof:'#ac4963', edge:'#692e4a', cord:'#ffadc4', counter:'#c58a65', goods:'#efa77c', type:'pottery'},
  {roof:'#336e87', edge:'#23465d', cord:'#9cdde9', counter:'#c2976a', goods:'#e5b3cf', type:'buns'}
];
const tau = Math.PI * 2;
const base = 4;
const ns = 'http://www.w3.org/2000/svg';

function roof(p,x0,x1,y0,y1,z,color,edge,glow) {
  // A folded awning: a dark valance, striped canvas and contrasting sewn seams.
  const ridge=y0+(y1-y0)*.43;
  const front=z-2.0;
  p.face([[x0,y0,z],[x1,y0,z],[x1,ridge,z+2.6],[x0,ridge,z+2.6]],edge,'#403d47',.55);
  p.face([[x0,ridge,z+2.6],[x1,ridge,z+2.6],[x1,y1,front],[x0,y1,front]],color,edge,.55);
  p.face([[x0,y1,front],[x1,y1,front],[x1,y1,front-1.6],[x0,y1,front-1.6]],edge);
  const stripes=[];
  for(let i=1;i<5;i++){
    const x=x0+(x1-x0)*i/5;
    stripes.push([[x,y0,z+.1],[x,ridge,z+2.72],[x,y1,front+.12]]);
  }
  if(p.detail) p.strokes(stripes,glow,.65,.76);
  p.line([[x0,y1,front-.9],[x1,y1,front-.9]],glow,p.detail?1.05:.75);
}

function paintAwning(p,x0,x1,y0,y1,z,style){
  const front=y1+.015,back=y0-.012,fold=back+(front-back)*.43;
  const stamp=(u,v)=>{
    const y=fold+(.13+v*.70)*(front-fold);
    return [x0+(x1-x0)*(.63+u*.26),y,z+2.73-(y-fold)/(front-fold)*4.6];
  };
  p.strokes(stallMarks[style.type].map(line=>line.map(([u,v])=>stamp(u,v))),style.cord,1.18,.92);
  for(let i=0;i<6;i++){
    const x=x0+(x1-x0)*i/6,w=(x1-x0)/6;
    if(i===2||i===5)continue;
    p.face([[x,front,z-2.1],[x+w,front,z-2.1],[x+w,front,z-4.1],[x+w*.48,front,z-4.5],[x,front,z-4.1]],i%2===0?style.roof:style.edge,style.cord,.33);
    if(i%2===0)p.line([[x+w*.24,front,z-3.1],[x+w*.76,front,z-3.1]],style.cord,.55);
  }
}

const vendorPairs = [
  ['citrus','spices'],['textiles','silk'],['greens','tea'],
  ['kitchen','fish'],['pottery','jars'],['buns','sweets']
];
const shaded = {
  spices:['#dfaa6d','#ae744c','#ffe2ab'],silk:['#d58e99','#864c70','#ffcea6'],
  tea:['#6d8d62','#345b54','#d4e4a4'],fish:['#78b1b8','#467886','#c6fbec'],
  jars:['#739792','#416e71','#c8efdd'],sweets:['#d69083','#a45a6d','#ffe4aa']
};
const produce = {
  citrus:['#ffc651','#e87d42','#d85451'],spices:['#e4b54e','#c24b45','#b17534'],
  greens:['#b9d487','#669d68','#d9a64a'],tea:['#57795a','#c8a47c','#8fa653'],
  buns:['#f5d399','#ebad70','#cf9967'],sweets:['#f0aaaf','#c398c9','#a3ccae']
};

function displayGoods(p,type,x0,x1,y0,y1,z){
  const at=(u,v,h=0)=>[x0+(x1-x0)*u,y0+(y1-y0)*v,z+h];
  p.face([at(0,0),at(1,0),at(1,1),at(0,1)],'#987452','#554944',.38);
  if(produce[type]){
    // Triangular piles of ground spices, small clusters of citrus, loose leaves
    // and domed buns each have a visible form, even in the middle zoom range.
    const hues=produce[type], piles=p.detail===2?3:2;
    for(let i=0;i<piles;i++){
      const lo=i/piles+.016,hi=(i+1)/piles-.016,m=(lo+hi)/2;
      if(type==='spices'||type==='tea'){
        const foot=[at(lo,.3),at(m,.11),at(hi,.35),at(hi,.8),at(m,.94),at(lo,.76)];
        const peak=at(m-.015,.49,type==='spices'?1.55:1);
        p.face([foot[0],foot[1],foot[2],peak],hues[(i+1)%3]);
        p.face([foot[2],foot[3],foot[4],foot[5],foot[0],peak],hues[i],null);
        if(p.detail===2)p.line([foot[4],peak],hues[(i+2)%3],.38,.8);
      }else{
        const centers=[[.25,.36],[.66,.35],[.40,.73],[.72,.70],[.50,.50]];
        const items=p.detail===2?5:3;
        for(let j=0;j<items;j++){
          const [u,v]=centers[j],cu=lo+(hi-lo)*u,du=(hi-lo)*.205,h=j===4?.88:.26;
          const leaf=type==='greens';
          p.face([at(cu-du,v,h),at(cu-.5*du,v-.16,h+.51),at(cu+.68*du,v-.09,h+(leaf?1.08:.69)),at(cu+du,v+.09,h+.25),at(cu+.12*du,v+.18,h)],hues[i]);
        }
      }
    }
  }else if(type==='textiles'||type==='silk'){
    for(let i=0;i<4;i++){
      const l=.03+i*.24,r=l+.18,c=['#e59a77','#6ca9a6','#a386bc','#ecc974'][i];
      p.face([at(l,.05,.38),at(r,.05,.38),at(r,.96,.4),at(l,1,.4)],c);
      p.face([at(l,1,.4),at(r,.96,.4),at(r,1,-1.15),at(l,1.04,-1.6)],c);
      if(p.detail===2)p.strokes([[at(l,.64,.48),at(r,.64,.48)],[at(l,.72,.48),at(r,.72,.48)]],'#f4dbc3',.46);
    }
  }else if(type==='pottery'||type==='jars'){
    const colors=type==='pottery'?['#e1ad75','#af7760','#dac29f']:['#7cafa1','#c4d5b9','#7197a0'];
    for(let i=0;i<3;i++){
      const cx=.18+i*.31,w=.13-(i%2)*.025;
      const shape=[[-.40,0],[.4,0],[1,.55],[.94,1.62],[.45,2.18],[.46,2.63],[-.46,2.63],[-.43,2.14],[-.91,1.55],[-1,.7]];
      p.face(shape.map(([u,h])=>at(cx+w*u,.60,h*(type==='jars'?.78:1))),colors[i],'#785752',.35);
      if(p.detail===2)p.line([at(cx-w*.82,.60,1.26),at(cx+w*.80,.60,1.26)],'#f1d0a6',.54);
    }
  }else if(type==='fish'){
    for(let i=0;i<3;i++){
      const v=.24+i*.23;
      p.face([at(.09,v),at(.24,v-.11,.4),at(.67,v-.11,.68),at(.78,v,.27),at(.95,v-.17,.59),at(.92,v+.14,.37),at(.75,v+.04,.28),at(.41,v+.15,.3)],['#afd5da','#87b6bd','#e7c2a2'][i],'#5a7584',.36);
      if(p.detail===2)p.line([at(.24,v,.51),at(.30,v+.08,.45)],'#566379',.57);
    }
  }else{
    for(let i=0;i<2;i++){
      const cx=.26+i*.46;
      const ring=(r,h)=>Array.from({length:10},(_,j)=>at(cx+r*Math.cos(j*tau/10),.54+.34*Math.sin(j*tau/10),h));
      p.face(ring(.215,.47),'#72858a','#d7d9c2',.7);
      p.face(ring(.156,.56),i?'#ddac67':'#eec987');
      p.line([at(cx+.15,.5,.75),at(cx+.27,.14,2.08)],'#44454e',.86);
    }
  }
}

function hangingMerch(p,x0,x1,y,z,type){
  if(type==='textiles'||type==='silk'){
    p.line([[x0,y,z],[x1,y,z]],'#efd2a3',.66);
    for(let i=0;i<4;i++){
      const x=x0+(x1-x0)*(i+.09)/4,w=(x1-x0)*.19;
      p.face([[x,y,z-.18],[x+w,y,z-.18],[x+w,y+.006,z-3.1],[x+w*.34,y+.013,z-3.65],[x,y+.01,z-3.15]],['#c78793','#dbb577','#77aaa0','#9c93be'][i]);
    }
  }else if(type==='fish'||type==='spices'||type==='greens'){
    const pendants=[];
    for(let i=0;i<5;i++){
      const x=x0+(i+1)*(x1-x0)/6,h=z-.5-(i%2)*.45;
      pendants.push([[x,y,z],[x,y,h-.67]]);
      p.face([[x,y,h-.38],[x+.009,y,h-1.26],[x+.003,y,h-2.21],[x-.006,y,h-2.65],[x-.008,y,h-1.48]],type==='fish'?'#d6c6a9':i%2?'#e4955f':'#c59156');
    }
    p.strokes(pendants,'#c7ae89',.42);
  }
}

function makeStall(p,x0,y0,index) {
  const x1=x0+.282,y1=y0+.19,top=12.4+(index%3)*1.25,style=stalls[index];
  if(!p.detail){
    roof(p,x0,x1,y0,y1,top,style.roof,style.edge,style.cord);
    return;
  }
  const layers=[];
  for(let bay=0;bay<2;bay++){
    const left=x0+bay*.144,right=left+.134,type=vendorPairs[index][bay];
    const palette=shaded[type]||[style.roof,style.edge,style.cord];
    const high=top+(bay?1.7:0),back=y0-.002+bay*.023,end=y0+.104+bay*.004;
    layers.push([(left+right)/2,(back+end)/2,()=>{
      p.face([[left,back,base],[right,back,base],[right,back,high-1],[left,back,high-1]],palette[1],null);
      p.strokes([[[left,back,base],[left,back,high]],[[right,end,base],[right,end,high-1]],[[left,end,base],[left,end,high-1]]],'#d2b185',1.0);
      roof(p,left-.005,right+.005,back,end,high,palette[0],palette[1],palette[2]);
      if(p.detail===2){
        if(!bay)paintAwning(p,left,right,back+.012,end-.015,high,style);
        hangingMerch(p,left+.006,right-.004,end+.007,high-2.25,type);
      }
    }]);
    // The traders stand in the opening; the counter sits across the lane
    // from the canvas lip so a visitor can see the interior from above.
    layers.push([(left+right)/2,y1-.009,()=>{
      p.box(left+.002,end+.040,right-.004,y1+.017,base,6.53,M.copper,{roof:style.counter});
      displayGoods(p,type,left+.006,right-.009,end+.043,y1+.014,6.59);
      p.line([[left+.004,y1+.019,5.75],[right-.005,y1+.019,5.75]],palette[2],.70);
    }]);
  }
  p.layer(layers);
}

function glyphs(p,y,z) {
  // The permanent market sign reads 시장 (market). Plot its tubes into the
  // nameboard in world coordinates, so the lettering also exists in orbit.
  const at=(u,v)=>[.341+u*.318,y,z+v*5.1];
  const paths=[
    [[.06,.16],[.23,.86],[.36,.3]],[[.44,.05],[.44,.96]],
    [[.52,.88],[.77,.88]],[[.65,.83],[.54,.48]],[[.65,.83],[.77,.48]],
    [[.84,.45],[.84,.97]],[[.84,.71],[.96,.71]],
    Array.from({length:11},(_,i)=>[.70+.14*Math.cos(i*tau/10),.246+.155*Math.sin(i*tau/10)])
  ];
  p.strokes(paths.map(path=>path.map(([u,v])=>at(u,v))),'#ffe3a2',1.45);
}

function arcade(p,top) {
  for(const x of [.255,.711]){
    p.box(x-.018,.07,x+.044,.151,base,base+2,M.zinc);
    p.box(x,.085,x+.029,.134,base+2,top-5,lacquer);
    p.line([[x+.009,.135,base+2],[x+.009,.135,top-6]],'#fbc37a',1.05);
  }
  p.box(.202,.068,.798,.147,top-13,top-8,lacquer);

  // Upturned eaves and a tiled ridge make a distinct silhouette even at map scale.
  const segments=[.115,.212,.405,.595,.788,.885];
  const lift=[3.9,1,0,0,1,3.9];
  for(let i=0;i+1<segments.length;i++){
    const a=segments[i],b=segments[i+1],za=top-6.1+lift[i],zb=top-6.1+lift[i+1];
    p.face([[a,.024,za],[b,.024,zb],[b,.099,zb+4.0],[a,.099,za+4.0]],'#467469','#314d4c',.48);
    p.face([[a,.099,za+4],[b,.099,zb+4],[b,.201,zb],[a,.201,za]],tile[0],tile[3],.48);
    if(p.detail===2){
      const lines=[0,.37,.69].map(t=>{
        const x=a+(b-a)*t,z=za+(zb-za)*t;
        return [[x,.099,z+4.12],[x,.147,z+2.1],[x,.201,z+.1]];
      });
      p.strokes(lines,'#78a997',.57,.82);
    }
  }
  p.line(segments.map((x,i)=>[x,.202,top-5.86+lift[i]]),'#9cf4d7',1.30);
  p.box(.319,.182,.682,.209,top-15.3,top-8.8,sign);
  const hangerXs=[.329,.671];
  p.strokes(hangerXs.map(x=>[[x,.199,top-6],[x,.199,top-8.8]]),'#daac78',.85);
  if(p.detail)glyphs(p,.21,top-14.84);
}

// Two stacked syllables identify the businesses above their awnings. The tubes
// are short world-space strokes so they read from the same camera as the signs.
const hangul={
  시:[[[.07,.15],[.29,.82],[.50,.27]],[[.70,.08],[.70,.90]]],
  장:[[[.04,.84],[.53,.84]],[[.27,.81],[.08,.46]],[[.27,.81],[.5,.49]],[[.68,.46],[.68,.90]],[[.68,.66],[.92,.66]],Array.from({length:11},(_,i)=>[.48+.23*Math.cos(i*tau/10),.25+.15*Math.sin(i*tau/10)])],
  국:[[[.13,.91],[.78,.91],[.78,.65]],[[.09,.55],[.91,.55]],[[.52,.55],[.52,.40]],[[.19,.31],[.82,.31],[.82,.07]]],
  수:[[[.18,.53],[.5,.91],[.82,.53]],[[.07,.42],[.93,.42]],[[.5,.42],[.5,.08]]],
  만:[[[.10,.88],[.46,.88],[.46,.48],[.10,.48],[.10,.88]],[[.67,.43],[.67,.91]],[[.67,.68],[.91,.68]],[[.18,.35],[.18,.12],[.85,.12]]],
  두:[[[.78,.91],[.22,.91],[.22,.52],[.82,.52]],[[.1,.37],[.9,.37]],[[.5,.37],[.5,.03]]],
  원:[Array.from({length:11},(_,i)=>[.30+.19*Math.cos(i*tau/10),.75+.16*Math.sin(i*tau/10)]),[[.08,.48],[.54,.48]],[[.32,.48],[.32,.30]],[[.55,.47],[.70,.47]],[[.70,.35],[.70,.9]],[[.14,.28],[.14,.09],[.83,.09]]],
  단:[[[.48,.89],[.10,.89],[.10,.49],[.5,.49]],[[.67,.41],[.67,.93]],[[.67,.68],[.91,.68]],[[.18,.32],[.18,.08],[.85,.08]]]
};
const blades=[
  {x:.104,y:.434,word:'시장',tint:'#ffb360',wall:'#69363e',h:23.6},
  {x:.917,y:.45,word:'국수',tint:'#70f1db',wall:'#234854',h:28.2},
  {x:.115,y:.717,word:'원단',tint:'#fb83b2',wall:'#493046',h:22.3},
  {x:.917,y:.958,word:'만두',tint:'#ffe9a1',wall:'#6f4a44',h:24.6}
];

function shopBlade(p,b){
  const {x,y,h,tint,wall,word}=b,w=.086,back=.018,bottom=h-11.9,front=y+.014;
  const housing=[tint,wall,'#303944','#c0b5a3'];
  p.line([[x-w*.72,y,4.0],[x-w*.72,y,h+1.6],[x+w*.43,y,h+1.6]],'#a59886',1.25);
  p.box(x-w*.5,y-back,x+w*.5,front,bottom,h,housing);
  const corners=[[x-w*.45,front+.001,bottom+.32],[x-w*.45,front+.001,h-.36],[x+w*.45,front+.001,h-.36],[x+w*.45,front+.001,bottom+.32],[x-w*.45,front+.001,bottom+.32]];
  p.neon([corners],tint,.82);
  if(p.detail){
    const paths=[];
    for(const [i,char] of [...word].entries()){
      const at=(u,v)=>[x+w*(u-.5)*.81,front+.002,h-5.67-i*5.47+v*5.08];
      for(const path of hangul[char])paths.push(path.map(([u,v])=>at(u,v)));
    }
    p.strokes(paths,tint,p.detail===2?1.18:.85);
  }
}

function silkParasol(p,x,y,z,tints){
  const tip=z+2.7;
  p.line([[x,y,base],[x,y,tip+.35]],'#be956b',1.06);
  const ring=Array.from({length:8},(_,j)=>{
    const a=tau*j/8;return [x+.060*Math.cos(a),y+.066*Math.sin(a),z+(j%2)*.34];
  });
  for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length];
    p.face([a,b,[x,y,tip]],tints[j%2],tints[2],.54);
  }
  p.circle([x,y,tip+.17],Math.max(.45,p.k*.48),'#f8deb4');
}

function tradingCart(p,x,y,type){
  const flour=type==='buns',tints=flour?['#bc7359','#eaad78','#e8c99e']:['#336864','#70a49a','#b9d1a1'];
  const w=.074,d=.035,bed=base+2.55;
  for(const u of [-.045,.045]){
    const hub=[x+u,y+d,base+.86];
    p.circle(hub,Math.max(.5,p.k*.95),'#364252','#d4ad80',.55);
  }
  p.box(x-w,y-d,x+w,y+d,base+.95,bed,[tints[2],tints[0],'#624e49','#c59b7f']);
  displayGoods(p,type,x-w*.92,x+w*.90,y-d*.8,y+d*.85,bed+.09);
  p.strokes([[[x-w,y+d,base+1.79],[x-w-.026,y+d+.006,base+2.32]],
    [[x+w*.85,y-d,bed],[x+w*.85,y-d,bed+7.13]]],tints[2],.80);
  const ax=x+w*.85,ay=y-d,az=bed+7.0;
  p.face([[ax,ay,az],[ax-.046,ay,az-.12],[ax-.046,ay,az-2.9],[ax-.018,ay,az-3.59],[ax,ay,az-2.89]],tints[1],tints[2],.42);
  p.strokes([[[ax-.037,ay,az-.97],[ax-.010,ay,az-.97]],[[ax-.031,ay,az-1.6],[ax-.012,ay,az-1.6]]],'#f4d6a5',.48);
}

function festoon(p,y,z,n,lightSources) {
  const start=.095,end=.91;
  const at=t=>[start+(end-start)*t,y,z-4.1*Math.sin(t*Math.PI)];
  p.line(Array.from({length:11},(_,i)=>at(i/10)),'#a49e90',.7);
  const wires=[],tassels=[],ribs=[];
  for(let i=0;i<n;i++){
    const t=(i+1)/(n+1),[x,v,h]=at(t),shape=i%3,cap=h-1.0-(i%2)*.65;
    const c=['#ffaf62','#f47665','#ffe0a2','#66d5cf'][i%4];
    const contour=shape===0?[[-.010,0],[.010,0],[.017,-.75],[.016,-2.62],[.008,-3.3],[-.008,-3.3],[-.016,-2.62],[-.017,-.75]]:
      shape===1?[[-.009,0],[.009,0],[.020,-.88],[.023,-1.7],[.014,-2.76],[-.005,-3.12],[-.022,-2.16],[-.021,-.99]]:
        [[-.009,0],[.009,0],[.019,-.60],[.014,-2.09],[.001,-3.38],[-.015,-2.05],[-.018,-.63]];
    const world=(u,vv)=>[x+u,v,cap+vv];
    wires.push([[x,v,h],[x,v,cap]]);
    p.face(contour.map(([u,vv])=>world(u,vv)),c,'#774748',.46);
    if(p.detail===2){
      tassels.push([world(0,-3.12),world(-.001,-4.05),world(.002,-4.44)]);
      if(shape<2){
        ribs.push([world(-.014,-.70),world(.014,-.70)],[world(-.012,-2.50),world(.012,-2.50)]);
      }
      if(!p.orbitMesh&&i%2===0)lightSources.push(p.circle(world(0,-1.70),Math.max(.46,p.k*.57),'#fff1c1'));
    }
  }
  p.strokes(wires,'#c29c77',.6);
  if(tassels.length)p.strokes(tassels,'#ffc188',.56);
  if(ribs.length)p.strokes(ribs,'#bd795c',.48);
}

function coveredGallery(p,y) {
  // Glazed barrel-vault bays over the rear court. The satin-tinted side
  // panels leave a continuous roof lantern open above the central aisle.
  const ribs=[.055,.279,.382,.618,.721,.945];
  const heights=[14.9,19.5,23.1,23.1,19.5,14.9];
  for(let i=0;i<ribs.length-1;i++){
    const a=ribs[i],b=ribs[i+1],za=heights[i],zb=heights[i+1];
    if(i!==2)p.face([[a,y,za],[b,y,zb],[b,y+.086,zb],[a,y+.086,za]],i%2?'#579098':'#426b79','#86c8bc',.65);
    p.line([[a,y+.088,za],[b,y+.088,zb]],'#b4d7b6',1.06);
    if(p.detail===2&&i!==2)p.line([[a,y+.043,za+.05],[b,y+.043,zb+.05]],'#8da9a0',.62);
  }
  for(const x of [.055,.945])p.line([[x,y+.043,base],[x,y+.043,14.9]],'#b0bcab',1.16);
  p.strokes([[[.382,y,23.1],[.382,y+.088,23.1]],[[.618,y,23.1],[.618,y+.088,23.1]]],'#f4d893',1.1);
}

function pedestrian(p,x,y,coat,seed,range,updates,role='shopper') {
  const height=4.5+(seed%4)*.36;
  const stride=range>0,hair=['#352d39','#40313b','#654942'][seed%3];
  const skin=['#edbc8e','#d6a180','#edc8a9','#b88262'][seed%4];
  if(p.orbitMesh){
    const half=.009;
    p.face([[x-half,y,base+.6],[x+half,y,base+.6],[x+half*.7,y,base+height*.68],[x-half*.7,y,base+height*.68]],coat);
    p.face([[x-.006,y,base+height*.69],[x+.006,y,base+height*.69],[x+.007,y,base+height*.94],[x-.006,y,base+height*.94]],skin);
    return;
  }
  const person=p.element('g',{'pointer-events':'none','aria-hidden':'true'});
  const add=(name,attrs)=>{
    const el=document.createElementNS(ns,name);
    for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
    person.append(el);return el;
  };
  add('path',{d:'M-.70,-1.8 L-.67,0 M.46,-1.8 L.74,0',stroke:'#273643','stroke-width':'.73','stroke-linecap':'round'});
  add('path',{d:'M-.63,-3.47 Q0,-3.94 .64,-3.41 L.97,-1.34 Q0,-.96 -.93,-1.30 Z',fill:coat,stroke:'#3d4047','stroke-width':'.15'});
  add('circle',{cx:'0',cy:'-4.22',r:'.78',fill:skin});
  add('path',{d:seed%2?'M-.78,-4.18 Q-.86,-5.24 .14,-5.04 Q.93,-5.02 .70,-4.05 L.4,-4.52 Q-.12,-4.77 -.78,-4.18Z':'M-.81,-4.41 Q-.53,-5.35 .49,-4.95 L.85,-4.45 L.76,-4.14 L.28,-4.57 L-.70,-4.15Z',fill:hair});
  if(role==='chef')add('path',{d:'M-.84,-4.5 L-.85,-5.35 Q-1.08,-5.84 -.55,-5.89 Q-.28,-6.27 .09,-5.98 Q.73,-6.07 .91,-5.59 L.71,-4.55Z',fill:'#f2dec0'});
  if(role==='vendor'||role==='chef')add('path',{d:'M-.37,-3.36 L.31,-3.36 L.35,-2.8 L.68,-1.47 L-.66,-1.47 L-.38,-2.82Z',fill:role==='chef'?'#e7d7ac':'#7a615a'});
  if(role==='porter'){
    add('path',{d:'M-.4,-3.85 L1.31,-3.99 L2.15,-3.45 L.42,-3.28Z',fill:'#e5b282'});
    add('path',{d:'M.42,-3.28 L2.15,-3.45 L2.19,-1.8 L.44,-1.63Z',fill:'#b98353'});
    add('path',{d:'M-.4,-3.85 L.42,-3.28 L.44,-1.63 L-.28,-2.19Z',fill:'#916747'});
  }
  if(role==='browser')add('ellipse',{cx:-1.17,cy:-1.38,rx:.75,ry:.62,fill:'#b9845f',stroke:'#e8bd7c','stroke-width':'.19'});
  const arm=add('path',{d:role==='browser'?'M.49,-3 L1.24,-3.01 L2.03,-3.39':'M.49,-3 L1.15,-2.36 L1.77,-2.47',stroke:skin,'stroke-width':'.49','stroke-linecap':'round',fill:'none'});
  if(stride&&role!=='porter'&&seed%3===0)add('path',{d:'M.84,-2.02 L1.9,-2.02 L2.04,-.85 L.86,-.8Z',fill:'#e5bd75'});
  const origin=p.point([x,y,base+.16]),end=p.point([x,y+range,base+.16]);
  const size=Math.max(.27,p.k)*(height/5.15);
  const place=(ms)=>{
    const phase=ms/(1350+seed*59)+seed*1.72,swing=Math.sin(phase);
    const t=stride?.5-.5*Math.cos(phase*.42):0;
    const px=origin[0]+(end[0]-origin[0])*t,py=origin[1]+(end[1]-origin[1])*t-(stride?.18*Math.abs(Math.sin(phase*2.7))*size:0);
    person.setAttribute('transform','translate('+px.toFixed(2)+' '+py.toFixed(2)+') scale('+((role==='browser'||role==='vendor'&&seed%2)?-size:size).toFixed(3)+' '+size.toFixed(3)+')');
    arm.setAttribute('transform','rotate('+((stride?17:28)*swing).toFixed(1)+' .49 -3)');
  };
  if(stride||role==='browser'||seed%3===0)updates.push(place);else place(0);
}

function steam(p,updates) {
  if(p.detail<2||p.orbitMesh)return;
  const traces=[];
  for(let i=0;i<3;i++){
    const at=p.point([.735+i*.012,.39+i*.008,7.25]);
    const k=Math.max(.32,p.k);
    const wisp=p.element('path',{d:'M0 0 C-1.2 -1.4 1.35 -2.0 .15 -3.4 S-.85 -5.0 .2 -5.8',
      fill:'none',stroke:'#d9eee2','stroke-width':'.55','stroke-linecap':'round','pointer-events':'none'});
    traces.push([wisp,at,k,i]);
  }
  updates.push(ms=>{
    for(const [wisp,[x,y],k,i] of traces){
      const t=(ms/2650+i/3)%1;
      wisp.setAttribute('transform','translate('+(x+Math.sin(t*5+i)*.65*k).toFixed(2)+' '+(y-t*3.1*k).toFixed(2)+') scale('+k.toFixed(3)+')');
      wisp.setAttribute('opacity',(.48*Math.sin(Math.PI*t)).toFixed(2));
    }
  });
}

export function drawRespondentMarket(p,top,n) {
  p.pavement(street);
  const coveredCourt=n?.id==='rTouS9m5IaMMF5CkkM4Y-75';
  const aisle=[[.373,.105,4.0],[.627,.105,4.0],[.66,.974,4.0],[.342,.974,4.0]];
  p.face(aisle,coveredCourt?'#436467':'#304955');
  if(p.detail){
    const tiles=[];
    for(let i=1;i<=13;i++){
      const y=.14+i*.055;
      tiles.push([[.377,y,4.06],[.623,y,4.06]]);
    }
    p.strokes(tiles,'#638081',.6,.68);
    p.strokes([[[.374,.14,4.08],[.355,.954,4.08]],[[.626,.14,4.08],[.645,.954,4.08]]],'#9c8b73',.78);
  }
  const layers=[],updates=[],lightSources=[];
  const add=(x,y,draw)=>layers.push([x,y,draw]);
  add(.5,.103,()=>arcade(p,top));
  if(coveredCourt)for(const y of [.265,.51]){
    add(.5,y+.055,()=>coveredGallery(p,y));
  }
  const rows=p.detail===0?[0,2]:[0,1,2];
  for(const row of rows)for(let side=0;side<2;side++){
    const x=side?.669:.049,y=.218+row*.268,index=row+side*3;
    add(x+.14,y+.095,()=>makeStall(p,x,y,index));
    if(p.detail){
      const bays=p.detail===2?2:1;
      for(let j=0;j<bays;j++){
        const sx=x+.048+j*.149,sy=y+.129;
        const role=vendorPairs[index][j]==='kitchen'?'chef':'vendor';
        add(sx,sy,()=>pedestrian(p,sx,sy,j?'#8ebfbd':stalls[index].cord,2+index+j,0,updates,role));
        if(p.detail===2&&((index+j)%2===0||index<2)){
          const bx=sx+.038,by=y+.229;
          add(bx,by,()=>pedestrian(p,bx,by,j?'#d4a778':'#85bac1',15+index+j,0,updates,'browser'));
        }
      }
    }
  }
  for(const [i,b] of blades.entries()){
    if(p.detail!==0||i===0||i===1)add(b.x,b.y,()=>shopBlade(p,b));
  }
  if(p.detail){
    add(.508,.901,()=>tradingCart(p,.508,.901,'buns'));
    if(p.detail===2){
      add(.50,.828,()=>pedestrian(p,.50,.828,'#ead2a9',25,0,updates,'chef'));
      add(.588,.923,()=>pedestrian(p,.588,.923,'#be859a',31,0,updates,'browser'));
      add(.491,.303,()=>tradingCart(p,.491,.303,'tea'));
    }
    add(.322,.447,()=>silkParasol(p,.322,.447,10.26,['#edbd7d','#cb7560','#efd5a2']));
    add(.683,.715,()=>silkParasol(p,.683,.715,10.8,['#709c9c','#4f7381','#a6d9cd']));
  }
  for(const [i,y] of [.196,.673].entries())add(.50,y,()=>{
    if(p.detail)p.strokes([[[.095,y,base],[.095,y,18]],[[.91,y,base],[.91,y,18]]],'#a69175',1.03);
    festoon(p,y,18+i*.9,p.detail===0?4:p.detail===1?6:9,lightSources);
  });
  const coats=['#f29a70','#a5d9c9','#dab66c','#c8799a','#84a4c9'];
  const count=p.detail===2?11:p.detail===1?6:2;
  for(let i=0;i<count;i++){
    const lane=i%3,x=.441+lane*.056,y=.217+((i*37)%70)*.0093;
    const range=.069+(i%3)*.035;
    add(x,y+range*.5,()=>pedestrian(p,x,y,coats[i%coats.length],i+8,range,updates,i===4?'porter':'shopper'));
  }
  if(p.detail===2)add(.745,.400,()=>steam(p,updates));
  p.layer(layers);
  if(lightSources.length)updates.push(ms=>lightSources.forEach((lamp,i)=>{
    lamp.setAttribute('opacity',(.76+.18*Math.sin(ms/1420+i*1.82)).toFixed(2));
  }));
  if(updates.length){
    const tick=ms=>updates.forEach(update=>update(ms));
    if(p.animate)p.animate(tick);else tick(p.elapsedMs||0);
  }
}
