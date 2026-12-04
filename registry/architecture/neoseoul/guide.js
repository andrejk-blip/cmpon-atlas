import {buildingProfile,drawBuilding,frameBuilding,SDR_LANDMARK_ID} from '../city-buildings.js?v=modules1';
import {NSUD_ID} from './nsud-complex.js?v=island1';
import {ADDRESS_ID,DATA_SWITCH_ID} from './network-models.js?v=modules1';
import {characterFor,roleIllustration} from './characters.js?v=roles2';

export const landmarks = [
  'd18SSjL6e1AbpBjwYEWA-23','HVFeYzdVxzm8WvUPpK7o-1',ADDRESS_ID,DATA_SWITCH_ID,
  NSUD_ID,SDR_LANDMARK_ID,'rTouS9m5IaMMF5CkkM4Y-110','mSq8nM16Zi0HfZogZoU2-1',
  'HVFeYzdVxzm8WvUPpK7o-10','rTouS9m5IaMMF5CkkM4Y-92','aW_HHuF0CIKw40iSz9X1-27'
];
const captions={
  catalogue:'В ячейках картотеки видны документы и справочники.',
  schedule:'На табло видны сроки работ и отметки выполнения.',
  'address-district':'Кубические кварталы перестраиваются внутри границы реестра.',
  'data-switch':'Световые импульсы проходят от стоек к портам общей шины.',
  showcase:'На фасаде сменяются графики. Нажмите на комплекс, чтобы увидеть вылет.'
};

export function cityAppearance(node) {
  if(!node)return null;
  const portrait=characterFor(node);
  if(portrait)return {title:node.label,portrait};
  const frame=frameBuilding(node);
  const profile=frame?.profile||buildingProfile(node);
  if(!profile)return null;
  return {title:node.label,caption:captions[profile[0]],profile,footprint:frame?.footprint||node};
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
