export function currentProfiles(data){
  if(!data.roles||!data.components||!data.cases||!data.requirements)throw Error('matrix');
  const modules=Object.fromEntries(Object.entries(data.components).map(([id,c])=>[id,c.name]));
  const roles=Object.entries(data.roles).map(([id,r])=>({id,title:r.name,level:r.kind,source:r.source,
    uid:data.requirements[r.source]?.uid||null,operations:Object.fromEntries(r.links)}));
  const cases=Object.entries(data.cases).map(([id,c])=>({id,name:c.name,stage:c.stage,actor:c.actor,participants:c.participants,components:c.components}));
  if(!roles.length||roles.some(r=>!r.title||!r.level)||cases.some(c=>!Array.isArray(c.participants)||!Array.isArray(c.components)))throw Error('matrix');
  return {modules,roles,cases};
}
export function scenarioList(data,module,role=null){
  return module?data.cases.filter(c=>c.components.includes(module)&&(!role||c.actor===role.id||c.participants.includes(role.id))):[];
}
export const matrixURL=new URL('../matrix/',import.meta.url).href;
export function matrixPage(page='',params={}){
  const search=new URLSearchParams(Object.entries(params).filter(([,value])=>value));
  return matrixDestination(page ? '#'+page+(search.size?'?'+search:'') : '');
}
export function matrixDestination(fragment){
  const destination=new URL(matrixURL);
  destination.searchParams.set('from','architecture');
  if(location.hash)destination.searchParams.set('arch',location.hash);
  if(fragment?.startsWith('#'))destination.hash=fragment;
  return destination.href;
}
