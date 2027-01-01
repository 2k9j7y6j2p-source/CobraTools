'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const src = fs.readFileSync('copiador-de-quarto.user.js','utf8');
const start = src.indexOf('    // Menu Clean:');
const end = src.indexOf('    setTimeout(showWelcome',start);
assert.ok(start >= 0 && end > start);
const COBRA_EXPERIENCE=require('./componente.cjs').modulo('createCobraExperience').api;
const icons = src.slice(src.indexOf('  const COBRA_ICONS = {'), src.indexOf("  const esc = (s) =>"));
assert.ok(icons.includes('COBRA_DRIP'));
const mount = new Function('COBRA_EXPERIENCE','document','root','host','ui','store','CN','AC','raroValorLigado','MutationObserver','VERSION','cobraIntro','cobraNativeOn','cobraNativeSet','cobraNativeReport','copy','toast','cobraOpsRender','cobraStopTasks','fabcmd','cmdpanel','CT_FPS_OPTIONS','cobraNativeSync','ctFpsMount','ctFpsSet','const alternarPresenca=()=>{};'+icons+src.slice(start,end));

class El {
  constructor(tag='div') { this.tagName=tag; this.children=[]; this.parentElement=null; this.dataset={}; this.style={}; this.attrs={}; this.listeners={}; this.hidden=false; this.disabled=false; this.value=''; this.textContent=''; this.checked=false; this.clicks=0;
    const on=new Set(); this.classList={toggle:(k,v)=>v?on.add(k):on.delete(k),contains:k=>on.has(k)}; }
  set innerHTML(html) {
    // The test only needs elements queried by the isolated menu, not the game.
    this.children=[];
    if(this.tagName==='select') return;
    for(const name of ['cd-afk','cd-wired','cd-projetos','cd-all','cd-items','cd-clean','cd-search','cd-density','cd-theme','cd-display','cd-player-font','cd-whisper-bg','cd-whisper-bold','cd-empty','cd-close','cd-replay','cd-native','cd-native-report','cd-ops-state','cd-stop-ops','cd-reset','cd-lite','cd-mini-tabs','cd-restart','cd-group-copy','cd-group-retry','cd-group-favorite','cd-group-auto','cd-recent','cd-experience','cd-scroll','cd-nav-tools','cd-nav-prefs']) {
      assert.ok(html.includes('class="'+name+'"'),name);
      const child=new El(); child.className=name; this.appendChild(child);
    }
    assert.ok(html.includes('data-ct-fps'));
    const fps=new El('select'); fps.className='fps-select'; this.appendChild(fps);
  }
  insertAdjacentHTML() {} // só desenho (ícones)
  appendChild(child) {
    if(child.parentElement) child.parentElement.children=child.parentElement.children.filter(x=>x!==child);
    this.children.push(child); child.parentElement=this; return child;
  }
  remove() { if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(e=>e!==this); }
  append(...children) { children.forEach(x=>this.appendChild(x)); }
  querySelector(sel) {
    if(sel==='[data-ct-fps]') sel='.fps-select';
    for(const child of this.children) {
      if((child.className||'').split(' ').includes(sel.slice(1))) return child;
      const match=child.querySelector(sel); if(match) return match;
    }
    return null;
  }
  setAttribute(k,v) {this.attrs[k]=String(v);}
  toggleAttribute(k,v) {if(v)this.attrs[k]='';else delete this.attrs[k];}
  addEventListener(type,fn) {(this.listeners[type] ||= []).push(fn);}
  fire(type,params={}) { for(const fn of this.listeners[type]||[]) fn({target:this,stopPropagation(){},preventDefault(){},...params}); }
  click() {this.clicks++;this.fire('click');}
  focus() {}
  contains(el){return this===el||this.children.some(c=>c.contains(el));}
}
function setup(saved={},hide=[]) {
  const values={...saved}, root=new El(), host=new El(), ui={};
  for(const name of ['fabcn','fabcnmode','fabw','fab','fabrr','fabrv','fabac','fabchat','fabgame','gamepanel','cnpanel','cnmodepanel','wpanel','rrpanel','acpanel','chatpanel']) {
    ui[name]=new El(); ui[name].hidden=hide.includes(name)||name.endsWith('panel');
  }
  let refresh=()=>{};
  class Observer {constructor(fn){refresh=fn;} observe(){}}
  const store={get:k=>values[k]??null,set:(k,v)=>{values[k]=v;}};
  const head=new El();
  mount(COBRA_EXPERIENCE,{head,createElement:tag=>new El(tag)},root,host,ui,store,{modo:false},{on:false},()=>true,Observer,'3.2.8',()=>{},values.native!==false,on=>{values.native=on;},()=>({}),async()=>true,()=>{},()=>{},()=>{},new El(),new El(),'',()=>{},()=>{},()=>{});
  const dock=root.querySelector('.cobra-dock'), launcher=root.querySelector('.cobra-launch');
  function rows(){return dock.querySelector('.cd-items').children.flatMap(g=>g.children.filter(x=>x.className==='cd-row'));}
  function row(title){return rows().find(x=>x.children[0].querySelector('.cd-title').textContent===title);}
  function search(value){const box=dock.querySelector('.cd-search');box.value=value;box.fire('input');}
  launcher.click();
  return {values,host,head,ui,dock,launcher,rows,row,search,refresh:()=>refresh()};
}

