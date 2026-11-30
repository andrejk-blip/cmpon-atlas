import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {webcrypto} from 'node:crypto';
const source=fs.readFileSync(new URL('../assets/atlas-metrics-v0.2.0.js',import.meta.url),'utf8');
function fakeStorage(data={}){const m=new Map(Object.entries(data));return{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),map:m};}
function fixture(overrides={}){
 let time=100000;const handlers={},network=[],intervals=[];const local=fakeStorage(overrides.stored||{}),session=fakeStorage();
 const target={navigator:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1',language:'ru-RU',...overrides.navigator},innerWidth:390,location:{origin:'https://andrejk-blip.github.io',href:'https://andrejk-blip.github.io/cmpon-atlas/?email=private#secret'},document:{referrer:'https://t.me/private-person?text=secret',visibilityState:'visible',addEventListener:(k,fn)=>{handlers[k]=fn;},removeEventListener:()=>{}},crypto:webcrypto,localStorage:local,sessionStorage:session,URL,AbortController,Promise,Date:class extends Date{static now(){return time;}},fetch:(url,options)=>{network.push({url,options,payload:JSON.parse(options.body)});return Promise.resolve({ok:true});},setInterval:fn=>{intervals.push(fn);return intervals.length;},clearInterval:()=>{},addEventListener:(k,fn)=>{handlers[k]=fn;},removeEventListener:()=>{}};
 vm.createContext(target);vm.runInContext(source,target);const api=target.AtlasMetrics.init({site:'cmpon-atlas',endpoint:'https://test.supabase.co/functions/v1/cmpon-metrics/collect',routes:['map','arcade'],events:['page_view','engagement','game_launch'],route:'map'});
 return{api,target,network,local,session,handlers,advance:async ms=>{time+=ms;for(const fn of intervals)fn();await Promise.resolve();},settle:async()=>{await Promise.resolve();await Promise.resolve();}};
}
test('No storage session or traffic before choice; opt-in strips URL, referrer text, raw UA and personal fields',async()=>{const f=fixture();await f.advance(5000);assert.equal(f.network.length,0);assert.equal(f.session.map.size,0);f.api.consent('allow');await f.settle();assert.equal(f.network.length,1);const{payload:p,options:o}=f.network[0];assert.equal(p.source,'telegram');assert.equal(p.browser,'Safari');assert.equal(p.language,'ru');assert.equal(p.device,'phone');const raw=JSON.stringify(p);for(const value of ['private-person','secret','email','Mozilla','href','userAgent'])assert.ok(!raw.includes(value));assert.equal(o.credentials,'omit');assert.equal(o.referrerPolicy,'no-referrer');assert.equal(f.api.event('name@example.com'),false);f.api.destroy();});
test('DNT/GPC override stored consent and never produce session identifiers',async()=>{for(const navigator of [{doNotTrack:'1'},{globalPrivacyControl:true},{webdriver:true}]){const f=fixture({navigator,stored:{'cmpon.metrics.consent.cmpon-atlas':'allow'}});f.api.consent('allow');await f.advance(10000);assert.equal(f.network.length,0);assert.equal(f.session.map.size,0);assert.equal(f.api.status().blocked,true);f.api.destroy();}});
test('Route dedupe, manual events, session expiry and consent revocation',async()=>{const f=fixture();f.api.consent('allow');await f.settle();const first=f.network[0].payload.session;f.api.page('map');f.api.page('arcade');f.api.page('arcade');f.api.event('game_launch');await f.settle();assert.equal(f.network.filter(x=>x.payload.event==='page_view').length,2);assert.equal(f.api.page('query?name=someone'),false);await f.advance(31*60*1000);f.handlers.pointerdown();await f.settle();assert.notEqual(f.network.at(-1).payload.session,first);const count=f.network.length;f.api.consent('deny');assert.equal(f.session.map.size,0);f.api.page('map');f.api.event('game_launch');await f.advance(1000);assert.equal(f.network.length,count);f.api.destroy();});
test('Dynamic privacy signal stops collection and clears stored session',async()=>{const f=fixture();f.api.consent('allow');await f.settle();f.target.navigator.globalPrivacyControl=true;await f.advance(1000);assert.equal(f.session.map.size,0);assert.equal(f.api.status().enabled,false);f.api.destroy();});
test('Active duration is bounded and hidden tabs do not accrue active time',async()=>{const f=fixture();f.api.consent('allow');await f.settle();for(let i=0;i<30;i++)await f.advance(1000);assert.equal(f.network.at(-1).payload.event,'engagement');assert.equal(f.network.at(-1).payload.seconds,30);f.target.document.visibilityState='hidden';f.handlers.visibilitychange();const before=f.network.length;for(let i=0;i<30;i++)await f.advance(1000);assert.equal(f.network.length,before);f.api.destroy();});
import {pageRoute} from '../assets/metrics-routing.mjs';
test('Metadata classifies Android tablets, iPad desktop mode and mobile Edge',async()=>{
 for(const [navigator,device,browser,os] of [
  [{userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel Tablet) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36'},'tablet','Chrome','Android'],
  [{userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',maxTouchPoints:5},'tablet','Safari','iOS'],
  [{userAgent:'Mozilla/5.0 (iPhone) AppleWebKit Safari EdgiOS/130.0.0'},'phone','Edge','iOS']]){
  const f=fixture({navigator,stored:{'cmpon.metrics.consent.cmpon-atlas':'allow'}});await f.settle();const p=f.network[0].payload;assert.deepEqual([p.device,p.browser,p.os],[device,browser,os]);f.api.destroy();
 }
});
test('Stored refusal stays refused across page visits',async()=>{const f=fixture({stored:{'cmpon.metrics.consent.cmpon-atlas':'deny'}});f.api.page('arcade');f.api.event('game_launch');await f.settle();assert.equal(f.network.length,0);assert.equal(f.session.map.size,0);f.api.destroy();});
test('Fixed routes cover each surface and discard search text, IDs and URL parameters',()=>{
 const route=(file,hash,rest={})=>pageRoute({pathname:'/cmpon-atlas/'+file,hash,...rest});
 assert.equal(route('atlas.html','#all/map?q=Иван&direction=private'),'all-map');assert.equal(route('atlas.html','#cmpon/requirements?q=secret'),'cmpon-requirements');
 assert.equal(route('atlas.html','#other/stats'),'all-stats');assert.equal(route('atlas.html','#all/glossary'),'all-map');assert.equal(route('atlas.html','#cmpon/reverse'),'cmpon-reverse');
 assert.equal(route('academy.html','',{activeTab:'exam'}),'academy-exam');assert.equal(route('play.html',''),'game');assert.equal(route('index.html','#tournament/abc'),'game-tournament');
 assert.equal(route('index.html','#requirements'),null);assert.equal(route('',''),null);assert.equal(route('atlas-legacy.html','',{legacyView:'reviews'}),'reviews');
});
test('In-page accessibility anchors retain the displayed atlas page',()=>{assert.equal(pageRoute({pathname:'/cmpon-atlas/atlas.html',hash:'#content',atlasScope:'all',atlasView:'requirements'}),'all-requirements');});

test('Registry mirrors count only fixed screens and discard requirement identifiers and search values',()=>{
 for(const pathname of ['/cmpon-atlas/registry/','/cmpon-atlas/registry/index.html','/registry/','/registry','/registry.html']){
  for(const [hash,expected] of [['','map'],['#map','map'],['#registry','list'],['#req/private','card'],['#old/5.7/1.1','card'],['#porting','porting'],['#questions/name','questions'],['#integrations/filter?q=secret','integrations']]){
   assert.equal(pageRoute({pathname,hash}),'registry-'+expected);
  }
 }
 for(const pathname of ['/cmpon-atlas/registry/resources.html','/registry/resources.html','/resources','/resources.html']){
  assert.equal(pageRoute({pathname}),'registry-resources');
 }
});
