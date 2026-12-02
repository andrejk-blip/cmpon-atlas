// Silhouettes are drawn inside the original footprint. All geometry belongs to the same source cell.
const profiles={
  analytics:['highrise',98],monitor:['watchtower',97],process:['works',43],ocr:['works',30],
  gate:['bridge',41],collect:['pavilion',29],publish:['pavilion',32],portal:['pavilion',33],
  respondent:['hall',21],interviewer:['hall',21],design:['studio',44]
};
export function buildingProfile(node){return node.kind==='node'&&!node.caption?profiles[node.model]:undefined;}
const ns='http://www.w3.org/2000/svg';
function add(parent,name,attrs){const elem=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))elem.setAttribute(k,v);parent.append(elem);return elem;}
const fmt=points=>points.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ');
export function drawBuilding(group,n,profile,{project,k,si,co,tint,tone,selected}){
  const [kind,top]=profile;
  const point=(u,v,z)=>project([n.x+n.w*u,n.y+n.h*v],z);
  const roofColor=tone(tint,.87), rim=selected?'#ffe2aa':tone(tint,1.04);
  const pane=(coords,fill,edge=rim,width=.65)=>add(group,'polygon',{points:fmt(coords),fill,stroke:edge,'stroke-width':width,'stroke-linejoin':'round'});
  const line=(coords,color,width=.75)=>add(group,'polyline',{points:fmt(coords),fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'round','pointer-events':'none'});
  function prism(x1,y1,x2,y2,z0,z1,{fill=roofColor,glass=false,bands=0,mullions=0}={}){
    const verts=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]],bottom=verts.map(([x,y])=>point(x,y,z0)),upper=verts.map(([x,y])=>point(x,y,z1));
    const faces=[-co,si,co,-si];
    for(let i=0;i<4;i++){
      if(faces[i]<.0001)continue;
      const j=(i+1)%4,color=tone(tint,(glass?.42:.53)+(i%2?.02:.09));
      pane([bottom[i],bottom[j],upper[j],upper[i]],color,tone(tint,.67),.6);
      const at=(fraction,z)=>point(verts[i][0]+(verts[j][0]-verts[i][0])*fraction,verts[i][1]+(verts[j][1]-verts[i][1])*fraction,z);
      if(k*(z1-z0)>6){
        for(let f=1;f<=bands;f++){const h=z0+(z1-z0)*f/(bands+1);line([at(.015,h),at(.985,h)],tone(tint,glass?.91:.74),k>.65?1:.65);}
        if(k>.31)for(let m=1;m<=mullions;m++){const t=m/(mullions+1);line([at(t,z0+1),at(t,z1-1)],tone(tint,.77),.6);}
      }
    }
    pane(upper,fill,rim,selected?1.4:.75);
  }
  group.setAttribute('data-building',kind);
  if(kind==='highrise'){
    prism(0,0,1,1,0,11,{bands:1});prism(.16,.1,.81,.87,11,64,{glass:true,bands:5,mullions:5});
    prism(.25,.17,.74,.79,64,top-8,{glass:true,bands:2,mullions:3});prism(.36,.31,.65,.69,top-8,top,{fill:'#c4e9ee'});
  }else if(kind==='watchtower'){
    prism(0,0,1,1,0,9);prism(.36,.25,.65,.75,9,63,{glass:true,bands:4,mullions:2});
    prism(.18,.15,.83,.85,63,76,{fill:'#bfe3df',glass:true,bands:1,mullions:6});prism(.27,.21,.73,.79,76,80);
    line([point(.5,.49,80),point(.5,.49,top)],'#e7d4a0',Math.max(1,Math.min(2,k*2)));
    const [x,y]=point(.5,.49,top);add(group,'circle',{cx:x,cy:y,r:Math.max(1.2,Math.min(2.8,k*2.4)),fill:'#ffcc79'});
  }else if(kind==='bridge'){
    prism(0,0,1,1,0,4);prism(.06,.17,.26,.83,4,top-4,{bands:2});prism(.74,.17,.94,.83,4,top-4,{bands:2});
    prism(.06,.18,.94,.82,top-10,top,{glass:true,bands:1,mullions:6,fill:'#ebd1a1'});
  }else if(kind==='works'||kind==='studio'){
    const wall=top*.62;prism(0,0,1,1,0,wall,{bands:2,mullions:5});
    const bays=kind==='studio'?2:3;
    for(let i=0;i<bays;i++){
      const a=.04+i*.92/bays,b=.04+(i+1)*.92/bays-.016;
      pane([point(a,.08,wall),point(b,.08,top),point(b,.91,top),point(a,.91,wall)],i%2?tone(tint,.84):tone(tint,.98));
      pane([point(a,.91,wall),point(b,.91,top),point(b,.91,wall)],tone(tint,.54));
      if(si>0)pane([point(b,.08,wall),point(b,.08,top),point(b,.91,top),point(b,.91,wall)],tone(tint,.59));
    }
  }else{
    const isHall=kind==='hall';prism(0,0,1,1,0,4);
    prism(.10,.06,.90,.69,4,top-4,{glass:true,bands:1,mullions:isHall?4:6});
    for(const x of [.14,.48,.82])prism(x,.78,x+.045,.84,4,top-5);
    prism(.04,.035,.96,.91,top-5,top,{fill:isHall?tone(tint,.85):tone(tint,1.0)});
    if(!isHall)prism(.27,.12,.73,.54,top,top+4,{fill:'#d0e8e4'});
  }
}
