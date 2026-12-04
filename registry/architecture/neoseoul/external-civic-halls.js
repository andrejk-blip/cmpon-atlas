import {cutPlan,M,ovalPlan,F,ink,stone,wood,jade,steel,slate,brass,ground,bench,planter,visitor,column,table,letters} from './civic-source-props.js?v=districts1';

const claret=['#b28691','#98707d','#775d71','#d4adab'];
const sage=['#b6c8ac','#83a89a','#627e7b','#c7d7b8'];
const cobalt=['#5989a3','#416b86','#375474','#91b8be'];
const ivory=['#e1dbbf','#c6bd9f','#98938a','#d7ceb7'];
function terrazzo(p,color){
  const seams=[.18,.34,.50,.66,.82].map(x=>[[x,.12,F+.06],[x,.89,F+.06]]);
  p.strokes(seams,color,.42,.55);
}
function canopy(p,x0,x1,y0,y1,z){
  for(const x of [x0+.025,x1-.025])for(const y of [y0+.02,y1-.02])column(p,x,y,F,z,jade);
  for(const x of [x0,x1-.012])p.box(x,y0,x+.012,y1,z,z+.8,wood);
  for(let i=0;i<8;i++){
    const x=x0+(x1-x0)*i/8;
    p.box(x,y0,x+(x1-x0)*.05,y1,z+.78,z+1.57,wood);
  }
}
function cane(p,x,y){
  p.line([[x,y,F+.12],[x+.003,y+.014,F+4.4],[x-.003,y+.010,F+5.25],[x-.013,y+.01,F+5.2]],'#6c503e',1.55);
  p.line([[x,y,F+.13],[x,y,F+.67]],'#b9aaa0',1.5);
}
export function pensionGardens(p,n){
  ground(p,sage,'#c7c394');if(p.detail)terrazzo(p,'#94a398');
  p.face([[.047,.614,F+.07],[.95,.614,F+.07],[.95,.796,F+.07],[.047,.796,F+.07]],'#d5c6a9');
  const people=[],scene=[];
  const elder=(x,y,coat,hair,pose='stand',extra={},route=null)=>{
    const style={height:7.7,coat,hair,skin:'#dbaf8c',hairStyle:'short',trousers:'#595c66',pose,accessory:'scarf',accent:'#be936d',...extra};
    people.push([x,y,()=>visitor(p,n,x,y,style,route)]);
  };
  scene.push([.239,.34,()=>{
    p.solid(cutPlan(.075,.12,.438,.47,.16),F,16.3,stone,{bands:1,windows:true});
    p.solid(cutPlan(.061,.108,.45,.481,.14),16.25,18.3,jade,{rim:'#bbcfb0'});
    p.box(.168,.129,.333,.304,18.27,19.65,wood);
    if(p.co>0||p.orbitMesh){
      p.face([[.16,.472,11.3],[.359,.472,11.3],[.359,.472,15.9],[.16,.472,15.9]],'#496f67');
      letters(p,'СФР',.183,.474,11.92,.149,3.35,'#f3edc6',1.03);
    }
  }]);
  scene.push([.729,.358,()=>canopy(p,.510,.904,.161,.531,17.1)]);
  for(const x of [.58,.815])scene.push([x,.351,()=>bench(p,x,.351,.138)]);
  scene.push([.298,.834,()=>bench(p,.298,.834,.196)]);
  for(const [x,y] of [[.08,.50],[.457,.162],[.922,.53],[.645,.851]])
    scene.push([x,y,()=>planter(p,x,y,.031)]);
  elder(.233,.844,'#8e7691','#c4c6c7','sit',{hairStyle:'bun',yaw:.1});
  elder(.329,.842,'#6d8388','#d6d3c4','sit',{accessory:'bag'});
  elder(.588,.365,'#b38978','#ddd1be','sit',{yaw:.12});
  elder(.804,.372,'#778383','#b8bcc5','sit',{yaw:-.10,garment:'carcoat'});
  elder(.390,.688,'#917972','#c8c0ab','stand',{height:8.1,garment:'carcoat'},{dx:.148,dy:.006,period:17400,start:.24});
  if(p.detail){
    elder(.681,.704,'#7c7b9b','#d4d7d0','stand',{hairStyle:'bob',accessory:'bag'},{dx:.148,dy:0,period:15100,start:.66});
    elder(.562,.499,'#b59672','#e6ded2','stand',{hairStyle:'bun',yaw:2.5});
    scene.push([.569,.499,()=>cane(p,.57,.512)],[.316,.875,()=>cane(p,.317,.873)],
      [.622,.503,()=>visitor(p,n,.623,.501,{coat:'#5e978e',accent:'#e3cb89',accessory:'badge',yaw:-1.6})]);
  }
  p.layer([...scene,...people]);
}

