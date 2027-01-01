'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const a=require('../cobra-experience.js');
assert.deepEqual(a.normalize({theme:'unknown',light:100,contrast:5,saturation:999,particles:'true',adaptive:false}),{theme:'slime',light:30,contrast:80,saturation:150,particles:false,adaptive:false});
assert.equal(a.effect({light:10},'blur(1px)'),'blur(1px) brightness(110%) contrast(100%) saturate(100%)');
assert.equal(a.effect({},'blur(1px)'),'blur(1px)');
function canvas(initial='',priority=''){let value=initial,p=priority;return{style:{getPropertyValue:()=>value,getPropertyPriority:()=>p,setProperty:(k,v,pr)=>{value=v;p=pr},removeProperty:()=>{value='';p=''}}};}
const x=canvas('blur(1px)','important'),y=canvas('');const f=a.filterController(()=> 'none');f.set(x,{light:5});assert.match(x.style.getPropertyValue(),/blur/);f.set(y,{light:5});assert.equal(x.style.getPropertyValue(),'blur(1px)');assert.equal(x.style.getPropertyPriority(),'important');
y.style.setProperty('filter','sepia(1)','');f.restore();assert.equal(y.style.getPropertyValue(),'sepia(1)');
f.set(y,{light:3});f.set(y,{});assert.equal(y.style.getPropertyValue(),'sepia(1)');
let p={slow:0,fast:0,eco:false};for(let i=0;i<40;i++)p=a.fpsSample(p,32,true);assert.equal(p.eco,true);for(let i=0;i<200;i++)p=a.fpsSample(p,16,true);assert.equal(p.eco,false);
assert.deepEqual(a.cleanRecent(['a','a','hidden','b','c','d'],['a','b','c','d']),['a','b','c']);
const src=fs.readFileSync(path.join(__dirname,'../cobra-experience.js'),'utf8').replace(/^'use strict';\n/,'').replace(/\nmodule.exports=createCobraExperience\(\);\n$/,'');
const main=fs.readFileSync(path.join(__dirname,'../legacy/copiador-de-quarto.user.js'),'utf8');assert.ok(main.includes('const COBRA_EXPERIENCE = ('+src+')();'));assert.ok(main.includes("if (a === 'cnExperienceOpen')"));assert.ok(main.includes('data-cobra-photo="on"'));
console.log('Experience: configurações, restauração de filtros, economia adaptativa, menu e bundle OK.');
