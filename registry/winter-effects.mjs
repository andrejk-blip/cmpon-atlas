import {drawGifts} from './winter-gifts.mjs?v=20261130';
import {createGuests} from './winter-guests.mjs?v=20261130';
import {createTileSnow} from './winter-tiles.mjs?v=20261130';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export class WinterField {
  constructor(width, height, random = Math.random) {
    this.random = random;
    this.clock = 0;
    this.nextVisitor = 3.5 + random() * 2;
    this.visitor = null;
    this.flakes = [];
    this.spray = [];
    this.gifts = [];
    this.snowballs = [];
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
    const size = 1.3 + this.random() ** 1.5 * 3.1;
    return { x: this.random() * this.width, y: scatter ? this.random() * this.height : -5,
      radius: size, speed: 17 + size * 10, phase: this.random() * Math.PI * 2 };
  }

  indexAt(x) { return clamp(Math.round(x / this.step), 0, this.depth.length - 1); }
  surfaceAt(x) { return this.height - this.depth[this.indexAt(x)]; }
  safeX(x) { return clamp(x, Math.min(81, this.width / 2), Math.max(this.width - 81, this.width / 2)); }

  showVisitor(x) {
    this.visitor = { x: this.safeX(x), start: this.clock, until: this.clock + 8 };
    this.nextVisitor = this.clock + 13 + this.random() * 6;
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

  puff(x, y, count, accent) {
    for (let i = 0; i < count && this.spray.length < 85; i++) {
      const a = this.random() * Math.PI, speed = 18 + this.random() * (accent ? 90 : 35);
      this.spray.push({x, y, vx:Math.cos(a)*speed, vy:-Math.sin(a)*speed - 12,
        life:.45 + this.random() * .52, radius:1 + this.random()*2.1, accent});
    }
  }

  celebrate(x, y, person, taps) {
    // Keep room for the most recent handful, even if a visitor is tapped very quickly.
    const count = 4 + taps % 4;
    this.gifts.splice(0,Math.max(0,this.gifts.length + count - 48));
    for (let i=0; i<count; i++) {
      const angle = (i + .2 + this.random()*.6) * Math.PI / count;
      const speed = 48 + this.random()*55;
      this.gifts.push({x,y,vx:Math.cos(angle)*speed,vy:-30-Math.sin(angle)*speed,
        spin:(this.random()-.5)*3,angle:(this.random()-.5)*.8,scale:.68+this.random()*.55,
        life:.85+this.random()*.48,kind:person.gift,color:person.color});
    }
    this.puff(x,y,8);
  }

  throwSnowball(from,to) {
    const direction = Math.sign(to.x-from.x) || 1;
    const reach = Math.abs(to.x-from.x);
    this.snowballs.push({to,x0:from.x + direction*11,y0:from.y-22,
      x:from.x + direction*11,y:from.y-22,age:0,
      duration:.68+Math.min(.38,reach/1250),arc:Math.min(98,28+reach*.13)});
  }

  advance(dt, land) {
    this.clock += dt;
    if (this.visitor && this.clock >= this.visitor.until) this.visitor = null;
    if (!this.visitor && this.clock >= this.nextVisitor) this.showVisitor(this.width * (.15 + .7 * this.random()));
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      const previousY = f.y;
      f.y += f.speed * dt;
      f.x += (Math.sin(this.clock * .62 + f.phase) * 7 + 4) * dt;
      if (f.x > this.width + 3) f.x = -2;
      if (f.x < -3) f.x = this.width + 2;
      if (land?.(f.x, previousY, f.y)) {
        this.flakes[i] = this.freshFlake();
        continue;
      }
      if (f.y < this.surfaceAt(f.x)) continue;
      const index = this.indexAt(f.x);
      for (let j = Math.max(0, index - 1); j <= Math.min(this.depth.length - 1, index + 1); j++) {
        this.depth[j] = Math.min(this.ceiling, this.depth[j] + (j === index ? .76 : .33));
      }
      this.flakes[i] = this.freshFlake();
    }
    for (let i = this.spray.length - 1; i >= 0; i--) {
      const p = this.spray[i];
      p.life -= dt;
      if (p.life <= 0) { this.spray.splice(i,1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 105 * dt;
    }
    for (let i=this.gifts.length-1; i>=0; i--) {
      const g=this.gifts[i];
      g.life-=dt;
      if (g.life<=0) { this.gifts.splice(i,1); continue; }
      g.x+=g.vx*dt; g.y+=g.vy*dt; g.vy+=133*dt; g.angle+=g.spin*dt;
    }
    for (let i=this.snowballs.length-1; i>=0; i--) {
      const ball=this.snowballs[i];
      if (!ball.to.visible) { this.snowballs.splice(i,1); continue; }
      ball.age+=dt;
      const t=Math.min(1,ball.age/ball.duration);
      ball.x=ball.x0+(ball.to.x-ball.x0)*t;
      ball.y=ball.y0+(ball.to.y-22-ball.y0)*t - 4*ball.arc*t*(1-t);
      if (t===1) {
        this.puff(ball.x,ball.y,18,'#8fbad5');
        this.snowballs.splice(i,1);
      }
    }
    // Subsequent snowfall gradually covers a trail left by the pointer.
    for (let i = 0; i < this.depth.length; i++) {
      const profile = this.ceiling * (.7 + .17 * Math.sin(i * .058) + .12 * Math.cos(i * .097));
      this.depth[i] += Math.max(0, profile - this.depth[i]) * .008 * dt;
    }
  }
}

function drawFlakes(ctx, field) {
  ctx.lineCap = 'round';
  for (const f of field.flakes) {
    const {x, y, radius} = f;
    ctx.beginPath();
    if (radius < 2.65) {
      ctx.arc(x, y, radius * .8, 0, Math.PI * 2);
      ctx.fillStyle = '#e1f4ff'; ctx.fill();
      ctx.strokeStyle = '#6499bb'; ctx.lineWidth = .9; ctx.stroke();
    } else {
      // Two strokes keep the crystal legible on both white panels and the dark banner.
      const angle = f.phase + field.clock * .18;
      for (let arm = 0; arm < 6; arm++) {
        const theta = angle + arm * Math.PI / 3;
        const dx = Math.cos(theta) * radius, dy = Math.sin(theta) * radius;
        ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy);
        ctx.moveTo(x + dx*.57 - dy*.22, y + dy*.57 + dx*.22);
        ctx.lineTo(x + dx*.39, y + dy*.39);
        ctx.lineTo(x + dx*.57 + dy*.22, y + dy*.57 - dx*.22);
      }
      ctx.strokeStyle = '#477fa7'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = '#c6ebff'; ctx.lineWidth = .72; ctx.stroke();
    }
  }
  for (const p of field.spray) {
    ctx.globalAlpha = Math.min(1, p.life * 3.2);
    ctx.fillStyle = p.accent || '#73a9cb';
    ctx.beginPath(); ctx.arc(p.x,p.y,p.radius,0,Math.PI*2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawGifts(ctx,field.gifts);
  for (const ball of field.snowballs) {
    ctx.beginPath(); ctx.arc(ball.x,ball.y,5,0,Math.PI*2);
    ctx.fillStyle='#f0fbff'; ctx.fill(); ctx.strokeStyle='#427b9f'; ctx.lineWidth=1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(ball.x+1,ball.y+1,2.7,.1,1.6);
    ctx.strokeStyle='#a0c7de'; ctx.stroke();
  }
}

function drawField(ctx, field) {
  const {width, height, depth, step} = field;
  ctx.clearRect(0, 0, width, height);
  drawFlakes(ctx, field);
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
  const tileSnow = createTileSnow(document.getElementById('mapGroups'));
  const sprinkle = (x,y,count) => field?.puff(x,y,count);
  const guests = createGuests(tileSnow,reduced);
  const currentChoice = () => choice === 'on' || (choice === null && !reduced.matches);
  const pageReady = () => !map?.hidden && !document.hidden && !document.body.classList.contains('menu-open') && !document.querySelector('dialog[open]');
  function size() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !ctx) return;
    tileSnow.invalidate();
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio); canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (field) field.resize(width,height); else field = new WinterField(width,height);
  }
  function tick(time) {
    if (!previous || time - previous >= 1000 / 28) {
      tileSnow.prepare();
      if (previous) field.advance(Math.min(.15,(time - previous) / 1000), tileSnow.land);
      guests.update(field);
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
    document.documentElement.classList.toggle('winter-snow-active',run);
    if (!run) {
      cancelAnimationFrame(frame); frame = 0; previous = 0; lastX = null;
      guests.hide();
      if (field?.visitor) field.visitor = null;
    }
    else if (!frame) { size(); if (field) frame = requestAnimationFrame(tick); }
  }
  for (const handle of handles) handle.addEventListener('click', () => {
    choice = currentChoice() ? 'off' : 'on';
    try { localStorage.setItem(key, choice); } catch {}
    sync();
  });
  function move(x, y) {
    if (!frame || !field) return;
    tileSnow.prepare();
    tileSnow.brush(x,y,sprinkle);
    if (y < field.height - field.ceiling - 20) { lastX = null; return; }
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
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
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
