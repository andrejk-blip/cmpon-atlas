// Painted at display resolution so the little enamel pins stay crisp at any zoom.
const visitors = [
  { kind: 'snowman', name: 'Снеговик', signs: ['ГИС ЦАП'], reply: 'Лови снежок!' },
  { kind: 'fox', name: 'Лисичка', signs: ['Тёплых встреч!', 'Чудеса рядом!'], reply: 'Лисий поклон!' },
  { kind: 'penguin', name: 'Пингвин', signs: ['Лёгкого дня!', 'Вместе теплее!'], reply: 'Поехали!' },
  { kind: 'bird', name: 'Снегирь', signs: ['Время для чая!', 'Пусть повезёт!'], reply: 'Фью-фью!' },
];

function paintPortrait(canvas, kind) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.height = Math.round(72 * scale);
  ctx.scale(canvas.width / 72, canvas.height / 72);
  ctx.lineJoin = ctx.lineCap = 'round';
  const ink = '#243e49', cream = '#fff5d9', navy = '#254958', red = '#bc4c42';
  function shape(path, fill, stroke = ink, weight = 1.6) {
    const p = new Path2D(path);
    if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke(p); }
  }
  function oval(x, y, rx, ry, fill, outline = false) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = fill; ctx.fill();
    if (outline) { ctx.lineWidth = 1.5; ctx.strokeStyle = ink; ctx.stroke(); }
  }
  if (kind === 'snowman') {
    shape('M22 46L10 36L8 30 M12 38L6 37 M49 43L60 31L64 31 M59 33L58 27', null, '#79523b', 2.6);
    oval(35,51,18,16,'#d5eaf1',true); oval(32,49,13,12,'#fffdfa');
    oval(35,31,14,13,'#e3f3f7',true); oval(32,30,10,9,'#fffdfa');
    shape('M20 23L22 18L25 7Q32 4 41 8L43 19L48 21Q35 25 20 23Z',navy);
    shape('M24 15Q32 13 42 16L42 19Q33 17 23 19Z','#d9a761',null);
    shape('M23 40Q32 43 46 38L47 43L42 45L48 52L42 54L36 45Q29 47 22 44Z',red);
    oval(30,30,1.4,1.6,ink); oval(39,29,1.4,1.6,ink);
    shape('M35 32L47 32L35 36Z','#ef9852','#99633e',1);
    oval(34,51,1.6,1.7,navy); oval(35,58,1.6,1.7,navy); oval(26,34,2.5,1.3,'#edb9a7');
  } else if (kind === 'fox') {
    shape('M39 56Q50 54 48 41Q49 32 61 30Q69 47 60 57Q52 67 39 61Z','#d77939');
    shape('M49 39Q51 32 61 30Q64 36 64 41L59 39L56 44L54 40L50 43Z',cream,null);
    shape('M18 62Q17 45 30 38Q43 37 49 62Q39 67 18 62Z','#cf7035');
    shape('M15 30L13 9L28 18Q34 16 40 18L53 10L51 31L55 36L43 40L35 46L25 41L12 35Z','#e28b47');
    shape('M17 15L24 20L17 22Z M44 20L50 15L49 23Z','#573d3c',null);
    shape('M15 32Q24 31 34 37Q44 30 52 32L46 38L35 45L25 40Z',cream,null);
    shape('M32 36Q35 34 38 36L35 40Z',ink,null);
    shape('M22 29Q25 26 28 29 M40 29Q43 26 46 29',null,ink,1.8);
    shape('M21 43Q33 48 45 42L46 47L38 49L41 57L34 58L31 49L20 47Z','#397768');
    oval(22,62,5,2,navy); oval(39,62,5,2,navy);
  } else if (kind === 'penguin') {
    shape('M19 47Q7 54 10 47L19 34 M48 38Q57 39 64 31Q65 44 51 49',navy);
    oval(35,43,18,22,navy,true); oval(35,47,13,15,'#fff5dc');
    oval(35,29,15,14,navy,true); oval(31,31,7,6.5,cream); oval(39,31,7,6.5,cream);
    oval(31,29,1.4,1.7,ink); oval(40,29,1.4,1.7,ink);
    shape('M31 33Q35 30 40 33L35 37Z','#ed9e49',ink,1);
    shape('M20 24Q20 14 30 11Q40 8 45 18L48 23Q33 19 20 24Z','#d78754');
    oval(29,10,4,4.5,cream,true);
    shape('M20 21Q34 16 47 21L48 25Q34 21 19 26Z','#f5c583');
    shape('M21 40Q33 43 48 38L49 43L43 45L48 51L43 54L37 46L22 46Z','#a94a50');
    oval(26,64,7,2.4,'#e59a53',true); oval(43,64,7,2.4,'#e59a53',true);
  } else {
    shape('M9 61Q35 55 64 55 M48 56L56 49',null,'#815b40',2.7);
    oval(56,50,2.5,2.6,'#ba5243'); oval(60,53,2.1,2.2,'#dd765b');
    shape('M27 43L9 47L15 51L6 56Q18 57 32 52Z',navy);
    shape('M19 41Q22 26 38 25Q54 22 56 36Q60 47 48 53Q30 60 21 50Z','#db6a51');
    shape('M25 35Q33 21 44 24Q53 23 56 32L52 35L42 35L36 32Z',ink);
    shape('M19 43Q26 29 40 33Q36 44 19 49Z','#78919c');
    shape('M22 43L35 37 M23 46L33 41',null,'#d6e3dd',1.6);
    oval(48,28.5,1.25,1.3,'#fff'); shape('M55 30L62 33L55 35Z','#705142',ink,1.2);
    shape('M36 53L35 58L32 59 M43 53L43 56L40 58',null,ink,1.5);
    shape('M30 26Q30 15 39 14Q47 13 51 21L53 25Q42 22 31 29Z','#548d80');
    oval(38,13,3.7,3.7,cream,true);
    shape('M30 25Q41 19 52 23L53 26Q43 23 31 30Z','#e3d5a9');
  }
}

