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
