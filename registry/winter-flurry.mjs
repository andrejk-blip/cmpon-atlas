// The collision model and the compositor use the same flight. Positions are CSS pixels.
export function freshSnowFlake(width, height, scatter, random) {
  const radius = 1.65 + random() ** 1.4 * 2.7;
  const x = random() * width;
  const y = scatter ? random() * Math.max(1,height-12) : -6;
  return {x,y,startX:x,startY:y,age:0,radius,speed:16+radius*8.8,phase:random()*2*Math.PI};
}

function horizontal(f,t) {
  return f.startX + 2.7*t + 11*(Math.cos(f.phase)-Math.cos(f.phase+.6*t));
}

export function advanceSnowFlake(f, seconds) {
  f.age += seconds;
  f.x = horizontal(f,f.age);
  f.y = f.startY + f.speed*f.age;
}

export function settleSnow(depth, center, ceiling) {
  for (let j=Math.max(0,center-2); j<=Math.min(depth.length-1,center+2); j++) {
    const weight = 1-Math.abs(j-center)/3;
    depth[j] = Math.min(ceiling,depth[j]+weight*.86);
  }
}

export function fillBank(depth, profile, dt) {
  // Small flakes accumulate between visible impacts. A cleared trough fills gradually.
  const fraction = 1-Math.exp(-.025*dt);
  for (let i=0; i<depth.length; i++) {
    depth[i] += Math.max(0,profile[i]-depth[i])*fraction;
  }
}

function trajectory(f,height) {
  const duration = Math.max(.25,(height+8-f.startY)/f.speed);
  const count = Math.max(1,Math.ceil(duration/.9));
  const frames = Array.from({length:count+1}, (_,i) => {
    const t = duration*i/count;
    const x = horizontal(f,t);
    const y = f.startY+f.speed*t;
    return {transform:'translate3d('+x.toFixed(3)+'px,'+y.toFixed(3)+'px,0)'};
  });
  return {frames,duration};
}

export class SnowfallLayer {
  constructor() {
    this.element = document.createElement('div');
    this.element.className = 'winter-fall-layer';
    this.element.setAttribute('aria-hidden','true');
    this.element.hidden = true;
    this.sprites = [];
  }
  setVisible(visible) {
    if (this.element.hidden === !visible) return;
    this.element.hidden = !visible;
    for (const sprite of this.sprites) {
      if (!sprite.animation) continue;
      if (visible) sprite.animation.play();
      else sprite.animation.pause();
    }
  }
  sync(flakes,height) {
    while (this.sprites.length>flakes.length) {
      const old=this.sprites.pop();
      old.animation?.cancel(); old.node.remove();
    }
    for (let i=0; i<flakes.length; i++) {
      const f=flakes[i];
      let sprite=this.sprites[i];
      if (!sprite) {
        const node=document.createElement('i');
        node.className='winter-fall-flake';
        this.element.append(node);
        this.sprites.push(sprite={node});
      }
      if (sprite.flake===f) continue;
      const {node}=sprite;
      sprite.flake=f;
      sprite.animation?.cancel();
      const diameter=f.radius<2.8 ? Math.round(f.radius*2.1) : Math.round(f.radius*2.5);
      node.classList.toggle('crystal',f.radius>=2.8);
      node.style.width=diameter+'px'; node.style.height=diameter+'px';
      node.style.left=-diameter/2+'px'; node.style.top=-diameter/2+'px';
      const {frames,duration}=trajectory(f,height);
      sprite.animation=node.animate(frames,{duration:duration*1000,easing:'linear',fill:'both'});
      sprite.animation.currentTime=f.age*1000;
      if (this.element.hidden) sprite.animation.pause();
    }
  }
}
