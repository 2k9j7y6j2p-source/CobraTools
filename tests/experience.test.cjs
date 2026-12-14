'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const a=require('../cobra-experience.js');
const list=[{"id":"build","visible":true,"disabled":false,"title":"Construção"},{"id":"wired","visible":false,"title":"Wired"},{"id":"mode","visible":true,"title":"Modo"},{"id":"chat","visible":true,"title":"Chat"},{"id":"commands","visible":true,"title":"Comandos"}];
assert.deepEqual(a.visibleTools(list).map(t=>t.id),['build','chat','commands']);
assert.equal(a.visibleTools(list,'escultura')[0].id,'build');
assert.equal(a.visibleTools(list,'wired').length,0);
assert.deepEqual(a.sanitize({visited:['build','invalid','build','wired']}),{visited:['build','wired'],dismissed:false});
assert.deepEqual(a.progress(a.sanitize({visited:['build','wired']}),list),{total:2,done:1});
assert.equal(a.validMode('bad'),'safe');
assert.equal(a.validMode('off'),'off');
const main=fs.readFileSync(path.join(__dirname,'../copiador-de-quarto.user.js'),'utf8');
const src=fs.readFileSync(path.join(__dirname,'../cobra-experience.js'),'utf8').replace(/^'use strict';\n/,'').replace(/\nmodule.exports=createCobraExperience\(\);\n$/,'');
assert.ok(main.includes('const COBRA_EXPERIENCE = ('+src+')();'));
assert.ok(main.includes('if(!link||!available(link.source)||link.source.disabled)return false;'));
const css=main.match(/const COBRA_NATIVE_SAFE_CSS = cobraNativeScopedCss\(`([\s\S]*?)`\);/)[1];
assert.ok(!/canvas|\.modal-body|\.card-body|\.bg-white|display:|position:|opacity:|filter:/.test(css));
assert.ok(css.includes('.nitro-card-header'));
assert.ok(main.includes("let cobraNativeMode=store.get(COBRA_NATIVE_MODE_KEY)==='full'?'full':'safe';"));
console.log('Experience: busca, permissões, progresso, modo seguro, paridade e superfícies protegidas OK.');

class E {
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.listeners={};this.hidden=false;this.disabled=false;this.isConnected=true;this.value='';this.textContent='';}
  append(...children){for(const c of children){if(c.parentElement)c.parentElement.children=c.parentElement.children.filter(x=>x!==c);c.parentElement=this;this.children.push(c);}}
  appendChild(c){this.append(c);return c;}
  replaceChildren(...children){this.children=[];this.append(...children);}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f);}
  focus(){this.focused=true;}
  querySelector(q){return this.all().find(c=>q==='[data-cobra-experience]'?c.dataset.cobraExperience:q.startsWith('.')?c.className===q.slice(1):false)||null;}
  all(){return this.children.flatMap(c=>[c,...c.all()]);}
  async fire(type='click',opts={}){for(const fn of this.listeners[type]||[])await fn({target:this,key:'',stopPropagation(){},preventDefault(){},...opts});}
}
async function uiTest(){
 const root=new E(),host=new E(),dock=new E();dock.className='cobra-dock';root.append(dock);
 let allowed=true,mode='safe',display='normal',lite=false,opened=[],saved=null;
 const bridge={read:()=>saved,write:(_,v)=>{saved=v;},authorized:()=>allowed,tools:()=>list,openTool:id=>{opened.push(id);return true;},status:()=>({connected:true}),visualMode:()=>mode,setVisual:v=>{mode=v;},setDisplay:v=>{display=v;},setLite:v=>{lite=v;},copyReport:async()=>true};
 const ui=a.mount({root,host,doc:{createElement:t=>new E(t)},bridge});
 const panel=root.querySelector('[data-cobra-experience]');const launch=dock.querySelector('.cx-entry');
 assert.ok(panel.hidden);assert.ok(launch);
 await launch.fire();assert.equal(panel.hidden,false);assert.equal(launch.attrs['aria-expanded'],'true');
 const find=(text)=>panel.all().find(e=>e.tagName==='BUTTON'&&e.textContent===text);
 const search=panel.querySelector('.cx-search');search.value='escultura';await search.fire('input');
 assert.equal(panel.all().filter(e=>e.tagName==='BUTTON'&&e.textContent==='Explorar ferramenta').length,1);
 await find('Explorar ferramenta').fire();await Promise.resolve();assert.deepEqual(opened,['build']);assert.equal(panel.hidden,true);
 assert.deepEqual(saved.visited,['build']);
 await launch.fire();await find('Visual e desempenho').fire();
 await find('Original').fire();assert.equal(mode,'off');
 await find('Ampliar leitura').fire();assert.equal(display,'large');
 await find('Reduzir efeitos').fire();assert.equal(lite,true);
 await panel.fire('keydown',{key:'Escape'});assert.equal(panel.hidden,true);
 await launch.fire();allowed=false;ui.refresh();assert.equal(panel.hidden,true);
 await launch.fire();assert.equal(panel.hidden,true);
 console.log('Experience UI: abrir, buscar, progresso, aparência, leitura, modo leve, Escape e bloqueio OK.');
}
uiTest().catch(e=>{console.error(e);process.exitCode=1;});
