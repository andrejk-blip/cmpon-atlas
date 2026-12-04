const visits=[
  ['pedestrians','Пешеходы'],
  ['cargo','Доставка кубиков'],
  ['repair','Ремонт оборудования'],
  ['spire-facade','Фасад башни СДР'],
  ['secure','КПП защищённого контура'],
  ['gateway','Шлюз с обезличиванием'],
  ['channel','Защищённый канал'],
  ['open','Открытый контур СДР'],
  ['island-section','Остров в разрезе'],
  ['undercity','Спуститься под остров'],
  ['inner-halls','Внутренние залы'],
  ['utility-junction','Узел коммуникаций']
];

export function mountCityVisits(host,visit){
  const picker=document.createElement('select');
  picker.className='city-visits';
  picker.setAttribute('aria-label','Жизнь города');
  const prompt=new Option('Жизнь города','',true,true);
  prompt.disabled=true;
  picker.add(prompt);
  for(const [id,title] of visits)picker.add(new Option(title,id));
  picker.addEventListener('change',()=>{
    const choice=picker.value;
    picker.selectedIndex=0;
    visit(choice);
  });
  host.append(picker);
  return picker;
}
