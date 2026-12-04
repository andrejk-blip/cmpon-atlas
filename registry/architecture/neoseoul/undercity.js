// Cross-sections are painted in the vertical planes of the surveyed perimeter.
// Local coordinates are distances in units of the shorter side of the island.
const NS='http://www.w3.org/2000/svg',HTML='http://www.w3.org/1999/xhtml';
const models=new WeakMap(),textures=new Map();
const styles=['server','pump','power','repair'];
const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const frac=x=>x-Math.floor(x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function surfacePoint(s,side,u,inset,down,unit){
  const t=u*unit,d=inset*unit;
  if(side===0)return [s.x+s.w-t,s.y+d,-down*unit];
  if(side===1)return [s.x+s.w-d,s.y+s.h-t,-down*unit];
  if(side===2)return [s.x+t,s.y+s.h-d,-down*unit];
  return [s.x+d,s.y+t,-down*unit];
}
function plan(s){
  if(models.has(s))return models.get(s);
  const unit=Math.min(s.w,s.h),sides=[];
  for(let side=0;side<4;side++){
    const length=(side%2?s.h:s.w)/unit,count=Math.max(4,Math.round(length/.20)),bays=[];
    for(let i=0;i<count;i++){
      const a=i/count*length+.006,b=(i+1)/count*length-.006;
      const spill=i===Math.floor(count*.54)||(count>=7&&i===(side%2?1:count-2));
      bays.push({a,b,side,i,spill,style:styles[(i+side*2)%4],
        phase:frac(i*.427+side*.319),waterEnd:.318+frac(i*.711+side*.37)*.092,
        suspended:i%4===1,cart:i%3===0});
    }
    sides.push({side,length,bays,point:(u,d,h)=>surfacePoint(s,side,u,d,h,unit)});
  }
  const model={unit,sides};models.set(s,model);return model;
}
const gradient=(ctx,x,y,X,Y,stops)=>{const g=ctx.createLinearGradient(x,y,X,Y);for(const [v,c] of stops)g.addColorStop(v,c);return g;};
function line(c,points,color,width=1){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function poly(c,points,color){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fillStyle=color;c.fill();}
function rect(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();}
function pipe(c,points,tone,width){
  c.lineJoin='round';c.lineCap='round';line(c,points,'#142d39',width+4);line(c,points,tone,width);
  line(c,points.map(([x,y])=>[x,y-width*.22]),'#b9cbc2',Math.max(1,width*.12));
}
function specialist(c,x,y,color,cap,step=0){
  // y is the boot line. The bright helmet remains distinct against a dark gallery.
  const swing=Math.sin(step)*1.8;
  line(c,[[x-1.6,y-6],[x-2.2+swing,y-3],[x-2.4+swing*1.6,y]],'#a8b7b2',1.8);
  line(c,[[x+1,y-6],[x+2.1-swing,y-3],[x+2.8-swing*1.6,y]],'#758a96',1.8);
  rect(c,x-2.5,y-11,4.7,5.7,color);rect(c,x-2.4,y-8.8,4.4,1,'#e1ddaa');
  line(c,[[x+1.9,y-10],[x+3.3,y-7],[x+4.4,y-8.4+swing*.4]],'#d1a283',1.15);
  circle(c,x,y-12.5,1.8,'#d7ad90');rect(c,x-2.1,y-15,4.25,2.2,cap);rect(c,x-2.4,y-13.6,5.1,.85,cap);
}
// Interiors are local illustrated elevations. Cache four reusable textures; projected
// floor slabs, pipes, flumes, vehicle travel and runoff have their own world depth.
function interior(kind){
  if(textures.has(kind))return textures.get(kind);
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(640,284):document.createElement('canvas');
  canvas.width=640;canvas.height=284;
  const c=canvas.getContext('2d');if(!c)return null;c.scale(2,2);
  const W=320,H=142;
  rect(c,0,0,W,H,'#192a38');rect(c,3,4,W-6,104,gradient(c,0,0,0,110,[[0,'#1c3441'],[.56,'#2b4248'],[1,'#152932']]));
  for(const x of [18,94,171,248]){
    rect(c,x,4,50,5,'#182a34');rect(c,x+4,7,43,1.6,'#a9c5b7');
    const g=gradient(c,0,8,0,69,[[0,'rgba(163,220,204,.20)'],[1,'rgba(99,160,154,0)']]);
    poly(c,[[x+5,9],[x+45,9],[x+62,72],[x-9,72]],g);
  }
  // The cutaway shows an equipment floor above the power and coolant trunk.
  if(kind==='server'){
    for(let i=0;i<9;i++){
      const x=12+i*32,y=i%3===0?24:22;
      rect(c,x+3,y-2,24,68,'#526364');rect(c,x,y,23,70,'#0e242e');rect(c,x+1,y+1,2.3,69,'#506c70');
      for(let j=0;j<7;j++){
        const Y=y+4+j*9;rect(c,x+4,Y,16,6.8,'#31434c');rect(c,x+5,Y+1,9,1.5,'#67838b');
        rect(c,x+16,Y+2,1.7,1.7,(i+j)%4?'#75cfbd':'#d2ad71');
      }
    }
    specialist(c,75,97,'#c38d51','#f0c77e');
  }else if(kind==='pump'){
    pipe(c,[[8,28],[45,28],[56,38],[270,38],[283,27],[312,27]],'#518b91',7);
    for(let i=0;i<4;i++){
      const x=47+i*76;rect(c,x-21,85,42,6,'#587178');
      pipe(c,[[x-27,89],[x-27,71],[x-14,61],[x,61]],'#618d96',6);
      circle(c,x,64,21,'#192c34');circle(c,x,64,18.3,'#77929a');circle(c,x,64,15.2,'#29414e');
      for(let b=0;b<8;b++){
        const a=b*tau/8;poly(c,[[x+3*Math.cos(a),64+3*Math.sin(a)],[x+13*Math.cos(a+.18),64+13*Math.sin(a+.18)],[x+9*Math.cos(a+.69),64+9*Math.sin(a+.69)]],'#91acaa');
      }
      circle(c,x,64,3.8,'#c7c1a8');rect(c,x+20,50,5,20,'#b99364');
    }
    specialist(c,89,96,'#bf8753','#efca83');
  }else if(kind==='power'){
    pipe(c,[[8,22],[72,22],[88,32],[297,32]],'#ac8a67',4.4);
    for(let i=0;i<5;i++){
      const x=16+i*59;rect(c,x,57,38,33,'#485a60');rect(c,x+3,60,32,28,'#273b48');
      for(let j=0;j<6;j++)rect(c,x+5+j*4.6,61,1.7,25,'#739098');
      for(const q of [9,20,30]){
        rect(c,x+q,37,2,20,'#ada892');for(let j=0;j<4;j++)rect(c,x+q-2,39+j*4,6,1.6,'#bdbca2');
        line(c,[[x+q+1,37],[x+q+1,34],[x+q+5,31]],'#cfb99a',.9);
      }
      rect(c,x+4,90,31,3,'#8e9287');
    }
    specialist(c,121,99,'#ad7556','#dcbf84');
  }else{
    for(let i=0;i<3;i++){
      const x=16+i*100;
      rect(c,x,33,49,39,'#1a3039');rect(c,x+3,35,43,30,'#466268');
      for(let j=0;j<4;j++)line(c,[[x+6,44+j*5],[x+26+j,44+j*5]],j%2?'#7bafa7':'#6e8d92',1.05);
      rect(c,x-1,74,55,4,'#a38d6e');rect(c,x+1,78,4,16,'#63757a');rect(c,x+45,78,4,16,'#63757a');
      rect(c,x+61,53,24,39,'#6a7470');rect(c,x+64,56,18,24,'#354950');
      for(let j=0;j<3;j++)rect(c,x+66,59+j*6,14,2,'#a4997b');
    }
    specialist(c,76,98,'#8dabb0','#f4bd6c');specialist(c,184,99,'#b4785b','#e2c481',1.4);
  }
  rect(c,0,100,W,6,'#718587');rect(c,0,103,W,4,'#465c65');
  rect(c,0,107,W,35,'#192d37');
  pipe(c,[[0,120],[58,120],[67,114],[128,114],[140,121],[320,121]],'#758d8c',5.7);
  pipe(c,[[0,130],[170,130],[180,125],[232,125],[239,133],[320,133]],'#9c795f',4.8);
  for(let i=0;i<15;i++){
    const x=9+i*22;rect(c,x,117,2.1,7.2,'#344c55');rect(c,x+8,127,1.8,5.2,'#3f5055');
  }
  for(const x of [0,155,313]){rect(c,x,0,6,141,'#334951');rect(c,x,0,1.3,141,'#7c9090');}
  for(const x of [6,240])line(c,[[x,103],[x+18,109],[x+26,109]],'#ccb371',1.1);
  textures.set(kind,canvas);return canvas;
}
function projectLayout(s,cam){
  const model=plan(s),visible=[],bounds=[cam.w,cam.h,0,0];
  const facing=[-cam.co,cam.si,cam.co,-cam.si];
  for(const side of model.sides){
    if(facing[side.side]<.065)continue;
    const screen=(u,d,h)=>{const q=side.point(u,d,h);return cam.project(q,q[2]);};
    const origin=screen(0,0,0),U=screen(1,0,0),D=screen(0,1,0),H=screen(0,0,1);
    const ux=U[0]-origin[0],uy=U[1]-origin[1],dx=D[0]-origin[0],dy=D[1]-origin[1],hy=H[1]-origin[1];
    const at=(u,d,h)=>[origin[0]+u*ux+d*dx,origin[1]+u*uy+d*dy+h*hy];
    for(const bay of side.bays){
      const {a,b,spill,waterEnd}=bay;
      const lo=.018,hi=spill?waterEnd+.022:.224;
      const xrange=spill?-.055:-.012;
      const corners=[at(a,xrange,lo),at(b,xrange,lo),at(a,.047,lo),at(b,.047,lo),at(a,xrange,hi),at(b,xrange,hi),at(a,.047,hi),at(b,.047,hi)];
      const xs=corners.map(v=>v[0]),ys=corners.map(v=>v[1]);
      const box=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)+2,Math.max(...ys)+2];
      if(box[2]<0||box[0]>cam.w||box[3]<0||box[1]>cam.h)continue;
      for(let j=0;j<4;j++)bounds[j]=(j<2?Math.min:Math.max)(bounds[j],box[j]);
      const center=side.point((a+b)*.5,0,.1);
      visible.push({...bay,at,ux,uy,hy,pixels:(b-a)*ux,face:facing[side.side],depth:center[0]*cam.si+center[1]*cam.co});
    }
  }
  visible.sort((a,b)=>a.depth-b.depth);
  return {visible,bounds:bounds.map((x,i)=>clamp(i<2?Math.floor(x):Math.ceil(x),0,i%2?cam.h:cam.w))};
}
function textureFace(c,bay,a,b,inset,z0,z1,texture){
  const {at,ux,uy,hy}=bay,origin=at(a,inset,z0);
  // A narrow service bay contains fewer racks, at the same physical scale as its neighbours.
  const crop=Math.min(texture.width,texture.height*(b-a)/(z1-z0));
  const sourceX=(texture.width-crop)*(.12+bay.phase*.76);
  c.save();c.transform((b-a)*ux,(b-a)*uy,0,(z1-z0)*hy,...origin);
  c.drawImage(texture,sourceX,0,crop,texture.height,0,0,1,1);c.restore();
}
function floor(c,bay,a,b,back,front,z,h){
  const {at}=bay;
  poly(c,[at(a,back,z),at(b,back,z),at(b,front,z),at(a,front,z)],'#627b82');
  poly(c,[at(a,front,z),at(b,front,z),at(b,front,z+h),at(a,front,z+h)],'#384f5c');
  line(c,[at(a,front,z),at(b,front,z)],'#b0b4a1',clamp(h*bay.hy*.22,.45,1.8));
}
function gallery(c,bay,a,b,kind){
  if(b-a<.014)return;
  const {at,pixels,hy}=bay;
  // Recessed back wall, illuminated rack room, open inspection walkway and apron.
  poly(c,[at(a,.022,.035),at(b,.022,.035),at(b,.022,.148),at(a,.022,.148)],'#152e39');
  const tex=interior(kind);if(tex)textureFace(c,bay,a+.003,b-.003,.016,.047,.146,tex);
  floor(c,bay,a,b,.027,-.001,.115,.004);
  floor(c,bay,a,b,.023,.001,.04,.004);
  if(pixels<24)return;
  const rail='#8eaaa8',posts=Math.max(2,Math.round((b-a)/.021));
  for(let i=0;i<=posts;i++){
    const u=mix(a,b,i/posts);
    line(c,[at(u,-.001,.1045),at(u,-.001,.115)],rail,clamp(hy*.0008,.48,1.5));
  }
  line(c,[at(a,-.001,.1045),at(b,-.001,.1045)],'#beaa82',clamp(hy*.0008,.4,1.45));
}
function truss(c,bay){
  const {a,b,at,pixels,hy}=bay;
  floor(c,bay,a,b,.026,.004,.145,.0048);
  const flange=.005;
  const rail=(u,h)=>at(u,.004,h);
  for(const u of [a,b]){
    poly(c,[rail(u,.043),rail(u+flange,.043),rail(u+flange,.168),rail(u,.178)],'#4c666f');
    line(c,[rail(u,.048),rail(u,.167)],'#899d9d',clamp(.0013*hy,.5,2));
  }
  const runs=3;
  for(let i=0;i<runs;i++){
    const l=mix(a,b,i/runs),r=mix(a,b,(i+1)/runs),m=(l+r)/2;
    line(c,[at(l,.021,.149),at(m,.033,.184),at(r,.021,.149)],'#405867',clamp(hy*.006,1.1,9));
    if(pixels>31)line(c,[at(l,.019,.149),at(m,.031,.18),at(r,.019,.149)],'#79908e',clamp(hy*.00075,.5,1.55));
  }
  if(bay.spill)return;
  const run=[at(a,.028,.163),at(mix(a,b,.38),.028,.163),at(mix(a,b,.44),.022,.156),at(b,.022,.156)];
  line(c,run,'#273b46',clamp(hy*.009,1.1,13));line(c,run,'#977c68',clamp(hy*.0053,.8,8));
  if(bay.suspended){
    const l=mix(a,b,.34),r=mix(a,b,.73);
    for(const u of [l,r])line(c,[at(u,.013,.147),at(u,.013,.199)],'#72848a',clamp(hy*.00135,.5,2.1));
    floor(c,bay,l-.007,r+.007,.029,-.004,.199,.005);
    if(pixels>35)line(c,[at(l,.009,.188),at(r,.009,.188)],'#cfab7a',clamp(hy*.001,.5,1.65));
  }
}
function spillDimensions(bay){
  const center=(bay.a+bay.b)/2,half=(bay.b-bay.a)*.195;
  return [center,half];
}
function spillway(c,bay){
  const {at,a,b,hy}=bay,[center,half]=spillDimensions(bay),l=center-half,r=center+half;
  const portal=[at(l-.006,.029,.048),at(r+.006,.029,.048),at(r+.006,.029,.101),at(l-.006,.029,.101)];
  poly(c,portal,'#101f2a');
  // Spill controls and the covered upstream conduit connect to a real open trough.
  for(const u of [l,r]){
    poly(c,[at(u-.003,.04,.049),at(u+.003,.04,.049),at(u+.003,.04,.105),at(u-.003,.04,.105)],'#708b94');
    line(c,[at(u,.029,.082),at(u,-.023,.081),at(u,-.026,.091)],'#8badaf',clamp(hy*.0052,1.2,9));
  }
  for(let i=0;i<6;i++){
    const u=mix(l,r,(i+.5)/6);line(c,[at(u,.025,.052),at(u,.025,.076)],'#647d85',clamp(hy*.0018,.6,3));
  }
  poly(c,[at(l,.037,.083),at(r,.037,.083),at(r,-.023,.086),at(l,-.023,.086)],'#549ba8');
  floor(c,bay,l-.012,l-.003,.032,-.026,.079,.011);floor(c,bay,r+.003,r+.012,.032,-.026,.079,.011);
  const upper=[at(l-.007,.018,.048),at(r+.007,.018,.048)];line(c,upper,'#b1aa8d',clamp(hy*.003,.75,5));
  gallery(c,bay,a,l-.013,'pump');gallery(c,bay,r+.013,b,'power');
}
function staticPaint(c,layout){
  for(const bay of layout.visible){
    if(bay.face<.12||bay.pixels<8)continue;
    truss(c,bay);
    if(bay.spill)spillway(c,bay);else gallery(c,bay,bay.a,bay.b,bay.style);
  }
}
function runoff(c,bay,time,movingCamera=false){
  const {at,waterEnd,hy,pixels,phase}=bay,[center,half]=spillDimensions(bay);
  const head=.086,t=time/1000+phase*6;
  // Gravity accelerates the stream. The horizontal velocity falls off, so the
  // sheet bends over its lip before the water hangs free below the rock.
  function drop(u,y){
    const gust=y*(.029*Math.sin(9*y-t*1.1+u*3)+.020*Math.sin(17*y-t*.7-u*4));
    return at(center+half*(u*(1+.17*y)+gust),-.023-.021*(1-Math.exp(-7*y))-.003*y*Math.sin(8*y-t+u),head+(waterEnd-head)*y);
  }
  const l=drop(0,0),bottom=drop(0,1);
  const water=gradient(c,l[0],l[1],l[0],bottom[1],[[0,'rgba(151,220,223,.93)'],[.11,'rgba(66,152,170,.82)'],[.56,'rgba(87,161,182,.63)'],[.83,'rgba(136,206,210,.32)'],[.97,'rgba(139,210,217,.07)'],[1,'rgba(148,217,225,0)']]);
  const ys=[0,.035,.09,.16,.29,.45,.62,.75,.86,.93,1];
  const edge=(u,y)=>drop(u,y*(.98-.042*u+.02*Math.sin(t*.6+u)));
  poly(c,[...ys.map(y=>edge(-1,y)),...ys.slice().reverse().map(y=>edge(1,y))],water);
  const coarse=pixels<28,filaments=movingCamera?3:coarse?5:12;
  for(let i=0;i<filaments;i++){
    const u=-.99+1.92*(i+.22)/filaments,seed=frac(i*.639+phase),width=(coarse?.12:.069)+.057*seed;
    const tip=.85+.14*seed;
    const tail=drop(u,tip),ribbon=gradient(c,l[0],l[1],l[0],tail[1],[[0,'rgba(216,246,236,.31)'],[.19,`rgba(182,238,233,${.21+.18*seed})`],[.73,'rgba(165,228,228,.17)'],[1,'rgba(204,244,237,0)']]);
    const bend=y=>.04*y*Math.sin(12*y-t*1.3+i)+.022*Math.sin(6*y+t*.65+i*3);
    const points=ys.map(y=>drop(u+bend(y),y*tip));
    points.push(...ys.slice().reverse().map(y=>drop(u+bend(y)+width*(1-.65*y),y*tip)));
    poly(c,points,ribbon);
  }
  const streaks=movingCamera?6:pixels>65?42:pixels>23?19:7;
  for(let i=0;i<streaks;i++){
    const seed=frac(i*.639+phase),u=-.98+1.96*frac(i*.397+phase);
    const D=frac(t*(.29+.12*seed)+frac(i*.753)),y=D*D,end=Math.min(1,y+.013+.095*y);
    const fade=(1-end)*(.24+.54*seed);
    line(c,[drop(u,y),drop(u+.012*Math.sin(t+i),end)],`rgba(216,249,241,${fade})`,clamp(hy*half*(.012+.019*seed),.45,3.8));
    if(i<filaments){
      const x=-.93+1.86*i/filaments;
      line(c,[drop(x,0),drop(x+.008,.026),drop(x+.013,.067)],'rgba(219,250,242,.5)',clamp(hy*.00135,.56,2.4));
    }
  }
  if(pixels>24&&!movingCamera){
    // Ripples travel down the feed trough, visibly turning over the leading edge.
    for(let i=0;i<4;i++){
      const progress=frac(t*.51+phase+i*.25),d=mix(.026,-.023,progress);
      const u=center+half*(i%2?.13:-.64);line(c,[at(u,d,.084),at(u+half*.5,d-.001,.0845)],'#99d8d5',clamp(hy*.001,.55,2.2));
    }
    if(pixels>50){
      for(let i=0;i<12;i++){
        const x=-.99+i*.177,base=drop(x,.006+.006*Math.sin(i+t));
        c.beginPath();c.ellipse(...base,clamp(hy*.0021,.6,3),clamp(hy*.0008,.3,1.3),0,0,tau);
        c.fillStyle=`rgba(222,248,237,${.32+.24*Math.sin(t+i)})`;c.fill();
      }
    }
    const fogCount=pixels>70?22:8;
    for(let i=0;i<fogCount;i++){
      const m=frac(t*(.34+frac(i*.3)*.10)+i*.371+phase),u=Math.sin(i*31.7)*(.60+.80*m);
      const pos=drop(u,.82+.185*m+.032*Math.sin(i));
      const radius=clamp(hy*(.004+.019*m),.7,38);
      const mist=c.createRadialGradient(...pos,0,...pos,radius);mist.addColorStop(0,`rgba(170,220,224,${.37*(1-m)*(.4+m)})`);mist.addColorStop(1,'rgba(156,211,219,0)');circle(c,...pos,radius,mist);
    }
  }
}
function crew(c,bay,time){
  const {a,b,at,ux,uy,hy,pixels}=bay;
  if(bay.spill||pixels<44)return;
  const t=time/1000,w=b-a;
  // Inspection trolley runs high on the maintenance rail; boots stay on the lower catwalk.
  if(bay.cart){
    const u=a+w*(.18+.64*(.5+.5*Math.sin(t*.18+bay.phase*6))),r=Math.min(.013,w*.072),front=-.004;
    for(const offset of [-r*.75,r*.75])line(c,[at(u+offset,.01,.151),at(u+offset,front,.172)],'#8ba2a2',clamp(hy*.0012,.58,2));
    floor(c,bay,u-r,u+r,.011,front,.18,.005);
    poly(c,[at(u-r,front,.17),at(u+r,front,.17),at(u+r,front,.18),at(u-r,front,.18)],'#bc8c5b');
    const lamp=at(u+r*.75,front,.175);circle(c,...lamp,clamp(hy*.00125,.58,2.4),'#f5ddb1');
  }
  const u=a+w*(.15+.69*(.5+.5*Math.sin(t*.24+bay.phase*6))),foot=at(u,.002,.1145),scale=hy*.00083;
  c.save();c.transform(scale*Math.max(.55,bay.face),scale*uy/Math.max(1,ux)*.32,0,scale,...foot);
  specialist(c,0,0,bay.i%2?'#b97b4e':'#87a9ac','#f2ca78',t*3+bay.phase);c.restore();
  if(bay.suspended&&pixels>85){
    const station=at(mix(a,b,.49),-.002,.198),body=hy*.00091;
    c.save();c.transform(body*bay.face,body*uy/Math.max(1,ux)*.32,0,body,...station);
    specialist(c,0,0,'#a2b3ad','#f4be74',t*.36+bay.phase);rect(c,9,-3.3,8.5,3.4,'#af8056');
    line(c,[[8,0],[6,-.5],[5,-2],[3,-7]],'#a8926e',.86);c.restore();
  }
  if(bay.style==='server'&&pixels>86){
    for(let i=0;i<4;i++){
      const uLed=mix(a,b,.16+i*.185),pt=at(uLed,.015,.075+i%2*.01);
      rect(c,pt[0],pt[1],clamp(hy*.00125,.65,2.6),clamp(hy*.001,.65,1.8),((Math.floor(t*1.35)+i)%4)?'#78c9ad':'#d0b779');
    }
  }
}
function livePaint(c,layout,time){
  for(const bay of layout.visible){
    if(bay.spill)runoff(c,bay,time);
    else crew(c,bay,time);
  }
}

