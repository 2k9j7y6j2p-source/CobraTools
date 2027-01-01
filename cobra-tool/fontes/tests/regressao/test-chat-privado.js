'use strict';
// Regressão negativa: respostas de um antigo bot não reativam os canais privados.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {furnidata,packet}=require('./fake-packets.js');
const requests=[],outgoing=[];class FakeWS extends EventTarget{constructor(url){super();this.url=url;this.readyState=1;}send(){}}
const document=new EventTarget();document.getElementById=()=>null;document.querySelector=()=>null;
document.addEventListener('vinichat:priv',event=>outgoing.push(event.detail));
const context={console:{...console,info(){},warn(){}},TextDecoder,TextEncoder,Blob,Promise,setTimeout,clearTimeout,URL,MessageEvent,CustomEvent,document,WebSocket:FakeWS,
 fetch:async url=>{requests.push(String(url));return new Response(JSON.stringify(furnidata));},XMLHttpRequest:class{open(){}},confirm:()=>true};
context.window=context;vm.createContext(context);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),context);
const socket=new context.WebSocket('wss://hotel');
for(const nick of ['Cobra','OutraConta']){
 socket.dispatchEvent(new MessageEvent('message',{data:packet(2725,w=>w.int(nick==='Cobra'?1:2).str(nick)).slice().buffer}));
 document.dispatchEvent(new CustomEvent('vinichat:priv-resposta',{detail:JSON.stringify({id:'p1',status:200,json:{conta:{nick}}})}));
 assert.equal(context.__roomCopier.chat,undefined);
}
assert.equal(outgoing.length,0);assert(!requests.some(url=>/chatdoscrip|bananablet/.test(url)));
assert.equal(typeof context.__roomCopier.local.open,'function');
console.log('Canais privados removidos: eventos antigos e troca de conta não geram chamadas externas.');
