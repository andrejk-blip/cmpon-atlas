import {drawCityPerson} from './people-geometry.js?v=depth1';
import {cutPlan, material as M, ovalPlan} from '../neoseoul-geometry.js?v=sky1';

const homeStone = ['#7a8d91', '#536c70', '#394c59', '#93acac'];
const clay = ['#c19a80', '#997365', '#705663', '#c39888'];
const garden = ['#45685f', '#38534d', '#2b4146', '#66877b'];
const stone = ['#e1cfc1', '#c9aaaa', '#997f91', '#dabdb4'];
const gold = ['#e3bf76', '#b08d61', '#725e62', '#e3ca9e'];
const teal = ['#628c93', '#406575', '#304858', '#78a5a1'];
const walls = ['#edc28a', '#b4c9bd', '#e9b59c', '#d2bdcf', '#cbd3a3'];
const clothes = ['#336679', '#825369', '#466b59', '#805a47', '#414866'];
const skin = ['#da9f74', '#945e49', '#c48463', '#efbe95'];

function batch(p) {
  const layers = new Map();
  return {
    add(order, paint, polygon) {
      if (p.orbitMesh) {
        p.face(polygon, paint);
        return;
      }
      if (!layers.has(order)) layers.set(order, new Map());
      const paints = layers.get(order);
      if (!paints.has(paint)) paints.set(paint, []);
      const points = polygon.map(pt => p.point(pt).map(v => v.toFixed(2)).join(','));
      paints.get(paint).push('M' + points.join('L') + 'Z');
    },
    finish() {
      for (const order of [...layers.keys()].sort((a,b) => a-b)) {
        for (const [fill, paths] of layers.get(order)) {
          p.element('path', {d:paths.join(''), fill, 'pointer-events':'none'});
        }
      }
    }
  };
}

