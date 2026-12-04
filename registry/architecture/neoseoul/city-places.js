// Display names and footprints belong to the city. Source coordinates and role bindings stay authoritative.
import {districtIds,districtKindsById,districtCaptions,districtStreetViews} from './district-visits.js?v=districts1';

export const MARKET_ACTOR='aW_HHuF0CIKw40iSz9X1-2';
export const MARKET_RECORD='rTouS9m5IaMMF5CkkM4Y-75';
export const HOUSEHOLDS='rTouS9m5IaMMF5CkkM4Y-122';
export const FAMILY_CELLS='MjGOwNdFPr1vsU2m5obp-8';
export const MOBILE_DEVICE='d18SSjL6e1AbpBjwYEWA-21';
export const PAPER='d18SSjL6e1AbpBjwYEWA-20';

export const CARTOGRAPHY='lQNlCDyUNvxN0_5wOm4k-1';
export const MATCHING='MjGOwNdFPr1vsU2m5obp-4';
export const POPULATION='MjGOwNdFPr1vsU2m5obp-13';
export const AGRICULTURAL_POPULATION='TZLa1VwMtRhD4TXfVJar-137';
export const APPROVALS=districtIds['approval-court'];

const places=new Map([
  [CARTOGRAPHY,['navigation-globe',54,'Модуль картографической основы']],
  [MATCHING,['address-matching',32,'Модуль сопоставления адресов']],
  [POPULATION,['population-sets',42,'Генеральная и выборочные совокупности']],
  [AGRICULTURAL_POPULATION,['agricultural-population',30,'Генеральная совокупность ВСХП']],
  [APPROVALS,['approval-court',52,'ОЮЗД']],
  [MARKET_ACTOR,['respondent-market',29,'Респондент']],
  [MARKET_RECORD,['respondent-market',29,'Респондент (запись СДР)']],
  [HOUSEHOLDS,['household-estate',50,'Реестр домохозяйств (Д/Х)']],
  [FAMILY_CELLS,['family-registry',43,'Реестр семейных ячеек (С/Я)']],
  [MOBILE_DEVICE,['mobile-tower',98,'Мобильное устройство']],
  [PAPER,['paper-clipboard',48,'Бумага']]
]);

export function cityName(n){return places.get(n?.id)?.[2]||n?.label||'';}

export function neighborhoodProfile(n){
  const place=places.get(n.id);
  if(place)return place;
  if(n.kind!=='node'&&n.kind!=='document'&&n.kind!=='store')return;
  const title=(n.label||'').trim();
  if(['respondent','interviewer','epgu'].includes(n.model)||/^(?:ЛК\s|Личны(?:й кабинет|е кабинеты)(?:\s|$))/i.test(title))return ['service-centre',26];
  if(/^(?:(?:пред)?обработка(?:\s|$)|(?:компонент|сервис|модуль|контур)\s+(?:пред)?обработк[аи](?:\s|$)|СДР\s*\(обработка\))/i.test(title))
    return ['factory',({gate:46,intake:53})[n.model]||56];
  if(/^(?:моб\.\s*устройство|мобильн(?:ое устройство|ые устройства))(?:\s|$)/i.test(title))return ['mobile-tower',98];
  if(/^бумага$/i.test(title))return ['paper-clipboard',48];
}
const appearances={
  'navigation-globe':'глобус навигация карта картоснова рельеф',
  'address-matching':'сопоставление сравнение кубиков адресный фонд совокупности',
  'population-sets':'ГС выборка базовый массив ТВМН песчинки кубики',
  'agricultural-population':'ГС ВСХП генеральная совокупность сельскохозяйственной переписи',
  'approval-court':'суд согласование депеши документы электронная подпись',
  'respondent-market':'рынок базар торговые ряды',
  'household-estate':'жилой микрорайон квартиры семьи',
  'family-registry':'ЗАГС дворец бракосочетания свадьба',
  'factory':'завод конвейер роботы',
  'service-centre':'МФЦ центр обслуживания',
  'mobile-tower':'башня смартфон айфон iPhone',
  'paper-clipboard':'планшет листы анкета'
};
export function appearanceTerms(n){
  if(!n||n.caption)return '';
  const kind=neighborhoodProfile(n)?.[0]||(n.model==='ocr'?'factory':'');
  const district=districtKindsById.get(n.id);
  return district?[districtStreetViews[district].label,districtCaptions[district],appearances[kind]].filter(Boolean).join(' '):(appearances[kind]||'');
}

export function cityFootprint(n){
  if(n.id===CARTOGRAPHY){
    // Use the free strip between the survey register and the north edge of the open district.
    return {...n,x:n.x-11,y:n.y-10,w:120,h:47};
  }
  if(n.id!==MARKET_ACTOR)return n;
  // Expand around the actor's original anchor, in the free strip above the access channels.
  const w=Math.max(110,n.w),h=Math.max(72,n.h);
  return {...n,x:n.x+(n.w-w)/2,y:n.y+(n.h-h)/2,w,h};
}

// A close-up moves the camera to the working part of each building.
export const streetViews={
  'navigation-globe':{label:'К навигационному глобусу',u:.52,v:.50,z:21,angle:-.36,pitch:.59,width:135,height:80},
  'address-matching':{label:'К столу сопоставления',u:.53,v:.54,z:13,angle:-.23,pitch:.78,width:77,height:49},
  'population-sets':{label:'Посмотреть отбор кубиков',u:.56,v:.51,z:14,angle:-.26,pitch:.90,width:95,height:66},
  'agricultural-population':{label:'Рассмотреть совокупность ВСХП',u:.52,v:.51,z:12,angle:-.19,pitch:.81,width:83,height:47},
  ...districtStreetViews,
  'respondent-market':{label:'К торговым рядам',u:.50,v:.58,z:9,angle:-.38,pitch:.68,width:82,height:57},
  'factory':{label:'К конвейеру',u:.51,v:.73,z:10,angle:-.19,pitch:.71,width:73,height:47},
  'household-estate':{label:'К окнам квартир',u:.48,v:.73,z:22,angle:-.27,pitch:.48,width:62,height:52},
  'family-registry':{label:'К церемонии',u:.52,v:.67,z:12,angle:-.22,pitch:.60,width:65,height:47},
  'service-centre':{label:'В зал обслуживания',u:.53,v:.64,z:12,angle:-.23,pitch:.51,width:70,height:48},
  'mobile-tower':{label:'К фасаду-экрану',u:.50,v:.54,z:54,angle:-.32,pitch:.37,width:84,height:104},
  'paper-clipboard':{label:'К листам анкеты',u:.50,v:.51,z:18,angle:-.28,pitch:.96,width:78,height:74}
};
