'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const src = fs.readFileSync('copiador-de-quarto.user.js','utf8');
const start = src.indexOf('  const FLOOR_MAX_SIZE =');
const end = src.indexOf('  // Manda um floor para o hotel',start);
assert.ok(start >= 0 && end > start);
function setup(options = {}) {
  const calls = [], notices = [], saved = new Map();
  const original = '00\r00';
  const S = { me:{id:5}, ws:{}, nivel:'total', liberado:true, bloqueado:false, room:{
    id:7,heightmap:original,door:{x:0,y:1,dir:2},thickness:{wall:0,floor:1},wallHeight:-1,planDerived:false
  }};
  const samePlan = (a,b) => a === b;
  const store = {get:k=>saved.get(k),set:(k,v)=>{if(options.storageFail)return false;saved.set(k,v);return true;}};
  const save = async (_,map,door,th,wallHeight) => {
    calls.push({map,door,th,wallHeight});
    if (options.reject) return {ok:false,why:'recusado'};
    S.room.heightmap=map;
    if(options.changeRoom)S.room.id=8;
    return {ok:true};
  };
  const names = ['S','store','requireFloor','connected','sessionIdentitySeen','ownsRoom','roomInfoNow','cobraOpsState','samePlan','W','makeCtx','saveFloorMap','toast'];
  const api = new Function(...names,src.slice(start,end)+'\nreturn {floorMaxMap,floorMaxDoor,cobraFloorMax};')(
    S,store,()=>{},()=>true,true,()=>!options.notOwner,()=>({}),()=>options.active?['Wired']:[],samePlan,{confirm:()=>true},()=>({}),save,m=>notices.push(m)
  );
  return {api,S,calls,notices,saved,original};
}
test('matriz máxima: 64 por 64, altura zero e separador do editor',()=>{
  const {api}=setup();const rows=api.floorMaxMap().split('\r');
  assert.equal(rows.length,64);assert.ok(rows.every(r=>r==='0'.repeat(64)));
  assert.equal(rows.join('').length,4096);
  assert.deepEqual(api.floorMaxDoor({x:4,y:12,dir:2}),{x:0,y:12,dir:2});
});
test('salva backup por conta e quarto, preserva paredes e restaura',async()=>{
  const t=setup();await t.api.cobraFloorMax();assert.equal(t.calls.length,1);
  assert.equal(t.calls[0].map,t.api.floorMaxMap());
  assert.deepEqual(t.calls[0].th,{wall:0,floor:1});
  assert.equal(t.saved.get('copiadorDeQuarto.floorMaxBackup.v1.5.7').map,t.original);
  await t.api.cobraFloorMax();assert.equal(t.calls.length,1);
  await t.api.cobraFloorMax(true);assert.equal(t.calls.length,2);
  assert.equal(t.S.room.heightmap,t.original);
});
test('nega quartos alheios, tarefas ativas e falta de backup',async()=>{
  for(const options of [{notOwner:true},{active:true},{storageFail:true}]){
    const t=setup(options);await assert.rejects(t.api.cobraFloorMax());assert.equal(t.calls.length,0);
  }
  const t=setup();await assert.rejects(t.api.cobraFloorMax(true));assert.equal(t.calls.length,0);
});
test('não anuncia sucesso se hotel recusa ou a sessão muda',async()=>{
  for(const options of [{reject:true},{changeRoom:true}]){
    const t=setup(options);await assert.rejects(t.api.cobraFloorMax());assert.equal(t.notices.length,0);
    assert.ok(t.saved.get('copiadorDeQuarto.floorMaxBackup.v1.5.7'));
  }
});
test('comandos locais e estilos das abas e tabela nativa estão registrados',()=>{
  assert.ok(src.includes("runCommandCatalog(chat.trim().toLowerCase())"));
  assert.ok(src.includes("':floor',':floormax',':floormaxundo',':bfloor'"));
  assert.ok(src.includes('.wpanel :is(.wguia,.wmview,.aprview,.wperg)'));
  assert.ok(src.includes('--bs-table-striped-bg:#191b1d'));
  assert.ok(src.includes('.wpanel .wmf label'));
});

test('botões aparecem no topo da aba Floor e executam a mesma rotina',()=>{
  assert.ok(src.includes('data-a="floorMaxApply"'));
  assert.ok(src.includes('data-a="floorMaxUndo"'));
  assert.ok(src.includes('return controls + `<div class="plans">'));
  assert.ok(src.includes("await cobraFloorMax(a === 'floorMaxUndo')"));
});
