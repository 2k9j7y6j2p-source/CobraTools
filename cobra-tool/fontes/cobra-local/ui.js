'use strict';
(() => {
  if (window.top !== window || window.__cobraLab) return;
  const data = window.COBRA_LAB_DATA;
  if (!data) return;
  const preview = window.COBRA_LAB_PREVIEW === true;
  const state = {category:'all',search:'',registration:null};
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const rows = data.items;
  let host,root,dialog,results,search,status,notice,previousFocus;
  const ready = () => {const s=window.CobraLocal?.linkStatus();return !!s?.linked&&!s.blocked;};
  function node(tag,text,className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function say(text) {notice.textContent=text;notice.hidden=false;}
  function close() {
    if(!dialog)return;
    dialog.hidden=true;
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  }
  function open() {
    if (!host) mount();
    previousFocus=document.activeElement;
    dialog.hidden=false;
    updateStatus();render();search.focus();

  }
  async function openResource(item) {
    if (preview || !ready()) {say(preview ? 'Prévia local: abra a extensão no hotel para usar as ferramentas.' : window.CobraLocal?.linkStatus().message || 'Aguarde o motor do Cobra Tool carregar.');return false;}
    try {
      await window.CobraLocal.activate(item);
      if(item.type==='toggle'){render();say('Configuração local atualizada.');}
      else close();
      return true;
    } catch(error){say(error.message);return false;}
  }
  function updateStatus() {
    if(!status)return;
    status.textContent=preview?'Prévia local · sem conexão com o hotel':window.CobraLocal?.linkStatus().message || 'Aguardando a ligação com o motor';
    status.classList.toggle('ready',!preview&&ready());
  }
  function render() {
    if (!results) return;
    const terms=normalize(state.search).split(/\s+/).filter(Boolean);
    const selected=rows.filter(item => (state.category==='all' || item.category===state.category) &&
      terms.every(term=>normalize([item.title,item.description,item.id,item.command || '',item.categoryTitle].join(' ')).includes(term)));
    results.replaceChildren();
    const count=root.getElementById('count');
    count.textContent=selected.length===1?'1 entrada encontrada':selected.length+' entradas encontradas';
    if (!selected.length) {
      const empty=node('div',null,'empty');
      empty.append(node('p','Nenhum recurso corresponde aos filtros atuais.'));
      const reset=node('button','Limpar busca e categoria','resource');
      reset.type='button';
      reset.addEventListener('click',()=>{state.search='';state.category='all';search.value='';notice.hidden=true;render();search.focus();});
      empty.append(reset);results.append(empty);
    }
    for (const item of selected) {
      const card=node('article',null,'card');
      const heading=node('h3',item.title);
      const category=node('span',item.categoryTitle,'category');
      const desc=node('p',item.description || 'Campo vinculado à configuração principal.');
      const action=node('button',item.type==='toggle'?(window.CobraLocal?.get(item.key)?'Desativar':'Ativar'):'Abrir ferramenta','resource');
      action.type='button';action.dataset.resource=item.id;
      action.addEventListener('click',()=>openResource(item));
      card.append(category,heading,desc);
      if (item.command) card.append(node('code',item.command));
      card.append(action);results.append(card);
    }
    for (const button of root.querySelectorAll('[data-category]')) button.setAttribute('aria-pressed',String(button.dataset.category===state.category));
  }
  function mount() {
    if (host) return;
    if (!document.documentElement || !document.body) {document.addEventListener('DOMContentLoaded',mount,{once:true});return;}
    host=node('div');host.id='cobra-lab-host';
    host.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483300;';
    root=host.attachShadow({mode:'open'});
    root.innerHTML=`<style>
      :host{font:14px/1.45 system-ui,-apple-system,sans-serif;color:#e8f4ec;--line:#314d3c;--green:#c0ef8a}*{box-sizing:border-box}[hidden]{display:none!important}button,input{font:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible{outline:2px solid #d5f7ad;outline-offset:3px}.launch{position:fixed;left:16px;bottom:115px;border:1px solid #9ace6a;background:#172e20;color:#d4f7b2;padding:10px 15px;border-radius:12px;box-shadow:0 6px 24px #0007;pointer-events:auto;font-weight:750}.overlay{position:fixed;inset:0;background:#030a07b8;backdrop-filter:blur(5px);pointer-events:auto;display:grid;place-items:center;padding:24px}.shell{width:min(1120px,100%);height:min(820px,94vh);background:#101c15;border:1px solid #3b5944;border-radius:19px;box-shadow:0 20px 70px #0009;display:flex;flex-direction:column;overflow:hidden}header{display:flex;align-items:center;gap:14px;padding:20px 25px;border-bottom:1px solid var(--line);background:#182c1f}h1{font-size:23px;margin:2px 0}.eyebrow{font-size:10px;letter-spacing:1.6px;color:var(--green);font-weight:800}.close{margin-left:auto;background:#243d2d;border:1px solid #4d6954;border-radius:8px;color:#e8f4ec;width:36px;height:36px;font-size:23px}.status{font-size:11px;color:#e7ce92;margin:3px 0}.status.ready{color:var(--green)}.layout{min-height:0;flex:1;display:grid;grid-template-columns:220px 1fr}nav{overflow:auto;padding:17px 12px;border-right:1px solid var(--line);background:#122218}nav button{display:block;width:100%;text-align:left;border:0;background:transparent;color:#bfd0c3;padding:10px 12px;border-radius:8px;margin:2px 0;font-size:12px}nav button[aria-pressed=true]{background:#28422c;color:#dbf8c1;font-weight:750}main{overflow:auto;padding:23px}.search{display:flex;gap:12px;align-items:center}.search input{width:100%;padding:12px 14px;border:1px solid #3a5542;border-radius:9px;color:#e8f4ec;background:#0b160f}.count{font-size:11px;color:#9eb8a6;margin:11px 0 16px}.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.card{background:#192b1e;border:1px solid #2c4635;border-radius:12px;padding:17px;display:flex;flex-direction:column;align-items:flex-start;min-width:0}.category{font-size:9px;text-transform:uppercase;letter-spacing:.8px;color:#a6c895}h3{font-size:14px;margin:7px 0 0}.card p{font-size:12px;color:#b1c7b9;margin:8px 0 14px}.resource{margin-top:auto;background:#2c4730;color:#d9f4c5;border:1px solid #50724b;border-radius:7px;padding:7px 11px;font-size:11px}code{color:#d5dda9;font-size:11px;margin:0 0 12px}.notice{padding:12px 15px;border:1px solid #88794d;color:#f1dfaa;background:#322f1d;border-radius:9px;font-size:12px;margin:0 0 15px}footer{display:flex;justify-content:space-between;gap:12px;padding:12px 23px;font-size:10px;color:#96ae9d;border-top:1px solid var(--line)}.empty{color:#c6d6cc;font-size:13px}@media(max-width:700px){.overlay{padding:8px}.shell{height:96vh}.layout{grid-template-columns:1fr;grid-template-rows:auto 1fr}nav{display:flex;overflow:auto;padding:8px;border-right:0;border-bottom:1px solid var(--line)}nav button{width:auto;white-space:nowrap}main{padding:15px}.cards{grid-template-columns:1fr}header{padding:15px}h1{font-size:19px}.launch{left:10px;bottom:100px}footer{padding:10px;font-size:9px}}
      </style><div class="overlay" hidden><section class="shell" role="dialog" aria-modal="true" aria-labelledby="title"><header><div><span class="eyebrow">COBRA TOOL · 3.2.157.0</span><h1 id="title">Recursos</h1><p class="status" role="status"></p></div><button class="close" aria-label="Fechar recursos" type="button">×</button></header><div class="layout"><nav aria-label="Categorias"></nav><main><p class="notice" role="status" hidden></p><div class="search"><input type="search" placeholder="Buscar por recurso, comando ou descrição" aria-label="Buscar recursos"></div><p class="count" id="count"></p><div class="cards"></div></main></div><footer><span>Cobra Tool</span><span>Ferramentas locais</span></footer></section></div>`;
    dialog=root.querySelector('.overlay');results=root.querySelector('.cards');search=root.querySelector('input');status=root.querySelector('.status');notice=root.querySelector('.notice');

    root.querySelector('.close').addEventListener('click',close);
    dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
    dialog.addEventListener('keydown',event=>{
      event.stopPropagation();
      if(event.key==='Escape'){event.preventDefault();close();}
      if(event.key==='Tab'){
        const controls=[...dialog.querySelectorAll('button,input')].filter(el=>!el.disabled);
        const current=root.activeElement,first=controls[0],last=controls[controls.length-1];
        if(event.shiftKey&&current===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&current===last){event.preventDefault();first?.focus();}
      }
    });
    dialog.addEventListener('keyup',event=>event.stopPropagation());
    search.addEventListener('input',()=>{state.search=search.value;render();});
    const nav=root.querySelector('nav');
    for(const category of [{id:'all',title:'Todos os recursos'},...data.categories]){
      const button=node('button',category.title);button.type='button';button.dataset.category=category.id;
      button.addEventListener('click',()=>{state.category=category.id;notice.hidden=true;render();});nav.append(button);
    }
    document.documentElement.append(host);
    if(preview)open();
  }
  window.addEventListener('cobra-lab-open',open);
  window.addEventListener('cobra-lab-status',event=>{
    try{const value=JSON.parse(event.detail);if(value.ok){state.registration=value;updateStatus();}}catch{}
  });
  window.__cobraLab=Object.freeze({open,close,getStatus:()=>({ready:ready(),preview,registration:state.registration}),find:query=>{
    const terms=normalize(query).split(/\s+/).filter(Boolean);
    return rows.filter(item=>terms.every(term=>normalize(item.title+' '+item.description+' '+(item.command||'')).includes(term)));
  }});
  if(preview)mount();
})();
