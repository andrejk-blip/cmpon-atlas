(() => {
  function element(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function legend(box, labels, counts, active, select) {
    const focused = box.contains(document.activeElement) ? document.activeElement.dataset.status : null;
    box.replaceChildren(...Object.entries(labels).map(([status, label]) => {
      const button = element('button');
      button.type = 'button';
      button.dataset.status = status;
      const dot = element('span', 'swatch');
      dot.dataset.status = status;
      button.append(dot, element('span','legend-label',label), element('strong','legend-count',counts[status].toLocaleString('ru')));
      button.setAttribute('aria-pressed',String(status === active));
      button.setAttribute('aria-label',label + ' · ' + counts[status].toLocaleString('ru'));
      button.addEventListener('click',() => select(status));
      return button;
    }));
    if (focused) box.querySelector('[data-status="' + focused + '"]').focus({preventScroll:true});
  }
  function qualityBars(box, criteria, labels, active, countsFor, select) {
    const focused = box.contains(document.activeElement) ? document.activeElement.dataset.criterion : null;
    const header = element('div','quality-headings');
    for (const text of ['Критерий','К разбору','Без данных']) header.append(element('span','',text));
    box.replaceChildren(header);
    for (const criterion of criteria) {
      const counts = countsFor(criterion.id);
      const total = Object.values(counts).reduce((a,b) => a+b,0);
      const button = element('button','quality-row');
      button.type = 'button';
      button.dataset.criterion = criterion.id;
      button.setAttribute('aria-pressed',String(criterion.id === active));
      button.setAttribute('aria-label',criterion.label + '. ' + Object.entries(labels).map(([s,l]) => l + ' — ' + counts[s]).join(', '));
      const line = element('span','quality-line');
      line.append(element('span','bar-title',criterion.label), element('span','quality-number',(counts.review+counts.issue).toLocaleString('ru')), element('span','quality-number',counts.unknown.toLocaleString('ru')));
      const bar = element('span','bar');
      for (const status of Object.keys(labels)) if (counts[status]) {
        const part = element('span','bar-seg');
        part.dataset.status = status;
        part.style.width = (100 * counts[status] / total) + '%';
        bar.append(part);
      }
      button.append(line,bar);
      button.addEventListener('click',() => select(criterion.id));
      box.append(button);
    }
    if (focused) box.querySelector('[data-criterion="' + focused + '"]').focus({preventScroll:true});
  }
function moveTile(e){const current=e.target.closest('.tile');if(!current)return;const grid=current.parentElement,keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'];if(!keys.includes(e.key))return;e.preventDefault();const nodes=[...grid.children],i=nodes.indexOf(current);const cols=getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length;const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols,Home:1,End:-1}[e.key];let j=e.key==='Home'?0:e.key==='End'?nodes.length-1:i+step;
 while(j>=0&&j<nodes.length&&nodes[j].disabled)j+=step;
 if(nodes[j]){current.tabIndex=-1;nodes[j].tabIndex=0;nodes[j].focus()}
}
  window.SUTMapUI = {legend,qualityBars,moveTile};
})();
