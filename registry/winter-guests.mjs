import {paintPortrait} from './winter-portraits.mjs?v=20261130';

// The first sign introduces the guest. Clicks deal a different line each time.
export const cast = [
  {kind:'snowman', name:'Снеговик', sign:'ГИС ЦАП', replies:['Лови снежок!', 'Слепим ещё один?', 'Снежный привет!', 'Сугроб на славу!'], gift:'snow', color:'#528cb4', motion:'toss'},
  {kind:'fox', name:'Лисичка', sign:'Тёплых встреч!', replies:['Следы ведут к чаю!', 'Я тут хвостиком смела!', 'А ты меня нашёл!', 'Тихо, я в засаде!'], gift:'paw', color:'#c17b48', motion:'bow'},
  {kind:'penguin', name:'Пингвин', sign:'Лёгкого скольжения!', replies:['Поехали!', 'Селёдка на удачу!', 'Ещё кружок?', 'Мой лучший вираж!'], gift:'fish', color:'#478da0', motion:'skate'},
  {kind:'bird', name:'Снегирь', sign:'Песню в подарок?', replies:['Фью-фью!', 'Это твой куплет!', 'А теперь припев!', 'Рябина созрела!'], gift:'note', color:'#bd5f59', motion:'flutter'},
  {kind:'hare', name:'Заяц', sign:'Прыгнем выше?', replies:['Прыг да скок!', 'Морковку за ловкость!', 'Уши по ветру!', 'Ещё один рекорд!'], gift:'carrot', color:'#c47b40', motion:'hop'},
  {kind:'bear', name:'Медведь', sign:'Мёда к чаю?', replies:['Держи ложечку!', 'С липовым вкуснее!', 'Поделюсь последним!', 'Ещё по чашке?'], gift:'honey', color:'#b68731', motion:'bow'},
  {kind:'owl', name:'Сова', sign:'Звёзды посчитаем?', replies:['Одна тебе!', 'Нашла созвездие!', 'Угу, загадал?', 'Полярная на месте!'], gift:'star', color:'#a18846', motion:'flutter'},
  {kind:'deer', name:'Олень', sign:'Счастливой тропы!', replies:['За мной по следу!', 'Хвою чувствуешь?', 'Через лес быстрее!', 'До ёлки рукой подать!'], gift:'sprig', color:'#43816a', motion:'hop'},
  {kind:'squirrel', name:'Белка', sign:'Орех про запас?', replies:['Лови фундук!', 'В дупле ещё есть!', 'Вот самый хрустящий!', 'Этот с сюрпризом!'], gift:'nut', color:'#a66c41', motion:'toss'},
  {kind:'seal', name:'Тюлень', sign:'Всем мягкой посадки!', replies:['Буль-буль!', 'Пузырёк на удачу!', 'Ныряем вместе?', 'Я на льдинке жду!'], gift:'bubble', color:'#538fae', motion:'skate'},
];

export function castForVisit(number, random = Math.random) {
  const lead = (number - 1 + 3 * Math.floor((number - 1) / cast.length)) % cast.length;
  if (number % 10 !== 0) return [cast[lead]];
  const partner = (lead + 1 + Math.floor(random() * (cast.length - 1))) % cast.length;
  return [cast[lead], cast[partner]];
}

const riseDuration = 440;
const sinkDuration = 540;
const tilt = 2 * Math.PI / 180; // Matches the placard's two-degree tilt.
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function createGuest(person, anchor, greet) {
  const stage = document.createElement('div');
  stage.className = 'winter-snow-hole';
  stage.dataset.origin = anchor.tile ? 'tile' : 'bank';
  const button = document.createElement('button');
  button.className = 'winter-guest'; button.type = 'button'; button.dataset.guest = person.kind;
  const portrait = document.createElement('canvas');
  portrait.className = 'winter-portrait'; portrait.setAttribute('aria-hidden','true');
  paintPortrait(portrait,person.kind);
  const sign = document.createElement('span');
  sign.className = 'winter-placard';
  const actor = {stage,button,portrait,sign,person,anchor,x:NaN,y:NaN,hits:0,lastReply:-1,measure:true};
  function say(line) {
    sign.textContent = line;
    button.setAttribute('aria-label', person.name + '. ' + line + ' Поприветствовать');
    actor.measure = true;
  }
  say(person.sign);
  button.append(sign,portrait); stage.append(button); document.body.append(stage);
  if (window.ResizeObserver) {
    actor.observer = new ResizeObserver(() => { actor.measure = true; });
    actor.observer.observe(sign);
    actor.observer.observe(portrait);
  }
  button.addEventListener('click', () => {
    const n = person.replies.length;
    actor.lastReply = (actor.lastReply + 1 + Math.floor(Math.random() * (actor.lastReply < 0 ? n : n-1))) % n;
    say(person.replies[actor.lastReply]); actor.hits++;
    greet(actor);
  });
  return actor;
}

