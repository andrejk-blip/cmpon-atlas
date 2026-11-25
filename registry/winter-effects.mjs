const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export class WinterField {
  constructor(width, height, random = Math.random) {
    this.random = random;
    this.clock = 0;
    this.nextVisitor = 10 + random() * 7;
    this.visitor = null;
    this.flakes = [];
    this.resize(width, height);
  }

  resize(width, height) {
    const previous = this.depth;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.step = 8;
    const bins = Math.ceil(this.width / this.step) + 1;
    this.ceiling = this.width < 600 ? 25 : 38;
    this.depth = Float32Array.from({ length: bins }, (_, index) => {
      const position = index / Math.max(1, bins - 1);
      if (previous) return Math.min(this.ceiling, previous[Math.round(position * (previous.length - 1))]);
      return 7 + 3.5 * (1 + Math.cos(position * 19 + .6)) + 2 * (1 + Math.sin(position * 37));
    });
    const quantity = clamp(Math.round(this.width / 27), 13, 56);
    this.flakes = Array.from({ length: quantity }, () => this.freshFlake(true));
    if (this.visitor) this.visitor.x = this.safeX(this.visitor.x);
  }

  freshFlake(scatter = false) {
    const size = .9 + this.random() * 1.55;
    return { x: this.random() * this.width, y: scatter ? this.random() * this.height : -5,
      radius: size, speed: 17 + size * 10, phase: this.random() * Math.PI * 2 };
  }

  indexAt(x) { return clamp(Math.round(x / this.step), 0, this.depth.length - 1); }
  surfaceAt(x) { return this.height - this.depth[this.indexAt(x)]; }
  safeX(x) { return clamp(x, Math.min(81, this.width / 2), Math.max(this.width - 81, this.width / 2)); }

  showVisitor(x) {
    this.visitor = { x: this.safeX(x), start: this.clock };
    this.nextVisitor = this.clock + 23 + this.random() * 20;
  }

  shovel(x, y, lastX) {
    const index = this.indexAt(x);
    if (y < this.height - this.depth[index] - 18 || y > this.height + 8) return false;
    const radius = this.width < 600 ? 33 : 46;
    const start = clamp(Math.min(lastX ?? x, x), x - 180, x + 180);
    const end = clamp(Math.max(lastX ?? x, x), x - 180, x + 180);
    let removed = 0;
    for (let i = this.indexAt(start - radius); i <= this.indexAt(end + radius); i++) {
      const sampleX = i * this.step;
      const distance = Math.max(start - sampleX, sampleX - end, 0);
      const fraction = Math.max(0, 1 - (distance / radius) ** 2);
      const amount = Math.max(0, this.depth[i] - 1.8) * fraction * .72;
      removed += amount;
      this.depth[i] -= amount;
    }
    // A ridge builds at each edge of the cleared path.
    for (const edge of [start - radius - 5, end + radius + 5]) {
      if (edge > 0 && edge < this.width) {
        const near = this.indexAt(edge);
        this.depth[near] = Math.min(this.ceiling, this.depth[near] + Math.min(removed * .08, 4));
      }
    }
    if (removed > 9 && !this.visitor && this.clock + 6 >= this.nextVisitor && this.random() < .35) {
      this.showVisitor(x);
    }
    return removed > .1;
  }

  advance(dt) {
    this.clock += dt;
    if (this.visitor && this.clock - this.visitor.start >= 5.4) this.visitor = null;
    if (!this.visitor && this.clock >= this.nextVisitor) this.showVisitor(this.width * (.15 + .7 * this.random()));
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      f.y += f.speed * dt;
      f.x += (Math.sin(this.clock * .62 + f.phase) * 7 + 4) * dt;
      if (f.x > this.width + 3) f.x = -2;
      if (f.x < -3) f.x = this.width + 2;
      if (f.y < this.surfaceAt(f.x)) continue;
      const index = this.indexAt(f.x);
      for (let j = Math.max(0, index - 1); j <= Math.min(this.depth.length - 1, index + 1); j++) {
        this.depth[j] = Math.min(this.ceiling, this.depth[j] + (j === index ? .76 : .33));
      }
      this.flakes[i] = this.freshFlake();
    }
    // Subsequent snowfall gradually covers a trail left by the pointer.
    for (let i = 0; i < this.depth.length; i++) {
      const profile = this.ceiling * (.7 + .17 * Math.sin(i * .058) + .12 * Math.cos(i * .097));
      this.depth[i] += Math.max(0, profile - this.depth[i]) * .008 * dt;
    }
  }
}

