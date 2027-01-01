'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const start=src.indexOf('  const COBRA_NATIVE_KEY='),end=src.indexOf('  // Intro independente do CSS dos menus:',start);
assert.ok(start>=0&&end>start);
function setup(){
  const attrs={},els={},saved={},S={liberado:true,bloqueado:false};
  const root={dataset:{},setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]},getAttribute(k){return attrs[k]??null},appendChild(e){els[e.id]=e}};
  const cardAttrs=new Set(),card={friend:false,querySelector(sel){return this.friend&&sel.includes('.nitro-friends,')?{}:null;},matches:()=>false,hasAttribute:k=>cardAttrs.has(k),setAttribute:k=>cardAttrs.add(k),removeAttribute:k=>cardAttrs.delete(k)};
  const document={documentElement:root,head:root,getElementById:id=>els[id],createElement:()=>({dataset:{}}),querySelectorAll:s=>s==='.nitro-card'?[card]:[]};
  const api=new Function('document','store','S','VERSION','ui','entryIntroReady',src.slice(start,end)+'\nreturn {sync:cobraNativeSync,set:cobraNativeSet,report:cobraNativeReport,ready:v=>{entryIntroReady=v},css:COBRA_NATIVE_CSS,scoped:COBRA_NATIVE_SCOPED_CSS};')(document,{get:k=>saved[k],set:(k,v)=>saved[k]=v},S,'3.2.5',{host:{dataset:{cobraIntro:'pending'}}},false);
  return {api,attrs,els,S,card,cardAttrs};
}
test('skin nativa só inicia depois da aterrissagem, e desliga imediatamente',()=>{
  const t=setup();t.api.sync();assert.equal(t.attrs['data-cobra-native'],undefined);
  t.api.ready(true);t.api.sync();assert.equal(t.attrs['data-cobra-native'],'on');
  const first=t.els['cobra-tools-native-skin'];t.api.sync();assert.equal(t.els['cobra-tools-native-skin'],first);
  assert.equal(t.api.report().matches['.nitro-card'],1);t.api.set(false);assert.equal(t.attrs['data-cobra-native'],undefined);
});
test('skin respeita autorização e não estiliza canvas do jogo',()=>{
  const t=setup();t.api.ready(true);t.S.bloqueado=true;t.api.sync();assert.equal(t.attrs['data-cobra-native'],undefined);
  assert.ok(t.api.css.includes('.nitro-toolbar'));assert.ok(t.api.css.includes('.nitro-chat-input-container'));assert.ok(t.api.css.includes('.nitro-card-header'));
  assert.ok(!t.api.css.includes(' canvas'));assert.ok(!t.api.css.includes(' img'));
});

test('barra de amigos e menus expandidos mantêm o CSS original do jogo',()=>{
  const {api}=setup();
  assert.ok(!api.css.includes('.friend-bar-item'));
  assert.ok(!api.css.includes('#toolbar-friend-bar-container'));
  for(const name of ['.friend-bar','.friend-bar-item','#toolbar-friend-bar-container','.friend-search-container']){
    assert.ok(api.scoped.includes(name));
  }
  assert.ok(!src.includes('data-cobra-verde="vip"'));assert.ok(src.includes('[data-cobra-verde="basico"]'));
});

test('menu de amigos, busca, convites e remoção usam aparência nativa',()=>{
  const t=setup();t.card.friend=true;t.api.ready(true);t.api.sync();
  assert.ok(t.cardAttrs.has('data-cobra-console-native'));
  for(const name of ['.nitro-friends,','.nitro-friends-remove-confirmation','.nitro-friends-room-invite','.friends-container','.friends-search-container','.friend-row']){
    assert.ok(t.api.scoped.includes(name));
  }
  t.card.friend=false;t.api.sync();assert.ok(!t.cardAttrs.has('data-cobra-console-native'));
  assert.ok(src.includes("if(el.closest(COBRA_FRIENDS_NATIVE))delete el.dataset.cobraVerde"));
});

test('painel de mobis (:furni) fica com as cores do jogo e nick em fundo claro usa verde escuro',()=>{
  const {api}=setup();
  assert.ok(src.includes('.nitro-chooser-widget'));
  const a=src.indexOf('  const COBRA_PANEL_NATIVE ='),b=src.indexOf('  function cobraConsoleNative()',a);
  assert.ok(a>0&&b>a);
  const estilo=(color,backgroundColor)=>({color,backgroundColor,backgroundImage:'none'});
  const no=(st,pai,texto)=>({st,parentElement:pai,dataset:{},childNodes:texto?[{nodeType:3,textContent:texto}]:[]});
  const painel=(texto,fundo)=>{const card=no(estilo('rgb(0,0,0)',fundo),null),l=Array.from({length:10},(_,i)=>no(estilo(texto,'rgba(0, 0, 0, 0)'),card,'Mobi '+i));card.getElementsByTagName=()=>l;card.querySelectorAll=()=>l;return {card,l};};
  const f=new Function('getComputedStyle','document',src.slice(a,b)+'\nreturn {ilegivel:cobraPainelIlegivel,fundo:cobraFundoClaro};')(e=>e.st,{documentElement:{getAttribute:()=>'on'}});
  assert.equal(f.ilegivel(painel('rgb(20,20,20)','rgb(27,51,39)').card),true);
  assert.equal(f.ilegivel(painel('rgb(244,252,242)','rgb(27,51,39)').card),false);
  assert.equal(f.ilegivel(painel('rgb(0,0,0)','rgb(240,240,240)').card),false);
  const claro=painel('rgb(0,0,0)','rgb(240,240,240)').l[0];f.fundo(claro,'basico');assert.equal(claro.dataset.cobraFundo,'claro');
  const escuro=painel('rgb(0,0,0)','rgb(20,30,20)').l[0];f.fundo(escuro,'basico');assert.equal(escuro.dataset.cobraFundo,undefined);
  assert.ok(!api.css.includes('chooser'));
});