// Reverse the running motion in place on a greeting during departure.
function surface(actor, up, reduced, restart = false) {
  if (!restart && actor.up === up && actor.reduced === reduced) return;
  actor.up = up; actor.reduced = reduced;
  if (reduced || !actor.button.animate) {
    actor.rise?.cancel(); actor.rise = null;
    actor.button.style.transform = up ? 'none' : 'translateY(calc(100% + 10px))';
    return;
  }
  if (!actor.rise) {
    actor.rise = actor.button.animate([
      {transform:'translate3d(0,calc(100% + 10px),0)'}, {transform:'translate3d(0,0,0)'}
    ], {duration:riseDuration, easing:'cubic-bezier(.18,.55,.31,1)', fill:'both'});
  }
  if (restart) actor.rise.currentTime = 0;
  actor.rise.playbackRate = up ? 1 : -riseDuration / sinkDuration;
  actor.rise.play();
}

const gestures = {
  toss:['rotate(-15deg) scale(.96,.92)','translateY(-6px) rotate(11deg)'],
  bow:['rotate(-10deg) scale(1.08,.84)','translateY(-3px) rotate(5deg)'],
  skate:['translateX(-7px) rotate(-9deg)','translateX(8px) rotate(9deg)'],
  flutter:['translate(2px,-9px) rotate(-6deg)','translate(-3px,-5px) rotate(6deg)'],
  hop:['scale(1.08,.88)','translateY(-12px) rotate(4deg)'],
};
function gesture(actor, name, reduced) {
  if (reduced) return;
  actor.animation?.cancel();
  actor.animation = actor.portrait.animate(['none',...gestures[name],'none'].map(transform=>({transform})),
    {duration:520,easing:'ease-in-out'});
}

