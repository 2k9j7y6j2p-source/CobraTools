const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {packet}=require('./regressao/fake-packets.js');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
function parte(de,ate){
 const i=src.indexOf(de),j=src.indexOf(ate,i);
 assert(i>=0&&j>i,de);return src.slice(i,j);
}
function carregar(trechos,ctx,saida){
 return new Function(...Object.keys(ctx),"'use strict';\n"+trechos.join('\n')+'\nreturn {'+saida+'}')( ...Object.values(ctx));
}
function sala(){return {ws:{},me:{id:912},floorObs:{me:2},floor:new Map(),seen:{floorList:true},
 furni:{floor:new Map()},liberado:true,bloqueado:false,room:{id:83,heightmap:Array(15).fill('0'.repeat(15)).join('\r')}};}
function montar(){
 const S=sala(),wire='wf_slc_furni_area',t={x:4,y:3};
 const ctx={S,isWiredCls:c=>c.startsWith('wf_'),round:n=>Math.round(n*1e4)/1e4,connected:()=>true,
  isVoid:(x,y)=>x<0||y<0||x>=15||y>=15,linhasDaPlanta:m=>({cru:m.split('\r')}),tileHeight:()=>1,classnameOf:(_,v)=>v===7?wire:'banco'};
 const api=carregar([parte('  function wcopyPrimeira(cp)','  function wcopyPrimeiraNome'),parte('// COBRA WIRED GEOMETRIA','// COBRA WIRED FIM GEOMETRIA')],ctx,'prepararWired,conferirWired,matchCopy,variavelWired,ordemGravacao,mesmaConfig');
 const cp={anchor:{x:4,y:7},items:[{classname:wire,sid:10,spriteId:7,name:'Pilha',rz:1.2,rot:0,dx:0,dy:0,height:.5,def:{kind:'wiredSelector',i:[5,9,3,2]}},
  {classname:'banco',sid:11,name:'Banco',spriteId:3,dx:1,dy:2,rz:0,w:3,h:2,rot:0}]};
 return {S,api,t,cp};
}
test('Giros de área e da base 3 × 2 ao redor da primeira pilha, sem alterar a origem',()=>{
 const {cp,api}=montar(),antes=JSON.stringify(cp);
 for(const [ang,dim] of [[0,[1,2,3,2]],[1,[0,1,2,3]],[2,[0,0,3,2]],[3,[2,0,2,3]]]){
  const girado=api.prepararWired(cp,{ang,dz:1.25});
  const m=girado.items.find(it=>it.sid===11),w=girado.items.find(it=>it.sid===10);
  assert.deepEqual([m.dx,m.dy,m.bw,m.bh],dim);
  assert.deepEqual(w.def.i,[m.dx+4,m.dy+7,m.bw,m.bh]);
  assert.deepEqual([w.dx,w.dy],[girado.primeira.dx,girado.primeira.dy]);
  assert.equal(w.rz,2.45);assert.equal(m.rot,ang*2);
 }
 assert.equal(JSON.stringify(cp),antes);
});
test('Pilha compacta usa espessura e rejeita área fora do piso',()=>{
 const {cp,api}=montar();cp.items.push({...cp.items[0],sid:12,rz:5.2});
 const v=api.prepararWired(cp,{ordem:'compacta'});
 assert.equal(v.items.find(i=>i.sid===12).rz,1.7);
 assert.throws(()=>api.conferirWired(v,{x:13,y:14}),/fora/);
 assert.equal(api.conferirWired(v,{x:3,y:3}),1);
});
test('Correspondência exige classe, altura relativa, direção e um único destino livre',()=>{
 const {S,api,cp,t}=montar(),v=api.prepararWired(cp);
 const item={id:43,spriteId:7,...t,z:2.25,rot:0};S.floor.set(item.id,item);
 assert.equal(api.matchCopy(v,t).get(10),43);
 assert.equal(api.matchCopy(v,t,new Set([43])).size,0);
 item.rot=2;assert.equal(api.matchCopy(v,t).size,0);
 item.rot=0;item.z=2.26;assert.equal(api.matchCopy(v,t).size,0);
 item.z=2.2;S.floor.set(44,{...item,id:44});assert.equal(api.matchCopy(v,t).size,0);
 S.floor.delete(44);v.items.push({...v.items.find(i=>i.sid===10),sid:12});
 assert.equal(api.matchCopy(v,t).size,0);
});
test('Variáveis com nome e tipo, dependências e ativador no final',()=>{
 const {api,cp}=montar();cp.varMeta={210:{name:'saldo',type:2}};
 const lista=new Map([[38,{name:'saldo',type:1,id:38}],[39,{name:'saldo',type:2,id:39}]]);
 assert.equal(api.variavelWired(210,cp,lista,new Map(),83),39);
 lista.set(40,{name:'saldo',type:2,id:40});assert.equal(api.variavelWired(210,cp,lista,new Map(),83),undefined);
 assert.equal(api.variavelWired(211,cp,lista,new Map(),83),undefined);
 assert.deepEqual(api.ordemGravacao(['wiredTrigger','wiredAction','wiredVariable'].map(kind=>({def:{kind}})),cp).map(it=>it.def.kind),['wiredVariable','wiredAction','wiredTrigger']);
 assert.equal(api.mesmaConfig({ids:[3,2],delay:2},{ids:[2,3],delay:1}),false);
});
test('VIP exige resposta do grupo do jogo na conta e conexão certas. Revoga ao sair, trocar ou expirar',()=>{
 const S=sala(),cache=new Map(),pedidos=[];
 let agora=100000;
 const ctx={S,utf8:new TextDecoder(),connected:()=>true,sessionIdentitySeen:true,COBRA_GROUP_ID:585560,Date:{now:()=>agora},
  store:cache,send:(n,fn)=>pedidos.push(packet(n,fn))};
 const a=carregar([parte('  class Reader {','  function count('),parte('// COBRA GRUPO.','// FIM COBRA GRUPO')],ctx,'verGrupoVIP,lerGrupoVIP,favoritosVIP,zerarVIP');
 const resp=(status,id=585560)=>packet(1702,w=>w.int(id).bool(true).int(1).str('Grupo').str('descrição').str('selo').int(42).str('Quarto').int(status).int(8).bool(true).str('hoje').bool(false).bool(false).str('Dono').bool(false).bool(false).int(5).bool(false).str('visual')).slice(6);
 const fav=()=>a.favoritosVIP({conta:S.me.id,id:101});
 for(const st of [0,2]){
  assert.equal(a.verGrupoVIP(),null);a.lerGrupoVIP(resp(st),S.ws);assert.throws(fav);a.zerarVIP();
 }
 assert.deepEqual(pedidos[0],packet(2991,w=>w.int(585560).bool(false)));
 a.verGrupoVIP();a.lerGrupoVIP(resp(1),{});a.lerGrupoVIP(resp(1,11),S.ws);assert.throws(fav);
 a.lerGrupoVIP(resp(1),S.ws);assert.equal(a.verGrupoVIP(),912);assert.deepEqual(fav(),[101]);
 a.lerGrupoVIP(resp(0),S.ws);assert.throws(fav);
 a.lerGrupoVIP(resp(1),S.ws);assert.throws(fav);
 agora+=61000;a.verGrupoVIP();a.lerGrupoVIP(resp(1),S.ws);assert.equal(a.verGrupoVIP(),912);
 S.me.id++;assert.throws(fav);a.verGrupoVIP();a.lerGrupoVIP(resp(1),S.ws);assert.deepEqual(a.favoritosVIP({conta:S.me.id}),[]);
 agora+=61000;assert.throws(fav);a.verGrupoVIP();a.lerGrupoVIP(resp(1).slice(0,-1),S.ws);assert.throws(fav);
});
test('Anti-AFK não anda nem fala, evita duplicação e para na troca de sala',()=>{
 const S=sala(),envios=[];let agora=30000,callback;
 const a=carregar([parte('// COBRA PRESENCA','// COBRA FIM PRESENCA')],{S,ui:null,sessionIdentitySeen:true,connected:()=>true,Date:{now:()=>agora},
  send:(n,fn)=>envios.push(packet(n,fn)),setTimeout:f=>(callback=f,1),clearTimeout:()=>{callback=null;}},'alternarPresenca,manterPresenca,PRESENCA');
 a.alternarPresenca();a.manterPresenca();assert.deepEqual(envios,[packet(2456,w=>w.int(0))]);
 agora+=150000;callback();assert.equal(envios.length,2);
 S.room.id++;callback();assert.equal(a.PRESENCA.on,false);assert.equal(callback,null);
 a.alternarPresenca();a.alternarPresenca();assert.equal(callback,null);
});
test('Floor Max reconhece atalhos, mantém o chat comum intacto',()=>{
 const {comandoFloorMax}=carregar([parte('  function comandoFloorMax','  function atalhosFloorMax')],{},'comandoFloorMax');
 for(const txt of [':floormax',':floor max',':floor máximo',':Floor Maximo'])assert.equal(comandoFloorMax(txt),':floormax');
 assert.equal(comandoFloorMax(':floor max desfazer'),':floormaxundo');
 for(const txt of [':floor',':floormax extra','olha :floor max'])assert.equal(comandoFloorMax(txt),null);
});
