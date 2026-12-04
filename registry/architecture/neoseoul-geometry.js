// All primitives use the source occurrence's local footprint and the scene's camera.
const NS='http://www.w3.org/2000/svg';
export const color={ice:'#b0fff7',aqua:'#38daff',pink:'#fa69b7',amber:'#ffbd65',
  silver:'#c5dae0',ink:'#152533',paper:'#fff4d2',steel:'#638595'};
// Roof, sunward wall, shaded wall and structural edge.
export const material={
  deck:['@deck','#263c4b','#101d31','#44617a'],
  glass:['@glassRoof','@glassWall','@glassShade','#5289ab'],
  midnight:['@nightRoof','#353650','#1a2037','#736f8c'],
  steel:['@steelRoof','#486579','#23354c','#789399'],
  silver:['@silverRoof','@silverWall','@silverShade','#c0dbe1'],
  alloy:['@alloyRoof','#5e8498','#2b495f','#97b4bd'],
  zinc:['@steelRoof','#4f6577','#29364d','#869aa4'],
  copper:['@copperRoof','#895640','#432f37','#bc8767'],
  indigo:['@nightRoof','#464a6b','#28273f','#797b9d'],
  ceramic:['#9da6ac','#778593','#485776','#b7c8ca']
};
// Shared gradients are flat SVG paint servers. One palette serves the entire projection.
export const gradients={
  clearGlass:['#8bbcc7','#92d5d4','#74b1c2'],
  towerGlass0:['#426d89','#19394f','#2b526b'],towerGlass1:['#6796aa','#305773','#417089'],
  towerGlass2:['#85b9c9','#497890','#5090a4'],towerGlass3:['#add4d9','#689bb3','#78aabb'],
  deck:['#273c50','#1d2b40','#122236'],
  glassRoof:['#24577b','#4f98b2','#285475'],
  glassWall:['#2c7188','#184763','#153149'],
  glassShade:['#29445f','#1a2e47','#121d37'],
  nightRoof:['#504d70','#333a57','#252943'],
  steelRoof:['#7c9097','#566a77','#344754'],
  alloyRoof:['#a8c5cc','#779ca9','#57768b'],
  silverRoof:['#d6eeec','#8fb5c3','#6891aa'],
  silverWall:['#bddce2','#749fb7','#447291'],
  silverShade:['#57809a','#315474','#19334e'],
  copperRoof:['#a87850','#835c4a','#65464b'],
  canopyLight:['#287797','#7debf3','#3caac9'],
  canopyBlue:['#114a76','#3997bd','#176287'],
  glassNight:['#113453','#285977','#103a5b']
};
let paletteSerial=0;
const palettes=new WeakMap();
// Reflection of the surrounding city, shared with the moving camera renderer.
export const reflectionStrength={
  clearGlass:.68,towerGlass0:.23,towerGlass1:.26,towerGlass2:.29,towerGlass3:.33,
  glassRoof:.36,glassWall:.28,glassShade:.15,glassNight:.23,canopyBlue:.21,canopyLight:.23,
  alloyRoof:.33,steelRoof:.24,silverRoof:.42,silverWall:.36,silverShade:.25,copperRoof:.20
};
export const reflectionPosition=(si,co)=>.5+.23*co-.16*si;
export function reflectionColor(base,strength){
  const rgb=parseInt(base.slice(1),16);
  return '#'+[197,235,237].map((target,index)=>{
    const from=rgb>>(16-8*index)&255;
    return Math.round(from+(target-from)*strength).toString(16).padStart(2,'0');
  }).join('');
}
function scenePalette(group,si,co){
  const root=group.ownerSVGElement||group.getRootNode?.()||group;
  if(palettes.has(root))return palettes.get(root);
  const prefix='neo-paint-'+(++paletteSerial)+'-';
  let defs=root.querySelector?.(':scope > defs');
  if(!defs){defs=document.createElementNS(NS,'defs');root.append(defs);}
  for(const [name,stops] of Object.entries(gradients)){
    const grad=document.createElementNS(NS,'linearGradient');
    for(const [attr,value] of Object.entries({id:prefix+name,x1:'4%',y1:'3%',x2:'90%',y2:'100%'}))grad.setAttribute(attr,value);
    // As the viewer orbits, the narrow sky reflection moves across glass and metal.
    const glint=reflectionPosition(si,co),strength=reflectionStrength[name];
    const reflection=strength&&reflectionColor(stops[1],strength);
    const colors=reflection?[[0,stops[0]],[glint-.14,stops[1]],[glint,reflection],[glint+.12,stops[1]],[1,stops[2]]]:
      [[0,stops[0]],[.5,stops[1]],[1,stops[2]]];
    for(const [offset,color] of colors){
      const stop=document.createElementNS(NS,'stop');stop.setAttribute('offset',offset);
      stop.setAttribute('stop-color',color);grad.append(stop);
    }
    defs.append(grad);
  }
  palettes.set(root,prefix);return prefix;
}
const coord=p=>p.map(c=>c.toFixed(2)).join(',');
const polygonText=p=>p.map(coord).join(' ');
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
export const cutPlan=(x0,y0,x1,y1,cut=.15)=>{
  const u=(x1-x0)*cut,v=(y1-y0)*cut;
  return [[x0+u,y0],[x1-u,y0],[x1,y0+v],[x1,y1-v],[x1-u,y1],[x0+u,y1],[x0,y1-v],[x0,y0+v]];
};
export const ovalPlan=(cx,cy,rx,ry,steps=8)=>Array.from({length:steps},(_,i)=>{
  const a=i/steps*Math.PI*2;
  return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)];
});
export function facadePainter(n,{point,k,detail,strokes,face,neon,line,panes}){
  let lightingSeed=0;
  for(const char of n.id||'')lightingSeed=(lightingSeed*31+char.charCodeAt(0))>>>0;
  // Long facades use full storeys and lit windows only when their projected dimensions allow it.
  return function facade(a,b,z0,z1,m,style,faceIndex){
    const at=(t,z)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z];
    const [x,y]=point([...a,z0]),[u,v]=point([...b,z0]);
    const span=Math.hypot(u-x,v-y),height=(z1-z0)*k;
    const worldSpan=Math.hypot((b[0]-a[0])*n.w,(b[1]-a[1])*n.h);
    if(span<4||height<3)return;
    if(style.docks){
      if(Math.abs(b[0]-a[0])*n.w<Math.max(28,Math.abs(b[1]-a[1])*n.h*1.35))return;
      const bays=Math.min(6,Math.max(2,Math.round(Math.abs(b[0]-a[0])*n.w/29)));
      const slats=[],headers=[],working=style.docks==='working'&&detail>0?(lightingSeed+faceIndex)%bays:-1;
      for(let j=0;j<bays;j++){
        const l=(j+.21)/bays,r=(j+.79)/bays,top=z0+(z1-z0)*.72;
        const opening=[at(l,z0+.35),at(r,z0+.35),at(r,top),at(l,top)];
        face(opening,j===working?'#583c30':'#273345',m[3],.65);
        headers.push([at(l,top+.7),at(r,top+.7)]);
        if(j===working){
          const inset=(r-l)*.12, floor=z0+1;
          face([at(l+inset,floor),at(l+inset*3.8,floor),at(l+inset*3.8,floor+3),at(l+inset,floor+3)],'#be8d5d');
          face([at(r-inset*4,floor),at(r-inset,floor),at(r-inset,floor+4.4),at(r-inset*4,floor+4.4)],'#a87856');
          slats.push([at(l,top-1.6),at(r,top-1.6)]);
        }else if(detail>1)for(let q=1;q<=3;q++)slats.push([at(l,z0+(top-z0)*q/4),at(r,z0+(top-z0)*q/4)]);
      }
      strokes(slats,'#657484',.62);neon(headers,color.amber,1.16);return;
    }
    if(style.bands){
      const count=style.bands,step=Math.max(1,Math.ceil(count/Math.max(1,Math.floor(height/(detail===2?2.8:4.5)))));
      const parts=[],lit=[],amberWindows=[],coolWindows=[];
      const bays=Math.min(9,Math.max(1,Math.floor(worldSpan/8)));
      const storey=(z1-z0)/(count+1), phase=(lightingSeed%29)+faceIndex+Math.round(a[0]*53+a[1]*79);
      for(let floor=1;floor<=count;floor+=step){
        const z=z0+storey*floor;
        parts.push([at(.035,z),at(.965,z)]);
        if(detail>0&&style.windows&&bays>1)for(let bay=0;bay<bays;bay++){
          const occupancy=(phase+floor*7+bay*(floor%3+3))%13;
          if(occupancy>4)continue;
          const left=(bay+.17)/bays,right=(bay+(occupancy===0?.81:.72))/bays;
          if(detail===2&&height/(count+1)>3.5){
            (occupancy<2?amberWindows:coolWindows).push([at(left,z-storey*.13),at(right,z-storey*.13),
              at(right,z+storey*.27),at(left,z+storey*.27)]);
          }else lit.push([at(left,z),at(right,z)]);
        }
      }
      strokes(parts,style.windows?'#668694':m[3],.74,style.windows?.76:.72);
      panes(amberWindows,'#f3bf85','warm');panes(coolWindows,style.light||'#9cd9df','cool');
      neon(lit,style.light||color.ice,1.32);
      if(detail===0&&style.windows&&height>6&&span>5&&(phase%3===0)){
        const z=z0+(z1-z0)*.64;
        line([at(.21,z),at(.49,z)],style.light||'#9ed4dd',1.14);
      }
    }
    if(detail>0&&style.fins&&span>9){
      const fins=Math.min(style.fins,Math.floor(worldSpan/4.5)),parts=[];
      for(let j=1;j<=fins;j++){const t=j/(fins+1);parts.push([at(t,z0+.6),at(t,z1-.6)]);}
      strokes(parts,style.finsColor||m[3],.72,.8);
    }
    if(style.strip&&span>3)neon([[at(.055,z1-.8),at(.945,z1-.8)]],style.strip,1.08);
  }
}
export function painter(group,n,{project,k,si,co,selected,maxDetail=2}){
  const prefix=scenePalette(group,si,co);
  const paint=value=>value.startsWith('@')?'url(#'+prefix+value.slice(1)+') '+(gradients[value.slice(1)]?.[1]||'#7194a1'):value;
  const point=([u,v,z=0])=>project([n.x+n.w*u,n.y+n.h*v],z);
  const screenSize=Math.min(n.w*.58,n.h)*k;
  const detail=Math.min(maxDetail,screenSize>37?2:screenSize>14?1:0);
  const pen=Math.min(1.05,Math.max(.45,k*.38+.45));
  function element(tag,attrs){
    const el=document.createElementNS(NS,tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    group.append(el);return el;
  }
  function face(coords,fill,edge,width=.6,cull=false,opacity=1){
    const projected=coords.map(point);
    if(cull){
      let area=0;
      for(let i=0;i<projected.length;i++){
        const [x,y]=projected[i],[u,v]=projected[(i+1)%projected.length];
        area+=x*v-y*u;
      }
      if(area<=.02)return false;
    }
    element('polygon',{points:polygonText(projected),fill:paint(fill),stroke:edge||'none',
      'stroke-width':pen*width,'stroke-linejoin':'round',opacity});
    return true;
  }
  function strokes(parts,stroke,width=.84,opacity=1){
    if(!parts.length)return;
    const d=parts.map(part=>'M'+part.map(p=>coord(point(p))).join('L')).join('');
    element('path',{d,fill:'none',stroke,'stroke-width':pen*width,
      'stroke-opacity':opacity,'stroke-linejoin':'round','stroke-linecap':'round','pointer-events':'none'});
  }
  const line=(part,stroke,width,opacity)=>strokes([part],stroke,width,opacity);
  function panes(quads,fill,bank){
    if(!quads.length)return;
    const d=quads.map(quad=>'M'+quad.map(p=>coord(point(p))).join('L')+'Z').join('');
    element('path',{d,fill,'pointer-events':'none','data-city-windows':bank});
  }
  function neon(parts,hue,width=1.1){
    if(!parts.length)return;
    strokes(parts,hue,width*3.0,.22);
    strokes(parts,hue,width,1);
  }
  function circle(p,r,fill,stroke='none',width=.7){
    const [cx,cy]=point(p);
    return element('circle',{cx,cy,r,fill,stroke,'stroke-width':pen*width});
  }
  const facade=facadePainter(n,{point,k,detail,strokes,face,neon,line,panes});
  function solid(plan,z0,z1,m,style={}){
    const lower=plan.map(p=>[...p,z0]),upper=plan.map(p=>[...p,z1]);
    const walls=[];
    for(let i=0;i<plan.length;i++){
      const j=(i+1)%plan.length,a=plan[i],b=plan[j],dx=(b[0]-a[0])*n.w,dy=(b[1]-a[1])*n.h;
      if(dy*si-dx*co<=.0001)continue;
      walls.push({i,j,a,b,sunlight:-dx*.78+dy*.39,depth:(a[0]+b[0])*n.w*si+(a[1]+b[1])*n.h*co});
    }
    // Convex walls do not overlap. Batch them by material during camera motion.
    if(maxDetail===0&&plan.length<=8){
      for(const sun of [false,true]){
        const sides=walls.filter(w=>(w.sunlight>0)===sun);
        if(!sides.length)continue;
        const d=sides.map(({i,j})=>'M'+[lower[i],lower[j],upper[j],upper[i]].map(v=>coord(point(v))).join('L')+'Z').join('');
        element('path',{d,fill:paint(m[sun?1:2]),stroke:m[3],'stroke-width':pen*.6,'stroke-linejoin':'round'});
      }
      face(upper,style.roof||m[0],style.rim||m[3],style.width||.82);
      return;
    }
    // The Y-plan is concave. Its front wing must mask the far side after a camera turn.
    if(plan.length>8)walls.sort((a,b)=>a.depth-b.depth);
    for(const {i,j,a,b,sunlight} of walls){
      face([lower[i],lower[j],upper[j],upper[i]],m[sunlight>0?1:2],m[3],.6);
      facade(a,b,z0,z1,m,style,i);
    }
    face(upper,style.roof||m[0],style.rim||m[3],style.width||.82);
  }
  const box=(x0,y0,x1,y1,z0,z1,m,style)=>solid(rect(x0,y0,x1,y1),z0,z1,m,style);
  function pavement(m=material.deck){
    solid(cutPlan(.014,.025,.986,.975,.06),0,3.8,m,{rim:selected?'#ffe0a2':m[3],width:selected?2.45:.95});
  }
  function layer(parts){
    parts.sort((a,b)=>(a[0]-b[0])*n.w*si+(a[1]-b[1])*n.h*co);
    for(const [, ,paint] of parts)paint();
  }
  return {point,k,si,co,detail,pen,element,face,strokes,line,neon,circle,solid,box,pavement,layer};
}
