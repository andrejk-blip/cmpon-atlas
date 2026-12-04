import {cutPlan,M,ovalPlan,F,ink,stone,wood,jade,steel,slate,brass,ground,visitor,roof,letters} from './civic-source-props.js?v=districts1';
import {pensionGardens,vitalRecords,migrationOffice} from './external-civic-halls.js?v=districts1';

const amber='#ffce79',ice='#a5eee1';

function vaultDoor(p,n,x,y,z,r){
  const ring=(radius,yy)=>Array.from({length:16},(_,i)=>{
    const a=2*Math.PI*i/16;return [x+radius*Math.cos(a)/n.w,yy,z+radius*Math.sin(a)];
  });
  const a=ring(r,y),b=ring(r,y+.025),c=ring(r*.74,y+.026);
  for(let i=0;i<16;i++){
    const j=(i+1)%16;p.face([a[i],a[j],b[j],b[i]],'#435e68');
    p.face([b[i],b[j],c[j],c[i]],i%2?'#aab8ad':'#c3c0a3','#526568',.45);
  }
  p.face(c,'#374f5c');
  for(const d of [r*.54,r*.30])p.line([...ring(d,y+.028),ring(d,y+.028)[0]],d>r*.4?'#98c6ba':'#d5a35e',1.25);
  for(let i=0;i<8;i++){
    const a=Math.PI*i/4,seg=(radius,spin=0)=>[x+radius*Math.cos(a+spin)/n.w,y+.03,z+radius*Math.sin(a+spin)];
    p.line([seg(r*.20),seg(r*.40,.12),seg(r*.54,.12)],'#c6b790',1.6);
  }
}

