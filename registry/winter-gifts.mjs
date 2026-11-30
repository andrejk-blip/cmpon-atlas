// Tiny two-colour tokens. Paths are compiled once, not per particle or frame.
const shapes = {
  snow: ['M-5 0L-2-4L2-5L5-2L5 2L2 5L-2 4Z','M-2-2Q0-4 2-2'],
  paw: ['M-3 2Q0-4 3 1Q6 6 1 5Q-5 7-3 2Z M-5-1a1.45 2 0 1 0 0-.1Z M-2-4a1.4 2 0 1 0 0-.1Z M1-4a1.4 2 0 1 0 0-.1Z M4-2a1.4 2 0 1 0 0-.1Z','M-1 2L0 1'],
  fish: ['M-6 0Q-1-7 4-1L7-4L7 4L4 1Q-1 7-6 0Z','M-3-1L-2-1 M0-2Q2 0 0 2'],
  note: ['M-2 3V-5L5-7V1Q6 4 3 4Q0 4 1 2Q2 0 4 1V-4L0-3V4Q0 7-3 7Q-6 7-5 5Q-5 3-2 3Z',''],
  carrot: ['M-5 6Q-2-3 1-4Q6-4 5 0Q3 3-5 6Z','M2-4L2-7 M4-4L7-6 M0 0L2 1'],
  honey: ['M-5-2L-3-5L3-5L5-2V4Q0 7-5 4Z','M-4-2L4-2 M-2 1L2 1'],
  star: ['M0-7L2-2L7-2L3 1L4 6L0 3L-5 6L-3 1L-7-2L-2-2Z','M0-4L-1-1'],
  sprig: ['M0-7L4-2H2L6 2H3L7 5H1V7H-1V5H-6L-3 2H-5L-2-2H-4Z','M0-2V3'],
  nut: ['M-5-2Q-5 4 0 7Q6 3 5-2Q0-4-5-2Z M-6-2Q-5-6 0-6Q5-6 6-2Z','M0-6L2-8 M-3 0Q-3 2-1 3'],
  bubble: ['M0-5.4A5.4 5.4 0 1 1-.01-5.4Z','M-3 0Q-3-3 0-3'],
};
const paths = new Map();
export function drawGifts(ctx,gifts) {
  for (const g of gifts) {
    if (!paths.has(g.kind)) paths.set(g.kind,shapes[g.kind].map(path=>new Path2D(path)));
    const [body,detail]=paths.get(g.kind);
    ctx.save();
    ctx.translate(g.x,g.y); ctx.rotate(g.angle); ctx.scale(g.scale,g.scale);
    ctx.globalAlpha=Math.min(1,g.life*3);
    ctx.fillStyle=g.kind==='snow' || g.kind==='bubble' ? '#edfaff' : g.color;
    ctx.strokeStyle=g.color; ctx.lineWidth=1.1; ctx.fill(body); ctx.stroke(body);
    ctx.strokeStyle=g.kind==='snow' || g.kind==='bubble' ? '#80b4cf' : '#fff1cc';
    ctx.stroke(detail); ctx.restore();
  }
}
