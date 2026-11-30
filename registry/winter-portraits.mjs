export function paintPortrait(canvas, kind) {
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
  } else if (kind === 'bird') {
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
  } else if (kind === 'hare') {
    oval(34,50,15,16,'#dce9ed',true); oval(20,54,5,5,cream,true);
    shape('M26 33Q13 3 21 4Q29 4 32 28 M35 28Q38 2 45 4Q49 10 40 32','#f4f8f6');
    shape('M22 10L29 27 M42 10L38 26',null,'#d5a8a6',2.4);
    oval(34,35,14,12,'#f6f8f5',true);
    oval(29,34,1.4,2,ink); oval(39,34,1.4,2,ink); oval(34,38,1.9,1.4,'#c67e79');
    shape('M22 44Q31 49 45 43L45 48L40 50L43 56L37 57L34 50L22 49Z','#489385');
    oval(24,63,7,3,'#eff4f3',true); oval(43,63,7,3,'#eff4f3',true);
  } else if (kind === 'bear') {
    oval(34,51,19,16,'#a77354',true); oval(19,24,7,7,'#865c49',true); oval(48,24,7,7,'#865c49',true);
    oval(34,33,19,16,'#b88662',true); oval(34,38,10,7,'#ead1a1');
    oval(27,31,1.6,1.8,ink); oval(42,31,1.6,1.8,ink); oval(34,35,3.6,2.6,ink);
    shape('M34 37L34 40L31 41 M34 40L37 41',null,ink,1.1);
    shape('M17 46Q33 51 50 44L50 49L42 52L45 59L39 60L35 53L18 51Z','#b35749');
    oval(25,63,7,3,'#805c49',true); oval(43,63,7,3,'#805c49',true);
  } else if (kind === 'owl') {
    shape('M14 28L15 12L27 20Q34 17 41 20L54 11L54 28Q59 50 46 61Q34 68 22 59Q12 48 14 28Z','#927356');
    shape('M18 39Q18 52 29 59L25 44 M51 40Q50 51 42 56L45 42','#745f50');
    oval(26,32,9,10,'#f5e4ba',true); oval(43,32,9,10,'#f5e4ba',true);
    oval(27,32,3,4,navy); oval(42,32,3,4,navy); oval(28,31,1,1,'white'); oval(43,31,1,1,'white');
    shape('M31 38L38 38L35 43Z','#d39a51'); shape('M27 48L30 51L33 48 M35 53L38 56L41 53',null,cream,1.7);
    shape('M25 60L23 64M29 60L28 64M41 60L40 64M45 59L45 63',null,'#b9854d',2);
  } else if (kind === 'deer') {
    shape('M24 25L18 16L17 5M19 18L11 14L9 9M18 12L23 8 M43 25L51 15L52 4M51 15L59 10L60 6M51 11L47 7',null,'#795a47',3.4);
    shape('M24 28Q13 16 8 22Q10 30 23 33 M43 29Q55 16 61 21Q61 29 46 33','#b98660');
    oval(34,53,14,13,'#a47757',true); oval(34,34,14,15,'#bd8c62',true);
    oval(34,41,9,6,'#f2dab4'); oval(34,38,4,3,'#b74740',true); oval(28,32,1.4,1.9,ink); oval(40,32,1.4,1.9,ink);
    shape('M23 47L45 46L46 50L39 52L42 59L36 60L33 52L22 51Z','#45857e');
    shape('M26 61L25 66 M41 61L42 66',null,navy,3);
  } else if (kind === 'squirrel') {
    shape('M32 56Q52 52 46 34Q39 11 53 8Q66 4 67 22Q66 27 62 31Q63 24 59 23Q57 32 62 40Q66 63 37 63Z','#c76b39');
    shape('M53 12Q61 9 63 19 M57 35Q63 48 55 53',null,'#e59c62',2);
    oval(32,51,14,14,'#d68449',true); oval(28,52,7.5,9.5,'#f4d6a6');
    shape('M18 30L20 13L27 23L35 22L42 12L42 31Q45 43 31 45Q19 43 16 36L12 34Z','#da8a4e');
    oval(20,34,2,1.7,ink); oval(26,30,1.5,1.7,ink); oval(37,29,1.4,1.7,ink);
    shape('M20 44Q30 46 39 42L41 47L28 50L19 48Z','#4c8396'); oval(25,64,7,2.7,'#926044',true);
  } else if (kind === 'seal') {
    shape('M17 53Q13 45 19 33Q21 17 37 19Q53 18 53 34Q51 40 46 43Q51 53 57 51L61 43Q64 42 64 49L69 47Q71 60 58 62Q31 69 17 56Z','#a3bfcd');
    oval(33,37,12,6,'#e5eeec'); oval(27,30,2,2.4,ink); oval(41,30,2,2.4,ink); oval(34,35,2.8,1.9,ink);
    shape('M21 36L12 34M22 39L11 40M46 35L55 32M45 38L56 39',null,navy,1.2);
    shape('M25 23Q23 14 29 10Q38 6 43 16L46 22Z','#a9505e'); oval(31,9,3,3,cream,true);
    shape('M24 22Q33 17 46 21L46 25Q34 22 24 26Z','#e6c998');
    shape('M27 50Q19 54 16 60Q25 62 33 55','#8daaba');
  }
}