function apartmentFacade(p, n, side, floors, bays, top, block, offset) {
  // Keep the rooms on their own wall after a turn; a small physical offset prevents depth flicker.
  const [x0,y0,x1,y1,nx,ny] = side;
  const wall = batch(p),residents=[];
  const span=Math.hypot((x1-x0)*n.w,(y1-y0)*n.h);
  const at = (u,z,layer) => [
    x0 + (x1-x0)*u + nx*(.0007 + layer*.00024),
    y0 + (y1-y0)*u + ny*(.0007 + layer*.00024), z
  ];
  const floorHeight = (top-9) / floors;
  for (let floor=0; floor<floors; floor++) {
    for (let bay=0; bay<bays; bay++) {
      const room = block*53 + offset*19 + floor*7 + bay;
      const start = (bay+.15)/bays, width=.7/bays;
      const sill = 8.7 + floor*floorHeight, height=floorHeight*.76;
      const shape = (order,paint,polygon) => wall.add(order,paint,
        polygon.map(([u,v]) => at(start+u*width,sill+v*height,order)));
      const rect = (order,paint,left,bottom,right,upper) =>
        shape(order,paint,[[left,bottom],[right,bottom],[right,upper],[left,upper]]);
      rect(0,'#2d434c',-.06,-.1,1.06,1.11);
      rect(1,walls[room%walls.length],0,0,1,1);
      const scene = room%4;
      if (p.detail===2) {
        // Kitchen, reading chair, playroom or dining room. All the details live behind the glass.
        rect(2,'#ac8c7e',0,0,1,.13);
        if(scene===0) {
          rect(2,'#75918d',.02,.08,.28,.52);
          rect(2,'#f1dab3',.01,.50,.30,.57);
          rect(2,'#9b795e',.02,.76,.36,.83);
          rect(3,'#5e8988',.06,.83,.14,.95);
        } else if (scene===1) {
          rect(2,'#825a67',.04,.14,.3,.43);
          rect(2,'#9f7379',.04,.34,.15,.57);
          rect(2,'#91784f',.82,.58,.85,.82);
          shape(2,'#f9e1a3',[[.73,.81],[.95,.81],[.88,.97],[.79,.97]]);
        } else if(scene===2) {
          rect(2,'#be7964',.02,.12,.19,.28);
          rect(2,'#8ba69a',.14,.12,.26,.23);
          rect(2,'#9b8070',.80,.69,.97,.88);
        } else {
          rect(2,'#997258',.02,.30,.37,.38);
          rect(2,'#997258',.06,.09,.11,.32);
          rect(2,'#f1e0bb',.16,.38,.26,.46);
        }
        // The curtain varies between flats. Leave the centre unobstructed.
        shape(3,room%2?'#b97774':'#829c96',[[.95,0],[1,0],[1,1],[.84,1],[.93,.62]]);
      }
      const members=2+room%3;
      for(let j=0;j<members;j++){
        const seated=(scene===1||scene===3)&&j===0;
        const u=.18+j*(.64/(members-1))+(room%2)*.027;
        const size=j===0?.85:j===1&&room%4!==0?.76:.48+(room+j)%3*.07;
        const h=Math.min(height*size,span*width/(members+.18)*2.75);
        const feet=at(start+u*width,sill+height*.09,3);
        // A shallow loggia puts real bodies between the room's back wall and its projecting sill.
        feet[0]+=nx*h*.17/n.w;feet[1]+=ny*h*.17/n.h;
        const options={height:h,seed:room*11+j,yaw:Math.atan2(nx,ny)+(j%2?.47:-.42),coat:clothes[(room+j*2)%clothes.length],
          skin:skin[(block+floor+j*3)%skin.length],hairStyle:j===0&&room%3===0?'bun':j%3===0?'bob':'short',
          age:size<.7?'child':undefined,pose:seated?'sit':j===1&&room%5===0?'wave':'stand',accessory:seated?'tablet':undefined,
          maxDetail:p.orbitMesh?0:Math.min(2,p.detail)};
        residents.push([feet,options]);
      }
      if(p.detail>0){
        const a=at(start-width*.035,sill-height*.015,3),b=at(start+width*1.04,sill-height*.015,3);
        const ledge=height*.24;
        wall.add(8,'#a8b2a1',[a,b,[b[0]+nx*ledge/n.w,b[1]+ny*ledge/n.h,b[2]],[a[0]+nx*ledge/n.w,a[1]+ny*ledge/n.h,a[2]]]);
      }
      if(p.detail>0) rect(8,'#718883',-.03,-.095,1.04,-.01);
    }
  }
  wall.finish();
  for(const [feet,options] of residents)drawCityPerson(p,n,feet,options);
}

function residence(p, n, block) {
  const {x,y,w,d,h,floors,bays,id}=block;
  const stonework=id===1?clay:homeStone;
  p.box(x-.006,y-.008,x+w+.006,y+d+.008,4,6.1,M.zinc);
  p.box(x,y,x+w,y+d,6.1,h,stonework);
  const sides=[
    [x,y,x+w,y,0,-1,bays], [x+w,y,x+w,y+d,1,0,2],
    [x+w,y+d,x,y+d,0,1,bays], [x,y+d,x,y,-1,0,2]
  ];
  sides.forEach(([a,b,c,e,nx,ny,count],index)=>{
    if (nx*p.si+ny*p.co>.00001)
      apartmentFacade(p,n,[a,b,c,e,nx,ny],floors,count,h,id,index);
  });
  p.box(x-.006,y-.009,x+w+.006,y+d+.009,h,h+1.2,stonework,{strip:id===1?'#e7b590':'#9ccbba'});
  const plantX=x+w*.18, plantY=y+d*.22;
  p.box(plantX,plantY,plantX+w*.32,plantY+d*.37,h+1.23,h+3,M.steel);
  if(p.detail>0){
    p.box(x+w*.6,y+d*.17,x+w*.89,y+d*.35,h+1.22,h+1.8,garden);
    if(p.detail===2){
      const grilles=[];
      for(let j=0;j<4;j++) grilles.push([[x+w*(.61+j*.066),y+d*.20,h+1.86],[x+w*(.61+j*.066),y+d*.31,h+1.86]]);
      p.strokes(grilles,'#88a590',1.0);
      p.box(x+w*.16,y+d*.69,x+w*.49,y+d*.86,h+1.25,h+1.85,teal);
      p.face([[x+w*.15,y+d*.68,h+1.9],[x+w*.5,y+d*.68,h+1.9],[x+w*.5,y+d*.88,h+2.6],[x+w*.15,y+d*.88,h+2.6]],'#3a596b','#9cb0b0',.65);
      p.strokes([.23,.33,.43].map(u=>[[x+w*u,y+d*.68,h+2.0],[x+w*u,y+d*.88,h+2.7]]),'#a2b3b0',.54);
    }
    p.strokes([.04,.12,.20].map(v=>[[plantX+w*v,plantY+d*.07,h+3.1],[plantX+w*v,plantY+d*.32,h+3.1]]),'#354a58',.72);
    p.line([[x+w*.74,y+d*.77,h+1.2],[x+w*.74,y+d*.77,h+4.0]],'#adbdbe',.75);
  }
}

