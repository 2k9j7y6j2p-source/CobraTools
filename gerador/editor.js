/* Ferramentas locais do Architect. A biblioteca guarda estatísticas, sem cópias de quartos. */
(function(G){
  'use strict';
  const clonar=x=>JSON.parse(JSON.stringify(x));
  const exigir=(cond,mensagem)=>{if(!cond)throw Error(mensagem);};
  const dentro=(r,x,y)=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
  const decorativo=i=>['movel','enfeite','planta','luz','tapete','externo'].includes(i.grupo);
  const contar=(mapa,k)=>mapa.set(k,(mapa.get(k)||0)+1);
  const frequentes=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([v])=>v);
  G.analisarReferencia=function(texto,nome){
    const c=G.importarVista(texto), {alt,itens}=G.previa.ler(c);
    const materiais=new Map(),decor=new Map(),usos=new Map(),pares=new Map(),celulas=new Map();
    const telhas=new Set(Object.values(G.TEMAS).flatMap(t=>(t.telhado||[]).map(m=>m.c)));
    const paineis=new Set(),janelas=new Set(),eixos=new Map(),intervalos=new Map();
    for(const tema of Object.values(G.TEMAS)){
      for(const m of [tema.parede,...(tema.paredesAlt||[])])if(m)paineis.add(m.c);
      if(tema.janela)janelas.add(tema.janela.c);
    }
    let altura=0,empilhamentos=0;
    for(const i of itens){
      const k=G.chave(i.x,i.y),m=G.mobi(i.c);
      exigir(m.dirs.includes(i.rot),'Há rotações incompatíveis com o kit.');
      if(!celulas.has(k))celulas.set(k,[]);
      celulas.get(k).push(i);
      altura=Math.max(altura,i.z);
      const tipo=telhas.has(i.c)?'telhado':paineis.has(i.c)?'parede':janelas.has(i.c)?'janela':G.previa.grupoDe(i);
      if(tipo==='janela'){
        const lateral=i.rot%4===2,linha=[i.rot,i.z,lateral?i.x:i.y].join(',');
        if(!eixos.has(linha))eixos.set(linha,[]);
        eixos.get(linha).push(lateral?i.y:i.x);
      }
      contar(usos,tipo);
      contar(['parede','telhado','piso','janela','guarda'].includes(tipo)?materiais:decor,i.c);
    }
    for(const xs of eixos.values()){
      xs.sort((a,b)=>a-b);
      for(let j=1;j<xs.length;j++)if(xs[j]>xs[j-1])contar(intervalos,xs[j]-xs[j-1]);
    }
    const degraus=new Map(),pilhas=new Map();
    for(const [k,l] of celulas){
      l.sort((a,b)=>a.z-b.z);
      const topo=l.at(-1),m=G.mobi(topo.c);
      if(m.pisa&&m.z===1)degraus.set(k,topo.z+1);
      for(let j=1;j<l.length;j++){
        const baixo=l[j-1],alto=l[j];
        if(alto.z-baixo.z<.05)continue;
        empilhamentos++;contar(pilhas,JSON.stringify([baixo.c,alto.c,+(alto.z-baixo.z).toFixed(2)]));
      }
      const {x,y}=topo;
      for(const viz of [celulas.get(G.chave(x+1,y)),celulas.get(G.chave(x,y+1))]){
        if(!viz)continue;
        const b=viz.at(-1);
        if(topo.c!==b.c&&decor.has(topo.c)&&decor.has(b.c)&&Math.abs(b.z-topo.z)<1)
          contar(pares,JSON.stringify([topo.c,b.c].sort()));
      }
    }
    let retos=0,curvas=0;
    const vizinhos=[[1,0],[0,1],[-1,0],[0,-1]];
    for(const [k,z] of degraus){
      const [x,y]=k.split(',').map(Number);
      const dz=vizinhos.map(([a,b])=>degraus.get(G.chave(x+a,y+b))-z);
      for(let j=0;j<4;j++)if(dz[j]===1){
        if(dz[(j+2)%4]===-1)retos++;
        else if(dz.includes(-1))curvas++;
      }
    }
    return {...G.perfilReferencia(c.floor),nome:String(nome||c.title||'Referência').slice(0,80),proporcao:alt[0].length/alt.length,
      altura,ritmo:frequentes(intervalos,1)[0]||null,empilhamentos,pilhas:frequentes(pilhas,12).map(JSON.parse),usos:Object.fromEntries(usos),
      materiais:[...frequentes(materiais,24),...frequentes(decor,32)],pares:frequentes(pares,20).map(JSON.parse),
      escada:curvas>retos?'curva':retos?'reta':null};
  };

  function conferirLimites(p,spec){
    exigir(p.itens.length&&p.itens.length<=Math.min(spec.limite||4000,4000),'Limite de mobis excedido ou projeto vazio.');
    exigir(p.W<=64&&p.H<=64,'O mapa excede 64 × 64.');
    for(const i of p.itens){
      const m=G.mobi(i.c);
      exigir(m&&m.dirs.includes(i.rot),'Rotação incompatível com o mobi.');
      exigir(Number.isFinite(i.z)&&i.z>=-25&&i.z<=63,'Altura fora dos limites.');
      exigir(Number.isInteger(i.x)&&Number.isInteger(i.y)&&G.celulas(i).every(([x,y])=>p.alt[y]?.[x]>=0),'A peça ultrapassaria o piso.');
    }
  }

  // Verifica também peças estruturais, que o corretor de decoração não move.
  function validarEdicao(p,spec,catalogo,original){
    // Quando um suporte original é movido ou apagado, o que ficou acima
    // dele requer outro apoio. Não trate sobreposições decorativas como bases.
    const apoios=new Set();
    for(const i of original.itens){
      const m=G.mobi(i.c);
      if(!decorativo(i)&&m.z>0)for(const [x,y] of G.celulas(i))apoios.add([x,y,Math.round((i.z+m.z)*100)].join(','));
    }
    conferirLimites(p,spec);
    const celulas=new Map(), vistos=new Set();
    for(const i of p.itens){
      const id=[i.c,i.x,i.y,i.z,i.rot].join('|');
      exigir(!vistos.has(id)||!i.editado,'Há duas peças idênticas na mesma posição.');
      vistos.add(id);
      for(const [x,y] of G.celulas(i)){
        const k=G.chave(x,y);
        if(!celulas.has(k))celulas.set(k,[]);
        celulas.get(k).push(i);
      }
    }
    for(const [k,l] of celulas){
      const [x,y]=k.split(',').map(Number),chao=p.alt[y][x];
      for(const i of l){
        if(i.z<=chao+.05||!apoios.has([x,y,Math.round(i.z*100)].join(',')))continue;
        exigir(l.some(b=>b!==i&&b.z<i.z&&Math.abs(b.z+G.mobi(b.c).z-i.z)<.06),'Apoio removido em '+k);
      }
      const escada=l.filter(i=>i.grupo==='escada').sort((a,b)=>a.z-b.z);
      escada.forEach((i,j)=>exigir(G.mobi(i.c).pisa&&G.mobi(i.c).z===1&&i.z===chao+j,'Degrau sem base caminhável em '+k));
      for(const i of l.filter(i=>i.editado)){
        const m=G.mobi(i.c);
        exigir(!p.reservado[k]||m.pisa||i.grupo==='piso'||i.grupo==='porta'||i.z>=chao+3,'Passagem reservada em '+k);
        if(i.apenasMaterial)continue;
        exigir(i.z>=chao-.01,'Peça abaixo do piso em '+k);
        if(i.z>chao+.05&&!decorativo(i)){
          exigir(l.some(b=>b!==i&&b.z<i.z&&Math.abs(b.z+G.mobi(b.c).z-i.z)<.06),'Falta apoio em '+k);
        }
        for(const b of l){
          if(b===i||i.grupo==='piso'||b.grupo==='piso'||i.grupo==='tapete'||b.grupo==='tapete')continue;
          exigir(i.z+Math.max(.01,m.z)<=b.z+.01||b.z+Math.max(.01,G.mobi(b.c).z)<=i.z+.01,'Colisão em '+k);
        }
      }
    }
    const r=G.conferir(p,spec,{catalogo});
    const erros=Object.keys(r.depois).filter(k=>['salaSemCaminho','giroErrado','degrauSemPisar'].includes(k)||!r.ok);
    exigir(r.ok&&!erros.length,'Revise o projeto. '+erros.map(k=>G.NOMES_PROBLEMAS[k]||k).join(', '));
    delete r.problemas;
    r.fidelidade=G.avaliarPedido(p,spec);
    r.estetica=G.avaliarEstetica(p,spec);
    r.espaco=G.avaliarEspaco(p,spec,r);
    return r;
  }

  function redecorar(p,spec,id,semente){
    const sala=p.salas.find(s=>s.id===id);
    exigir(sala&&!sala.ponte,'Selecione um ambiente mobiliável.');
    const anteriores=p.itens.filter(i=>!(decorativo(i)&&i.sala===id));
    const local={...p,salas:[sala],itens:[...anteriores],avisos:[]};
    G.decorar(local,{...spec,extras:[]},G.sorteio(semente));
    const novo=G.corrigir(local,{...spec,comodos:[{tipo:sala.tipo,qtd:1}]}).plano;
    const novos=novo.itens.filter(i=>i.sala===id&&decorativo(i));
    exigir(novos.length,'Não há espaço para renovar este ambiente.');
    p.itens=anteriores.concat(novos);
  }

  // Divide uma zona sem remover o piso nem fechar as passagens preexistentes.
  function dividir(p,id,tipo){
    const a=p.salas.find(s=>s.id===id);
    exigir(a&&!a.externo&&!a.ponte,'Selecione um cômodo interno.');
    const eixo=a.ret.w>=a.ret.h?'x':'y',lado=eixo==='x'?'w':'h';
    exigir(a.ret[lado]>=6,'O ambiente precisa ter ao menos seis células livres no eixo maior.');
    const b=clonar(a),delta=Math.floor(a.ret[lado]/2),corte=a.ret[eixo]+delta;
    b.tipo=tipo;b.id='zona'+(p.sequencia=(p.sequencia||0)+1);
    for(const campo of ['ret','bruto']){
      const r=a[campo],t=b[campo];
      t[lado]=r[eixo]+r[lado]-corte;t[eixo]=corte;r[lado]=corte-r[eixo];
    }
    b.passagens=a.passagens.filter(([x,y])=>dentro(b.ret,x,y));
    a.passagens=a.passagens.filter(([x,y])=>dentro(a.ret,x,y));
    for(const i of p.itens)if(i.sala===id&&dentro(b.bruto,i.x,i.y))i.sala=b.id;
    p.divisoes ||= [];
    p.divisoes.push({a:id,b:b.id,eixo,lado});
    p.salas.push(b);p.conexoes.push({a:id,b:b.id,largura:eixo==='x'?a.ret.h:a.ret.w});
  }
  function unir(p,id){
    const d=p.divisoes?.find(q=>q.b===id);
    exigir(d&&!p.divisoes.some(q=>q.a===id||q.a===d.a&&q.b!==id&&+q.b.slice(4)>+id.slice(4)),'Selecione a última zona criada neste cômodo.');
    const a=p.salas.find(s=>s.id===d.a),b=p.salas.find(s=>s.id===id);
    for(const campo of ['ret','bruto'])a[campo][d.lado]+=b[campo][d.lado];
    a.passagens.push(...b.passagens);
    for(const i of p.itens)if(i.sala===id)i.sala=a.id;
    p.salas=p.salas.filter(s=>s!==b);p.conexoes=p.conexoes.filter(q=>q.b!==id);
    p.divisoes=p.divisoes.filter(q=>q!==d);
  }

  G.criarEditor=function(dados,catalogo){
    const {spec,plano}=clonar(dados);
    let p=plano,passado=[],futuro=[],clipboard=[];
    const alterar=f=>{
      const novo=clonar(p);f(novo);conferirLimites(novo,spec);
      passado.push(p);if(passado.length>24)passado.shift();futuro=[];p=novo;
    };
    const selecionados=ids=>{
      const l=[...new Set(ids)].map(id=>p.itens[id]);
      exigir(l.length&&l.every(Boolean),'Selecione uma ou mais peças.');return l;
    };
    return {
      get plano(){return p;},
      get copia(){return G.exportar(p,'Edição');},
      get dados(){return {plano:p,spec};},
      desfazer(){if(passado.length){futuro.push(p);p=passado.pop();}},
      refazer(){if(futuro.length){passado.push(p);p=futuro.pop();}},
      copiar(ids){clipboard=clonar(selecionados(ids));},
      executar(acao,ids=[],op={}){
        alterar(n=>{
          if(acao==='dividir')return dividir(n,op.sala,op.tipo);
          if(acao==='unir')return unir(n,op.sala);
          if(acao==='regenerar')return redecorar(n,spec,op.sala,op.semente??G.sementeNova());
          if(acao==='colar'||acao==='duplicar'){
            const l=acao==='colar'?clipboard:selecionados(ids);
            exigir(l.length,'Copie uma seleção primeiro.');
            for(const i of l)n.itens.push({...i,x:i.x+(op.dx??1),y:i.y+(op.dy??0),z:i.z+(op.dz??0),editado:true,apenasMaterial:false});
            return;
          }
          selecionados(ids);
          const alvos=new Set(ids);
          if(acao==='excluir'){n.itens=n.itens.filter((_,k)=>!alvos.has(k));return;}
          for(const k of alvos){
            const i=n.itens[k],m=G.mobi(i.c);
            if(acao==='substituir'){
              const b=G.mobi(op.c);
              exigir(b&&b.w===m.w&&b.d===m.d&&b.dirs.includes(i.rot)&&b.pisa===m.pisa&&
                (decorativo(i)||b.z===m.z&&b.top===m.top),'Material incompatível com a peça.');
              exigir((m.p||[]).some(t=>b.p?.includes(t))||i.c.split('*')[0]===op.c.split('*')[0],'A função do material é incompatível.');
              i.apenasMaterial=!i.editado||i.apenasMaterial;
              i.c=op.c;delete i.id;delete i.st;
            }else{
              i.apenasMaterial=false;
              if(acao==='girar'){
                exigir(m.dirs.length>1,'O catálogo não oferece outra rotação.');
                i.rot=m.dirs[(m.dirs.indexOf(i.rot)+1)%m.dirs.length];
              }else if(acao==='mover'){
                i.x+=op.dx||0;i.y+=op.dy||0;i.z=Math.round((i.z+(op.dz||0))*100)/100;
              }else throw Error('Ação desconhecida.');
            }
            i.editado=true;
          }
        });
      },
      validar(){return validarEdicao(p,spec,catalogo,plano);},
      salvar(titulo){
        const relatorio=this.validar(),copia=G.exportar(p,titulo);
        G.importarVista(JSON.stringify(copia));
        return G.enxugar({spec,plano:p,copia,titulo,relatorio});
      }
    };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