test('favoritos padrão, busca sem acentos e busca vazia',()=>{
  const t=setup();
  assert.equal(t.row('Wired').parentElement.children[0].textContent,'★ Favoritos');
  t.search('construcao');
  assert.equal(t.row('Ajudante de construção').hidden,false);
  assert.equal(t.row('Chat').hidden,true);
  t.search('inexistente');
  assert.ok(t.rows().every(r=>r.hidden));
  assert.equal(t.dock.querySelector('.cd-empty').hidden,false);
  t.search('');
  assert.equal(t.row('👑 VIPs'),undefined,'a administração VIP não integra o menu público');
  assert.ok(t.rows().every(r=>!r.hidden));
});

test('atalho favorito não concede acesso a ferramenta oculta',()=>{
  const t=setup({'copiadorDeQuarto.cleanFavorites.v1':['rare','wired']},['fabrr','fabw']);
  const rare=t.row('Comprar raros');
  assert.equal(rare.hidden,true);
  rare.children[0].click();
  assert.equal(t.ui.fabrr.clicks,0);
  assert.equal(t.row('Wired').hidden,true);
  t.ui.fabrr.hidden=false; t.refresh();
  assert.equal(rare.hidden,false);
  rare.children[0].click();
  assert.equal(t.ui.fabrr.clicks,1);
});

test('favoritos, densidade, modo clássico e restauração persistem',()=>{
  const t=setup();
  const chat=t.row('Chat');
  chat.children[1].click();
  assert.ok(t.values['copiadorDeQuarto.cleanFavorites.v1'].includes('chat'));
  assert.equal(chat.parentElement.children[0].textContent,'★ Favoritos');
  const density=t.dock.querySelector('.cd-density');density.value='compact';density.fire('change');
  assert.equal(t.host.dataset.cobraDensity,'compact');
  const compact=t.dock.querySelector('.cd-clean');compact.checked=false;compact.fire('change');
  assert.equal(t.host.dataset.cobraClean,'off');
  const next=setup(t.values);
  assert.equal(next.host.dataset.cobraDensity,'compact');
  assert.equal(next.host.dataset.cobraClean,'off');
  assert.equal(next.row('Chat').children[1].attrs['aria-pressed'],'true');
  next.dock.querySelector('.cd-reset').click();
  assert.equal(next.host.dataset.cobraDensity,'comfort');
  assert.equal(next.host.dataset.cobraClean,'on');
  assert.deepEqual(next.values['copiadorDeQuarto.cleanFavorites.v1'],['mode','wired']);
});

test('temas e tamanho de leitura persistem e restauram os padrões',()=>{
  const t=setup();
  assert.equal(t.host.dataset.cobraTheme,'slime');
  assert.equal(t.host.dataset.cobraDisplay,'normal');
  const theme=t.dock.querySelector('.cd-theme');
  theme.value='ocean';theme.fire('change');
  assert.equal(t.host.dataset.cobraTheme,'ocean');
  const display=t.dock.querySelector('.cd-display');
  display.value='large';display.fire('change');
  assert.equal(t.host.dataset.cobraDisplay,'large');
  const next=setup(t.values);
  assert.equal(next.host.dataset.cobraTheme,'ocean');
  assert.equal(next.host.dataset.cobraDisplay,'large');
  next.dock.querySelector('.cd-reset').click();
  assert.equal(next.host.dataset.cobraTheme,'slime');
  assert.equal(next.host.dataset.cobraDisplay,'normal');
  const invalid=setup({'copiadorDeQuarto.studioTheme.v4':'desconhecido','copiadorDeQuarto.studioDisplay.v1':'invalid'});
  assert.equal(invalid.host.dataset.cobraTheme,'slime');
  assert.equal(invalid.host.dataset.cobraDisplay,'normal');
});


