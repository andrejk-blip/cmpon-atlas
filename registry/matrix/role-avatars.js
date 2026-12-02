'use strict';

// This order matches the portrait and full-body sprite sheets generated from the 3D cast.
const matrixCastIds = [
  'r356','r357','r358','r359','r360','r361','r362','r363','r364','r365',
  'r366','r367','r368','r369','r370','r371','r372','s1','s2','s3','s4',
  'pub','qa','system','users','legacy-2','legacy-3','legacy-4','legacy-6',
  'legacy-7','legacy-8','legacy-13','legacy-14'
];
const matrixCastAliases = {
  'legacy-1':'r357','legacy-5':'r361','legacy-9':'r365',
  'legacy-10':'r367','legacy-11':'r366','legacy-12':'r369'
};
function roleAvatarId(id) {
  const identity=Object.hasOwn(matrixCastAliases,id)?matrixCastAliases[id]:id;
  return matrixCastIds.includes(identity)?identity:'';
}
function roleAvatar(id, {size='mini'}={}) {
  const identity=roleAvatarId(id);
  if (!identity) return '';
  const position=matrixCastIds.indexOf(identity);
  const x=(position%8)*100/7;
  const y=Math.floor(position/8)*25;
  const display=['mini','card','city'].includes(size)?size:'mini';
  return '<span class="role-avatar role-avatar--'+display+'" data-avatar="'+identity+'" aria-hidden="true" style="--av-x:'+x.toFixed(5)+'%;--av-y:'+y+'%;--av-motion:url(&quot;avatars/'+identity+'.webp&quot;)"><span class="role-avatar-art"></span></span>';
}
