import {buildingProfile,drawBuilding,frameBuilding,SDR_LANDMARK_ID} from '../city-buildings.js?v=districts1';
import {districtIds,districtCaptions} from './district-visits.js?v=districts1';
import {NSUD_ID} from './nsud-complex.js?v=island1';
import {ADDRESS_ID,DATA_SWITCH_ID} from './network-models.js?v=modules1';
import {ANALYTICS_ID} from './electronic-brain.js?v=life3';
import {MONITORING_ID} from './monitor-hub.js?v=life3';
import {characterFor,roleIllustration} from './characters.js?v=depth1';

import {MARKET_ACTOR,MARKET_RECORD,HOUSEHOLDS,FAMILY_CELLS,MOBILE_DEVICE,PAPER,CARTOGRAPHY,MATCHING,POPULATION,AGRICULTURAL_POPULATION,APPROVALS,cityFootprint,cityName} from './city-places.js?v=districts1';

export const landmarks = [
  SDR_LANDMARK_ID,CARTOGRAPHY,MATCHING,POPULATION,APPROVALS,MARKET_ACTOR,HOUSEHOLDS,FAMILY_CELLS,'mSq8nM16Zi0HfZogZoU2-1',MOBILE_DEVICE,PAPER,
  AGRICULTURAL_POPULATION,'7UkIgnyMLrrANwNXhlg--1','7UkIgnyMLrrANwNXhlg--8',MARKET_RECORD,ANALYTICS_ID,MONITORING_ID,
  'd18SSjL6e1AbpBjwYEWA-23','HVFeYzdVxzm8WvUPpK7o-1',ADDRESS_ID,DATA_SWITCH_ID,
  NSUD_ID,'rTouS9m5IaMMF5CkkM4Y-110',
  'HVFeYzdVxzm8WvUPpK7o-10','aW_HHuF0CIKw40iSz9X1-27',
  ...Object.values(districtIds).filter(id=>id!==APPROVALS)
];
const captions={
  'navigation-globe':'Над рельефной картой вращается навигационный глобус с координатной сеткой и маршрутами.',
  'address-matching':'Бирюзовые кубики с домиком поступают из адресного фонда, янтарные — из совокупностей. Сканер сопоставляет два кубика, и они выходят связанной парой.',
  'population-sets':'Каждая песчинка изображает единицу наблюдения. При отборе кубики из общего массива попадают в отдельные наборы.',
  'agricultural-population':'Зелёные ряды показывают отдельную генеральную совокупность сельскохозяйственной переписи.',
  ...districtCaptions,
  'respondent-market':'Между прилавками ходят покупатели. Торговцы работают под навесами и гирляндами фонарей.',
  factory:'По конвейеру движутся грузы. Роботы у линии подводят захваты к деталям.',
  'household-estate':'За освещёнными окнами видны семьи в своих квартирах.',
  'family-registry':'В зале проходит церемония, на площади у входа гуляют семьи с детьми.',
  'mobile-tower':'Экран занимает передний фасад. Блок камер виден с обратной стороны.',
  'paper-clipboard':'Под металлическим зажимом лежит стопка анкет. Верхний лист поднимается и переворачивается.',
  'service-centre':'Через витражи видны посетители, сотрудники за стойками и зал ожидания.',
  spire:'На фасаде работают мойщики окон. На верхнем уступе аэротакси забирает пассажиров.',
  'electronic-brain':'Между полушариями пробегают импульсы. Из печатающего устройства выходит бумажная полоска с числом.',
  'observation-hub':'Камеры и щупы ведут осмотр. Из дока к соседним зданиям вылетает катер с двумя исследователями.',
  catalogue:'В ячейках картотеки видны документы и справочники.',
  schedule:'На табло видны сроки работ и отметки выполнения.',
  'address-district':'Кубические кварталы перестраиваются внутри границы реестра.',
  'data-switch':'Световые импульсы проходят от стоек к портам общей шины.',
  showcase:'На фасаде сменяются графики. Нажмите на комплекс, чтобы увидеть вылет.'
};

export function cityAppearance(node) {
  if(!node)return null;
  const portrait=characterFor(node);
  if(portrait&&node.id!==MARKET_ACTOR)return {title:node.label,portrait};
  const frame=frameBuilding(node);
  const profile=frame?.profile||buildingProfile(node);
  if(!profile)return null;
  return {title:cityName(node),caption:captions[profile[0]],profile,footprint:frame?.footprint||cityFootprint(node)};
}

// Use the very same geometry in the catalogue miniature and on the source sheet.
export function miniature(look) {
  if(look.portrait)return roleIllustration(look.portrait);
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),g=document.createElementNS(ns,'g');
  svg.append(g); svg.setAttribute('aria-hidden','true');
  const n=look.footprint, co=.92, si=-Math.sqrt(1-co*co);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  const project=([x,y],z=0)=>{
    const dx=x-n.x,dy=y-n.y, px=dx*co-dy*si, py=(dx*si+dy*co)*.62-z*.79;
    left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
    return [px,py];
  };
  drawBuilding(g,n,look.profile,{project,k:1,si,co,selected:false});
  svg.setAttribute('viewBox',[left-4,top-5,right-left+8,bottom-top+9].join(' '));
  return svg;
}
