// Abre a tela do Cobra Architect no userscript independente e na página architect.html.
const W=globalThis,antigo=W.CobraArchitect,classico=antigo&&antigo.open;let aberta=null;
// Com o CobraTools na mesma página, a tela é a dele: tem catálogo do hotel, inventário e montagem.
function abrir(texto){
  const app=W.__roomCopier&&W.__roomCopier.estudio;if(app)return app.abrir(texto);
  if(aberta&&aberta.host.isConnected){aberta.host.hidden=false;aberta.api.redesenha();if(typeof texto==='string'&&texto.trim())aberta.api.diz(texto);return aberta.host;}
  const host=document.createElement('div'),pagina=!!document.getElementById('cobra-architect-root');
  host.style.cssText='position:fixed;inset:'+(pagina?'0':'12px')+';z-index:2147483001;overflow:hidden;background:#0b120d'+(pagina?'':';border:1px solid #3c5a45;border-radius:12px;box-shadow:0 16px 60px #000c');
  const root=host.attachShadow({mode:'open'}),st=document.createElement('style');st.textContent=':host([hidden]){display:none!important}';root.append(st);document.body.append(host);
  const some=()=>{host.hidden=true;};
  try{aberta={host,api:GQ.abrirEstudio(root,{texto,fechar:pagina?null:some,classico:pagina?()=>{some();voltar();}:classico?()=>{some();classico();}:null})};}catch(e){host.remove();throw e;}
  return host;
}
function voltar(){if(document.getElementById('cobra-voltar'))return;const b=document.createElement('button');b.id='cobra-voltar';b.type='button';b.textContent='Voltar ao Cobra Architect';b.style.cssText='position:fixed;right:16px;bottom:16px;z-index:5;font:600 14px system-ui;padding:10px 16px;border:0;border-radius:8px;background:#92f050;color:#0d1f08;cursor:pointer';b.onclick=()=>{b.remove();abrir();};document.body.append(b);}
if(antigo){antigo.classico=classico;antigo.estudio=abrir;antigo.open=abrir;} // o botão flutuante passa a abrir esta tela
W.CobraEstudio={abrir,get api(){return aberta&&aberta.api;}};
if(document.getElementById('cobra-architect-root'))abrir();
