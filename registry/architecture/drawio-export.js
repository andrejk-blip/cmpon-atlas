import {diagrams,MAIN,bindingType} from './source-book.js?v=depth1';

// Geometry, occurrence IDs, edge terminals and their styles stay in the author's own book.
export async function modelToDrawio(model) {
  const source=await diagrams(),xml=source.cloneNode(true);
  const primary=[...xml.querySelectorAll('diagram')].find(d=>d.getAttribute('id')===MAIN);
  const cells=new Map([...primary.querySelectorAll('mxCell')].map(c=>[c.getAttribute('id'),c]));
  for(const node of model.nodes)for(const id of node.sourceCells){
    const c=cells.get(id);if(!c)continue;
    const type=bindingType(id);
    if(type==='caption')continue;
    if(type==='related'){c.setAttribute('sutRelatedComponent',node.id);continue;}
    c.setAttribute('sutComponent',node.id);c.setAttribute('sutDescription',node.description);
    if(node.requirements.length)c.setAttribute('sutRequirements',node.requirements.join(', '));
    if(node.module)c.setAttribute('sutPermissions',node.module);
  }
  for(const e of model.edges){
    const c=cells.get(e.sourceCell);if(c)c.setAttribute('sutFlow',e.id);
  }
  // The working catalogue also carries unplaced draft nodes and non-spatial requirement links.
  xml.documentElement.setAttribute('sutWorkingCatalogue',JSON.stringify(model));
  return '<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(xml);
}