export function createGuests(tileSnow, reduced) {
  let active = null, field = null, actors = [], nextThrow = 0, shooter = 0;
  // Count appearances across map reloads in this tab, including visits prompted by shovelling.
  const key = 'sutr.winter.visits.v2';
  let number = 0;
  try {
    const saved = Number(sessionStorage.getItem(key));
    if (Number.isSafeInteger(saved) && saved >= 0) number = saved;
  } catch {}

  function hide() {
    for (const actor of actors) {
      actor.observer?.disconnect(); actor.rise?.cancel(); actor.animation?.cancel(); actor.stage.remove();
    }
    actors = []; active = null;
    if (field) field.snowballs.length = 0;
  }
  function greet(actor) {
    if (!active) return;
    active.until = Math.max(active.until,field.clock+2.5);
    layoutGuests();
    gesture(actor,actor.person.motion,reduced.matches);
    field.celebrate(actor.x,actor.y-19,actor.person,actor.hits);
  }
  function layoutGuests() {
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0;
    const width = Math.min(field.width-left, viewport?.width ?? field.width);
    const bottom = Math.min(field.height, top + (viewport?.height ?? field.height));
    const right = left + width, middle = left + width / 2;
    const pair = actors.length === 2;
    const pad = Math.min(width / 12, 8);
    // Pinch zoom can leave too few CSS pixels for two wrapped signs above their portraits.
    // Scale only to fit that window, keeping the lettering at least its normal apparent size.
    const zoom = Math.max(1,viewport?.scale ?? 1);
    const scale = Math.max(1 / zoom, Math.min(1, width / (pair ? 260 : 150), (bottom-top) / 145));
    const signMax = Math.max(1, Math.min(228, ((pair ? width / 2 : width) - 2 * pad) / scale));
    const up = active.until - field.clock > sinkDuration/1000;
    // The sign's measured border box includes wrapped replies, font changes and browser zoom.
    for (const actor of actors) {
      if (actor.signMax !== signMax) {
        actor.stage.style.setProperty('--sign-max',signMax+'px');
        actor.signMax=signMax; actor.measure=true;
      }
      if (actor.measure) {
        const w = actor.sign.offsetWidth, h = actor.sign.offsetHeight;
        actor.halfSign = (Math.cos(tilt)*w + Math.sin(tilt)*h)/2;
        actor.headroom = actor.button.offsetHeight + (Math.cos(tilt)*h + Math.sin(tilt)*w-h)/2 + 5;
        actor.figure = actor.portrait.offsetWidth;
        actor.measure = false;
      }
    }
    let firstX;
    for (const actor of actors) {
      let x, y, restart = false;
      const tile = actor.anchor.tile;
      if (tile) {
        const box = tile.isConnected && tile.getBoundingClientRect();
        if (box && box.width && box.height) {
          x = box.left + box.width / 2; y = box.top;
        }
        if (!(x >= left + scale*actor.figure/2 && x <= right - scale*actor.figure/2 &&
              y >= top + scale*actor.headroom && y < bottom - 4)) {
          // A removed or scrolled-out tile cannot hold a readable sign. Emerge anew from the bank.
          actor.anchor = {fraction:pair ? .26 : clamp(((x ?? middle)-left)/width,.15,.85)};
          actor.stage.dataset.origin='bank'; actor.measure = true; restart = true;
        }
      }
      if (!actor.anchor.tile) {
        let fraction = actor.anchor.fraction;
        if (pair && firstX !== undefined) fraction = firstX < middle ? .79 : .21;
        const inset = Math.min(scale*actor.figure / 2 + 3, width / 2);
        x = clamp(left + fraction * width, left + inset, right - inset);
        y = Math.min(field.surfaceAt(x) + 2, bottom - 1);
      }
      let min = left, max = right;
      if (pair) {
        if (x < middle) max = middle; else min = middle;
      }
      const halfSign = scale * actor.halfSign;
      const shift = (clamp(x, min+pad+halfSign, max-pad-halfSign) - x) / scale;
      if (actor.shift !== shift) {
        actor.stage.style.setProperty('--sign-shift',shift+'px'); actor.shift = shift;
      }
      // Pin to the actual snow surface using fractional CSS pixels during scroll and pinch zoom.
      if (x !== actor.x || y !== actor.y || scale !== actor.scale) {
        actor.stage.style.transform = 'translate3d('+x+'px,'+y+'px,0) scale('+scale+') translate(-50%,-100%)';
        actor.x = x; actor.y = y; actor.scale = scale;
      }
      surface(actor,up,reduced.matches,restart);
      if (firstX === undefined) firstX=x;
    }
  }
  function start(state) {
    hide(); active = state; number++;
    try { sessionStorage.setItem(key,String(number)); } catch {}
    const people = castForVisit(number);
    const pair = people.length === 2;
    const tile = pair || number % 2 === 1 ? tileSnow.pickAnchor() : null;
    const first = tile ? {tile} : {fraction:pair ? .26 : state.x/field.width};
    actors.push(createGuest(people[0],first,greet));
    if (pair) {
      actors.push(createGuest(people[1],{fraction:.79},greet));
      active.until = Math.max(active.until,field.clock + 10);
      nextThrow = field.clock + 1.25; shooter = 0;
    }
    layoutGuests();
    for (const actor of actors) field.puff(actor.x,actor.y-1,10);
  }
  function update(world) {
    field = world;
    if (field.visitor !== active) {
      if (field.visitor) start(field.visitor);
      else hide();
      return;
    }
    if (!active) return;
    layoutGuests();
    if (actors.length !== 2 || field.clock < nextThrow || active.until-field.clock < 1.35) return;
    const from=actors[shooter], to=actors[1-shooter];
    gesture(from,'toss',reduced.matches);
    field.throwSnowball(from,to);
    shooter = 1-shooter;
    nextThrow = field.clock + 1.35;
  }
  return {hide,update};
}
