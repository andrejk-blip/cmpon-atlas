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
  function say(line) {
    sign.textContent = line;
    button.setAttribute('aria-label', person.name + '. ' + line + ' Поприветствовать');
  }
  say(person.sign);
  button.append(sign,portrait); stage.append(button); document.body.append(stage);
  const actor = {stage,button,portrait,person,anchor,x:0,y:0,hits:0,lastReply:-1,visible:false};
  button.addEventListener('click', () => {
    const n = person.replies.length;
    actor.lastReply = (actor.lastReply + 1 + Math.floor(Math.random() * (actor.lastReply < 0 ? n : n-1))) % n;
    say(person.replies[actor.lastReply]); actor.hits++;
    greet(actor);
  });
  return actor;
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
    for (const actor of actors) { actor.animation?.cancel(); actor.stage.remove(); }
    actors = []; active = null;
    if (field) field.snowballs.length = 0;
  }
  function greet(actor) {
    if (!active || !actor.visible) return;
    active.until = Math.max(active.until,field.clock+2.5);
    actor.stage.classList.remove('is-leaving');
    gesture(actor,actor.person.motion,reduced.matches);
    field.celebrate(actor.x,actor.y-19,actor.person,actor.hits);
  }
  function place(actor) {
    const tile = actor.anchor.tile;
    const width = field.width;
    let x, y;
    if (tile) {
      const box = tile.isConnected && tile.getBoundingClientRect();
      if (box) { x = box.left + box.width/2; y = box.top; }
      actor.visible = Boolean(box && x > 56 && x < width-56 && y > 92 && y < field.height-12);
    } else {
      x = field.safeX(actor.anchor.fraction * width);
      y = field.surfaceAt(x) + 2;
      actor.visible = true;
    }
    actor.stage.hidden = !actor.visible;
    if (!actor.visible) return;
    // The clipping edge stays pinned to the bank or to the actual tile while scrolling.
    x = Math.round(x); y = Math.round(y);
    if (x !== actor.x) actor.stage.style.left = x+'px';
    if (y !== actor.y) actor.stage.style.top = y+'px';
    actor.x = x; actor.y = y;
  }
  function start(state) {
    hide(); active = state; number++;
    try { sessionStorage.setItem(key,String(number)); } catch {}
    const people = castForVisit(number);
    const pair = people.length === 2;
    const wantTile = pair || number % 2 === 1;
    const tile = wantTile ? tileSnow.pickAnchor() : null;
    const first = tile ? {tile} : {fraction:pair ? .26 : state.x/field.width};
    actors.push(createGuest(people[0],first,greet));
    place(actors[0]);
    if (pair) {
      // A separate bank on the far side stays visible even on a phone.
      const opposite = actors[0].x < field.width/2 ? .79 : .21;
      actors.push(createGuest(people[1],{fraction:opposite},greet));
      active.until = Math.max(active.until,field.clock + 10);
      nextThrow = field.clock + 1.25; shooter = 0;
    }
    for (const a of actors) {
      place(a);
      if (a.visible) field.puff(a.x,a.y-1,10);
    }
  }
  function update(world) {
    field = world;
    if (field.visitor !== active) {
      if (field.visitor) start(field.visitor);
      else hide();
    }
    if (!active) return;
    for (const a of actors) {
      place(a);
      a.stage.classList.toggle('is-leaving',active.until-field.clock < .55);
    }
    if (actors.length !== 2) return;
    // If the map is scrolled away during a duel, the first guest resurfaces in the opposite bank.
    const lead=actors[0], partner=actors[1];
    if (lead.anchor.tile && !lead.visible) {
      lead.anchor={fraction:partner.x < field.width/2 ? .79 : .21};
      lead.stage.dataset.origin='bank';
      place(lead);
      if (!reduced.matches) lead.button.animate([{transform:'translateY(105%)'},{transform:'translateY(0)'}],{duration:600});
    }
    if (field.clock < nextThrow || active.until-field.clock < 1.35) return;
    const from=actors[shooter], to=actors[1-shooter];
    gesture(from,'toss',reduced.matches);
    field.throwSnowball(from,to);
    shooter = 1-shooter;
    nextThrow = field.clock + 1.35;
  }
  return {hide,update};
}