const signText = 'Гиссап вперёд';

function drawSnowman(ctx, x, y, age, width) {
  const rise = clamp(age / .48, 0, 1);
  const sink = clamp((5.4 - age) / .6, 0, 1);
  const lift = (1 - (1 - rise) ** 3) * sink;
  const size = width < 600 ? .88 : 1;
  const direction = x > width * .57 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y + 70 * (1 - lift));
  ctx.scale(size, size);
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.1;
  const circle = (cx, cy, r, fill, stroke) => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  };
  const strokeLine = (points, color, weight) => {
    ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.beginPath();
    points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.stroke();
  };
  // The sign swings upright when he appears, and always reads left to right.
  const hand = 12 * direction;
  const pole = 33 * direction;
  const signY = -42;
  ctx.save();
  ctx.translate(pole, -12);
  ctx.rotate(direction * (.08 + .1 * Math.sin(age * 9) * Math.exp(-2 * age)));
  strokeLine([[0, 0],[0, signY + 12]], '#88623f', 2.6);
  ctx.fillStyle = '#fff2d3'; ctx.strokeStyle = '#8b6545'; ctx.lineWidth = 1.35;
  ctx.beginPath(); ctx.roundRect(-46, signY + 5, 92, 21, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#452e22'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.textBaseline = 'middle'; ctx.fillText(signText, 0, signY + 16);
  ctx.restore();
  strokeLine([[-11 * direction,-13],[-22 * direction,-21],[-23 * direction,-27]], '#765a40', 2);
  strokeLine([[-21 * direction,-21],[-26 * direction,-21]], '#765a40', 1.6);
  strokeLine([[hand,-15],[24 * direction,-11],[pole,-19]], '#765a40', 2);
  circle(0,-4,13.4,'#eff9fa','#8ba9b3');
  circle(0,-23,10,'#f9fcfc','#88a8b2');
  circle(3 * direction,-23,1,'#263943');
  circle(-3 * direction,-24,1,'#263943');
  ctx.fillStyle = '#dd733b'; ctx.beginPath(); ctx.moveTo(0,-22.6);
  ctx.lineTo(9 * direction,-20.7); ctx.lineTo(0,-20); ctx.fill();
  circle(0,-6,1.25,'#46606d'); circle(0,0,1.25,'#46606d');
  strokeLine([[-7,-14.7],[0,-13],[7,-14.4]], '#b84f49', 3.7);
  strokeLine([[3,-13],[7,-7.8],[8,-5]], '#b84f49', 3.1);
  ctx.fillStyle = '#21494e'; ctx.beginPath(); ctx.roundRect(-7.7,-37,14.3,8,2); ctx.fill();
  strokeLine([[-10,-30],[9,-30]], '#21494e', 3);
  strokeLine([[-6,-31.5],[6,-31.5]], '#c79854', 1.4);
  ctx.restore();
}

function drawField(ctx, field) {
  const {width, height, depth, step} = field;
  ctx.clearRect(0, 0, width, height);
  for (const flake of field.flakes) {
    ctx.beginPath(); ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    ctx.fillStyle = flake.radius > 1.9 ? 'rgba(248,252,255,.83)' : 'rgba(240,249,254,.66)';
    ctx.fill(); ctx.lineWidth = .7; ctx.strokeStyle = 'rgba(103,151,175,.26)'; ctx.stroke();
  }
  if (field.visitor) {
    drawSnowman(ctx, field.visitor.x, field.surfaceAt(field.visitor.x) - 1,
      field.clock - field.visitor.start, width);
  }
  const fill = ctx.createLinearGradient(0, height - field.ceiling, 0, height);
  fill.addColorStop(0, '#fff'); fill.addColorStop(.65, '#f3f9fc'); fill.addColorStop(1, '#dcebf1');
  ctx.beginPath(); ctx.moveTo(-step, height - depth[0]);
  for (let i = 0; i < depth.length - 1; i++) {
    const x = i * step, y = height - depth[i], next = height - depth[i + 1];
    ctx.quadraticCurveTo(x, y, x + step / 2, (y + next) / 2);
  }
  ctx.lineTo(width + step, height - depth.at(-1)); ctx.lineTo(width + step, height + 1);
  ctx.lineTo(-step, height + 1); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = 'rgba(118,163,185,.58)'; ctx.lineWidth = 1; ctx.stroke();
}

