(() => {
  const title = document.getElementById('viewTitle');
  const hero = title?.closest('.intro');
  const map = document.getElementById('mapView');
  if (!hero || !map || hero.querySelector('.solstice-scene')) return;

  const sky = document.createElement('canvas');
  sky.className = 'solstice-sky';
  sky.setAttribute('aria-hidden', 'true');

  const scene = document.createElement('div');
  scene.className = 'solstice-scene';
  const globe = document.createElement('button');
  globe.type = 'button';
  globe.className = 'solstice-globe';
  globe.setAttribute('aria-label', 'Встряхнуть ёлочный шар');
  globe.title = 'Встряхнуть ёлочный шар';
  const illustration = document.createElement('img');
  illustration.src = 'assets/winter-bauble.webp';
  illustration.alt = '';
  illustration.width = 512;
  illustration.height = 512;
  illustration.draggable = false;
  const dust = document.createElement('span');
  dust.className = 'solstice-dust';
  dust.setAttribute('aria-hidden', 'true');
  const sparkles = [[26,35,12],[45,23,7],[71,38,9],[61,53,11],[38,59,6],[48,70,8],[74,75,12],[24,78,9]];
  sparkles.forEach(([x, y, size], i) => {
    const spark = document.createElement('i');
    spark.className = 'solstice-spark';
    for (const [key, value] of Object.entries({x:x+'%',y:y+'%',s:size+'px',d:i*.065+'s'})) {
      spark.style.setProperty('--'+key, value);
    }
    dust.append(spark);
  });
  globe.append(illustration, dust);
  scene.append(globe);
  title.parentElement.classList.add('solstice-intro');
  hero.append(sky, scene);

  let glowTimer;
  globe.addEventListener('click', () => {
    if (globe.classList.contains('is-lit')) return;
    globe.classList.add('is-lit');
    glowTimer = window.setTimeout(() => globe.classList.remove('is-lit'), 1850);
  });

  // Static marks and contour lines echo the registry map at the edge of the winter sky.
  const ctx = sky.getContext('2d');
  function paintSky() {
    const width = hero.clientWidth;
    const height = hero.clientHeight;
    if (!ctx || !width || !height || map.hidden) return;
    const cordLength = Math.max(0, (globe.clientHeight - globe.clientWidth) / 2) + 6;
    globe.style.setProperty('--cord-length', cordLength + 'px');
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    sky.width = Math.round(width * ratio);
    sky.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    const narrow = width < 500;

    for (let i = 0; i < 7; i++) {
      const offset = i * (narrow ? 4 : 5);
      ctx.beginPath();
      ctx.moveTo(width * .28, height + 6 + offset);
      ctx.bezierCurveTo(width*.46,height*.84+offset,width*.48,height*.68+offset,width*.61,height*.74+offset);
      ctx.bezierCurveTo(width*.74,height*.81+offset,width*.8,height*.94+offset,width*1.04,height*.65+offset);
      ctx.strokeStyle = i === 2 ? 'rgba(218,201,153,.28)' : 'rgba(148,194,182,.16)';
      ctx.lineWidth = i === 2 ? 1 : .75;
      ctx.stroke();
    }

    const fractional = n => n - Math.floor(n);
    const points = Math.round(width / 16);
    for (let i = 1; i <= points; i++) {
      const x = fractional(Math.sin(i * 41.17) * 16553);
      const y = fractional(Math.sin(i * 67.83) * 6343);
      ctx.fillStyle = 'rgba(238,230,201,' + (x < .48 ? .19 : .35 + .3 * y) + ')';
      ctx.beginPath();
      ctx.arc(x * width, y * height, i % 6 === 0 ? .97 : .62, 0, Math.PI*2);
      ctx.fill();
    }

    const constellation = [[.566,.22],[.61,.17],[.638,.295],[.683,.26],[.714,.12]];
    ctx.beginPath();
    constellation.forEach(([x,y],i) => i ? ctx.lineTo(x*width,y*height) : ctx.moveTo(x*width,y*height));
    ctx.strokeStyle = 'rgba(209,197,147,.28)';
    ctx.lineWidth = .65;
    ctx.stroke();
    for (const [x,y] of constellation) {
      ctx.beginPath();
      ctx.arc(x*width,y*height,1.3,0,Math.PI*2);
      ctx.fillStyle = 'rgba(247,223,157,.74)';
      ctx.fill();
    }
  }

  function updateVisibility() {
    hero.classList.toggle('winter-hero', !map.hidden);
    if (!map.hidden) paintSky();
    else {
      clearTimeout(glowTimer);
      globe.classList.remove('is-lit');
    }
  }
  new MutationObserver(updateVisibility).observe(map, {attributes:true, attributeFilter:['hidden']});
  if ('ResizeObserver' in window) new ResizeObserver(paintSky).observe(hero);
  else window.addEventListener('resize', paintSky);
  updateVisibility();
})();
