// Survey coordinates use the shorter side of the deck as a unit. The front
// of a section is its broken stone face. Positive inset points into the rock.
const sections=new WeakMap();
const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function sample(i,salt){
  const wave=Math.sin(i*37.81+salt*79.52)*43758.5453;
  return wave-Math.floor(wave);
}
export const sectionDepth=.88;
const taper=[[0,0],[.035,.008],[.085,.040],[.185,.106],[.30,.215],[.42,.355],[.53,.505],[.65,.676],[.76,.849],[sectionDepth,1]];
function makeSection(s){
  const unit=Math.min(s.w,s.h),w=s.w/unit,h=s.h/unit,perimeter=2*(w+h);
  const sides=[];
  for(let side=0;side<4;side++){
    const length=side%2?h:w,count=clamp(Math.round(length*3.1),3,12),step=length/count,bays=[];
    for(let i=0;i<count;i++){
      const seed=i+side*17,fall=i===Math.floor(count*.54);
      const service=!fall&&(i+side)%3===0,deep=!fall&&(i+side)%4===2;
      let left=.045+.18*sample(seed,1),right=.77+.19*sample(seed,2);
      let top=fall?.045:deep?.153:.027+.085*sample(seed,3);
      let height=.100+.07*sample(seed,4);
      if(service){left=.28+.15*sample(seed,1);right=left+.37;top=.125+.06*sample(seed,3);height=.059;}
      if(side===0&&i===1){left=.17;right=.65;top=.194;height=.055;}
      if(side===2){
        const south=[[.04,.97,.036,.139],[.055,.44,.155,.057],[.27,.85,.051,.151],[.055,.88,.19,.153],[.32,.86,.089,.109]];
        if(i<south.length)[left,right,top,height]=south[i];
      }
      const a=step*(i+left),b=step*(i+right),bottom=top+height;
      const fractions=[0,.10+.06*sample(seed,5),.34+.09*sample(seed,6),.61+.09*sample(seed,7),.85+.07*sample(seed,8),1];
      const roof=[.12+.17*sample(seed,9),.055,.014,0,.048,.12+.17*sample(seed,10)].map(x=>x*height);
      const sill=[.14+.15*sample(seed,11),.045,0,.037,.089,.12+.17*sample(seed,12)].map(x=>x*height);
      const crown=fractions.map((t,j)=>[mix(a,b,t),top+roof[j]]);
      const sole=fractions.map((t,j)=>[mix(a,b,t),bottom-sill[j]]);
      bays.push({index:i,a,b,top,bottom,outline:[...crown,...sole.reverse()]});
    }
    sides.push(bays);
  }
  const section={unit,w,h,perimeter,sides};sections.set(s,section);return section;
}
function geometry(s){return sections.get(s)||makeSection(s);}
export function sectionBays(s,side){return geometry(s).sides[side];}
export function sectionPoint(s,side,u,inset,down){
  const {w,h,unit,perimeter}=geometry(s);
  const length=side%2?h:w,corner=Math.cos(Math.PI*u/length)**2;
  const distance=[w-u,w+h-u,2*w+h-u,perimeter-u][side];
  const angle=tau*distance/perimeter;
  const d=clamp(down,0,sectionDepth);
  let i=1;while(i<taper.length-1&&d>taper[i][0])i++;
  const [lo,a]=taper[i-1],[hi,b]=taper[i];
  const smooth=mix(a,b,(d-lo)/(hi-lo));
  const grain=.44*Math.cos(3*angle-.5)+.37*Math.sin(7*angle+.8)+.19*Math.sin(14*angle-.9);
  const shoulder=Math.sin(Math.PI*smooth);
  const ridge=Math.max(0,Math.cos(6*angle-1.2))**3;
  const shrink=clamp(smooth+shoulder*(.116*grain+.054*corner-.04*ridge),0,1);
  const x=[w-u,w,u,0][side],y=[0,h-u,h,u][side];
  // The deepest point sits under the north-east half. Every wall closes onto
  // that same point, including both representations of each top corner.
  const wx=mix(x,w*.552,shrink)+shoulder*.014*Math.sin(4*angle+1.6);
  const wy=mix(y,h*.435,shrink)+shoulder*.013*Math.cos(5*angle+.4);
  return [s.x+(wx+[0,-inset,0,inset][side])*unit,
    s.y+(wy+[inset,0,-inset,0][side])*unit,-down*unit];
}