// A camera gesture reprojects complete elevations as cached textures. Only the falling
// rivers and the few moving trolleys still require individual world projections.
const facadeTiles=new Map();
function orbitElevation(bay){
  const key=bay.style+(bay.spill?'out':'in')+(bay.suspended?'deck':'');
  if(facadeTiles.has(key))return facadeTiles.get(key);
  const W=270,H=240,tex=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
  tex.width=W;tex.height=H;
  const c=tex.getContext('2d');if(!c)return null;
  const nominal=.2,low=.021,high=.215,ux=W/nominal,hy=H/(high-low);
  const proxy={...bay,a:0,b:nominal,ux,uy:0,hy,pixels:W,face:1,at:(u,d,h)=>[u*ux,(h-low-.23*d)*hy]};
  truss(c,proxy);if(bay.spill)spillway(c,proxy);else gallery(c,proxy,0,nominal,bay.style);
  facadeTiles.set(key,tex);return tex;
}
const sideTextures=new WeakMap();
function orbitSide(side){
  if(sideTextures.has(side))return sideTextures.get(side);
  const W=Math.round(side.length*1024),H=186;
  const tex=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
  tex.width=W;tex.height=H;
  const c=tex.getContext('2d');if(!c)return null;
  for(const bay of side.bays){
    const tile=orbitElevation(bay);if(tile)c.drawImage(tile,bay.a/side.length*W,0,(bay.b-bay.a)/side.length*W,H);
  }
  sideTextures.set(side,tex);return tex;
}
export function paintOrbitUndercity(ctx,system,cam,elapsedMs=0){
  const layout=projectLayout(system,cam),model=plan(system),drawn=new Set();ctx.save();
  for(const bay of layout.visible){
    if(bay.face>.105&&bay.pixels>7&&!drawn.has(bay.side)){
      drawn.add(bay.side);
      const side=model.sides[bay.side],tex=orbitSide(side);
      if(tex){
        const origin=bay.at(0,.003,.021),w=side.length;
        ctx.save();ctx.transform(w*bay.ux,w*bay.uy,0,.194*bay.hy,...origin);
        ctx.drawImage(tex,0,0,1,1);ctx.restore();
      }
    }
  }
  for(const bay of layout.visible){
    if(bay.spill)runoff(ctx,bay,elapsedMs,true);else if(bay.pixels>84)crew(ctx,bay,elapsedMs);
  }
  ctx.restore();
}
export function undercityInspection(system){
  const {sides,unit}=plan(system),side=sides[2],bay=side.bays[Math.floor(side.bays.length*.54)];
  const [x,y,z]=side.point((bay.a+bay.b)*.5+.021,-.012,.184);
  return {x,y,z,angle:-.155,pitch:.50,width:.57*unit,height:.36*unit};
}

