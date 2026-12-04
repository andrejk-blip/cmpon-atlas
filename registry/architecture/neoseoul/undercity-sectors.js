// Orthographic cutaway plates. Only the back plate is opaque: floor slabs,
// window mullions and machines at other depths are projected by the island.
const W=320,H=144,TAU=Math.PI*2;
const rooms={
  server:{top:'#0b2336',rear:'#204657',floor:'#244457',trim:'#94dbec',glow:'#49cbe0',light:'#7eeaef'},
  pump:{top:'#082d38',rear:'#286061',floor:'#2a555a',trim:'#b2d8c8',glow:'#69d8ba',light:'#9cedd5'},
  power:{top:'#312530',rear:'#6c4439',floor:'#513f3c',trim:'#daba83',glow:'#f49a53',light:'#ffd79a'},
  repair:{top:'#202839',rear:'#475367',floor:'#485460',trim:'#b0bead',glow:'#9eaff0',light:'#e5bf74'}
};

function polygon(c,points,fill,edge,width=.75){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
function path(c,points,color,width=1){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();
}
function box(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function ellipse(c,x,y,rx,ry,fill,edge,width=.7){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
function shade(c,a,b,stops){
  const g=c.createLinearGradient(...a,...b);
  for(const [offset,color] of stops)g.addColorStop(offset,color);
  return g;
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  box(c,x-r,y-r,r*2,r*2,g);
}
function tube(c,points,shell,highlight,w=5){
  path(c,points,'#182a34',w+2.25);path(c,points,shell,w);
  path(c,points.map(([x,y])=>[x,y-w*.24]),highlight,Math.max(.7,w*.16));
}
function feet(c,x,y,w){
  ellipse(c,x+w*.50,y+2,w*.56,3.8,'rgba(5,14,24,.29)');
  polygon(c,[[x,y-2],[x+w-5,y-2],[x+w+2,y],[x+w-1,y+2.5],[x-3,y+.5]],'#7c8b87','#3b5055',.7);
}
function cuboid(c,x,y,w,h,recede,front,side,top){
  box(c,x,y,w,h,front);
  polygon(c,[[x,y],[x+recede,y-recede*.5],[x+w+recede,y-recede*.5],[x+w,y]],top);
  polygon(c,[[x+w,y],[x+w+recede,y-recede*.5],[x+w+recede,y+h-recede*.5],[x+w,y+h]],side);
}
function panel(c,x,y,w,h,hue){
  cuboid(c,x,y,w,h,2,'#263941','#203239','#879a90');box(c,x+2,y+2,w-4,h*.40,'#0e2931');
  path(c,[[x+3,y+h*.32],[x+w*.31,y+h*.27],[x+w*.41,y+h*.33],[x+w*.54,y+h*.17],[x+w*.62,y+h*.28],[x+w-3,y+h*.23]],hue,.9);
  for(let i=0;i<3;i++)ellipse(c,x+4+i*(w-8)/3,y+h*.67,1.05,1.05,i===0?hue:'#ad986e');
}
function lamp(c,x,y,w,hue){
  box(c,x-1,y,w+2,3.1,'#24353c');box(c,x,y+1,w,1.3,hue);
}
function striping(c,x,y,w){
  box(c,x,y,w,2.7,'#be9c68');
  for(let i=0;i<w-3;i+=7)polygon(c,[[x+i,y],[x+i+3,y],[x+i+1,y+2.7],[x+i-1,y+2.7]],'#554e48');
}
function roomShell(c,role,v){
  const m=rooms[role],vanish=154+(v-1.5)*15,roof=23,deck=101;
  box(c,0,0,W,H,shade(c,[0,0],[0,H],[[0,m.top],[.58,m.rear],[1,m.floor]]));
  polygon(c,[[0,0],[W,0],[265,roof],[54,roof]],m.top);
  polygon(c,[[0,H],[W,H],[265,deck],[54,deck]],shade(c,[0,deck],[0,H],[[0,m.rear],[1,m.floor]]));
  polygon(c,[[0,0],[54,roof],[54,deck],[0,H]],shade(c,[0,0],[54,0],[[0,m.top],[1,m.rear]]));
  polygon(c,[[W,0],[265,roof],[265,deck],[W,H]],shade(c,[W,0],[265,0],[[0,m.top],[1,m.rear]]));
  // These short perspective rails remain useful when a window reveals only
  // a narrow fragment of the hall.
  for(const x of [28,76,122,166,212,258,300]){
    const end=vanish+(x-vanish)*.66;
    path(c,[[x,H],[end,deck]],'#829394',.58);
    path(c,[[x,0],[end,roof]],'#506970',1.25);
  }
  path(c,[[0,H],[54,deck],[265,deck],[W,H]],'#9aab9e',.86);
  for(const x of [62,105,149,193,236]){box(c,x,roof,1.15,deck-roof,'rgba(171,201,192,.18)');}
  const fixtures=[83,167,240].map((x,i)=>x+((v+i)%3)*4);
  for(const x of fixtures){
    const g=shade(c,[x,roof],[x,deck],[[0,'rgba(191,225,211,.11)'],[1,'rgba(175,200,198,0)']]);
    polygon(c,[[x-9,roof],[x+9,roof],[x+29,deck],[x-26,deck]],g);
    lamp(c,x-12,roof-2.2,24,m.light);
  }
  for(const y of [114,133])path(c,[[0,y],[W,y]],'rgba(130,152,146,.24)',.65);
}
function rack(c,x,y,w,h,variant,scale=1){
  const glowHue=variant%3===0?'#62d4bf':variant%3===1?'#73d3ed':'#aaa1dc';
  cuboid(c,x,y,w,h,5*scale,'#203744','#132733','#738993');
  box(c,x+1.5*scale,y+1,w-3*scale,h-2,'#0e2634');
  const units=Math.max(4,Math.floor(h/(8*scale)));
  for(let i=0;i<units;i++){
    const q=y+2.2*scale+i*(h-4*scale)/units;
    box(c,x+2.4*scale,q,w-4.9*scale,(h-5.3*scale)/units-1.0*scale,i%3===0?'#344a58':'#29414e');
    box(c,x+4*scale,q+scale,w*.46,.72*scale,'#748e9a');
    box(c,x+w-5.45*scale,q+1.4*scale,2.1*scale,1.25*scale,i%5===1?'#e4b574':glowHue);
    if(w>16)for(let k=0;k<3;k++)box(c,x+4.4*scale+k*2.6*scale,q+3.0*scale,.9*scale,1.0*scale,'#152d3a');
  }
  path(c,[[x+1.45*scale,y+2.2*scale],[x+1.45*scale,y+h-1.4*scale]],glowHue,.70*scale);
}
function serverWall(c,v){
  const portal=145+(v%3-1)*15,lit=v%2?'#8abde2':'#82d6ce';
  glow(c,portal+13,59,48,'rgba(62,202,214,.28)');
  cuboid(c,portal-7,37,35,62,3,'#587780','#324f59','#8aafb0');
  box(c,portal-3,41,26,56,'#122e3e');
  path(c,[[portal-2,96],[portal-2,42],[portal+21,42],[portal+21,96]],lit,1.65);
  box(c,portal+8,45,1.2,49,'#557479');lamp(c,portal+1,36.3,17,lit);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const dx=23+i*22,w=12+i*1.1,x=side<0?portal-dx-w:portal+31+dx-19;
    const h=35+i*6.8,y=55-i*3.1;
    rack(c,x,y,w,h,v+i,.7+i*.035);
  }
  for(const side of [-1,1]){
    const outer=side<0?12:309,inner=side<0?portal-9:portal+31;
    tube(c,[[outer,11],[outer+side*-21,15],[inner,29]],'#597988','#94bfc6',3);
  }
  for(const y of [103,116,132]){const spread=(y-99)*.64;path(c,[[portal-3-spread,y],[portal+22+spread,y]],lit,.72);}
}
function heatTank(c,x,y,w,h,lit){
  box(c,x,y,w,h,shade(c,[x,y],[x+w,y],[[0,'#2c5359'],[.21,'#71999a'],[.43,'#9cc0b4'],[.76,'#557d80'],[1,'#274c54']]));
  ellipse(c,x+w*.5,y,w*.5,w*.14,'#adc7b8','#789a97',.73);
  ellipse(c,x+w*.5,y+h,w*.5,w*.14,'#507a7b');
  for(let i=0;i<3;i++)ellipse(c,x+w*.5,y+h*(.12+i*.31),w*.49,w*.11,'rgba(0,0,0,0)','#547877',1.15);
  box(c,x+w*.36,y+6,w*.12,h-11,'#40696e');box(c,x+w*.39,y+h*.28,w*.05,h*.5,lit);
}
function impeller(c,x,y,r,v){
  ellipse(c,x,y,r,r,'#172a34','#829f9f',2.2);
  ellipse(c,x,y,r*.84,r*.84,'#36545e','#c5c6a9',1.3);
  for(let i=0;i<7;i++){
    const a=TAU*i/7+v*.31,q=(b,rad)=>[x+Math.cos(b)*rad,y+Math.sin(b)*rad];
    polygon(c,[q(a,r*.19),q(a+.04,r*.64),q(a+.28,r*.76),q(a+.58,r*.72),q(a+.48,r*.46)],i%2?'#a4b9b1':'#819fa2','#526d77',.6);
  }
  ellipse(c,x,y,r*.23,r*.23,'#d7c6a0','#617a7b',1.15);
  for(let i=0;i<8;i++){const a=i*TAU/8;ellipse(c,x+r*.91*Math.cos(a),y+r*.91*Math.sin(a),.83,.83,'#d3d4b8');}
}
function pumpWall(c,v){
  const x=v%2?124:194;
  glow(c,x,62,68,'rgba(79,222,188,.21)');
  for(let i=0;i<3;i++){
    const X=x<160?192+i*24:52+i*26,Y=46+i%2*4;
    tube(c,[[X+8,Y],[X+8,29],[X+21,26]],'#6b9694','#a0cfbe',3.3);
    heatTank(c,X,Y,17.2,43-i%2*5,'#91e5c4');
  }
  const r=v>=2?28:24;
  tube(c,[[8,75],[24,75],[31,55],[x-r,55]],'#4e8688','#a6c9b6',8.4);
  tube(c,[[x+r,75],[x+r+16,75],[x+r+22,85],[307,85]],'#587c84','#a6b0a7',6);
  if(v<2)impeller(c,x,65,r,v);
  else{
    // A chill-water heat exchanger has two oval end caps and a finned bundle.
    heatTank(c,x-23,37,47,51,'#8de6ca');
    for(let i=0;i<6;i++)path(c,[[x-15,44+i*6],[x+16,46+i*6]],'#d6dfbf',1.1);
    panel(c,x+17,68,14,16,'#a9eccd');
  }
  for(let i=0;i<5;i++)path(c,[[30+i*59,112],[34+i*59,104],[50+i*59,104]],'#74a9a0',1.10);
}
function insulator(c,x,bottom,h,w){
  box(c,x-1,bottom-h,2,h,'#8b7b68');
  for(let j=0;j<5;j++){
    const y=bottom-h*(j+1)/6;
    ellipse(c,x,y,w*(.85-j*.07),1.25,'#d7c9a7','#8d9788',.52);
  }
}
function coil(c,x,y,w,h,warm=true){
  box(c,x+w*.18,y-3,w*.64,h+6,'#526269');
  box(c,x+w*.13,y,w*.74,h,shade(c,[x,y],[x+w,y],[[0,'#534447'],[.25,'#9e6146'],[.55,'#ec9e58'],[1,'#5d4140']]));
  for(let j=0;j<8;j++){
    const q=y+(j+.35)*h/8;
    ellipse(c,x+w*.5,q,w*.5,h*.07,warm?'#b0764e':'#8e745b',warm?'#ffbf6f':'#dbc792',.94);
    path(c,[[x+w*.15,q+.4],[x+w*.43,q+h*.025]],warm?'#fff0ad':'#c3ba95',.65);
  }
}
function powerWall(c,v){
  const core=v%2?194:100;
  glow(c,core,60,74,'rgba(255,154,73,.34)');
  const frame=shade(c,[core-27,0],[core+27,0],[[0,'#59515a'],[.48,'#aaa18a'],[1,'#5d5857']]);
  box(c,core-31,39,62,7.2,frame);box(c,core-31,85,62,7.2,frame);
  coil(c,core-26,47,18,37,true);coil(c,core+8,47,18,37,true);
  for(let i=0;i<4;i++){
    const X=core<144?172+i*20:38+i*20;
    cuboid(c,X,65,13.2,28,2.5,'#574e53','#384349','#a09780');
    insulator(c,X+6,64,17,4.0);
    path(c,[[X+6,46],[X+6,41],[X+17,36]],'#ddae78',1.0);
    for(let j=0;j<4;j++)box(c,X+2.5+j*2.5,69,1.25,18,'#8f8278');
  }
  for(let i=0;i<3;i++){
    const y=21+i*4.05;
    tube(c,[[2,y],[core-36,y],[core-21,y+7],[core+20,y+7],[core+36,y],[316,y]],'#a56e50','#d9af78',2.7);
  }
  striping(c,core-37,94,74);
}
function craneGirder(c,x,y,w,paint){
  box(c,x,y,w,2.6,paint);box(c,x,y+10,w,2.4,paint);
  for(let i=0;i<w-10;i+=16)path(c,[[x+i,y+9.9],[x+i+6.6,y+2.0],[x+i+14.2,y+9.9]],paint,1.6);
}
function toolWall(c,x,y,w,h){
  box(c,x,y,w,h,'#293943');box(c,x+2,y+2,w-4,h-4,'#40545c');
  for(let j=0;j<3;j++)for(let i=0;i<7;i++)ellipse(c,x+5+i*(w-10)/6,y+5+j*(h-10)/2,.54,.54,'#829195');
  for(let i=0;i<5;i++){
    const px=x+6+i*(w-12)/5,py=y+7+i%2*3;
    path(c,[[px-1.4,py-2],[px-1.2,py+.5],[px+.7,py+1.1],[px+1.65,py-1.5]],'#c5c6b3',1.10);
    path(c,[[px+.3,py+.5],[px+.7,py+9]],'#b9bbac',1.1);
  }
}
function repairWall(c,v){
  const door=v%2?72:183,trol=v%2?186:109;
  glow(c,door+17,64,63,'rgba(117,157,212,.23)');
  box(c,door,40,47,58,'#283949');
  for(let i=0;i<7;i++){box(c,door+3,43+i*7.4,41,5.9,i%2?'#617487':'#556878');}
  striping(c,door,98,47);
  for(const x of v%2?[151,219]:[39,109]){
    toolWall(c,x,51,43,23);cuboid(c,x-1,79,47,3,2,'#bb956e','#856e61','#d8b381');
    box(c,x+1,82,3,13,'#73868a');box(c,x+40,82,3,13,'#6d8589');
  }
  craneGirder(c,11,16,297,'#c7a364');
  box(c,trol-6,27.8,12,4,'#67737b');tube(c,[[trol-2,31],[trol-2,51.4]],'#a7a5a0','#d3c3a2',1.4);
  path(c,[[trol-2,51],[trol-2,55],[trol+1,57.4],[trol+5,55.8],[trol+5.4,53.8]],'#e3c18d',1.65);
}
function serverEquipment(c,v){
  const x=v%2?191:49,other=v%2?74:220;
  feet(c,x-3,131,56);
  if(v<2){
    rack(c,x,59,25,70,v,1.05);rack(c,x+25,59,23,70,v+2,1.05);
    tube(c,[[x+5,57],[x+5,50],[x+35,50],[x+35,57]],'#637e87','#9eb9be',2.45);
  }else{
    // A lower storage library is glazed, with visible paired tape reels.
    cuboid(c,x,80,54,49,6,'#516873','#293e4d','#809a9d');
    box(c,x+3,84,48,31,'#193541');box(c,x+3,118,48,7,'#2b424d');
    for(let i=0;i<4;i++){
      const X=x+9+i*10.4,Y=95+(i%2)*9;
      ellipse(c,X,Y,5,5,'#8b9b93','#b2c2ad',.73);ellipse(c,X,Y,2,2,'#345163');
      for(let j=0;j<3;j++){
        const a=j*TAU/3+.23;ellipse(c,X+2.9*Math.cos(a),Y+2.9*Math.sin(a),.70,.70,'#3f5b69');
      }
    }
    path(c,[[x+4,84],[x+23,84],[x+13,113]],'rgba(147,204,205,.36)',.65);
    box(c,x+5,121,15,.9,'#73cee0');
  }
  feet(c,other,130,32);
  cuboid(c,other,114,29,14,4,'#435c67','#2b4452','#8aa0a3');
  cuboid(c,other+4,103,24,11,3.8,'#3d535e','#283d4b','#8b9fa0');
  for(let j=0;j<3;j++)box(c,other+3,117+j*3,20,1,'#78929d');
  box(c,other+7,107,13,1.4,'#82cbd0');
}
function pumpEquipment(c,v){
  const x=v%2?198:56,other=v%2?62:220;
  feet(c,x-5,131,64);
  if(v<2){
    const Y=101;
    cuboid(c,x-1,118,52,10,5,'#657c80','#344d55','#8ea8a4');
    const barrel=shade(c,[0,Y-17],[0,Y+18],[[0,'#a5c1b6'],[.21,'#729798'],[.49,'#537983'],[1,'#314b60']]);
    box(c,x+20,Y-16,33,32,barrel);ellipse(c,x+51,Y,4,16,'#597b80');
    for(const i of [25,35,45]){path(c,[[x+i,Y-15],[x+i+1.6,Y-7],[x+i+1.6,Y+7],[x+i,Y+15]],'#90acab',1.25);}
    tube(c,[[x+43,84],[x+43,72],[x+56,65],[x+65,65]],'#77a0a2','#bfd3bf',5.2);
    impeller(c,x+12,Y,19.5,v+1);
    tube(c,[[x-8,104],[x-17,108],[x-17,120],[x-29,120]],'#588b8e','#acd1bb',4.4);
  }else{
    const Y=80;
    heatTank(c,x,Y,27,42,'#93efd0');heatTank(c,x+25,Y+6,21,36,'#9bdbb3');
    tube(c,[[x+11,Y-1],[x+11,Y-7],[x+34,Y-7],[x+34,Y+5]],'#a1bbb3','#dce5ca',3.65);
    tube(c,[[x+10,123],[x+10,128],[x+39,128],[x+39,122]],'#628e93','#afc6af',3.1);
  }
  feet(c,other,130,28);
  tube(c,[[other-2,126],[other+3,117],[other+16,117],[other+18,126],[other+29,126]],'#7a9292','#acc1b1',5.8);
  const xval=other+10;
  lineValve(c,xval,116,7.8);
}
function lineValve(c,x,y,r){
  path(c,[[x,y],[x,y-r*1.6]],'#b2a581',1.9);
  const cy=y-r*1.86;
  ellipse(c,x,cy,r,r*.44,'rgba(0,0,0,0)','#d68b69',1.7);
  path(c,[[x-r,cy],[x+r,cy]],'#c67c60',1);path(c,[[x,cy-r*.4],[x,cy+r*.4]],'#d59b76',.86);
}
function powerEquipment(c,v){
  const x=v%2?185:48,other=v%2?71:226;
  feet(c,x-3,131,72);
  if(v%3!==2){
    // Laminated iron yoke around the two copper windings.
    const iron=shade(c,[x,0],[x+64,0],[[0,'#66747a'],[.38,'#a4a59a'],[.77,'#657079'],[1,'#43535e']]);
    cuboid(c,x+1,76,59,6,5,iron,'#585e62','#b0ada0');
    cuboid(c,x+1,116,59,9,5,iron,'#515861','#a19e92');
    coil(c,x+7,82,16,34,true);coil(c,x+38,82,16,34,v%2===0);
    for(const n of [10,48]){
      insulator(c,x+n,73,13,4.0);
      tube(c,[[x+n,60],[x+n,54],[x+n+8,50]],'#b78863','#e1b682',1.8);
    }
    striping(c,x,126,60);
  }else{
    cuboid(c,x+4,94,58,33,6,'#687274','#38464f','#b4ab96');
    for(let j=0;j<9;j++)box(c,x+7+j*5.7,99,2.4,22,'#384a52');
    for(let j=0;j<3;j++){
      const u=x+14+j*18,ped=88-j%2*4;
      insulator(c,u,ped,18+j%2*4,5.2);
      path(c,[[u,ped-20],[u+2,ped-24],[u+11,ped-27]],'#c99565',1.7);
    }
  }
  feet(c,other,130,27);
  cuboid(c,other,100,24,27,4,'#817761','#4c5051','#baa982');
  panel(c,other+3,102,17,14,'#e4b571');box(c,other+3.4,120,14,2,'#a89a7b');
}
function gear(c,x,y,r){
  const pts=[];
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    for(const [d,ratio] of [[0,.78],[.07,1],[.28,1],[.36,.78]])pts.push([x+r*Math.cos(a+d)*ratio,y+r*Math.sin(a+d)*ratio]);
  }
  polygon(c,pts,'#99a5a1','#495c65',.85);
  ellipse(c,x,y,r*.54,r*.54,'#5a7078');ellipse(c,x,y,r*.23,r*.23,'#b9b8a2');
}
function repairEquipment(c,v){
  const x=v%2?172:42,other=v%2?56:224;
  feet(c,x-1,131,75);
  if(v<2){
    for(const px of [4,52]){
      ellipse(c,x+px,127,4.4,4.4,'#263943','#61757a',.9);
      ellipse(c,x+px,127,1.7,1.7,'#8a9490');
    }
    cuboid(c,x,118,60,6,6,'#b49a68','#786b59','#d7bd85');
    for(const u of [7,44])cuboid(c,x+u,111,6,8,2,'#697d82','#405768','#98a3a2');
    cuboid(c,x+13,90,36,22,6,'#657985','#475c68','#a4a99d');
    gear(c,x+22,98,12);gear(c,x+40,102,8.5);
    for(let j=0;j<3;j++)path(c,[[x+45+j*2.35,89],[x+46+j*2.35,83],[x+49+j*2.35,82]],'#d4b887',1.32);
    path(c,[[x+15,111],[x+11,115],[x+14,119],[x+5,121]],'#d99d72',1.1);
  }else{
    // Scissor jack carrying a detached track bogie.
    cuboid(c,x+2,123,60,5,5,'#859798','#4b5e66','#b4b9a2');
    for(const off of [0,24]){path(c,[[x+7+off,123],[x+29+off,107]],'#e0ad68',3);path(c,[[x+8+off,107],[x+29+off,123]],'#848e90',3);}
    cuboid(c,x+2,105,63,4,4,'#c7a473','#7b7365','#dfc599');
    cuboid(c,x+8,91,49,8,4,'#6a7a83','#455c67','#a9aeaa');
    for(let j=0;j<3;j++)gear(c,x+15+j*16,99,6.6);
  }
  feet(c,other,131,30);
  cuboid(c,other,108,27,19,4,'#9d7160','#724f4e','#d7ab88');
  for(let j=0;j<3;j++){box(c,other+2.3,112+j*4.2,22,1.1,'#665558');box(c,other+8.1,111+j*4.2,8.3,.74,'#cbb69d');}
  tube(c,[[other+4,107],[other+4,102],[other+12,102]],'#7e9095','#b4c3b9',1.45);
}
const wallPainters={server:serverWall,pump:pumpWall,power:powerWall,repair:repairWall};
const foregroundPainters={server:serverEquipment,pump:pumpEquipment,power:powerEquipment,repair:repairEquipment};
function paintPlate(c,options,wall){
  const {role,width,height,variant,index=0,side=0}=options;
  if(!rooms[role]||!(width>0&&height>0))return;
  const v=((variant??(index+side*3))%4+4)%4;
  c.save();
  try{
    c.scale(width/W,height/H);
    c.beginPath();c.rect(0,0,W,H);c.clip();
    if(wall){roomShell(c,role,v);wallPainters[role](c,v);}
    else foregroundPainters[role](c,v);
  }finally{c.restore();}
}
export function paintSectorWall(ctx,options){paintPlate(ctx,options,true);}
export function paintSectorEquipment(ctx,options){paintPlate(ctx,options,false);}
