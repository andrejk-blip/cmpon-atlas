import {cutPlan,ovalPlan} from '../neoseoul-geometry.js?v=cutaway1';
import {drawCityPerson} from './people-geometry.js?v=cutaway1';

const stone=['#dfd5ba','#bba995','#8e817d','#c3b39b'];
const granite=['#858184','#666373','#45465a','#989397'];
const walnut=['#9c735c','#6e4c4a','#513d42','#a27e61'];
const brass=['@copperRoof','#a28053','#6b5051','#d5ba8e'];
const jade=['#528386','#3b6974','#2e4e63','#acc0b6'];
const ink=['#526273','#3d495b','#29364b','#73838b'];
const aqua='#a2dcd3', light='#ffe2a2';
const ring=(x,y,rx,ry,z,k=12)=>ovalPlan(x,y,rx,ry,k).map(a=>[...a,z]);
function circular(p,x,y,rx,ry,z0,z1,m,segments=12){
  p.solid(ovalPlan(x,y,rx,ry,segments),z0,z1,m);
}
function pillar(p,x,y,a,b,w,m){
  p.box(x-w,y-w*1.14,x+w,y+w*1.14,a,b,m);
}
function person(p,n,at,options){
  const k=options.seed||0;
  return drawCityPerson(p,n,at,{height:7.0,skin:['#d4a47f','#ae7e66','#e4bc96','#b88e75'][k%4],
    hairStyle:k%3?'short':'bun',trousers:'#404c58',accent:'#d5b894',...options});
}
function movingClerk(p,n,at,ticks){
  function pose(ms){
    const t=((ms/14800+.12)%1+1)%1;
    const walking=t<.29||t>.53&&t<.84;
    const s=t<.29?t/.29:t<.53?1:t<.84?1-(t-.53)/.31:0;
    const mix=s*s*(3-2*s);
    return {pos:[at[0]+.095*mix,at[1]-.024*mix,at[2]],body:{
      pose:walking?'walk':'carry',yaw:t<.53?1.84:-1.30,phase:ms/350}};
  }
  const first=pose(p.elapsedMs||0);
  const a=person(p,n,first.pos,{seed:7,coat:'#678e83',accessory:'tablet',...first.body});
  if(!p.orbitMesh&&p.detail)ticks.push(ms=>{const f=pose(ms);a.update(f.pos,f.body);});
}

