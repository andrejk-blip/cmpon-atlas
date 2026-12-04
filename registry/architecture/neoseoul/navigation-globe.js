import {cutPlan,material as M,ovalPlan} from '../neoseoul-geometry.js?v=sky1';

// Outlines from the world map distributed with QGIS (world_map.gpkg).
// Country polygons are dissolved into land, simplified and rounded to 0.1°.
// Distances in the mesh are world units; coordinates below are tenths of degrees.
const shorelines = [
  [-84,47,-168,124,-157,125,-155,126,-155,128,-154,128,-154,128,-168,126,-167,135,-164,132,-162,134,-153,134,-153,135,-153,135,-175,148,-160,180,-171,209,-145,262,-102,293,-93,326,-59,358,-20,351,97,373,111,369,103,337,190,303,217,330,331,310,346,318,362,368,274,367,283,370,262,383,262,400,333,420,383,409,418,418,366,452,393,473,352,465,366,453,339,444,325,454,337,459,336,461,317,473,275,425,290,410,226,405,241,378,225,364,211,379,232,382,211,383,196,418,131,458,124,442,185,401,169,404,161,379,156,401,88,444,32,432,-21,367,-90,370,-92,432,-19,433,-5,450,-47,486,4,495,56,533,98,535,81,561,99,571,82,567,86,571,106,577,98,545,146,536,138,542,212,549,217,576,244,573,235,592,302,599,214,606,215,632,254,650,227,659,173,625,172,607,191,598,162,586,159,561,128,554,107,599,81,581,56,586,71,605,50,610,71,609,77,612,52,611,68,619,52,619,51,622,109,635,95,638,182,695,282,711,280,701,288,709,311,704,286,702,295,697,410,677,386,661,345,665,329,671,324,672,319,672,374,638,364,649,442,659,433,687,465,681,449,674,464,667,486,679,524,683,523,686,534,689,541,690,532,683,597,683,609,699,683,682,692,690,668,696,666,711,716,729,728,727,718,715,736,685,716,667,690,668,721,662,746,688,766,690,771,678,777,675,791,676,776,689,738,692,743,707,730,714,747,728,753,714,769,711,784,709,791,709,791,710,760,719,833,717,821,706,831,701,836,716,805,736,868,730,858,734,872,736,877,739,857,746,870,752,996,758,988,765,1041,777,1139,759,1051,728,1100,740,1128,740,1134,736,1131,734,1135,731,1131,729,1132,727,1134,727,1141,726,1135,735,1244,738,1294,730,1277,724,1310,707,1327,719,1400,715,1391,722,1407,729,1592,708,1608,685,1640,698,1706,687,1705,701,1761,699,1788,694,1799,690,1799,651,1786,646,1769,651,1744,647,1775,648,1796,626,1770,629,1703,599,1636,600,1620,581,1634,562,1567,509,1556,553,1567,577,1657,625,1602,606,1603,619,1570,617,1542,599,1552,592,1432,594,1352,549,1414,533,1402,485,1351,435,1318,433,1275,397,1294,371,1290,350,1265,343,1270,370,1247,381,1256,386,1244,401,1212,387,1223,405,1212,409,1177,391,1191,372,1227,374,1192,350,1219,317,1196,324,1220,309,1208,303,1207,304,1205,304,1204,304,1204,303,1203,303,1201,302,1214,303,1220,293,1165,229,1134,231,1103,203,1096,218,1067,210,1056,189,1090,153,1090,114,1049,86,1050,101,1000,133,992,93,1031,54,1042,13,1013,28,983,82,977,166,969,175,942,160,941,194,906,236,902,218,879,224,803,157,795,92,775,81,735,161,729,223,705,208,689,223,702,226,705,231,664,256,578,256,568,271,537,267,501,302,479,301,508,247,516,259,513,243,541,241,562,262,565,264,566,245,598,222,550,170,439,126,423,174,346,281,350,295,342,277,326,300,397,151,433,125,425,115,446,104,508,120,514,104,479,45,392,-47,406,-155,345,-196,355,-241,325,-260,324,-285,300,-313,257,-340,184,-343,153,-273,117,-175,138,-117,132,-59,124,-60,87,-6,100,2,98,41,59,43,38,66],
  [1794,-842,1799,-899,-1799,-899,-1799,-844,-1683,-846,-1674,-849,-1628,-849,-1585,-852,-1560,-852,-1576,-849,-1556,-848,-1664,-844,-1630,-844,-1743,-828,-1576,-834,-1586,-831,-1525,-825,-1571,-813,-1471,-799,-1565,-787,-1538,-782,-1583,-771,-1455,-775,-1497,-764,-1142,-739,-1132,-744,-1142,-751,-984,-752,-1030,-736,-989,-736,-1029,-733,-1030,-727,-688,-731,-668,-721,-688,-694,-668,-691,-675,-671,-573,-632,-622,-653,-610,-663,-656,-674,-609,-712,-624,-719,-599,-729,-621,-731,-610,-745,-700,-767,-777,-765,-727,-776,-741,-781,-839,-784,-761,-794,-797,-800,-756,-809,-622,-816,-663,-819,-604,-822,-628,-825,-595,-835,-225,-799,-364,-786,-183,-755,-103,-709,273,-710,327,-700,332,-687,389,-702,399,-688,484,-680,537,-658,573,-666,560,-666,562,-674,696,-678,697,-693,672,-703,692,-704,672,-733,732,-699,844,-671,1027,-659,1089,-670,1132,-658,1158,-668,1137,-675,1204,-670,1190,-674,1355,-661,1539,-683,1623,-711,1703,-713,1703,-726,1683,-724,1692,-733,1645,-733,1654,-746,1606,-754,1629,-758,1623,-770,1638,-782,1672,-787,1616,-785,1595,-798,1615,-799,1582,-804,1639,-822,1608,-825],
  [-1302,557,-1322,556,-1353,595,-1351,582,-1367,582,-1395,601,-1477,613,-1484,600,-1520,593,-1494,615,-1584,560,-1633,548,-1574,575,-1568,592,-1589,584,-1622,586,-1619,607,-1641,598,-1654,606,-1636,609,-1662,616,-1608,647,-1662,646,-1681,657,-1602,664,-1668,684,-1565,714,-1351,687,-1360,692,-1294,701,-1320,695,-1335,688,-1332,687,-1329,687,-1280,706,-1101,680,-1072,663,-1079,681,-1064,682,-1056,686,-1083,686,-1062,689,-971,677,-979,685,-959,683,-965,675,-953,670,-965,671,-958,666,-934,686,-966,702,-945,720,-905,683,-880,688,-875,671,-845,690,-856,699,-813,691,-827,684,-815,670,-834,664,-839,669,-841,667,-844,670,-849,671,-852,669,-837,662,-915,659,-869,651,-902,636,-938,642,-906,631,-933,624,-950,591,-932,587,-929,569,-823,551,-810,510,-788,512,-798,547,-765,563,-786,586,-773,596,-775,626,-695,611,-710,601,-682,585,-694,578,-661,583,-655,598,-650,598,-650,603,-648,604,-645,603,-607,550,-574,546,-609,538,-604,533,-580,542,-557,533,-559,519,-599,503,-665,503,-711,484,-697,481,-744,456,-656,493,-642,485,-668,480,-610,453,-655,435,-662,444,-634,454,-672,452,-707,431,-699,417,-739,413,-754,380,-758,396,-763,380,-771,389,-763,371,-764,370,-766,372,-769,373,-773,373,-765,369,-760,369,-755,358,-760,367,-767,363,-763,349,-815,314,-804,252,-828,292,-862,305,-902,304,-894,300,-890,292,-894,289,-951,297,-978,275,-978,221,-959,187,-915,184,-903,210,-868,214,-889,159,-831,150,-839,113,-822,90,-790,96,-768,79,-755,106,-717,125,-716,90,-700,122,-681,105,-618,107,-630,101,-572,55,-543,59,-512,42,-499,12,-527,-16,-508,-9,-496,-27,-473,-6,-449,-14,-448,-33,-400,-28,-352,-56,-349,-83,-389,-127,-410,-220,-487,-254,-487,-285,-541,-347,-579,-345,-582,-324,-586,-343,-567,-369,-583,-385,-624,-388,-623,-409,-651,-408,-636,-428,-676,-460,-658,-479,-690,-500,-696,-516,-690,-516,-684,-523,-684,-524,-713,-539,-725,-534,-718,-535,-711,-529,-714,-527,-726,-531,-722,-532,-726,-533,-724,-535,-732,-532,-715,-526,-729,-525,-730,-531,-735,-530,-725,-518,-747,-502,-737,-497,-746,-480,-732,-480,-757,-468,-737,-465,-726,-445,-737,-373,-716,-335,-701,-214,-703,-184,-759,-146,-812,-60,-797,-26,-809,-10,-770,39,-777,81,-791,91,-809,72,-857,99,-874,134,-1035,183,-1055,200,-1060,229,-1131,312,-1150,320,-1095,232,-1118,245,-1150,277,-1140,285,-1173,331,-1206,346,-1225,375,-1214,380,-1230,380,-1244,403,-1232,462,-1247,484,-1227,471,-1229,494,-1278,512,-1275,516,-1267,516,-1266,517,-1279,517,-1267,520,-1270,528,-1284,523],
  [1531,-311,1500,-375,1464,-391,1449,-379,1416,-384,1381,-341,1377,-351,1368,-353,1379,-336,1378,-325,1360,-350,1337,-321,1311,-315,1160,-348,1132,-262,1142,-263,1136,-226,1211,-195,1261,-139,1297,-152,1306,-124,1328,-121,1318,-113,1320,-111,1366,-119,1354,-149,1405,-176,1426,-107,1463,-190,1532,-259],
  [-496,643,-521,642,-512,650,-526,653,-505,657,-535,660,-500,670,-535,661,-522,668,-540,671,-522,674,-512,671,-503,672,-511,674,-532,673,-538,672,-539,673,-526,678,-507,675,-502,675,-501,675,-510,680,-538,676,-532,680,-526,679,-522,679,-521,680,-533,682,-502,679,-534,683,-502,700,-546,707,-507,703,-505,705,-536,724,-540,714,-559,717,-543,725,-573,741,-562,746,-609,762,-684,761,-714,770,-661,775,-731,782,-658,791,-638,802,-675,803,-613,818,-398,824,-469,830,-434,829,-451,830,-454,832,-213,826,-328,818,-211,819,-239,806,-114,815,-208,806,-158,804,-202,801,-189,792,-220,777,-209,780,-191,777,-209,775,-185,767,-227,767,-193,757,-224,752,-190,745,-277,731,-251,731,-274,728,-219,717,-215,705,-286,721,-254,714,-285,700,-221,701,-325,686,-347,663,-411,651,-405,637,-432,628,-427,607,-442,606,-431,601,-482,608,-516,637],
  [-726,678,-790,707,-858,700,-901,719,-851,738,-867,727,-864,720,-848,713,-852,713,-868,710,-848,709,-846,717,-853,717,-856,719,-860,720,-861,720,-842,720,-857,729,-840,728,-855,731,-815,737,-802,727,-810,719,-752,725,-764,719,-706,711,-715,700,-684,706,-685,704,-698,702,-705,698,-678,703,-700,695,-613,666,-635,649,-655,658,-644,664,-688,662,-647,640,-652,626,-690,638,-661,619,-733,647,-783,647,-735,655,-745,661],
  [-611,823,-781,794,-745,792,-744,791,-789,791,-746,786,-819,777,-777,768,-811,761,-897,766,-866,772,-882,779,-845,773,-835,773,-823,781,-869,787,-823,786,-833,788,-818,788,-815,790,-865,803,-806,796,-832,803,-781,806,-800,806,-767,814,-851,805,-867,806,-824,812,-920,817,-754,826,-774,830,-771,830],
  [1427,-93,1339,-29,1329,-41,1320,-28,1337,-27,1339,-21,1312,-8,1340,-7,1351,-34,1378,-15,1445,-38,1509,-102,1477,-101,1445,-75,1421,-82],
  [1179,11,1147,-42,1103,-30,1089,8,1096,21,1099,17,1114,14,1168,70,1193,53,1170,36,1190,10],
  [-1106,729,-1086,726,-1078,716,-1082,733,-1059,731,-1046,711,-1009,698,-1132,685,-1174,700,-1115,703,-1191,718,-1146,734,-1098,724],
  [448,-253,432,-223,439,-175,480,-148,493,-119,505,-154,471,-249],
  [1060,-30,1046,-59,1023,-40,952,56,1037,3,1045,-28],
  [-38,561,17,528,4,515,14,511,-57,501,-42,512,-30,512,-24,518,-52,517,-27,534,-30,550,-51,548,-48,562,-58,553,-58,578,-30,586,-44,576,-18,575],
  [1354,336,1353,347,1309,343,1361,357,1415,414,1409,357],
  [-1799,651,-1795,690,-1745,663,-1697,661,-1729,657,-1731,642,-1785,664],
  [-544,-807,-459,-778,-430,-797],
  [-226,639,-215,647,-241,649,-217,655,-245,655,-231,664,-211,652,-146,664,-135,651,-182,635],
  [-1153,735,-1228,711,-1259,720,-1238,738,-1248,743],
  [-960,802,-933,814,-849,793,-920,782,-943,790,-904,792],
  [-793,749,-915,746,-931,763,-954,762,-970,767,-811,758],
  [1708,-456,1665,-460,1725,-406,1743,-410],
  [215,788,163,766,139,775,162,774,147,777,171,778,170,779,140,777,136,781,143,780,173,784,107,795],
  [560,752,611,763,690,767,567,732,536,738,570,747],
  [1213,-18,1217,-48,1202,-30,1205,-56,1194,-56,1196,0,1209,14,1252,17,1243,4,1201,2,1207,-14,1234,-7],
  [-1054,757,-1144,747,-1109,752,-1177,753,-1149,765,-1089,755,-1104,764,-1088,769],
  [-536,468,-541,479,-557,469,-547,477,-594,479,-571,510,-559,516,-554,516,-569,495,-535,493,-539,479,-526,475],
  [-703,-722,-723,-716,-754,-718,-698,-712,-722,-691,-705,-688,-684,-722,-705,-727,-732,-724],
  [1750,-414,1738,-393,1749,-371,1745,-370,1727,-344,1747,-369,1786,-377],
  [-61,552,-64,522,-69,521,-69,522,-70,523,-80,518,-84,519,-87,516,-102,516,-88,527,-99,526,-89,532,-101,542],
  [1146,-87,1052,-68,1110,-64],
  [1431,536,1448,486,1441,493,1433,494,1436,464,1421,459,1418,534],
  [-741,203,-819,227,-828,227,-840,219,-849,219,-832,230,-806,232],
  [-965,728,-992,713,-1028,728,-972,738,-985,730],
  [1241,126,1206,138,1206,185,1223,184,1214,153],
  [1458,434,1405,426,1400,414,1417,455,1453,443],
  [514,718,564,732,552,719,576,707],
  [-802,638,-853,631,-872,637,-855,659]
];
const rad=Math.PI/180;
const tau=Math.PI*2;
const landColors=['#85be98','#acc898','#cec69a','#bdd4b6','#dce9d5'];
const seaColors=['#153d60','#1e5772','#2e7991','#4098a2','#66adb2'];
const landBand=lat=>lat<-61||lat>67?4:Math.abs(lat)>51?3:lat>14&&lat<36?2:Math.abs(lat)>26?1:0;
const pointAt=(lon,lat)=>{
  const a=lon*rad,b=lat*rad;
  return [Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b)];
};
function clipCoords(points,axis,value,low) {
  const clipped=[];
  let a=points.at(-1),insideA=low?a[axis]>=value:a[axis]<=value;
  for(const b of points){
    const insideB=low?b[axis]>=value:b[axis]<=value;
    if(insideA!==insideB){
      const t=(value-a[axis])/(b[axis]-a[axis]);
      clipped.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    if(insideB)clipped.push(b);
    a=b;insideA=insideB;
  }
  return clipped;
}
function subdivide(points,step=5){
  const dense=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],n=Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))/step);
    for(let j=0;j<n;j++)dense.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  }
  return [...dense,points.at(-1)];
}
let atlas;
function globeAtlas(){
  if(atlas)return atlas;
  const units=[],lid=new Map();
  function index([lon,lat]){
    const key=Math.round(lon*1000)+','+Math.round(lat*1000);
    if(lid.has(key))return lid.get(key);
    const i=units.length;lid.set(key,i);units.push(pointAt(lon,lat));return i;
  }
  const patches=[],coasts=[],grid=[],parallels=[],water=[];
  for(const values of shorelines){
    const ring=[];
    for(let i=0;i<values.length;i+=2)ring.push([values[i]/10,values[i+1]/10]);
    const lons=ring.map(p=>p[0]),lats=ring.map(p=>p[1]),step=15;
    for(let lon=Math.floor(Math.min(...lons)/step)*step;lon<Math.max(...lons);lon+=step){
      let strip=clipCoords(ring,0,lon,true);
      if(strip.length<3)continue;
      strip=clipCoords(strip,0,lon+step,false);if(strip.length<3)continue;
      for(let lat=Math.floor(Math.min(...lats)/step)*step;lat<Math.max(...lats);lat+=step){
        let tile=clipCoords(strip,1,lat,true);if(tile.length<3)continue;
        tile=clipCoords(tile,1,lat+step,false);if(tile.length<3)continue;
        const ids=tile.map(index);if(new Set(ids).size<3)continue;
        patches.push({ids,band:landBand(lat+step/2)});
      }
    }
    coasts.push(subdivide([...ring,ring[0]],5).map(index));
  }
  for(let lon=-180;lon<180;lon+=15)for(let lat=-90;lat<90;lat+=15){
    const ids=[[lon,lat],[lon+15,lat],[lon+15,lat+15],[lon,lat+15]].map(index);
    water.push({ids,mid:pointAt(lon+7.5,lat+7.5)});
  }
  for(let lon=-180;lon<180;lon+=30){
    grid.push(Array.from({length:37},(_,i)=>index([lon,-90+i*5])));
  }
  for(let lat=-60;lat<=60;lat+=30)parallels.push(Array.from({length:73},(_,i)=>index([-180+i*5,lat])));
  const ports=[[37.6,55.8],[76.9,43.2],[104.2,52.3],[127,37.5]];
  const routes=ports.slice(1).map((b,j)=>{
    const a=pointAt(...ports[j]),c=pointAt(...b);
    const omega=Math.acos(a.reduce((sum,v,i)=>sum+v*c[i],0));
    return Array.from({length:19},(_,i)=>{
      const t=i/18,u=Math.sin((1-t)*omega)/Math.sin(omega),v=Math.sin(t*omega)/Math.sin(omega);
      const n=a.map((w,k)=>w*u+c[k]*v),r=1.026+.084*Math.sin(t*Math.PI);
      const id=units.length;units.push(n.map(w=>w*r));return id;
    });
  });
  const ports3d=ports.map(index);
  atlas={units,water,patches,coasts,grid,parallels,routes,ports3d};return atlas;
}

