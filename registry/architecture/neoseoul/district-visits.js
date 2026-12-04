import {externalIds,externalStreetViews} from './external-places.js?v=districts1';

export const districtIds={
  'personnel-exchange':'PB3Rh_WVXNg74qPb1PyF-20',
  'candidate-archive':'KN3z0h4ec5h9agDNKDWo-7',
  'training-academy':'KN3z0h4ec5h9agDNKDWo-8',
  'device-depot':'Wd6GogHLh0ohzcB92d3v-2',
  'approval-court':'TZLa1VwMtRhD4TXfVJar-71',
  'assistant-android':'aaBTQh9b62-51BmfhF7l-3',
  ...externalIds
};
export const districtNames={
  'personnel-exchange':'Управление временным персоналом','candidate-archive':'Реестр кандидатов',
  'training-academy':'Реестр сотрудников','device-depot':'Реестр устройств',
  'approval-court':'ОЮЗД','assistant-android':'Ассистент','city-vault':'ЕРН',
  'address-quarter':'ФИАС (ГАР)','vital-records':'ЕДН (ЗАГС)','migration-office':'МН (МВД)',
  'pension-gardens':'СФР','clinical-exchange':'ЕГИСЗ','agro-exchange':'Минсельхоз России'
};
export const districtStreetViews={
  'personnel-exchange':{label:'На кадровую биржу',u:.50,v:.55,z:10,angle:-.18,pitch:.72,width:168,height:65},
  'candidate-archive':{label:'К картотеке кандидатов',u:.48,v:.63,z:11,angle:-.18,pitch:.65,width:87,height:45},
  'training-academy':{label:'В учебные классы',u:.52,v:.57,z:13,angle:-.30,pitch:.70,width:89,height:50},
  'device-depot':{label:'К роботам на складе',u:.53,v:.55,z:9,angle:-.27,pitch:.45,width:74,height:42},
  'approval-court':{label:'К залу согласования',u:.50,v:.62,z:14,angle:-.30,pitch:.68,width:106,height:72},
  'assistant-android':{label:'К экранам ассистента',u:.50,v:.56,z:50,angle:-.26,pitch:.39,width:102,height:81},
  ...externalStreetViews
};
export const districtCaptions={
  'personnel-exchange':'Сотрудники координируют набор и распределение временного персонала.',
  'candidate-archive':'За стойкой подбора сверяют карточки кандидатов и заносят их в картотеку.',
  'training-academy':'Сотрудники проходят обучение в классах и переходят между занятиями.',
  'device-depot':'Роботы снимают планшеты с полок, подключают к зарядным станциям и возвращают в ячейки.',
  'approval-court':'Курьеры доставляют депеши в экспедицию. В зале рассматривают документы и отмечают согласование.',
  'assistant-android':'Синий андроид управляет информационными экранами терминала.',
  'city-vault':'Многоярусное городское хранилище Единого регистра населения.',
  'address-quarter':'Дома адресного квартала отмечены адресами и номерами.',
  'vital-records':'В павильоне ЗАГС регистрируют события естественного движения населения.',
  'migration-office':'Сотрудники полиции перемещаются между постами в дежурном зале.',
  'pension-gardens':'Пожилые посетители идут через сквер к приёмной Социального фонда.',
  'clinical-exchange':'Диагностический павильон обозначает источник сведений здравоохранения.',
  'agro-exchange':'Аграрный павильон обозначает источник сведений Минсельхоза.'
};
export const districtKindsById=new Map(Object.entries(districtIds).map(([kind,id])=>[id,kind]));
