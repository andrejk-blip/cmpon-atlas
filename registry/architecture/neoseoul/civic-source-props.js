import {cutPlan,material as M,ovalPlan} from '../neoseoul-geometry.js?v=cutaway1';
import {drawCityPerson} from './people-geometry.js?v=cutaway1';

export {cutPlan,M,ovalPlan};
export const F=4.5;
export const ink=['#536576','#344654','#25374a','#778d97'];
export const stone=['#ddd2bb','#b7ab96','#8b8890','#c9bea6'];
export const wood=['#c69772','#96674e','#754f44','#d9ae86'];
export const jade=['#81c2ac','#4d9488','#366c70','#a5d5ba'];
export const steel=['@alloyRoof','#5e7685','#405567','#91a3a6'];
export const slate=['#486679','#354e63','#253a53','#7494a1'];
export const brass=['@copperRoof','#ac7751','#764e42','#e2b783'];

export function ground(p,palette,trim){
  p.floorLevel?.(F+.08);p.pavement();
  p.solid(cutPlan(.029,.049,.971,.951,.067),3.76,F,palette,{rim:trim,width:.72});
}
export function bench(p,x,y,w=.13){
  p.box(x-w*.4,y-.012,x-w*.31,y+.033,F,F+2.7,ink);
  p.box(x+w*.31,y-.012,x+w*.4,y+.033,F,F+2.7,ink);
  p.box(x-w*.5,y-.029,x+w*.5,y+.055,F+2.7,F+3.3,wood);
  p.box(x-w*.5,y-.04,x+w*.5,y-.027,F+3.1,F+5.9,wood);
}
export function planter(p,x,y,r=.045){
  p.solid(ovalPlan(x,y,r,r*1.72,8),F,F+2.3,stone);
  p.box(x-.006,y-.012,x+.006,y+.012,F+2.2,F+7,wood);
  for(const [dx,dy,z,rad,col] of [[-.012,.001,4,.63,'#589685'],[.011,-.01,6,.59,'#74ad8b'],[0,0,8,.50,'#83ba94']])
    p.solid(ovalPlan(x+dx,y+dy,r*rad,r*rad*1.68,6),F+z,F+z+3.4,[col,col,'#447e71','#79ad8c']);
}
export function visitor(p,n,x,y,options={},route=null,z=F+.09){
  const {height=8.6,yaw:initialYaw=0,pose:initialPose='stand'}=options;
  let at=[x,y,z],yaw=initialYaw,pose=initialPose,phase=0;
  function sample(ms){
    const t=(ms/route.period+(route.start||0))%1;
    const advance=t<.44?t/.44:t<.50?1:t<.94?1-(t-.50)/.44:0;
    const s=advance*advance*(3-2*advance);
    at=[x+route.dx*s,y+route.dy*s,z];
    yaw=Math.atan2(route.dx*n.w,route.dy*n.h)+(t>=.50?Math.PI:0);
    pose=t<.44||(t>=.50&&t<.94)?route.run?'run':'walk':'stand';
    phase=s*Math.PI*(route.run?10:5);
  }
  if(route)sample(p.elapsedMs||0);
  const model=drawCityPerson(p,n,at,{height,seed:Math.round(x*421+y*857),...options,yaw,pose,phase});
  if(route&&p.detail&&!p.orbitMesh)p.animate?.(ms=>{sample(ms);model.update(at,{yaw,pose,phase});});
}
export function column(p,x,y,z0,z1,m=brass){
  p.solid(ovalPlan(x,y,.017,.041,6),z0,z1,m);
}
export function table(p,x,y,w=.13,d=.1){
  for(const sx of [-1,1])p.box(x+sx*w*.38-.007,y-d*.29,x+sx*w*.38+.007,y+d*.29,F,F+5.6,ink);
  p.box(x-w*.5,y-d*.5,x+w*.5,y+d*.5,F+5.5,F+6.05,wood);
}
export function roof(p,x0,y0,x1,y1,eave,rise,a,b){
  const xa=x0-.009,xb=x1+.009,ya=y0-.018,yb=y1+.018,mid=(ya+yb)/2;
  const front=[[xa,yb,eave],[xb,yb,eave],[xb,mid,eave+rise],[xa,mid,eave+rise]];
  const back=[[xa,mid,eave+rise],[xb,mid,eave+rise],[xb,ya,eave],[xa,ya,eave]];
  const end=x=>[[x,ya,eave],[x,yb,eave],[x,mid,eave+rise]];
  if(p.si<0||p.orbitMesh)p.face(end(xa),b);
  if(p.si>0||p.orbitMesh)p.face(end(xb),a);
  for(const [plane,col] of (p.co>=0?[[back,b],[front,a]]:[[front,a],[back,b]]))p.face(plane,col,'#566370',.39);
}
// A five-by-seven grid keeps tiny enamel signs legible when seen close up.
const strokes={
 '0':['103040451636060110'],'1':['032026','0636'],'2':['0110304043030646'],
 '3':['00304133234345463606'],'4':['30100444','4046'],'5':['400003334445364606'],
 '6':['403010010515364645433303'],'7':['00401206'],'8':['1030414233030110','03334345463616060503'],
 '9':['433303010110304145363606'],'М':['0600234046'],'И':['0006464046'],
 'Р':['06003041423303'],'А':['06204046','0434'],'Е':['40000646','0333'],
 'Н':['0006','0343','4046'],'Д':['0605414030100605','0545','0506','4546'],
 'Ф':['2026','1333404243351303020113'],'З':['0030414233234345463606'],
 'В':['0600304142330303','03334345463606'],'С':['413010010515364645'],
 'Г':['060040'],'У':['00132240','2206'],'О':['103041451636060110']
};
// Single-line enamel letters are real facade strokes in all three renderers.
export function letters(p,text,x,y,z,w,h,col,thick=1){
  const glyph=w/(text.length*1.34-.34),out=[];
  [...text].forEach((ch,i)=>{for(const encoded of strokes[ch]||[]){
    const line=[];for(let j=0;j<encoded.length;j+=2)line.push([x+(i*1.34+Number(encoded[j])/4)*glyph,y,z+(1-Number(encoded[j+1])/6)*h]);out.push(line);
  }});
  p.strokes(out,col,thick);
}
