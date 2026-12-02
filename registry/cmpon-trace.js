(() => {
  const labels = {
    exact: 'Совпадает формулировка',
    source: 'Ссылка на ДТ, текст отличается',
    fragment: 'Совпадает часть текста',
    candidate: 'Похожий текст, нужна сверка',
    none: 'Связь не установлена',
    empty: 'Номер без формулировки'
  };
  const byId = id => document.getElementById(id);
  const textKey = s => s.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[‑–—]/g,'-').replace(/\s+/g,' ').trim();
  function el(tag,text,cls) {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function link(text,href) {
    const a=el('a',text); a.href=href; return a;
  }
  let doc, index, pending, rows, page = 0;
  const pageSize = 15;
  function setup(data) {
    doc = data;
    for (const s of doc.sections) byId('trace-section').add(new Option(s.number + ' ' + s.title,s.number));
    for (const [key,label] of Object.entries(labels)) byId('trace-status').add(new Option(label,key));
    for (const id of ['trace-search','trace-section','trace-status']) {
      byId(id).addEventListener(id === 'trace-search' ? 'input' : 'change',() => {
        if (!rows) return;
        if (location.hash !== '#trace') history.replaceState(null,'','#trace');
        page = 0; render();
      });
    }
  }

  function prepare(data) {
    if (data.sourceSha256 !== doc.sourceSha256) throw Error('edition');
    const list = [];
    for (const section of doc.sections) {
      let current;
      for (const block of section.blocks) {
        if (block.kind === 'heading') current = null;
        if (block.kind !== 'requirement') {
          if (current) current.notes.push(block);
          continue;
        }
        const pairs = data.links[block.code].map(([uid,kind]) => ({...data.targets[uid],uid,kind}));
        const kind = !block.text ? 'empty' : pairs[0]?.kind || 'none';
        current = {section,block,pairs,kind,notes:[],search:textKey([block.code,block.text,section.title,
          ...pairs.map(p => p.code + ' ' + p.text)].join(' '))};
        list.push(current);
      }
    }
    return list;
  }

  function details(title, notes) {
    const box = el('details',undefined,'trace-context');
    box.append(el('summary',title));
    for (const n of notes) {
      if (n.rows) {
        const table = el('table');
        n.rows.forEach((r,i) => {
          const row = table.insertRow();
          for (const value of r) row.append(el(i ? 'td' : 'th',value));
        });
        box.append(table);
      } else box.append(el('p',n.text));
    }
    return box;
  }

  function compare(row) {
    const article = el('article',undefined,'trace-pair');
    const dt = el('div',undefined,'trace-original');
    const head = el('h3');
    head.append(link('ДТ 2.7 · ФТ-' + row.block.code,'#ft-' + row.block.code));
    dt.append(head,el('small','Раздел ' + row.section.number + ' · ' + row.section.title + ' · абз. ' + row.block.paragraph),
      el('p',row.block.text || 'В исходном документе у этого номера нет собственной формулировки.'));
    if (row.notes.length) dt.append(details('Пояснения ДТ',row.notes));
    const dest = el('div',undefined,'trace-targets');
    if (!row.pairs.length) dest.append(el('strong',labels[row.kind]),el('p',row.kind === 'empty'
      ? 'Сравнение возможно для пунктов, содержащих текст.'
      : 'В нумерованных требованиях ФТТ 5.9 связь для этого пункта пока не установлена.'));
    for (const p of row.pairs) {
      const node = el('section');
      const h = el('h4'); h.append(link(p.code,'./#req/' + encodeURIComponent(p.uid)));
      node.append(h,el('span',labels[p.kind],'trace-kind ' + p.kind),el('p',p.text));
      if (p.kind === 'source') node.append(el('small','В источниках этой карточки ФТТ указан абзац ' + row.block.paragraph + ' чистовой редакции ДТ 2.7.'));
      if (p.kind === 'fragment') node.append(el('small','В обоих документах дословно совпадает как минимум одно содержательное предложение. Проверьте остальные условия.'));
      if (p.kind === 'candidate') node.append(el('small','Предложено по сходству слов и фраз. Полнота учёта требует проверки.'));
      if (p.context?.length) node.append(details('Контекст ФТТ',p.context.map(text => ({text}))));
      dest.append(node);
    }
    article.append(dt,dest);
    return article;
  }

  function render() {
    const query = textKey(byId('trace-search').value);
    const section = byId('trace-section').value;
    const status = byId('trace-status').value;
    const code = /^(фтт|фт)\s*[- ]?\s*(\d+(?:\.\d+)*)$/iu.exec(query);
    const filtered = rows.filter(r => {
      if (section && r.section.number !== section) return false;
      if (status && r.kind !== status && !r.pairs.some(p => p.kind === status)) return false;
      if (code) return code[1] === 'фт' ? r.block.code === code[2] : r.pairs.some(p => textKey(p.code) === 'фтт-' + code[2]);
      return !query || query.split(' ').every(token => r.search.includes(token));
    });
    byId('trace-count').textContent = 'Пунктов ДТ в выборке: ' + filtered.length + ' из ' + rows.length;
    const output = byId('trace-rows');
    const slice = filtered.slice(page*pageSize,page*pageSize+pageSize);
    output.replaceChildren(...slice.map(compare));
    if (!slice.length) output.append(el('p','Совпадений нет. Измените поиск, раздел или тип связи.'));
    if (filtered.length > pageSize) {
      const controls = el('nav',undefined,'trace-pages'); controls.setAttribute('aria-label','Страницы трассировки');
      function button(text,delta,disabled) {
        const b=el('button',text); b.type='button'; b.disabled=disabled;
        b.addEventListener('click',() => { page+=delta; render(); byId('trace-count').scrollIntoView(); });
        return b;
      }
      controls.append(button('Назад',-1,page===0),el('span',(page+1)+' / '+Math.ceil(filtered.length/pageSize)),
        button('Дальше',1,(page+1)*pageSize >= filtered.length));
      output.append(controls);
    }
  }

  async function show(code) {
    const hash = location.hash;
    try {
      pending ||= window.AtlasReadData('cmponTrace59');
      const data = await pending;
      if (location.hash !== hash) return;
      if (!rows) {
        rows = prepare(data);
        index = new Set(rows.map(row => row.block.code));
        for (const option of byId('trace-status').options) {
          const key = option.value;
          const count = key ? rows.filter(r => r.kind === key || r.pairs.some(p => p.kind === key)).length : rows.length;
          option.textContent = (labels[key] || 'Все связи') + ' · ' + count;
        }
      }
      byId('trace-search').value = code ? 'ФТ-' + code : '';
      byId('trace-section').value = ''; byId('trace-status').value = ''; page = 0;
      render();
      if (code && !index.has(code)) byId('trace-count').textContent = 'Пункт ФТ-' + code + ' отсутствует в ДТ 2.7.';
      byId('trace-title').scrollIntoView();
    } catch {
      pending = null;
      const retry = el('button','Повторить загрузку'); retry.type='button'; retry.addEventListener('click',() => show(code));
      byId('trace-count').replaceChildren('Не удалось загрузить сопоставление. ',retry);
    }
  }
  window.CmponTrace = {setup,show};
})();
