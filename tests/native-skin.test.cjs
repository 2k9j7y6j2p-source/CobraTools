'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const start=src.indexOf('  const COBRA_NATIVE_KEY='),end=src.indexOf('  // Intro independente do CSS dos menus:',start);
assert.ok(start>=0&&end>start);
function setup(){
  const attrs={},els={},saved={},S={liberado:true,bloqueado:false};
  const root={dataset:{},setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]},getAttribute(k){return attrs[k]??null},appendChild(e){els[e.id]=e}};
  const card={querySelector:()=>null,matches:()=>false,hasAttribute:()=>false};
  const document={documentElement:root,head:root,getElementById:id=>els[id],createElement:()=>({dataset:{}}),querySelectorAll:s=>s==='.nitro-card'?[card]:[]};
  const api=new Function('document','store','S','VERSION','ui','entryIntroReady',src.slice(start,end)+'\nreturn {sync:cobraNativeSync,set:cobraNativeSet,report:cobraNativeReport,ready:v=>{entryIntroReady=v},css:COBRA_NATIVE_CSS,scoped:COBRA_NATIVE_SCOPED_CSS};')(document,{get:k=>saved[k],set:(k,v)=>saved[k]=v},S,'3.2.5',{host:{dataset:{cobraIntro:'pending'}}},false);
  return {api,attrs,els,S};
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
  assert.ok(src.includes('[data-cobra-verde="vip"]::after'));
});
