const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const m=require('../manifest.json'),popup=fs.readFileSync('popup.html','utf8'),gallery='https://cobratools.shardweb.app/#galeria';
let event;const urls=[];
vm.runInNewContext(fs.readFileSync('background.js','utf8'),{chrome:{
 runtime:{onInstalled:{addListener:fn=>event=fn},getManifest:()=>m},
 storage:{local:{set:o=>assert.equal(o.versao,m.version)}},
 tabs:{create:o=>urls.push(o.url)}
}});
for(const reason of ['install','update','chrome_update'])event({reason});
assert.deepEqual(urls,[gallery]);assert(popup.includes('href="'+gallery+'"'));
for(const [size,name] of Object.entries(m.icons)){
 const b=fs.readFileSync(name);
 assert.equal(b.readUInt32BE(16),+size);assert.equal(b.readUInt32BE(20),+size);
 assert.equal(m.action.default_icon[size],name);
}
for(const [,img] of popup.matchAll(/<img [^>]*src="([^"]+)"/g))assert(fs.existsSync(img));
console.log('Instalação, atualização, galeria e ícones OK.');
assert.equal(m.homepage_url,'https://cobratools.shardweb.app/');
