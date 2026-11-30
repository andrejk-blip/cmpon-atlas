import {drawGifts} from './winter-gifts.mjs?v=20261130';
import {createGuests} from './winter-guests.mjs?v=85e139fd988d';
import {createTileSnow} from './winter-tiles.mjs?v=e2aff75f70bb';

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
    this.snowProfile = Float32Array.from({length: bins}, (_, i) =>
      this.ceiling * (.7 + .17 * Math.sin(i * .058) + .12 * Math.cos(i * .097)));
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
      const profile = this.snowProfile[i];
      this.depth[i] += Math.max(0, profile - this.depth[i]) * .008 * dt;
    }
  }
}

// A small sheet stores the original two-tone shapes in several sizes and orientations.
// Rotation repeats every 60 degrees for a six-armed crystal.
const sizes = [1.35, 1.8, 2.35, 2.75, 3.25, 3.8, 4.35];
const angles = 8, cell = 12;
function makeFlakeSheet() {
  const scale = 2;
  const sheet = document.createElement('canvas');
  sheet.width = cell * angles * scale;
  sheet.height = cell * sizes.length * scale;
  const brush = sheet.getContext('2d');
  brush.scale(scale,scale);
  brush.lineCap = 'round';
  for (const [row,radius] of sizes.entries()) {
    for (let phase=0; phase<angles; phase++) {
      const x = (phase+.5)*cell, y = (row+.5)*cell;
      brush.beginPath();
      if (row < 3) {
        brush.arc(x,y,radius*.8,0,Math.PI*2);
        brush.fillStyle='#e1f4ff'; brush.fill();
        brush.strokeStyle='#6499bb'; brush.lineWidth=.9; brush.stroke();
      } else {
        for (let arm=0; arm<6; arm++) {
          const theta=(phase/angles+arm)*Math.PI/3;
          const dx=Math.cos(theta)*radius, dy=Math.sin(theta)*radius;
          brush.moveTo(x,y); brush.lineTo(x+dx,y+dy);
          brush.moveTo(x+dx*.57-dy*.22,y+dy*.57+dx*.22);
          brush.lineTo(x+dx*.39,y+dy*.39);
          brush.lineTo(x+dx*.57+dy*.22,y+dy*.57-dx*.22);
        }
        brush.strokeStyle='#477fa7'; brush.lineWidth=1.8; brush.stroke();
        brush.strokeStyle='#c6ebff'; brush.lineWidth=.72; brush.stroke();
      }
    }
  }
  return sheet;
}
function drawFlakes(ctx, field, sheet) {
  const sourceCell = sheet.width/angles;
  for (const f of field.flakes) {
    const row = f.radius < 2.65 ? Math.min(2,Math.floor((f.radius-1.3)/.45))
                                : Math.min(6, 3+Math.floor((f.radius-2.65)/.45));
    const phase = Math.floor((f.phase+field.clock*.18)*(angles*3/Math.PI)) % angles;
    ctx.drawImage(sheet, phase*sourceCell,row*sourceCell,sourceCell,sourceCell,
                  f.x-cell/2,f.y-cell/2,cell,cell);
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

function drawBank(ctx, field, height) {
  const {width, depth, step} = field;
  ctx.clearRect(0, 0, width, height);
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
  let field = null, frame = 0, previous = 0, lastX = null, nextPaint = 0;
  let sheet, bank, bankContext, bankHeight, ratio, bankTime = -1;
  let pointer = null, resizePending = false;
  const tileSnow = createTileSnow(document.getElementById('mapGroups'));
  const sprinkle = (x,y,count) => field?.puff(x,y,count);
  const guests = createGuests(tileSnow,reduced);
  const currentChoice = () => choice === 'on' || (choice === null && !reduced.matches);
  const pageReady = () => !map?.hidden && !document.hidden && !document.body.classList.contains('menu-open') && !document.querySelector('dialog[open]');
  function size() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !ctx) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1300000/(width*height)));
    if (field?.width === width && field.height === height && ratio === pixelRatio) return;
    ratio = pixelRatio;
    tileSnow.invalidate();
    canvas.width = Math.round(width * pixelRatio); canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (field) field.resize(width,height); else field = new WinterField(width,height);
    sheet ??= makeFlakeSheet();
    bank ??= document.createElement('canvas');
    bankHeight = field.ceiling + 3;
    bank.width = canvas.width; bank.height = Math.ceil(bankHeight*ratio);
    bankContext = bank.getContext('2d');
    bankContext.setTransform(ratio,0,0,ratio,0,0);
    bankTime = -1;
  }
  function tick(time) {
    if (resizePending) { resizePending=false; size(); }
    const paint = time + .5 >= nextPaint;
    if (paint) tileSnow.prepare();
    flushPointer();
    if (paint) {
      if (previous) field.advance(Math.min(.15,(time - previous)/1000),tileSnow.land);
      previous = time;
      const interval = 1000/30;
      // Keep the deadline aligned to the display. Reset after a long suspended frame.
      nextPaint = nextPaint && time - nextPaint < interval ? nextPaint+interval : time+interval;
    }
    // DOM actors track scrolling at display cadence independently of the canvas.
    if (paint || field.visitor) guests.update(field);
    if (paint) {
      ctx.clearRect(0,0,field.width,field.height);
      drawFlakes(ctx,field,sheet);
      if (bankTime < 0 || field.clock-bankTime >= .2) {
        drawBank(bankContext,field,bankHeight);
        bankTime = field.clock;
      }
      ctx.drawImage(bank,0,field.height-bankHeight,field.width,bank.height/ratio);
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
      cancelAnimationFrame(frame); frame = 0; previous = 0; nextPaint = 0; lastX = null; pointer = null;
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
    tileSnow.brush(x,y,sprinkle);
    if (y < field.height - field.ceiling - 20) { lastX = null; return; }
    if (field.shovel(x,y,lastX)) bankTime = -1;
    lastX = x;
  }
  const queueMove = (x,y) => { if (frame) pointer={x,y}; };
  window.addEventListener('pointermove', event => queueMove(event.clientX,event.clientY), {capture:true,passive:true});
  function flushPointer() {
    if (!pointer) return;
    tileSnow.prepare();
    move(pointer.x,pointer.y);
    pointer = null;
  }
  window.addEventListener('pointerdown', event => {
    flushPointer();
    lastX = null;
    queueMove(event.clientX,event.clientY);
    flushPointer();
  }, {capture:true,passive:true});
  const endStroke = () => { flushPointer(); lastX = null; };
  window.addEventListener('pointercancel',endStroke,{passive:true}); window.addEventListener('pointerup',endStroke,{passive:true});
  window.addEventListener('touchmove', event => {
    if (event.touches.length === 1) queueMove(event.touches[0].clientX,event.touches[0].clientY);
  }, {capture:true,passive:true});
  window.addEventListener('resize', () => { if (!canvas.hidden) resizePending = true; });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { choice = normalize(event.newValue); sync(); }
  });
  reduced.addEventListener('change',sync); document.addEventListener('visibilitychange',sync);
  const observer = new MutationObserver(sync);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  if (map) observer.observe(map,{attributes:true,attributeFilter:['hidden']});
  for (const dialog of document.querySelectorAll('dialog')) observer.observe(dialog,{attributes:true,attributeFilter:['open']});
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); frame = 0; previous = 0; nextPaint = 0; pointer = null; });
  window.addEventListener('pageshow',sync);
  sync();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, {once:true});
  else setup();
}
