// Display offsets affect the November city only. The source rectangles and names stay authoritative.
const tz='TZLa1VwMtRhD4TXfVJar-';
const places=[
  ['rTouS9m5IaMMF5CkkM4Y-92','city-vault',64,-9,-6],
  ['mYZQaiVq5WH_if2QpDTy-1','clinical-exchange',25,8,-1],
  [tz+'113','agro-exchange',24,-13,2],
  [tz+'48','pension-gardens',23,12,9],
  [tz+'49','vital-records',28,-14,17],
  [tz+'50','migration-office',27,13,26],
  [tz+'51','address-quarter',26,-12,36]
];
const byId=new Map(places.map(row=>[row[0],row]));
export const externalKinds=new Set(places.map(row=>row[1]));
export const externalIds=Object.fromEntries(places.map(row=>[row[1],row[0]]));
export function externalProfile(n){
  const row=byId.get(n?.id);
  if(row)return [row[1],row[2]];
}
export function externalFootprint(n){
  const row=byId.get(n?.id);
  return row?{...n,x:n.x+row[3],y:n.y+row[4]}:n;
}
export const externalStreetViews={
  'city-vault':{label:'К хранилищу ЕРН',u:.52,v:.67,z:23,angle:-.38,pitch:.50,width:134,height:94},
  'clinical-exchange':{label:'В диагностический павильон',u:.52,v:.55,z:12,angle:-.28,pitch:.60,width:128,height:70},
  'agro-exchange':{label:'К аграрной бирже',u:.50,v:.50,z:10,angle:-.28,pitch:.64,width:135,height:70},
  'pension-gardens':{label:'В сквер СФР',u:.50,v:.60,z:9,angle:-.26,pitch:.57,width:128,height:67},
  'vital-records':{label:'К книгам записи актов',u:.55,v:.58,z:11,angle:-.25,pitch:.60,width:128,height:69},
  'migration-office':{label:'В дежурный зал МВД',u:.50,v:.55,z:10,angle:-.20,pitch:.51,width:127,height:66},
  'address-quarter':{label:'На улицу адресного квартала',u:.50,v:.54,z:10,angle:-.36,pitch:.64,width:132,height:78}
};