test('Colorindo aparece junto do Autoclick e abre a ferramenta real',()=>{
  const t=setup();
  const row=t.row('Autoclick / Colorindo');
  assert.equal(row.parentElement.children[0].textContent,'Autoclick');
  t.search('colorindo');
  assert.equal(row.hidden,false);
  assert.equal(t.row('Chat').hidden,true);
  row.children[0].click();
  assert.equal(t.ui.fabac.clicks,1);
});


test('launcher mostra o nome do produto',()=>{
  const t=setup();
  assert.equal(t.launcher.textContent,'Cobra Tool');
});


test('atualização usa Slime por padrão sem perder favoritos',()=>{
  const t=setup({'copiadorDeQuarto.studioTheme.v2':'classic','copiadorDeQuarto.cleanFavorites.v1':['colorindo']});
  assert.equal(t.host.dataset.cobraTheme,'slime');
  assert.equal(t.row('Autoclick / Colorindo').parentElement.children[0].textContent,'★ Favoritos');
});


test('skin do hotel pode ser desativada e restaurada',()=>{
  const t=setup();const c=t.dock.querySelector('.cd-native');assert.equal(c.checked,true);c.checked=false;c.fire('change');assert.equal(t.values.native,false);const next=setup(t.values);assert.equal(next.dock.querySelector('.cd-native').checked,false);next.dock.querySelector('.cd-reset').click();assert.equal(next.values.native,true);
});

test('busca descobre recursos pelo conteúdo e atalhos recentes respeitam acesso',()=>{
  const t=setup();t.search('escultura');assert.equal(t.row('Ajudante de construção').hidden,false);assert.equal(t.row('Chat').hidden,true);
  t.search('');t.row('Ajudante de construção').children[0].click();assert.deepEqual(t.values['copiadorDeQuarto.experienceRecent.v1'],['build']);
  const next=setup(t.values,['fabcn']);assert.equal(next.dock.querySelector('.cd-recent').hidden,true);
});

test('ferramentas e ajustes em vistas separadas; reabrir volta às ferramentas',()=>{
  const t=setup(), tools=t.dock.querySelector('.cd-nav-tools'), prefs=t.dock.querySelector('.cd-nav-prefs');
  assert.equal(t.dock.dataset.view,'tools');
  prefs.click();
  assert.equal(t.dock.dataset.view,'settings');
  assert.equal(prefs.attrs['aria-pressed'],'true');
  assert.equal(tools.attrs['aria-pressed'],'false');
  t.dock.querySelector('.cd-close').click();
  t.launcher.click();
  assert.equal(t.dock.dataset.view,'tools');
});

test('fonte dos jogadores ajusta apenas o texto, persiste e volta ao padrão',()=>{
  const t=setup(), select=t.dock.querySelector('.cd-player-font');
  assert.equal(select.value,'normal');
  assert.equal(t.head.children.length,1);
  for(const size of ['16','18']){
    select.value=size;select.fire('change');
    assert.equal(t.host.dataset.playerFont,size);
    assert.equal(t.host.dataset.cobraDisplay,'normal');
    assert.equal(t.head.children.length,2);
    const css=t.head.children.find(e=>e.id==='cobra-player-font').textContent;
    assert.ok(css.includes(size+'px') && css.includes('.chat-bubble'));
    assert.doesNotMatch(css,/canvas|transform:|zoom:/);
  }
  const next=setup(t.values);
  assert.equal(next.host.dataset.playerFont,'18');
  next.dock.querySelector('.cd-reset').click();
  assert.equal(next.host.dataset.playerFont,undefined);
  assert.equal(next.head.children.length,1);
  assert.equal(setup({'copiadorDeQuarto.playerFont.v1':'99'}).head.children.length,1);
});
test('Painéis conserva o atalho e continua acessível pela busca antiga',()=>{
  const t=setup();
  for(const word of ['paineis','copiar','geradores']){
    t.search(word);
    assert.equal(t.row('Painéis').hidden,false);
  }
});

