import {material as M} from '../neoseoul-geometry.js?v=sky1';
import {child,fmt} from './spire-life.js?v=spirelife1';

const axis=[.5,.515],groundZ=4.57;
const warm='#ffe1a3',steel='#9aadb2';
const landing=['#7b939b','#506775','#374a59','#8a9da0'];
const timber=['#cf9b73','#ad7c60','#785c50','#cfa583'];
const portal=['#a4c7c7','#638b99','#426777','#91b1b8'];
const pavement=r=>groundZ+(r<.28?1.36:r<.30?.98:r<.32?.63:r<.34?.30:0);
const paths=[
  [[.221,-.034],[.272,-.034],[.310,-.042],[.346,-.052],[.389,-.058],[.443,-.041],[.477,-.069]],
  [[.475,.023],[.433,.048],[.395,.056],[.349,.035],[.310,.025],[.272,.031],[.221,.031]],
  [[.402,-.106],[.387,-.063],[.374,-.021],[.389,.023],[.424,.049],[.458,.065],[.481,.097]],
  [[.470,-.054],[.446,-.009],[.428,.046],[.406,.066],[.383,.056],[.35,.03],[.308,.028],[.274,.035],[.221,.035]]
];
const clothes=[
  ['#ba7455','#643e42','#e2b696'],['#4a8f9b','#2d4356','#c39374'],
  ['#dfab71','#3a4b60','#aa7560'],['#8d80aa','#394659','#dcb69b'],
  ['#6b9b84','#344f52','#b97c5d'],['#bd8996','#755b5d','#efd1a5']
];

function court(p,n,i){
  const a=-1.42+Math.PI/3+i*Math.PI*2/3,dx=Math.cos(a),dy=Math.sin(a);
  const pt=(r,l,z=groundZ)=>[axis[0]+dx*r-dy*l,axis[1]+dy*r+dx*l,z];
  const rect=(r0,t0,r1,t1,z)=>[pt(r0,t0,z),pt(r1,t0,z),pt(r1,t1,z),pt(r0,t1,z)];
  const box=(r0,t0,r1,t1,z0,z1,material,style)=>p.solid(rect(r0,t0,r1,t1,0).map(([x,y])=>[x,y]),z0,z1,material,style);
  return {pt,rect,box,width:n.w,height:n.h,depth:dx*n.w*p.si+dy*n.h*p.co};
}

function entrance(p,{pt,box}){
  box(.130,-.098,.238,.098,groundZ,12.9,portal,{rim:'#b1c8c9'});
  if(!p.detail){
    p.face([pt(.220,-.119,12),pt(.220,.119,12),pt(.340,.112,11.44),pt(.340,-.112,11.44)],'#598794','#aeccca',.66);
    p.line([pt(.340,-.112,11.4),pt(.340,.112,11.4)],warm,.86);
    return;
  }
  const glazing=[],jambs=[],doorLines=[];
  for(let n=0;n<6;n++){
    const l=-.091+n*.0308,r=l+.028;
    glazing.push([pt(.239,l,6.12),pt(.239,r,6.12),pt(.239,r,11.56),pt(.239,l,11.56)]);
    jambs.push([pt(.239,l,6.12),pt(.239,l,11.6)]);
    if(n===2||n===3)doorLines.push([pt(.241,l+.007,7.57),pt(.241,l+.007,9.25)]);
  }
  for(const [i,pane] of glazing.entries())p.face(pane,i===2||i===3?'#344d59':i%2?'#c29770':'#b2c2aa');
  p.strokes(jambs,'#6f7a7c',.68);
  p.strokes(doorLines,'#f8db9e',.67);
  p.line([pt(.24,-.092,11.65),pt(.24,.092,11.65)],warm,1.05);
  for(let step=0;step<4;step++){
    const radius=.34-step*.021;
    box(radius-.022,-.108,radius,.108,groundZ,groundZ+.32*(step+1),landing);
    if(p.detail)p.line([pt(radius,-.105,groundZ+.33*(step+1)),pt(radius,.105,groundZ+.33*(step+1))],'#e8c99a',.6);
  }
  box(.239,-.107,.277,.107,groundZ,groundZ+1.40,landing);
  p.strokes([-.101,.101].map(l=>[pt(.326,l,4.92),pt(.326,l,11.48)]),steel,1.03);
  const awning=[pt(.217,-.117,12.0),pt(.217,.117,12.0),pt(.338,.114,11.48),pt(.346,.08,11.42),pt(.346,-.08,11.42),pt(.338,-.114,11.48)];
  p.face(awning,'#467789','#b6c8c8',.78,false,.88);
  p.face([pt(.338,-.114,11.50),pt(.346,-.08,11.45),pt(.346,.08,11.45),pt(.338,.114,11.50),
    pt(.338,.114,10.99),pt(.346,.08,10.94),pt(.346,-.08,10.94),pt(.338,-.114,10.99)],'#48616c');
  p.line([pt(.338,-.114,11.46),pt(.346,-.080,11.4),pt(.346,.08,11.4),pt(.338,.114,11.46)],'#ffe1aa',1.22);
  if(p.detail&&!p.realtime){
    for(let i=0;i<5;i++){
      const t=-.110+i*.044,r=t+.040;
      p.face([pt(.228,t,11.98),pt(.329,t,11.54),pt(.329,r,11.54),pt(.228,r,11.98)],
        i%2?'#6297a1':'#79abb3',undefined,.4,false,.73);
    }
    p.strokes([-.07,-.024,.024,.07].map(t=>[pt(.222,t,12.05),pt(.339,t,11.51)]),'#bddbe0',.65);
    const rails=[-.112,.112].map(t=>[pt(.275,t,8.35),pt(.344,t,7.27)]);
    p.strokes(rails,'#b2c8c6',.72);
    p.strokes([-.089,-.045,0,.045,.089].map(t=>[pt(.344,t,11.16),pt(.344,t+.016,11.16)]),'#ffdfaa',1.22);
  }
}

