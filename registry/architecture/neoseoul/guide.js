import {buildingProfile,drawBuilding,SDR_LANDMARK_ID,SDR_LANDMARK_HEIGHT,landmarkFootprint} from '../city-buildings.js?v=island1';
import {NSUD_ID} from './nsud-complex.js?v=island1';
import {characterFor} from './characters.js?v=neoseoul1';

const names = {
  station:'Вокзал', factory:'Завод', warehouse:'Склад', district:'Внешний мини-город',
  spire:'Башня СДР', showcase:'Витрина НСУД', beacon:'Маяк ИИ-ассистента', highrise:'Аналитическая высотка',
  watchtower:'Диспетчерская башня', studio:'Проектная мастерская', hall:'Здание личного кабинета', pavilion:'Павильон'
};
export const landmarks = [
  [NSUD_ID,'Витрина НСУД'],
  ['rTouS9m5IaMMF5CkkM4Y-73','Башня СДР'],
  ['rTouS9m5IaMMF5CkkM4Y-110','Вокзал'],
  ['process','Завод'],
  ['warehouse','Склад'],
  ['ern','Город ЕРН'],
  ['aW_HHuF0CIKw40iSz9X1-27','Переписчик']
];

export function cityAppearance(node) {
  if (!node) return null;
  const portrait=characterFor(node);
  if (portrait) return {title:portrait.name, portrait, caption:'Персонаж «Облачного атласа»'};
  const tower=node.id===SDR_LANDMARK_ID;
  const profile=tower?['spire',SDR_LANDMARK_HEIGHT]:buildingProfile(node);
  if (!profile || !names[profile[0]]) return null;
  const captions={spire:'Башня защищённого контура СДР',showcase:'На фасаде сменяются иллюстративные графики. Нажмите на комплекс, чтобы увидеть вылет.',station:'Распространение данных',district:'Внешняя информационная система'};
  return {title:names[profile[0]], caption:captions[profile[0]], profile, footprint:tower?landmarkFootprint(node):node};
}

// Use the very same geometry in the catalogue miniature and on the source sheet.
export function miniature(look) {
  if (look.portrait) {
    const img=document.createElement('img');
    img.src=look.portrait.url; img.alt=''; img.decoding='async'; return img;
  }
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