const riverY=x=>.51-.16*Math.sin(x*5.7+.17)+.067*Math.sin(x*12-.54);
function ground(x,y){
  const relief=(cx,cy,rx,ry,h)=>h*Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
  const inland=Math.min(1,Math.max(0,(Math.abs(y-riverY(x))-.024)/.23));
  return 7.9+inland*(1.15+relief(.22,.15,.14,.24,7.8)+relief(.37,.13,.09,.19,4.2)
    +relief(.79,.76,.14,.22,6.4)+relief(.88,.9,.085,.13,4.4));
}
const landTable=['#6ca99d','#83b6a4','#9ac2a3','#bac4a0','#d3cba4','#ded7bc'];
const mapFloor=([x,y])=>[x,y,ground(x,y)+.20];
function sampleRoute(stops,steps=6){
  const pts=[];
  for(let i=1;i<stops.length;i++)for(let j=0;j<steps;j++){
    const t=j/steps;
    pts.push(stops[i-1].map((u,k)=>u+(stops[i][k]-u)*t));
  }
  return [...pts,stops.at(-1)];
}
const mainRoad=[[.055,.79],[.186,.662],[.29,.70],[.417,.57],[.575,.61],[.674,.40],[.805,.33],[.951,.15]];
const northRoad=[[.056,.25],[.152,.40],[.272,.406],[.417,.57],[.489,.78],[.651,.86],[.824,.82],[.951,.66]];
const mapScale=[[.038,.052],[.962,.052],[.962,.948],[.038,.948]];
function terrain(p){
  p.pavement();
  p.solid(cutPlan(.018,.021,.982,.979,.08),3.7,7.5,M.midnight,{strip:'#70d5d4'});
  p.line([...mapScale,mapScale[0]].map(([x,y])=>[x,y,7.66]),'#d5d4b1',1.0);
  const nx=p.detail===2?18:p.detail===1?13:9,ny=p.detail===2?10:p.detail===1?8:6;
  const pts=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{
    const x=.044+.912*i/nx,y=.062+.876*j/ny;
    return [x,y,ground(x,y)];
  }));
  const banks=[
    [p.co<0,pts[0]],[p.co>=0,pts[ny]],
    [p.si<0,pts.map(row=>row[0])],[p.si>=0,pts.map(row=>row[nx])]
  ];
  for(const [visible,edge] of banks){
    if(!visible&&!p.orbitMesh)continue;
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],b=edge[i];
      p.face([[a[0],a[1],7.52],[b[0],b[1],7.52],b,a],'#708b78');
    }
    p.line(edge,'#bcc6a5',.61);
  }
  const cells=[],isolines=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const q=[pts[j][i],pts[j][i+1],pts[j+1][i+1],pts[j+1][i]];
    const mean=q.reduce((sum,v)=>sum+v[2],0)/4;
    const fill=landTable[Math.min(5,Math.max(0,Math.floor((mean-8.5)/1.52)))];
    cells.push([q[0][0],q[0][1],()=>p.face(q,fill,p.orbitMesh?null:fill,.62)]);
    if(p.detail)for(let z=9.6;z<17;z+=1.55){
      const cross=[];
      for(let s=0;s<4;s++){
        const a=q[s],b=q[(s+1)%4];
        if((a[2]<z)===(b[2]<z))continue;
        const t=(z-a[2])/(b[2]-a[2]);
        cross.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z+.09]);
      }
      if(cross.length>=2)isolines.push(cross.slice(0,2));
    }
  }
  p.layer(cells);
  p.strokes(isolines,'#5b8f82',.64,.85);
  const stream=Array.from({length:33},(_,i)=>{
    const x=.044+i*.912/32;return [x,riverY(x)];
  });
  const shore=side=>stream.map(([x,y])=>[x,y+side*(.028+.013*Math.sin(7*x)),8.02]);
  const l=shore(-1),r=shore(1);
  for(let i=1;i<l.length;i++)p.face([l[i-1],l[i],r[i],r[i-1]],i%6<3?'#3e94ab':'#438fa6');
  p.strokes([l,r],'#509b9d',.56);
  if(p.detail)p.line(stream.map(([x,y])=>[x,y,8.06]),'#90dadd',.67,.88);
  for(const [j,stops] of [northRoad,mainRoad].entries()){
    const road=sampleRoute(stops).map(mapFloor);
    p.line(road,'#635d57',Math.min(5,p.pen+1.9*p.k));
    p.line(road,j?'#f8cb7c':'#f3d9ae',Math.min(3.3,p.pen+.95*p.k));
  }
  // An embankment carries the main road across the water. Railings cast
  // a narrow shadow on the blue channel underneath it.
  const span=[[.577,.605],[.612,.530]];
  const rails=[-.007,.007].map(d=>span.map(([x,y])=>[x+d,y,9.12]));
  p.face([rails[0][0],rails[0][1],rails[1][1],rails[1][0]],'#e7c797','#8d8977',.50);
  p.strokes(rails.map(rail=>rail.map(([x,y,z])=>[x,y,z+.48])),'#d9d9b7',.65);
  if(p.detail){
    const blocks=[];
    for(const [cx,cy,rows,cols] of [[.125,.75,2,4],[.74,.22,2,4],[.48,.89,1,4]]){
      for(let j=0;j<rows;j++){
        const y=cy+j*.065;
        p.line(sampleRoute([[cx-.035,y-.023],[cx+cols*.029,y-.023]],4).map(mapFloor),'#e9dfbc',.70);
        for(let i=0;i<cols;i++){
          const x=cx+i*.034,z=ground(x,y),h=.8+(i*3+j)%4*.36;
          blocks.push([x,y,()=>p.box(x,y,x+.016,y+.028,z+.1,z+h,M.ceramic,{roof:(i+j)%3?'#eef0d3':'#bd9d81'})]);
        }
      }
    }
    p.layer(blocks);
  }
  if(p.detail){
    const x=.886,y=.538,arms=[[0,-.093],[.030,0],[0,.077],[-.030,0]],at=(u,v)=>[u,v,ground(u,v)+.22];
    for(let i=0;i<4;i++){
      const [u,v]=arms[i],tip=at(x+u,y+v),hub=at(x,y);
      const l=at(x-v*.10,y+u*.36),r=at(x+v*.10,y-u*.36);
      p.face([hub,l,tip],i===0?'#d97155':'#5c7975');
      p.face([hub,tip,r],i===0?'#f5b081':'#f8e4ba');
    }
    const marks=[];
    for(let i=0;i<=36;i++){
      const x=.074+.852*i/36;
      marks.push([[x,.947,7.72],[x,.947+(i%6===0?.025:.014),7.72]]);
    }
    p.strokes(marks,'#d7cba4',.63);
  }
  return sampleRoute(mainRoad,8).map(([x,y])=>[x,y,ground(x,y)+.48]);
}
const globeYaw=ms=>rad*(62+(ms%216000)/600);
function basis(p,n,r,center){
  const [u,v,z]=center,o=p.point(center);
  const ax=p.point([u+r/n.w,v,z]),ay=p.point([u,v+r/n.h,z]),az=p.point([u,v,z+r]);
  const a=[ax[0]-o[0],ay[0]-o[0],az[0]-o[0]],b=[ax[1]-o[1],ay[1]-o[1],az[1]-o[1]];
  const d=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const len=Math.hypot(...d)||1;
  return {o,a,b,d:d.map(q=>q/len),radius:Math.hypot(...a)};
}
function globeWorld(n,r,center,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return ([x,y,z],scale=1)=>[center[0]+(x*c-y*s)*r*scale/n.w,center[1]+(x*s+y*c)*r*scale/n.h,center[2]+z*r*scale];
}
function drawMeshGlobe(p,n,r,center,g,ms){
  const angle=globeYaw(ms),world=globeWorld(n,r,center,angle),c=Math.cos(angle),s=Math.sin(angle);
  const sphere=g.units.map(q=>world(q)),land=g.units.map(q=>world(q,1.016));
  for(const {ids,mid:[x,y,z]} of g.water){
    const glow=Math.max(0,Math.min(4,Math.floor(2.4+1.65*(z*.81-(x*c-y*s)*.56+(x*s+y*c)*.15))));
    p.face(ids.map(i=>sphere[i]),seaColors[glow]);
  }
  for(const patch of g.patches)p.face(patch.ids.map(i=>land[i]),landColors[patch.band]);
  const elevated=g.units.map(q=>world(q,1.028));
  p.strokes([...g.grid,...g.parallels].map(ids=>ids.map(i=>elevated[i])),'#73aba9',.65);
  p.strokes(g.routes.map(ids=>ids.map(i=>sphere[i])),'#ffb96a',1.22);
  for(const i of g.ports3d)p.line([world(g.units[i],1.02),world(g.units[i],1.13)],'#ffd18a',1.05);
}
const svgNS='http://www.w3.org/2000/svg';
let globeSerial=0;
function oceanFill(p,shade=false){
  const id='nav-ocean-'+(++globeSerial);
  const defs=p.element('defs',{}),fill=document.createElementNS(svgNS,'radialGradient');
  for(const [k,v] of Object.entries({id,cx:'.32',cy:'.27',r:'.78'}))fill.setAttribute(k,v);
  const stops=shade?[['0%','#fff4d2',.13],['47%','#fff4d2',0],['73%','#0c3447',.035],['100%','#092e42',.50]]:
    [['0%','#64b9c3',1],['43%','#327d98',1],['78%','#235977',1],['100%','#112e56',1]];
  for(const [offset,color,opacity] of stops){
    const stop=document.createElementNS(svgNS,'stop');
    stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);stop.setAttribute('stop-opacity',opacity);
    fill.append(stop);
  }
  defs.append(fill);
  return 'url(#'+id+')';
}
const xy=(x,y)=>x.toFixed(2)+','+y.toFixed(2);
function drawSvgGlobe(p,n,r,center,g,ms,updates){
  const {o,a,b,d,radius}=basis(p,n,r,center);
  p.element('circle',{cx:o[0],cy:o[1],r:radius,fill:oceanFill(p),stroke:'#a4f6e5','stroke-width':Math.max(.7,p.pen*1.29)});
  const makePath=attrs=>p.element('path',{'pointer-events':'none',...attrs});
  const continents=landColors.map(fill=>makePath({fill,stroke:fill,'stroke-width':.35,'stroke-linejoin':'round'}));
  p.element('circle',{cx:o[0],cy:o[1],r:radius,fill:oceanFill(p,true),'pointer-events':'none'});
  const shoreline=makePath({fill:'none',stroke:'#c8ead0','stroke-width':p.detail===2?.82:.55,opacity:'.85'});
  const grid=makePath({fill:'none',stroke:'#84d1cb','stroke-width':p.detail===2?.71:.55,opacity:'.63'});
  const ridge=makePath({fill:'none',stroke:'#714c42','stroke-width':2.8,opacity:'.78','stroke-linecap':'round'});
  const arc=makePath({fill:'none',stroke:'#ffd582','stroke-width':1.58,'stroke-linecap':'round'});
  const pins=makePath({fill:'#f07c61',stroke:'#ffde9a','stroke-width':.76,'fill-rule':'evenodd'});
  const dot=p.element('circle',{r:Math.max(.75,Math.min(3,radius*.037)),fill:'#fff1ce',stroke:'#fa9464','stroke-width':.86});
  const count=g.units.length,screen=new Float32Array(count*3);
  const pathCoord=idx=>xy(screen[idx*3],screen[idx*3+1]);
  function horizon(idA,idB){
    const u=idA*3,v=idB*3,t=screen[u+2]/(screen[u+2]-screen[v+2]);
    return xy(screen[u]+(screen[v]-screen[u])*t,screen[u+1]+(screen[v+1]-screen[u+1])*t);
  }
  function visiblePath(ids,close){
    let prev=close?ids.at(-1):ids[0],inA=screen[prev*3+2]>=0;
    let path='',started=false;
    for(const id of ids){
      const inB=screen[id*3+2]>=0;
      if(inB!==inA){
        path+=(started?'L':'M')+horizon(prev,id);
        started=close||inB;
      }
      if(inB){path+=(started?'L':'M')+pathCoord(id);started=true;}
      prev=id;inA=inB;
    }
    return path&&close?path+'Z':path;
  }
  let previous=-Infinity;
  function paint(time){
    if(time>=previous&&time-previous<95)return;
    previous=time;
    const alpha=globeYaw(time),c=Math.cos(alpha),s=Math.sin(alpha);
    const ax=a[0]*c+a[1]*s,ay=a[1]*c-a[0]*s,bx=b[0]*c+b[1]*s,by=b[1]*c-b[0]*s;
    const dx=d[0]*c+d[1]*s,dy=d[1]*c-d[0]*s;
    for(let i=0;i<count;i++){
      const [x,y,z]=g.units[i],idx=i*3;
      screen[idx]=o[0]+ax*x+ay*y+a[2]*z;screen[idx+1]=o[1]+bx*x+by*y+b[2]*z;
      screen[idx+2]=dx*x+dy*y+d[2]*z;
    }
    const colored=landColors.map(()=>[]);
    for(const patch of g.patches)colored[patch.band].push(visiblePath(patch.ids,true));
    for(let i=0;i<continents.length;i++)continents[i].setAttribute('d',colored[i].join(''));
    shoreline.setAttribute('d',p.detail?g.coasts.map(ids=>visiblePath(ids,false)).join(''):'');
    grid.setAttribute('d',[...g.grid,...g.parallels].map(ids=>visiblePath(ids,false)).join(''));
    const network=g.routes.map(ids=>visiblePath(ids,false)).join('');
    arc.setAttribute('d',network);ridge.setAttribute('d',network);
    const markerSize=Math.max(1.05,Math.min(5.5,radius*.084));
    const markers=[];
    for(const i of g.ports3d){
      const idx=i*3;if(screen[idx+2]<.02)continue;
      const x=screen[idx],y=screen[idx+1],w=markerSize,cy=y-w*1.55;
      markers.push('M'+xy(x,y)+'Q'+xy(x-w*1.18,cy+w*.16)+' '+xy(x-w*.70,cy-w*.40)+
        'Q'+xy(x,cy-w*1.30)+' '+xy(x+w*.70,cy-w*.40)+'Q'+xy(x+w*1.18,cy+w*.16)+' '+xy(x,y)+'Z');
    }
    pins.setAttribute('d',markers.join(''));
    const progress=(time%11500)/11500*g.routes.length,path=g.routes[Math.floor(progress)],at=(progress%1)*(path.length-1);
    const li=path[Math.floor(at)]*3,ri=path[Math.min(Math.floor(at)+1,path.length-1)]*3,t=at%1;
    dot.setAttribute('visibility',screen[li+2]*(1-t)+screen[ri+2]*t>=0?'visible':'hidden');
    dot.setAttribute('cx',screen[li]+(screen[ri]-screen[li])*t);dot.setAttribute('cy',screen[li+1]+(screen[ri+1]-screen[li+1])*t);
  }
  paint(ms);updates.push(paint);
}
function dock(p,n,center,r){
  const [x,y,z]=center,gx=r/n.w,gy=r/n.h;
  const outer=ovalPlan(x,y,gx*.81,gy*.61,24),inner=ovalPlan(x,y,gx*.53,gy*.37,24);
  p.solid(outer,9.12,10.05,M.steel,{rim:'#b1d5cd'});
  p.line([...outer,outer[0]].map(v=>[...v,10.19]),'#91eadd',1.0);
  p.solid(inner,10.06,10.81,M.midnight,{rim:'#82c5ca'});
  if(p.detail){
    const tics=[];
    for(let i=0;i<24;i++){
      const a=i*tau/24;
      tics.push([[x+Math.sin(a)*gx*.73,y+Math.cos(a)*gy*.54,10.12],
        [x+Math.sin(a)*gx*.65,y+Math.cos(a)*gy*.49,10.12]]);
    }
    p.strokes(tics,'#cfbe93',.68);
  }
  for(const s of [-1,1]){
    const foot=x+s*gx*.64,tip=x+s*gx*1.10;
    const support=[[foot,y-.048,9.42],[foot+s*.021,y-.048,9.42],[tip,y-.048,z-r*.45],[tip-.022*s,y-.048,z-r*.44]];
    p.face(support,'#4e7580','#96b5ae',.65);
    p.face(support.map(([u,v,h])=>[u,v+.061,h]),'#83a4a4','#bbd1bb',.57);
    p.line([[foot+s*.019,y+.014,9.66],[tip-.005*s,y+.014,z-r*.46]],'#eecc8f',.78);
  }
}
function gimbal(p,n,center,r){
  const [x,y,z]=center;
  const pts=Array.from({length:73},(_,i)=>{
    const a=i*tau/72,c=Math.cos(a),s=Math.sin(a);
    const dx=.855*c-.17*s,dy=.518*c+.28*s,dz=.946*s;
    return [x+dx*r*1.113/n.w,y+dy*r*1.113/n.h,z+dz*r*1.113];
  });
  const a=basis(p,n,r,center);
  // A fixed brass meridian runs behind the oceans before re-emerging at
  // the near limb. Splitting it preserves proper occlusion at every pitch.
  const back=[],front=[];
  for(let i=1;i<pts.length;i++){
    const A=pts[i-1],B=pts[i],dx=((A[0]+B[0])*.5-x)*n.w/r,dy=((A[1]+B[1])*.5-y)*n.h/r,dz=((A[2]+B[2])*.5-z)/r;
    const part=dx*a.d[0]+dy*a.d[1]+dz*a.d[2]>=0?front:back;
    if(part.length&&part.at(-1).at(-1)===A)part.at(-1).push(B);else part.push([A,B]);
  }
  const draw=segments=>{
    p.strokes(segments,'#5e675f',Math.min(3.1,p.pen+1.25*p.k));
    p.strokes(segments,'#e8c78b',Math.min(1.7,.65+p.k*.55));
  };
  return [()=>draw(back),()=>draw(front)];
}
function terrainMarker(p,point,color,large=false){
  const [x,y]=point,z=ground(x,y)+.12,h=large?6.6:4.7;
  const q=(dx,dz)=>[x+dx,y,z+dz];
  p.line([q(0,0),q(0,h*.53)],'#755946',.9);
  p.face([q(0,.35),q(-.016,h*.71),q(-.014,h*.91),q(0,h),q(.014,h*.91),q(.016,h*.71)],color,'#f8e7ae',.64);
  p.circle(q(0,h*.77),Math.max(.4,Math.min(1.65,p.k*.48)),'#485958');
}
export function drawNavigationGlobe(p,top,n){
  const road=terrain(p);
  for(const [i,pt] of [mainRoad[1],northRoad[1],mainRoad[6],northRoad[6]].entries()){
    terrainMarker(p,pt,i===2?'#ed815e':'#d99b59',i===2);
  }
  const r=Math.min(top*.36,n.w*.23,n.h*.397),center=[.525,.50,top-r*1.13-1.2];
  const g=globeAtlas(),ms=p.elapsedMs||0,updates=[];
  dock(p,n,center,r);
  const [farRing,nearRing]=gimbal(p,n,center,r);
  farRing();
  if(p.orbitMesh)drawMeshGlobe(p,n,r,center,g,ms);
  else drawSvgGlobe(p,n,r,center,g,ms,updates);
  nearRing();
  if(!p.orbitMesh&&p.detail){
    const path=road.map(q=>p.point(q)),dot=p.element('circle',{fill:'#ffe7a7',stroke:'#c07951','stroke-width':.62,r:Math.max(.8,Math.min(2.4,p.k*.72))});
    updates.push(time=>{
      const t=(time%11500)/11500*(path.length-1),i=Math.floor(t),a=path[i],b=path[Math.min(i+1,path.length-1)];
      dot.setAttribute('cx',a[0]+(b[0]-a[0])*(t-i));dot.setAttribute('cy',a[1]+(b[1]-a[1])*(t-i));
    });
  }
  if(updates.length){
    const tick=t=>updates.forEach(update=>update(t));
    if(p.animate)p.animate(tick);else tick(ms);
  }
}
