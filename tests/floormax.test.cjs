'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const src = fs.readFileSync('legacy/copiador-de-quarto.user.js','utf8');
const start = src.indexOf('  const FLOOR_MAX_SIZE =');
const end = src.indexOf('  // Manda um floor para o hotel',start);
assert.ok(start >= 0 && end > start);
function setup(options = {}) {
  const calls = [], notices = [], saved = new Map(), steps = [];
  const original = '00\r00';
  const S = { me:{id:5}, ws:{}, nivel:'total', liberado:true, bloqueado:false, room:{
    id:7,heightmap:original,door:{x:0,y:1,dir:2},thickness:{wall:0,floor:1},wallHeight:-1,planDerived:false
  }};
  const planRows = map => String(map).split(/\r\n?|\n/).filter(Boolean);
  const samePlan = (a,b) => planRows(a).join('\r') === planRows(b).join('\r');
  const store = {get:k=>saved.get(k),set:(k,v)=>{if(options.storageFail)return false;saved.set(k,v);return true;}};
  let opened = false, imported = false, time = 0, pending, receivedValue = '';
  class Input {
    constructor(tagName){this.tagName=tagName;this._value='';this.parentElement={dataset:{value:''}};}
    set value(v){this._value=v;} get value(){return this._value;}
    focus(){}
    dispatchEvent(e){
      if(this.tagName==='TEXTAREA'&&e.type==='input'){steps.push('preencher');receivedValue=this.value;if(options.truncate)this.value=this.value.slice(0,20);}
      if(this.tagName==='INPUT'&&e.type==='input'&&!options.staleChat)this.parentElement.dataset.value=this.value;
      if(this.tagName==='INPUT'&&e.type==='keydown'&&this.value===':floor'){steps.push(':floor');this.value='';this.parentElement.dataset.value='';opened=true;}
    }
  }
  class Event {constructor(type,props){this.type=type;Object.assign(this,props);}}
  const visible = el => Object.assign(el,{isConnected:true,getClientRects:()=>[{}],closest:()=>null,classList:{contains:()=>false},getAttribute:()=>null});
  const chat=visible(new Input('INPUT')), area=visible(new Input('TEXTAREA'));
  if(options.draft)chat.value='mensagem não enviada';
  const openButton=visible({textContent:'Importar/Exportar',click(){steps.push('importar');imported=true;}});
  const saveButton=visible({textContent:'Salvar',click(){
    steps.push('salvar');calls.push({map:receivedValue.replace(/\n/g,'\r')});
    if(options.reject){pending({kind:'notification',data:{type:'floor',params:{error:'recusado'}}});return;}
    S.room.heightmap=receivedValue.replace(/\n/g,'\r');
    if(options.changeRoom)S.room.id=8;
    pending({kind:'heightmap',data:{map:S.room.heightmap}});
  }});
  const card=visible({querySelectorAll:s=>s==='textarea'?[area]:options.noSave?[]:[saveButton]});
  const editor=visible({querySelectorAll:()=>[openButton]});
  const document={querySelectorAll(s){
    if(s==='.nitro-floorplan-editor')return opened?[editor]:[];
    if(s.includes('.floorplan-import-export'))return imported?[card]:[];
    if(s.includes('.nitro-room-chatinput-component')&&s.includes('input[name="chat"]'))return [chat];
    return [];
  }};
  const W={confirm:()=>true,getComputedStyle:()=>({visibility:'visible'}),HTMLInputElement:Input,HTMLTextAreaElement:Input,Event,KeyboardEvent:Event};
  const waitFor=()=>new Promise(resolve=>{pending=resolve;});
  const sleep=async ms=>{time+=ms;};
  const names = ['S','store','requireFloor','connected','sessionIdentitySeen','ownsRoom','roomInfoNow','cobraOpsState','samePlan','W','makeCtx','toast','document','planRows','waitFor','sleep','Date'];
  const api = new Function(...names,src.slice(start,end)+'\nreturn {floorMaxMap,cobraFloorMax};')(
    S,store,()=>{},()=>true,true,()=>!options.notOwner,()=>({}),()=>options.active?['Wired']:[],samePlan,W,()=>({planTimeout:15000}),m=>notices.push(m),document,planRows,waitFor,sleep,{now:()=>time}
  );
  return {api,S,calls,notices,saved,original,steps,chat};
}
test('matriz máxima: 64 por 64, altura zero e separador do editor',()=>{
  const {api}=setup();const rows=api.floorMaxMap().split('\r');
  assert.equal(rows.length,64);assert.ok(rows.every(r=>r==='0'.repeat(64)));
  assert.equal(rows.join('').length,4096);
});
test('abre :floor, importa, preenche e salva pelo botão nativo; restaura backup',async()=>{
  const t=setup();await t.api.cobraFloorMax();assert.equal(t.calls.length,1);
  assert.deepEqual(t.steps,[':floor','importar','preencher','salvar']);
  assert.equal(t.calls[0].map,t.api.floorMaxMap());
  assert.deepEqual(t.S.room.thickness,{wall:0,floor:1});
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
test('não salva se campo truncar, faltar botão ou chat tiver texto não enviado',async()=>{
  for(const options of [{truncate:true},{noSave:true},{draft:true},{staleChat:true}]){
    const t=setup(options);await assert.rejects(t.api.cobraFloorMax());assert.equal(t.calls.length,0);
    if(options.draft)assert.equal(t.chat.value,'mensagem não enviada');
  }
});
test('Floor Max não usa envio direto de pacote',()=>{
  assert.ok(!src.slice(start,end).includes('saveFloorMap('));
  assert.ok(!src.slice(start,end).includes('send(OUT.FLOOR_SAVE'));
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
  assert.ok(src.includes('return controls + `<div class="floor-tutorial">'));
  assert.ok(src.includes("await cobraFloorMax(a === 'floorMaxUndo')"));
});

test('tutorial aparece no editor e no importador sem duplicar nem alterar campos',()=>{
  const lo=src.indexOf('  const FLOOR_TUTORIAL_SELECTOR =');
  const hi=src.indexOf('  const FLOOR_MAX_SIZE =',lo);
  const S={liberado:true,bloqueado:false};
  const cards=[];
  const makeCard=()=> {
    const notes=[];
    const card={notes,querySelector(sel){return sel==='[data-cobra-floor-tutorial]'?notes[0]||null:sel==='.container-fluid.content-area'?{prepend(note){notes.unshift(note);note.remove=()=>notes.splice(notes.indexOf(note),1);}}:null;}};
    cards.push(card);return card;
  };
  const doc={querySelectorAll:s=>s==='[data-cobra-floor-tutorial]'?cards.flatMap(c=>c.notes):cards,
    createElement:()=>({style:{},setAttribute(){}})};
  const api=new Function('S','document','FLOOR_NATIVE_EDITOR','FLOOR_NATIVE_IMPORT',src.slice(lo,hi)+'\nreturn {floorTutorialSync,floorTutorialHtml};')(S,doc,'.editor','.importer');
  const editor=makeCard();api.floorTutorialSync();api.floorTutorialSync();
  assert.equal(editor.notes.length,1);
  assert.ok(editor.notes[0].innerHTML.includes(':floor → Importar/Exportar'));
  assert.ok(editor.notes[0].innerHTML.includes(':floormaxundo'));
  assert.ok(editor.notes[0].innerHTML.includes('4.096'));
  const importer=makeCard();api.floorTutorialSync();assert.equal(importer.notes.length,1);
  S.bloqueado=true;api.floorTutorialSync();assert.equal(editor.notes.length,0);assert.equal(importer.notes.length,0);
  assert.ok(!src.slice(lo,hi).includes('.click()'));
});
