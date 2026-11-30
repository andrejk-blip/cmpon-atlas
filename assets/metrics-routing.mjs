import { ROUTES } from './metrics-catalog.mjs?v=20261130a';
const known=new Set(ROUTES.map(r=>r.id));
// Only fixed route names cross the collection boundary. URL parameters never do.
export function pageRoute({pathname='',hash='',activeTab='',legacyView='',atlasScope='',atlasView=''}={}){
 const file=pathname.split('/').at(-1),path=hash.replace(/^#/,'').split('?')[0];
 const registryPath=pathname.replace(/^\/cmpon-atlas(?=\/)/,'');
 if(['/registry/resources.html','/resources','/resources.html'].includes(registryPath))return 'registry-resources';
 if(['/registry','/registry/','/registry/index.html','/registry.html'].includes(registryPath)){
  const screen=path.split('/')[0];
  if(screen==='req'||screen==='old')return 'registry-card';
  const routes={registry:'registry-list',integrations:'registry-integrations',porting:'registry-porting',questions:'registry-questions'};
  return Object.hasOwn(routes,screen)?routes[screen]:'registry-map';
 }
 if(file==='atlas.html'){
  if(['cmpon','all'].includes(atlasScope)&&known.has(`${atlasScope}-${atlasView}`))return `${atlasScope}-${atlasView}`;
  const bits=path.split('/'),scope=['all','other'].includes(bits[0])?'all':'cmpon';
  const view=['cmpon','all','other'].includes(bits[0])?bits[1]:bits[0];
  return known.has(`${scope}-${view}`)?`${scope}-${view}`:`${scope}-map`;
 }
 if(file==='academy.html')return known.has(`academy-${activeTab}`)?`academy-${activeTab}`:'academy-home';
 if(file==='play.html'||(['','index.html'].includes(file)&&/^(arcade|tournament)(\/|$)/.test(path)))return path.startsWith('tournament')?'game-tournament':'game';
 if(file==='atlas-legacy.html')return known.has(legacyView)?legacyView:'map';
 return null; // The root redirects to the atlas; do not count an intermediate page.
}
