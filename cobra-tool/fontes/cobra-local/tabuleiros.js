'use strict';
(() => {
  if (window.CobraTabuleiros) return;
  const symbols = {k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟',K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙'};
  const games = {xadrez:window.__bananabletXadrezRegras, dama:window.__bananabletDamaRegras};
  function open(type) {
    const rules=games[type];
    if (!rules) throw Error('Regras não carregadas.');
    document.querySelectorAll('[id^=cobra-tabuleiro-]').forEach(node=>{node.hidden=true;});
    let host=document.getElementById('cobra-tabuleiro-'+type);
    if (host) {host.hidden=false; return;}
    host=document.createElement('div'); host.id='cobra-tabuleiro-'+type;
    const root=host.attachShadow({mode:'open'});
    root.innerHTML=`<style>:host{position:fixed;inset:30px auto auto 30px;z-index:2147483400;font:14px system-ui;color:#eef6ef}section{width:min(440px,90vw);background:#15271c;border:1px solid #729b6a;border-radius:12px;padding:14px;box-shadow:0 12px 40px #0008}h2{display:inline-block;margin:0 0 8px}button{cursor:pointer}header button{float:right}.board{display:grid;grid-template-columns:repeat(8,1fr);aspect-ratio:1}.square{border:0;font-size:clamp(20px,5vw,36px);color:#182b21}.light{background:#e5e9d8}.dark{background:#87a781}.selected{outline:4px solid #f5c34c;outline-offset:-4px}.moves{max-height:100px;overflow:auto}.moves button{margin:3px;padding:5px}p{margin:8px 0}</style><section><header><h2></h2><button data-close>Fechar</button></header><p data-turn role="status"></p><div class="board" aria-label="Tabuleiro"></div><p>Selecione uma peça e depois um lance disponível.</p><div class="moves" aria-label="Lances disponíveis"></div><button data-new>Nova partida</button></section>`;
    root.querySelector('h2').textContent=type==='xadrez'?'Xadrez local':'Damas local';
    let state=rules.criarPartida(), selected=null;
    const board=root.querySelector('.board'), moves=root.querySelector('.moves');
    function render() {
      root.querySelector('[data-turn]').textContent=state.fim ? 'Partida encerrada: '+state.motivo : 'Vez: '+(state.vez===0?'brancas':'pretas');
      board.replaceChildren(); moves.replaceChildren();
      for(let i=0;i<64;i++) {
        const piece=state.casas[i], button=document.createElement('button');
        button.className='square '+(((Math.floor(i/8)+i%8)%2)?'dark':'light')+(i===selected?' selected':'');
        button.setAttribute('aria-label',rules.nomeDaCasa(i)+' '+(piece==='.'?'vazia':piece));
        button.textContent=type==='xadrez'?(symbols[piece]||''):(piece==='.'?'':({w:'●',W:'♛',b:'●',B:'♛'}[piece]||''));
        if(type==='dama'&&piece.toLowerCase()==='w')button.style.color='#f5f6ea';
        button.onclick=()=>{selected=i;render();};board.append(button);
      }
      if(selected===null)return;
      for(const move of rules.lancesDe(state,selected)) {
        const button=document.createElement('button');
        const route=move.caminho?.map(x=>rules.nomeDaCasa(x)).join(' → ')||rules.nomeDaCasa(move.para);
        button.textContent=route+(move.promo?' ('+move.promo+')':'');
        button.onclick=()=>{const result=rules.aplicar(state,move);if(!result)return;state=result.partida;selected=null;render();};
        moves.append(button);
      }
    }
    root.querySelector('[data-new]').onclick=()=>{state=rules.criarPartida();selected=null;render();};
    root.querySelector('[data-close]').onclick=()=>{host.hidden=true;};
    root.addEventListener('keydown',e=>e.stopPropagation());
    document.documentElement.append(host);render();
  }
  window.CobraTabuleiros=Object.freeze({open});
})();
