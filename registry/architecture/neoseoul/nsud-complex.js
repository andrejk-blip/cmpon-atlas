import {material as M, cutPlan, ovalPlan} from '../neoseoul-geometry.js?v=sky1';

export const NSUD_ID='iZusRV3zyakltChMqHB6-6';
export const NSUD_HEIGHT=55;
// The roof markings and the take-off animation share the very same deck coordinates.
export const departureDeck={left:.048,right:.972,back:.675,front:.955,axis:.818,z:17.2};
export const controlCenter={x:.862,y:.215};

const svgNS='http://www.w3.org/2000/svg';
const panelPainters=new WeakMap();
const aqua='#7ff9dd', blue='#87c9ff', apricot='#ffbd7d', violet='#c0aaff';
function svg(parent,tag,attributes){
  const node=document.createElementNS(svgNS,tag);
  for(const [name,value] of Object.entries(attributes))node.setAttribute(name,value);
  parent.append(node);
  return node;
}
const path=points=>points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join('');

function chartPlayer(panel,width,phase){
  const left=8,right=width-5,top=6,bottom=27;
  const lineChart=svg(panel,'g',{'data-nsud-chart':'line'});
  const area=svg(lineChart,'path',{fill:'#225e6c'});
  const line=svg(lineChart,'path',{fill:'none',stroke:aqua,'stroke-width':1.65,'stroke-linecap':'round','stroke-linejoin':'round'});
  const compare=svg(lineChart,'path',{fill:'none',stroke:blue,'stroke-width':.85,'stroke-linecap':'round','stroke-linejoin':'round'});
  const point=svg(lineChart,'circle',{r:1.55,fill:'#fff0cd'});
  const columns=svg(panel,'g',{'data-nsud-chart':'bars'});
  const bars=[],count=width>70?9:5,step=(right-left)/count;
  for(let i=0;i<count;i++){
    const fill=i%3===0?apricot:i%3===1?blue:aqua;
    bars.push(svg(columns,'rect',{x:left+(i+.17)*step,width:step*.64,rx:.75,fill}));
  }
  const radial=svg(panel,'g',{'data-nsud-chart':'distribution'});
  const cx=left+(right-left)*.29,cy=(top+bottom)/2,r=7.6;
  svg(radial,'circle',{cx,cy,r,fill:'none',stroke:'#214657','stroke-width':3.7});
  const segmentColors=[aqua,apricot,violet];
  const sectors=segmentColors.map(stroke=>svg(radial,'path',{fill:'none',stroke,'stroke-width':3.7}));
  const summary=segmentColors.map((fill,i)=>{
    const x=left+(right-left)*.51,y=8+i*6;
    svg(radial,'rect',{x,y:y+1,width:right-x,height:2.2,rx:1,fill:'#203e50'});
    return svg(radial,'rect',{x,y:y+1,height:2.2,rx:1,fill});
  });
  const lamps=[0,1,2].map(i=>svg(panel,'rect',{x:width-13+i*3.1,y:2.1,width:1.8,height:.85,fill:i===0?aqua:'#527786'}));
  const layers=[lineChart,columns,radial];
  let lastBucket=-1;
  function draw(ms){
    const bucket=Math.floor(ms/120);
    if(bucket===lastBucket)return;
    lastBucket=bucket;
    const time=bucket*.12, sequence=time/4.15+phase, active=Math.floor(sequence)%3;
    const fraction=sequence-Math.floor(sequence);
    const blend=Math.max(0,Math.min(1,(fraction-.79)/.21));
    const mix=blend*blend*(3-2*blend);
    const alpha=layers.map((layer,i)=>{
      const value=i===active?1-mix:i===(active+1)%3?mix:0;
      layer.setAttribute('opacity',value.toFixed(2));
      lamps[i].setAttribute('fill',value>.48?'#e1fff4':'#426172');
      return value;
    });
    if(alpha[0]>.005){
      const a=[],b=[];
      for(let i=0;i<10;i++){
        const x=left+(right-left)*i/9;
        const base=bottom-4-i*.96;
        a.push([x,base+Math.sin(i*1.72+time*.69)*3.2+Math.cos(i*.83-time*.48)*1.8]);
        b.push([x,bottom-7+Math.sin(i*1.1-time*.44)*2.1+i*.36]);
      }
      const d=path(a);
      line.setAttribute('d',d);area.setAttribute('d',d+'L'+right+' '+bottom+'H'+left+'Z');
      compare.setAttribute('d',path(b));
      point.setAttribute('cx',a[9][0]);point.setAttribute('cy',a[9][1].toFixed(2));
    }
    if(alpha[1]>.005){
      bars.forEach((bar,i)=>{
        const height=3.8+(i/count)*5+(1+Math.sin(i*1.68+time*.87))*4.2+(1+Math.cos(i*.87-time*.41))*1.5;
        bar.setAttribute('height',height.toFixed(2));bar.setAttribute('y',(bottom-height).toFixed(2));
      });
    }
    if(alpha[2]>.005){
      const values=[.48+.07*Math.sin(time*.49),.30+.055*Math.cos(time*.63)];
      values.push(1-values[0]-values[1]);
      const at=a=>(cx+Math.cos(a)*r).toFixed(2)+' '+(cy+Math.sin(a)*r).toFixed(2);
      let start=-Math.PI*.5;
      values.forEach((value,i)=>{
        const end=start+2*Math.PI*value;
        sectors[i].setAttribute('d','M'+at(start+.055)+' A'+r+' '+r+' 0 '+(end-start-.11>Math.PI?1:0)+' 1 '+at(end-.055));
        summary[i].setAttribute('width',(Math.max(3,(right-left)*.49*(.23+value*1.4))).toFixed(2));
        start=end;
      });
    }
  }
  draw(0);panelPainters.set(panel,draw);
}

