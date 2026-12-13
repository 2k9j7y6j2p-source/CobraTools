'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {test} = require('node:test');
const src=fs.readFileSync('copiador-de-quarto.user.js','utf8');
const lo=src.indexOf('  function vipRequest() {');
const hi=src.indexOf('  async function vipFetch()',lo);
assert.ok(lo>=0&&hi>lo);
const url='https://raw.githubusercontent.com/2k9j7y6j2p-source/copiador-de-quarto/main/vip-users.json';
function setup(handler){
  const calls=[],timers=new Map();let id=0;
  const gm=handler===null?undefined:details=>{calls.push(details);handler(details);return {abort(){}};};
  const request=new Function('GM_xmlhttpRequest','VIP_LIST_URL','setTimeout','clearTimeout','URL',src.slice(lo,hi)+'\nreturn vipRequest;')(gm,url,(f)=>{timers.set(++id,f);return id;},i=>timers.delete(i),URL);
  return {request,calls,timers};
}
test('consulta somente URL fixa e pública pelo Tampermonkey, sem cookies',async()=>{
  const t=setup(d=>d.onload({status:200,finalUrl:url,responseText:'{"version":1,"users":{}}'}));
  assert.deepEqual(await t.request(),{version:1,users:{}});
  assert.equal(t.calls.length,1);const call=t.calls[0];
  assert.ok(call.url.startsWith(url+'?t='));
  assert.equal(call.method,'GET');assert.equal(call.anonymous,true);assert.equal(call.timeout,12000);
  assert.equal(t.timers.size,0);
  assert.ok(src.includes('// @grant        GM_xmlhttpRequest'));
  assert.ok(src.includes('// @connect      raw.githubusercontent.com'));
  assert.ok(!src.includes('W.fetch(VIP_LIST_URL'));
});
test('sem permissão ou falha de rede, rejeita sem fetch da página',async()=>{
  for(const handler of [null,d=>d.onerror(),d=>d.ontimeout(),d=>d.onabort(),()=>{throw Error('negado');}]){
    const t=setup(handler);await assert.rejects(t.request());assert.equal(t.timers.size,0);
  }
});
test('rejeita resposta HTTP inválida, JSON inválido e redirecionamento inesperado',async()=>{
  for(const response of [{status:403,responseText:'{}'},{status:200,responseText:'{INVALID'},{status:200,finalUrl:'https://example.com/vip-users.json',responseText:'{}'}]){
    const t=setup(d=>d.onload(response));await assert.rejects(t.request());assert.equal(t.timers.size,0);
  }
});
test('consulta tem prazo máximo mesmo sem callback do transporte',async()=>{
  const t=setup(()=>{});const pending=t.request();for(const f of t.timers.values())f();await assert.rejects(pending);assert.equal(t.timers.size,0);
});
test('mantém validação e política de acesso VIP existentes',()=>{
  assert.ok(src.includes("const data = await vipRequest();"));
  assert.ok(src.includes("data.version !== 1"));
  assert.ok(src.includes("remoteOverride ? vipRemoteActive(remoteEntry)"));
  assert.ok(src.includes("vipRemote = data.users;"));
});
