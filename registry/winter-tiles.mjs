// Cache grid geometry on layout changes. Falling flakes never measure the 4,000+ buttons.
export function createTileSnow(root) {
  let dirty = true, viewportDirty = true, grids = [], regions = [];
  const startedRows = new WeakMap();
  const invalidate = () => { dirty = true; viewportDirty = true; };
  if (root) {
    new MutationObserver(invalidate).observe(root, {childList:true});
    if ('ResizeObserver' in window) new ResizeObserver(invalidate).observe(root);
    window.addEventListener('scroll', () => { viewportDirty = true; }, {capture:true, passive:true});
    window.addEventListener('resize', invalidate, {passive:true});
  }
  function prepare() {
    if (!root || !viewportDirty) return;
    viewportDirty = false;
    const height = innerHeight;
    // All groups move together. Scrolling needs only the map's viewport offset.
    const origin = root.getBoundingClientRect();
    if (dirty) {
      dirty = false;
      grids = Array.from(root.querySelectorAll('.tiles'), grid => {
        const box = grid.getBoundingClientRect();
        return {grid, x:box.left-origin.left, y:box.top-origin.top, width:box.width, height:box.height};
      }).filter(g => g.width && g.grid.childElementCount);
    }
    regions = [];
    for (const g of grids) {
      const top = origin.top+g.y, bottom = top+g.height;
      if (bottom <= 0 || top >= height) continue;
      if (!g.cell) {
        const style = getComputedStyle(g.grid);
        g.cell = g.grid.firstElementChild.offsetWidth;
        if (!g.cell) continue;
        g.dx = g.cell+(parseFloat(style.columnGap)||0);
        g.dy = g.cell+(parseFloat(style.rowGap)||0);
        g.cols = style.gridTemplateColumns.split(/\s+/).length;
      }
      const left = origin.left+g.x;
      regions.push({grid:g.grid, cell:g.cell, dx:g.dx, dy:g.dy, cols:g.cols,
                    left, top, right:left+g.width, bottom});
    }
    // Add dust only after layout reads to avoid alternating style writes and geometry reads.
    for (const {grid,cols,dy,top} of regions) {
      let seen = startedRows.get(grid);
      if (!seen) { seen = new Set(); startedRows.set(grid,seen); }
      const first = Math.max(0,Math.floor(-top/dy));
      const end = Math.min(Math.ceil(grid.childElementCount/cols),Math.ceil((height-top)/dy));
      for (let row=first; row<end; row++) {
        if (seen.has(row)) continue;
        seen.add(row);
        for (let col=(row*7+2)%9; col<cols; col+=9) {
          const tile = grid.children[row*cols+col];
          if (tile && !tile.disabled) tile.dataset.snow = '1';
        }
      }
    }
  }
  function land(x, oldY, y) {
    for (const r of regions) {
      if (x < r.left || x >= r.right || y < r.top || oldY >= r.bottom) continue;
      const col = Math.floor((x - r.left) / r.dx);
      if (col >= r.cols || x - r.left - col * r.dx > r.cell) continue;
      const row = Math.floor((y - r.top) / r.dy);
      if (oldY > r.top + row * r.dy || Math.random() > .34) continue;
      const tile = r.grid.children[row * r.cols + col];
      if (!tile || tile.disabled || tile.dataset.snow === '3') continue;
      tile.dataset.snow = String(Number(tile.dataset.snow || 0) + 1);
      return true;
    }
    return false;
  }
  function brush(x, y, puff) {
    for (const r of regions) {
      const radius = Math.min(18, r.dx * 1.5);
      if (x < r.left-radius || x > r.right+radius || y < r.top-radius || y > r.bottom+radius) continue;
      const lastCol = Math.min(r.cols-1, Math.floor((x+radius-r.left)/r.dx));
      const lastRow = Math.min(Math.ceil(r.grid.childElementCount/r.cols)-1, Math.floor((y+radius-r.top)/r.dy));
      for (let row = Math.max(0, Math.floor((y-radius-r.top)/r.dy)); row <= lastRow; row++) {
        for (let col = Math.max(0, Math.floor((x-radius-r.left)/r.dx)); col <= lastCol; col++) {
          const tile = r.grid.children[row * r.cols + col];
          if (!tile?.dataset.snow) continue;
          delete tile.dataset.snow;
          puff(r.left + col*r.dx + r.cell/2, r.top + row*r.dy, 3);
        }
      }
    }
  }
  function pickAnchor() {
    prepare();
    let picked = null, seen = 0;
    for (const r of regions) {
      const start = Math.max(0,Math.ceil((96-r.top)/r.dy));
      const end = Math.min(Math.ceil(r.grid.childElementCount/r.cols),Math.ceil((innerHeight-24-r.top)/r.dy));
      for (let row=start; row<end; row++) {
        for (let col=0; col<r.cols; col++) {
          const x=r.left + col*r.dx + r.cell/2;
          if (x<76 || x>innerWidth-76) continue;
          const tile=r.grid.children[row*r.cols+col];
          if (!tile?.dataset.snow || tile.disabled) continue;
          if (Math.random()*++seen < 1) picked=tile;
        }
      }
    }
    return picked;
  }
  return {prepare, invalidate, land, brush, pickAnchor};
}