// Each display is fitted to a physical face in its own local coordinate system.
// The determinant selects the visible face at every orbit and at steep pitch.
function display(p,tl,tr,bl,width,side,phase){
  const a=p.point(tl),b=p.point(tr),c=p.point(bl);
  const ax=(b[0]-a[0])/width,ay=(b[1]-a[1])/width,bx=(c[0]-a[0])/32,by=(c[1]-a[1])/32;
  if(ax*by-ay*bx<=.001)return;
  const matrix=[ax,ay,bx,by,a[0],a[1]].map(v=>v.toFixed(5)).join(' ');
  const panel=p.element('g',{transform:'matrix('+matrix+')','data-nsud-panel':side,'aria-hidden':'true','pointer-events':'none'});
  svg(panel,'rect',{x:0,y:0,width,height:32,rx:1.6,fill:'#122737',stroke:'#accad2','stroke-width':1.5});
  svg(panel,'rect',{x:1.8,y:1.8,width:width-3.6,height:28.4,rx:.9,fill:'#071e2f',stroke:'#547888','stroke-width':.5});
  svg(panel,'path',{d:'M5 4.3h'+(width-22)+'M5 28.1H'+(width-4),fill:'none',stroke:'#567888','stroke-width':.55});
  svg(panel,'path',{d:'M7 8v19H'+(width-4)+'M8 14H'+(width-5)+'M8 21H'+(width-5),fill:'none',stroke:'#315365','stroke-width':.55});
  if(p.detail===2){
    for(let i=1;i<5;i++){
      const x=8+(width-14)*i/5;
      svg(panel,'path',{d:'M'+x+' 7V27',fill:'none',stroke:'#264757','stroke-width':.32});
    }
  }
  chartPlayer(panel,width,phase);
}

export function mountedNsudPanels(buildings){
  return Array.from(buildings.querySelectorAll('[data-nsud-panel]'),panel=>panelPainters.get(panel)).filter(Boolean);
}

function gallery(p){
  const x0=.075,x1=.75,y0=.105,y1=.602,ya=.205,yb=.502,low=28.6,high=50;
  p.solid(cutPlan(.047,.074,.777,.634,.09),5.6,11.0,M.steel,{strip:'#a5dbdc'});
  p.solid(cutPlan(.085,.108,.738,.596,.08),11.0,low,M.glass,{bands:3,windows:true,fins:4,light:'#a1eced'});
  p.box(x0-.012,y0-.012,x1+.012,y1+.012,low-1.6,low,M.silver);
  const upper=[[x0,ya,high],[x1,ya,high],[x1,yb,high],[x0,yb,high]];
  const lower=[[x0,y0,low],[x1,y0,low],[x1,y1,low],[x0,y1,low]];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    p.face([lower[i],lower[j],upper[j],upper[i]],'@nightRoof','#a1b6c1',.84,true);
  }
  display(p,[x0+.01,yb+.005,high-.48],[x1-.01,yb+.005,high-.48],[x0+.01,y1+.002,low+.75],100,'south',0);
  display(p,[x1-.01,ya-.005,high-.48],[x0+.01,ya-.005,high-.48],[x1-.01,y0-.002,low+.75],100,'north',0);
  display(p,[x1+.002,yb-.008,high-.65],[x1+.002,ya+.008,high-.65],[x1+.002,yb-.008,low+.65],36,'east',1);
  display(p,[x0-.002,ya+.008,high-.65],[x0-.002,yb-.008,high-.65],[x0-.002,ya+.008,low+.65],36,'west',1);
  p.face(upper,'@silverRoof','#c4d2cc',.92);
  const spine=cutPlan(x0+.027,ya+.037,x1-.03,yb-.032,.09);
  p.solid(spine,high,high+1.6,M.midnight,{rim:'#839fac'});
  if(p.detail){
    const panels=[];
    for(let i=0;i<8;i++){
      const x=.14+i*.073;
      panels.push([[x,ya+.054,high+1.68],[x+.032,yb-.052,high+1.68]]);
    }
    p.strokes(panels,'#95c9d3',1.0,.95);
    p.line([[.13,yb-.04,high+1.65],[.70,yb-.04,high+1.65]],'#c0d8c8',.8,.85);
  }
}