function archiveBook(p,x,y,w,d,z){
  const end=y+d/2,back=y-d/2,l=x-w*.5,r=x+w*.5;
  p.box(l-.009,back-.018,r+.009,end+.018,z,z+.85,claret);
  for(const side of [-1,1]){
    const a=side<0?l:r,b=x+side*.009;
    const pages=[[b,back,z+1.0],[a,back+.015,z+6.6],[a,end-.012,z+6.3],[b,end,z+1.1]];
    p.face([[b,end,z+.91],[a,end-.012,z+4.85],pages[2],pages[3]],'#c5ad8a');
    p.face(pages,'#efe0b3','#c8b388',.62);
    if(p.detail)for(let i=0;i<5;i++){
      const v=back+d*(.18+i*.135);
      p.line([[x+side*w*.089,v,z+2.02],[x+side*w*.405,v,z+5.68]],i?'#ad9c84':'#a16a69',i?.58:.93);
    }
  }
  p.line([[x,back,z+1.15],[x,end,z+1.15]],'#9a575a',1.1);
}
function cases(p,x){
  p.box(x-.08,.140,x+.08,.468,F,17.6,wood);
  const y=.470;if(p.co<0&&!p.orbitMesh)return;
  for(let k=0;k<4;k++){
    const z=5.1+k*2.85;
    p.face([[x-.069,y,z],[x+.069,y,z],[x+.069,y,z+2.43],[x-.069,y,z+2.43]],k%2?'#9d7166':'#aa7e68','#735e53',.47);
    p.line([[x-.018,y+.001,z+1.69],[x+.019,y+.001,z+1.69]],'#e3c88a',.84);
  }
}
export function vitalRecords(p,n){
  ground(p,ivory,'#d7c6a8');if(p.detail)terrazzo(p,'#c7b9a2');
  const blocks=[];
  blocks.push([.495,.26,()=>{
    p.solid(cutPlan(.047,.100,.951,.442,.11),F,12.0,claret,{bands:1});
    p.layer([.16,.335,.510,.685,.853].map(x=>[x,.28,()=>cases(p,x)]));
    p.solid(cutPlan(.043,.097,.955,.500,.09),17.57,18.55,claret,{rim:'#dabaa3'});
    archiveBook(p,.505,.296,.495,.345,18.57);
    for(const x of [.095,.916]){
      p.solid(ovalPlan(x,.298,.040,.119,8),18.55,20.0,brass);
      p.solid(ovalPlan(x,.298,.030,.091,8),19.98,21.1,ivory);
    }
  }]);
  blocks.push([.478,.732,()=>{
    table(p,.476,.728,.243,.131);
    p.face([[.433,.692,F+6.10],[.518,.706,F+6.10],[.513,.752,F+6.10],[.429,.739,F+6.10]],'#fff0d5');
    p.box(.539,.702,.570,.748,F+6.04,F+7.13,brass);
    p.box(.549,.718,.560,.737,F+7.12,F+8.76,claret);
  }]);
  for(const x of [.147,.851])blocks.push([x,.633,()=>{
    column(p,x,.629,F,19.1,claret);
    p.box(x-.027,.602,x+.027,.651,18.9,20.23,brass);
    p.solid(ovalPlan(x,.627,.019,.042,6),20.2,22.0,ivory);
  }]);
  blocks.push([.480,.576,()=>visitor(p,n,.48,.575,{coat:'#688c88',accent:'#d6c3a7',pose:'work',hairStyle:'bun',accessory:'badge'})],
    [.514,.820,()=>visitor(p,n,.513,.82,{coat:'#727a94',accessory:'tablet',yaw:Math.PI})],
    [.364,.808,()=>visitor(p,n,.363,.809,{coat:'#b88884',hairStyle:'bob',yaw:Math.PI})],
    [.231,.782,()=>visitor(p,n,.231,.782,{height:5.7,age:'child',coat:'#ba9a5c',yaw:.4},{dx:.073,dy:-.015,period:7300})]);
  if(p.detail){
    blocks.push([.746,.752,()=>visitor(p,n,.746,.752,{coat:'#82727f',accessory:'parcel'},{dx:.098,dy:.021,period:8850,start:.4})]);
    blocks.push([.081,.755,()=>planter(p,.081,.755,.028)]);
  }
  p.layer(blocks);
}

