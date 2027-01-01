'use strict';
// Regressão negativa: esta compilação não oferece mais chat externo.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {furnidata,packet}=require('./fake-packets.js');
const code=fs.readFileSync(process.argv[2],'utf8'),listeners=[],requests=[],outgoing=[];
class FakeWS extends EventTarget{constructor(url){super();this.url=url;this.readyState=1;}send(){}}
const document=new EventTarget();document.getElementById=()=>null;document.querySelector=()=>null;
const add=document.addEventListener.bind(document);
document.addEventListener=(name,...args)=>{listeners.push(name);return add(name,...args);};
for(const name of ['vinichat:ola','vinichat:enviar','vinichat:priv'])add(name,()=>outgoing.push(name));
const context={console:{...console,info(){},warn(){}},TextDecoder,TextEncoder,Blob,Promise,setTimeout,clearTimeout,URL,MessageEvent,CustomEvent,document,WebSocket:FakeWS,
 fetch:async url=>{requests.push(String(url));return new Response(JSON.stringify(furnidata));},XMLHttpRequest:class{open(){}},confirm:()=>true};
context.window=context;vm.createContext(context);vm.runInContext(code,context);
assert.equal(context.__roomCopier.chat,undefined);
assert(!listeners.some(name=>/^vinichat:|^copiador-claude:/.test(name)));
const socket=new context.WebSocket('wss://hotel');
socket.dispatchEvent(new MessageEvent('message',{data:packet(2725,w=>w.int(1).str('Cobra')).slice().buffer}));
document.dispatchEvent(new CustomEvent('vinichat:pronto',{detail:JSON.stringify({versao:'9.0.0'})}));
assert.equal(context.__roomCopier.chat,undefined);assert.equal(outgoing.length,0);
assert(!requests.some(url=>/chatdoscrip|bananablet|translate\.googleapis/.test(url)));
assert(context.__roomCopier.paste,'As ferramentas locais continuam expostas.');
console.log('Chat externo removido: não há API, assinatura de ajudante ou requisição ao serviço.');