test('só sussurros recebem o fundo ajustável e o negrito opcional',()=>{
  const t=setup(),bg=t.dock.querySelector('.cd-whisper-bg'),bold=t.dock.querySelector('.cd-whisper-bold');
  const css=ctx=>ctx.head.children.find(e=>e.id==='cobra-whisper-style').textContent;
  assert.equal(bg.value,'clear');
  assert.equal(bold.checked,true);
  assert.match(css(t),/type-1/);
  assert.doesNotMatch(css(t),/type-0|type-2|opacity:|messenger/);
  assert.ok(css(t).includes('rgba(8,14,20,0)'));
  bold.checked=false;bold.fire('change');
  bg.value='medium';bg.fire('change');
  const next=setup(t.values);
  assert.ok(css(next).includes('rgba(8,14,20,0.5)'));
  assert.doesNotMatch(css(next),/font-weight/);
  bg.value='game';bg.fire('change');
  assert.equal(css(t),'');
  t.dock.querySelector('.cd-reset').click();
  assert.equal(bg.value,'clear');
  assert.equal(bold.checked,true);
});

test('o chat do app está desligado: o botão nasce escondido e nada o mostra',()=>{
  const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
  assert.match(src,/<button class="fab fabchat" hidden /);
  assert.doesNotMatch(src,/fabchat\.hidden\s*=/);
});

test('o menu e o botão CobraTools arrastam, guardam o lugar e voltam',()=>{
  const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
  assert.match(src,/makeDraggable\(menu, topo, 'menu'\)/); assert.match(src,/makeDraggable\(abre, abre, 'b-menu', true\)/);
  assert.match(src,/if \(launch\.__arrastou\) \{ launch\.__arrastou = false; return; \}/);
  const a=src.indexOf('  const arrastaveis = [];'),b=src.indexOf("  if (typeof addEventListener === 'function') {\n    addEventListener('resize'",a);
  assert.ok(a>0&&b>a);
  const janela={},on=(t,f)=>{(janela[t] ||= new Set()).add(f);},off=(t,f)=>{janela[t]?.delete(f);},solta=(t,e)=>{for(const f of [...(janela[t]||[])])f(e);};
  const POS={},salvo=[];
  const {makeDraggable,voltaLugar}=new Function('POS','POS_KEY','store','window','addEventListener','removeEventListener','setTimeout','ResizeObserver',
    src.slice(a,b)+'\nreturn {makeDraggable,voltaLugar};')(POS,'k',{set:(k,v)=>salvo.push(JSON.stringify(v))},{innerWidth:1000,innerHeight:700},on,off,()=>{},undefined);
  const el=(w,h)=>({l:600,t:100,style:{},dataset:{},ev:{},addEventListener(t,f){this.ev[t]=f;},getBoundingClientRect(){return {left:parseInt(this.style.left)||this.l,top:parseInt(this.style.top)||this.t,width:w,height:h};}});
  const alvo=dentro=>({closest:()=>dentro?{}:null});
  const arrasta=(h,de,para,dentro)=>{h.ev.pointerdown({button:0,target:alvo(dentro),clientX:de[0],clientY:de[1]});solta('pointermove',{clientX:para[0],clientY:para[1]});solta('pointerup',{});};
  const menu=el(400,500),topo=el(400,50); makeDraggable(menu,topo,'menu');
  arrasta(topo,[650,120],[250,150]); assert.deepEqual(POS.menu,{l:200,t:130});
  arrasta(topo,[250,150],[-900,-900]); assert.deepEqual(POS.menu,{l:0,t:0},'não sai da tela');
  arrasta(topo,[10,10],[300,300],true); assert.deepEqual(POS.menu,{l:0,t:0},'o × e a busca não arrastam');
  topo.ev.dblclick({target:alvo(false)}); assert.equal(POS.menu,undefined); assert.equal(menu.dataset.movido,undefined); assert.equal(menu.style.left,'');
  const botao=el(146,44); makeDraggable(botao,botao,'b-menu',true);
  arrasta(botao,[610,110],[612,111]); assert.equal(botao.__arrastou,undefined,'tremida é clique, não arraste');
  arrasta(botao,[610,110],[210,310]); assert.equal(botao.__arrastou,true); assert.deepEqual(POS['b-menu'],{l:200,t:300});
  voltaLugar(botao,'b-menu'); assert.equal(POS['b-menu'],undefined); assert.equal(salvo.at(-1),'{}');
});
