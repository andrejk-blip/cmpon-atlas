// The source portraits already show one temple and ear. Reuse that side of the
// cast; wrapping both eyes or the whole mouth around a skull duplicates them.
const profiles = {
  // Visible ear, nearer eye (x, y), nose tip, side of neck, collar height.
  'agency-user':     {ear:65, eye:[79,17], nose:88, neck:74, collar:42},
  'field-worker':    {ear:64, eye:[79,23], nose:87, neck:72, collar:47},
  'osi-consumer':    {ear:67, eye:[80,25], nose:88, neck:76, collar:53},
  'public-user-a':   {ear:61, eye:[74,23], nose:83, neck:69, collar:48},
  'public-user-b':   {ear:72, eye:[85,21], nose:95, neck:78, collar:44},
  'respondent-user': {ear:60, eye:[73,24], nose:85, neck:68, collar:46},
  'respondent':      {ear:66, eye:[76,20], nose:84, neck:72, collar:43}
};

// The references use the same head-to-sole scale as their front portraits.
// The alpha outline and its original horizontal extent are part of the model.
export async function roleReference(key,view){
  if(!Object.hasOwn(profiles,key)||!['profiles','backs','quarter-left'].includes(view))return null;
  const image=new Image();
  try{
    await new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=reject;
      image.src=new URL('./actors/'+view+'/'+key+'.webp',import.meta.url).href;
    });
    const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
    if(w!==144||h!==240)return null;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    return {rgba:ctx.getImageData(0,0,w,h).data,w,h};
  }catch{return null;}
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const lerp=(a,b,u)=>a+(b-a)*u;
function smooth(lo,hi,value){
  const u=clamp((value-lo)/(hi-lo),0,1);
  return u*u*(3-2*u);
}

// bodyX maps the profile of a coat onto its photographed sleeve and outer
// panel. Below a split hem the first opaque run is one leg, not the gap.
function sleeveX(u,left,right){
  const t=u<.50?lerp(.12,.25,u*2):lerp(.25,.39,(u-.5)*2);
  return lerp(left,right,t);
}

export function sideMaterial(rgba,w,h,tail,key,rear){
  const profile=profiles[key]||profiles['field-worker'];
  const side=new Uint8ClampedArray(rgba.length);
  const sx=w/144,sy=h/240,[eyeX,eyeY]=profile.eye;
  let firstRow=-1,lastRow=-1;
  for(let y=0;y<h;y++){
    const row=y*w*4,v=y/sy;
    let left=0,right=w-1;
    while(left<right&&rgba[row+left*4+3]<38)left++;
    while(right>left&&rgba[row+right*4+3]<38)right--;
    if(rgba[row+left*4+3]<38)continue;
    if(firstRow<0)firstRow=y;
    lastRow=y;
    let outerEnd=left;
    while(outerEnd+1<=right&&rgba[row+(outerEnd+1)*4+3]>=38)outerEnd++;
    // Use the entire silhouette above the knee unless there's an actual
    // detached arm or coat panel. A stray antialiased pixel isn't a sleeve.
    if(v<140||outerEnd-left<3*sx)outerEnd=right;

    const neck=smooth(profile.collar-10,profile.collar+1,v);
    const crown=1-smooth(eyeY-11,eyeY-4,v);
    const ear=clamp(lerp(lerp(profile.ear,profile.neck-5,neck)*sx,
      lerp(left,right,.32),crown),left,right);
    const eye=clamp(lerp(lerp(eyeX,profile.neck+2,neck)*sx,
      lerp(left,right,.70),crown),ear,right);
    // End the eye band just after the near eye. It widens again down the
    // cheek, where the original already contains the nose tip and jawline.
    const eyeBand=1-smooth(1.0,4.0,Math.abs(v-eyeY));
    const faceEnd=clamp(lerp(lerp(lerp(profile.nose,profile.neck+7,neck),
      eyeX+2,eyeBand)*sx,lerp(left,right,.96),crown),eye,right);
    const back=clamp(left+Math.max(sx,(right-left)*.07),0,ear);
    for(let x=0;x<w;x++){
      const u=x/(w-1),pixel=row+x*4;
      let faceX;
      if(u<.44)faceX=lerp(back,ear,u/.44);
      else if(u<.84)faceX=lerp(ear,eye,(u-.44)/.40);
      else faceX=lerp(eye,faceEnd,(u-.84)/.16);
      const body=sleeveX(u,left,outerEnd);
      // Long curls and the bob reach further down the back of the neck.
      const hairHem=(tail.hair==='long'?8:tail.hair==='bob'?3:0)*(1-smooth(.24,.74,u));
      const collar=smooth(profile.collar-3+hairHem,profile.collar+4+hairHem,v);
      const sample=clamp(lerp(faceX,body,collar),left,right);
      const a=Math.floor(sample),b=Math.min(right,a+1),f=sample-a;
      const ia=row+a*4,ib=row+b*4;
      const rearMix=lerp(.80,.30,collar)*(1-smooth(.03,.34,u));
      for(let channel=0;channel<3;channel++){
        const c=lerp(rgba[ia+channel],rgba[ib+channel],f);
        const base=rear[ia+3]?rear[ia+channel]:c;
        side[pixel+channel]=lerp(c,base,rearMix);
      }
      side[pixel+3]=255;
    }
  }
  // The mesh edge may sample across the first or last painted row.
  if(firstRow>=0){
    const stride=w*4;
    for(let y=0;y<firstRow;y++)side.copyWithin(y*stride,firstRow*stride,(firstRow+1)*stride);
    for(let y=lastRow+1;y<h;y++)side.copyWithin(y*stride,lastRow*stride,(lastRow+1)*stride);
  }
  return side;
}
