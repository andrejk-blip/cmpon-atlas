/* Consent-based, first-party site analytics. Only configured page codes leave the site. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script) return;
  const { project: site, hosts, pages, route: fallback = 'home' } = script.dataset;
  const routeCode = /^[a-z][a-z0-9_-]{0,31}$/;
  if (!/^[a-z][a-z0-9-]{2,47}$/.test(site || '') || !routeCode.test(fallback)) return;
  if (hosts && !hosts.split(',').map(value => value.trim()).includes(location.hostname)) return;
  let paths, permitted;
  try {
    paths = Object.entries(JSON.parse(pages || '{}'));
    permitted = script.dataset.paths === undefined ? null : JSON.parse(script.dataset.paths);
  } catch { return; }
  if (permitted !== null && (!Array.isArray(permitted) || permitted.some(key => typeof key !== 'string' || !key.startsWith('/')))) return;
  if (paths.some(([key, code]) => !/^[#/]/.test(key) || !routeCode.test(code))) return;
  const installed = Symbol.for('cmpon.portfolio-metrics.v1.' + site);
  if (window[installed]) return;
  window[installed] = true;

  const endpoint = 'https://cmpon-metrics-service.carlafloriano1958.chatgpt.site/api/collect';
  const prefix = 'portfolio.metrics.v1.' + site + '.';
  const ninetyDays = 90 * 86400000;
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const pending = new Set();
  const exact = new Map(paths);
  const prefixes = paths.filter(([key]) => key.endsWith('/*')).sort(([a],[b]) => b.length - a.length);
  let choice = read('localStorage', 'consent');
  let lastSession = null;
  let lastPage = '';
  let current = route();
  let lastInput = Date.now();
  let lastTick = lastInput;
  let accrued = 0;
  let timer;
  let updateControl = () => {};

  function read(kind, name) {
    try { return window[kind].getItem(prefix + name); } catch { return null; }
  }
  function write(kind, name, value) {
    try {
      if (value === null) window[kind].removeItem(prefix + name);
      else window[kind].setItem(prefix + name, value);
      return true;
    } catch { return false; }
  }
  function parse(value) {
    try { return JSON.parse(value); } catch { return null; }
  }
  function blocked() {
    if (site === 'vse-na-meste-census') {
      try { if (localStorage.getItem('vse-na-meste-analytics') === 'off') return true; } catch { /* Storage is optional. */ }
    }
    return navigator.globalPrivacyControl === true || [window.doNotTrack, navigator.doNotTrack, navigator.msDoNotTrack].includes('1') || navigator.webdriver === true;
  }
  function allowed() {
    return choice === 'allow' && !blocked() && read('localStorage', 'consent') !== 'deny';
  }
  function matches(address, pattern) {
    if (!pattern.endsWith('/*')) return address === pattern;
    const base = pattern.slice(0, -2);
    return address === base || address.startsWith(base + '/');
  }
  function pathAllowed() {
    return permitted === null || permitted.some(pattern => matches(location.pathname, pattern));
  }
  function route() {
    if (!pathAllowed()) return null;
    // Query strings and free-form URL fragments are never used as reporting values.
    const path = location.pathname;
    const hash = location.hash.split('?')[0];
    for (const address of [hash, path]) {
      const known = exact.get(address);
      if (known) return known;
      for (const [pattern, code] of prefixes) {
        if (matches(address, pattern)) return code;
      }
    }
    return fallback;
  }
  function metadata() {
    const ua = navigator.userAgent || '';
    const tablet = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const os = /iPad|iPhone|iPod/.test(ua) || tablet && /Macintosh/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh|Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other';
    const browser = /Edg(?:e|A|iOS)?\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other';
    let source = 'direct';
    if (document.referrer) {
      source = 'other';
      try {
        const ref = new URL(document.referrer);
        if (ref.origin === location.origin) source = 'internal';
        else if (/(^|\.)(t\.me|telegram\.org)$/.test(ref.hostname)) source = 'telegram';
        else if (/(^|\.)max\.ru$/.test(ref.hostname)) source = 'max';
        else if (/(^|\.)(google\.[a-z.]+|yandex\.[a-z.]+|bing\.com|duckduckgo\.com)$/.test(ref.hostname)) source = 'search';
      } catch { /* Only known origins are classified. */ }
    }
    const language = (navigator.language || '').toLowerCase().split('-')[0];
    return { device: tablet ? 'tablet' : /Mobi|iPhone|Android/.test(ua) ? 'phone' : 'desktop', browser, os,
      language: ['ru','en'].includes(language) ? language : 'other', viewport: innerWidth < 600 ? 'compact' : innerWidth < 1100 ? 'medium' : 'wide', source };
  }
  function browserId() {
    const now = Date.now();
    const saved = parse(read('localStorage', 'visitor'));
    if (saved && uuid.test(saved.id) && Number.isFinite(saved.born) && now >= saved.born && now - saved.born < ninetyDays) return saved.id;
    const id = crypto.randomUUID();
    // With no writable local storage, leave browser reach unknown for this session.
    return write('localStorage', 'visitor', JSON.stringify({ id, born: now })) ? id : null;
  }
  function session() {
    const now = Date.now();
    const saved = lastSession || parse(read('sessionStorage', 'session'));
    if (!saved || !uuid.test(saved.id) || !Number.isFinite(saved.start) || !Number.isFinite(saved.last) ||
        now < saved.last || now - saved.last >= 1800000 || now - saved.start >= 14400000) {
      lastSession = { id: crypto.randomUUID(), start: now, last: now };
    } else lastSession = { id: saved.id, start: saved.start, last: now };
    write('sessionStorage', 'session', JSON.stringify(lastSession));
    return lastSession.id;
  }
  function send(name, seconds, sessionId) {
    if (!allowed() || !current || !pathAllowed()) return;
    const visitor = browserId();
    const payload = { schema: 1, site, id: crypto.randomUUID(), session: sessionId, event: name, route: current, seconds, ...metadata() };
    if (visitor) payload.visitor = visitor;
    const controller = new AbortController();
    pending.add(controller);
    fetch(endpoint, { method: 'POST', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, keepalive: true, signal: controller.signal, body: JSON.stringify(payload) })
      .catch(() => {}).finally(() => pending.delete(controller));
  }
  function ensurePage() {
    if (!allowed() || !current || !pathAllowed() || !window.crypto?.randomUUID || document.visibilityState !== 'visible') return;
    const id = session();
    if (lastPage !== id + ':' + current) {
      send('page_view', 0, id);
      lastPage = id + ':' + current;
    }
  }
  function advance() {
    const now = Date.now();
    if (allowed() && current && pathAllowed() && document.visibilityState === 'visible' && now - lastInput < 60000) accrued += Math.max(0, Math.min(2500, now - lastTick));
    lastTick = now;
  }
  function flush() {
    // A flush on an idle tab cannot create a new or previously unseen session.
    if (lastSession && Date.now() - lastSession.last < 1800000 && allowed() && accrued >= 1000) {
      send('engagement', Math.min(30, Math.floor(accrued / 1000)), lastSession.id);
    }
    accrued = 0;
  }
  function navigation() {
    const next = route();
    if (next === current) return;
    if (current && next) { advance(); flush(); }
    else { accrued = 0; lastPage = ''; }
    current = next; lastTick = lastInput = Date.now(); updateControl(); ensurePage();
  }
  function clearIdentifiers() {
    write('localStorage', 'visitor', null); write('sessionStorage', 'session', null);
    lastPage = ''; lastSession = null; accrued = 0;
    for (const controller of pending) controller.abort();
    pending.clear();
  }
  function stop() {
    clearInterval(timer); timer = undefined; clearIdentifiers();
  }
  function tick() {
    if (!allowed()) { stop(); updateControl(); return; }
    navigation(); advance();
    if (accrued >= 30000) flush();
    if (Date.now() - lastInput < 60000) ensurePage();
  }
  function start() {
    if (!allowed() || !window.crypto?.randomUUID || timer !== undefined) return;
    current = route(); lastTick = lastInput = Date.now(); ensurePage();
    timer = setInterval(tick, 1000);
  }
  function decide(value) {
    if (value === 'allow' && blocked()) return;
    choice = value; write('localStorage', 'consent', value);
    if (allowed()) start(); else stop();
    updateControl();
  }
  for (const method of ['pushState','replaceState']) {
    const original = history[method];
    if (typeof original !== 'function') continue;
    try {
      history[method] = function(...args) {
        const result = original.apply(this, args);
        navigation(); return result;
      };
    } catch { /* The enabled visibility timer also notices URL changes. */ }
  }
  addEventListener('hashchange', navigation); addEventListener('popstate', navigation);
  for (const event of ['pointerdown','keydown','scroll']) {
    addEventListener(event, () => { if (allowed()) { lastInput = Date.now(); navigation(); ensurePage(); } }, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') { advance(); flush(); }
    else { lastTick = lastInput = Date.now(); navigation(); ensurePage(); }
  });
  addEventListener('pagehide', () => { advance(); flush(); });
  addEventListener('storage', event => {
    if (site === 'vse-na-meste-census' && event.key === 'vse-na-meste-analytics') {
      if (allowed()) start(); else stop();
      updateControl(); return;
    }
    if (event.key !== prefix + 'consent' && event.key !== null) return;
    choice = read('localStorage', 'consent');
    if (allowed()) start(); else stop();
    updateControl();
  });
  function controls() {
    const host = document.createElement('div');
    host.setAttribute('data-portfolio-privacy', site);
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `:host{all:initial;position:fixed;inset:auto auto max(6px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));z-index:2000;color-scheme:light;font:14px/1.4 system-ui,sans-serif;color:#172734}
:host([hidden]),[hidden]{display:none!important}*{box-sizing:border-box}button{font:inherit;cursor:pointer;border:1px solid #879fa9;border-radius:7px;background:white;color:#243b49}button:focus-visible{outline:2px solid #197192;outline-offset:2px}button:hover{background:#edf5f6}
.chip{display:flex;align-items:center;min-height:26px;padding:3px 9px;border-radius:16px;background:#fffffff5;font-size:12px;box-shadow:0 1px 5px #142b3826}.sheet{position:absolute;bottom:calc(100% + 6px);left:0;width:min(330px,calc(100vw - 22px));padding:12px 14px;border:1px solid #b2c2ca;border-radius:10px;background:white;box-shadow:0 4px 16px #142b3829}.sheet h2{margin:0 24px 4px 0;font-size:15px}.sheet p{margin:0 0 8px}.actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.actions button{padding:5px 10px;font-weight:550}.actions button:disabled{opacity:.55;cursor:default}.dismiss{position:absolute;right:5px;top:5px;width:25px;height:25px;line-height:1;font-size:18px;border:0;background:transparent}
:host([data-invite]) .sheet{bottom:0}:host([data-dock=top]){top:max(6px,env(safe-area-inset-top));bottom:auto}:host([data-invite][data-dock=top]) .sheet{top:0;bottom:auto}:host([data-dock=right]){right:max(8px,env(safe-area-inset-right));left:auto}:host([data-dock=right]) .sheet{left:auto;right:0}
:host([data-dock=inline]){position:relative;inset:auto;display:block;z-index:auto}:host([data-dock=inline]) .sheet{position:relative;margin:4px auto;inset:auto;width:min(390px,calc(100vw - 12px))}
@media (max-width:560px){.sheet{font-size:13px;width:min(310px,calc(100vw - 16px));padding:10px 12px}.actions button{min-height:33px}.dismiss{width:29px;height:29px}.chip{min-height:28px}}@media (max-height:430px){.sheet{width:min(405px,calc(100vw - 16px));max-height:calc(100dvh - 45px);overflow:auto}}`;
    function button(text, className) {
      const element = document.createElement('button'); element.type = 'button'; element.className = className; element.textContent = text; return element;
    }
    const chip = button('Статистика посещений', 'chip');
    chip.setAttribute('aria-expanded', 'false'); chip.setAttribute('aria-controls', 'privacy-settings');
    const pane = document.createElement('section'); pane.className = 'sheet'; pane.id = 'privacy-settings'; pane.hidden = true;
    pane.setAttribute('aria-labelledby', 'privacy-title');
    const title = document.createElement('h2'); title.id = 'privacy-title'; title.textContent = 'Статистика посещений';
    const explanation = document.createElement('p');
    const state = document.createElement('p'); state.setAttribute('aria-live', 'polite');
    const actions = document.createElement('div'); actions.className = 'actions';
    const yes = button('Разрешить', 'allow'), no = button('Без статистики', 'deny');
    const dismiss = button('×', 'dismiss'); dismiss.setAttribute('aria-label', 'Закрыть предложение статистики');
    const notice = 'Для подсчёта повторных визитов сайт сохранит случайный код браузера на 90 дней. Владелец увидит разделы, время активности, источник перехода и тип устройства.';
    function close(restoreFocus = true) {
      if (host.getAttribute('data-dock') === 'inline') document.body.append(host);
      pane.hidden = true; host.removeAttribute('data-invite'); host.removeAttribute('data-dock');
      chip.hidden = false; chip.setAttribute('aria-expanded', 'false');
      if (restoreFocus) chip.focus({ preventScroll: true });
    }
    function placeInvitation() {
      // A landing-page invitation must not cover an interactive game board or canvas.
      const surfaces = Array.from(document.querySelectorAll?.('#board-shell,#game-frame,canvas[aria-label*="Игров"],canvas[data-game]') || [])
        .map(el => el.getBoundingClientRect()).filter(rect => rect.width && rect.height);
      if (!surfaces.length) return;
      const box = pane.getBoundingClientRect();
      const width = Math.ceil(box.width), height = Math.ceil(box.height);
      const corners = [['bottom',8,innerHeight-height-7],['right',innerWidth-width-8,innerHeight-height-7],['top',8,7]];
      for (const [dock,x,y] of corners) {
        if (surfaces.every(r => x+width < r.left || x > r.right || y+height < r.top || y > r.bottom)) { host.setAttribute('data-dock', dock); return; }
      }
      // A full-screen game leaves no clear corner. Place the invitation before, rather than over, the play surface.
      host.setAttribute('data-dock', 'inline');
      const game = document.querySelector('#game-stage,#game-frame,canvas[aria-label*="Игров"],canvas[data-game]');
      if (game?.parentElement) game.before(host);
    }
    let shown = !!read('localStorage', 'invited') || !!read('sessionStorage', 'invited');
    function open(automatic) {
      pane.hidden = false; chip.setAttribute('aria-expanded', 'true');
      explanation.textContent = automatic ? notice : notice + ' Сбор можно отключить в любой момент.';
      state.hidden = automatic;
      if (automatic) {
        shown = true; write('localStorage', 'invited', '1'); write('sessionStorage', 'invited', '1');
        host.setAttribute('data-invite', ''); chip.hidden = true; placeInvitation();
      } else (yes.disabled ? no : yes).focus({ preventScroll: true });
    }
    chip.addEventListener('click', () => { if (!pane.hidden) close(); else open(false); });
    dismiss.addEventListener('click', () => close());
    shadow.addEventListener('keydown', e => { if (e.key === 'Escape' && !pane.hidden) { e.stopPropagation(); close(); } });
    yes.addEventListener('click', () => { decide('allow'); close(); });
    no.addEventListener('click', () => { decide('deny'); close(); });
    actions.append(yes, no); pane.append(title, dismiss, explanation, state, actions); shadow.append(style, chip, pane);
    updateControl = () => {
      host.hidden = !pathAllowed();
      if (host.hidden || blocked() || (choice && host.hasAttribute('data-invite'))) close(false);
      state.textContent = blocked() ? 'Сбор отключён настройкой браузера.' : allowed() ? 'Статистика включена.' : 'Сбор выключен.';
      yes.disabled = blocked() || allowed(); no.disabled = !blocked() && choice === 'deny';
      chip.textContent = choice === 'allow' || choice === 'deny' || blocked() || shown ? 'Статистика' : 'Настроить статистику';
      if (!shown && !choice && !host.hidden && !blocked() && document.visibilityState === 'visible') open(true);
    };
    document.body.append(host); updateControl();
    document.addEventListener('visibilitychange', updateControl);
    addEventListener('resize', () => { if (host.hasAttribute('data-invite')) placeInvitation(); });
    // Starting to play dismisses the one-time invitation without making a consent choice.
    document.addEventListener('pointerdown', e => {
      if (host.hasAttribute('data-invite') && e.target?.closest?.('#board-shell,#game-frame,#game-stage,canvas,button[data-action^="arcade"]')) close(false);
    }, { capture: true, passive: true });
  }
  if (document.body) controls(); else document.addEventListener('DOMContentLoaded', controls, { once: true });
  if (blocked() || choice !== 'allow') clearIdentifiers();
  else start();
})();