function bench(p,{pt,box},r,l){
  box(r-.010,l-.040,r+.010,l+.040,5.48,5.9,timber);
  p.strokes([l-.029,l+.029].map(t=>[pt(r-.007,t,5.5),pt(r-.007,t,4.65)]),'#435c62',.79);
  p.strokes([[pt(r-.010,l-.039,6.72),pt(r-.010,l+.039,6.72)],
    [pt(r-.005,l-.037,5.92),pt(r-.005,l+.037,5.92)]],'#d9b78c',.66);
}
function tree(p,{pt,box},r,l){
  box(r-.026,l-.028,r+.026,l+.028,groundZ,5.5,landing);
  p.line([pt(r,l,5.45),pt(r+.002,l,10.5)],'#896d69',1.1);
  const limbs=[[[r,l,7.3],[r-.018,l+.012,9]],[[r,l,8],[r+.017,l-.011,9.6]]];
  p.strokes(limbs.map(arm=>arm.map(q=>pt(...q))),'#a48f78',.61);
  const tones=['#4f8d85','#6a9d8b','#afd0ab','#91b497','#6c9d8b','#68a08b'];
  const crown=[[-.034,-.006,0],[-.013,-.024,.3],[.020,-.020,.6],[.032,.003,.15],[.014,.028,-.1],[-.015,.026,.18]];
  const clusters=p.detail===2&&!p.realtime?[[-.019,.011,9.3,.77],[.019,-.008,9.6,.72],[0,0,10.5,.87]]:[[0,0,9.6,1]];
  for(const [dr,dl,z,s] of clusters){
    const rim=crown.map(([u,v,t])=>pt(r+dr+u*s,l+dl+v*s,z+t)),tip=pt(r+dr-.004,l+dl+.005,z+1.6*s),low=pt(r+dr+.004,l+dl,z-1.1*s);
    for(let i=0;i<rim.length;i++){p.face([rim[i],rim[(i+1)%rim.length],low],'#527d74');p.face([rim[i],rim[(i+1)%rim.length],tip],tones[i]);}
  }
}

