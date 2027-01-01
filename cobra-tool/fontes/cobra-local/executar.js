'use strict';
(() => {
  if(window.top!==window||window.CobraExecutavel)return;
  const keys=['cobra-altura-etiqueta','cobra-altura-historico','bananablet-card-quarto-aberto','cobra-cores-hex','bananablet-manter-sessao'];
  for(const key of keys)if(localStorage.getItem(key)===null)localStorage.setItem(key,'false');
  const enabled=key=>localStorage.getItem(key)==='true';
  const core=()=>window.__roomCopier;
  let cursor={x:0,y:0,canvas:false},lastRoom=null,seen=new Map(),initial=true,panel=null,status=null;
  const feedback=text=>{if(status)status.textContent=String(text);};
  document.addEventListener('pointermove',e=>{cursor={x:e.clientX,y:e.clientY,canvas:e.target?.tagName==='CANVAS'};},{passive:true});
  function heightTarget(){
    const h=core()?.local?.height();
    return cursor.canvas&&h?.mode==='on'&&Number.isFinite(h.z)?{z:h.z,piso:0,rect:{x:cursor.x+14,y:cursor.y-8,width:0}}:null;
  }
  async function applyHeight(value){
    if(!core()?.local?.setHeight)throw Error('Esta versão do motor não oferece o controle direto de altura.');
    await core().local.setHeight(value);
    feedback(value===null?'Altura desligada.':'Altura aplicada aos próximos mobis: '+Number(value).toFixed(2));
    window.__bananabletAlturas?.render();
  }
  function mainCanvas(){return core()?.local?.canvas?.()||document.querySelector('.room-canvas canvas, canvas');}
  window.__bananabletAlturaEtiqueta.install({enabled:()=>enabled('cobra-altura-etiqueta'),alvo:heightTarget});
  window.__bananabletAlturas.install({
    storage:localStorage,roomId:()=>core()?.state.room.id||0,
    enabled:()=>enabled('cobra-altura-historico'),
    nameOf:id=>core()?.state.furni.floor.get(Number(id))?.name||'Mobi '+id,
    iconOf:id=>{const f=core()?.state.furni.floor.get(Number(id));return f?.classname?'https://images.habblet.city/library/hof_furni/icons/'+encodeURIComponent(f.classname)+'_icon.png':'';},
    heightNow:()=>{const h=core()?.local?.height();return {on:h?.mode==='on',z:h?.z||0};},
    apply:z=>{void applyHeight(z).catch(e=>feedback(e.message));},
    off:()=>{void applyHeight(null).catch(e=>feedback(e.message));},
    ligar:()=>{localStorage.setItem('cobra-altura-historico','true');sync();},
    toast:feedback
  });
  window.__bananabletCardQuarto.install({storage:localStorage,document});
  window.__bananabletTonerContaGotas.install({document,toast:feedback,pixi:()=>({view:mainCanvas()})});
  window.__bananabletManterSessao.install({storage:localStorage,window,diag:feedback});
  function scanHistory(){
    const s=core()?.state;
    if(!s||!s.room.id||!s.seen.floorList)return;
    if(lastRoom!==s.room.id){lastRoom=s.room.id;seen=new Map();initial=true;window.dispatchEvent(new CustomEvent('bananablet-room-changed'));}
    if(!enabled('cobra-altura-historico')){seen.clear();initial=true;return;}
    const next=new Map();
    for(const f of s.floor.values()){
      next.set(f.id,{z:f.z,x:f.x,y:f.y});
      const old=seen.get(f.id);
      if(!initial&&enabled('cobra-altura-historico')&&s.me&&f.ownerId===s.me.id&&(!old||old.z!==f.z)){
        window.__bananabletAlturas.registrar({item:f.id,sprite:f.spriteId,z:f.z,de:old?.z,moveu:!!old});
      }
    }
    seen=next;initial=false;
  }
  function sync(){
    window.__bananabletCardQuarto.sync();
    window.__bananabletManterSessao.sync();
    window.__bananabletAlturas.render();
    window.__bananabletAlturaEtiqueta.vigiar();
    if(enabled('cobra-cores-hex'))window.__bananabletTonerContaGotas.scan();
    else{
      document.querySelectorAll('.bb-toner-seletor').forEach(e=>e.remove());
      document.querySelectorAll('.bb-toner-nativo').forEach(e=>e.classList.remove('bb-toner-nativo'));
    }
  }
  function mountHeight(){
    if(panel){panel.hidden=false;return;}
    const host=document.createElement('div');host.id='cobra-altura-direta';
    const sh=host.attachShadow({mode:'open'});
    sh.innerHTML='<style>:host{position:fixed;right:24px;top:80px;z-index:2147483200;font:14px system-ui;color:#eef6ef}section{width:290px;background:#15271c;border:1px solid #729b6a;border-radius:12px;padding:18px;box-shadow:0 12px 40px #0008}h2{font-size:18px;margin:0 0 12px}label,input{display:block;width:100%;box-sizing:border-box}input{margin:8px 0;padding:10px;background:#09170e;border:1px solid #729b6a;border-radius:6px;color:white}button{padding:9px;margin:4px 3px 4px 0;cursor:pointer;background:#d3f0b2;border:0;border-radius:6px}p{line-height:1.5;font-size:12px}output{display:block;min-height:32px;margin-top:8px;color:#c6dfa7}</style><section><h2>Altura dos próximos mobis</h2><label>Altura<input type="number" step="0.01" value="0" aria-label="Altura"></label><button data-action="apply">Aplicar altura</button><button data-action="off">Desligar :up</button><button data-action="close">Fechar</button><p>Altera a altura dos próximos mobis pela função de altura do motor. Os mobis já colocados permanecem nas posições atuais.</p><output role="status"></output></section>';
    panel=host;status=sh.querySelector('output');
    const setBusy=on=>sh.querySelectorAll('button:not([data-action=close])').forEach(b=>b.disabled=on);
    async function run(value){setBusy(true);try{await applyHeight(value);}catch(e){feedback(e.message);}finally{setBusy(false);}}
    sh.querySelector('[data-action=apply]').onclick=()=>{const value=sh.querySelector('input').valueAsNumber;if(!Number.isFinite(value))return feedback('Digite uma altura válida.');void run(value);};
    sh.querySelector('[data-action=off]').onclick=()=>void run(null);
    sh.querySelector('[data-action=close]').onclick=()=>{host.hidden=true;};
    for(const event of ['keydown','keyup','keypress'])sh.addEventListener(event,e=>e.stopPropagation());
    document.documentElement.append(host);
  }
  function mountWall(){
    let host=document.getElementById('cobra-parede-local');
    if(host){host.hidden=false;return;}
    host=document.createElement('div'); host.id='cobra-parede-local';
    const sh=host.attachShadow({mode:'open'});
    sh.innerHTML=`<style>:host{position:fixed;right:24px;top:80px;z-index:2147483200;font:14px system-ui;color:#eef6ef}section{width:320px;background:#15271c;border:1px solid #729b6a;border-radius:12px;padding:18px}input{box-sizing:border-box;width:100%;margin:8px 0;padding:10px}button{padding:9px;margin:4px;cursor:pointer}output{display:block;white-space:pre-wrap;margin-top:12px}</style><section><h2>Ler posição de parede</h2><label>Posição do cliente <input aria-label="Posição do cliente" placeholder=":w=0,0 l=0,0 r"></label><button data-read>Ler posição</button><button data-close>Fechar</button><output role="status"></output></section>`;
    sh.querySelector('[data-read]').onclick=()=>{const v=window.__bananabletExtParede.lerLocal(sh.querySelector('input').value);sh.querySelector('output').textContent=v?`Zona: ${v.zonaX}, ${v.zonaY}\nPosição: ${v.x}, ${v.y}\nLado: ${v.lado}\nFormato: ${window.__bananabletExtParede.escreverLocal(v)}`:'Posição inválida. Exemplo: :w=0,0 l=0,0 r';};
    sh.querySelector('[data-close]').onclick=()=>{host.hidden=true;};
    for(const ev of ['keydown','keyup','keypress'])sh.addEventListener(ev,e=>e.stopPropagation());
    document.documentElement.append(host);
  }
  window.CobraExecutavel=Object.freeze({
    activate(id){if(id==='planejador-codex'){const w=window.open('http://127.0.0.1:49482/','_blank','noopener');return true;}if(id==='jogo-xadrez'||id==='jogo-dama'){window.CobraTabuleiros.open(id.slice(5));return true;}if(id==='parede-local'){mountWall();return true;}if(id!=='altura-executavel')throw Error('Ferramenta executável desconhecida.');mountHeight();return true;},
    sync,scanHistory,heightTarget,
    status:()=>({heightLabel:enabled('cobra-altura-etiqueta'),heightHistory:enabled('cobra-altura-historico'),roomCard:enabled('bananablet-card-quarto-aberto'),toner:enabled('cobra-cores-hex'),keepSession:window.__bananabletManterSessao.ativo()})
  });
  const timer=setInterval(()=>{try{if(document.hidden)return;scanHistory();if(enabled('cobra-cores-hex'))window.__bananabletTonerContaGotas.scan();}catch(e){feedback(e.message);}},1100);
  window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
})();