function setup() {
  const tag = document.querySelector('script[data-winter-effects]');
  const config = tag?.dataset || {};
  const map = document.querySelector('#mapView');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = config.preferenceKey || 'sutr.winter.snow';
  const normalize = value => ['on','off'].includes(value) ? value : null;
  let choice = null;
  try { choice = normalize(localStorage.getItem(key)); } catch {}
  const oldGlobe = document.querySelector(config.globe || '.solstice-globe');
  const globe = oldGlobe || document.createElement('button');
  if (!oldGlobe) {
    globe.type = 'button'; globe.className = 'winter-field-globe';
    const picture = document.createElement('span');
    picture.className = 'winter-field-ornament';
    picture.setAttribute('aria-hidden','true');
    if (config.globeSrc) {
      picture.classList.add('with-image');
      const img = document.createElement('img');
      img.src = new URL(config.globeSrc, tag.src).href; img.alt = '';
      picture.append(img);
    }
    globe.append(picture);
    const toolbar = config.mount && document.querySelector(config.mount);
    if (toolbar) { toolbar.append(globe); }
    else { globe.classList.add('winter-field-fixed'); document.body.append(globe); }
  }
  globe.setAttribute('aria-label','Новогодние эффекты');
  globe.dataset.winterToggle = '';
  const handles = [globe];
  if (config.rightSwitch === 'true' && document.querySelector('.topbar')) {
    const small = document.createElement('button');
    small.type = 'button'; small.className = 'winter-field-switch';
    small.setAttribute('role','switch'); small.setAttribute('aria-label','Снег');
    small.innerHTML = '<span aria-hidden="true">❄</span><span class="winter-field-label">Снег</span><i aria-hidden="true"></i>';
    document.querySelector('.topbar').append(small); handles.push(small);
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'winter-field-canvas'; canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let field = null, frame = 0, previous = 0, lastX = null;
  const currentChoice = () => choice === 'on' || (choice === null && !reduced.matches);
  const pageReady = () => !map?.hidden && !document.hidden && !document.querySelector('dialog[open]');
  function size() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !ctx) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio); canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (field) field.resize(width,height); else field = new WinterField(width,height);
  }
  function tick(time) {
    if (!previous || time - previous >= 1000 / 28) {
      if (previous) field.advance(Math.min(.15,(time - previous) / 1000));
      drawField(ctx,field); previous = time;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    const enabled = currentChoice();
    for (const button of handles) {
      button.setAttribute(button.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed', String(enabled));
      button.title = enabled ? 'Выключить новогодние эффекты' : 'Включить новогодние эффекты';
    }
    if (handles[1]) handles[1].hidden = Boolean(map?.hidden);
    if (!oldGlobe) globe.hidden = Boolean(map?.hidden);
    const run = Boolean(enabled && ctx && pageReady());
    canvas.hidden = !run;
    if (!run) { cancelAnimationFrame(frame); frame = 0; previous = 0; lastX = null; }
    else if (!frame) { size(); if (field) frame = requestAnimationFrame(tick); }
  }
  for (const handle of handles) handle.addEventListener('click', () => {
    choice = currentChoice() ? 'off' : 'on';
    try { localStorage.setItem(key, choice); } catch {}
    sync();
  });
  function move(x, y) {
    if (!frame || !field || y < field.height - field.ceiling - 20) { lastX = null; return; }
    field.shovel(x, y, lastX); lastX = x;
  }
  window.addEventListener('pointermove', event => move(event.clientX,event.clientY), { capture:true, passive:true });
  window.addEventListener('pointerdown', event => { lastX = null; move(event.clientX,event.clientY); }, { capture:true, passive:true });
  const endStroke = () => { lastX = null; };
  window.addEventListener('pointercancel',endStroke,{passive:true}); window.addEventListener('pointerup',endStroke,{passive:true});
  // Browsers may claim the pointer for horizontal/vertical scrolling on touchscreens.
  window.addEventListener('touchmove', event => {
    if (event.touches.length === 1) move(event.touches[0].clientX,event.touches[0].clientY);
  }, {capture:true,passive:true});
  window.addEventListener('resize', () => { if (!canvas.hidden) size(); });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { choice = normalize(event.newValue); sync(); }
  });
  reduced.addEventListener('change',sync); document.addEventListener('visibilitychange',sync);
  const observer = new MutationObserver(sync);
  if (map) observer.observe(map,{attributes:true,attributeFilter:['hidden']});
  for (const dialog of document.querySelectorAll('dialog')) observer.observe(dialog,{attributes:true,attributeFilter:['open']});
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); frame = 0; previous = 0; });
  window.addEventListener('pageshow',sync);
  sync();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, {once:true});
  else setup();
}
