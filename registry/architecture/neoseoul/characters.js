// The same neutral figures are used in the role matrix and on the component sheet.
// Coordinates identify tiles in the static full-body illustration sheet.
const sheetURL = new URL('../../matrix/avatars/figures.webp', import.meta.url).href;
const tileWidth = 135;
const tileHeight = 183;
const namespace = 'http://www.w3.org/2000/svg';

export const roleArtwork = {
  respondent:       {column:4, row:1, light:'#f3b59f'},
  'field-worker':   {column:3, row:1, light:'#83d9cd'},
  'respondent-user':{column:4, row:1, light:'#f3b59f'},
  'agency-user':    {column:5, row:1, light:'#9ec6fa'},
  'public-user':    {column:0, row:3, light:'#d3b9f1'},
  'osi-consumer':   {column:0, row:2, light:'#ccda9a'}
};

// Two occurrences of the same public role share artwork and retain separate source IDs.
const sourceRoles = new Map([
  ['aW_HHuF0CIKw40iSz9X1-2','respondent'],
  ['aW_HHuF0CIKw40iSz9X1-27','field-worker'],
  ['PB3Rh_WVXNg74qPb1PyF-9','respondent-user'],
  ['PB3Rh_WVXNg74qPb1PyF-10','agency-user'],
  ['TZLa1VwMtRhD4TXfVJar-80','public-user'],
  ['TZLa1VwMtRhD4TXfVJar-120','public-user'],
  ['TZLa1VwMtRhD4TXfVJar-103','osi-consumer']
]);

export function characterFor(node) {
  if (node?.kind !== 'actor' || !/shape=umlActor(?:;|$)/i.test(node.raw || '')) return;
  const key = sourceRoles.get(node.id);
  if (key) return {...roleArtwork[key], key, name:node.label};
}

function svg(tag, attributes) {
  const element = document.createElementNS(namespace, tag);
  for (const [key,value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function roleIllustration(art, height = tileHeight) {
  const figure = svg('svg', {viewBox:`0 0 ${tileWidth} ${height}`, 'aria-hidden':'true', 'pointer-events':'none'});
  // Explicit cropping keeps neighbouring figures out of letterboxed inspector previews.
  const tile = svg('svg', {width:tileWidth, height, overflow:'hidden',
    viewBox:`${art.column * tileWidth} ${art.row * tileHeight} ${tileWidth} ${height}`});
  tile.append(svg('image', {href:sheetURL, width:tileWidth * 8, height:tileHeight * 5}));
  figure.append(tile);
  return figure;
}

export function drawCharacter(group, portrait, at, size, selected) {
  const [x,y] = at, radius = size * .26;
  group.setAttribute('data-character', portrait.key);
  group.append(
    svg('ellipse', {cx:x, cy:y+1, rx:radius*1.12, ry:radius*.34, fill:'#050d1c', opacity:.88}),
    svg('ellipse', {cx:x, cy:y, rx:radius, ry:radius*.32, fill:'#132734',
      stroke:selected?'#ffe4a0':portrait.light, 'stroke-width':selected?1.7:.85})
  );
  const figure = roleIllustration(portrait);
  const width = size * tileWidth / tileHeight;
  figure.setAttribute('x', x-width/2);
  figure.setAttribute('y', y-size*.977);
  figure.setAttribute('width', width);
  figure.setAttribute('height', size);
  group.append(figure, svg('rect', {x:x-size*.26, y:y-size*.96, width:size*.52, height:size*.98, fill:'transparent'}));
}