function kiosk(p,{pt,box},r,l){
  box(r-.025,l-.050,r+.020,l+.050,groundZ,8.5,['#d5a77e','#a37861','#6e5960','#c89e79']);
  box(r-.029,l-.056,r+.029,l+.056,8.48,8.90,landing);
  p.strokes([-.041,.041].map(t=>[pt(r+.021,l+t,8.84),pt(r+.021,l+t,11.2)]),'#b2bcba',.75);
  const roof=[pt(r-.034,l-.06,11.58),pt(r+.036,l-.06,11.14),pt(r+.036,l+.06,11.14),pt(r-.034,l+.06,11.58)];
  p.face(roof,'#d7a278','#ecc49c',.56);
  p.line([pt(r+.036,l-.06,11.12),pt(r+.036,l+.06,11.12)],warm,.86);
  if(p.detail===2&&!p.realtime){
    for(let i=0;i<4;i++){
      const t=l-.056+i*.03;
      p.face([pt(r-.034,t,11.6),pt(r+.036,t,11.16),pt(r+.036,t+.011,11.16),pt(r-.034,t+.011,11.6)],'#e5c4a0');
    }
    p.face([pt(r+.021,l-.045,5.48),pt(r+.021,l+.045,5.48),pt(r+.021,l+.045,7.75),pt(r+.021,l-.045,7.75)],'#55717a');
    const shelves=[5.99,6.76,7.4].map(z=>[pt(r+.022,l-.041,z),pt(r+.022,l+.041,z)]);
    p.strokes(shelves,'#98aba8',.56);
    const cups=[],bottles=[];
    for(let i=0;i<5;i++){
      const t=l-.037+i*.014;
      cups.push([pt(r+.017,t,8.94),pt(r+.017,t,9.51)]);
      bottles.push([pt(r+.023,t,6.82),pt(r+.023,t,7.22)],[pt(r+.023,t+.004,6.05),pt(r+.023,t+.004,6.42)]);
    }
    p.strokes(cups,'#efddba',1.15);p.strokes(bottles,'#bbceae',.75);
    p.line([pt(r+.028,l+.041,10.98),pt(r+.028,l+.041,10.45)],'#805e55',.62);
    p.circle(pt(r+.028,l+.041,10.04),Math.min(3.2,p.k*.48),'#f3c575','#c7946f',.36);
    for(const t of [-.046,.046])p.line([pt(r+.022,l+t,5.13),pt(r+.022,l+t,8.36)],'#deb389',.62);
  }
}

function bicycleStand(p,{pt},r,l){
  for(let i=0;i<3;i++){
    const t=l+i*.020;
    p.line([pt(r-.021,t,groundZ),pt(r-.021,t,5.9),pt(r-.011,t,6.15),pt(r+.014,t,6.15),pt(r+.020,t,5.8),pt(r+.020,t,groundZ)],steel,.64);
  }
  if(p.detail<2||p.realtime)return;
  for(const [i,t] of [l-.004,l+.038].entries()){
    const rings=[-.015,.017].map(dr=>Array.from({length:11},(_,j)=>{const a=j*Math.PI/5;return pt(r+dr+Math.cos(a)*.010,t,5.14+Math.sin(a)*.52);}));
    p.strokes(rings,'#344e5b',.62);
    p.line([pt(r-.015,t,5.14),pt(r-.007,t,5.85),pt(r+.010,t,5.64),pt(r+.017,t,5.14),pt(r+.003,t,5.15),pt(r-.007,t,5.85)],i?'#dd9b62':'#6aa8aa',.61);
  }
}

function streetLamp(p,{pt},r,l){
  p.line([pt(r,l,groundZ),pt(r,l,10.60),pt(r+.012,l,10.94),pt(r+.030,l,10.94)],'#96a9b0',.85);
  p.line([pt(r+.015,l,10.8),pt(r+.030,l,10.8)],warm,1.55);
}