function person(p,n,x,y,z,height,coat,options={}){
  const {dress=false,child=false,facing=1,skinTone='#dba582',bouquet=false}=options;
  const seed=Math.round(x*997+y*431);
  return drawCityPerson(p,n,[x,y,z],{height,seed,coat,skin:skinTone,age:child?'child':undefined,
    yaw:facing*(bouquet||facing<0?Math.PI*.48:Math.PI*.28),hairStyle:dress?'bun':seed%3?'short':'bob',
    garment:dress?'dress':undefined,accessory:bouquet?'bouquet':options.push?'badge':undefined,
    pose:bouquet||options.push?'carry':child?'wave':'stand',accent:dress?'#d5a89f':'#9fcbba'});
}

function tree(p,n,x,y,base,h=8,flowering=false) {
  p.solid(ovalPlan(x,y,.021,.020,8),base,base+.6,garden);
  p.line([[x,y,base+.5],[x,y,base+h*.58]],'#a6947b',1.22);
  const r=Math.min(n.w*.043,h*.34), colors=flowering?['#cb949d','#ebbed0','#a8839c','#deabb7']:['#567c6c','#749278','#457568','#90ad86'];
  const pts=Array.from({length:6},(_,i)=>{
    const a=2*Math.PI*i/6;
    return [x+Math.cos(a)*r/n.w,y+Math.sin(a)*r/n.h,base+h*.73];
  });
  for (let i=0;i<pts.length;i++) {
    p.face([pts[i],pts[(i+1)%6],[x,y,base+h]],colors[i%4]);
    p.face([pts[(i+1)%6],pts[i],[x,y,base+h*.42]],colors[(i+2)%4]);
  }
}

