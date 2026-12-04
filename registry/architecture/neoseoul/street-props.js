// Small street fixtures share the walk's local basis. The front faces the pavement (−y).
export const fixtureSize = {
  cart: [13, 6.7],
  vending: [8.8, 5.7],
  cycles: [12, 5.5]
};

const front=[0,-1], back=[0,1], west=[-1,0], east=[1,0];
const floor=(x0,y0,x1,y1,z)=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
const fascia=(x0,x1,y,z0,z1)=>[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]];
const endFace=(y0,y1,x,z0,z1)=>[[x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1]];

function box(p,x0,y0,x1,y1,z0,z1,material,lod=0){
  const [cap,warm,shade,cool]=material;
  p.tile(fascia(x0,x1,y1,z0,z1),shade,lod,back);
  p.tile(endFace(y0,y1,x0,z0,z1),cool,lod,west);
  p.tile(endFace(y0,y1,x1,z0,z1),shade,lod,east);
  p.tile(fascia(x0,x1,y0,z0,z1),warm,lod,front);
  p.tile(floor(x0,y0,x1,y1,z1),cap,lod);
}

function marketCart(p){
  // Pool under the warm counter, with two narrow breaks in the wet paving.
  p.tiles([floor(-9,-5,9,-3,.12),floor(-7,-6.45,5,-5.7,.12)],'#735446',1);
  p.ink([[[-9,-4.75,.15],[-3,-4.75,.15]],[[.8,-5.8,.15],[5,-5.8,.15]]],'#ca875e',.58,2);
  // Dark running gear and a lacquered counter with a stainless edge.
  p.ink([[[-6.3,-1.7,.75],[6.3,-1.7,.75]]],'#152235',1.8);
  box(p,-9,-2.65,8.2,2.4,2.05,5.6,['#9ca8a2','#aa5e42','#573e44','#775150']);
  const wheels=[-6.75,5.85].map(cx=>Array.from({length:11},(_,j)=>{
    const a=j*Math.PI/5;return [cx+1.6*Math.cos(a),-2.85,1.7+1.6*Math.sin(a)];
  }));
  p.tiles(wheels,'#202838',1,front);
  p.ink(wheels,'#8e9ba8',.48,1,front);
  p.tile(floor(-9.5,-3.15,8.8,2.9,5.85),'#dad1ac');
  p.ink([[[-9.2,-3.15,5.84],[8.6,-3.15,5.84]]],'#ffdc99',.76,1,front);
  p.tiles([fascia(-7.3,-1,-2.69,2.45,4.6),fascia(.3,6.6,-2.69,2.45,4.6)],'#864638',2,front);
  const legs=[-8.5,7.8].flatMap(x=>[-2.15,2.35].map(y=>[[x,y,5.85],[x,y,15.55]]));
  p.ink(legs,'#798995',.6,1);
  p.ink([[[-8.9,2.35,8.25],[8.05,2.35,8.25]]],'#f4af62',.79,1,back);
  // Lit paper lanterns, lidded steamers, and bowls at the open counter.
  for(const x of [-6.25,4.9]){
    const y=-3.65;
    p.ink([[[x,y,14.8],[x,y,12.4]]],'#bb9281',.43,1,front);
    p.tile([[x-.7,y,12.4],[x+.7,y,12.4],[x+1.17,y,11.72],[x+1.07,y,10.12],[x+.53,y,9.55],[x-.53,y,9.55],[x-1.07,y,10.12],[x-1.17,y,11.72]],x<0?'#ffc579':'#ffb18b',1,front);
    p.ink([[[x-.64,y,9.98],[x+.64,y,9.98]],[[x-.68,y,12.12],[x+.68,y,12.12]]],'#bf815e',.3,2,front);
  }
  const steamers=[-4.9,-1.9].map(x=>fascia(x,x+2.55,-1.55,5.93,7.23));
  p.tiles(steamers,'#d7ad79',2,front);
  p.ink(steamers.map(q=>[q[2],q[3]]),'#ffe5aa',.47,2,front);
  p.tiles([2,4.1].map(x=>[[x,-1.75,6.85],[x+1.75,-1.75,6.85],[x+1.32,-1.75,6.02],[x+.43,-1.75,6.02]]),'#e1e9d8',2,front);
  // Folded two-slope canvas; broad stripes still read when the city is zoomed out.
  const roof0=-10.7,roof1=10.4,ridge=.4,awning=-4.5;
  p.tile([[roof0,3.8,15.4],[roof1,3.8,15.4],[roof1,ridge,17.65],[roof0,ridge,17.65]],'#9c5e55');
  p.tile([[roof0,ridge,17.65],[roof1,ridge,17.65],[roof1,awning,14.7],[roof0,awning,14.7]],'#dd7959');
  const stripes=[], hems=[];
  for(let i=0;i<5;i++){
    const x=roof0+i*4.22;
    stripes.push([[x,ridge,17.69],[x+1.56,ridge,17.69],[x+1.48,awning,14.75],[x,awning,14.75]]);
    hems.push(fascia(x,x+1.5,awning-.02,13.94,14.75));
  }
  p.tiles(stripes,'#f1cb9a',1);
  p.tile(fascia(roof0,roof1,awning,13.88,14.7),'#a95443',0,front);
  p.tiles(hems,'#dbc297',1,front);
  p.ink([[[roof0,ridge,17.73],[roof1,ridge,17.73]]],'#f7b981',.64);
}

