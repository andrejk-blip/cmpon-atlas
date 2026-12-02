// Pure projection of the same model used by both interactive views.
const base='https://cmpon-atlas.layero.dev/registry/';
const esc=v=>String(v??'').replace(/[&<>"'\n\r]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;','\n':'&#xa;','\r':''})[c]);
const attrs=items=>Object.entries(items).filter(([,v])=>v!==undefined&&v!==null&&v!=='').map(([k,v])=>k+'="'+esc(v)+'"').join(' ');
const geom=(x,y,w,h)=>'<mxGeometry '+attrs({x,y,width:w,height:h,as:'geometry'})+'/>';
const labelStyle='text;html=0;align=left;verticalAlign=middle;whiteSpace=wrap;spacing=0;strokeColor=none;fillColor=none;fontFamily=Arial;';
const cardStyle='rounded=1;arcSize=10;whiteSpace=wrap;html=0;fontFamily=Arial;spacing=8;';
const flowColor={data:'#18776f',service:'#5279a9',relation:'#885798'};
const flowKind={data:'Основной поток',service:'Технический поток',relation:'Смысловая связь'};
function box(id,label,x,y,w,h,style,meta={}){
  return '<object '+attrs({id,label,...meta})+'><mxCell '+attrs({vertex:1,parent:'1',style})+'>'+geom(x,y,w,h)+'</mxCell></object>';
}
function note(id,label,x,y,w,h,size=13,bold=false,color='#48606e'){
  return box(id,label,x,y,w,h,labelStyle+'fontSize='+size+';fontStyle='+(bold?1:0)+';fontColor='+color+';');
}
function edge(id,from,to,e,sty=''){
  const col=flowColor[e.type],dash=e.type==='service'?'dashed=1;dashPattern=7 4;':e.type==='relation'?'dashed=1;dashPattern=1 4;':'';
  const style='edgeStyle=orthogonalEdgeStyle;rounded=1;html=0;jettySize=16;exitX=1;exitY=0.5;entryX=0;entryY=0.5;endArrow=block;endFill=1;strokeWidth=1.6;strokeColor='+col+';'+(e.bidirectional?'startArrow=block;startFill=1;':'')+dash+sty;
  return '<object '+attrs({id,label:'',flowId:e.id,sourceNode:e.source,targetNode:e.target,payload:e.label,relation:flowKind[e.type],drawioSourceCell:e.sourceCell,dtClause:e.requirement})+'><mxCell '+attrs({edge:1,parent:'1',source:from,target:to,style})+'><mxGeometry relative="1" as="geometry"/></mxCell></object>';
}
function sheet(id,name,w,h,cells){
  return '<diagram '+attrs({id,name})+'><mxGraphModel '+attrs({grid:1,gridSize:10,guides:1,tooltips:1,connect:1,arrows:1,fold:1,page:1,pageScale:1,pageWidth:w,pageHeight:h,background:'#ffffff'})+'><root><mxCell id="0"/><mxCell id="1" parent="0"/>'+cells.join('\n')+'</root></mxGraphModel></diagram>';
}
function nodeMeta(n){
  return {componentId:n.id,groupId:n.group,componentType:n.kind,scope:n.zone,description:n.description,dtClauses:n.requirements.join(', '),drawioSourceCells:n.sourceCells.join(', '),
    link:base+'architecture.html#'+new URLSearchParams({view:'plan',node:n.id}),
    matrix:n.module?'https://andrejk-blip.github.io/Role-and-Permission-Matrix/#map?component='+encodeURIComponent(n.module):undefined};
}
function title(cells,label,sub){
  cells.push(note('page-title',label,32,20,1100,52,30,true,'#122c3a'),note('page-subtitle',sub,34,73,1250,35,15));
}
function countForm(n,forms){
  const k=n%100,t=n%10;
  return n+' '+forms[k>=11&&k<=14?2:t===1?0:t>=2&&t<=4?1:2];
}
function directory(model){
  const cells=[];title(cells,'Компонентная архитектура ЦМПОН в ГИС ЦАП','Рабочая модель по исходному листу от 11.11.2026. Каждый блок открывает лист соответствующей функциональной области.');
  const tallest=Math.max(...model.groups.map(g=>model.nodes.filter(n=>n.group===g.id).length)),rowH=Math.max(254,102+20*tallest);
  model.groups.forEach((g,i)=>{
    const x=32+(i%3)*400,y=137+Math.floor(i/3)*rowH,nodes=model.nodes.filter(n=>n.group===g.id);
    cells.push(box('g-'+g.id,g.title,x,y,374,50,cardStyle+'fontSize=19;fontStyle=1;fillColor='+g.color+';strokeColor=#7a929f;fontColor=#17333d;', {link:'data:page/id,area-'+g.id,groupId:g.id}),
      box('list-'+g.id,nodes.map(n=>n.short).join('\n'),x,y+56,374,rowH-75,cardStyle+'align=left;verticalAlign=middle;fontSize=14;fillColor=#f4f8fa;strokeColor=#c2d0d5;', {link:'data:page/id,area-'+g.id}));
  });
  const bottom=146+Math.ceil(model.groups.length/3)*rowH;
  cells.push(box('routes','Сквозные маршруты',32,bottom,374,48,cardStyle+'fontSize=17;fontStyle=1;fillColor=#1a4552;strokeColor=#1a4552;fontColor=#ffffff;',{link:'data:page/id,routes'}),
    note('info',countForm(model.nodes.length,['узел','узла','узлов'])+' · '+countForm(model.edges.length,['связь','связи','связей'])+'. Номера пунктов ДТ, ссылки на СУТ и идентификаторы источника указаны в свойствах объектов.',430,bottom-3,765,58,14));
  return sheet('overview','Обзор',1235,bottom+86,cells);
}
function areaSheet(model,area,byId){
  const cells=[];title(cells,area.title,area.description);
  cells.push(note('col-1','Откуда поступают данные',34,105,326,32,16,true),note('col-2','Компонент и его функции',474,105,380,32,16,true),note('col-3','Куда передаются данные',962,105,350,32,16,true));
  let y=156;
  for(const n of model.nodes.filter(node=>node.group===area.id)){
    const incoming=model.edges.filter(e=>e.target===n.id),outgoing=model.edges.filter(e=>e.source===n.id);
    const lane=78,sectionHeight=Math.max(160,Math.max(incoming.length,outgoing.length)*lane+18),mid=y+sectionHeight/2,id='node-'+n.id;
    cells.push(box('strip-'+n.id,'',20,y-5,1310,sectionHeight,cardStyle+'fillColor=#f7fafb;strokeColor=#d4dfe2;connectable=0;'));
    cells.push(box(id,n.short+(n.zone?'\n'+n.zone:''),460,mid-66,396,54,cardStyle+'fillColor=#183946;strokeColor=#416570;fontColor=#ffffff;fontStyle=1;fontSize=17;',nodeMeta(n)),
      box('desc-'+n.id,n.description+(n.requirements.length?'\nДТ 2.7 · '+n.requirements.join(', '):''),460,mid-6,396,74,cardStyle+'fillColor=#ffffff;strokeColor=#c8d6dc;align=left;fontSize=12;',nodeMeta(n)));
    for(const [side,list] of [['in',incoming],['out',outgoing]]){
      const start=mid-(list.length*lane)/2+7;
      list.forEach((e,j)=>{
        const isIn=side==='in',neighbor=byId.get(isIn?e.source:e.target),x=isIn?35:963,yy=start+j*lane,rid=n.id+'-'+side+'-'+e.id;
        cells.push(box(rid,neighbor.short+'\n'+e.label,x,yy,350,61,cardStyle+'fontSize=13;fillColor=#ffffff;strokeColor='+flowColor[e.type]+';', {...nodeMeta(neighbor),flowId:e.id,payload:e.label}));
        cells.push(edge('wire-'+rid,isIn?rid:id,isIn?id:rid,e));
      });
    }
    y+=sectionHeight+18;
  }
  cells.push(note('legend','Сплошная линия — основной поток. Штриховая — технический. Точечная — смысловая связь. Два наконечника обозначают двусторонний обмен.',32,y,1270,42));
  return sheet('area-'+area.id,area.title,1355,y+70,cells);
}
function routeSheet(model,byId){
  const cells=[];title(cells,'Сквозные маршруты','Направление движения по компонентам основного листа. Под каждым переходом указан состав потока.');
  let y=135;const width=1290;
  for(const route of model.routes){
    cells.push(note('name-'+route.id,route.name,32,y,1100,44,21,true,'#1b4754'));y+=64;
    const cols=3,rowH=164;
    route.steps.forEach((id,i)=>{
      const row=Math.floor(i/cols),col=row%2?cols-1-i%cols:i%cols,n=byId.get(id),x=38+col*424,yy=y+row*rowH;
      const rid=route.id+'-'+i;cells.push(box(rid,(i+1)+'. '+n.short,x,yy,315,53,cardStyle+'fontSize=15;fontStyle=1;fillColor=#e8f4f2;strokeColor=#358478;',nodeMeta(n)));
      if(i+1<route.steps.length){
        const next=route.steps[i+1],e=model.edges.find(e=>(e.source===id&&e.target===next)||(e.bidirectional&&e.target===id&&e.source===next));
        if(e){
          cells.push(note('meta-'+rid,e.label,x+3,yy+58,308,46,13));
          let style='endArrow=block;startArrow=none;';
          if(i%cols===cols-1)style+='exitX=0.5;exitY=1;entryX=0.5;entryY=0;';
          else if(row%2)style+='exitX=0;exitY=0.5;entryX=1;entryY=0.5;';
          cells.push(edge('step-'+rid,rid,route.id+'-'+(i+1),{...e,bidirectional:false},style));
        }
      }
    });
    y+=Math.ceil(route.steps.length/cols)*rowH+8;
  }
  return sheet('routes','Сквозные маршруты',width,y+28,cells);
}
export function modelToDrawio(model) {
  const byId=new Map(model.nodes.map(n=>[n.id,n]));
  const pages=[directory(model),...model.groups.map(g=>areaSheet(model,g,byId)),routeSheet(model,byId)];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<mxfile '+attrs({host:'app.diagrams.net',type:'device',pages:pages.length})+'>\n'+pages.join('\n')+'\n</mxfile>\n';
}
