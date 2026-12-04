// Named perimeters in the November Draw.io sheet. Both SDR precincts keep their original extent.
// «Обезличенные ПИФ, ОИФ» labels the outgoing gateway connection, not another precinct.
const appearance={
  secure:{floor:'#593846',edge:'#e5b675',light:'#ffcf83',trim:'#aa7958'},
  gateway:{floor:'#304b5e',edge:'#79e2ec',light:'#a1fff1',trim:'#537e8b'},
  channel:{floor:'#413855',edge:'#baa5eb',light:'#dec4ff',trim:'#6c6285'},
  open:{floor:'#294b42',edge:'#75c7a6',light:'#b2e3bf',trim:'#537b6f'}
};
// Gate positions follow the available pavement between source occurrences. Fractions are
// clockwise distances along the corresponding side, beginning at its first corner.
const sites={
  secure:[['south',.73,61],['east',.29,61]],
  gateway:[['east',.81,36]],
  channel:[['west',.29,36]],
  open:[['south',.43,38]]
};
export function accessSides({x,y,w,h}){
  return [
    {side:'north',origin:[x,y],tangent:[1,0],inward:[0,1],length:w},
    {side:'east',origin:[x+w,y],tangent:[0,1],inward:[-1,0],length:h},
    {side:'south',origin:[x+w,y+h],tangent:[-1,0],inward:[0,-1],length:w},
    {side:'west',origin:[x,y+h],tangent:[0,-1],inward:[1,0],length:h}
  ];
}
const cache=new WeakMap();
export function accessZones(sheet){
  if(!sheet?.main||sheet.oct)return [];
  if(cache.has(sheet))return cache.get(sheet);
  const zones=[];
  for(const frame of sheet.frames){
    const key=frame.frame;
    if(!Object.hasOwn(sites,key))continue;
    const {x,y,w,h}=frame,rect={x,y,w,h},sides=accessSides(rect);
    const gates=sites[key].map(([side,fraction,width])=>{
      const {origin,tangent,inward,length}=sides.find(edge=>edge.side===side);
      const offset=length*fraction;
      return {x:origin[0]+tangent[0]*offset,y:origin[1]+tangent[1]*offset,
        side,tangent,inward,width,offset};
    });
    zones.push({key,frame,rect,gates,palette:appearance[key]});
  }
  cache.set(sheet,zones);
  return zones;
}
