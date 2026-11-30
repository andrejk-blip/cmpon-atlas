/* Mark the original words without altering punctuation, copied text, links or editable fields. */
(() => {
  'use strict';
  const word = /(?<![\p{L}\p{M}\p{N}_])портир[\p{L}\p{M}]*(?![\p{L}\p{M}\p{N}_])/giu;
  const content = '#portRequirements, #portLocations, #detail .d-body, #registry, #questions, #mapTip, #integrationResults, #detail-body, #content';
  const skip = 'mark,script,style,textarea,input,select,option,button,code,pre,[contenteditable="true"],[aria-hidden="true"]';
  function markText(node) {
    const host = node.parentElement;
    if (!host || !host.closest(content) || host.closest(skip)) return;
    const value = node.data;
    if (!/портир/i.test(value)) return;
    const matches = [...value.matchAll(word)];
    if (!matches.length) return;
    const result = document.createDocumentFragment();
    let start = 0;
    for (const match of matches) {
      result.append(value.slice(start, match.index));
      const mark = document.createElement('mark');
      mark.className = 'port-word';
      mark.textContent = match[0];
      result.append(mark);
      start = match.index + match[0].length;
    }
    result.append(value.slice(start));
    node.replaceWith(result);
  }
  function scan(node) {
    if (node.nodeType === Node.TEXT_NODE) return markText(node);
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(skip)) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const work = [];
    while (walker.nextNode()) work.push(walker.currentNode);
    work.forEach(markText);
  }
  for (const panel of document.querySelectorAll(content)) scan(panel);
  // These hosts survive view changes; map tiles remain outside the observer.
  for (const panel of document.querySelectorAll('#portRequirements,#portLocations,#detail,#registry,#questions,#mapTip,#integrationResults,#detail-body,#content')) {
    new MutationObserver(changes => {
      for (const change of changes) {
        if (change.type === 'characterData') markText(change.target);
        else for (const node of change.addedNodes) scan(node);
      }
    }).observe(panel,{childList:true,subtree:true,characterData:true});
  }
})();
