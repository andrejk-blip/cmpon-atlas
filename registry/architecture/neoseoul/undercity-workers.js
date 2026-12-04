// Coordinates are expressed in worker heights: forward, across the shoulders, up.
// Local poses are reusable. Every vertex is projected again for the actual room and camera.
const poses=new Map(),paintCache=new Map(),TAU=Math.PI*2;
const clothes=[['#b97d4a','#65777f','#f3c26b'],['#80a1a1','#546e79','#e7ce8c'],['#878caa','#687388','#f0b968']];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const unit=v=>{const d=Math.hypot(...v);return v.map(value=>value/(d||1));};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function shade(color,amount){
  const level=Math.round(Math.max(.50,Math.min(1.2,amount))*16)/16,key=color+level;
  if(paintCache.has(key))return paintCache.get(key);
  const value=parseInt(color.slice(1),16),rgb=[value>>16,(value>>8)&255,value&255];
  const paint='rgb('+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*level)))).join(',')+')';
  paintCache.set(key,paint);return paint;
}
function model(appearance,compact,stationary,frame){
  const key=[appearance,compact,stationary,frame].join('/');if(poses.has(key))return poses.get(key);
  const [vest,trousers,helmet]=clothes[appearance],skin=appearance===0?'#ab775d':appearance===1?'#bc927b':'#986955';
  const points=[],faces=[],seen=new Map();
  function vertex(p){
    const k=p.map(v=>Math.round(v*100000)).join('/');if(seen.has(k))return seen.get(k);
    const i=points.length;points.push(p);seen.set(k,i);return i;
  }
  function facet(v,color){
    const ids=v.map(vertex),normal=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));
    const center=v.reduce((r,p)=>r.map((q,i)=>q+p[i]/v.length),[0,0,0]);
    const light=.84+normal[0]*.15-normal[1]*.18+normal[2]*.23;
    faces.push({ids,center,normal,paint:shade(color,light)});
  }
  function join(a,b,color){
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;facet([a[i],a[j],b[j],b[i]],color);}
  }
  function cylinder(a,b,r0,r1,color,vertices=compact?4:6){
    const axis=unit(sub(b,a));
    const across=unit(cross(Math.abs(axis[1])<.9?[0,1,0]:[1,0,0],axis)),other=cross(axis,across);
    const ring=(p,r)=>Array.from({length:vertices},(_,i)=>p.map((v,j)=>v+r*(Math.cos(TAU*i/vertices)*across[j]+Math.sin(TAU*i/vertices)*other[j])));
    const lo=ring(a,r0),hi=ring(b,r1);join(lo,hi,color);facet(hi,color);
  }
  function body(levels,color,n=compact?4:8){
    const rings=levels.map(([x,y,z,rx,ry])=>Array.from({length:n},(_,i)=>{
      const a=TAU*(i+.5)/n;return [x+rx*Math.cos(a),y+ry*Math.sin(a),z];
    }));
    for(let i=1;i<rings.length;i++)join(rings[i-1],rings[i],color);facet(rings.at(-1),color);
  }
  const t=TAU*frame/16,stride=stationary?0:Math.sin(t),sway=stationary?0:.013*Math.cos(t*2);
  if(compact){
    // Continuous tapered limb sections keep the distant silhouette volumetric with few facets.
    for(const sign of [-1,1]){
      const knee=.03+sign*.095*stride,boot=.021+sign*.143*stride;
      body([[boot,sign*.074,.004,.094,.058],[boot,sign*.074,.062,.073,.054],[knee,sign*.070,.245,.052,.054],[-.015,sign*.066,.445+sway,.065,.060]],trousers,4);
      const hand=stationary?(sign>0?.16:.024):.045-sign*.123*stride;
      body([[hand,sign*.148,stationary&&sign>0?.547:.419+sway,.032,.029],[-.014-sign*.078*stride,sign*.158,.543+sway,.041,.039],[.006,sign*.136,.701+sway,.054,.047]],vest,4);
    }
    body([[.005,0,.427+sway,.095,.123],[.014,0,.71+sway,.103,.155],[.014,0,.752+sway,.07,.08]],vest,5);
    body([[.022,0,.748+sway,.047,.05],[.02,0,.827+sway,.085,.081],[.01,0,.888+sway,.079,.077]],skin,5);
    body([[.026,0,.874+sway,.114,.098],[.019,0,.899+sway,.104,.093],[0,0,.952+sway,.064,.057]],helmet,6);
    const mesh={points,faces};poses.set(key,mesh);return mesh;
  }
  for(const sign of [-1,1]){
    const hip=[-.015,sign*.066,.445+sway],knee=[.03+sign*.095*stride,sign*.070,.245+sway],foot=[-.005+sign*.143*stride,sign*.074,.065+(!stationary&&sign*Math.cos(t)<0?.031:0)];
    cylinder(hip,knee,.065,.052,trousers);cylinder(knee,foot,.052,.045,trousers);
    body([[knee[0],knee[1],knee[2]-.033,.043,.042],[knee[0],knee[1],knee[2],.053,.052],[knee[0],knee[1],knee[2]+.032,.043,.043]],trousers,6);
    body([[foot[0]+.021,foot[1],foot[2]-.063,.091,.054],[foot[0]+.029,foot[1],foot[2]-.025,.093,.055],[foot[0]-.008,foot[1],foot[2]+.025,.05,.046]],'#33434e',compact?4:6);
    const shoulder=[.005,sign*.136,.701+sway],elbow=[stationary?(sign>0?.094:-.033):-.014-sign*.078*stride,sign*.158,.543+sway];
    const hand=[stationary?(sign>0?.17+.016*Math.sin(t):.034):.045-sign*.123*stride,sign*.148,stationary&&sign>0?.573+.019*Math.cos(t):.435+sway];
    cylinder(shoulder,elbow,.045,.037,vest);cylinder(elbow,hand,.038,.026,trousers);
    body([[elbow[0],elbow[1],elbow[2]-.025,.031,.030],[elbow[0],elbow[1],elbow[2],.037,.038],[elbow[0],elbow[1],elbow[2]+.027,.031,.030]],vest,6);
    if(!compact)cylinder(hand,[hand[0]+.008,hand[1],hand[2]-.039],.029,.026,'#ba9b79',5);
  }
  body([[0,0,.423+sway,.088,.10],[0,0,.501+sway,.092,.114],[.012,0,.715+sway,.097,.142],[.009,0,.757+sway,.069,.083]],vest);
  body([[0,0,.527+sway,.095,.123],[.002,0,.546+sway,.096,.125]],'#d4cda2');
  facet([[.098,.023,.687+sway],[.093,.062,.685+sway],[.094,.06,.645+sway],[.102,.023,.647+sway]],'#738482');
  body([[.01,0,.744+sway,.043,.045],[.02,0,.789+sway,.044,.046]],skin);
  body([[.018,0,.777+sway,.057,.058],[.023,0,.823+sway,.078,.073],[.013,0,.881+sway,.077,.074]],skin);
  if(!compact){
    const x=.091;
    const bridge=[x,0,.852+sway],tip=[x+.020,0,.822+sway],nL=[x-.004,-.016,.817+sway],nR=[x-.004,.016,.817+sway];
    facet([bridge,nL,tip],skin);facet([bridge,tip,nR],skin);facet([tip,nL,nR],skin);
    for(const sign of [-1,1]){
      body([[.008,sign*.071,.811+sway,.016,.008],[.010,sign*.073,.827+sway,.018,.010],[.006,sign*.070,.84+sway,.012,.008]],skin,5);
    }
    body([[.025,0,.84+sway,.078,.075],[.028,0,.851+sway,.078,.076]],'#485d64');
  }
  body([[.026,0,.872+sway,.108,.096],[.026,0,.885+sway,.111,.098],[.009,0,.892+sway,.087,.082]],helmet);
  body([[.007,0,.890+sway,.088,.085],[.002,0,.936+sway,.080,.077],[0,0,.953+sway,.049,.048]],helmet);
  const mesh={points,faces};poses.set(key,mesh);return mesh;
}
export function paintUndercityTechnician(ctx,bay,{u,d,down,phase,appearance=0,forward=1,stationary=false,low=false}){
  const scale=stationary?.0147:.0142;
  if(scale*bay.hy<2.1)return;
  const compact=low||scale*bay.hy<11;
  const frame=(Math.floor(phase/TAU*16)%16+16)%16;
  const mesh=model(appearance%3,compact,stationary,frame);
  const vertices=mesh.points.map(([x,y,z])=>bay.at(u+forward*x*scale,d+forward*y*scale,down-z*scale));
  const toEye=[forward*bay.depthU,forward*bay.depthD,bay.depthUp];
  const rank=p=>p[0]*toEye[0]+p[1]*toEye[1]+p[2]*toEye[2];
  // The head and rear arm change their overlap naturally while walking or orbiting.
  const visible=[];
  for(const face of mesh.faces){if(rank(face.normal)>0)visible.push([rank(face.center),face]);}
  visible.sort((a,b)=>a[0]-b[0]);
  for(const [,face] of visible){
    ctx.beginPath();ctx.moveTo(...vertices[face.ids[0]]);
    for(let i=1;i<face.ids.length;i++)ctx.lineTo(...vertices[face.ids[i]]);
    ctx.closePath();ctx.fillStyle=face.paint;ctx.fill();
  }
}
