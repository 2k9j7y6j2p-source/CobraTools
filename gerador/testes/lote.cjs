const G=require('../base.js'),crypto=require('node:crypto')
for(const f of ['kit','arquitetura','decoracao','correcao','texto','motor'])require('../'+f+'.js')
const ids=new Set(require(require('path').resolve(process.argv[2])).filter(m=>m.tipo==='chão').map(m=>m.codigo+'#'+m.id))
const seen=new Set(), errors={},unknown=new Set()
let desconexas=0,isoladas=0;const tipos={}
let total=0,max=0,n=0
for(const i of G.sugerirPedidos(7,1000)){
 try{
 const r=G.gerar(i.texto,{semente:i.semente}),p=r.plano,c=JSON.parse(JSON.stringify(r.copia))
 const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex')
 seen.add(hash([...G.mascaraPlanta(p)].sort((a,b)=>a[0]-b[0])))
 const check=(ok,k)=>{if(!ok)errors[k]=(errors[k]||0)+1}
 if(r.relatorio.espaco?.circulacao<100){desconexas++;tipos[p.arquetipo]=(tipos[p.arquetipo]||0)+1} if(r.relatorio.espaco?.isoladas)isoladas++;
 check(r.relatorio.ok&&r.relatorio.nota>=70,'tecnica')
 check(p.W<=64&&p.H<=64&&r.total<=4000,'limites')
 check(hash(c)===hash(G.exportar(p,r.titulo))&&c.floor.length===p.itens.length,'exportacao')
 check(c.floor.every(m=>Number.isFinite(m.z)&&Number.isInteger(m.x)&&Number.isInteger(m.y)&&p.alt[m.y]?.[m.x]>=0),'coordenadas')
 const bad=c.floor.filter(m=>!ids.has(m.classname+'#'+m.spriteId))
 bad.forEach(m=>unknown.add(m.classname))
 check(!bad.length,'catalogo')
 check(new Set(c.floor.map(m=>[m.classname,m.x,m.y,m.z,m.rot].join('/'))).size===r.total,'duplicataExata')
 max=Math.max(max,r.total);total+=r.total;n++
 }catch(e){errors[e.message]=(errors[e.message]||0)+1}
 if(n%100===0)console.log(n,errors)
}
console.log(JSON.stringify({n,total,max,desconexas,isoladas,tipos,mascaras:seen.size,errors,unknown:[...unknown]}))
process.exitCode=+(n!==1000||Object.keys(errors).length>0)
