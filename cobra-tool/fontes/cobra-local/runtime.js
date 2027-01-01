'use strict';
(() => {
  if(window.top!==window||window.CobraLocal)return;
  const defs=window.COBRA_LAB_DATA.items.filter(item=>item.type==='toggle');
  const map=new Map(defs.map(item=>[item.key,item]));
  const get=key=>{const entry=map.get(key);if(!entry)return false;const value=localStorage.getItem(key);return value===null?entry.default!==false:value==='true';};
  const linkStatus=()=>{
    const core=window.__roomCopier;
    if(!core)return {linked:false,interfaceReady:false,message:'Motor Cobra Tool ainda não iniciou. Recarregue o hotel com esta edição ativa.'};
    if(!core.local?.open || core.local.status?.().integration!=='cobra-integrado-3.2.157.0')return {linked:false,interfaceReady:false,message:'Outra versão do Cobra Tool está ativa. Desative a outra cópia e recarregue o hotel.'};
    const state=core.local.status?.();
    if(state?.blocked)return {linked:true,interfaceReady:false,blocked:true,message:'O motor informou que esta conta está bloqueada.'};
    return {linked:true,interfaceReady:state?.interfaceReady??true,message:state?.interfaceReady===false?'Motor conectado · preparando a interface':'Cobra Tool · conexão pronta'};
  };
  const sync=()=>{
    window.CobraExecutavel?.sync();
    window.__bananabletJanelasMin?.sync();window.__bananabletJanelasAnim?.sync();
    window.__bananabletCopiarTexto?.sync();window.__bananabletWiredEditor?.scan();
    window.__bananabletMobiOpaco?.mudou();
  };
  function install(){
    window.__bananabletCopiarTexto?.install({storage:localStorage,document,window});
    window.__bananabletWiredEditor?.install({storage:localStorage,document});
    window.__bananabletMobiOpaco?.install({
      enabled:()=>get('bananablet-construction-mobi-opaco'),
      engine:()=>window.__roomCopier?.local?.engine()||null,
      roomId:()=>window.__roomCopier?.state?.room?.id??null
    });
    sync();
  }
  async function activate(item){
    if(item.type==='toggle'){
      if(!map.has(item.key))throw Error('Configuração local desconhecida.');
      localStorage.setItem(item.key,String(!get(item.key)));sync();return true;
    }
    if(item.type==='executable')return window.CobraExecutavel.activate(item.id);
    const status=linkStatus();if(!status.linked)throw Error(status.message);
    return window.__roomCopier.local.open(item.route,item.selector);
  }
  window.CobraLocal=Object.freeze({get,activate,sync,linkStatus});
  if(document.body)install();else document.addEventListener('DOMContentLoaded',install,{once:true});
})();