export function mountUndercity(hull,system,cam,{elapsedMs,paused,reducedMotion,fastView}){
  const layout=projectLayout(system,cam),[x,y,right,bottom]=layout.bounds,width=right-x,height=bottom-y;
  if(!layout.visible.length||width<1||height<1)return null;
  // The cutaway renderer never allocates a canvas above the rim when viewing the city from above.
  const host=document.createElementNS(NS,'foreignObject');
  for(const [k,v] of Object.entries({x,y,width,height,'pointer-events':'none','aria-hidden':'true','data-undercity':'galleries-and-spillways'}))host.setAttribute(k,v);
  const div=document.createElementNS(HTML,'div');div.style.cssText='position:relative;width:100%;height:100%;pointer-events:none';host.append(div);hull.append(host);
  const ratio=Math.min(1.65,globalThis.devicePixelRatio||1);
  function canvasLayer(){
    const el=document.createElementNS(HTML,'canvas');el.width=Math.ceil(width*ratio);el.height=Math.ceil(height*ratio);
    el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';div.append(el);
    const c=el.getContext('2d');if(!c)return null;c.setTransform(ratio,0,0,ratio,-x*ratio,-y*ratio);return c;
  }
  const base=canvasLayer();if(!base){host.remove();return null;}
  staticPaint(base,layout);
  const animate=!fastView&&!paused&&!reducedMotion&&layout.visible.some(b=>b.spill||b.pixels>44);
  if(!animate){livePaint(base,layout,elapsedMs);return null;}
  const live=canvasLayer();if(!live){livePaint(base,layout,elapsedMs);return null;}
  let last=-1;
  function tick(time){
    const frame=Math.floor(time/50);if(frame===last)return;last=frame;live.clearRect(x,y,width,height);livePaint(live,layout,time);
  }
  tick(elapsedMs);return {moving:true,tick};
}