function glassWall(p,x0,y0,x1,y1,z){
  p.face([[x0,y0,F+.45],[x1,y1,F+.45],[x1,y1,z],[x0,y0,z]],'@clearGlass',null,0,false,.12);
  for(const v of [0,.5,1]){
    const x=x0+(x1-x0)*v,y=y0+(y1-y0)*v;
    p.line([[x,y,F+.2],[x,y,z]],'#708e9c',.98);
  }
  p.line([[x0,y0,z],[x1,y1,z]],'#b0c2c2',1.08);
}
function shield(p,x,y,z,w,h){
  const q=(u,v)=>[x+w*u,y,z+h*v];
  p.face([q(-.5,1),q(.5,1),q(.43,.36),q(0,0),q(-.43,.36)],'#d9b475','#f4e3b2',.7);
  p.face([q(-.31,.84),q(.31,.84),q(.28,.42),q(0,.17),q(-.28,.42)],'#396989');
}
export function migrationOffice(p,n){
  ground(p,steel,'#b2c5bd');
  p.solid(cutPlan(.055,.078,.948,.925,.055),F,F+.2,stone);
  if(p.detail){
    const floor=F+.28;
    p.strokes([[[.105,.695,floor],[.81,.695,floor]],[[.85,.56,floor],[.855,.29,floor]]],'#a2b3ad',1.04);
  }
  const walls=[
    [.069,.479,-p.si,()=>glassWall(p,.07,.111,.07,.839,18.5)],
    [.934,.479,p.si,()=>glassWall(p,.93,.111,.93,.839,18.5)],
    [.175,.839,p.co,()=>glassWall(p,.07,.839,.351,.839,18.5)],
    [.798,.839,p.co,()=>glassWall(p,.652,.839,.93,.839,18.5)]
  ];
  for(const w of walls)if(w[2]<0)w[3]();
  const scene=[[.49,.218,()=>{
    p.box(.072,.093,.927,.305,F+.2,20.0,cobalt,{bands:1,windows:false});
    p.box(.065,.086,.934,.319,19.8,21.5,slate);
    p.box(.367,.11,.633,.31,21.48,25.9,cobalt);
    if(p.co>0||p.orbitMesh){
      for(const x of [.105,.368,.685]){
        const y=.3065;
        p.face([[x,y,9.3],[x+.196,y,9.3],[x+.196,y,17.92],[x,y,17.92]],'#263e56','#7799ac',.71);
        const routes=[
          [[.012,10.5],[.060,13.3],[.112,12.8],[.128,15.2],[.185,16.3]],
          [[.013,16.1],[.055,15.7],[.088,13.4],[.151,11.3],[.184,11.7]]];
        for(const [i,route] of routes.entries())
          p.line(route.map(([u,z])=>[x+u,y+.0008,z]),i?'#cd9d6c':'#82bfb9',p.detail===2?1.06:.68);
      }

      shield(p,.405,.311,22.0,.047,3.6);letters(p,'МВД',.463,.312,22.01,.126,3.04,'#f2dfb6',1.05);
    }
  }]];
  scene.push([.156,.223,()=>{
    p.solid(ovalPlan(.156,.223,.071,.145,8),21.5,23.2,steel);
    p.solid(ovalPlan(.156,.223,.065,.132,8),23.17,25.8,M.glass,{strip:'#a5ced2'});
    p.solid(ovalPlan(.156,.223,.072,.149,8),25.75,26.8,cobalt);
    if(p.detail)p.line([[.156,.224,26.8],[.156,.224,27]],'#cbdcdc',1);
  }]);
  for(const x of [.188,.476,.755])scene.push([x,.403,()=>{
    table(p,x,.398,.156,.085);
    p.box(x-.040,.374,x+.039,.386,11,14.4,ink);
    p.face([[x-.035,.387,11.48],[x+.034,.387,11.48],[x+.034,.387,13.97],[x-.035,.387,13.97]],'#89c1c2');
  }]);
  const uniform={coat:'#334c69',trousers:'#2c3c53',hairStyle:'cap',accent:'#5a7495',garment:'carcoat',accessory:'badge'};
  scene.push([.491,.335,()=>visitor(p,n,.49,.332,{...uniform,height:8.7,pose:'work'})],
    [.36,.590,()=>visitor(p,n,.16,.597,{...uniform,height:9.1},{dx:.28,dy:-.014,run:true,period:7750,start:.18})],
    [.67,.731,()=>visitor(p,n,.533,.719,{...uniform,height:8.7},{dx:.282,dy:.010,run:true,period:7100,start:.71})],
    [.798,.453,()=>visitor(p,n,.800,.466,{height:7.9,coat:'#b1957d',yaw:Math.PI,accessory:'tablet'})]);
  if(p.detail)scene.push([.189,.346,()=>visitor(p,n,.191,.339,{...uniform,height:8.2,pose:'work',hairStyle:'bun'})]);
  p.layer(scene);
  for(const w of walls)if(w[2]>=0)w[3]();
  p.box(.058,.807,.940,.846,18.38,19.65,cobalt);
  for(const x of [.068,.905])p.box(x,.103,x+.025,.82,18.4,19.55,slate);
}