export function drawHouseholds(p,top,n) {
  p.pavement();
  p.solid(cutPlan(.055,.058,.948,.93,.055),3.81,4.35,garden);
  const court=[[.14,.55],[.82,.55],[.82,.88],[.31,.88],[.31,.76],[.14,.76]];
  p.face(court.map(([x,y])=>[x,y,4.4]),'#889590','#b1b8a5',.7);
  const blocks=[
    {x:.068,y:.09,w:.40,d:.25,h:top-4,floors:6,bays:4,id:0},
    {x:.568,y:.13,w:.35,d:.31,h:top*.77,floors:5,bays:3,id:1},
    {x:.12,y:.53,w:.32,d:.21,h:top*.51,floors:3,bays:3,id:2}
  ];
  const items=blocks.map(b=>[b.x+b.w/2,b.y+b.d/2,()=>residence(p,n,b)]);
  for(const [x,y,h] of [[.11,.84,7],[.49,.77,7.8],[.88,.82,8.5],[.50,.43,7.2]]){
    items.push([x,y,()=>tree(p,n,x,y,4.4,h)]);
  }
  items.push([.67,.67,()=>{
    p.solid(cutPlan(.554,.56,.779,.72,.16),4.4,4.8,clay);
    const frame=[[[.58,.60,4.8],[.63,.65,9],[.68,.60,4.8]],[[.66,.67,4.8],[.71,.72,9],[.76,.67,4.8]],
      [[.63,.65,9],[.71,.72,9]]];
    p.strokes(frame,'#dfba80',1.15);
    p.line([[.644,.66,9],[.644,.66,6.05],[.673,.685,6.05],[.673,.685,9]],'#516576',.68);
  }]);
  if(p.detail>0){
    items.push([.61,.83,()=>person(p,n,.61,.83,4.45,4.55,'#ac745f')]);
    items.push([.66,.81,()=>{
      person(p,n,.66,.81,4.45,3.0,'#7dbfb1',{child:true});
      const pt=[.688,.809,4.9];
      const ball=p.circle(pt,Math.max(.45,p.k*.48),'#e7b369','#8a6254',.5);
      if(!p.orbitMesh&&p.detail===2) p.animate(ms=>{
        const t=(1-Math.cos(ms/740))*.5;
        const pos=p.point([pt[0]+t*.035,pt[1],pt[2]+Math.sin(t*Math.PI)*1.45]);
        ball.setAttribute('cx',pos[0].toFixed(2));ball.setAttribute('cy',pos[1].toFixed(2));
      });
    }]);
    items.push([.812,.72,()=>person(p,n,.812,.72,4.45,4.3,'#667792')]);
  }
  p.layer(items);
}

function ring(p,n,x,y,z,r,paint) {
  const ringWidth=r*.21;
  const point=(angle,radius,dy)=>[
    x+radius*Math.cos(angle)/n.w, y+dy/n.h, z+Math.sin(angle)*radius
  ];
  // Two gold faces and the outer rim form a freestanding metal ring, visible from both entrances.
  const count=20,front=p.co>=0?.42:-.42;
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2,b=(i+1)/count*Math.PI*2;
    p.face([point(a,r,-front),point(b,r,-front),point(b,r,front),point(a,r,front)],'#9b7550');
    p.face([point(a,r,front),point(b,r,front),point(b,r-ringWidth,front),point(a,r-ringWidth,front)],paint);
  }
}

function arch(p, cx, cy, halfWidth, radiusZ, impost, depth) {
  const facing=p.co>=0?1:-1;
  const faceY=cy+facing*depth/2,backY=cy-facing*depth/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    const at=(angle,w,h,y)=>[cx+Math.cos(angle)*w,y,impost+Math.sin(angle)*h];
    p.face([at(a,halfWidth,radiusZ,backY),at(b,halfWidth,radiusZ,backY),
      at(b,halfWidth,radiusZ,faceY),at(a,halfWidth,radiusZ,faceY)],'#bda694');
    p.face([at(a,halfWidth,radiusZ,faceY),at(b,halfWidth,radiusZ,faceY),
      at(b,halfWidth*.78,radiusZ*.76,faceY),at(a,halfWidth*.78,radiusZ*.76,faceY)],i%3===0?'#ead9c5':'#e4cbb9');
  }
  for(const sign of [-1,1]){
    const x=cx+sign*halfWidth*.90;
    p.box(x-.018,cy-depth*.66,x+.018,cy+depth*.66,6,7.65,stone);
    p.box(x-.013,cy-depth/2,x+.013,cy+depth/2,7.65,impost,stone);
    p.box(x-.018,cy-depth*.61,x+.018,cy+depth*.61,impost-.7,impost+.2,gold);
    if(p.detail===2) p.strokes([-.005,.005].map(dx=>[[x+dx,faceY+facing*.001,7.7],[x+dx,faceY+facing*.001,impost-.75]]),'#b39488',.55);
  }
}

