// Identidade slime: seções do Ajudante, alcance do tema e limites do hotel.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const css=src.slice(src.indexOf('const COBRA_SLIME_CSS = `'),src.indexOf("`.replace(/@@/g"));
const helper=src.slice(src.indexOf('<section class="panel cnpanel"')>=0?src.indexOf('<section class="panel cnpanel"'):src.indexOf('class="panel cnpanel"'),src.indexOf('class="panel cmdpanel"'));

test('cada cartão do Ajudante tem uma seção com botão',()=>{
  const view=helper.slice(helper.indexOf('<div class="cnview"'));
  const secs=new Set([...helper.matchAll(/data-a="cnSec" data-sec="(\w+)"/g)].map(m=>m[1]));
  assert.deepEqual([...secs].sort(),['area','help','pos','tools','wall']);
  const cards=[...view.matchAll(/<div (?:data-sec="(\w+)" )?class="cncard/g)];
  assert.ok(cards.length>=8);
  for(const c of cards)assert.ok(secs.has(c[1]),'cartão sem seção: '+view.slice(c.index,c.index+90));
  for(const s of secs)assert.ok(css.includes('.cnview[data-sec="'+s+'"] > [data-sec="'+s+'"]'),s);
});

test('abrir régua ou parede pelo comando troca para a seção certa',()=>{
  const mk=(sec)=>({dataset:{sec},attrs:{},setAttribute(k,v){this.attrs[k]=v;}});
  const buttons=['pos','area','wall','tools','help'].map(mk);
  const cards={'.cnr-card':mk('area'),'.cnwallfree':mk('wall')};
  for(const c of Object.values(cards))c.closest=()=>c;
  const view={dataset:{sec:'pos'},scrollTop:50,querySelector:s=>cards[s]||null};
  const root={querySelector:s=>s==='.cnview'?view:buttons.find(b=>s.includes('"'+b.dataset.sec+'"'))||null,querySelectorAll:()=>buttons};
  const code=src.slice(src.indexOf('  function cnSection(target)'),src.indexOf('  function catalogAssistant('));
  const cnSection=new Function('ui',code+';return cnSection;')({root});
  cnSection('.cnr-card');assert.equal(view.dataset.sec,'area');assert.equal(view.scrollTop,0);
  cnSection('.cnwallfree');assert.equal(view.dataset.sec,'wall');
  assert.equal(buttons.find(b=>b.dataset.sec==='wall').attrs['aria-pressed'],'true');
  assert.equal(buttons.find(b=>b.dataset.sec==='area').attrs['aria-pressed'],'false');
  cnSection('help');assert.equal(view.dataset.sec,'help');
  cnSection('naoexiste');cnSection('.sumiu');assert.equal(view.dataset.sec,'help');
});

test('tema sem imagem externa e com movimento reduzido respeitado',()=>{
  assert.ok(!/url\(|data:/.test(css),'o hotel bloqueia imagens de fora');
  assert.match(css,/prefers-reduced-motion:reduce/);
  assert.match(css,/data-cobra-lite="on"/);
  assert.match(src,/COBRA_SLIME_CSS = `[\s\S]*?`\.replace\(\/@@\/g, ':host\(:not\(\[data-cobra-theme="classic"\]\)\)'\)/);
  for(const m of css.matchAll(/@keyframes slime\w+ \{(.*)\}/g))assert.ok(!/width|height|top|left|margin/.test(m[1]),'animação só com transform e opacity');
});
