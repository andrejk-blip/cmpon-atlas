(() => {
  let index, trace;
  function nodesByRequirement() {
    if (!index) index=fetch('./architecture/model.json').then(r=>{
      if(!r.ok)throw Error('architecture');return r.json();
    }).then(model=>{
      const result=new Map();
      for(const node of model.nodes)for(const code of node.requirements){
        if(!result.has(code))result.set(code,[]);
        result.get(code).push(node);
      }
      return result;
    }).catch(error=>{index=null;throw error;});
    return index;
  }
  async function attach(parent,id,edition) {
    try {
      const byCode=await nodesByRequirement();
      let codes=[[id,'exact']];
      if(edition==='ftt') {
        if(!trace)trace=window.AtlasReadData('cmponTrace59').then(dataset=>{
          const result=new Map();
          for(const [code,targets] of Object.entries(dataset.links))for(const [uid,status] of targets) {
            if(!result.has(uid))result.set(uid,[]);
            result.get(uid).push([code,status]);
          }
          return result;
        }).catch(error=>{trace=null;throw error;});
        codes=(await trace).get(id)||[];
      }
      const nodes=new Map();
      for(const [code,kind] of codes)for(const n of byCode.get(code)||[]){
        if(!nodes.has(n.id)||kind==='exact')nodes.set(n.id,{n,kind});
      }
      if(!nodes.size||!parent.isConnected)return;
      const p=document.createElement('p');p.className='arch-backlinks';
      const heading=document.createElement('strong');heading.textContent='На компонентной схеме';p.append(heading);
      for(const {n,kind} of nodes.values()){
        const a=document.createElement('a');a.textContent=n.short+(kind==='candidate'?' (возможная связь)':'');
        a.href='./architecture.html#'+new URLSearchParams({view:'plan',node:n.id,tab:'requirements'});p.append(a);
      }
      parent.append(p);
    }catch{ /* The requirement card remains usable when the optional model cannot load. */ }
  }
  window.SUTArchitecture={attach};
})();