function tower(p,top){
  const {x,y}=controlCenter,oval=(u,v)=>ovalPlan(x,y,u,v,8);
  p.solid(oval(.105,.18),5.6,12.4,M.steel,{rim:'#abc0c5'});
  p.solid(oval(.06,.099),12.4,31.7,M.glass,{bands:4,windows:true,fins:2,light:'#ffd0a1'});
  p.solid(oval(.102,.15),30.0,32.4,M.copper,{strip:apricot});
  p.solid(oval(.094,.139),32.4,38.2,M.glass,{bands:1,fins:5,light:'#c1fff4'});
  p.solid(oval(.103,.158),38.2,39.6,M.silver);
  p.line([[x,y,39.5],[x,y,top-3.6]],'#a7c7cf',1.32);
  p.strokes([[[x-.034,y,39.6],[x,y,44.7],[x+.035,y,39.6]]],'#a3bbc5',.9);
  p.line([[x,y,top-3.7],[x,y,top]],apricot,.95);
}

function runway(p){
  const {left:a,right:b,back:c,front:d,axis:v,z}=departureDeck;
  p.solid(cutPlan(a-.006,c-.016,b+.006,d+.01,.09),5.6,z-1.05,M.glass,{bands:2,fins:6,windows:true,light:'#ffc78e'});
  p.solid(cutPlan(a,c,b,d,.055),z-1.05,z,M.steel,{roof:'#384c60',rim:'#9cb4bd'});
  const deck=z+.1;
  p.strokes([[[a+.02,c+.035,deck],[b-.022,c+.035,deck]],[[a+.02,d-.035,deck],[b-.022,d-.035,deck]]],'#eef0dc',1.0);
  const paint=[],lights=[];
  for(let i=0;i<7;i++){
    const x=.19+i*.101;paint.push([[x,v,deck],[x+.053,v,deck]]);
  }
  for(const y of [c+.018,d-.018])for(let i=0;i<7;i++){
    const x=.19+i*.117;lights.push([[x,y,deck],[x+.018,y,deck]]);
  }
  const threshold=.905;
  for(const y of [v-.082,v-.044,v+.044,v+.082])paint.push([[threshold,y,deck],[threshold+.046,y,deck]]);
  p.strokes(paint,'#e3e7d6',1.1);p.neon(lights,apricot,1.3);
  if(p.detail===2){
    p.line([[a+.07,c+.025,deck],[a+.09,v-.052,deck],[a+.17,v,deck]],'#e4b575',1);
    const casings=[];
    for(let i=0;i<9;i++){
      const x=.18+i*.085;casings.push([[x,d+.002,6.6],[x,d+.002,z-1.6]]);
    }
    p.strokes(casings,'#76a3b2',.72);
  }
  p.box(a+.005,c+.019,.153,d-.012,z,21.6,M.indigo,{strip:'#98cfda'});
  p.solid(cutPlan(a-.003,c+.007,.169,d-.002,.09),21.6,22.7,M.alloy,{rim:'#bee4dc'});
}

export function drawNsudComplex(p,top){
  p.pavement(M.midnight);
  p.solid(cutPlan(.031,.052,.969,.948,.085),3.8,5.6,M.zinc,{rim:'#9eb9be'});
  const bridge=()=>p.box(.714,.21,.846,.291,18.3,23.5,M.glass,{bands:1,fins:3,strip:apricot});
  const concourse=()=>p.box(.237,.571,.377,.724,12.7,16.9,M.alloy,{strip:'#8ee1df'});
  p.layer([[.42,.34,()=>gallery(p)],[controlCenter.x,controlCenter.y,()=>tower(p,top)],[.785,.25,bridge],[.306,.642,concourse],[.50,.817,()=>runway(p)]]);
}
