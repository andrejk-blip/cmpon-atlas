import {sideMaterial,roleReference} from './role-materials.js?v=cast2';

// The original RGBA cutout supplies front albedo and a silhouette with real
// holes. Two asymmetric depth surfaces close around that silhouette. Y is the
// front of the person; Z is vertical and the floor is at the soles.
const NS='http://www.w3.org/2000/svg',XHTML='http://www.w3.org/1999/xhtml';
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const gauss=(x,s)=>Math.exp(-x*x/(2*s*s));
const modelCache=new Map();
const frameCache=new Map();
let frameBytes=0;

// Position of the skull, hands and knees on each original drawing, and samples
// of back-facing fabrics. The rear texture never samples a face, book or badge.
const tailoring={
  'agency-user': {head:[76,23,15,31],nose:[88,25],hair:'bald',torso:[75,71,73],hands:[66,108,100,111],legs:[59,87,59,88],hem:214,
    cloth:[[38,68,16,5,5],[49,67,44,3,3],[125,50,73,4,10],[214,48,171,4,13],[240,60,225,3,3]]},
  'field-worker': {head:[75,25,17,34],nose:[86,28],hair:'short',torso:[73,73,73],hands:[52,127,99,111],legs:[57,86,52,87],hem:191,
    cloth:[[41,64,22,4,5],[62,69,53,6,3],[137,44,79,4,10],[200,46,169,4,13],[240,52,216,3,3]]},
  'osi-consumer': {head:[73,34,25,48],nose:[84,32],hair:'long',torso:[73,73,75],hands:[53,111,105,100],legs:[56,84,48,92],hem:0,
    cloth:[[56,48,37,5,9],[105,51,78,4,8],[220,57,177,5,13],[240,39,227,3,3]]},
  'public-user-a': {head:[70,27,17,38],nose:[83,30],hair:'short',torso:[72,72,72],hands:[46,120,99,117],legs:[57,83,49,82],hem:144,
    cloth:[[42,59,25,4,6],[51,64,43,3,2],[145,48,83,4,13],[216,55,173,4,11],[240,46,226,3,3]]},
  'public-user-b': {head:[79,24,17,33],nose:[94,27],hair:'braid',torso:[80,77,75],hands:[101,94,105,86],legs:[65,93,59,93],hem:214,
    cloth:[[34,68,18,4,4],[49,77,38,3,3],[118,64,69,4,4],[215,48,166,6,14],[240,59,225,3,4]]},
  'respondent-user': {head:[69,30,19,37],nose:[85,35],hair:'short',torso:[71,71,72],hands:[49,120,96,109],legs:[56,85,43,82],hem:146,
    cloth:[[44,56,28,5,7],[51,65,41,3,3],[146,46,76,5,12],[215,51,171,6,13],[240,43,226,3,3]]},
  'respondent': {head:[70,25,20,36],nose:[88,27],hair:'bob',torso:[74,75,75],hands:[82,119,84,121],legs:[66,78,63,73],hem:0,
    cloth:[[41,57,24,4,9],[53,67,46,3,3],[81,58,66,5,6],[210,63,150,4,13],[240,63,221,3,5]]}
};
const generic=tailoring['field-worker'];
const SHOULDER=1,WAIST=2;
function crown(tail,y){
  const [,cy,rx,tall]=tail.head,hair=tail.hair;
  const h=tall*.58,skull=Math.sqrt(Math.max(0,1-((y-cy)/h)**2));
  if(hair==='long'||hair==='bob')return Math.max(skull*.98,.62*smooth(8,19,y)*(1-smooth(cy+7,cy+h+2,y)))*rx;
  return skull*rx;
}
function bodyDepth(t,x,y,lo,hi){
  const width=hi-lo+1,mid=(lo+hi)*.5,edge=Math.max(0,Math.min(x-lo+.8,hi-x+.8));
  // A run which is separated by transparency is always capped at its own
  // edge, including the space between the ankles and the crook of an elbow.
  const taper=Math.sqrt(clamp(edge/3.2,0,1)), silhouette=Math.sqrt(Math.max(0,1-((x-mid)/(width*.5+1))**2));
  const [hx,hy,hr,headLength]=t.head;
  const sx=t.torso[SHOULDER],wx=t.torso[WAIST];
  let front=-1e3,back=1e3;
  function lobe(cx,rx,depth,shift=0){
    const u=(x-cx)/Math.max(1,rx);
    if(Math.abs(u)>=1)return;
    // A broad front carries the illustrated features. Most roundness belongs
    // to the flanks and the back, as on a clothed body, rather than a balloon.
    const round=Math.sqrt(1-u*u);
    const facing=Math.cbrt(Math.max(0,1-Math.abs(u)**3));
    front=Math.max(front,shift+facing*depth*.89);
    back=Math.min(back,shift-round*depth*1.21);
  }
  const neckEnd=hy+headLength*.55,mane=t.hair==='long'||t.hair==='bob';
  if(y<=neckEnd+2){
    const r=crown(t,y),cheek=r*(mane?.90:1);
    lobe(hx,r*1.12,r*.97,-1.6);
    lobe(hx+2.7,cheek*.88,r*.8,1.3);
    // Keep the eye–nose–mouth plane continuous. A sharp bump underneath a
    // painted nose folds the mouth over itself in a pitched orthographic view.
    if(front>-500){
      const features=3.15*gauss(y-t.nose[1],4.8)+1.55*gauss(y-hy-headLength*.28,4);
      front+=features*gauss(x-t.nose[0]+2,7.8);
    }
    if(mane)lobe(hx-2,Math.max(r,hr*.62)*1.03,Math.max(r,hr*.53)*.94,-2.3);
  }
  if(y>neckEnd-8&&y<60)lobe(hx+(sx-hx)*.37,10.8,9.3,.55);
  if(y>43&&y<152){
    const waist=smooth(63,104,y),hip=smooth(103,134,y),shoulders=smooth(43,63,y);
    const cx=mix(sx,wx,waist),rx=(9+21*shoulders-8*waist+4*hip)*(1-.20*smooth(136,152,y));
    lobe(cx,rx,8.5+14.2*shoulders-4.1*waist+1.6*hip,-.8);
    if(y<127){
      for(const side of [-1,1]){
        const hand=side<0?t.hands.slice(0,2):t.hands.slice(2,4);
        const elbow=sx+side*(t.hair==='long'?46:34);
        const a=smooth(56,94,y),b=smooth(93,hand[1],y);
        let arm=mix(sx+side*22,elbow,a);arm=mix(arm,hand[0],b);
        const radius=7.8+3.1*gauss(y-72,11)-2.5*smooth(107,128,y);
        if(y<=hand[1]+4)lobe(arm,radius,radius*1.16,3.5+7*b);
      }
    }
  }
  if(y>118){
    const legT=smooth(125,215,y),foot=smooth(213,230,y);
    for(let i=0;i<2;i++){
      const leg=mix(t.legs[i],t.legs[2+i],legT),r=15.1-7*legT+3.9*gauss(y-183,12)+3.6*foot;
      lobe(leg,r,(13.4-5.0*legT+2.5*gauss(y-179,12)+5.2*foot),i===0?2.3:-2.1);
      if(foot)lobe(leg+5.4*foot,r*.91,9.7+6.6*foot,2.1+3.3*foot);
    }
    if(t.hem&&y<t.hem+1){
      // Long coats fall around the legs, rather than forming a single cone.
      const softness=1-smooth(t.hem-9,t.hem+1,y);
      lobe(wx,width*.54,softness*(14.6+2*Math.cos(y*.032)), -2.35);
    }
  }
  const zfoot=smooth(4,11,y)*(1-.68*smooth(228,235,y));
  if(front<=-500){
    const thickness=Math.min(width*.41,y<43?9:y<145?8:6.8);
    front=silhouette*thickness;back=-front;
  }
  const center=(front+back)*.5,half=(front-back)*.5*taper*zfoot;
  return [center+half,center-half];
}
function sampleSource(rgba,w,h,x,y,backup){
  const i=(clamp(Math.round(y),0,h-1)*w+clamp(Math.round(x),0,w-1))*4;
  if(rgba[i+3]<38&&backup)return backup;
  return [rgba[i],rgba[i+1],rgba[i+2]];
}
function rearTexture(pixels,w,h,t){
  const rear=new Uint8ClampedArray(pixels.length);
  const weave=(u,v)=>Math.sin(u*1.7+1.15*Math.sin(v*.32))*.54+Math.sin(v*.95+u*.44)*.46;
  for(let y=0;y<h;y++){
    const patch=t.cloth.find(item=>y<=item[0])||t.cloth.at(-1),[,px,py,rx,ry]=patch;
    const base=sampleSource(pixels,w,h,px,py);
    const hair=y<t.head[1]+t.head[3]*.47;
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      if(pixels[i+3]<10)continue;
      const du=Math.sin(x*.117+y*.025)*.68+Math.sin(x*.033-y*.087)*.29;
      const dv=Math.sin(y*.066-x*.029)*.74+Math.sin(y*.158+x*.09)*.22;
      const cloth=sampleSource(pixels,w,h,px+rx*du,py+ry*dv,base);
      const fold=hair?(t.hair==='bald'?.015:.13):.148;
      const side=gauss(x-t.torso[1],hair?20:39);
      const gain=.86+.15*side+fold*Math.sin((x-t.torso[1])*.237+Math.sin(y*.027)*1.24)+.028*weave(x,y);
      for(let j=0;j<3;j++)rear[i+j]=Math.round(clamp((cloth[j]*.56+base[j]*.44)*gain,0,255));
      rear[i+3]=255;
    }
  }
  return rear;
}
function rearStitchwork(rear,w,h,t,key){
  const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
  const c=sheet.getContext('2d',{willReadFrequently:true}),raster=c.createImageData(w,h);
  raster.data.set(rear);c.putImageData(raster,0,0);c.globalCompositeOperation='source-atop';
  const [hx,hy,hr,headLength]=t.head,shoulder=t.torso[1],waist=t.torso[2];
  function curve(points,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++){const a=points[i];if(a.length===4)c.quadraticCurveTo(...a);else c.lineTo(...a);}
    c.stroke();
  }
  const dark='rgba(15,20,25,.33)',light='rgba(230,216,188,.20)';
  const long=t.hem>165||key==='field-worker',bottom=t.hem||108;
  // Shoulder yoke and side panels follow the garment, without projecting
  // front accessories (books, face, spectacles) onto the back of the model.
  curve([[shoulder-26,61],[shoulder-16,56,shoulder-9,54],[shoulder+1,60,shoulder+11,54],[shoulder+19,55,shoulder+27,62]],dark,1.15);
  curve([[shoulder-25,62],[shoulder-16,57,shoulder-9,55],[shoulder+1,61,shoulder+11,55],[shoulder+20,56,shoulder+26,63]],light,.65);
  if(key==='public-user-b'||key==='field-worker'){
    for(let i=0;i<5;i++){
      const left=shoulder-23+i*.3,right=shoulder+23-i*.6;
      curve([[left,45+i*2.7],[shoulder-2,60+i*2.55,right,48+i*2.25]],i%2?light:dark,i%2?.85:1.55);
    }
  }
  for(const s of [-1,1]){
    curve([[shoulder+s*25,64],[shoulder+s*15,80,waist+s*17,103],[waist+s*17,115,waist+s*(long?37:22),bottom-4]],dark,1.05);
    curve([[shoulder+s*24,65],[shoulder+s*14,81,waist+s*16,104],[waist+s*16,115,waist+s*(long?36:21),bottom-4]],light,.68);
  }
  if(key!=='respondent'&&key!=='osi-consumer'){
    curve([[shoulder,62],[shoulder+2,84,waist,104],[waist-2,124,waist+(long?-4:1),bottom-7]],dark,1);
    curve([[waist,Math.max(108,bottom-41)],[waist-2,bottom-24,waist-5,bottom-3]],light,1.05);
  }
  if(key==='osi-consumer'||key==='respondent-user'||key==='public-user-a'||key==='respondent'){
    const start=key==='osi-consumer'?111:Math.max(bottom+3,126);
    if(start<179){
      curve([[waist-23,start],[waist,start+3,waist+24,start]],dark,2.1);
      for(const s of [-1,1]){
        const x=waist+s*11,y=start+6;
        curve([[x-6,y],[x+5,y+.5],[x+4.4,y+11],[x,y+13.8],[x-5,y+10],[x-6,y]],light,.82);
      }
    }
  }
  for(const s of [-1,1]){
    const x=t.legs[s<0?2:3],y=220;
    curve([[x-5,y],[x,y+2,x+6,y+.3]],light,.88);curve([[x-6,y+9],[x,y+10,x+6,y+8.8]],dark,1.35);
  }
  if(t.hair!=='bald'){
    c.save();c.beginPath();c.ellipse(hx,hy,hr*1.14,headLength*.59,0,0,TAU);c.clip();
    const hairTone=key==='respondent-user'?'rgba(234,221,192,.38)':'rgba(217,180,136,.20)';
    const bottom=t.hair==='long'?56:t.hair==='bob'?43:hy+headLength*.46;
    for(let j=0;j<20;j++){
      const u=(j+.5)/20,side=2*u-1,x0=hx+side*hr*.61;
      if(t.hair==='braid'){
        curve([[x0,hy-19],[x0+9,hy-11,x0+side*7,hy-1],[x0-6,hy+5,x0+7,hy+10]],j%3===0?light:dark,.8);
      }else if(t.hair==='long'){
        const y0=hy-12+Math.sin(j*3.2)*5;
        curve([[x0,y0],[x0+4,y0+4,x0-1,y0+7],[x0-5,y0+10,x0+2,y0+14],[x0+6,y0+17,x0+side*4,bottom-3]],j%4===0?hairTone:dark,.68);
      }else{
        curve([[x0,hy-headLength*.45+Math.abs(side)*4],[x0+side*hr*.7,hy-3,x0+side*hr*.5,bottom-Math.abs(side)*4]],j%4===0?hairTone:dark,.78);
      }
    }
    c.restore();
  }
  return c.getImageData(0,0,w,h).data;
}
function softenFields(front,back,mask,w,h){
  for(const field of [front,back])for(let pass=0;pass<3;pass++){
    const current=field.slice();
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;if(mask[i*4+3]<38)continue;
      let sum=current[i]*3,weight=3;
      for(const j of [i-1,i+1,i-w,i+w]){
        if(mask[j*4+3]<38)continue;
        sum+=current[j];weight++;
      }
      field[i]=sum/weight;
    }
  }
}
function bleedEdges(front,back,mask,w,h){
  // Marching triangles at far LOD can cross a concave outline by several
  // texels. Extend the nearest opaque texel into that gutter at every LOD.
  const owner=new Int32Array(w*h),queue=new Int32Array(w*h);owner.fill(-1);let tail=0;
  for(let i=0;i<owner.length;i++)if(mask[i*4+3]>=38){owner[i]=i;queue[tail++]=i;}
  for(let head=0;head<tail;head++){
    const i=queue[head],x=i%w,y=Math.floor(i/w),source=owner[i];
    for(const j of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1]){
      if(j<0||owner[j]!==-1)continue;owner[j]=source;queue[tail++]=j;
      for(let k=0;k<4;k++){front[j*4+k]=front[source*4+k];back[j*4+k]=back[source*4+k];}
    }
  }
}
function intervals(rgba,w,y,reverse=false){
  const found=[];
  let start=-1;
  for(let x=0;x<=w;x++){
    const source=reverse?w-1-x:x;
    const inside=x<w&&rgba[(y*w+source)*4+3]>=38;
    if(inside&&start<0)start=x;
    if(!inside&&start>=0){found.push([start,x-1]);start=-1;}
  }
  return found;
}
function soleCenter(rgba,w,bottom,fallback){
  let l=w,r=-1;
  for(let y=Math.max(0,bottom-4);y<=bottom;y++)for(let x=0;x<w;x++){
    if(rgba[(y*w+x)*4+3]<80)continue;l=Math.min(l,x);r=Math.max(r,x);
  }
  return r>=l?(l+r)*.5:fallback;
}
function fitBack(reference,target,rgba,w,h){
  if(reference?.w!==w||reference.h!==h)return;
  for(let y=0;y<h;y++){
    const dest=intervals(rgba,w,y),src=intervals(reference.rgba,w,y,true);
    if(!dest.length||!src.length)continue;
    const aligned=dest.length===src.length;
    dest.forEach(([left,right],part)=>{
      const [a,b]=aligned?src[part]:[src[0][0],src.at(-1)[1]];
      const x0=aligned?left:dest[0][0],x1=aligned?right:dest.at(-1)[1];
      for(let x=left;x<=right;x++){
        const sx=clamp(w-1-mix(a,b,(x-x0)/Math.max(1,x1-x0)),0,w-1);
        const j=(y*w+Math.floor(sx))*4,k=(y*w+Math.ceil(sx))*4,i=(y*w+x)*4,t=sx%1;
        const alpha=mix(reference.rgba[j+3],reference.rgba[k+3],t)/255;
        for(let col=0;col<3;col++)target[i+col]=mix(target[i+col],mix(reference.rgba[j+col],reference.rgba[k+col],t),alpha);
      }
    });
  }
}
// Intersect horizontal sections of the front and profile silhouettes. Each
// boot gets its own span when both reference views show two separated legs.
function fitProfile(reference,rgba,front,back,w,h){
  if(reference?.w!==w||reference.h!==h)return null;
  // The profile studio sheet registers the vertical ankle axis at x=w/2.
  const origin=w*.5;
  for(let y=0;y<h;y++){
    const source=intervals(reference.rgba,w,y).filter(([a,b])=>b-a>=1);
    const dest=intervals(rgba,w,y);
    if(!source.length||!dest.length)continue;
    const pairs=y>h*.55&&dest.length===2&&source.length===2;
    const groups=pairs?dest.map((run,i)=>[[run],source[i]]):[[dest,[source[0][0],source.at(-1)[1]]]];
    for(const [runs,[left,right]] of groups){
      let lo=Infinity,hi=-Infinity;
      for(const [a,b] of runs)for(let x=a;x<=b;x++){
        const i=y*w+x;lo=Math.min(lo,back[i]);hi=Math.max(hi,front[i]);
      }
      const scale=(right-left)/Math.max(1,hi-lo);
      for(const [a,b] of runs)for(let x=a;x<=b;x++){
        const i=y*w+x;front[i]=left-origin+(front[i]-lo)*scale;back[i]=left-origin+(back[i]-lo)*scale;
      }
    }
  }
  return origin;
}
// A hand, bag or loose fold can step into a silhouette on a single row.
// Smooth the registration, not the artwork: otherwise that step pulls a
// straight shirt seam back and forth over the neighbouring torso.
function registerQuarter(rows,start,end){
  const anchors=rows.map(row=>{
    const span=row.diagonalHi-row.diagonalLo;
    if(span<3||row.qHi-row.qLo<3)return null;
    const gain=(row.qHi-row.qLo)/span;
    return {gain,offset:(row.qLo+row.qHi-gain*(row.diagonalLo+row.diagonalHi))*.5};
  });
  for(let y=start;y<=end;y++){
    const row=rows[y],local=anchors[y];
    if(!local)continue;
    const radius=y<48?5:12,sigma=radius*.48;
    let gain=0,offset=0,total=0;
    for(let i=Math.max(start,y-radius);i<=Math.min(end,y+radius);i++){
      const anchor=anchors[i];if(!anchor)continue;
      const weight=gauss(i-y,sigma);
      gain+=weight*anchor.gain;offset+=weight*anchor.offset;total+=weight;
    }
    row.quarterGain=gain/total;row.quarterOffset=offset/total;
  }
}
function prepareSource(portrait,img,profileImage,backImage,quarterImage){
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0);
  const rgba=c.getImageData(0,0,w,h).data;
  const tail=tailoring[portrait.key]||generic,front=new Float32Array(w*h),back=new Float32Array(w*h);
  let minX=w,maxX=0,minY=h,maxY=0;
  for(let y=0;y<h;y++){
    let left=0;
    while(left<w){
      while(left<w&&rgba[(y*w+left)*4+3]<38)left++;
      if(left>=w)break;
      let right=left;while(right+1<w&&rgba[(y*w+right+1)*4+3]>=38)right++;
      minX=Math.min(minX,left);maxX=Math.max(maxX,right);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      for(let x=left;x<=right;x++){
        const [f,b]=bodyDepth(tail,x,y,left,right),i=y*w+x;front[i]=f;back[i]=b;
      }
      left=right+1;
    }
  }
  softenFields(front,back,rgba,w,h);
  const rear=rearStitchwork(rearTexture(rgba,w,h,tail),w,h,tail,portrait.key);
  fitBack(backImage,rear,rgba,w,h);
  const referenceOrigin=fitProfile(profileImage,rgba,front,back,w,h);
  const albedo=new Uint8Array(rgba),reverse=new Uint8Array(rear);
  const flank=referenceOrigin===null?sideMaterial(rgba,w,h,tail,portrait.key,rear):new Uint8Array(profileImage.rgba);
  if(referenceOrigin!==null)bleedEdges(flank,flank,profileImage.rgba,w,h);
  bleedEdges(albedo,reverse,rgba,w,h);
  const hasQuarter=quarterImage?.w===w&&quarterImage.h===h;
  const plane=w*h*4,tex=new Uint8Array(plane*4);
  tex.set(albedo);tex.set(flank,plane);tex.set(reverse,plane*2);
  if(hasQuarter){
    const angled=new Uint8Array(quarterImage.rgba);
    bleedEdges(angled,angled,quarterImage.rgba,w,h);tex.set(angled,plane*3);
  }
  // UV on a flank follows physical depth, from the back to the front. Facial
  // pixels from the portrait should never wrap around a temple or an ear.
  const rows=[];
  for(let y=0;y<h;y++){
    let left=w,right=0,frontDepth=-Infinity,backDepth=Infinity,diagonalLo=Infinity,diagonalHi=-Infinity;
    for(let x=0;x<w;x++){
      const i=y*w+x;if(rgba[i*4+3]<38)continue;
      left=Math.min(left,x);right=Math.max(right,x);
      frontDepth=Math.max(frontDepth,front[i]);backDepth=Math.min(backDepth,back[i]);
      diagonalLo=Math.min(diagonalLo,x-front[i]);diagonalHi=Math.max(diagonalHi,x-back[i]);
    }
    const q=hasQuarter?intervals(quarterImage.rgba,w,y):[];
    const qLo=q.length?q[0][0]:w/2,qHi=q.length?q.at(-1)[1]:w/2;
    rows.push({left,right,frontDepth,backDepth,diagonalLo,diagonalHi,qLo,qHi});
  }
  if(hasQuarter)registerQuarter(rows,minY,maxY);
  const soleX=soleCenter(rgba,w,maxY,(minX+maxX)*.5);
  return {key:portrait.key,w,h,rgba,front,back,tex,rows,hasQuarter,soleX,referenceOrigin,minX,maxX,minY,maxY,meshes:new Map()};
}
function loadModel(portrait){
  const key=portrait.key+'|'+portrait.url;
  if(!modelCache.has(key)){
    const front=new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(Error('Portrait was not loaded'));
      img.src=portrait.url;
    });
    const promise=Promise.all([front,...['profiles','backs','quarter-left'].map(view=>roleReference(portrait.key,view))])
      .then(([img,profile,back,quarter])=>prepareSource(portrait,img,profile,back,quarter));
    modelCache.set(key,promise);
    promise.catch(()=>modelCache.delete(key));
  }
  return modelCache.get(key);
}
const stride=14;
function surfaceMesh(m,step){
  if(m.meshes.has(step))return m.meshes.get(step);
  const {w,h,front,back,rgba}=m,height=Math.max(1,m.maxY-m.minY),ox=m.soleX;
  const vertices=[],indices=[],pairs=new Map();
  const indexAt=(x,y)=>clamp(Math.round(y),0,h-1)*w+clamp(Math.round(x),0,w-1);
  const alpha=(x,y)=>rgba[indexAt(x,y)*4+3];
  function surfaceIndex(x,y){
    let i=indexAt(x,y);
    if(rgba[i*4+3]>=38)return i;
    for(let d=1;d<=step;d++){
      const candidates=[[x-d,y],[x+d,y],[x,y-d],[x,y+d],[x-d,y-d],[x+d,y-d],[x-d,y+d],[x+d,y+d]];
      for(const pt of candidates){i=indexAt(...pt);if(rgba[i*4+3]>=38)return i;}
    }
    return indexAt(x,y);
  }
  function vertexPair(pt){
    const [x,y]=pt,key=Math.round(x*100)*h*100+Math.round(y*100);
    if(pairs.has(key))return pairs.get(key);
    const i=surfaceIndex(x,y),ix=i%w,iy=Math.floor(i/w),pair=[];
    for(const reverse of [false,true]){
      const f=reverse?back:front;
      const at=(u,v)=>{const j=indexAt(u,v);return rgba[j*4+3]>=38?f[j]:(front[i]+back[i])*.5;};
      const dx=(at(ix+1,iy)-at(ix-1,iy))*.5,dy=(at(ix,iy+1)-at(ix,iy-1))*.5;
      const inv=(reverse?-1:1)/Math.hypot(dx,1,dy),nx=-dx*inv,ny=inv,nz=dy*inv;
      const lit=Math.max(0,-nx*.38+ny*.39+nz*.81);
      const shade=reverse?.84+.2*lit:.95+.075*lit;
      const depth=f[i],row=m.rows[iy],reach=row.frontDepth-row.backDepth;
      const sideU=m.referenceOrigin===null?clamp((depth-row.backDepth)/Math.max(reach,.01),0,1):
        (depth+m.referenceOrigin+.5)/w;
      const diagonal=x-depth;
      const t=clamp((diagonal-row.diagonalLo)/Math.max(.01,row.diagonalHi-row.diagonalLo),0,1);
      const exact=mix(row.qLo,row.qHi,t);
      const registered=row.quarterGain===undefined?exact:diagonal*row.quarterGain+row.quarterOffset;
      const quarterU=(mix(registered,exact,.14)+.5)/w;
      const sideLo=((m.referenceOrigin??w*.5)+row.backDepth+.5)/w;
      const sideHi=((m.referenceOrigin??w*.5)+row.frontDepth+.5)/w;
      const rise=(m.maxY-y)/height;
      // The reference illustrations are slightly elevated three-quarter views.
      // Undo this projection when building relief, tapering to zero at the
      // soles to keep both feet on the city surface.
      const calibration=depth*.14*smooth(0,.065,rise)*smooth(0,.065,1-rise);
      pair.push(vertices.length/stride);
      vertices.push((x-ox)/height,depth/height,rise+calibration/height,
        (x+.5)/w,(y+.5)/h,quarterU,shade,sideU,
        (row.left+.5)/w,(row.right+.5)/w,sideLo,sideHi,(row.qLo+.5)/w,(row.qHi+.5)/w);
    }
    pairs.set(key,pair);return pair;
  }
  function drawPatch(points,rim){
    if(points.length<3)return;
    const ids=points.map(vertexPair),f=ids[0][0],b=ids[0][1];
    for(let i=1;i<ids.length-1;i++)indices.push(f,ids[i][0],ids[i+1][0],b,ids[i+1][1],ids[i][1]);
    if(rim.length===2){
      const a=vertexPair(rim[0]),b=vertexPair(rim[1]);
      indices.push(a[0],b[0],b[1],a[0],b[1],a[1]);
    }
  }
  const threshold=48;
  for(let y=Math.max(0,m.minY-step);y<m.maxY+1;y+=step)for(let x=Math.max(0,m.minX-step);x<m.maxX+1;x+=step){
    const pts=[[x,y],[x+step,y],[x+step,y+step],[x,y+step]];
    const s=pts.map(pt=>alpha(...pt)),inside=s.map(a=>a>=threshold),sum=inside.filter(Boolean).length;
    if(!sum)continue;
    const cuts=new Map();
    function cut(i){
      if(cuts.has(i))return cuts.get(i);
      const a=pts[i],j=(i+1)%4,b=pts[j],t=(threshold-s[i])/(s[j]-s[i]);
      const pt=[mix(a[0],b[0],t),mix(a[1],b[1],t)];cuts.set(i,pt);return pt;
    }
    if(sum===2&&inside[0]===inside[2]){
      for(let i=0;i<4;i++)if(inside[i]){
        const left=cut((i+3)%4),right=cut(i);drawPatch([left,pts[i],right],[left,right]);
      }
    }else{
      const faces=[],rim=[];
      for(let i=0;i<4;i++){
        if(inside[i])faces.push(pts[i]);
        if(inside[i]!==inside[(i+1)%4]){const pt=cut(i);faces.push(pt);rim.push(pt);}
      }
      drawPatch(faces,rim);
    }
  }
  const mesh={vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
  m.meshes.set(step,mesh);return mesh;
}

// Project the studio view over each physical cross section. As a face turns,
// a single coherent photograph covers its eyes, mouth and hands. Independent
// normal-based patches used to split features where front and side poses differ.
const VERTEX=`
attribute vec3 p;
attribute vec2 uv, quarterRange;
attribute vec4 rows;
attribute float quarterU, light, sideU;
uniform vec4 axes;
uniform vec2 extent;
uniform float measured;
varying vec4 texcoord;
varying float illum;
void main(){
  float x=p.x*axes.x-p.y*axes.y;
  float run=p.x*axes.y+p.y*axes.x;
  float y=run*axes.z-p.z*axes.w;
  float depth=run*axes.w+p.z*axes.z;
  gl_Position=vec4(2.0*x/extent.x,1.0-2.0*(y+extent.y-.21)/extent.y,-.75*depth,1.0);
  vec2 center=vec2(rows.x+rows.y,rows.z+rows.w)*.5;
  vec2 span=vec2(rows.y-rows.x,rows.w-rows.z);
  float physSide=mix(mix(rows.z,rows.w,sideU),sideU,measured);
  float screen=(uv.x-center.x)*axes.x-(physSide-center.y)*axes.y;
  float along=clamp(.5+screen/max(.0001,length(span*axes.xy)),0.0,1.0);
  float front=mix(uv.x,mix(rows.x,rows.y,axes.x<0.0?1.0-along:along),abs(axes.y)*.87);
  float lateral=axes.y<0.0?along:1.0-along;
  float side=mix(sideU,mix(lateral,mix(rows.z,rows.w,lateral),measured),abs(axes.x)*.87);
  float delta=abs(axes.x-axes.y)*.7071;
  float diagonal=mix(quarterU,mix(quarterRange.x,quarterRange.y,along),delta*.87);
  texcoord=vec4(front,side,diagonal,uv.y);illum=light;
}`;
const FRAGMENT=`
precision mediump float;
uniform sampler2D skin;
uniform vec4 weights;
varying vec4 texcoord;
varying float illum;
void main(){
  float v=texcoord.w*.25;
  vec3 colour=vec3(0.0);
  if(weights.x>0.0)colour+=texture2D(skin,vec2(texcoord.x,v)).rgb*weights.x;
  if(weights.y>0.0)colour+=texture2D(skin,vec2(texcoord.y,v+.25)).rgb*weights.y;
  if(weights.z>0.0)colour+=texture2D(skin,vec2(texcoord.x,v+.50)).rgb*weights.z;
  if(weights.w>0.0)colour+=texture2D(skin,vec2(texcoord.z,v+.75)).rgb*weights.w;
  gl_FragColor=vec4(colour*illum,1.0);
}`;
// Independently painted eyes and fingers are never in exactly the same pose.
// Hand over fine features as a complete picture; the low secondary weight
// softens the colour change without exposing a second pair of eyes or hands.
function handover(lo,hi,angle){
  const u=smooth(lo,hi,angle);
  return u<.5?u*.14:1-(1-u)*.14;
}
function viewWeights(co,si,quarter){
  const angle=Math.acos(clamp(co,-1,1))*180/Math.PI;
  if(angle>90){
    const back=handover(124,141,angle);return [0,1-back,back,0];
  }
  if(quarter&&si>0){
    const mid=handover(17,24,angle),side=handover(61,74,angle);
    return [1-mid,side,0,mid-side];
  }
  const side=handover(52,70,angle);return [1-side,side,0,0];
}
let renderer;
function gpuRenderer(){
  if(renderer!==undefined)return renderer;
  const surface=document.createElement('canvas');
  let gl;
  try{gl=surface.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});}catch{}
  if(!gl){renderer=null;return null;}
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);renderer=null;return null;}
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){renderer=null;return null;}
  const axes=gl.getUniformLocation(program,'axes'),extent=gl.getUniformLocation(program,'extent'),buffers=new WeakMap(),textures=new WeakMap();
  const weights=gl.getUniformLocation(program,'weights'),measured=gl.getUniformLocation(program,'measured');
  const fields=[['p',3,0],['uv',2,3],['quarterU',1,5],['light',1,6],['sideU',1,7],['rows',4,8],['quarterRange',2,12]].map(([name,size,offset])=>[gl.getAttribLocation(program,name),size,offset]);
  surface.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer=null;});
  surface.addEventListener('webglcontextrestored',()=>{renderer=undefined;});
  renderer={render(c,m,mesh,view){
    if(gl.isContextLost())return false;
    const {w,h,co,si,sy,sz,width,height}=view;
    if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;}
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    gl.useProgram(program);
    let tex=textures.get(m);
    if(!tex){
      tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,m.w,m.h*4,0,gl.RGBA,gl.UNSIGNED_BYTE,m.tex);
      for(const mode of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,mode,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      textures.set(m,tex);
    }else gl.bindTexture(gl.TEXTURE_2D,tex);
    let geo=buffers.get(mesh);
    if(!geo){
      geo=[gl.createBuffer(),gl.createBuffer()];
      gl.bindBuffer(gl.ARRAY_BUFFER,geo[0]);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,geo[1]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);buffers.set(mesh,geo);
    }else{gl.bindBuffer(gl.ARRAY_BUFFER,geo[0]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,geo[1]);}
    for(const [location,size,offset] of fields){gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,stride*4,offset*4);}
    gl.uniform4f(axes,co,si,sy,sz);gl.uniform2f(extent,width,height);
    gl.uniform4fv(weights,view.weights);gl.uniform1f(measured,m.referenceOrigin===null?0:1);
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
    c.drawImage(surface,0,0);return true;
  }};
  return renderer;
}
function softwareFrame(c,m,mesh,view){
  const {w,h,co,si,sy,sz,width,height}=view,verts=mesh.vertices,num=verts.length/stride;
  const projected=new Float32Array(num*6),depth=new Float32Array(w*h);depth.fill(-Infinity);
  const out=c.createImageData(w,h),pixels=out.data,skin=m.tex,plane=m.w*m.h*4;
  for(let i=0;i<num;i++){
    const j=i*stride,k=i*6,x=verts[j],y=verts[j+1],z=verts[j+2],run=x*si+y*co;
    projected[k]=((x*co-y*si)/width+.5)*w;projected[k+1]=((run*sy-z*sz+height-.21)/height)*h;
    projected[k+2]=run*sz+z*sy;
    const u=verts[j+3],su=verts[j+7],lf=verts[j+8],rf=verts[j+9],ls=verts[j+10],rs=verts[j+11];
    const physical=m.referenceOrigin===null?mix(ls,rs,su):su;
    const screen=(u-(lf+rf)*.5)*co-(physical-(ls+rs)*.5)*si;
    const along=clamp(.5+screen/Math.max(.0001,Math.hypot((rf-lf)*co,(rs-ls)*si)),0,1);
    const lateral=si<0?along:1-along;
    projected[k+3]=mix(u,mix(lf,rf,co<0?1-along:along),Math.abs(si)*.87);
    projected[k+4]=mix(su,m.referenceOrigin===null?lateral:mix(ls,rs,lateral),Math.abs(co)*.87);
    const ql=verts[j+12],qr=verts[j+13];
    projected[k+5]=mix(verts[j+5],mix(ql,qr,along),Math.abs(co-si)*.7071*.87);

  }
  for(let idx=0;idx<mesh.indices.length;idx+=3){
    const i=mesh.indices[idx],j=mesh.indices[idx+1],k=mesh.indices[idx+2],a=i*6,b=j*6,d=k*6;
    const ax=projected[a],ay=projected[a+1],bx=projected[b],by=projected[b+1],dx=projected[d],dy=projected[d+1];
    const ux=bx-ax,uy=by-ay,vx=dx-ax,vy=dy-ay,den=ux*vy-uy*vx;
    if(Math.abs(den)<.0025)continue;
    const left=clamp(Math.floor(Math.min(ax,bx,dx)),0,w-1),right=clamp(Math.ceil(Math.max(ax,bx,dx)),0,w-1);
    const top=clamp(Math.floor(Math.min(ay,by,dy)),0,h-1),bottom=clamp(Math.ceil(Math.max(ay,by,dy)),0,h-1);
    const ia=i*stride,ib=j*stride,ic=k*stride;
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const rx=x+.5-ax,ry=y+.5-ay,u=(rx*vy-ry*vx)/den,v=(ux*ry-uy*rx)/den,s=1-u-v;
      if(u<-.00001||v<-.00001||s<-.00001)continue;
      const pi=y*w+x,z=projected[a+2]*s+projected[b+2]*u+projected[d+2]*v;
      if(z<=depth[pi])continue;depth[pi]=z;
      const tv=clamp((verts[ia+4]*s+verts[ib+4]*u+verts[ic+4]*v)*m.h-.5,0,m.h-1);
      const ty=tv|0,fv=tv-ty,below=ty+1<m.h?m.w*4:0;
      const light=verts[ia+6]*s+verts[ib+6]*u+verts[ic+6]*v,px=pi*4;
      let red=0,green=0,blue=0;
      for(let material=0;material<4;material++){
        const weight=view.weights[material];if(!weight)continue;
        const field=material===1?4:material===3?5:3;
        const tu=clamp((projected[a+field]*s+projected[b+field]*u+projected[d+field]*v)*m.w-.5,0,m.w-1);
        const tx=tu|0,fu=tu-tx,next=tx+1<m.w?4:0,offset=material*plane+(ty*m.w+tx)*4;
        const sample=f=>mix(mix(skin[f],skin[f+next],fu),mix(skin[f+below],skin[f+below+next],fu),fv);
        red+=sample(offset)*weight;green+=sample(offset+1)*weight;blue+=sample(offset+2)*weight;
      }
      pixels[px]=red*light;pixels[px+1]=green*light;pixels[px+2]=blue*light;
      pixels[px+3]=255;
    }
  }
  c.putImageData(out,0,0);
}
function getFrame(m,cam,size){
  const dpr=Math.min(2,globalThis.devicePixelRatio||1),requested=size*dpr;
  const lod=requested<60?6:requested<145?3:requested<270?2:1;
  const samples=lod===6?60:lod===3?120:240;
  const yaw=Math.round(Math.atan2(cam.si,cam.co)*samples/TAU),pitch=Math.round(Math.atan2(cam.sy,cam.sz)*samples/TAU);
  const tier=[32,48,72,100,148,220,320,464,624].find(t=>t>=requested)||624;
  const key=[m.key,tier,lod,yaw,pitch].join('/');
  if(frameCache.has(key)){
    const frame=frameCache.get(key);frameCache.delete(key);frameCache.set(key,frame);return frame;
  }
  const co=Math.cos(yaw*TAU/samples),si=Math.sin(yaw*TAU/samples),sy=Math.sin(pitch*TAU/samples),sz=Math.cos(pitch*TAU/samples);
  const width=.72,height=sz+.42,w=Math.ceil(tier*width),h=Math.ceil(tier*height);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');if(!c)return;
  // The studio illustrations already include vertical foreshortening. Preserve
  // the city's projected height and apply parallax to the local relief once.
  const reliefPitch=sy*(.32+.34*sz*sz);
  const mesh=surfaceMesh(m,lod),view={co,si,sy:reliefPitch,sz,width,height,w,h,weights:viewWeights(co,si,m.hasQuarter)};
  if(!gpuRenderer()?.render(c,m,mesh,view))softwareFrame(c,m,mesh,view);
  const frame={canvas,width,height,bytes:w*h*4,key};
  frameCache.set(key,frame);frameBytes+=frame.bytes;
  while(frameBytes>24*1024*1024&&frameCache.size>1){
    const first=frameCache.keys().next().value,entry=frameCache.get(first);
    frameBytes-=entry.bytes;frameCache.delete(first);
  }
  return frame;
}
function svg(tag,attrs){
  const el=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
}
export function mountRoleFigure(host,portrait,position,worldHeight,selected){
  host.setAttribute('data-character',portrait.key);
  const layer=svg('g',{}),ellipse=svg('ellipse',{fill:'#172936',stroke:selected?'#ffe5a7':portrait.light,'stroke-width':selected?1.5:.85});
  const shadow=svg('ellipse',{fill:'#061420',opacity:'.65','pointer-events':'none'});
  const fallback=svg('image',{href:portrait.url,preserveAspectRatio:'xMidYMax meet','pointer-events':'none','aria-hidden':'true'});
  const sprite=svg('foreignObject',{'pointer-events':'none','aria-hidden':'true'});
  const hit=svg('rect',{fill:'transparent','pointer-events':'all'});
  const canvas=document.createElementNS(XHTML,'canvas');canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
  const display=canvas.getContext('2d');
  sprite.append(canvas);layer.append(shadow,ellipse,fallback,sprite,hit);host.append(layer);
  let current=null,model=null,lastFrame='';
  const update=cam=>{
    current=cam;
    const size=worldHeight*cam.k;if(!Number.isFinite(size)||size<=0)return;
    const [x,y]=cam.project(position,position[2]||0);
    layer.setAttribute('transform','translate('+x+' '+y+')');
    const horizontal=size*.205,vertical=horizontal*Math.max(.09,cam.sy)*.59;
    ellipse.setAttribute('rx',horizontal);ellipse.setAttribute('ry',vertical);
    shadow.setAttribute('cx',size*.022);shadow.setAttribute('cy',size*.012);shadow.setAttribute('rx',horizontal*1.15);shadow.setAttribute('ry',vertical*1.08);
    // Keep source artwork visible during same-origin image decoding or if a
    // browser cannot provide a drawable canvas. The world footprint is stable.
    const roughH=size*cam.sz;
    fallback.setAttribute('x',-size*.31);fallback.setAttribute('y',-roughH);fallback.setAttribute('width',size*.62);fallback.setAttribute('height',roughH);
    hit.setAttribute('x',-size*.26);hit.setAttribute('y',-roughH);hit.setAttribute('width',size*.52);hit.setAttribute('height',roughH+vertical);
    if(!model||!display)return;
    const frame=getFrame(model,cam,size);
    if(!frame)return;
    sprite.setAttribute('x',-frame.width*size*.5);sprite.setAttribute('y',-(frame.height-.21)*size);
    sprite.setAttribute('width',frame.width*size);sprite.setAttribute('height',frame.height*size);
    if(frame.key!==lastFrame){
      if(canvas.width!==frame.canvas.width||canvas.height!==frame.canvas.height){canvas.width=frame.canvas.width;canvas.height=frame.canvas.height;}
      display.clearRect(0,0,canvas.width,canvas.height);display.drawImage(frame.canvas,0,0);
      lastFrame=frame.key;
    }
    fallback.setAttribute('visibility','hidden');
    host.setAttribute('data-role-volume','mesh');
  };
  if(display)loadModel(portrait).then(value=>{model=value;if(current)update(current);}).catch(()=>{});
  return {update};
}