function cityVault(p,n){
  ground(p,slate,'#78bab4');
  p.solid(cutPlan(.079,.094,.917,.901,.13),F,10,ink,{strip:'#a9bfad',rim:'#9cb0a9'});
  const cols=[.22,.72];
  function dataDrum(x,y){
    for(let i=0;i<5;i++){
      const radius=.145-(i===4?.012:0),z=12+i*7.9;
      const plan=ovalPlan(x,y,radius,radius*1.35,12);
      p.solid(plan,z,z+6.9,i%2?steel:slate,{bands:1,windows:false});
      p.solid(ovalPlan(x,y,radius+.007,(radius+.007)*1.35,12),z+6.8,z+7.8,brass,{rim:'#e2ba81'});
      if(p.detail){
        for(let j=0;j<12;j++){
          const a=Math.PI*2*(j+.5)/12,visible=Math.cos(a)*p.si+Math.sin(a)*p.co>.12;
          if(!visible&&!p.orbitMesh)continue;
          const d=radius*.963,x0=x+d*Math.cos(a),y0=y+1.35*d*Math.sin(a);
          p.line([[x0,y0,z+2.1],[x0,y0,z+4.8]],j%4===0?'#ebbf77':'#78c5c6',1.06);
        }
      }
    }
    const cap=ovalPlan(x,y,.116,.154,12);p.solid(cap,51.25,54.1,M.alloy);
    p.line([...cap.map(q=>[...q,54.2]),[...cap[0],54.2]],'#89cfc2',.78);
  }
  const pieces=cols.map(x=>[x,.375,()=>dataDrum(x,.375)]);
  pieces.push([.495,.29,()=>{
    p.solid(cutPlan(.37,.14,.625,.46,.12),10,52,slate,{bands:5,windows:true,strip:ice});
    p.solid(cutPlan(.397,.159,.603,.442,.14),52,58,steel);
    p.solid(cutPlan(.43,.202,.568,.393,.18),58,63.8,brass,{strip:'#92eadb'});
  }]);
  pieces.push([.484,.645,()=>{
    p.solid(cutPlan(.115,.539,.857,.819,.13),10,27.8,steel,{bands:2});
    p.solid(cutPlan(.178,.564,.785,.79,.09),27.8,30.7,slate,{strip:amber});
    p.box(.279,.658,.646,.846,10,26.8,ink);
    if(p.co>0||p.orbitMesh)vaultDoor(p,n,.464,.848,18.7,8.0);
    for(const x of [.180,.723])for(const dx of [0,.03,.06])
      p.box(x+dx,.765,x+dx+.017,.828,10.05,27.4,brass);
  }]);
  pieces.push([.868,.681,()=>{
    p.box(.840,.525,.893,.798,10.0,12.2,ink);
    for(const y of [.533,.761])p.box(.847,y,.871,y+.023,12.1,24.3,steel);
    p.box(.827,.518,.887,.8,23.2,24.6,brass);
    const start=[.866,.59,12.4];
    p.box(.831,start[1]-.041,.910,start[1]+.041,start[2],start[2]+2.9,jade);
    if(p.detail){
      const slider=p.element('g',{'pointer-events':'none'});
      // A scanner travels along the rack. Its illuminated face marks the active cassette.
      if(!p.orbitMesh){
        const at=t=>p.point([.887,.57+.17*t,17.4]);
        const marker=document.createElementNS('http://www.w3.org/2000/svg','circle');
        marker.setAttribute('r',Math.max(.7,Math.min(3.0,p.k*.48)));
        marker.setAttribute('fill',ice);slider.append(marker);
        p.animate?.(ms=>{const [cx,cy]=at(.5-.5*Math.cos(ms/1500));marker.setAttribute('cx',cx);marker.setAttribute('cy',cy);});
      }else p.line([[.886,.586,17.4],[.886,.59,17.4]],ice,1.3);
    }
  }]);
  p.layer(pieces);
  if(p.detail){
    const labels=[];for(let i=0;i<11;i++){const u=.16+i*.06;labels.push([[u,.892,10.08],[u+.023,.892,10.08]]);}
    p.strokes(labels,'#bcac83',1.05);
    visitor(p,n,.69,.875,{height:7.8,coat:'#5f8e98',hairStyle:'cap',accent:amber,accessory:'tablet'}, {dx:.10,dy:0,period:11500},10.06);
  }
}
const houseColors=[
  [['#e3c9a6','#c3af8f','#968c88','#c8bcaa'],'#af745b','#875952'],
  [['#c5d3b4','#b1c6b4','#859d95','#bacabe'],'#5d8190','#456478'],
  [['#c3c8d7','#9baac0','#858ba4','#c1c7d2'],'#9e7e8d','#785d75'],
  [['#ead0bd','#d3ac95','#ac9287','#d1bba8'],'#ba8b58','#9b6b52']
];
function addressQuarter(p,n){
  ground(p,['#a6bbaa','#879f92','#667f79','#b1c8b3'],'#d3d9b4');
  p.box(.036,.400,.964,.61,F,F+.11,slate);
  p.box(.435,.071,.556,.936,F+.11,F+.21,slate);
  const patches=[];
  for(const x of [.11,.24,.63,.77,.91])patches.push([[x-.027,.505,F+.25],[x+.027,.505,F+.25]]);
  p.strokes(patches,'#dcd3b1',.92);
  for(const x of [.427,.563])for(const y of [.43,.485,.54])
    p.face([[x-.011,y,F+.28],[x+.011,y,F+.28],[x+.011,y+.025,F+.28],[x-.011,y+.025,F+.28]],'#efe3c1');
  const items=[];
  for(const row of [0,1])for(const [i,x] of [.055,.18,.305,.578,.706,.833].entries()){
    const y=row?.668:.105,w=.105,h=.209+.014*((i+row)%3),style=houseColors[(i+2*row)%4];
    const eave=11.2+((2*i+row)%4)*2;
    items.push([x+w*.5,y+h*.5,()=>{
      p.box(x,y,x+w,y+h,F,eave,style[0],{bands:1,windows:true});
      roof(p,x,y,x+w,y+h,eave,4.2+(i%3)*1.15,style[1],style[2]);
      if(p.detail){
        const front=p.co>=0;if(front||p.orbitMesh){
          const sy=y+h+.002;
          p.face([[x+.009,sy,F],[x+.033,sy,F],[x+.033,sy,F+4.7],[x+.009,sy,F+4.7]],'#54636a');
          p.face([[x+.044,sy,F+2.6],[x+.10,sy,F+2.6],[x+.10,sy,F+6.9],[x+.044,sy,F+6.9]],'#314e5b');
          letters(p,String((i+1)*2-(row?1:0)),x+.052,sy+.002,F+3.1,.035,3.0,'#fcf2ce',.9);
        }
        for(const sy of p.orbitMesh?[y-.002,y+h+.002]:[p.co>=0?y+h+.002:y-.002]){
          for(const dx of [.018,.067]){
            const zz=eave-3.15;
            p.face([[x+dx,sy,zz],[x+dx+.022,sy,zz],[x+dx+.022,sy,zz+2.35],[x+dx,sy,zz+2.35]],i%3?'#3f6574':'#c6af7e','#bfb7a5',.47);
            if(p.detail===2)p.line([[x+dx+.011,sy,zz],[x+dx+.011,sy,zz+2.35]],'#a1aeb0',.38);
          }
        }
        const side=p.si>=0?x+w+.002:x-.002;
        for(const v of [.043,.119])p.face([[side,y+v,eave-4.1],[side,y+v+.044,eave-4.1],[side,y+v+.044,eave-1.6],[side,y+v,eave-1.6]],'#607e83','#bac0ac',.42);
        p.box(x+.069,y+h*.68,x+.084,y+h*.77,eave+1,eave+5.0,stone);
      }
    }]);
  }
  items.push([.50,.59,()=>{
    p.box(.489,.572,.500,.59,F,24,brass);
    p.box(.421,.565,.562,.593,18.1,23.2,ink);
    if(p.co>0||p.orbitMesh)letters(p,'МИРА',.429,.594,18.75,.125,3.9,'#deeed8',1.02);
  }]);
  if(p.detail)items.push([.48,.337,()=>visitor(p,n,.482,.328,{height:7.6,coat:'#8a8795',accessory:'tablet'},{dx:0,dy:.12,period:10100})]);
  p.layer(items);
}

