import {districtNames} from './district-visits.js?v=districts1';

const districtOptions=keys=>keys.map(key=>[key,districtNames[key]]);
const groups=[
  ['Город',[
    ['pedestrians','Пешеходы'],['cargo','Доставка кубиков'],['repair','Ремонт оборудования'],
    ['spire-facade','Фасад башни СДР'],...districtOptions(['approval-court','assistant-android'])
  ]],
  ['Кадровая биржа',[['personnel-quarter','Весь кадровый квартал'],...districtOptions(['personnel-exchange','candidate-archive','training-academy','device-depot'])]],
  ['Внешние источники',districtOptions(['city-vault','address-quarter','vital-records','migration-office','pension-gardens','clinical-exchange','agro-exchange'])],
  ['Контуры',[
    ['secure','КПП защищённого контура'],['gateway','Шлюз с обезличиванием'],
    ['channel','Защищённый канал'],['open','Открытый контур СДР']
  ]],
  ['Под островом',[
    ['island-section','Остров в разрезе'],['undercity','Спуститься под остров'],
    ['inner-halls','Внутренние залы'],['utility-junction','Узел коммуникаций']
  ]]
];

export function mountCityVisits(host,visit){
  const picker=document.createElement('select');
  picker.className='city-visits';picker.setAttribute('aria-label','Жизнь города');
  const prompt=new Option('Жизнь города','',true,true);prompt.disabled=true;picker.add(prompt);
  for(const [title,entries] of groups){
    const group=document.createElement('optgroup');group.label=title;
    for(const [id,label] of entries)group.append(new Option(label,id));
    picker.append(group);
  }
  picker.addEventListener('change',()=>{
    const choice=picker.value;
    picker.selectedIndex=0;
    visit(choice);
  });
  host.append(picker);
  return picker;
}