export function roofLantern(p,top){
  // The clerestory sits on a raised copper drum behind the pediment.
  const x=.50,y=.261,rx=.110,ry=.137,n=12,base=top*.78,drum=top*.865;
  const bottom=ring(x,y,rx,ry,base,n),upper=ring(x,y,rx,ry,drum,n);
  const shoulder=ring(x,y,rx*.83,ry*.83,top*.916,n),crown=ring(x,y,rx*.30,ry*.30,top*.956,n);
  const slices=[];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,near=[(upper[i][0]+upper[j][0])/2,(upper[i][1]+upper[j][1])/2];
    slices.push([...near,()=>{
      p.face([bottom[i],bottom[j],upper[j],upper[i]],i%2?'@glassWall':'@glassShade','#adbcb2',.63);
      p.face([upper[i],upper[j],shoulder[j],shoulder[i]],i%2?'#688d87':'#568083','#94aaa0',.72);
      p.face([shoulder[i],shoulder[j],crown[j],crown[i]],i%2?'#588085':'#486e76','#9eada2',.72);
      if(p.detail){
        p.line([bottom[i],upper[i],shoulder[i],crown[i]],'#caba97',.89);
        if(i%2)p.line([[...near,base+.5],[...near,drum-.7]],light,1.08);
      }
    }]);
  }
  p.solid(ovalPlan(x,y,rx*1.05,ry*1.05,n),base-1.1,base,stone);
  p.layer(slices);
  p.solid(ovalPlan(x,y,rx*.33,ry*.33,n),top*.955,top*.978,brass);
  pillar(p,x,y,top*.976,top,.005,brass);
}
function forumSeat(p,n,x,y,i){
  p.box(x-.015,y-.013,x+.015,y+.015,4.36,6.45,walnut);
  p.box(x-.015,y+.009,x+.015,y+.016,6.45,8.35,jade);
  if(i%3!==1&&p.detail){
    const yaw=Math.atan2((.245-x)*n.w,(.692-y)*n.h);
    person(p,n,[x,y,4.44],{seed:9+i,pose:'sit',yaw,coat:['#68858a','#876b69','#5e7184','#a87c66'][i%4]});
  }
}
export function hearingForum(p,n,ticks){
  const cx=.251,cy=.800,rx=.197,ry=.142,floor=4.34;
  circular(p,cx,cy,rx+.017,ry+.020,3.8,floor,stone,18);
  const carpet=ovalPlan(cx,cy,rx,ry,18).map(q=>[...q,floor+.07]);
  p.face(carpet,'#809391','#bcb299',.7);
  const scene=[];
  // A low horseshoe bench leaves a broad public entrance at the front. The raised ends
  // reveal the councillors and the visitors to every camera looking through the arcade.
  const rear=(t,r,z)=>[cx+r*rx*Math.sin(t),cy-r*ry*Math.cos(t),z];
  for(let i=0;i<8;i++){
    const a=-1.52+i*.38,b=a+.375,mid=(a+b)/2;
    const plan=[rear(a,.91),rear(b,.91),rear(b,.69),rear(a,.69)].map(q=>q.slice(0,2));
    scene.push([...rear(mid,.80).slice(0,2),()=>{
      p.solid(plan,floor+.1,7.36,walnut);
      p.solid(plan,7.36,7.81,brass);
      if(p.detail&&i%2===0){
        const [x,y]=rear(mid,.8);p.face([[x-.012,y-.009,7.85],[x+.011,y-.009,7.85],
          [x+.011,y+.009,7.85],[x-.012,y+.009,7.85]],'#f8eaca');
      }
    }]);
  }
  for(const [i,t] of [-.98,-.32,.42,1.05].entries()){
    const [x,y]=rear(t,1.02);
    scene.push([x,y,()=>person(p,n,[x,y,floor],{seed:3+i,coat:i%2?'#705d69':'#505c70',pose:'work',
      yaw:Math.atan2((cx-x)*n.w,(cy-y)*n.h),accessory:'badge'})]);
  }
  // Slim illuminated ribs make an open lantern around the hearing, with the front
  // quadrant removed so the people and docket remain visible from a street camera.
  for(let i=0;i<9;i++){
    const t=-1.56+i*.39,[x,y]=rear(t,1.08),z=12.8+3.4*Math.cos(t);
    scene.push([x,y,()=>{
      pillar(p,x,y,4.31,z,.0072,brass);
      if(i<8){
        const next=t+.39,end=rear(next,1.08,12.8+3.4*Math.cos(next));
        const start=rear(t,1.08,z),inA=rear(t,.84,z+.48),inB=rear(next,.84,end[2]+.48);
        p.face([start,end,inB,inA],i%2?'@canopyLight':'@canopyBlue','#b7cebf',.72);
        p.line([inA,inB],aqua,.95);
      }
    }]);
  }
  for(let j=0;j<2;j++)for(let i=0;i<(j?5:3);i++){
    const x=cx+(i-(j?2:1))*.054,y=.831+j*.053-.016*Math.abs(i-(j?2:1));
    scene.push([x,y,()=>forumSeat(p,n,x,y,3*j+i)]);
  }
  scene.push([cx,.785,()=>{
    p.solid(cutPlan(cx-.024,.766,cx+.024,.795,.12),floor,7.1,jade);
    p.face([[cx-.035,.766,8.02],[cx+.035,.766,8.02],[cx+.035,.800,7.35],[cx-.035,.800,7.35]],'#cbb695','#f3d9b2',.70);
    const at=[cx,.805,floor];
    const speaker=person(p,n,at,{seed:16,coat:'#897285',yaw:Math.PI-.28,pose:'work',accessory:'tablet'});
    if(p.detail===2&&!p.orbitMesh)ticks.push(ms=>speaker.update(at,{yaw:Math.PI-.28,pose:'work',phase:ms/1250}));
  }]);
  p.layer(scene);
}
function rack(p,x,y){
  p.box(x-.032,y-.015,x+.032,y+.015,4.23,12.7,ink);
  for(let k=0;k<3;k++){
    const h=5.1+k*2.35;
    p.box(x-.03,y+.015,x+.03,y+.027,h,h+.34,brass);
    if(p.detail){
      const colors=['#c5cfae','#c0806a','#d7bc82'];
      for(let j=0;j<3;j++){
        const a=x-.027+j*.018;
        p.face([[a,y+.018,h+.37],[a+.013,y+.018,h+.37],[a+.013,y+.018,h+1.64],[a,y+.018,h+1.64]],colors[(k+j)%3]);
      }
    }
  }
}
export function dispatchOffice(p,n,ticks){
  const x0=.692,x1=.949,y0=.632,y1=.926;
  p.solid(cutPlan(x0,y0,x1,y1,.09),3.81,4.23,granite);
  const items=[];
  for(const x of [.742,.816,.890])items.push([x,.674,()=>rack(p,x,.674)]);
  items.push([.814,.647,()=>{
    p.box(.697,.631,.946,.650,4.23,14.4,jade);
    if(p.detail){p.line([[.705,.651,12.35],[.934,.651,12.35]],aqua,.86);}
  }]);
  for(const x of [.713,.928]){
    items.push([x,.755,()=>{
      pillar(p,x,.655,4.22,15.95,.0074,brass);
      pillar(p,x,.775,4.22,13.80,.0074,brass);
      p.line([[x,.655,15.95],[x,.775,13.80]],'#aaad9f',1.40);
    }]);
  }
  items.push([.815,.716,()=>{
    for(let i=0;i<5;i++){
      const l=.696+i*.052,r=l+.050;
      p.face([[l,.625,16.9],[r,.625,16.9],[r,.709,15.32],[l,.709,15.32]],i%2?'@canopyLight':'@canopyBlue','#d5cfac',.72);
    }
    p.line([[.694,.71,15.32],[.953,.71,15.32]],light,.9);
  }]);
  items.push([.822,.735,()=>movingClerk(p,n,[.768,.752,4.24],ticks)]);
  items.push([.817,.804,()=>{
    p.solid(cutPlan(.736,.786,.916,.830,.07),4.23,7.45,jade);
    p.solid(cutPlan(.729,.781,.924,.835,.07),7.44,7.93,stone);
    p.face([[.759,.798,7.97],[.795,.798,7.97],[.795,.822,7.97],[.759,.822,7.97]],'#f2d5a4');
    if(p.detail){
      p.box(.853,.792,.897,.814,8.0,8.29,brass);
      p.face([[.857,.797,8.4],[.889,.797,8.4],[.889,.805,10.4],[.857,.805,10.4]],'#7bada9','#c9ddbf',.65);
    }
  }]);
  items.push([.862,.869,()=>person(p,n,[.862,.869,4.28],{seed:4,coat:'#a77b65',accessory:'bag',pose:'carry',yaw:Math.PI-.14})]);
  p.layer(items);
}
export function courtPaving(p){
  const level=3.86;
  p.face(cutPlan(.029,.560,.971,.958,.075).map(q=>[...q,level]),'#616367','#a09b91',.64);
  if(p.detail){
    const seams=[];
    for(const y of [.613,.661,.709,.757,.805,.853,.901])seams.push([[.043,y,level+.01],[.956,y,level+.01]]);
    for(let i=0;i<7;i++)for(let j=0;j<7;j++){
      const x=.096+j*.133+(i%2?.052:0),y=.613+i*.048;
      seams.push([[x,y+.002,level+.01],[x,y+.046,level+.01]]);
    }
    p.strokes(seams,'#767779',.53,.81);
  }
  for(const x of [.493,.634]){
    p.line([[x,.916,level+.02],[x,.706,level+.02],[x-.027,.652,level+.02]],'#b1a384',.86);
  }
}
export function balanceCourt(p,n,ticks){
  const x=.563,y=.783,level=3.89;
  const pave=ring(x,y,.084,.085,level,16);
  p.face(pave,'#829391','#dbbc89',.90);
  const inner=ring(x,y,.072,.070,level+.02,16);p.line([...inner,inner[0]],light,.83);
  circular(p,x,y,.027,.030,level+.08,5.25,granite,8);
  circular(p,x,y,.018,.019,5.25,6.25,brass,8);
  pillar(p,x,y,6.25,16.97,.0074,brass);
  p.line([[x-.078,y,16.25],[x-.067,y,16.98],[x,y,16.57],[x+.065,y,17.42],[x+.078,y,16.83]],'#dbbd82',1.64);
  for(const [side,h] of [[-1,16.25],[1,16.83]]){
    const px=x+side*.078,z=h-3.59;
    const bowl=ring(px,y,.026,.026,z,8),bottom=[px,y,z-1.47];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;p.face([bowl[i],bowl[j],bottom],i%3?'#ae805e':'#d7ad75');
      if(i%3===0)p.line([[px,y,h],bowl[i]],'#ceac7c',.68);
    }
    if(p.detail)p.line([...bowl,bowl[0]],light,.84);
  }
  if(p.detail){
    const path=[[.515,.944,3.91],[.494,.823,3.91],[.526,.646,3.91]];
    const location=ms=>{
      const t=(ms/17500+.12)%1,back=t>.50;
      const u=Math.min(1,Math.max(0,(back?t-.53:t-.04)/.41)),s=u*u*(3-2*u);
      const q=back?1-s:s,a=q<.5?path[0]:path[1],b=q<.5?path[1]:path[2],f=q<.5?q*2:q*2-1;
      return {at:a.map((v,i)=>v+(b[i]-v)*f),yaw:back?-.06:Math.PI+.04,pose:u>0&&u<1?'walk':'carry',phase:ms/350};
    };
    const f=location(p.elapsedMs||0),actor=person(p,n,f.at,{seed:13,coat:'#605e78',accessory:'tablet',...f});
    if(!p.orbitMesh)ticks.push(ms=>{const s=location(ms);actor.update(s.at,{yaw:s.yaw,pose:s.pose,phase:s.phase});});
  }
}
