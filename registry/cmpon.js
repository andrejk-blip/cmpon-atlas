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
    const detail = qualityDetail(b);
    if (detail) card.append(detail);
    if (b.matches?.length) {
      const p = element('p', 'Та же формулировка в ФТТ 5.9', 'ft-matches');
      for (const [label, uid] of b.matches) p.append(anchor(label, './#req/' + encodeURIComponent(uid)));
      card.append(p);
    }
    return card;
  }

  function searchable(entry, query, code) {
    if (!query) return true;
    if (code) return entry.first.code === code;
    return query.split(' ').every(token => entry.words.includes(token));
  }

  function records(block, criterion) {
    return (block.matches || []).map(([label,uid]) => ({
      label, uid, value: quality?.items[label.replace(/^ФТТ-/, '')]?.[criterion]
    }));
  }

  function grade(block, criterion) {
    const values = records(block, criterion);
    const first = values[0]?.value?.status;
    return first && values.every(row => row.value?.status === first) ? first : 'unknown';
  }

  function qualityDetail(block) {
    if (!quality) return null;
    const details = element('details', undefined, 'dt-detail');
    details.append(element('summary','Качество по пяти критериям'));
    // Most cards stay closed. Build the evidence only when the reader opens it.
    details.addEventListener('toggle', () => {
      if (!details.open || details.childElementCount > 1) return;
      if (!block.matches?.length) {
        details.append(element('p','В разделах ЦМПОН ФТТ 5.9 совпадающая формулировка не найдена. Опубликованной оценки для этого пункта нет.'));
        return;
      }
      const list = element('ul');
      for (const criterion of quality.criteria) {
        const status = grade(block,criterion.id);
        const item = element('li');
        const dot = element('span',undefined,'swatch'); dot.dataset.status = status;
        item.append(dot,element('strong',criterion.label + ' · ' + quality.statuses[status]));
        for (const {label,uid,value} of records(block,criterion.id)) {
          const note = element('p');
          note.append(anchor(label,'./#req/' + encodeURIComponent(uid)), ' · ' + (value?.reason || 'Оценка отсутствует.'));
          item.append(note);
        }
        list.append(item);
      }
      details.append(list);
    });
    return details;
  }

  function counts(rows, criterion) {
    const result = Object.fromEntries(Object.keys(quality.statuses).map(status => [status,0]));
    for (const entry of rows) result[grade(entry.first,criterion)]++;
    return result;
  }

  function setCriterion(value) {
    criterion = value;
    filterStatus = '';
    picker.value = value;
    render();
  }

  function drawMap(matched, visible) {
    const groups = document.createDocumentFragment();
    const bySection = new Map();
    for (const entry of visible) {
      const section = byCode.get(entry.first.code);
      if (!bySection.has(section)) bySection.set(section,[]);
      bySection.get(section).push(entry);
    }
    for (const [section, entries] of bySection) {
      const box = element('section',undefined,'map-block');
      const heading = element('h3',undefined,'block-heading');
      const link = anchor('', '#section-' + section.number);
      link.append(element('span',section.number,'group-no'),element('span',section.title,'group-title'));
      heading.append(link,element('small',entries.length));
      const tiles = element('div',undefined,'tiles');
      tiles.setAttribute('role','group');
      tiles.setAttribute('aria-label',section.number + ' ' + section.title);
      entries.forEach(({first:block},i) => {
        const tile = anchor('','#ft-' + block.code);
        tile.className = 'tile';
        tile.tabIndex = i === 0 ? 0 : -1;
        const status = grade(block,criterion);
        tile.dataset.status = status;
        tile.title = 'ФТ-' + block.code + ' · ' + (quality ? quality.statuses[status] + '. ' : '') + (block.text || 'Нет собственной формулировки');
        tile.setAttribute('aria-label',tile.title);
        if (location.hash === tile.hash) tile.setAttribute('aria-current','true');
        tiles.append(tile);
      });
      box.append(heading,tiles); groups.append(box);
    }
    if (!visible.length) groups.append(element('p','По заданным условиям требований нет.','map-empty'));
    map.replaceChildren(groups);
    document.querySelector('#dt-count').textContent = 'Пунктов в выборке: ' + visible.length;
    if (!quality) return;
    window.SUTMapUI.legend(document.querySelector('#dt-legend'),quality.statuses,counts(matched,criterion),filterStatus,status => {
      filterStatus = status === filterStatus ? '' : status;
      render();
    });
    window.SUTMapUI.qualityBars(document.querySelector('#dt-bars'),quality.criteria,quality.statuses,criterion,
      id => counts(visible,id),setCriterion);
  }

  function render() {
    const query = normalize(search.value);
    const code = /^(?:фт\s*[- ]?\s*)?(\d+(?:\.\d+)*)\.?$/i.exec(query)?.[1];
    const fragment = document.createDocumentFragment();
    const matched = [], visible = [];
    let listCount = 0;
    for (const section of sections) {
      const entries = [];
      for (const entry of section.entries) {
        if (!searchable(entry,query,code)) continue;
        if (entry.first.kind === 'requirement') {
          matched.push(entry);
          if (filterStatus && grade(entry.first,criterion) !== filterStatus) continue;
          visible.push(entry);
        } else if (filterStatus) continue;
        entries.push(entry);
      }
      if (!entries.length || (selector.value && section.number !== selector.value)) continue;
      const group = element('section');
      const heading = element('h2',section.number + ' ' + section.title);
      heading.id = 'section-' + section.number;
      group.append(heading);
      for (const entry of entries) {
        group.append(renderEntry(entry));
        if (entry.first.code) listCount++;
      }
      fragment.append(group);
    }
    output.replaceChildren(fragment);
    status.textContent = output.childElementCount
      ? 'Пунктов в списке: ' + listCount
      : 'Совпадений нет. Измените раздел списка, поиск или оценку.';
    drawMap(matched,visible);
  }

  function showLocation() {
    const hash = location.hash.slice(1);
    const point = hash.startsWith('ft-');
    const section = point ? byCode.get(hash.slice(3)) : sections.find(s => 'section-' + s.number === hash);
    if (section) {
      selector.value = section.number;
      search.value = ''; filterStatus = '';
      render();
    } else if (!hash) {
      selector.value = ''; search.value = ''; filterStatus = '';
      render();
    }
    const target = document.getElementById(hash);
    if (target) {
      target.scrollIntoView();
      if (point) target.querySelector('a')?.focus({preventScroll:true});
    } else if (hash) status.textContent = 'Такого пункта или раздела в ДТ 2.7 нет. Можно найти его по тексту.';
  }

  let quality = null, criterion = 'atomicity', filterStatus = '';
  const picker = document.querySelector('#dt-criterion');
  const map = document.querySelector('#dt-groups');
  const sizes = [8,12,16,20,24];
  let zoom = 1;
  function setZoom(value) {
    zoom = Math.max(0,Math.min(value,sizes.length-1));
    map.style.setProperty('--cell',sizes[zoom] + 'px');
    map.style.setProperty('--dt-size',sizes[zoom] + 'px');
    document.querySelector('#dt-scale').textContent = Math.round(sizes[zoom]/12*100) + '%';
    document.querySelector('#dt-minus').disabled = zoom === 0;
    document.querySelector('#dt-plus').disabled = zoom === sizes.length-1;
  }
  function forgetTarget() {
    if (location.hash) history.replaceState(null,'',location.pathname + location.search);
  }
  // The text and map remain usable if only the FTT assessments are unavailable.
  const assessmentLoad = window.AtlasReadData('quality').catch(() => null);
  window.AtlasReadData('cmpon27').then(data => {
    sections = data.sections.map(s => ({...s, entries:group(s.blocks)}));
    selector.add(new Option('Все разделы',''));
    for (const section of sections) {
      selector.add(new Option(section.number + ' ' + section.title,section.number));
      for (const e of section.entries) if (e.first.code) byCode.set(e.first.code,section);
    }
    document.querySelector('#dt-tools').hidden = false;
    document.querySelector('#dt-minus').addEventListener('click',() => setZoom(zoom-1));
    document.querySelector('#dt-plus').addEventListener('click',() => setZoom(zoom+1));
    setZoom(zoom);
    picker.addEventListener('change',() => setCriterion(picker.value));
    selector.addEventListener('change',() => {forgetTarget(); render();});
    search.addEventListener('input',() => {forgetTarget(); selector.value = ''; render();});
    map.addEventListener('keydown',window.SUTMapUI.moveTile);
    window.addEventListener('hashchange',showLocation);
    render();
    if (location.hash) showLocation();
    assessmentLoad.then(result => {
      const note = document.querySelector('#dt-note');
      if (!result?.criteria || !result?.items) {
        note.textContent = 'Оценки ФТТ 5.9 не загрузились. Обновите страницу для проверки качества.';
        return;
      }
      quality = result;
      for (const c of quality.criteria) picker.add(new Option(c.label,c.id));
      picker.value = criterion; picker.disabled = false;
      note.textContent = 'Оценки взяты из ФТТ 5.9 при совпадении текста. Серым отмечены пункты без общей оценки по выбранному критерию. «К разбору» включает замечания и выявленные дефекты.';
      const target = document.getElementById(location.hash.slice(1));
      const keepTarget = target && Math.abs(target.getBoundingClientRect().top) < 120;
      render();
      if (keepTarget) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    });
  }).catch(() => {
    status.textContent = 'Не удалось загрузить пункты. Полный текст можно скачать по ссылке «Скачать ДТ 2.7».';
  });
})();
