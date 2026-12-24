'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const ids=['home','tools','ai','desktop','news','help'];
assert.deepEqual([...html.matchAll(/<div class="portal-panel" data-portal-panel="([^"]+)"/g)].map(m=>m[1]),ids);
const home=html.split('<div class="portal-panel" data-portal-panel="home">')[1].split('<div class="portal-panel" data-portal-panel="tools">')[0];
assert.ok(home.includes('Como instalar o CobraTools'));assert.ok(home.includes('Permitir scripts do usuário'));
const version = require('../package.json').version;
const hero = home.match(/<section class="hero"[\s\S]*?<\/section>/)[0];
assert.ok(hero.includes('CobraTools ' + version + ' · Ver novidades'));
const scriptUrl = './copiador-de-quarto.user.js';
const primary = section => section.match(/<a class="btn primary" href="([^"]+)"/)?.[1];
assert.match(primary(hero), /^https:\/\/chromewebstore\.google\.com\/detail\/cobratools\//); // a extensão vem primeiro no topo
assert.match(hero, /href="\.\/copiador-de-quarto\.user\.js">Instalar com Tampermonkey/);
assert.match(hero, /href="#instalar"/);
assert.match(hero, /href="https:\/\/chromewebstore\.google\.com\/detail\/cobratools\//);
assert.equal(primary(home.split('id="instalar"')[1].split('</section>')[0]), scriptUrl);
assert.equal(primary(home.split('class="section install-version"')[1]), scriptUrl);
for(const id of ['central','arquitetura','architect','baixar','novidades','duvidas'])assert.ok(!home.includes('id="'+id+'"'));
const panels=ids.map(id=>({dataset:{portalPanel:id},hidden:false}));
const links=ids.map(id=>({dataset:{portalTab:id},current:false,setAttribute(k,v){if(k==='aria-current')this.current=v==='page'},removeAttribute(k){if(k==='aria-current')this.current=false}}));
const names={inicio:0,instalar:0,permissao:0,central:1,architect:2,baixar:3,'tutorial-mac':3,novidades:4,duvidas:5};
const targets=Object.fromEntries(Object.entries(names).map(([id,n])=>[id,{tagName:id==='tutorial-mac'?'DETAILS':'SECTION',closest:()=>panels[n],scrollIntoView(){},open:false}]));
let change;
const sandbox={location:{hash:''},document:{querySelectorAll:s=>s.includes('tab')?links:panels,getElementById:id=>targets[id]},window:{addEventListener:(e,fn)=>{change=fn},scrollTo(){}},requestAnimationFrame:fn=>fn()};
const js=html.match(/<script id="portal-navigation">([\s\S]*?)<\/script>/)[1];vm.runInNewContext(js,sandbox);
function check(n){assert.deepEqual(panels.map(p=>p.hidden),ids.map((_,i)=>i!==n));assert.deepEqual(links.map(a=>a.current),ids.map((_,i)=>i===n));}
check(0);
for(const [id,n] of Object.entries(names)){sandbox.location.hash='#'+id;change();check(n);}
assert.equal(targets['tutorial-mac'].open,true);sandbox.location.hash='#unknown';change();check(0);
console.log('Portal: instalação inicial, 6 abas, links diretos e navegação aprovados.');
