(() => {
  const selector = document.querySelector('#section');
  const search = document.querySelector('#search');
  const status = document.querySelector('#status');
  const output = document.querySelector('#clauses');
  let sections = [];
  const byCode = new Map();

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function anchor(label, href) {
    const node = element('a', label);
    node.href = href;
    return node;
  }

  function normalize(value) {
    return value.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim();
  }

  // Keep the lists and tables following a requirement with the requirement when filtering.
  function group(blocks) {
    const entries = [];
    let current;
    for (const block of blocks) {
      if (!current || block.kind === 'requirement' || block.kind === 'heading') {
        current = {first: block, rest: []};
        entries.push(current);
      } else {
        current.rest.push(block);
      }
    }
    for (const entry of entries) {
      entry.words = normalize([entry.first, ...entry.rest].map(b => b.text || b.rows?.flat().join(' ') || '').join(' '));
    }
    return entries;
  }

  function table(rows) {
    const wrapper = element('div', undefined, 'cmpon-table');
    const node = element('table');
    rows.forEach((row, i) => {
      const tr = node.insertRow();
      row.forEach(value => {
        const cell = element(i ? 'td' : 'th', value);
        if (!i) cell.scope = 'col';
        tr.append(cell);
      });
    });
    wrapper.append(node);
    return wrapper;
  }

  function appendDetails(parent, blocks) {
    let list;
    for (const block of blocks) {
      if (block.kind === 'note') {
        if (!list) { list = element('ul', undefined, 'ft-notes'); parent.append(list); }
        list.append(element('li', block.text));
      } else {
        list = null;
        parent.append(block.kind === 'table' ? table(block.rows) : element('h3', block.text));
      }
    }
  }

  function renderEntry(entry) {
    const b = entry.first;
    if (b.kind !== 'requirement') {
      const div = element('div');
      appendDetails(div, [b, ...entry.rest]);
      return div;
    }
    const card = element('article', undefined, 'ft-row');
    card.id = 'ft-' + b.code;
    const link = anchor('ФТ-' + b.code, '#' + card.id);
    link.title = 'Прямая ссылка на пункт ФТ-' + b.code;
    card.append(link, b.text ? element('p', b.text) : element('p', 'В ДТ 2.7 у этого номера нет собственной формулировки.', 'empty-clause'));
    appendDetails(card, entry.rest);
    if (b.matches?.length) {
      const p = element('p', 'Та же формулировка в ФТТ 5.9', 'ft-matches');
      for (const [label, uid] of b.matches) p.append(anchor(label, './#req/' + encodeURIComponent(uid)));
      card.append(p);
    }
    return card;
  }

  function render() {
    const query = normalize(search.value);
    const code = /^(?:фт\s*[- ]?\s*)?(\d+(?:\.\d+)*)\.?$/i.exec(query)?.[1];
    const tokens = query.split(' ').filter(Boolean);
    const fragment = document.createDocumentFragment();
    let count = 0;
    for (const section of sections) {
      if (!query && section.number !== selector.value) continue;
      const entries = query ? section.entries.filter(entry => code
        ? entry.first.code === code
        : tokens.every(t => entry.words.includes(t))) : section.entries;
      if (!entries.length) continue;
      const group = element('section');
      group.append(element('h2', section.number + ' ' + section.title));
      for (const e of entries) {
        group.append(renderEntry(e));
        if (e.first.kind === 'requirement') count++;
      }
      fragment.append(group);
    }
    output.replaceChildren(fragment);
    status.textContent = query ? (output.childElementCount ? 'Найдено нумерованных пунктов: ' + count : 'Совпадений нет. Попробуйте другой номер или слово.') : 'Нумерованных пунктов в разделе: ' + count;
  }

  function showLocation() {
    const hash = location.hash.slice(1);
    const section = hash.startsWith('ft-') ? byCode.get(hash.slice(3)) : sections.find(s => 'section-' + s.number === hash);
    selector.value = (section || sections[0]).number;
    search.value = '';
    render();
    if (section && hash.startsWith('ft-')) document.getElementById(hash)?.scrollIntoView();
    if (hash && !section) status.textContent = 'Такого пункта или раздела в ДТ 2.7 нет. Можно найти его по тексту.';
  }

  window.AtlasReadData('cmpon27').then(data => {
    sections = data.sections.map(s => ({...s, entries: group(s.blocks)}));
    for (const section of sections) {
      selector.add(new Option(section.number + ' ' + section.title, section.number));
      for (const entry of section.entries) if (entry.first.code) byCode.set(entry.first.code, section);
    }
    document.querySelector('#filters').hidden = false;
    selector.addEventListener('change', () => {
      search.value = '';
      location.hash = 'section-' + selector.value;
      render();
    });
    search.addEventListener('input', () => {
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      render();
    });
    window.addEventListener('hashchange', showLocation);
    showLocation();
  }).catch(() => {
    status.textContent = 'Не удалось загрузить пункты. Полный текст можно скачать по ссылке «Скачать ДТ 2.7».';
  });
})();