function stroller(p,n,x,y,z,offset){
  // Wheels, raised hood and a parent with a hand on the handle are visible against the light forecourt.
  const bodyW=Math.min(5,n.w*.071),bodyD=Math.min(2.7,n.h*.06);
  const at=(u,v,h)=>[x+u*bodyW/n.w,y+v*bodyD/n.h,z+h];
  for(const v of [-.47,.47]){
    const projection=p.co>=0?1:-1;
    const wheel=(u)=>Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4;return at(u+Math.cos(a)*.14,v+.015*projection,.55+Math.sin(a)*.55);
    });
    for(const u of [-.29,.34])p.face(wheel(u),'#39444f');
    p.strokes([[at(-.31,v,.7),at(.24,v,2.1)],[at(.32,v,.68),at(-.14,v,1.95),at(-.72,v,3.2)]],'#776a65',.82);
  }
  p.solid(cutPlan(x-bodyW*.46/n.w,y-bodyD*.45/n.h,x+bodyW*.5/n.w,y+bodyD*.45/n.h,.15),z+1.6,z+2.35,teal);
  p.face([at(.02,-.48,2.4),at(.18,-.48,3.22),at(.45,-.48,3.04),at(.51,-.48,2.40)],
    '#a1beb7');
  p.face([at(.02,-.48,2.4),at(.18,-.48,3.22),at(.18,.48,3.22),at(.02,.48,2.4)],'#bad4c7');
  p.face([at(.18,-.48,3.22),at(.45,-.48,3.04),at(.45,.48,3.04),at(.18,.48,3.22)],'#80a99e');
  person(p,n,x-offset/n.w,y,z,5.75,'#657c87',{facing:1,push:true});
}

function petals(p,n,x,y,z) {
  const marks=[];
  for(let i=0;i<9;i++){
    const hue=['#f1acc5','#ffe1b3','#e8bb97'][i%3];
    const pos=(elapsed)=>{
      const t=(elapsed/3900+i*.419)%1;
      return [x+(.36+.24*i)*Math.cos(1.7*i+2.8*t)/n.w,
        y+(.5+.18*i)*Math.sin(2*i+2.5*t)/n.h,z+1+Math.sin(t*Math.PI)*4.5];
    };
    const position=pos(0);
    if(p.orbitMesh){
      p.face([position,[position[0]+.39/n.w,position[1],position[2]+.32],
        [position[0]+.72/n.w,position[1],position[2]+.07]],hue);
      continue;
    }
    const [u,v]=p.point(position);
    const mark=p.element('ellipse',{cx:u,cy:v,rx:Math.max(.4,p.k*.27),ry:Math.max(.28,p.k*.13),fill:hue,'pointer-events':'none'});
    marks.push({mark,pos});
  }
  if(marks.length)p.animate(elapsed=>{
    for(const {mark,pos} of marks){
      const [x,y]=p.point(pos(elapsed));
      mark.setAttribute('cx',x.toFixed(2));mark.setAttribute('cy',y.toFixed(2));
    }
  });
}

