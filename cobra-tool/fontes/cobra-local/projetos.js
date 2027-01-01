// Abre no próprio painel de ferramentas. O arquivo compactado só é lido após a seleção.
((W)=>{
  let janela=null;
  function abrir(root,ponte){
    if(janela?.isConnected){janela.querySelector('input').focus();return;}
    const {indice,volumes,modelo,projetar}=W.CobraAcervo;
    const painel=document.createElement('section');
    janela=painel;
    painel.className='panel ct-projetos';
    painel.setAttribute('aria-label','Projetos do Cobra Tool');
    painel.innerHTML=`<style>
      .panel.ct-projetos{position:fixed;inset:auto 12px 88px auto;width:min(365px,calc(100vw - 24px));max-height:calc(100vh - 106px);overflow:auto;pointer-events:auto;z-index:20}
      .ct-projetos header strong{flex:1}
      .ct-projetos .ctp-body{display:grid;grid-template-columns:100%;gap:9px;padding:14px}
      .ct-projetos .ctp-row{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
      .ct-projetos :is(button,input,select){min-height:32px;font-size:13px}
      .ct-projetos :is(input,select){width:100%;min-width:0;background:var(--cb-input);padding:6px;color:var(--cb-ink);border:1px solid var(--cb-line);border-radius:8px}
      .ct-projetos .ctp-sub{color:var(--cb-muted);font-size:12px}
      .ct-projetos canvas{width:100%;display:block;background:radial-gradient(ellipse at 50% 40%,var(--cb-raised),var(--cb-input));border-radius:10px}
      .ct-projetos .ctp-vip{display:flex;gap:5px;align-items:center;color:var(--warn)}
      .ct-projetos .ctp-vip button{flex:1;font-size:12px}
      .ct-projetos [aria-pressed=true]{color:var(--cb-accent);background:var(--cb-hover)}
      .ct-projetos .ctp-msg:empty{display:none}
      .ct-projetos .ctp-msg{color:var(--warn);font-size:12px}
      </style><header><strong>Cobra Tool · Projetos</strong><button type="button" class="x" aria-label="Fechar projetos">×</button></header>
      <div class="ctp-body">
        <div class="ctp-row"><b>Gerador de quartos</b><span class="ctp-sub ctp-count"></span></div>
        <input type="search" aria-label="Buscar projeto" placeholder="Nº, estilo ou material" autocomplete="off">
        <div class="ctp-row"><select aria-label="Escolher construção"></select><button class="ctp-sortear">Sortear</button></div>
        <div class="ctp-vip" hidden><b>VIP</b><button class="ctp-fav">☆ Favoritar</button><button class="ctp-filter" aria-pressed="false">Só favoritos</button></div>
        <div class="ctp-sub ctp-info"></div>
        <canvas width="640" height="360" aria-label="Esquema de volumes do projeto"></canvas>
        <div class="ctp-row ctp-sub"><span class="ctp-medidas"></span><span style="color:var(--warn)">◉ Porta</span></div>
        <div class="ctp-msg" role="status"></div>
        <button class="primary ctp-usar" disabled>Usar em Copiar / Colar</button>
      </div>`;
    root.appendChild(painel);
    const q=sel=>painel.querySelector(sel), busca=q('input'),lista=q('select'),usar=q('.ctp-usar'),tela=q('canvas');
    const status=t=>q('.ctp-msg').textContent=t;
    let id=101,favs=[],soFav=false,conta=null,rev=0,ultimo=null,timer;
    const sair=()=>{clearTimeout(timer);rev++;painel.remove();janela=null;ultimo=null;root.querySelector('.cobra-launch')?.focus();};
    q('.x').onclick=sair;
    painel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')sair();};
    const normal=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
    async function mostrar(){
      const atual=++rev,o=indice[id-1];
      usar.disabled=true;status('');tela.hidden=true;
      q('.ctp-medidas').textContent='';q('.ctp-info').textContent=o?.desc||'';
      q('.ctp-fav').disabled=!o;
      q('.ctp-fav').textContent=favs.includes(id)?'★ Remover':'☆ Favoritar';
      if(!o){status('Nenhum projeto encontrado. Limpe a busca ou os filtros.');return;}
      try{
        if(ultimo?.id!==id){
          const texto=await modelo(id);
          if(rev!==atual)return;
          const c=JSON.parse(texto);
          if(c.format!=='copiador-de-quarto'||c.floor.length!==o.n)throw Error('Projeto incompleto.');
          projetar(tela,c,volumes);ultimo={id,texto};
        }
        tela.hidden=false;usar.disabled=false;
        q('.ctp-medidas').textContent=o.w+' × '+o.h+' · '+o.n.toLocaleString('pt-BR')+' mobis';
      }catch(e){if(rev===atual)status(e.message);}
    }
    function filtrar(){
      const t=normal(busca.value),n=/^(?:casa\s*)?0*(\d+)$/.exec(t);
      const op=indice.filter(o=>(!soFav||favs.includes(o.id))&&(n?Number(n[1])===o.id:t.split(/\s+/).every(w=>normal(o.nome+' '+o.desc).includes(w))));
      lista.replaceChildren(...op.map(o=>new Option(o.nome,o.id)));
      if(!op.some(o=>o.id===id))id=op[0]?.id||0;
      lista.value=String(id);lista.disabled=!op.length;
      q('.ctp-count').textContent=op.length+' de '+indice.length;
      q('.ctp-sortear').disabled=op.length<2;
      mostrar();
    }
    function verificar(){
      if(!painel.isConnected)return;
      const atual=ponte.grupo();
      if(conta!==atual){
        conta=atual;favs=[];soFav=false;q('.ctp-filter').setAttribute('aria-pressed','false');
        try{if(conta)favs=ponte.favoritos({conta});}catch{conta=null;}
        q('.ctp-vip').hidden=!conta;filtrar();
      }
      timer=setTimeout(verificar,1500);
    }
    q('.ctp-fav').onclick=()=>{
      try{favs=ponte.favoritos({conta,id});filtrar();}
      catch(e){q('.ctp-vip').hidden=true;conta=null;soFav=false;favs=[];filtrar();status(e.message);}
    };
    q('.ctp-filter').onclick=e=>{soFav=!soFav;e.currentTarget.setAttribute('aria-pressed',String(soFav));filtrar();};
    busca.oninput=filtrar;
    lista.onchange=()=>{id=Number(lista.value);mostrar();};
    q('.ctp-sortear').onclick=()=>{
      const op=[...lista.options].filter(o=>Number(o.value)!==id);
      if(op.length){lista.value=op[Math.floor(Math.random()*op.length)].value;lista.onchange();}
    };
    usar.onclick=()=>{try{if(ultimo?.id===id&&ponte.carregar(ultimo.texto))sair();}catch(e){status(e.message);}};
    filtrar();verificar();busca.focus();
  }
  W.CobraProjetos=Object.freeze({abrir});
})(typeof unsafeWindow!=='undefined'?unsafeWindow:window);
