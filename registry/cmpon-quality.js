// Formal screening of DT wording and its document coordinates only.
(() => {
  const criteria = [
    ['atomicity','Атомарность'], ['consistency','Непротиворечивость'],
    ['feasibility','Исполнимость'], ['traceability','Трассируемость до источника'],
    ['verifiability','Проверяемость']
  ].map(([id,label]) => ({id,label}));
  const statuses = {clear:'Признак подтверждён', screened:'Проверено по формальным признакам',
    review:'Проверить', issue:'Выявлен дефект', unknown:'Недостаточно данных'};
  const result = (status,reason) => ({status,reason});

  function evaluate(sections) {
    const rows = sections.flatMap(section => section.entries.filter(e => e.first.code).map(e => ({section,entry:e})));
    const codes = new Set(rows.map(r => r.entry.first.code));
    const repeats = new Map();
    const key = t => t.toLocaleLowerCase('ru').replace(/\s+/g,' ').trim();
    for (const {entry:{first}} of rows) {
      if (!first.text) continue;
      const phrase = key(first.text);
      if (!repeats.has(phrase)) repeats.set(phrase,[]);
      repeats.get(phrase).push(first.code);
    }
    const items = {};
    for (const {section,entry} of rows) {
      const b = entry.first;
      const out = items[b.code] = {};
      out.traceability = result('clear','ДТ 2.7, раздел ' + section.number + ', ФТ-' + b.code +
        ', абзац Word ' + b.paragraph + (b.part > 1 ? ', часть ' + b.part : '') + '. Позиция определена по чистовому DOCX.');
      if (!b.text) {
        for (const {id} of criteria) if (id !== 'traceability') out[id] = result('unknown','У номера нет собственной формулировки в ДТ 2.7.');
        continue;
      }
      const t = b.text;
      const context = [t,...entry.rest.flatMap(x => x.rows ? x.rows.flat() : [x.text || ''])].join(' ');
      const obligations = (t.match(/(?:^|[^а-яё])долж(?:ен|на|ны|но)(?=[^а-яё]|$)/giu) || []).length;
      const coordinated = /[а-яё]{3,}ть\s+(?:и|или)\s+[а-яё]{3,}ть(?=[^а-яё]|$)/iu.exec(t);
      if (obligations > 1) out.atomicity = result('review','В формулировке несколько предписаний со словом «должен» или его формами. Проверьте, можно ли принимать их отдельно.');
      else if (coordinated) out.atomicity = result('review','Формулировка объединяет действия «' + coordinated[0] + '». Проверьте, нужен ли каждому действию отдельный результат.');
      else if (obligations === 1) out.atomicity = result('screened','В тексте одно явное предписание со словом «должен» или его формами. Самостоятельность перечисленных действий требует содержательной проверки.');
      else out.atomicity = result('unknown','Число самостоятельных предписаний требуется определить по смыслу.');
      const refs = [...new Set(Array.from(context.matchAll(/ФТ[-‑–](\d+(?:\.\d+)*)/gu), m => m[1]))];
      const missing = refs.filter(v => !codes.has(v));
      const same = repeats.get(key(t)).filter(v => v !== b.code);
      if (missing.length) out.consistency = result('review','Внутренняя ссылка ведёт на отсутствующий номер ДТ: ' + missing.join(', ') + '.');
      else if (same.length) out.consistency = result('review','Такой же текст есть у ' + same.map(v=>'ФТ-'+v).join(', ') + '. Сверьте области действия этих пунктов.');
      else if (refs.length) out.consistency = result('screened','Внутренние ссылки разрешаются: ' + refs.map(v=>'ФТ-'+v).join(', ') + '. Смысловая совместимость требует экспертной сверки.');
      else out.consistency = result('unknown','Для вывода о противоречиях требуется сопоставление условий и области действия с другими пунктами.');
      const dependency = /ЕСИА|ЕПГУ|СМЭВ|ФГИС ЕГРН|Росреестр[а-яё]*|внешн[а-яё]* (?:систем|источник|сервис)[а-яё]*/iu.exec(context);
      out.feasibility = dependency ? result('review','Упомянута зависимость «' + dependency[0] + '». Для оценки нужны подтверждённые условия взаимодействия.')
        : result('unknown','Для оценки исполнимости нужны данные об условиях реализации, ресурсах или испытаниях.');
      const evidence = /(?:протокол[а-яё]*|отч[её]т[а-яё]*|уведомлени[а-яё]*|журнал[а-яё]*|маршрутн[а-яё]+ лист[а-яё]*|выходн[а-яё]+ файл[а-яё]*|квитанци[а-яё]*)/iu.exec(context);
      out.verifiability = evidence ? result('screened','В тексте пункта или его пояснениях указан наблюдаемый объект «' + evidence[0] + '». Условия приёмки следует сверить отдельно.')
        : result('unknown','Автоматическая проверка не выделила явный проверочный артефакт. Способ проверки определяет аналитик.');
    }
    return {criteria,statuses,items};
  }
  window.CmponQuality = {evaluate};
})();