export function drawFamilyRegistry(p,top,n){
  p.pavement();
  p.solid(cutPlan(.057,.07,.948,.89,.075),3.8,5.1,stone);
  p.solid(cutPlan(.24,.43,.755,.89,.03),5.12,5.8,stone);
  p.solid(cutPlan(.275,.435,.727,.82,.025),5.82,6.5,stone);
  p.face([[.42,.48,6.53],[.58,.48,6.53],[.596,.79,6.53],[.402,.79,6.53]],'#af757c');
  const hall=()=>{
    p.solid(cutPlan(.19,.095,.815,.46,.075),5.1,top*.50,stone);
    const near=p.co>0?.462:.093;
    for(let i=0;i<5;i++){
      const left=.245+i*.106;
      p.face([[left,near,7.2],[left+.072,near,7.2],[left+.072,near,top*.405],
        [left+.058,near,top*.445],[left+.014,near,top*.445],[left,near,top*.405]],i===2?'#376572':'#53838a','#bea58a',.62);
      if(p.detail>0){
        const y=near+(p.co>0?.001:-.001);
        p.strokes([[[left+.036,y,7.25],[left+.036,y,top*.44]],[[left,y,top*.373],[left+.072,y,top*.373]]],'#96b8ad',.68);
        p.line([[left-.002,y,7.22],[left+.074,y,7.22]],'#c5aa87',1.1);
        p.line([[left+.01,y,top*.404],[left+.022,y,top*.43]],'#a7c7bc',.83);
      }
    }
    p.solid(cutPlan(.159,.073,.846,.49,.064),top*.50,top*.54,stone);
    p.solid(cutPlan(.225,.135,.78,.423,.1),top*.54,top*.59,teal,{strip:'#f4cc91'});
    const drum=ovalPlan(.50,.28,.172,.12,16);
    p.solid(drum,top*.59,top*.624,stone);
    const high=ovalPlan(.50,.28,.094,.065,16);
    for(let i=0;i<drum.length;i++){
      const j=(i+1)%drum.length;
      const nx=Math.cos((i+.5)*Math.PI/8),ny=Math.sin((i+.5)*Math.PI/8);
      if(!p.orbitMesh&&nx*p.si+ny*p.co<-.04)continue;
      p.face([[...drum[i],top*.624],[...drum[j],top*.624],[...high[j],top*.735],[...high[i],top*.735]],i%2?'#83a3a2':'#728e96','#aeaaa0',.42);
    }
    p.face(high.map(pt=>[...pt,top*.735]),'#acb7ac');
    const r=Math.min(top*.108,n.w*.10),height=top*.75+r;
    ring(p,n,.50-r*.46/n.w,.273,height,r,'#e6b976');
    ring(p,n,.50+r*.46/n.w,.295,height,r,'#f5d399');
  };
  const court=[
    [.5,.27,hall],
    [.50,.515,()=>arch(p,.50,.515,.17,top*.17,top*.31,.035)],
    [.36,.61,()=>tree(p,n,.36,.61,6.55,7,true)],
    [.65,.60,()=>tree(p,n,.65,.60,6.55,6.8,true)],
    [.52,.61,()=>{
      person(p,n,.475,.60,6.55,6.8,'#fcf0d7',{dress:true,bouquet:true,skinTone:'#bd8264'});
      person(p,n,.535,.597,6.55,7.1,'#364654',{facing:-1});
      if(p.detail===2)petals(p,n,.502,.59,12.5);
    }],
    [.50,.525,()=>person(p,n,.50,.525,6.55,6.2,'#835d6b')],
    [.78,.81,()=>stroller(p,n,.78,.81,5.15,Math.min(4,n.w*.06))]
  ];
  if(p.detail>0){
    for(const x of [.148,.852]){
      court.push([x,.66,()=>{
        p.solid(cutPlan(x-.044,.564,x+.044,.747,.19),5.14,6.5,gold);
        p.solid(cutPlan(x-.04,.57,x+.04,.74,.19),6.5,7.1,garden);
        const blossoms=[];
        for(let i=0;i<7;i++){
          const px=x-.021+(i%2)*.034,py=.59+i*.02;
          blossoms.push([[px,py,7.13],[px,py,7.94+(i%2)*.42]]);
          if(p.detail===2)p.circle([px,py,8+(i%2)*.42],Math.max(.45,p.k*.22),i%2?'#eec3b9':'#f9d59c');
        }
        p.strokes(blossoms,'#a5b993',.75);
      }]);
    }
    court.push([.375,.73,()=>person(p,n,.375,.73,6.55,6.0,'#708786')]);
    court.push([.64,.72,()=>person(p,n,.64,.72,6.55,5.9,'#b67783')]);
    court.push([.69,.75,()=>person(p,n,.69,.75,6.55,3.6,'#d7a056',{child:true})]);
    court.push([.835,.80,()=>person(p,n,.835,.80,5.16,3.4,'#759db0',{child:true})]);
  }
  p.layer(court);
}
