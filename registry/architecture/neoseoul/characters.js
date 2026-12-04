// Each illustrated person is bound to the corresponding occurrence on the source sheet.
const roles = new Map([
  ['aW_HHuF0CIKw40iSz9X1-2', ['respondent', '#83edeb']],
  ['aW_HHuF0CIKw40iSz9X1-27', ['field-worker', '#ffab72']],
  ['PB3Rh_WVXNg74qPb1PyF-9', ['respondent-user', '#becd93']],
  ['PB3Rh_WVXNg74qPb1PyF-10', ['agency-user', '#b9c9ed']],
  ['TZLa1VwMtRhD4TXfVJar-80', ['public-user-a', '#ec9bbb']],
  ['TZLa1VwMtRhD4TXfVJar-120', ['public-user-b', '#afdae6']],
  ['TZLa1VwMtRhD4TXfVJar-103', ['osi-consumer', '#ffcc78']]
]);

export function characterFor(node) {
  if (node?.kind !== 'actor' || !/shape=umlActor(?:;|$)/i.test(node.raw || '')) return;
  const role = roles.get(node.id);
  if (!role) return;
  const [key, light] = role;
  return {key, light, name:node.label, url:new URL('./actors/' + key + '.webp', import.meta.url).href};
}

export function roleIllustration(portrait) {
  const image = document.createElement('img');
  image.src = portrait.url;
  image.alt = '';
  image.width = 144;
  image.height = 240;
  return image;
}

export function drawCharacter(group, portrait, at, size, selected) {
  const [x, y] = at;
  const ns = 'http://www.w3.org/2000/svg';
  const add = (name, attrs) => {
    const element = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
    group.append(element);
  };
  const radius = size * .26;
  group.setAttribute('data-character', portrait.key);
  add('ellipse', {cx:x, cy:y+1, rx:radius*1.12, ry:radius*.34, fill:'#050d1c', opacity:.88});
  add('ellipse', {cx:x, cy:y, rx:radius, ry:radius*.32, fill:'#132734', stroke:selected?'#ffe4a0':portrait.light, 'stroke-width':selected?1.7:.85});
  // The cutouts have a common ground line at 234/240 of the source image.
  add('image', {x:x-size*.3, y:y-size*234/240, width:size*.6, height:size, href:portrait.url, 'aria-hidden':'true', 'pointer-events':'none'});
  add('rect', {x:x-size*.24, y:y-size*.92, width:size*.48, height:size*.94, fill:'transparent'});
}
