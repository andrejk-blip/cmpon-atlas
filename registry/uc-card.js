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

  function buildLookup(data) {
    const index = new Map(data.nodes.map(peer => [peer.id, peer]));
    const neighbours = new Map(data.nodes.map(peer => [peer.id, []]));
    for (const edge of data.edges) {
      if (!index.has(edge.from) || !index.has(edge.to)) continue;
      neighbours.get(edge.from).push({ edge, peer: index.get(edge.to) });
      if (edge.from !== edge.to) neighbours.get(edge.to).push({ edge, peer: index.get(edge.from) });
    }
    const adjacent = id => (neighbours.get(id) || []).slice()
      .sort((a, b) => collator.compare(a.peer.code || a.peer.title, b.peer.code || b.peer.title));
    return { index, adjacent };
  }

  function recordsOf(records, type) {
    return records.filter(({ peer }) => peer.type === type);
  }

  function sourcesFor(node, records) {
    const list = element('ul'), seen = new Set();
    list.className = 'ak-card-links';
    const add = (label, address, external) => {
      if (!address || seen.has(address)) return;
      seen.add(address);
      const item = element('li');
      item.append(link(label, address, external));
      list.append(item);
    };
    for (const entry of recordsOf(records, 'source')) {
      const [address, external] = sourceUrl(entry);
      add(peerName(entry), address, external);
    }
    const original = externalUrl(node.sourceUrl);
    add('Основной источник', original, true);
    return seen.size ? list : null;
  }

  function addTraceRows(body, node, records, showGaps = false) {
    const reqs = recordsOf(records, 'ftt');
    if (node.coverage) row(body, 'Основание в ФТТ 5.9', node.coverage);
    if (reqs.length) row(body, 'Пункты ФТТ 5.9', requirementList(reqs));
    const scheme = recordsOf(records, 'scheme'), catalogue = recordsOf(records, 'catalog');
    const basis = node.toBeBasis || scheme[0]?.edge.note || catalogue[0]?.edge.note;
    if (basis) row(body, 'Связь с To-Be', basis);
    for (const [family, label, missing] of [
      [scheme, 'Операции на схемах To-Be', 'Операция в проверенных схемах не установлена.'],
      [catalogue, 'Каталог процессов To-Be', 'Соответствие в проверенных каталогах не установлено.']
    ]) {
      if (family.length) row(body, label, linkedList(family, peerName, sourceUrl));
      else if (showGaps) row(body, label, missing);
    }
    for (const [type, label] of [['asis', 'Процесс As-Is'], ['legacy', 'Преемственность с ФТТ 57.1'], ['outcome', 'Образ результата']]) {
      const items = recordsOf(records, type);
      if (items.length) row(body, label, linkedList(items, peerName, sourceUrl, item => item.edge.note));
    }
  }

  function goalTrace(node, records, steps, index) {
    const scoped = records.filter(({ edge, peer }) => edge.scope && ['source','ftt','scheme','catalog','asis','legacy','outcome'].includes(peer.type));
    if (!scoped.length) {
      const cross = section(steps.length ? 'Трассировка цели' : 'Трассировка');
      addTraceRows(cross.body, node, records, !steps.length);
      return cross.body.children.length ? cross.table : null;
    }
    const wrapper = element('div');
    wrapper.className = 'ak-card-trace-groups';
    for (const [scope, label] of [['own','Собственные основания'], ['mixed','Собственные и унаследованные основания'], ['inherited','Основания вложенных целей']]) {
      const selected = scoped.filter(({ edge }) => edge.scope === scope);
      if (!selected.length) continue;
      const cross = section(label);
      addTraceRows(cross.body, {}, selected);
      const sources = sourcesFor({}, selected);
      if (sources) row(cross.body, 'Источники', sources);
      const detail = element('ul');
      detail.className = 'ak-card-links';
      for (const { edge, peer } of selected) {
        const basis = Array.isArray(edge.basis) ? edge.basis : [];
        if (!basis.length) continue;
        const line = element('li');
        line.append(element('strong', peer.code || peer.title));
        for (const origin of basis) {
          const qualification = origin.scope === 'inherited' ? 'Из вложенной цели' : origin.scope === 'own' ? 'Своя связь' : 'Общее основание';
          const note = element('small', [qualification, origin.evidence, origin.note].filter(Boolean).join(' · '));
          const ids = Array.isArray(origin.steps) ? origin.steps : [];
          ids.forEach((value,i) => {
            const step = index.get(typeof value === 'string' ? value : value.id);
            if (!step) return;
            note.append(document.createTextNode(i ? ', ' : ' · '), link(step.code || step.title, graphHash(step.id)));
          });
          for (const id of origin.goals || []) {
            const goal = index.get(id);
            if (goal?.type === 'uc') note.append(document.createTextNode(' · '), link(goal.code || goal.title, graphHash(goal.id, 'card')));
          }
          line.append(note);
        }
        detail.append(line);
      }
      if (detail.children.length) row(cross.body, 'Происхождение связей', expandable('Показать шаги и обоснования', detail));
      wrapper.append(expandable(label + ' · ' + selected.length, cross.table));
    }
    return wrapper;
  }

  function expandable(title, content) {
    const disclosure = element('details');
    disclosure.className = 'ak-card-disclosure';
    disclosure.append(element('summary', title), content);
    return disclosure;
  }

  function participantRows(body, node, direct, steps, adjacent) {
    const actorLinks = recordsOf(direct, 'actor');
    const primary = node.actor || actorLinks.find(({ edge }) => edge.note === 'Актор рабочей модели')?.peer.title;
    row(body, 'Основной актор', primary);
    if (node.actorNote) row(body, 'Полномочия и уточнения по роли', node.actorNote);
    const participants = new Map();
    function add(name, role, step) {
      if (!name) return;
      const item = participants.get(name) || { roles: new Set(), steps: new Set() };
      if (role && role !== name) item.roles.add(role);
      if (step) item.steps.add(step.code || step.title);
      participants.set(name, item);
    }
    const addRecords = (records, step) => {
      for (const { edge, peer } of recordsOf(records, 'actor')) {
        const role = peer.businessRole || peer.role || edge.businessRole || edge.role || '';
        add(peer.title, role, step);
      }
    };
    for (const name of node.actorNames || []) add(name);
    addRecords(direct);
    for (const step of steps) {
      for (const name of step.actorNames?.length ? step.actorNames : [step.actor]) add(name, step.businessRole || step.role, step);
      addRecords(adjacent(step.id), step);
    }
    if (!steps.length && ![...participants.values()].some(p => p.roles.size)) participants.delete(primary);
    if (!participants.size) return;
    const list = element('ul');
    list.className = 'ak-card-links';
    for (const [name, info] of participants) {
      const item = element('li', name);
      const parts = [...info.roles];
      if (info.steps.size) parts.push('Шаги ' + [...info.steps].join(', '));
      if (parts.length) item.append(element('small', parts.join(' · ')));
      list.append(item);
    }
    row(body, steps.length ? 'Участники по шагам' : 'Другие участники', list);
  }

  function renderSteps(steps, adjacent) {
    const wrapper = element('section'), heading = element('h3', 'Шаги сценария'), ordered = element('ol');
    wrapper.className = 'ak-card-steps';
    for (const s of steps) {
      const item = element('li'), card = element('div'), title = element('h4');
      item.setAttribute('data-step-id', s.id);
      const code = element('span', s.code || s.id);
      code.className = 'ak-step-code';
      title.append(code, document.createTextNode(s.title || ''));
      card.append(title);
      const roleNames = s.actorNames?.length ? s.actorNames.join(', ') : s.actor;
      if (roleNames) card.append(element('p', roleNames));
      if (s.action && s.action !== s.title) card.append(element('p', s.action));
      if (s.result) {
        const result = element('p');
        result.append(element('strong', 'Результат. '), document.createTextNode(s.result));
        card.append(result);
      }
      const records = adjacent(s.id), references = section('Основания шага');
      const source = sourcesFor(s, records);
      if (source) row(references.body, 'Источники', source);
      if (s.actorNote) row(references.body, 'Полномочия и уточнения по роли', s.actorNote);
      addTraceRows(references.body, s, records);
      const controls = element('div');
      controls.className = 'ak-step-controls';
      controls.append(link('Связи шага', graphHash(s.id)));
      if (references.body.children.length) controls.append(expandable('Источники и трассировка', references.table));
      card.append(controls); item.append(card); ordered.append(item);
    }
    wrapper.append(heading, ordered);
    return wrapper;
  }

  function render(container, node, data) {
    container.replaceChildren();
    if (node.type !== 'uc') return;
    const { index, adjacent } = buildLookup(data);
    const direct = adjacent(node.id), hierarchy = direct.filter(({ edge }) => edge.kind === 'hierarchy');
    const stepDefinitions = Array.isArray(node.steps) ? node.steps : [];
    const steps = stepDefinitions.length
      ? stepDefinitions.map(s => typeof s === 'string' ? index.get(s) : { ...index.get(s.id), ...s }).filter(Boolean)
      : recordsOf(direct, 'step').map(({ peer }) => peer);
    const children = hierarchy.filter(({ edge, peer }) => edge.from === node.id && peer.type === 'uc');
    const parents = hierarchy.filter(({ edge, peer }) => edge.to === node.id && peer.type === 'uc');
    if (!parents.length && node.parentCode) {
      const parent = index.get(node.parentCode) || data.nodes.find(p => p.type === 'uc' && p.code === node.parentCode);
      if (parent?.type === 'uc') parents.push({ peer: parent });
    }
    const card = element('article');
    card.className = 'ak-case-card';
    card.setAttribute('aria-label', 'Табличная карточка ' + node.code);
    const main = section('Табличная карточка');
    row(main.body, 'Код', node.code || node.id);
    row(main.body, 'Название', node.title);
    row(main.body, 'Компонент', node.component);
    if(window.AKSourceLinks){
      const roles=window.AKSourceLinks.list(node.roleSources),schemes=window.AKSourceLinks.list(node.schemeSources);
      if(roles)row(main.body,'Роль в матрице полномочий',roles);
      if(schemes)row(main.body,'Схема и каталог процесса To-Be',schemes);
    }
    row(main.body, 'Модуль', node.module);
    row(main.body, 'Условие применения', node.condition);
    participantRows(main.body, node, direct, steps, adjacent);
    row(main.body, 'Ценность для актора', node.value);
    row(main.body, 'Действие', node.action);
    row(main.body, 'Проверяемый результат', node.result);
    row(main.body, 'Критерий проверки', node.check);
    if (!steps.length) row(main.body, 'Уровень', node.level);
    if (parents.length) row(main.body, 'Родительская цель', linkedList(parents, peerName, focusUrl));
    if (children.length) row(main.body, 'Вложенные самостоятельные цели', linkedList(children, peerName, focusUrl));
    const transfers = direct.filter(({ edge, peer }) => edge.kind === 'Передача результата' && peer.type === 'uc');
    for (const [outgoing, caption] of [[true, 'Кому передаётся результат'], [false, 'Что поступает от других ролей']]) {
      const entries = transfers.filter(({ edge }) => (edge.from === node.id) === outgoing);
      if (entries.length) row(main.body, caption, linkedList(entries,
        item => [item.peer.actor, peerName(item)].filter(Boolean).join(' · '),
        focusUrl, item => item.edge.note));
    }
    const relations = direct.filter(({ edge, peer }) => peer.type === 'uc' && Object.hasOwn(relationTitles, edge.kind));
    if (relations.length) row(main.body, 'Связи UML', linkedList(relations, item => {
      const label = relationTitles[item.edge.kind][item.edge.from === node.id ? 0 : 1];
      return label + ' · ' + peerName(item);
    }, focusUrl, item => item.edge.note));
    const reused = direct.filter(({ edge, peer }) => edge.kind === 'reuse' && peer.type === 'uc');
    for (const [outgoing, label] of [[true, 'Повторно используемые цели'], [false, 'Используется в целях']]) {
      const links = reused.filter(({ edge }) => (edge.from === node.id) === outgoing);
      if (links.length) row(main.body, label, linkedList(links, peerName, focusUrl, item => item.edge.note));
    }
    const summaryUrl = externalUrl(node.url);
    if (summaryUrl) row(main.body, 'Свод', link('Строка на листе «АК»', summaryUrl, true));
    const sources = sourcesFor(node, direct.filter(({ edge }) => !edge.scope || edge.scope === 'own'));
    if (sources) row(main.body, 'Источник', sources);
    card.append(main.table);
    if (steps.length) card.append(renderSteps(steps, adjacent));

    const cross = goalTrace(node, direct, steps, index);
    if (cross) card.append(steps.length ? expandable('Основания цели', cross) : cross);
    const aliases = [...new Set([...(node.aliases || []), node.oldCode].filter(code => code && code !== node.code))];
    if (aliases.length) card.append(expandable('Исходные коды', element('p', aliases.join(' · '))));
    container.append(card);
  }

  window.AKCaseCard = { render };
})();