export function createGuests(onCatch) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'winter-guest'; button.hidden = true;
  const portrait = document.createElement('canvas');
  portrait.className = 'winter-portrait'; portrait.setAttribute('aria-hidden','true');
  const sign = document.createElement('span'); sign.className = 'winter-placard';
  button.append(portrait, sign); document.body.append(button);
  let current = null, turn = 0, preferredDock = 0;
  const docks = ['bottom-end','left','right','bottom-start'];
  function place() {
    if (!current || button.hidden) return;
    for (let offset = 0; offset < docks.length; offset++) {
      button.dataset.dock = docks[(preferredDock + offset) % docks.length];
      const box = button.getBoundingClientRect();
      const covered = [0.2,0.55,0.85].some(fx => [0.18,0.55,0.85].some(fy => {
        const stack = document.elementsFromPoint(box.left + box.width*fx, box.top + box.height*fy);
        return stack.some(el => !button.contains(el) && el.closest('a,button,input,select,.tiles,.legend'));
      }));
      if (!covered) return;
    }
    button.dataset.dock = docks[preferredDock];
  }
  function hide() { current = null; button.hidden = true; button.classList.remove('is-caught'); }
  function show(state) {
    current = state;
    const guest = visitors[turn % visitors.length];
    const round = Math.floor(turn / visitors.length);
    state.guest = guest;
    button.dataset.guest = guest.kind;
    preferredDock = (turn + round) % docks.length;
    turn++;
    sign.textContent = guest.signs[round % guest.signs.length];
    button.setAttribute('aria-label', guest.name + '. ' + sign.textContent + '. Поприветствовать');
    button.classList.remove('is-caught');
    paintPortrait(portrait,guest.kind);
    button.hidden = false;
    button.classList.add('is-placing');
    place();
    button.classList.remove('is-placing');
  }
  button.addEventListener('click', () => {
    if (!current || current.caught) return;
    current.caught = true;
    sign.textContent = current.guest.reply;
    button.setAttribute('aria-label', current.guest.name + '. ' + current.guest.reply);
    button.classList.add('is-caught');
    const box = portrait.getBoundingClientRect();
    onCatch(box.left + box.width / 2, box.top + box.height / 2, current.guest.kind);
  });
  return { hide, update(state) {
    if (state && current !== state) show(state);
    else if (!state && current) hide();
  } };
}