function walkers(p,life,c,i){
  const {pt}=c;
  const count=p.detail===2?5:3;
  for(let j=0;j<count;j++){
    const route=paths[(i+j)%paths.length],h=2.46+((i*3+j)%4)*.16;
    const colors=clothes[(i*3+j)%clothes.length];
    if(p.realtime){
      const [r,t]=route[(j+1)%route.length],z=pavement(r);
      p.line([pt(r,t,z),pt(r,t,z+h*.7)],colors[0]);
      p.line([pt(r,t,z+h*.67),pt(r,t,z+h)],colors[2]);
      continue;
    }
    const travel=route.map(([r,t])=>p.point(pt(r,t,pavement(r)+.05)));
    const cumulative=[0];
    // Time each leg from distances on the actual pavement instead of camera pixels.
    for(let k=1;k<route.length;k++){const a=pt(...route[k-1]),b=pt(...route[k]);cumulative.push(cumulative.at(-1)+Math.hypot((b[0]-a[0])*c.width,(b[1]-a[1])*c.height));}
    const total=cumulative.at(-1),start=i*.219+j*.205,period=10200+j*1193+i*721;
    const s=Math.max(.31,Math.min(p.k*.39,4.2))*(h/2.7),walker=p.element('g',{'pointer-events':'none','data-spire-pedestrian':''});
    child(walker,'ellipse',{cx:.25,cy:.12,rx:2.28,ry:.52,fill:'#243b4d',opacity:.43});
    const legs=child(walker,'path',{fill:'none',stroke:'#324752','stroke-width':.62,'stroke-linecap':'round'});
    child(walker,'path',{d:j%3===0?'M-.62 -4.98Q.25 -5.36 1.03 -4.77l.52 2.43-.37.76-2.36-.04.3-1.6Z':'M-.72 -4.9Q.2 -5.42.98 -4.76l.34 1.44.57 1.4-2.75.03.43-1.68Z',fill:colors[0],stroke:colors[1],'stroke-width':.21});
    child(walker,'circle',{cx:.26,cy:-5.91,r:.94,fill:colors[2]});
    child(walker,'path',{d:j%3===2?'M-.74 -5.95q-.22-1.6 1.22-1.41.97.1.96 1.26l-.48-.2-.28-.44-1.03.4-.14 1.1Z':'M-.67 -5.95q.02-1.44 1.33-1.21.89.24.71 1.22l-.52-.25-.9.03-.28.67Z',fill:colors[1]});
    const arm=child(walker,'g');
    child(arm,'path',{d:'M.42 -4.47l.06 1.39.62.51',stroke:colors[1],'stroke-width':.48,fill:'none','stroke-linecap':'round'});
    if(j%2===0)child(arm,'path',{d:'M.62 -2.72h1.28v1.13H.58Z',fill:j%4?'#a16d54':'#445360','stroke-width':.18,stroke:'#253c47'});
    life.figure(ms=>{
      const t=(ms/period+start)%1,u=t*total;
      let leg=1;while(leg<cumulative.length-1&&cumulative[leg]<u)leg++;
      const a=travel[leg-1],b=travel[leg],v=(u-cumulative[leg-1])/(cumulative[leg]-cumulative[leg-1]);
      const x=a[0]+(b[0]-a[0])*v,y=a[1]+(b[1]-a[1])*v;
      const cycle=ms/(182+j*11)+j*2,stride=Math.sin(cycle),face=b[0]>=a[0]?1:-1;
      walker.setAttribute('transform','translate('+fmt(x)+' '+fmt(y-.14*s*Math.abs(stride))+') scale('+fmt(s*face)+' '+fmt(s)+')');
      walker.setAttribute('opacity',fmt(Math.max(0,Math.min(1,t/.038,(1-t)/.048))));
      legs.setAttribute('d','M-.25 -2.12L'+fmt(-.5+stride*.6)+' -1.08 '+fmt(stride*.98)+' 0M.56 -2.1L'+fmt(.47-stride*.46)+' -1.05 '+fmt(.44-stride*.94)+' 0');
      arm.setAttribute('transform','rotate('+fmt(-stride*13)+' .42 -4.47)');
    });
  }
}

export function drawSpireCourts(p,life,n,near){
  for(let i=0;i<3;i++){
    const c=court(p,n,i),{pt,rect,box}=c;
    if((c.depth>=0)!==near)continue;
    p.face(rect(.227,-.108,.458,.106,groundZ+.018),'#547682');
    if(p.detail){
      p.strokes([-.093,-.055,0,.055,.093].map(t=>[pt(.344,t,groundZ+.03),pt(.455,t,groundZ+.03)]),'#8fa6a7',.47,.74);
      p.strokes([.35,.379,.405,.430,.455].map(r=>[pt(r,-.104,groundZ+.03),pt(r,.104,groundZ+.03)]),'#a9b5b0',.47,.74);
    }
    entrance(p,c);
    if(!p.detail)continue;
    // Place fixtures and foot traffic in the same local square at every heading.
    const pieces=[
      [.361,-.127,()=>i===1?kiosk(p,c,.361,-.127):bicycleStand(p,c,.361,-.130)],
      [.394,.124,()=>tree(p,c,.394,.122)],
      [.430,.099,()=>bench(p,c,.430,.110)],
      [.418,-.111,()=>streetLamp(p,c,.418,-.111)]
    ];
    if(p.detail===2&&!p.realtime){
      pieces.push([.322,.129,()=>{box(.312,.115,.326,.153,groundZ,8.13,landing);
        p.face([pt(.327,.119,5.81),pt(.327,.149,5.81),pt(.327,.149,7.91),pt(.327,.119,7.91)],'#7ac3bf');
        p.strokes([6.24,6.79,7.33].map(z=>[pt(.328,.121,z),pt(.328,.143,z)]),'#d0edcd',.48);
      }]);
      pieces.push([.445,-.070,()=>{for(const t of [-.079,.077]){p.line([pt(.446,t,groundZ),pt(.446,t,5.72)],'#bcc6bd',.96);p.circle(pt(.446,t,5.73),Math.min(1.2,p.k*.3),warm);}}]);
    }
    pieces.push([.38,0,()=>walkers(p,life,c,i)]);
    p.layer(pieces.map(([r,l,draw])=>[...pt(r,l,groundZ).slice(0,2),draw]));
  }
}
