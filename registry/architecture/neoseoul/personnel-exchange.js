import {cutPlan} from '../neoseoul-geometry.js?v=cutaway1';
import {drawCityPerson} from './people-geometry.js?v=cutaway1';

const exchangeId='PB3Rh_WVXNg74qPb1PyF-20';
const candidateId='KN3z0h4ec5h9agDNKDWo-7',staffId='KN3z0h4ec5h9agDNKDWo-8';
export function personnelProfile(n){
  if(n.id===candidateId)return ['candidate-archive',32];
  if(n.id===staffId)return ['training-academy',30];
  return null;
}
export function personnelFrame(n){
  if(n.id!==exchangeId)return null;
  // The November frame is shared with both registers and the equipment depot.
  // Occupy only the free northern frontage above these three source occurrences.
  return {profile:['personnel-exchange',23],footprint:{...n,x:n.x+5,y:n.y+4,w:n.w-10,h:28}};
}

const bronze=['#d3a26a','#a46c49','#68464a','#c8a07b'];
const wood=['#c49674','#a07659','#71504e','#c5a180'];
const darkWood=['#98725d','#805747','#503f40','#b49579'];
const ivory=['#e4d7b6','#c7bca6','#9f9e99','#ebe0cb'];
const blue=['#7b9abb','#596f94','#394b66','#a1b3c2'];
const jade=['#81c0b1','#508d86','#355c68','#a4d5ba'];
const ink=['#3c5564','#2e444d','#253541','#65808b'];
const pavement=['#b5aea0','#8b8b8a','#646a73','#d2c7af'];
const cream='#f2deb0',floor=3.0;
const collars=['#437d87','#d0885f','#c4a26a','#8e7f9e','#72a79e','#7c8fbb','#a9656a','#d2baa0'];
const skins=['#bb8b6c','#e3b699','#98674e','#cba283','#d8b099'];
const codes={
  'А':[[[0,0],[.5,1],[1,0]],[[.24,.42],[.77,.42]]],
  'Б':[[[1,1],[0,1],[0,0],[.78,0],[1,.18],[1,.41],[.75,.55],[0,.55]]],
  'В':[[[0,0],[0,1],[.68,1],[.94,.83],[.94,.67],[.66,.52],[0,.52]],[[.66,.52],[1,.33],[1,.17],[.72,0],[0,0]]],
  '1':[[[0,.74],[.52,1],[.52,0]],[[0,0],[1,0]]],
  '2':[[[0,.77],[.18,1],[.78,1],[1,.81],[1,.61],[0,.04],[0,0],[1,0]]],
  '3':[[[0,1],[.79,1],[1,.82],[1,.65],[.72,.52],[.26,.52]],[[.72,.52],[1,.34],[1,.16],[.8,0],[0,0]]]
};
function glyph(p,key,x,y,z,w,h,color=cream){
  p.strokes(codes[key].map(line=>line.map(([u,v])=>[x+u*w,y,z+v*h])),color,1.14);
}
function base(p,material){
  p.floorLevel?.(floor+.07);
  p.solid(cutPlan(.014,.024,.986,.976,.06),0,floor,material,{rim:material[3]});
}
function floorLines(p,ys,x0=.04,x1=.96){
  p.strokes(ys.map(y=>[[x0,y,floor+.055],[x1,y,floor+.055]]),'#a2a19a',.51,.7);
}
function panel(p,x0,x1,y,z0,z1,fill){
  return p.face([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],fill);
}
// Bind fittings to their supporting plane for the depth-sorted Canvas renderer.
function onWall(p,surface,draw){
  if(p.withSurface)p.withSurface(surface,draw);else draw();
}
function table(p,x,y,z,half,finish){
  p.box(x-half*.66,y-.04,x+half*.66,y+.043,z,z+2.6,ink);
  p.box(x-half,y-.069,x+half,y+.069,z+2.55,z+3.1,finish);
}
function seat(p,x,y,z,finish){
  p.box(x-.023,y-.036,x+.023,y+.036,z,z+1.85,ink);
  p.box(x-.032,y-.05,x+.032,y+.05,z+1.8,z+2.25,finish);
}
function gait(n,waypoints,ms){
  const cycle=waypoints.at(-1)[0],time=((ms/1000)%cycle+cycle)%cycle;
  const next=waypoints.findIndex((point,index)=>index>0&&point[0]>=time);
  const a=waypoints[next-1],b=waypoints[next],f=(time-a[0])/(b[0]-a[0]);
  const dx=(b[1]-a[1])*n.w,dy=(b[2]-a[2])*n.h;
  const walking=Math.hypot(dx,dy)>.08;
  return {at:[a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[3]+(b[3]-a[3])*f],
    pose:walking?'walk':b[4]||'stand',yaw:walking?Math.atan2(dx,dy):b[5]||0,phase:(time-a[0])*4.8};
}
function person(p,n,actors,updates,x,y,z,seed,pose='stand',yaw=0,route=null){
  actors.push([x,y,()=>{
    const initial=route?gait(n,route,p.elapsedMs||0):{at:[x,y,z],pose,yaw};
    const options={seed,height:6.8+seed%3*.24,coat:collars[seed%collars.length],skin:skins[seed%skins.length],
      trousers:seed%3===0?'#394759':'#4c515b',hairStyle:['short','bun','short','bob'][seed%4],
      accessory:pose==='work'?'badge':seed%4===0?'tablet':undefined,pose:initial.pose,yaw:initial.yaw,phase:initial.phase,
      maxDetail:p.orbitMesh?0:3};
    const figure=drawCityPerson(p,n,initial.at,options);
    if(route&&p.detail&&!p.orbitMesh)updates.push(ms=>{
      const s=gait(n,route,ms);
      figure.update(s.at,{pose:s.pose,yaw:s.yaw,phase:s.phase});
    });
  }]);
}
// Small upright dossier with a head, shoulders and fields. These cards are pictograms.
function dossier(p,x,y,z,w,h){
  panel(p,x,x+w,y,z,z+h,'#e5d7af');
  const at=(u,v)=>[x+w*u,y+.0007,z+h*v];
  p.face([[.10,.64],[.18,.78],[.34,.77],[.39,.65],[.32,.56],[.19,.56]].map(([u,v])=>at(u,v)),'#667b80');
  p.face([[.06,.27],[.11,.45],[.22,.53],[.31,.53],[.44,.42],[.48,.27]].map(([u,v])=>at(u,v)),'#4e6973');
  p.strokes([[[.54,.70],[.89,.70]],[[.54,.53],[.83,.53]],[[.54,.37],[.90,.37]],[[.08,.14],[.86,.14]]]
    .map(line=>line.map(([u,v])=>at(u,v))),'#827f72',.57);
}
function filingCabinet(p,x0,x1,zTop,mark,open){
  const back=.105,front=.385;
  p.box(x0,back,x1,front,floor,zTop,darkWood);
  p.box(x0-.007,back-.012,x1+.007,front+.014,zTop-.3,zTop+.55,wood);
  const inset=(x1-x0)*.06,width=(x1-x0-inset*2)/2,step=(zTop-floor-2.0)/4;
  if(p.co>0||p.orbitMesh){
    const backing=panel(p,x0,x1,front+.001,floor,zTop,darkWood[1]);
    for(let col=0;col<2;col++)for(let row=0;row<4;row++){
      const a=x0+inset+width*col+.002,b=a+width-.006,z=floor+1+row*step;
      const pulled=open&&col===0&&row===1,frontY=pulled?.627:front+.008;
      if(pulled){
        p.box(a,.379,b,frontY,z+.07,z+.50,wood);
        for(const side of [a,b-.007])p.box(side,.379,side+.007,frontY,z+.4,z+step*.67,bronze);
        for(let j=0;j<5;j++){
          const fy=.405+j*.036;
          panel(p,a+.009,b-.009,fy,z+.51,z+step*.91+(j%2)*.40,['#d9b685','#9fb6a5','#ead4a6'][j%3]);
        }
      }
      const cx=(a+b)/2;
      function drawerFront(){
        panel(p,a,b,frontY,z,z+step-.46,row%2?'#966b50':'#a07759');
        if(p.detail||pulled){
          panel(p,cx-width*.23,cx+width*.23,frontY+.001,z+step*.46,z+step*.78,'#b49a6a');
          panel(p,cx-width*.17,cx+width*.17,frontY+.002,z+step*.51,z+step*.72,'#e7d4a9');
          p.line([[cx-width*.16,frontY+.003,z+step*.29],[cx-width*.14,frontY+.020,z+step*.21],
            [cx+width*.14,frontY+.020,z+step*.21],[cx+width*.16,frontY+.003,z+step*.29]],'#ead3a2',.84);
        }
      }
      if(pulled)drawerFront();else onWall(p,backing,drawerFront);
    }
  }
  if(p.co<0||p.orbitMesh){
    const y=back-.001,width=x1-x0;
    panel(p,x0+.008,x1-.008,y,floor+.15,zTop-.34,'#705348');
    const staves=[.08,.32,.55,.80,.94].map(t=>[[x0+t*width,y-.001,floor+.64],[x0+t*width,y-.001,zTop-.64]]);
    p.strokes(staves,'#9b795a',.67);
    for(const z of [floor+1.3,zTop-2.65])panel(p,x0+.012,x1-.012,y-.002,z,z+.43,'#a18c67');
    panel(p,x0+width*.29,x0+width*.71,y-.003,zTop*.47,zTop*.47+2.7,'#ad9c76');
    glyph(p,mark,x0+width*.45,y-.004,zTop*.47+.37,width*.13,1.9,'#694f43');
  }
  const tabX=x0+(x1-x0)*.20;
  p.box(tabX,back+.034,tabX+(x1-x0)*.43,back+.062,zTop+.52,zTop+3.45,bronze);
  glyph(p,mark,tabX+.013,back+.064,zTop+.94,(x1-x0)*.17,1.92);
}
function filingCard(p,updates){
  // The clerk's selected card travels on the brass rail, then descends between dividers.
  const path=[[.82,.555,11.0],[.80,.555,14.4],[.392,.555,14.4],[.392,.535,11.0]];
  const stops=[.12,.28,.66,.85];
  const anchor=ms=>{
    const f=(ms%10400)/10400;
    let pos=0;while(pos<3&&f>stops[pos+1])pos++;
    if(pos===3)return path[3];
    let u=Math.max(0,Math.min(1,(f-stops[pos])/(stops[pos+1]-stops[pos])));u=u*u*(3-2*u);
    return path[pos].map((v,i)=>v+(path[pos+1][i]-v)*u);
  };
  const corners=([x,y,z])=>[[x-.020,y,z],[x+.025,y,z],[x+.025,y,z+2.85],[x-.005,y,z+2.85],[x-.010,y,z+3.30],[x-.020,y,z+3.30]];
  const start=anchor(p.elapsedMs||0);
  if(p.orbitMesh){p.face(corners(start),'#fff0bd');return;}
  const points=ms=>corners(anchor(ms)).map(point=>p.point(point).map(c=>c.toFixed(2)).join(',')).join(' ');
  const card=p.element('polygon',{points:points(p.elapsedMs||0),fill:'#fff0bd',stroke:'#92734b','stroke-width':p.pen*.52,'data-personnel-item':'dossier'});
  if(p.detail)updates.push(ms=>{card.setAttribute('points',points(ms));card.setAttribute('opacity',Math.min(1,ms%10400/450,(10400-ms%10400)/700));});
}
function archive(p,n,updates){
  base(p,pavement);floorLines(p,[.64,.85]);const items=[];
  for(const [a,b,z,mark,open] of [[.055,.292,19.5,'А',false],[.307,.615,27.8,'Б',true],[.63,.90,22.0,'В',false]])
    items.push([(a+b)/2,.25,()=>filingCabinet(p,a,b,z,mark,open)]);
  items.push([.145,.56,()=>{
    p.box(.065,.55,.233,.573,floor,13.8,bronze);
    dossier(p,.080,.575,5.25,.134,7.75);
  }],[.82,.61,()=>{
    table(p,.81,.65,floor,.093,wood);
    p.box(.80,.621,.851,.633,6.12,8.35,ink);
    panel(p,.805,.846,.634,6.6,8.0,'#83c2b9');
  }],[.604,.54,()=>{
    p.line([[.392,.565,15.2],[.816,.565,15.2],[.816,.565,12.85]],'#bb9c70',1.25);
    filingCard(p,updates);
  }]);
  person(p,n,items,updates,.735,.56,floor,0,'work',.58);
  person(p,n,items,updates,.83,.797,floor,1,'stand',Math.PI,
    [[0,.94,.89,floor],[3,.83,.795,floor],[7,.83,.795,floor,'stand',Math.PI],[11,.95,.89,floor],[15,.94,.89,floor]]);
  person(p,n,items,updates,.43,.70,floor,5,'work',Math.PI);
  if(p.detail){
    seat(p,.23,.805,floor,bronze);person(p,n,items,updates,.23,.805,floor,4,'sit',1.2);
    person(p,n,items,updates,.32,.82,floor,2,'stand',1.23);
    items.push([.075,.80,()=>p.box(.055,.724,.079,.863,floor,5.5,bronze)]);
  }
  p.layer(items);
}
function blackboard(p,x,y,z,width,height,subject){
  p.box(x,y-.025,x+width,y,z,z+height,ink);
  panel(p,x+.010,x+width-.010,y+.001,z+.3,z+height-.3,subject===1?'#315a56':'#3e5a71');
  const at=(u,v)=>[x+width*u,y+.003,z+height*v];
  const lines=subject===1?[
    [[.12,.23],[.25,.23],[.25,.53],[.37,.53],[.37,.76],[.54,.76],[.54,.43],[.64,.43]],
    [[.62,.76],[.85,.76]],[[.66,.61],[.82,.61]],[[.66,.47],[.89,.47]]]:
    [[[.14,.20],[.14,.77]],[[.14,.2],[.86,.2]],[[.20,.32],[.36,.51],[.48,.44],[.67,.67],[.83,.77]],
      [[.25,.77],[.44,.77]],[[.49,.77],[.57,.77]]];
  p.strokes(lines.map(line=>line.map(([u,v])=>at(u,v))),subject===1?'#b8e3b4':'#c3dfe4',.84);
  p.box(x+.008,y,x+width-.008,y+.02,z-.12,z+.19,ivory);
}
function schoolDesk(p,x,y,z,half){
  table(p,x,y,z,half,wood);
  if(p.detail){
    const u=x-half*.60;
    p.face([[u,y-.027,z+3.16],[u+.038,y-.022,z+3.16],[u+.039,y+.037,z+3.16],[u+.002,y+.039,z+3.16]],'#f3e7c7');
    p.line([[u+.010,y+.004,z+3.18],[u+.032,y+.008,z+3.18]],'#8697a1',.58);
  }
}
function academy(p,n,updates){
  base(p,pavement);floorLines(p,[.75,.91]);
  const mezz=15.4,parts=[];
  function wing(x0,x1,index){
    const mid=(x0+x1)/2,darkSide=index===1?blue:jade;
    // Each bay is cut open towards the front; the concrete lintel and glazed ends
    // retain the two-storey silhouette when the camera travels behind the school.
    p.box(x0,.10,x1,.16,floor,mezz,ivory,{bands:2,windows:true});
    p.box(x0,.13,x0+.021,.59,floor,mezz,ivory);
    p.box(x1-.020,.14,x1,.52,floor,mezz,ivory);
    blackboard(p,x0+.028,.175,6.0,(x1-x0)*.62,5.25,index);
    const lower=[];
    for(const [j,l] of [mid-.066,mid+.062].entries()){
      lower.push([l,.421,()=>schoolDesk(p,l,.421,floor,.047)]);
      seat(p,l,.54,floor,darkSide);
      person(p,n,lower,updates,l,.54,floor,index*3+j,'sit',Math.PI-.09);
    }
    p.layer(lower);
    p.box(x0-.004,.10,x1+.004,.60,mezz-.84,mezz,ivory);
    p.box(x0,.105,x1,.14,mezz,26.8,ivory,{bands:2,windows:true});
    blackboard(p,x0+.037,.162,17.7,(x1-x0)*.72,6.15,index);
    const upper=[];
    upper.push([mid,.432,()=>schoolDesk(p,mid,.432,mezz,.111)]);
    for(const [j,l] of [mid-.064,mid+.061].entries()){
      if(!p.detail&&j)continue;
      seat(p,l,.525,mezz,darkSide);
      person(p,n,upper,updates,l,.525,mezz,3+index*2+j,'sit',Math.PI+.09);
    }
    if(p.detail)person(p,n,upper,updates,x0+.045,.245,mezz,1+index,'work',.47);
    p.layer(upper);
    for(const u of [x0+.012,x1-.013])p.box(u,.085,u+.012,.117,mezz,27.7,darkSide);
    p.box(x0-.012,.066,x1+.012,.222,27.2,28.2,darkSide);
    // Short, clear balcony rail at each wing end leaves the facing classrooms open.
    p.face([[x0+.008,.597,mezz],[x0+.079,.597,mezz],[x0+.079,.597,mezz+3.3],[x0+.008,.597,mezz+3.3]],'@clearGlass',null,0,false,.24);
    p.line([[x0+.008,.599,mezz+3.25],[x0+.081,.599,mezz+3.25]],'#9facac',.79);
    glyph(p,String(index),x1-.06,.605,mezz-1.6,.032,1.30,'#b78353');
    if(p.co<0||p.orbitMesh){
      for(const [z0,z1] of [[floor,mezz-.84],[mezz,26.8]]){
        const y=.096;
        const backing=panel(p,x0,x1,y,z0,z1,'#bcc2bb');
        onWall(p,backing,()=>{
          const panes=4,width=(x1-x0-.04)/panes;
          for(let i=0;i<panes;i++){
            const u=x0+.02+i*width;
            panel(p,u,u+width-.007,y-.002,z0+1.4,z1-1.20,'@glassWall');
            if(p.detail)p.line([[u+.004,y-.003,z0+2.0],[u+width-.013,y-.003,z0+4.4]],'#a7cdcb',.70);
          }
          p.line([[x0+.011,y-.003,z1-1.06],[x1-.011,y-.003,z1-1.06]],'#e4d7b6',.81);
        });
      }
    }
  }
  parts.push([.237,.36,()=>wing(.056,.427,1)],[.636,.36,()=>wing(.469,.819,2)]);
  parts.push([.89,.51,()=>{
    const steps=10,front=.875,run=.637;
    for(let i=0;i<steps;i++){
      const y1=front-i*run/steps,z=floor+(i+1)*(mezz-floor)/steps;
      p.box(.840,y1-run/steps,.948,y1,floor,z,ivory);
      if(p.detail)p.line([[.842,y1,z+.02],[.946,y1,z+.02]],'#ac986f',.55);
    }
    for(const x of [.841,.948]){
      p.line([[x,front,6.05],[x,front-run,mezz+3.12]],'#92c4c0',1.0);
      for(const i of [1,5,9]){const y=front-i*run/steps,z=floor+i*(mezz-floor)/steps;p.line([[x,y,z],[x,y,z+3.10]],'#829394',.74);}
    }
    p.box(.813,.20,.951,.252,mezz-.84,mezz,ivory);
  }]);
  person(p,n,parts,updates,.88,.69,floor+3,4,'walk',Math.PI,[
    [0,.889,.865,floor+.7],[1.2,.889,.865,floor+.7,'stand',Math.PI],[6.8,.889,.255,mezz],
    [8,.824,.232,mezz],[9.1,.788,.285,mezz],[10.4,.788,.485,mezz],[13.3,.788,.485,mezz,'stand',-1.52],
    [14.6,.788,.285,mezz],[15.7,.824,.232,mezz],[16.9,.889,.255,mezz],[22.5,.889,.865,floor+.7]]);
  person(p,n,parts,updates,.45,.83,floor,6,'walk',Math.PI/2,[
    [0,.16,.835,floor],[5.2,.516,.835,floor],[7.5,.516,.504,floor],[10.4,.516,.504,floor,'stand',Math.PI],
    [12.6,.516,.835,floor],[17.7,.16,.835,floor],[18.2,.16,.835,floor,'stand',Math.PI*.79]]);
  if(p.detail){
    person(p,n,parts,updates,.26,.713,floor,7,'stand',1.22);
    person(p,n,parts,updates,.73,.789,floor,2,'stand',-.82);
  }
  p.layer(parts);
}
const tickColors=['#9ce4cb','#f1ba79','#7cbfc9'];
function board(p,x0,x1,y,updates){
  p.box(x0,y-.045,x1,y,9.8,21.4,ink);
  const w=x1-x0;
  const backing=panel(p,x0+.014,x1-.014,y+.001,10.6,20.7,'#264e51');
  onWall(p,backing,()=>{
    p.line([[x0+.009,y+.002,20.8],[x1-.009,y+.002,20.8]],'#8ae1cb',.96);
    for(let col=0;col<4;col++){
      const left=x0+w*(.06+col*.232),right=left+w*.20;
      // Teams, their assignments and a light announcing which window is serving.
      for(let row=0;row<3;row++){
        const z=18.94-row*2.85;
        panel(p,left,left+w*.012,y+.003,z-.83,z+.52,tickColors[(col+row)%3]);
        const len=(right-left)*(.42+((col+row*2)%4)*.11);
        p.line([[left+w*.029,y+.005,z],[left+w*.029+len,y+.005,z]],tickColors[(col+1)%3],.90);
        if(p.detail)p.line([[left+w*.03,y+.005,z-.89],[right-w*.016,y+.005,z-.89]],'#73a39c',.68);
      }
    }
  });
  if(p.co>0||p.orbitMesh){
    const lamp=(ms)=>x0+w*(.09+.23*(Math.floor(ms/2800)%4));
    const corners=ms=>[[lamp(ms),y+.009,11.28],[lamp(ms)+w*.09,y+.009,11.28],[lamp(ms)+w*.09,y+.009,11.70],[lamp(ms),y+.009,11.70]];
    if(p.orbitMesh)p.face(corners(p.elapsedMs||0),'#eaf6bb');
    else{
      const coords=ms=>corners(ms).map(q=>p.point(q).map(v=>v.toFixed(2)).join(',')).join(' ');
      const light=p.element('polygon',{points:coords(p.elapsedMs||0),fill:'#e5f7c4','data-personnel-item':'assignment'});
      if(p.detail)updates.push(ms=>light.setAttribute('points',coords(ms)));
    }
  }
  if(p.co<0||p.orbitMesh){
    const rear=y-.048;
    panel(p,x0,x1,rear,9.82,21.39,'#42555b');
    for(let i=0;i<4;i++){const u=x0+w*(.06+i*.25);
      for(let j=0;j<4;j++)p.line([[u,rear-.001,13+j*1.1],[u+w*.12,rear-.001,13+j*1.1]],'#7c9590',.80);
    }
    p.line([[x0+.01,rear-.002,20.7],[x1-.01,rear-.002,20.7]],'#a6bbaa',.74);
  }
  for(const u of [x0+.015,x1-.020])p.box(u,y-.035,u+.009,y+.018,floor,10.1,bronze);
}
function exchange(p,n,updates){
  base(p,pavement);floorLines(p,[.60,.79,.91]);
  const items=[];
  items.push([.51,.19,()=>board(p,.267,.735,.244,updates)]);
  for(const [x,index] of [[.154,1],[.50,2],[.844,3]]){
    items.push([x,.403,()=>{
      const half=index===2?.077:.105;
      table(p,x,.44,floor,half,ivory);
      p.box(x-half+.014,.42,x-half+.042,.447,6.2,8.81,ink);
      panel(p,x-half+.016,x-half+.039,.448,6.76,8.4,'#98d7c6');
      p.box(x-half+.003,.414,x-half+.015,.445,6.14,10.12,bronze);
      glyph(p,String(index),x-half+.004,.447,8.74,.009,.98);
      if(p.detail)p.face([[x+.03,.417,6.17],[x+.059,.420,6.17],[x+.058,.469,6.17],[x+.031,.468,6.17]],'#ede1bc');
    }]);
    person(p,n,items,updates,x+.034,.315,floor,index,'work',.05);
    person(p,n,items,updates,x+.02,.595,floor,index+4,'stand',Math.PI+.08);
  }
  // Twin cantilevered roofs flank the central board. Their folded copper/jade
  // canopy is a landmark at city scale; the concourse stays visible between them.
  for(const sign of [-1,1]){
    const x0=sign===-1?.041:.746,x1=sign===-1?.254:.959;
    items.push([(x0+x1)/2,.23,()=>{
      for(const x of [x0+.021,x1-.027])p.box(x,.111,x+.008,.145,floor,17.3,jade);
      const points=[[x0,.068],[x1,.068],[x1,.318],[x1-.022,.389],[x0+.02,.389],[x0,.304]];
      p.solid(points,16.9,17.9,jade);
      p.face([[x0,.064,17.94],[x1,.064,17.94],[x1-.014,.175,20.0],[x0+.011,.175,20.9]],'@canopyLight');
      p.face([[x0+.011,.175,20.9],[x1-.014,.175,20.0],[x1-.02,.35,17.98],[x0+.02,.35,17.98]],'@canopyBlue');
      p.line([[x0+.012,.175,20.92],[x1-.014,.175,20.02]],'#e4cb98',.95);
    }]);
  }
  person(p,n,items,updates,.340,.76,floor,6,'walk',1.55,
    [[0,.22,.77,floor],[5.8,.46,.77,floor],[7.3,.46,.596,floor],[10.3,.46,.596,floor,'stand',Math.PI],
      [11.8,.46,.77,floor],[17.6,.22,.77,floor],[19.9,.22,.77,floor,'stand',-1.48]]);
  if(p.detail){
    person(p,n,items,updates,.665,.76,floor,7,'stand',-.8);
    person(p,n,items,updates,.642,.65,floor,3,'stand',2.45);
    for(const x of [.072,.879])items.push([x,.765,()=>p.box(x,.756,x+.053,.808,3.8,5.21,wood)]);
  }
  p.layer(items);
}
export function drawPersonnel(p,n,kind){
  const updates=[];
  if(kind==='candidate-archive')archive(p,n,updates);
  else if(kind==='training-academy')academy(p,n,updates);
  else if(kind==='personnel-exchange')exchange(p,n,updates);
  if(updates.length)p.animate(ms=>{for(const update of updates)update(ms);});
}
