'use strict';
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../legacy/copiador-de-quarto.user.js'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);}
const code=section('function prepareArchitect','function architectAction')+section('async function runJob(a,viewer','// Conta só de wired')+section('function fusionRoomCopy','function nativeArchitectOpen');
const tests=`
const ui={tab:'build',root:{querySelector:()=>({value:'7',checked:false})}},S={liberado:true,nivel:'total',me:{id:1},room:{id:1,heightmap:'00'},furni:{floor:new Map([[1,{classname:'chair'}]])}};
let job=null,chatGraceUntil,owner=true;
const CHAT_GRACE=0,connected=()=>true,roomInfoNow=()=>null,ownsRoom=()=>owner,samePlan=()=>true,setCopy=c=>S.copy=c,makeCtx=c=>c,setBusy=()=>{},render=()=>{},placeModeOff=()=>{},pasteLog=()=>{},report=()=>{};
const calls=[],track=kind=>async c=>{calls.push([kind,c.buyMode,c.applyPlan,c.dx,c.dy]);c.log(kind)};
const buyForCopy=track('buy'),placeWithFloor=track('place'),pasteAll=track('both');
const isWiredCls=()=>false,normalizeCopy=o=>o,buildAsCopyAt=b=>({floor:b.items});
const item={spriteId:1,classname:'chair',dx:1,dy:3,w:1,d:1,rot:0};
const r={plan:{width:3,depth:4},items:[item],native:[item]};
const copy=fusionRoomCopy(r);
assert.equal(copy.room.heightmap.split('\\r').length,4);assert.notEqual(copy.room.door.x,1);
for(const a of ['buy','place','pasteAll'])await runViewer(copy,a,report);
assert.deepEqual(calls,[['buy','always',false,0,0],['place','never',true,0,0],['both','always',true,0,0]]);
assert.equal(ui.tab,'build');assert.equal(job,null);
owner=false;await assert.rejects(runViewer(copy,'place',report),/seu quarto/);
job={viewer:true};stopViewer();assert(job.aborted);
await assert.rejects(runViewer(copy,'buy',report));assert.equal(calls.length,3);
console.log('Architect viewer OK');
`;
Function('assert','return (async()=>{'+code+tests+'})()')(assert).catch(e=>{console.error(e);process.exitCode=1});
