(() => {
  'use strict';

  const graphHash = (id, view = '') => '#node=' + encodeURIComponent(id) + (view ? '&view=' + view : '');
  const collator = new Intl.Collator('ru', { numeric: true });
  const groupedEvidence = ['Действие', 'Условие', 'Полномочие', 'Смежная операция', 'Недостаточно текста'];
  const relationTitles = {
    'Обязательное включение': ['Включает', 'Включается в'],
    'Условное расширение': ['Расширяет', 'Расширяется вариантом'],
    'Связанные цели': ['Связанная цель', 'Связанная цель']
  };

  function element(tag, value) {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    return node;
  }

  function externalUrl(address) {
    if (!address) return '';
    try {
      const url = new URL(address, window.location.href);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function link(label, href, external = false) {
    if (!href) return document.createTextNode(label);
    const anchor = element('a', label);
    anchor.href = href;
    if (external) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    return anchor;
  }

  function row(body, label, content) {
    if (content === undefined || content === null || content === '') return;
    const tr = element('tr'), th = element('th', label), td = element('td');
    th.scope = 'row';
    td.append(content);
    tr.append(th, td);
    body.append(tr);
  }

  function section(title) {
    const table = element('table'), body = element('tbody');
    table.className = 'ak-card-table';
    table.append(element('caption', title), body);
    return { table, body };
  }

  function linkedList(entries, caption, destination, hint) {
    const list = element('ul');
    list.className = 'ak-card-links';
    for (const entry of entries) {
      const item = element('li');
      const [address, external] = destination(entry);
      const anchor = link(caption(entry), address, external);
      item.append(anchor);
      if (hint) {
        const note = hint(entry);
        if (note) item.append(element('small', note));
      }
      list.append(item);
    }
    return list;
  }

  const peerName = ({ peer }) => [peer.code, peer.title].filter(Boolean).join(' · ');
  const focusUrl = ({ peer }) => [graphHash(peer.id, peer.type === 'uc' ? 'card' : ''), false];
  const sourceUrl = ({ peer }) => {
    const href = externalUrl(peer.url);
    return href ? [href, true] : focusUrl({ peer });
  };

  function requirementList(records) {
    const groups = element('div');
    groups.className = 'ak-card-reqs';
    const kinds = new Map();
    for (const record of records) {
      const kind = record.edge.evidence || record.edge.note?.split('. ')[0] || 'Основание';
      if (!kinds.has(kind)) kinds.set(kind, []);
      kinds.get(kind).push(record);
    }
    for (const kind of new Set([...groupedEvidence, ...kinds.keys()])) {
      if (!kinds.has(kind)) continue;
      const group = element('div'), label = element('strong', kind), refs = element('span');
      for (const [i, record] of kinds.get(kind).entries()) {
        if (i) refs.append(document.createTextNode(', '));
        const [address, external] = sourceUrl(record);
        const anchor = link(record.peer.code, address, external);
        if (anchor.nodeType === 1) anchor.title = record.edge.note || record.peer.title;
        refs.append(anchor);
      }
      group.append(label, refs);
      groups.append(group);
    }
    return groups;
  }

  function render(container, node, data) {
    container.replaceChildren();
    if (node.type !== 'uc') return;
    const index = new Map(data.nodes.map(peer => [peer.id, peer]));
    const adjacent = data.edges.filter(edge => edge.from === node.id || edge.to === node.id)
      .map(edge => ({ edge, peer: index.get(edge.from === node.id ? edge.to : edge.from) }))
      .filter(record => record.peer)
      .sort((a, b) => collator.compare(a.peer.code || a.peer.title, b.peer.code || b.peer.title));
    const peers = kind => adjacent.filter(({ edge }) => edge.kind === kind);
    const hierarchy = peers('hierarchy');
    const parents = hierarchy.filter(({ edge }) => edge.to === node.id);
    const children = hierarchy.filter(({ edge }) => edge.from === node.id);
    const relations = adjacent.filter(({ edge }) => Object.hasOwn(relationTitles, edge.kind));
    const actors = peers('actor');
    const mainActor = node.actor || actors.find(({ edge }) => edge.note === 'Актор рабочей модели')?.peer.title;
    const otherActors = actors.filter(({ peer }) => peer.title !== mainActor);
    const card = element('article');
    card.className = 'ak-case-card';
    card.setAttribute('aria-label', 'Табличная карточка ' + node.code);

    const main = section('Табличная карточка');
    row(main.body, 'Код', node.code || node.id);
    row(main.body, 'Название', node.title);
    row(main.body, 'Компонент', node.component);
    row(main.body, 'Основной актор', mainActor);
    if (otherActors.length) row(main.body, 'Другие участники', otherActors.map(({ peer }) => peer.title).join(', '));
    row(main.body, 'Ценность для актора', node.value);
    row(main.body, 'Действие', node.action);
    row(main.body, 'Проверяемый результат', node.result);
    row(main.body, 'Проверочный пример', node.check);
    row(main.body, 'Уровень', node.level);
    if (parents.length) row(main.body, 'Родитель в иерархии', linkedList(parents, peerName, focusUrl));
    row(main.body, 'Дочерние сценарии', children.length ? linkedList(children, peerName, focusUrl) : 'Нет в текущей иерархии');
    if (relations.length) row(main.body, 'Связи UML', linkedList(relations, item => {
      const label = relationTitles[item.edge.kind][item.edge.from === node.id ? 0 : 1];
      return label + ' · ' + peerName(item);
    }, focusUrl, item => item.edge.note));
    const original = node.oldCode || node.uc;
    if (original && original !== node.code) row(main.body, 'Исходный код', original);

    const sources = peers('source');
    const source = externalUrl(node.sourceUrl);
    if (source) row(main.body, 'Источник', link('Открыть исходную запись' + (node.uc ? ' · ' + node.uc : ''), source, true));
    else if (sources.length) row(main.body, 'Источник', linkedList(sources, peerName, sourceUrl));
    if (externalUrl(node.url)) row(main.body, 'Свод', link('Строка на листе «АК»', externalUrl(node.url), true));
    card.append(main.table);

    const cross = section('Трассировка');
    if (node.coverage) row(cross.body, 'Основание в ФТТ 5.9', node.coverage);
    const reqs = peers('ftt');
    if (reqs.length) row(cross.body, 'Пункты ФТТ 5.9', requirementList(reqs));
    const stages = peers('scheme'), catalogue = peers('catalog');
    const assessment = node.toBeBasis || stages[0]?.edge.note || catalogue[0]?.edge.note;
    if (assessment) row(cross.body, 'Связь с To-Be', assessment);
    row(cross.body, 'Операции на схемах To-Be', stages.length ? linkedList(stages, peerName, sourceUrl) : 'Операция в проверенных схемах не установлена.');
    row(cross.body, 'Каталог процессов To-Be', catalogue.length ? linkedList(catalogue, peerName, sourceUrl) : 'Соответствие в проверенных каталогах не установлено.');
    for (const [kind, label] of [['asis', 'Процесс As-Is'], ['legacy', 'Преемственность с ФТТ 57.1'], ['outcome', 'Образ результата']]) {
      const items = peers(kind);
      if (items.length) row(cross.body, label, linkedList(items, peerName, sourceUrl, item => item.edge.note));
    }
    card.append(cross.table);
    container.append(card);
  }

  window.AKCaseCard = { render };
})();