function clinic(p,n){
  ground(p,['#adcbca','#799f9d','#658792','#bcd7ce'],'#bde6d9');
  const white=['#e3e3d3','#c1d2c8','#a7b9b8','#d6e5d6'];
  const blocks=[[.263,.40,()=>p.solid(cutPlan(.075,.118,.465,.696,.12),F,18.7,white,{bands:2,windows:true,strip:ice})],
    [.704,.39,()=>p.solid(cutPlan(.503,.118,.899,.617,.13),F,15.2,M.glass,{bands:2,windows:true})],
    [.49,.62,()=>{
      p.solid(cutPlan(.313,.37,.669,.708,.15),F,11.8,M.glass,{bands:1});
      p.box(.288,.42,.694,.75,12.05,13.3,white);
      const xx=.50,yy=.62;
      p.box(xx-.021,yy-.017,xx+.021,yy+.018,15.7,23.4,jade);
      p.box(xx-.048,yy-.017,xx+.048,yy+.018,18.3,20.8,jade);
      p.box(xx-.005,yy-.012,xx+.005,yy+.012,13.3,15.7,steel);
    }]];
  blocks.push([.75,.761,()=>{
    p.box(.638,.695,.863,.820,F+1,F+5.6,white);
    p.box(.675,.699,.805,.815,F+5.3,F+8.7,white,{strip:'#81c6b4'});
    p.box(.819,.711,.846,.805,F+5.6,F+6.6,M.glass);
    p.box(.706,.738,.738,.767,F+8.7,F+9.45,jade);
    for(const x of [.684,.812])p.box(x,.71,x+.023,.83,F+.1,F+2.7,ink);
  }]);
  if(p.detail)blocks.push([.325,.79,()=>visitor(p,n,.325,.79,{coat:'#eee1ce',accent:'#55ad9e',accessory:'badge'},{dx:.16,dy:0,period:10100})]);
  p.layer(blocks);
  if(p.detail&&(p.co>0||p.orbitMesh)){
    const y=.7;p.face([[.106,y,7],[.415,y,7],[.415,y,15],[.106,y,15]],'#275358');
    p.line([[.115,y+.002,10],[.192,y+.002,10],[.216,y+.002,12],[.230,y+.002,8],[.254,y+.002,14],[.273,y+.002,10],[.367,y+.002,10],[.395,y+.002,11]],'#a7efd3',1.24);
  }
}

function agri(p,n){
  ground(p,['#9bb18a','#7f927a','#637b70','#b6cba3'],'#d4cc95');
  const items=[];for(let i=0;i<3;i++){
    const x=.078+i*.286,y=.155,w=.241,h=.505,mid=y+h/2;
    items.push([x+w/2,mid,()=>{
      p.box(x,y,x+w,y+h,F,F+1.7,wood);
      for(const row of [.26,.43,.58]){
        p.box(x+.011,row-.014,x+w-.011,row+.014,F+1.66,F+2.65,wood);
        if(p.detail)for(let k=0;k<6;k++){
          const u=x+.027+k*.037,top=F+4+((i+k)%3)*.65;
          const leaves=ovalPlan(u,row,.012,.030,5);
          p.solid(leaves,F+2.58,top,[i===1?'#99bb71':'#6ba787','#71996b','#477f69','#9db181']);
        }
      }
      for(const u of [x,x+w/2,x+w])
        p.line([[u,y,F+1.7],[u,y,13.8],[u,mid,20.0+i*.6],[u,y+h,13.8],[u,y+h,F+1.7]],'#b2c7af',1.4);
      const a=[[x,y,13.8],[x+w,y,13.8],[x+w,mid,20+i*.6],[x,mid,20+i*.6]];
      const b=[[x,mid,20+i*.6],[x+w,mid,20+i*.6],[x+w,y+h,13.8],[x,y+h,13.8]];
      for(const facet of p.co>=0?[a,b]:[b,a])p.face(facet,'@clearGlass','#91b3a5',.68,false,.23);
      p.line([[x,mid,20.15+i*.6],[x+w,mid,20.15+i*.6]],'#d2d7ac',1.25);
    }]);
  }
  items.push([.80,.803,()=>{
    p.box(.721,.74,.87,.84,F+.66,F+3.5,wood);
    p.box(.738,.752,.783,.812,F+3.5,F+5,brass);
    p.box(.781,.752,.845,.818,F+3.5,F+5,jade);
    for(const x of [.738,.836])p.box(x,.746,x+.015,.849,F+.02,F+1.8,ink);
  }]);
  if(p.detail)items.push([.242,.801,()=>visitor(p,n,.242,.801,{coat:'#998460',hairStyle:'cap',accent:'#c9ab7f'},{dx:.18,dy:-.018,period:14500})]);
  p.layer(items);
}
const draw={
  'city-vault':cityVault,'address-quarter':addressQuarter,'clinical-exchange':clinic,'agro-exchange':agri,
  'pension-gardens':pensionGardens,'vital-records':vitalRecords,'migration-office':migrationOffice
};
export function drawExternalSource(p,top,n,kind){draw[kind]?.(p,n,top);}
