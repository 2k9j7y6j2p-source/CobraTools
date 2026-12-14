'use strict';
function createCobraExperience(){
  'use strict';
  const KEY='copiadorDeQuarto.experience.v1';
  const info={
    build:{title:'Crie seu primeiro projeto',desc:'Aprenda a usar as ferramentas de construção, piso e Architect Fusion.',icon:'🧱',tags:'arquitetura projeto pixel art floor parede esculturas mobi fusion desenho',step:'Explore o Ajudante de construção'},
    mode:{title:'Modo construtor',desc:'Acesso rápido aos controles existentes do construtor.',icon:'📐',tags:'altura rotacao giro estado up spin',step:'Conheça o modo construtor'},
    wired:{title:'Wired Studio',desc:'Descubra o guia e os sistemas prontos para montar.',icon:'⚡',tags:'logica efeitos ativador condicao gatilho automacao',step:'Explore o Wired'},
    commands:{title:'Central de comandos',desc:'Encontre atalhos e confira as instruções.',icon:'⌘',tags:'ajuda atalhos regua floor comandos'},
    vip:{title:'Projetos e VIP',desc:'Veja as ferramentas disponíveis na sua categoria de acesso.',icon:'👑',tags:'copiar colar quartos vip'},
    rare:{title:'Catálogo de raros',desc:'Abra o painel existente para consultar raros.',icon:'💎',tags:'catalogo comprar raros loja'},
    value:{title:'Consultar valor',desc:'Abra o recurso de consulta de valor do raro.',icon:'💠',tags:'preco valor raro'},
    chat:{title:'Comunidade Cobra',desc:'Encontre o chat e os canais disponíveis.',icon:'💬',tags:'amigos mensagens conversa comunidade',step:'Conheça a comunidade'}
  };
  // Não inclui controles que ligam automações ao clicar. Os atalhos do Hub abrem painéis de navegação.
  const allowed=['build','wired','commands','vip','rare','chat'];
  const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const validMode=v=>['safe','full','off'].includes(v)?v:'safe';
  function sanitize(v){return {visited:Array.isArray(v?.visited)?[...new Set(v.visited.filter(x=>allowed.includes(x)))]:[],dismissed:v?.dismissed===true};}
  function visibleTools(tools,query=''){
    const terms=norm(query).split(/\s+/).filter(Boolean);
    return (Array.isArray(tools)?tools:[]).filter(t=>t&&allowed.includes(t.id)&&t.visible===true&&info[t.id]&&terms.every(k=>norm([t.title,info[t.id].title,info[t.id].desc,info[t.id].tags].join(' ')).includes(k))).map(t=>({...t,...info[t.id]}));
  }
  function progress(state,tools){const eligible=visibleTools(tools).filter(t=>t.step);return {total:eligible.length,done:eligible.filter(t=>state.visited.includes(t.id)).length};}
  function mount(opts){
    const {root,host,doc,bridge}=opts;
    if(!root||!host||!doc||!bridge||root.querySelector('[data-cobra-experience]'))return null;
    const saved=()=>{try{return sanitize(bridge.read(KEY));}catch{return sanitize(null);}};
    let state=saved(),opened=false,returnFocus=null,query='',tab='discover';
    const persist=()=>{try{bridge.write(KEY,state);return true;}catch{return false;}};
    const make=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    const style=make('style');style.textContent=`
    [data-cobra-experience][hidden]{display:none!important}
    [data-cobra-experience]{position:fixed;inset:auto 12px 72px auto;width:min(760px,calc(100vw - 24px));max-height:calc(100vh - 90px);overflow:auto;pointer-events:auto;background:var(--cb-bg,#101e16);color:var(--cb-ink,#eff8f1);border:1px solid var(--cb-border,#609e73);border-radius:18px;box-shadow:0 12px 36px #0007;font:14px/1.5 system-ui,sans-serif;scrollbar-width:thin;z-index:2147483647}
    [data-cobra-experience] *{box-sizing:border-box}
    [data-cobra-experience] .cx-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px;border-bottom:1px solid var(--cb-line,#345340);background:var(--cb-surface,#172a1e)}
    [data-cobra-experience] .cx-kicker{display:block;color:var(--cb-accent,#8af5a5);font:800 10px/1.5 system-ui;letter-spacing:.14em;text-transform:uppercase}
    [data-cobra-experience] h2{color:var(--cb-ink,#eff8f1);font:800 23px/1.25 system-ui;margin:4px 0}
    [data-cobra-experience] h3{color:var(--cb-ink,#eff8f1);font:750 15px/1.4 system-ui;margin:0}
    [data-cobra-experience] p{color:var(--cb-muted,#b0c9b8);margin:5px 0;line-height:1.55}
    [data-cobra-experience] .cx-body{padding:14px 18px 18px}
    [data-cobra-experience] .cx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
    [data-cobra-experience] button,[data-cobra-experience] input,[data-cobra-experience] select{font:650 13px/1.4 system-ui;min-height:36px;border:1px solid var(--cb-border,#609e73);border-radius:8px;padding:8px 11px;background:var(--cb-surface,#172a1e);color:var(--cb-ink,#eff8f1)}
    [data-cobra-experience] button{cursor:pointer;white-space:normal}
    [data-cobra-experience] button:disabled{opacity:.55;cursor:not-allowed}
    [data-cobra-experience] button:hover:not(:disabled){background:var(--cb-hover,#294d34)}
    [data-cobra-experience] button:focus-visible,[data-cobra-experience] input:focus-visible,[data-cobra-experience] select:focus-visible,[data-cobra-experience] a:focus-visible{outline:2px solid var(--cb-accent,#8af5a5);outline-offset:2px}
    [data-cobra-experience] .cx-primary,[data-cobra-experience] button[aria-pressed=true]{background:var(--cb-accent,#8af5a5);color:#102015;border-color:transparent}
    [data-cobra-experience] .cx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    [data-cobra-experience] .cx-card{border:1px solid var(--cb-line,#345340);background:var(--cb-surface,#172a1e);border-radius:12px;padding:13px;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:4px}
    [data-cobra-experience] .cx-card .cx-icon{font-size:23px}
    [data-cobra-experience] .cx-card button{margin-top:auto;width:100%;text-align:left}
    [data-cobra-experience] .cx-search{display:block;width:100%;margin:12px 0}
    [data-cobra-experience] .cx-hero{padding:14px;border:1px solid var(--cb-line,#345340);background:var(--cb-raised,#213d2b);border-radius:12px;margin:12px 0}
    [data-cobra-experience] progress{width:100%;height:8px;accent-color:var(--cb-accent,#8af5a5)}
    [data-cobra-experience] .cx-status{padding:10px 0 0;color:var(--cb-muted,#b0c9b8);overflow-wrap:anywhere;min-height:26px}
    [data-cobra-experience] .cx-link{color:var(--cb-accent,#8af5a5)}
    .cobra-dock .cx-entry{display:flex;align-items:center;gap:8px;width:calc(100% - 24px);margin:10px 12px 4px;justify-content:flex-start;text-align:left;border-radius:10px}
    .cobra-dock .cx-entry small{color:inherit;font-weight:500;display:block;white-space:normal}
    @media(max-width:550px){[data-cobra-experience]{inset:8px 8px auto;width:calc(100vw - 16px);max-height:calc(100vh - 16px)}[data-cobra-experience] .cx-grid{grid-template-columns:1fr}[data-cobra-experience] .cx-head,[data-cobra-experience] .cx-body{padding:12px}[data-cobra-experience] h2{font-size:19px}}
    @media(prefers-reduced-motion:reduce){[data-cobra-experience] *{animation:none!important;transition:none!important}}
    `;
    const panel=make('section');panel.dataset.cobraExperience='1';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label','Central de boas-vindas CobraTools');
    // Todo conteúdo vindo do app é inserido por textContent, não por HTML.
    const head=make('header','cx-head'),heading=make('div');heading.append(make('span','cx-kicker','COBRA TOOLS · EXPERIENCE'),make('h2','', 'Sua próxima criação começa aqui'),make('p','', 'Explore as ferramentas reais e personalize sua experiência.'));
    const close=make('button','','Fechar');close.type='button';close.setAttribute('aria-label','Fechar central');head.append(heading,close);panel.append(head);
    const body=make('div','cx-body'),tabs=make('div','cx-row'),discover=make('button','','Descobrir'),setup=make('button','','Visual e desempenho'),help=make('button','','Ajuda');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Seções da central');
    const hero=make('div','cx-hero'),content=make('div'),status=make('div','cx-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    for(const [b,t] of [[discover,'discover'],[setup,'setup'],[help,'help']]){b.type='button';b.addEventListener('click',()=>{tab=t;query='';render();});tabs.append(b);}
    body.append(tabs,hero,content,status);panel.append(body);
    const dock=root.querySelector('.cobra-dock');
    if(!dock)return null;
    const launch=make('button','cx-entry'),lt=make('span','','✦'),ll=make('span');ll.append(make('strong','','Central Experience'),make('small','','Comece aqui · encontre sua próxima ferramenta'));launch.type='button';launch.append(lt,ll);launch.setAttribute('aria-expanded','false');
    const top=dock.querySelector('.cd-top');
    if(top&&typeof top.after==='function')top.after(launch);else dock.append(launch);
    root.append(style,panel);
    const say=s=>{status.textContent=s;};
    function toolList(){try{return bridge.tools();}catch{return [];}}
    function open(){if(!bridge.authorized())return;returnFocus=launch;panel.hidden=false;opened=true;launch.setAttribute('aria-expanded','true');root.appendChild(panel);render();close.focus();}
    function hide(focus=true){panel.hidden=true;opened=false;launch.setAttribute('aria-expanded','false');if(focus&&returnFocus&&returnFocus.isConnected)returnFocus.focus();}
    async function use(id){
      if(!opened||!bridge.authorized())return hide(false);
      const current=visibleTools(toolList()).find(t=>t.id===id);
      if(!current||current.disabled){render();return say('Esta ferramenta não está disponível nesta conta ou sessão.');}
      try{
        if(!bridge.authorized())return hide(false);
        const ok=await bridge.openTool(id);
        if(ok!==true)return say('Não foi possível abrir. Confira o acesso e tente novamente.');
        state=sanitize({...state,visited:[...state.visited,id]});persist();hide(false);
      }catch{say('Não foi possível abrir a ferramenta. Use o menu principal ou tente novamente.');}
    }
    function render(){
      if(!opened)return;
      if(!bridge.authorized())return hide(false);
      const tools=toolList(),p=progress(state,tools);let current=null;try{current=bridge.status();}catch{}
      hero.replaceChildren(make('h3','','Seu guia de descoberta'));
      const pr=make('progress');pr.max=Math.max(1,p.total);pr.value=p.done;pr.setAttribute('aria-label','Ferramentas exploradas');hero.append(pr,make('p','',p.done+' de '+p.total+' ferramentas de introdução exploradas.'));
      if(current){hero.append(make('p','',current.connected?'Conexão do hotel observada.':'Conexão não confirmada; recursos podem estar indisponíveis.'));}
      discover.setAttribute('aria-pressed',String(tab==='discover'));setup.setAttribute('aria-pressed',String(tab==='setup'));help.setAttribute('aria-pressed',String(tab==='help'));
      content.replaceChildren();say('');
      if(tab==='discover'){
        const input=make('input','cx-search');input.type='search';input.placeholder='Buscar: piso, projeto, wired…';input.value=query;input.setAttribute('aria-label','Buscar ferramentas');const grid=make('div','cx-grid');
        function fill(){grid.replaceChildren();const list=visibleTools(toolList(),query);for(const t of list){const card=make('article','cx-card');const b=make('button','',t.disabled?'Indisponível':state.visited.includes(t.id)?'Abrir novamente':'Explorar ferramenta');b.type='button';b.disabled=!!t.disabled;b.addEventListener('click',()=>use(t.id));card.append(make('span','cx-icon',t.icon),make('h3','',t.title),make('p','',t.desc),b);grid.append(card);}if(!list.length)grid.append(make('p','','Nenhuma ferramenta disponível corresponde à busca.'));}
        input.addEventListener('input',()=>{query=input.value;fill();});content.append(input,grid);fill();
      }else if(tab==='setup'){
        const card=make('div','cx-card');card.append(make('h3','','Visual do Habblet'),make('p','','Seguro preserva as superfícies originais do cliente; completo usa a personalização anterior. Você pode restaurar a aparência original a qualquer momento.'));
        const group=make('div','cx-row'),labels={safe:'Visual seguro',full:'Tema completo',off:'Original'};
        for(const v of ['safe','full','off']){const b=make('button','',labels[v]);b.type='button';b.setAttribute('aria-pressed',String(validMode(bridge.visualMode())===v));b.addEventListener('click',()=>{try{bridge.setVisual(v);render();say('Preferência visual aplicada localmente.');}catch{say('Falha ao alterar visual.');}});group.append(b);}
        const large=make('button','','Ampliar leitura'),lite=make('button','','Reduzir efeitos'),normal=make('button','','Leitura padrão');for(const b of [large,lite,normal])b.type='button';
        const setPreference=(fn,success)=>{if(!bridge.authorized())return hide(false);try{fn();say(success);}catch{say('Não foi possível aplicar a preferência.');}};
        large.addEventListener('click',()=>setPreference(()=>bridge.setDisplay('large'),'Tamanho ampliado.'));normal.addEventListener('click',()=>setPreference(()=>bridge.setDisplay('normal'),'Tamanho padrão.'));lite.addEventListener('click',()=>setPreference(()=>bridge.setLite(true),'Efeitos reduzidos; entrada animada será pulada nas próximas inicializações.'));
        const row=make('div','cx-row');row.append(large,normal,lite);card.append(group,row);content.append(card);
      }else{
        const card=make('div','cx-card');card.append(make('h3','','Recuperação visual'),make('p','','Se uma janela do hotel ficar ilegível, restaure o visual original. Isso não apaga projetos, favoritos, inventário ou acesso VIP.'));
        const restore=make('button','','Restaurar visual original');restore.type='button';restore.addEventListener('click',()=>{try{bridge.setVisual('off');say('Visual nativo restaurado.');}catch{say('Não foi possível restaurar.');}});
        const diag=make('button','','Copiar diagnóstico visual');diag.type='button';diag.addEventListener('click',async()=>{try{const ok=await bridge.copyReport();say(ok?'Diagnóstico copiado. Nenhum dado foi enviado.':'Não foi possível copiar.');}catch{say('Não foi possível copiar.');}});
        const link=make('a','cx-link','Guia de instalação e suporte');link.href='https://cobratools.shardweb.app/#duvidas';link.target='_blank';link.rel='noopener noreferrer';
        card.append(restore,diag,link);content.append(card);
      }
    }
    launch.addEventListener('click',open);close.addEventListener('click',()=>hide());
    for(const event of ['keydown','keyup','keypress'])panel.addEventListener(event,e=>{e.stopPropagation();if(event==='keydown'&&e.key==='Escape'){e.preventDefault();hide();}});
    return {open,close:hide,refresh:()=>{if(opened&&!bridge.authorized())hide(false);},state:()=>sanitize(state)};
  }
  return {mount,sanitize,visibleTools,progress,validMode};
}
module.exports=createCobraExperience();
