// A person is modelled in units of their standing height, feet at z=0, facing +Y.
// The same facets feed the city mesh and the articulated street figures.
const NS='http://www.w3.org/2000/svg',tau=2*Math.PI;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const mix=(a,b,t)=>a+(b-a)*t;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const m=Math.hypot(...a)||1;return a.map(v=>v/m);};
const registry=new WeakMap(),models=new Map();let serial=0;
const personIdPrefix='neo-person-'+(new URL(import.meta.url).searchParams.get('v')||'base')+'-';
const swatches={coat:['#448f95','#b07c61','#708c6a','#7f7ea1','#667fa0','#c0936f'],
  trousers:['#3b4959','#465361','#514952'],shoes:['#353e47','#574c4a'],skin:['#d4a47f','#ae7c5e','#e4bc96','#9a684e','#c59672'],
  hair:['#39343b','#493c36','#564940','#786658'],accent:['#f0c781','#92d5c6','#cdb0ca']};
const fixed={eye:'#352e35',white:'#f0e2d0',lip:'#a56760',metal:'#879ba3',tool:'#e1c59a',leaf:'#6f9e79',flower:'#e9a1ae'};
const hairs=['short','bob','short','bun','cap'];
function hash(seed){let h=2166136261;for(const c of String(seed??0))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function rgbaColor(value){return /^#[0-9a-f]{6}$/i.test(value)?value:/^#[0-9a-f]{3}$/i.test(value)?'#'+value.slice(1).split('').map(v=>v+v).join(''):null;}
function wardrobe(o){const seed=hash(o.seed),palette={...fixed};let index=seed;
  for(const [part,set] of Object.entries(swatches)){palette[part]=rgbaColor(o[part])||set[index%set.length];index=index>>>2|index<<30;index>>>=0;}
  return {palette,hairStyle:o.hairStyle||hairs[seed%hairs.length],accessory:o.accessory||'',garment:o.garment||'',child:o.age==='child'};
}
function shaded(hex,light){const v=parseInt(hex.slice(1),16),amount=[.70,.83,.98,1.10][light];
  return '#'+[v>>16,v>>8&255,v&255].map(n=>Math.round(clamp(n*amount+(light===3?4:0),0,255)).toString(16).padStart(2,'0')).join('');}
function normalizePose(o,base,level){const pose=o.pose||'stand',moving=['walk','run','wave','work'].includes(pose),steps=level>=2?28:16;
  const phase=moving?Math.round((((o.phase||0)%tau+tau)%tau)*steps/tau)%steps:0;
  const pace=pose==='walk'||pose==='run'?Math.round(clamp(o.pace??1,0,1)*5):5;
  return {...base,level,pose,phase:phase*tau/steps,pace:pace/5,
    key:[level,pose,phase,pace,base.hairStyle,base.garment,base.accessory,Number(base.child)].join('/')};}
function modelFor(spec){
  if(models.has(spec.key))return models.get(spec.key);
  const faces=[],L=spec.level;
  function polygon(pts,mat){
    const normal=unit(cross(minus(pts[1],pts[0]),minus(pts[2],pts[0])));
    if(dot(normal,normal)<.1)return;
    const center=[0,0,0];for(const v of pts)for(let k=0;k<3;k++)center[k]+=v[k]/pts.length;
    faces.push({pts,center,normal,mat});
  }
  function shell(rings,mat,close=true){
    const sides=rings[0].length;
    if(close)polygon(rings[0].slice().reverse(),mat);
    for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
      const a=rings[i-1],b=rings[i],k=(j+1)%sides;polygon([a[j],a[k],b[k],b[j]],mat);
    }
    if(close)polygon(rings.at(-1),mat);
  }
  const sides=L===0?4:L===1?6:8, limbSides=L===0?4:L===1?5:6;
  function ring(cx,cy,z,rx,ry,count=sides,offset=Math.PI/count){return Array.from({length:count},(_,i)=>{
    const a=offset+i*tau/count;return [cx+rx*Math.cos(a),cy+ry*Math.sin(a),z];});}
  function solid(sections,material,count=sides){shell(sections.map(s=>ring(...s,count)),material);}
  function blob(cx,cy,z,rx,ry,rz,mat,count=limbSides){solid([[cx,cy,z-rz,rx*.36,ry*.36],[cx,cy,z,rx,ry],[cx,cy,z+rz,rx*.36,ry*.36]],mat,count);}
  function link(a,b,r,s,mat){const axis=unit(minus(b,a)),x=unit(cross(Math.abs(axis[0])<.90?[1,0,0]:[0,1,0],axis)),y=cross(axis,x);
    const circle=(c,radius)=>Array.from({length:limbSides},(_,i)=>{const a=i*tau/limbSides,cs=Math.cos(a)*radius,sn=Math.sin(a)*radius;return c.map((v,k)=>v+x[k]*cs+y[k]*sn);});
    shell([circle(a,r),circle(b,s)],mat);
  }
  const trench=spec.garment==='trench',carcoat=spec.garment==='carcoat',longCoat=trench||carcoat;
  if(L===0){
    const sit=spec.pose==='sit',hip=sit?.31:.49,sh=hip+.27;
    const step=spec.pose==='walk'||spec.pose==='run'?Math.sin(spec.phase)*spec.pace*(spec.pose==='run'?1.4:1):0;
    for(const dir of [-1,1]){
      link([dir*.063,(sit?.14:0)+dir*.095*step,.026],[dir*.052,0,hip+.01],.037,.048,'trousers');
      const activelyRaised=spec.pose==='wave'&&dir===1,front=spec.pose==='carry'||spec.pose==='work'&&dir===1;
      link([dir*(activelyRaised?.17:.126),front?.11:-dir*.08*step,activelyRaised?sh+.1:sh-(front?.18:.30)],
        [dir*.108,0,sh-.030],.026,.041,'coat');
    }
    if(longCoat)solid([[0,-.013,hip-(trench?.245:.145),.162,.109],[0,0,hip+.07,.105,.068]],'coat',4);
    solid([[0,0,hip-.035,.13,.099],[0,0,sh-.025,.15,.095],[0,0,sh,.100,.071]],'coat',4);
    solid([[0,.008,sh+.030,.050,.054],[0,.004,sh+.12,.091,.088],[0,0,sh+.176,.075,.075]],'skin',5);
    solid([[0,-.006,sh+.147,.081,.082],[0,-.008,sh+.214,.050,.052]],spec.hairStyle==='cap'?'accent':spec.hairStyle==='chef'?'white':'hair',5);
    if(models.size>=320)models.delete(models.keys().next().value);models.set(spec.key,faces);return faces;
  }
  const run=spec.pose==='run',walk=spec.pose==='walk'||run?spec.pace:0,sit=spec.pose==='sit',swing=Math.sin(spec.phase)*walk;
  const bounce=(1-Math.cos(2*spec.phase))*(run?.025:.008)*walk,hips=sit?.31:.49;
  const shoulder=hips+.277+bounce,headBase=shoulder+.038,child=spec.child;
  const H=child?1.13:1,headZ=z=>headBase+z*H;
  for(const dir of [-1,1]){
    const step=swing*dir,hip=[dir*.055,0,hips+.007],knee=[dir*.060,sit?.175:.009+step*.055+Math.max(0,step)*.045,sit?.275:.250+Math.max(0,step)*.030];
    const foot=[dir*.064,sit?.178:step*.109,.038+Math.max(0,step)*.050];
    if(run){knee[1]+=.083*Math.max(0,step);knee[2]+=.086*Math.max(0,step);
      foot[1]+=.057*step;foot[2]+=.105*Math.max(0,-step)+bounce*.75;}
    if(!['dress','skirt'].includes(spec.garment))link(knee,hip,.041,.054,'trousers');
    link(foot,knee,.031,.041,'trousers');
    solid([[foot[0],foot[1]+.015,foot[2]-.033,.039,.065],[foot[0],foot[1]+.021,foot[2]-.014,.044,.071],[foot[0],foot[1]-.006,foot[2]+.025,.032,.043]],'shoes',L?6:4);
  }
  const hem=hips-.027+bounce;
  if(longCoat){
    // The hem moves behind the knees, with a raised vent at the center back.
    const bottom=hips-(trench?.256:.157),sides=L>1?12:8;
    const skirt=ring(0,-.011,bottom,.150,.100,sides).map(([x,y,z])=>[
      x,y-Math.abs(swing)*.017,z+Math.abs(swing)*.031*(x*swing<0?1:0)+(y<-.095?.045:0)]);
    shell([skirt,ring(0,-.003,hips+.010,.111,.080,sides),ring(0,0,hips+.094,.098,.064,sides)],'coat');
    solid([[0,0,hips+.053,.108,.073],[0,0,hips+.070,.107,.072]],'trousers',sides);
    if(L>=2){
      for(const s of [-1,1]){
        // The storm flaps reach over the shoulders, with a welt pocket below each one.
        const flap=[[s*.048,-.043,shoulder-.001],[s*.12,-.030,shoulder-.028],[s*.12,.028,shoulder-.032],[s*.046,.044,shoulder-.004]];
        polygon(s>0?flap:flap.reverse(),'coat');
        const x=s*.059;
        polygon([[x-.023,.070,hips-.015],[x-.025,.071,hips],[x+.024,.073,hips+.018],[x+.026,.072,hips+.003]],'trousers');
      }
      polygon([[-.016,.071,hips+.071],[.015,.071,hips+.071],[.015,.074,hips+.053],[-.016,.074,hips+.053]],'metal');
    }
  }
  if(spec.garment==='dress'||spec.garment==='skirt')solid([[0,.01,hips-.215,.151,.093],[0,0,hips+.06,.090,.061]],spec.garment==='dress'?'coat':'trousers');
  solid([[0,0,hem,.100,.067],[0,0,hips+.095+bounce,.092,.057],[0,.001,shoulder-.040,.132,.066],[0,0,shoulder,.094,.049]],'coat');
  solid([[0,0,shoulder-.004,.037,.036],[0,.001,headBase+.025,.041,.039]],'skin',limbSides);
  for(const sign of [-1,1]){
    const sh=[sign*.111,0,shoulder-.029],el=[sign*.133,-.003-sign*swing*.059,shoulder-.183],hand=[sign*.126,.012-sign*swing*.138,shoulder-.334];
    if(run){el[1]-=sign*swing*.047;hand[1]+=.090;hand[2]+=.175;}
    if(sit){el[1]=.055;el[2]+= .014;hand[1]=.13;hand[2]=hips+.012;}
    if(spec.pose==='carry'||spec.accessory==='parcel'||spec.accessory==='bouquet'){
      el[0]=sign*.145;el[1]=.045;el[2]=shoulder-.161;hand[0]=sign*.078;hand[1]=.134;hand[2]=shoulder-.171;
    }
    if((spec.pose==='wave'||spec.pose==='work')&&sign===1){const w=Math.sin(spec.phase);
      if(spec.pose==='wave'){el[0]=.212;el[2]=shoulder+.021;hand[0]=.206+w*.027;hand[1]=.023;hand[2]=shoulder+.177;}
      else{el[0]=.168;el[1]=.085;hand[0]=.141;hand[1]=.217;hand[2]=shoulder-.11+w*.022;}
    }
    if(spec.accessory==='tablet'||spec.accessory==='phone'){if(sign===1||spec.accessory==='tablet'){el[0]=sign*.133;el[1]=.060;hand[0]=sign*.060;hand[1]=.12;hand[2]=shoulder-.133;}}
    link(el,sh,.033,.046,'coat');link(hand,el,.024,.034,L?'coat':'skin');
    blob(hand[0],hand[1],hand[2]-.013,.025,.025,.030,'skin',L?6:4);
    if(spec.accessory==='tool'&&sign===1&&L){const end=[hand[0]+.015,hand[1]+.035,hand[2]+.105];
      link(hand,end,.009,.009,'metal');link(end,[end[0]-.014,end[1]+.016,end[2]+.022],.015,.009,'tool');link(end,[end[0]+.019,end[1]+.011,end[2]+.015],.014,.009,'tool');}
  }
  const atHead=([x,y,z])=>[x*H,y*H,headZ(z)];
  const head=(cx,cy,z,rx,ry)=>[cx*H,cy*H,headZ(z),rx*H,ry*H];
  const headSides=L>=2?10:L?7:5;
  solid([head(0,.008,.001,.039,.035),head(0,.004,.043,.068,.064),head(0,-.002,.102,.072,.070),head(0,-.004,.145,.065,.060),head(0,-.006,.169,.035,.038)],'skin',headSides);
  const cap=spec.hairStyle==='cap',chef=spec.hairStyle==='chef',bob=spec.hairStyle==='bob';
  const hairRings=[[],[],[]];
  for(let i=0;i<headSides;i++){
    const a=(i+.5)*tau/headSides,c=Math.cos(a),s=Math.sin(a),front=(s+1)*.5;
    const line=cap||chef?.106:mix(bob?.008:.040,.126,front**1.8);
    hairRings[0].push(atHead([c*.073,s*.072-.004,line]));hairRings[1].push(atHead([c*.071,s*.067-.005,.144]));hairRings[2].push(atHead([c*.037,s*.034-.006,.172]));
  }
  shell(hairRings,cap?'accent':chef?'white':'hair');
  if(cap)solid([head(0,.053,.107,.068,.061),head(0,.055,.116,.066,.059)],'accent',8);
  if(chef)blob(0,-.002,headZ(.173),.078*H,.065*H,.035*H,'white',8);
  if(spec.hairStyle==='bun')blob(0,-.061*H,headZ(.148),.039*H,.045*H,.045*H,'hair');
  function cheek(points,mat){polygon(points.map(atHead),mat);}
  if(L>=2){for(const s of [-1,1]){
    blob(s*.068*H,-.001,headZ(.067),.012*H,.017*H,.022*H,'skin',5);
    const eye=s*.030;cheek([[eye-.012,.067,.092],[eye+.012,.067,.092],[eye+.012,.067,.085],[eye-.012,.067,.085]],L===3?'white':'eye');
    if(L===3){cheek([[eye-.005,.068,.092],[eye+.005,.068,.092],[eye+.005,.068,.085],[eye-.005,.068,.085]],'eye');
      cheek([[eye-.013,.064,.107],[eye+.013,.064,.108],[eye+.014,.065,.103],[eye-.012,.065,.103]],'hair');}
  }
    cheek([[0,.081,.057],[.012,.063,.050],[0,.068,.086]],'skin');cheek([[-.011,.063,.050],[0,.081,.057],[0,.068,.086]],'skin');
    if(L===3)cheek([[-.018,.063,.035],[.018,.063,.036],[.008,.064,.031],[-.008,.064,.031]],'lip');
  }
  function frontPlate(x0,x1,y,z0,z1,mat){polygon([[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]],mat);}
  if(L){
    polygon([[-.055,.052,shoulder],[-.002,.068,shoulder-.044],[-.026,.061,shoulder-.066],[-.071,.054,shoulder-.021]],'accent');
    polygon([[.002,.068,shoulder-.044],[.055,.052,shoulder],[.066,.054,shoulder-.021],[.025,.064,shoulder-.065]],'accent');
    if(spec.accessory==='badge'){frontPlate(.035,.064,.066,shoulder-.121,shoulder-.083,'white');}
    if(longCoat&&L>=2){
      for(const s of [-1,1])for(const offset of [.082,.133]){
        const x=s*.029;frontPlate(x-.0045,x+.0045,.068,shoulder-offset-.004,shoulder-offset+.004,'metal');
      }
      if(spec.accessory==='badge')frontPlate(.039,.060,.067,shoulder-.098,shoulder-.090,'accent');
    }
  }
  if(spec.garment==='apron'){
    polygon([[-.054,.063,shoulder-.054],[.055,.063,shoulder-.054],[.096,.069,hem-.064],[-.096,.069,hem-.064]],'white');
  }
  if(spec.accessory==='scarf')solid([[0,0,shoulder-.010,.054,.047],[0,0,shoulder+.017,.046,.043]],'accent',6);
  if(spec.accessory==='bag'){solid([[-.125,-.010,hips-.070,.049,.043],[-.125,-.010,hips+.041,.054,.047]],'accent',4);
    if(L)link([-.120,.032,hips+.015],[.075,.045,shoulder-.012],.008,.008,'accent');}
  if(spec.accessory==='parcel')solid([[0,.127,shoulder-.225,.096,.073],[0,.127,shoulder-.092,.096,.073]],'tool',4);
  if(spec.accessory==='tablet'||spec.accessory==='phone'){
    const width=spec.accessory==='tablet'?.073:.032;
    solid([[.025,.127,shoulder-.188,width,.011],[.025,.127,shoulder-.090,width,.011]],'metal',4);
    frontPlate(.025-width*.62,.025+width*.62,.137,shoulder-.173,shoulder-.101,'eye');
  }
  if(spec.accessory==='bouquet'){link([0,.13,shoulder-.18],[0,.143,shoulder-.08],.013,.026,'leaf');
    for(const [x,y,z] of [[-.028,.139,-.075],[.028,.138,-.077],[0,.16,-.059]])blob(x,y,shoulder+z,.028,.022,.023,'flower',5);}
  // Kids have a larger head and a shorter adult clothing cut. Heights still denote their stature.
  const scale=1/(.816+.172*H);
  for(const face of faces){face.pts=face.pts.map(pt=>pt.map(v=>v*scale));face.center=face.center.map(v=>v*scale);}
  if(models.size>=320)models.delete(models.keys().next().value);models.set(spec.key,faces);return faces;
}
// A block can contain several hundred residents. At street-map scale its orbit mesh uses
// one closed silhouette for the trouser legs and one for the coat. Front, flanks, back
// and crown carry separate facets; this keeps the families three-dimensional in motion.
const occupants=new Map();
function compactOccupant(spec){
  const key=spec.pose+'/'+spec.hairStyle;let model=occupants.get(key);if(model)return model;
  model=[];
  function face(points,mat){model.push({pts:points,mat,normal:unit(cross(minus(points[1],points[0]),minus(points[2],points[0])))});}
  const seated=spec.pose==='sit',hip=seated?.33:.5,shoulder=hip+.27,foot=seated?.12:.024;
  // The cut between the feet is part of the silhouette, even when seen from behind.
  const legs=[[-.099,foot,0],[-.024,foot,0],[0,.007,hip*.44],[.024,foot,0],[.099,foot,0],[.091,0,hip],[-.091,0,hip]];
  const near=legs.map(([x,y,z])=>[x,y+.043,z]),far=legs.map(([x,y,z])=>[x,y-.043,z]);
  face(near.slice().reverse(),'trousers');face(far,'trousers');
  for(const [a,b] of [[4,5],[6,0],[1,2],[2,3]])face([near[a],near[b],far[b],far[a]],'trousers');
  const ring=(w,d,z)=>[[-w,-d,z],[w,-d,z],[w,d,z],[-w,d,z]];
  const hem=ring(.101,.045,hip-.018),top=ring(.119,.059,shoulder);
  for(let i=0;i<4;i++){const j=(i+1)%4;face([hem[i],hem[j],top[j],top[i]],'coat');}face(top,'coat');
  const chin=ring(.042,.038,shoulder+.038),brow=ring(.061,.053,shoulder+.142),crown=[0,-.008,shoulder+.212];
  for(let i=0;i<4;i++){const j=(i+1)%4;face([chin[i],chin[j],brow[j],brow[i]],i===0?'hair':'skin');
    face([brow[i],brow[j],crown],spec.hairStyle==='cap'?'accent':'hair');}
  if(spec.pose==='wave'){
    const hand=[.190,.026,shoulder+.10],outer=[.16,.031,shoulder-.019];
    face([top[2],outer,hand],'coat');face([outer,top[1],hand],'coat');
  }
  occupants.set(key,model);return model;
}
function lod(height,k,options){
  const pixels=height*k;return Math.min(options.maxDetail??3,pixels<8?0:pixels<25?1:pixels<54?2:3);
}
function levelShade(n,light){const v=dot(n,light);return v<-.25?0:v<.14?1:v<.62?2:3;}
const el=(tag)=>document.createElementNS(NS,tag);
function set(node,key,value){if(node.getAttribute(key)!==String(value))node.setAttribute(key,value);}
function scopeOf(node){return node.ownerSVGElement||node.getRootNode?.()||node.parentNode||node;}
function libraryFor(root){
  const scope=scopeOf(root);let bucket=registry.get(scope);
  if(!bucket){const defs=el('defs');defs.setAttribute('data-city-people-library','');scope.append(defs);
    bucket={defs,items:new Map()};registry.set(scope,bucket);}
  return bucket;
}
function symbolFor(bucket,spec,heading,pitch){
  const subdivision=spec.level>=2?135:spec.level?72:36;
  const az=Math.round(heading/tau*subdivision),tilt=Math.round(pitch*48),key=spec.key+'/'+az+'/'+tilt;
  const found=bucket.items.get(key);if(found)return found;
  const angle=az*tau/subdivision,cs=Math.cos(angle),sn=Math.sin(angle),sy=Math.sin(tilt/48),sz=Math.cos(tilt/48);
  const view=[-sn*sz,cs*sz,sy],light=[-.50*cs-.33*sn,-.50*sn+.33*cs,.79];
  const visible=modelFor(spec).filter(f=>dot(f.normal,view)>.0005).map(f=>({face:f,z:dot(f.center,view)})).sort((a,b)=>a.z-b.z);
  const symbol=el('g'),id=personIdPrefix+(++serial);symbol.setAttribute('id',id);symbol.setAttribute('data-person-faces',visible.length);
  const project=([x,y,z])=>(x*cs+y*sn).toFixed(4)+','+((-x*sn+y*cs)*sy-z*sz).toFixed(4);
  let series=null;
  function flush(){if(!series)return;const path=el('path');path.setAttribute('d',series.d);
    const value='var(--np-'+series.mat+series.light+','+shaded(fixed[series.mat]||swatches[series.mat][0],series.light)+')';
    path.setAttribute('fill',value);path.setAttribute('stroke',value);path.setAttribute('stroke-width','.0007');path.setAttribute('stroke-linejoin','round');symbol.append(path);}
  for(const {face} of visible){const lightLevel=levelShade(face.normal,light),mat=face.mat;
    if(!series||series.mat!==mat||series.light!==lightLevel){flush();series={mat,light:lightLevel,d:''};}
    series.d+='M'+face.pts.map(project).join('L')+'Z';
  }
  flush();bucket.defs.append(symbol);
  const item={id,symbol,refs:0};bucket.items.set(key,item);
  if(bucket.items.size>192){for(const [k,v] of bucket.items){if(v!==item&&v.refs===0){v.symbol.remove();bucket.items.delete(k);if(bucket.items.size<=144)break;}}}
  return item;
}
function variables(colors){const out=[];
  for(const [name,value] of Object.entries(colors))for(let l=0;l<=3;l++)out.push('--np-'+name+l+':'+shaded(value,l));
  return out.join(';');
}
function actor(root,base){
  const ink=el('use');root.append(ink);root.setAttribute('data-city-person','3d');root.setAttribute('pointer-events','none');root.setAttribute('aria-hidden','true');
  let previousPalette='',previousDraw='',wardrobeKey='',clothes,currentLibrary,symbol;
  return {root,update(cam,world,options={}){
    const o={...base,...options},height=Math.max(.001,o.height??12),level=lod(height,cam.k,o);
    const wardrobeId=[o.seed,o.coat,o.trousers,o.shoes,o.skin,o.hair,o.accent,o.hairStyle,o.garment,o.accessory,o.age].join('~');
    if(wardrobeId!==wardrobeKey||!clothes){wardrobeKey=wardrobeId;clothes=wardrobe(o);
      const paletteKey=Object.values(clothes.palette).join('');if(paletteKey!==previousPalette){root.setAttribute('style',variables(clothes.palette));previousPalette=paletteKey;}}
    const spec=normalizePose(o,clothes,level),yaw=(o.yaw||0)-Math.atan2(cam.si,cam.co),pitch=Math.atan2(cam.sy,cam.sz);
    const az=Math.atan2(Math.sin(yaw),Math.cos(yaw));const scope=scopeOf(root);
    if(!currentLibrary||currentLibrary.defs.getRootNode?.()!==root.getRootNode?.()||currentLibrary.defs===scope){currentLibrary=libraryFor(root);previousDraw='';}
    const drawKey=spec.key+'/'+Math.round(az/tau*(level>=2?135:level?72:36))+'/'+Math.round(pitch*48);
    if(previousDraw!==drawKey){
      if(symbol)symbol.refs--;symbol=symbolFor(currentLibrary,spec,az,pitch);symbol.refs++;
      set(ink,'href','#'+symbol.id);set(root,'data-person-lod',level);set(root,'data-person-pose',o.pose||'stand');previousDraw=drawKey;
    }
    const xy=cam.project(world,world[2]||0);set(root,'transform','translate('+xy.map(v=>v.toFixed(3)).join(' ')+') scale('+(height*cam.k).toFixed(4)+')');
    set(root,'data-person-height',height);
  }};
}

// External actors, pedestrians and passengers share this persistent instance. One world position
// and the current camera suffice on both a settled frame and a live orbit frame.
export function createCityPerson(host,options={}){const root=el('g');host.append(root);return actor(root,options);}

// Local u/v are fractions of this exact source building footprint, while height and z are in
// world units, like the surrounding architecture. The returned update moves the existing figure.
export function drawCityPerson(p,n,anchor,options={}){
  const height=Math.max(.001,options.height??12),yaw=options.yaw||0;
  if(p.orbitMesh){
    const wardrobeData=wardrobe(options),level=Math.min(lod(height,p.k||1,options),height>=15?2:1);
    const spec=normalizePose(options,wardrobeData,level),cs=Math.cos(yaw),sn=Math.sin(yaw);
    const light=[-.50*cs-.33*sn,-.50*sn+.33*cs,.79],inks=new Map();
    for(const face of (options.maxDetail===0?compactOccupant(spec):modelFor(spec))){
      const lightLevel=levelShade(face.normal,light),key=face.mat+lightLevel;
      if(!inks.has(key))inks.set(key,shaded(wardrobeData.palette[face.mat],lightLevel));
      p.face(face.pts.map(([x,y,z])=>[anchor[0]+(x*cs+y*sn)*height/n.w,anchor[1]+(-x*sn+y*cs)*height/n.h,(anchor[2]||0)+z*height]),inks.get(key));
    }return {root:null,update(){}};
  }
  const origin=p.point(anchor),tip=p.point([anchor[0],anchor[1],(anchor[2]||0)+1]);
  const sz=clamp((origin[1]-tip[1])/p.k,0,1),sy=Math.sqrt(Math.max(0,1-sz*sz));
  const root=p.element('g',{}),person=actor(root,options);
  const cam={k:p.k,si:p.si,co:p.co,sy,sz,project:world=>p.point(world)};
  function update(at,overrides){person.update(cam,at,overrides);}
  update(anchor);return {root,update};
}