function vendingPair(p){
  const bottles=[];
  for(const [x0,body,cap,light] of [[-7.5,'#226b77','#64a6ac','#abf2e9'],[.05,'#ad624f','#df9c75','#ffddaa']]){
    const x1=x0+6.6, y=-2.4;
    p.tile(floor(x0,-4.8,x1,-2.4,.15),body,1);
    p.ink([[[x0+.9,-5.2,.17],[x1-.9,-5.2,.17]]],cap,.62,2);
    box(p,x0,y,x1,1.75,.35,12.8,[cap,body,'#3b4454','#4e6370']);
    p.tile(fascia(x0+.5,x1-.52,y-.05,10.5,12),light,0,front);
    p.tile(fascia(x0+.5,x1-1.65,y-.06,4.4,10.2),'#284856',0,front);
    p.tile(fascia(x0+1.25,x1-1.25,y-.06,1.65,3.2),'#192d3c',1,front);
    p.tile(fascia(x1-1.28,x1-.48,y-.09,7.35,8.85),light,2,front);
    const bottle=(x,z)=>[[x,y-.1,z],[x+.79,y-.1,z],[x+.79,y-.1,z+.85],
      [x+.59,y-.1,z+1.03],[x+.56,y-.1,z+1.28],[x+.23,y-.1,z+1.28],[x+.2,y-.1,z+1.03],[x,y-.1,z+.85]];
    const cool=[],warm=[];
    for(let row=0;row<2;row++)for(let col=0;col<3;col++)
      ((row+col)%2?cool:warm).push(bottle(x0+.97+col*1.22,5.45+row*2.35));
    p.tiles(cool,'#a4dfcd',2,front);p.tiles(warm,'#efb374',2,front);
    for(const z of [5.1,7.45])bottles.push([[x0+.8,y-.13,z],[x1-1.95,y-.13,z]]);
  }
  p.ink(bottles,'#9cc8c5',.52,1,front);
}

function cycleRack(p){
  const steel='#98aeb7',tire='#1b2839';
  for(const x of [-8.7,0,8.7]){
    p.ink([[[x,-2.6,.2],[x,-2.6,3.5],[x,-2.2,4.25],[x,2.1,4.25],[x,2.7,3.5],[x,2.7,.2]]],steel,.68,1);
  }
  // Two step-through bikes, tucked at different angles into the rail.
  function bike(cx,y,dir,paint){
    const point=(x,z)=>[cx+x*dir,y+x*.095*dir,z];
    const wheel=(cx,rad)=>Array.from({length:15},(_,j)=>{
      const a=j*Math.PI/7;return point(cx+rad*Math.cos(a),2.4+rad*Math.sin(a));
    });
    const hubs=[point(-3.9,2.4),point(3.9,2.4)];
    for(const x of [-3.9,3.9]){
      p.ink([wheel(x,2.21)],tire,1.24);
      p.ink([wheel(x,1.85)],'#a5c1bd',.46,1);
    }
    const pedal=point(-.2,1.87),saddle=point(-1.35,5.3),head=point(2.45,4.8);
    p.ink([[hubs[0],saddle,pedal,hubs[0]],[pedal,head,hubs[1]],[saddle,point(.45,3.55),head]],paint,.97);
    p.ink([[head,point(2.55,6.07),point(3.43,6.19)],[point(-1.99,5.55),point(-.8,5.55)]],steel,.76,1);
    p.ink([[point(-2.2,5.65),point(-.85,5.65)]],tire,.9,1);
    p.ink([[point(2.62,4.95),point(4.5,4.95),point(4.86,6.1),point(2.45,6.1)]],'#b79578',.52,2);
  }
  bike(-3.9,-1.65,1,'#efa575');bike(3.95,1.6,-1,'#62d1ca');
}

function platformTimetable(p){
  // The roof-mounted board is double-sided. Its pixels form a tram pictogram.
  p.ink([[[6,0,13],[6,0,14.85]],[[13.2,0,13],[13.2,0,14.85]]],'#9fb5bd',.72,1);
  for(const [y,side] of [[-.35,front],[.35,back]]){
    p.tile(fascia(4.5,14.8,y,14.63,19.5),'#243a48',1,side);
    p.ink([[[4.8,y,19.2],[14.5,y,19.2]]],'#edbc7f',.57,1,side);
    p.ink([[[9.1,y,17.7],[13.9,y,17.7]],[[9.1,y,16.3],[12.25,y,16.3]]],'#ffd08d',.66,1,side);
    p.tiles([fascia(5.45,7.97,y,16.1,18.05),fascia(5.68,6.14,y,15.57,16.07),fascia(7.25,7.75,y,15.57,16.07)],'#a5dccb',2,side);
    p.tile(fascia(5.8,7.63,y,17,17.72),'#2d4d56',2,side);
  }
}

export function drawStreetProp(kind,painter){
  const draw={cart:marketCart,vending:vendingPair,cycles:cycleRack,shelter:platformTimetable}[kind];
  if(draw)draw(painter);
}
