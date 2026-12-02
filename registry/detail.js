(() => {
  'use strict';

  const states = new WeakMap();
  const traceIndexes = new WeakMap();
  const statusNames = { clear: 'Признак подтверждён', review: 'Проверить', issue: 'Выявлен дефект', unknown: 'Недостаточно данных' };
  const automaticStatusNames = { ...statusNames, screened: 'Проверено по формальным признакам' };
  const criteriaNames = {
    atomicity: 'Атомарность', consistency: 'Непротиворечивость',
    feasibility: 'Исполнимость', traceability: 'Трассируемость', verifiability: 'Проверяемость'
  };
  const originNames = {
    tracked: 'Правка текста в Word', mixed: 'Исходный текст и правка в Word',
    base: 'Исходная ФТТ', unattributed: 'Автор текста не установлен'
  };
  const tabs = { text: 'Требование', quality: 'Качество', trace: 'Связи', review: 'Рецензия' };
  const reviewStatusNames = { proposed: 'Предложена', confirmed: 'Подтверждена', rejected: 'Отклонена' };
  const manualTypes = {
    requirement: 'Требование', source: 'Документ-основание', outcome: 'Образ результата', spec: 'Частное техническое задание', test: 'Проверка / испытание'
  };

  function tag(name, cls, text) {
    const el = document.createElement(name);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function button(label, action, cls = 'd-link') {
    const b = tag('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }

  function append(parent, ...nodes) {
    for (const node of nodes) if (node) parent.append(node);
    return parent;
  }

  function section(panel, title, ...content) {
    const s = tag('section', 'd-section');
    append(s, tag('h3', '', title), ...content);
    panel.append(s);
    return s;
  }

  function readable(x) {
    if (x == null) return '';
    if (typeof x === 'string' || typeof x === 'number') return String(x);
    if (Array.isArray(x)) return x.map(readable).filter(Boolean).join(' · ');
    if (typeof x === 'object') return Object.values(x).map(readable).filter(Boolean).join(' · ');
    return '';
  }

  function pill(value, dictionary = automaticStatusNames) {
    const p = tag('span', 'd-pill', dictionary[value] || value || statusNames.unknown);
    p.dataset.status = value || 'unknown';
    return p;
  }

  function documentLink(path, title, filename = '') {
    const link=tag('a','d-link',title);
    link.href=path; link.download=filename;
    return link;
  }

  // Historical sources are citations. Offer a file only for a published original.
  const sourceDownloads = {
    '0259d41453f14ed9d037267b1fba83f7608ae93c23d2b6a29f92b081099d83c7': ['cmpon-dt-2.7.docx', 'ЦМПОН. Дополнительные требования. ДТ 2.7.docx'],
    'ead638f294d93ce182ea59d0d0e73dad3e7b2f0bfafd8e52e5c38161e4d6ba1f': ['ftt-5.8.docx', 'ФТТ ГИС ЦАП 5.8.docx'],
    '3d11eaa14e45372308a87a63f0d703e909e0ca018d9202dc88f490fd44eb702c': ['ftt-5.9.docx', 'ФТТ ГИС ЦАП 5.9.docx']
  };
  function appendSourceDownload(card, doc, name) {
    if (!name) return;
    const source = [doc.source, ...(doc.sources || [])].find(item => item?.file?.normalize() === name.normalize());
    const file = sourceDownloads[source?.sha256];
    if (file) card.append(documentLink('./sources/' + file[0], 'Скачать ' + file[1], file[1]));
  }

  function meta(...values) {
    return tag('p', 'd-meta', values.filter(Boolean).join(' · '));
  }

  function select(values, chosen, empty) {
    const s = tag('select', 'd-input');
    if (empty) s.add(new Option(empty, ''));
    for (const [key, label] of Object.entries(values)) s.add(new Option(label, key));
    if (chosen != null) s.value = chosen;
    return s;
  }

  function field(label, control, hint) {
    const root = tag('label', 'd-field');
    append(root, tag('span', '', label), control, hint ? tag('small', 'd-meta', hint) : null);
    return root;
  }

  function textInput(value = '', area = false, limit = 2000) {
    const input = tag(area ? 'textarea' : 'input', 'd-input');
    if (area) input.rows = 3;
    input.value = value;
    input.maxLength = limit;
    return input;
  }

  function indexTrace(trace) {
    if (!trace || typeof trace !== 'object') return { nodes: {}, edges: {}, questions: [] };
    let index = traceIndexes.get(trace);
    if (!index) {
      const nodes = Object.fromEntries((trace.nodes || []).map(n => [n.id, n]));
      const edges = {};
      for (const edge of trace.edges || []) {
        (edges[edge.from] ||= []).push(edge);
        if (edge.to !== edge.from) (edges[edge.to] ||= []).push(edge);
      }
      index = { nodes, edges, questions: trace.questions || [] };
      traceIndexes.set(trace, index);
    }
    return index;
  }

  function checkRequirements(ctx) {
    const reqs = Array.isArray(ctx.doc) ? ctx.doc : ctx.doc?.requirements || [];
    if (!checkRequirements.cache.has(reqs)) checkRequirements.cache.set(reqs, new Map(reqs.map(r => [r.id, r])));
    return checkRequirements.cache.get(reqs);
  }
  checkRequirements.cache = new WeakMap();

  function criteriaList(ctx) {
    return ctx.criteria?.length ? ctx.criteria : Object.entries(criteriaNames).map(([id,label]) => ({id,label}));
  }

  function linkToReq(ctx, reqId) {
    const target = checkRequirements(ctx).get(reqId);
    if (!target) return null;
    return button(target.code || ('ФТТ- ' + reqId), () => ctx.go(reqId));
  }

  function reviewOf(ctx) { return ctx.storeState?.reviews?.[ctx.req.id] || null; }

  let historicalLinks;
  function appendHistoricalComparison(panel, ctx) {
    const card=section(panel,'Сопоставление с ФТТ 57.1');
    const message=tag('p','d-meta','Проверяется наличие исторической карточки…');card.append(message);
    historicalLinks ||= fetch(new URL('./historical-links-59.json?v=3', location.href),{cache:'no-cache'}).then(response=>{
      if(!response.ok)throw Error('historical index');return response.json();
    });
    historicalLinks.then(index=>{
      const matches=index[ctx.req.uid]||[];
      message.textContent=matches.length?'В Атласе есть текстовое совпадение. Оценка и цитаты ФТТ 57.1 относятся к редакции от 02.11.2026.':'Для этой формулировки 5.9 подтверждённая связь с исторической сверкой отсутствует. Требуется отдельное сопоставление с ФТТ 57.1.';
      for(const [key,code,scope] of matches){
        const link=tag('a','d-link','Открыть сопоставление '+code+' с ФТТ 57.1');
        link.href='../atlas.html'+'?row='+encodeURIComponent(key)+'#'+scope+'/requirements?source=ftt571';
        card.append(link);
      }
    }).catch(()=>{historicalLinks=null;message.textContent='Не удалось загрузить индекс исторических сопоставлений.';});
  }

  function textPanel(panel, ctx) {
    const r = ctx.req;
    section(panel, 'Формулировка', tag('p', 'd-fragment d-requirement', r.text));
    window.SUTArchitecture?.attach(panel, r.uid, 'ftt');
    appendHistoricalComparison(panel,ctx);
    if (r.porting) {
      const link = tag('a','d-link','Портирование функций');
      link.href='#porting';
      section(panel,'Особое внимание',tag('p','',r.porting.reason),link);
    }
    if (r.previousCodes?.length && (r.previousCodes.length > 1 || r.previousCodes[0] !== r.id)) {
      const title = r.previousCodes.length === 1 ? 'Номер в ФТТ ' : 'Номера в ФТТ ';
      section(panel, title+ctx.doc.previousEdition.version,
        tag('p','d-meta',r.previousCodes.map(code => 'ФТТ- '+code).join(', ')));
    }
    for (const [role, title] of [['lead-in','Вводная формулировка'],['item','Продолжение в документе']]) {
      const lines = (r.context || []).filter(line => (line.role || 'item') === role);
      if (!lines.length) continue;
      const list = tag('ul', 'd-context');
      for (const line of lines) {
        const li = tag('li', '', line.text);
        if (line.id) append(li, document.createTextNode(' '), linkToReq(ctx, line.id));
        if (line.paragraph) li.title = 'Абзац ' + line.paragraph;
        list.append(li);
      }
      section(panel, title, list);
    }
    if (r.path?.length) {
      const chain = tag('ol', 'd-path');
      for (const n of r.path) {
        const name = n.title || '';
        const label = n.id && !n.id.startsWith('heading-') && !n.id.startsWith('pril-') && !name.startsWith(n.id + ' ') ? n.id + '  ' + name : name;
        chain.append(tag('li', '', label));
      }
      section(panel, 'Место в структуре ФТТ', chain);
    }
    const authors = r.authors?.length ? r.authors.join(', ') : (r.origin === 'base' ? 'Исходная редакция подрядчика' : 'Автор текста не установлен');
    const row = tag('div', 'd-card');
    append(row, tag('strong', '', authors), meta(originNames[r.origin] || r.origin));
    const people = section(panel, 'Авторство формулировки', row);
    const assignee = reviewOf(ctx)?.assignee;
    people.append(meta('Ответственный за проверку', assignee || 'в этой публикации не указан'));
    const source = r.source || {};
    const details = tag('div', 'd-card');
    append(details, tag('strong', '', ctx.doc.source?.file || 'Сводная ФТТ ГИС ЦАП '+ctx.doc.version),
      meta(source.paragraph ? 'Абзац ' + source.paragraph : '', source.paraId ? 'Метка Word ' + source.paraId : ''));
    if (source.table) details.append(meta('Таблица ' + source.table.table, 'Строка ' + source.table.row, 'Ячейка ' + source.table.cell));
    const filename = '2026 11 30 ФТТ ГИС ЦАП Костюк А.А. версия 5.9.docx';
    details.append(documentLink('./sources/'+encodeURIComponent(filename)+'?rev=4','Скачать ФТТ '+ctx.doc.version+' (.docx)',filename));
    const sources = section(panel, 'Источник', details);
    const matches = {paragraph:'Совпадает полный абзац', excerpt:'Совпадает фрагмент абзаца', 'revision-fragment':'Совпадает фрагмент авторской правки'};
    for (const file of source.files || []) {
      const card = tag('div', 'd-card');
      append(card, tag('strong', '', file.name || file.title), meta(file.matchLabel || matches[file.match] || file.match, file.paragraph ? 'Абзац ' + file.paragraph : ''));
      if (file.quote) card.append(tag('blockquote','d-evidence',file.quote));
      appendSourceDownload(card, ctx.doc, file.name || file.title);
      sources.append(card);
    }
    if (r.uid) sources.append(meta('Идентификатор в системе', r.uid));
  }

  function qualityPanel(panel, ctx, state) {
    panel.append(tag('p', 'd-note', ctx.readonly ? 'Здесь приведены основания первичной проверки по тексту ФТТ.' : 'Здесь приведены основания первичной проверки. Аналитик может сохранить собственную оценку во вкладке «Рецензия».'));
    if (ctx.req.porting) {
      const flag=ctx.req.porting;
      const box=section(panel,'Портирование функций',tag('strong','',flag.priority==='high'?'В первую очередь':'Проверить состав функций'),tag('p','',flag.reason));
      if(flag.evidence) box.append(tag('blockquote','d-evidence',flag.evidence));
      box.append(meta('Абзац ФТТ '+ctx.doc.version,String(flag.paragraph)));
    }
    const review = reviewOf(ctx);
    for (const { id, label, description } of criteriaList(ctx)) {
      const assessment = ctx.quality?.[id] || {};
      const decision = review?.criteria?.[id];
      const s = tag('section', 'd-card');
      const head = tag('div', 'd-row');
      append(head, tag('h3', '', label), pill(decision?.status || assessment.status || 'unknown'));
      append(s, head, decision ? meta('Оценка рецензента', review.reviewer) : meta('Автоматическая оценка'));
      if (decision?.reason) s.append(tag('p', '', decision.reason));
      const base = tag('div', decision ? 'd-comparison' : '');
      if (decision) base.append(meta('Автоматическая оценка', automaticStatusNames[assessment.status || 'unknown']));
      if (assessment.reason) base.append(tag('p', '', assessment.reason));
      else if (description) base.append(tag('p', '', description));
      if (assessment.evidence && readable(assessment.evidence)) base.append(tag('blockquote', 'd-evidence', readable(assessment.evidence)));
      if (assessment.refs?.length) {
        const references = tag('div', 'd-refs');
        for (const ref of assessment.refs) {
          const id = typeof ref === 'string' ? ref : ref.id;
          const link = linkToReq(ctx, id);
          append(references, link || tag('span', 'd-meta', readable(ref)), document.createTextNode(' '));
        }
        base.append(references);
      }
      if (assessment.question) base.append(button('Вопрос к коллегам № ' + assessment.question, () => state.render('trace',true)));
      append(s, base);
      panel.append(s);
    }
  }

  function showQuestion(container, q, scope) {
    const card = tag('article', 'd-card');
    const number = String(q.id).replace(/^question:/, '');
    append(card, meta(scope, q.location), tag('strong', '', number + '. ' + q.title),
      tag('p', '', q.text), q.reviewers?.length ? meta('Кому', readable(q.reviewers)) : null);
    container.append(card);
  }

  function sectionIds(req) { return new Set([req.section, ...(req.path || []).map(p => p.id)].filter(Boolean)); }

  function tracePanel(panel, ctx, state) {
    const {req, trace} = ctx;
    const index = indexTrace(trace);
    const reqs = checkRequirements(ctx);
    const currentEdges = index.edges[req.id] || [];
    const edges = currentEdges.filter(e => ![e.from, e.to].some(key => String(key).startsWith('question:')));
    const s = section(panel, 'Связи по документам');
    if (!edges.length) s.append(tag('p', 'd-meta', 'Для этой формулировки в материалах нет отдельной перекрёстной ссылки.'));
    for (const e of edges) {
      const out = e.from === req.id;
      const other = out ? e.to : e.from;
      const n = index.nodes[other];
      const card = tag('article', 'd-card');
      const kind = trace?.types?.[e.type] || e.type;
      append(card, meta(out ? 'Исходящая' : 'Входящая', readable(kind)), reqs.has(other) ? linkToReq(ctx, other) : tag('strong', '', n?.label || other));
      if (n?.detail) card.append(tag('p', '', readable(n.detail)));
      if (n?.locator) card.append(meta(readable(n.locator)));
      if (n?.type === 'source') appendSourceDownload(card, ctx.doc, n.label);
      if (e.evidence) card.append(tag('p', 'd-meta', readable(e.evidence)));
      s.append(card);
    }
    const outcomes = [];
    // Follow only directed documentary relationships from ДТ to its section/ОР.
    const seen = new Set();
    for (const e of edges.filter(e => e.from === req.id && index.nodes[e.to]?.type === 'dt')) {
      const walk = (id, trail) => {
        for (const edge of index.edges[id] || []) {
          if (edge.from !== id || trail.includes(edge.to)) continue;
          const node = index.nodes[edge.to];
          if (!node) continue;
          const next = [...trail, edge.to];
          if (node.type === 'outcome') {
            const key = next.join('|');
            if (!seen.has(key)) { seen.add(key); outcomes.push({nodes: next.map(x=>index.nodes[x]), evidence: edge.evidence}); }
          } else if (node.type === 'dt_section' && trail.length < 3) walk(edge.to,next);
        }
      };
      walk(e.to,[e.to]);
    }
    if (outcomes.length) {
      const o = section(panel,'Образы результата раздела ДТ', tag('p','d-meta','В таблице ДТ эти образы результата отнесены ко всему разделу.'));
      for (const path of outcomes) {
        const card = tag('article','d-card');
        const target = path.nodes[path.nodes.length-1];
        append(card, meta(path.nodes.slice(0,-1).map(n=>n.label).join(' / ')), tag('strong','',target.label),
          target.detail ? tag('p','',readable(target.detail)) : null, path.evidence ? meta(readable(path.evidence)) : null);
        o.append(card);
      }
    }
    const ownSections = sectionIds(req);
    const directQuestions = new Set(currentEdges.flatMap(e => [e.from, e.to]).filter(k => String(k).startsWith('question:')));
    const questions = index.questions.flatMap(q => {
      const key = String(q.id).replace(/^question:/, '');
      const direct = q.requirements?.includes(req.id) || directQuestions.has('question:' + key);
      const contextual = q.sections?.some(k => ownSections.has(String(k).replace(/^section:/, '')));
      if (direct || contextual) return [{q,scope:direct ? 'По требованию' : 'По разделу'}];
      return [];
    });
    if (questions.length) {
      const questionsSection = section(panel, 'Вопросы к коллегам');
      for (const {q,scope} of questions) showQuestion(questionsSection, q, scope);
      questionsSection.append(documentLink('./sources/questions-5.7.docx','Скачать исходные вопросы к ФТТ 5.7 (.docx)'));
    }
    const custom = (ctx.storeState?.links || []).filter(l => l.from === req.id || l.to === req.id);
    const links = section(panel, 'Рабочие связи');
    for (const link of custom) {
      const card = tag('article', 'd-card');
      const other = link.from === req.id ? link.to : link.from;
      append(card, meta(link.from === req.id ? 'Исходящая' : 'Входящая', manualTypes[link.type] || link.type), reqs.has(other) ? linkToReq(ctx, other) : tag('strong','',link.title || other));
      if (link.title && reqs.has(other)) card.append(tag('p','',link.title));
      if (other && !reqs.has(other) && other !== link.title) {
        if (/^https?:\/\//i.test(other)) {
          const a = tag('a','d-link',other); a.href = other; a.target = '_blank'; a.rel = 'noopener noreferrer'; card.append(a);
        } else card.append(meta(other));
      }
      if (link.evidence) card.append(tag('p','',link.evidence));
      if (ctx.readonly) {
        card.append(meta('Статус', reviewStatusNames[link.status] || link.status));
        links.append(card);
        continue;
      }
      const change = tag('form','d-row');
      const status = select(reviewStatusNames, link.status);
      const apply = tag('button','d-action','Обновить');
      const feedback = tag('p','d-error');
      status.setAttribute('aria-label', 'Статус рабочей связи');
      change.append(status, apply);
      change.addEventListener('submit', async evt => {
        evt.preventDefault();
        apply.disabled = true;
        try {
          const result = await ctx.updateLink(link.id,{status:status.value},link.version);
          if (result) Object.assign(link,result);
          link.status = status.value;
          feedback.textContent = 'Статус сохранён.'; feedback.className='d-note';
        } catch(err) {
          feedback.className='d-error'; feedback.textContent = err.message || 'Не удалось обновить связь.';
        } finally { apply.disabled = false; }
      });
      append(card,change,feedback);
      links.append(card);
    }
    if (!custom.length) links.append(tag('p','d-meta','Созданные вручную рабочие связи в эту публикацию не входят.'));
    if (ctx.readonly) return;
    const addition = tag('details','d-card');
    addition.append(tag('summary','d-link','Добавить связь'));
    addition.append(linkForm(ctx, state));
    links.append(addition);
  }

  function linkForm(ctx, state) {
    const form = tag('form','d-form');
    const kind = select(manualTypes, 'requirement');
    const target = textInput('', false, 240);
    const title = textInput('', false, 240);
    const evidence = textInput('', true);
    const status = select(reviewStatusNames,'proposed');
    const send = tag('button','d-action','Сохранить связь');
    const feedback = tag('p','d-error');
    target.required = true;
    evidence.required = true;
    feedback.setAttribute('role','status');
    const targetLabel = field('Номер требования', target);
    const switchType = () => {
      const requirement = kind.value === 'requirement';
      targetLabel.firstChild.textContent = requirement ? 'Номер требования' : 'Обозначение или ссылка';
      target.placeholder = requirement ? 'Например, ФТТ- 7.15.63' : 'Например, ЧТЗ 3.2';
    };
    switchType();
    kind.addEventListener('change', switchType);
    append(form, field('Объект связи',kind), targetLabel, field('Название (по желанию)',title), field('Основание связи',evidence),
      field('Статус',status), send, feedback);
    form.addEventListener('submit', async evt => {
      evt.preventDefault();
      const reqs = checkRequirements(ctx);
      let to = target.value.trim();
      if (kind.value === 'requirement') {
        to = to.replace(/^ФТТ\s*[-‐–—]?\s*/iu,'').trim();
        if (!reqs.has(to)) { feedback.textContent = 'Такого номера нет в реестре.'; target.focus(); return; }
        if (to === ctx.req.id) { feedback.textContent = 'Выберите другое требование.'; target.focus(); return; }
      }
      if (!to || !evidence.value.trim()) { feedback.textContent = 'Заполните объект связи и основание.'; return; }
      if (!ctx.addLink || ctx.readonly) { feedback.textContent='Сохранение временно недоступно.'; return; }
      send.disabled = true;
      try {
        const link = await ctx.addLink({from:ctx.req.id,to,type:kind.value,title:title.value.trim(),evidence:evidence.value.trim(),status:status.value});
        if (link && !(ctx.storeState.links || []).some(e=>e.id===link.id)) (ctx.storeState.links ||= []).push(link);
        state.success = 'Связь сохранена.';
        state.render('trace', true);
      } catch (err) { feedback.textContent = err.message || 'Не удалось сохранить связь.'; }
      finally { send.disabled = false; }
    });
    return form;
  }

  function reviewPanel(panel, ctx, state) {
    const review = reviewOf(ctx) || {};
    if (ctx.readonly) {
      if (review.updatedAt) panel.append(meta('Последняя редакция', review.reviewer, formatTime(review.updatedAt)));
      if (review.reviewer) panel.append(meta('Рецензент', review.reviewer));
      if (review.assignee) panel.append(meta('Ответственный аналитик', review.assignee));
      if (review.notes) panel.append(tag('p','',review.notes));
      for (const c of criteriaList(ctx)) {
        const grade = review.criteria?.[c.id];
        if (grade) section(panel,c.label,pill(grade.status),tag('p','',grade.reason));
      }
      if (!Object.keys(review).length) panel.append(meta('Ручные рецензии в эту публикацию не входят.'));
      reviewHistory(panel, ctx);
      return;
    }
    const form = tag('form','d-form');
    const name = textInput(review.reviewer || '', false, 100);
    const notes = textInput(review.notes || '', true, 4000);
    const overrides = {};
    const assignee = textInput(review.assignee || '',false,160);
    assignee.setAttribute('list','d-analysts');
    const people = tag('datalist',''); people.id='d-analysts';
    const authors = new Set();
    for (const r of checkRequirements(ctx).values()) for (const author of r.authors || []) authors.add(author);
    for (const author of [...authors].sort((a,b)=>a.localeCompare(b,'ru'))) people.append(new Option(author,author));
    name.required = true;
    name.autocomplete = 'name';
    if (review.updatedAt) panel.append(meta('Последняя редакция', review.reviewer, formatTime(review.updatedAt)));
    const base = section(form,'Решение рецензента');
    append(base, field('Рецензент: имя и фамилия', name), field('Ответственный аналитик',assignee),people, field('Комментарий к требованию',notes));
    const evaluations = section(form, 'Уточнение оценок', tag('p','d-meta','Выберите критерии, по которым хотите зафиксировать решение, и кратко укажите основание.'));
    for (const c of criteriaList(ctx)) {
      const old = review.criteria?.[c.id] || {};
      const status = select(statusNames,old.status || '','Оставить первичную оценку');
      const reason = textInput(old.reason || '', true, 2000);
      reason.rows = 2;
      const block = tag('div','d-card');
      const why = field('Основание',reason);
      const toggle = () => { why.hidden = !status.value; reason.required = Boolean(status.value); };
      status.addEventListener('change',toggle); toggle();
      append(block,field(c.label,status),why);
      evaluations.append(block);
      overrides[c.id] = {status,reason};
    }
    const send = tag('button','d-action','Сохранить рецензию');
    const feedback = tag('p','d-error');
    feedback.setAttribute('role','status');
    append(form, send, feedback);
    form.addEventListener('submit', async evt => {
      evt.preventDefault();
      const reviewer = name.value.trim(), comment = notes.value.trim(), criteria = {};
      if (!reviewer) { feedback.textContent='Укажите имя рецензента.'; name.focus(); return; }
      for (const [id, fields] of Object.entries(overrides)) {
        if (!fields.status.value) continue;
        if (!fields.reason.value.trim()) { feedback.textContent='Укажите основание выбранной оценки.'; fields.reason.focus(); return; }
        criteria[id] = {status:fields.status.value, reason:fields.reason.value.trim()};
      }
      if (!comment && !Object.keys(criteria).length && !assignee.value.trim() && !review.assignee) { feedback.textContent='Добавьте ответственного, комментарий или оценку хотя бы по одному критерию.'; return; }
      if (!ctx.saveReview || ctx.readonly) { feedback.textContent='Сохранение временно недоступно.'; return; }
      send.disabled = true;
      try {
        const fields = {reviewer, assignee:assignee.value.trim(), notes:comment, criteria};
        const updated = await ctx.saveReview(ctx.req.id,fields,review.version || 0);
        if (updated) (ctx.storeState.reviews ||= {})[ctx.req.id] = updated;
        state.success = 'Рецензия сохранена.';
        state.render('review',true);
      } catch(err) { feedback.textContent = err.message || 'Не удалось сохранить рецензию.'; }
      finally { send.disabled = false; }
    });
    panel.append(form);
    reviewHistory(panel, ctx);
  }

  function reviewHistory(panel, ctx) {
    if (typeof window.SUTRStore?.history === 'function') {
      const history = tag('details','d-card');
      const box = tag('div','d-rows');
      append(history,tag('summary','d-link','История изменений'),box);
      history.addEventListener('toggle',async () => {
        if (!history.open || box.dataset.loaded) return;
        box.dataset.loaded='loading'; box.textContent='Загрузка…';
        try {
          const {events} = await window.SUTRStore.history(ctx.req.id);
          box.textContent = '';
          if (!events?.length) box.append(meta('Сохранённых изменений пока нет.'));
          const labels={review:'Рецензия',link:'Связь',review_saved:'Сохранение рецензии',link_added:'Добавление связи',link_updated:'Изменение связи'};
          for (const e of events || []) {
            const el = tag('div','d-history-event');
            append(el, tag('strong','',labels[e.action] || e.action),meta(formatTime(e.at)),
              e.detail ? tag('p','d-meta',readable(e.detail)) : null);
            box.append(el);
          }
          box.dataset.loaded='yes';
        } catch(err) { box.textContent=err.message || 'Не удалось получить историю.'; delete box.dataset.loaded; }
      });
      panel.append(history);
    }
  }

  function formatTime(date) {
    const d = new Date(date);
    return Number.isNaN(d.valueOf()) ? String(date) : d.toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
  }

  function render(container,ctx) {
    let state = states.get(container);
    if (!state || state.id !== ctx.req.id) {
      state = {id:ctx.req.id,tab:'text',success:''};
      states.set(container,state);
    }
    const renderTab = (tab, focus = false) => {
      if (!tabs[tab]) tab = 'text';
      state.tab = tab;
      const header=tag('header','d-head');
      const titleWrap=tag('div','');
      const title=tag('h2','',ctx.req.code || 'ФТТ- '+ctx.req.id);
      title.id='d-active-title';
      append(titleWrap,tag('span','d-eyebrow','Карточка требования'),title);
      const close=button('×',ctx.close,'d-close');
      close.setAttribute('aria-label','Закрыть карточку');
      append(header,titleWrap,close);
      const switcher=tag('div','d-tabs');
      switcher.setAttribute('role','tablist');
      switcher.setAttribute('aria-label','Карточка требования');
      for(const [key,label] of Object.entries(tabs)){
        const b=button(label,()=>renderTab(key,true),'d-tab');
        b.id='d-tab-'+key; b.setAttribute('role','tab'); b.setAttribute('aria-controls','d-tab-panel');
        b.setAttribute('aria-selected',String(tab===key)); b.tabIndex=tab===key ? 0 : -1;
        b.addEventListener('keydown',event=>{
          const keys=Object.keys(tabs);
          const index=keys.indexOf(key);
          const directions={ArrowRight:(index+1)%keys.length,ArrowLeft:(index+keys.length-1)%keys.length,Home:0,End:keys.length-1};
          if (!(event.key in directions)) return;
          event.preventDefault();
          renderTab(keys[directions[event.key]],true);
        });
        switcher.append(b);
      }
      const panel=tag('div','d-body');
      panel.id='d-tab-panel'; panel.setAttribute('role','tabpanel'); panel.setAttribute('aria-labelledby','d-tab-'+tab);
      if (state.success) {
        const result = tag('p','d-note d-success',state.success); result.setAttribute('role','status');
        panel.append(result); state.success='';
      }
      if (ctx.readonly && ['trace','review'].includes(tab)) panel.append(tag('p','d-note','Версия для просмотра.'));
      if (tab==='text') textPanel(panel,ctx);
      if (tab==='quality') qualityPanel(panel,ctx,state);
      if (tab==='trace') tracePanel(panel,ctx,state);
      if (tab==='review') reviewPanel(panel,ctx,state);
      if (ctx.readonly) for (const control of panel.querySelectorAll('form button, form input, form select, form textarea')) control.disabled=true;
      container.replaceChildren(header,switcher,panel);
      if (focus) switcher.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
    };
    state.render=renderTab;
    if (container.matches('dialog')) container.setAttribute('aria-labelledby','d-active-title');
    renderTab(state.tab);
  }
  window.SUTRDetail = {render};
})();
