/* Interface do gerador: ideias, meu texto e prontos. Serve para a página solta e para o painel dentro do hotel.
   Regras: nada de rede, nada de eval, texto da pessoa só entra por textContent, e um quarto com erro nunca para a fila. */
(function (G) {
  'use strict';

  // ================================================================ peças sem tela (testadas no node)

  // ---------- catálogo compacto: uma linha por mobi "id \t classe \t nome \t medidas+marcas" (nome vazio = igual à classe)
  G.compactarCatalogo = function (json) {
    const l = json && json.roomitemtypes && json.roomitemtypes.furnitype;
    if (!Array.isArray(l) || !l.length) throw new Error('este arquivo não é um FurnitureData do hotel');
    const limpo = (t) => String(t == null ? '' : t).replace(/[\t\r\n]+/g, ' ');
    return l.filter((i) => i && i.classname).map((i) => {
      const c = limpo(i.classname), n = limpo(i.name), m = (i.canstandon ? 1 : 0) | (i.cansiton ? 2 : 0) | (i.canlayon ? 4 : 0);
      return (Number(i.id) || 0) + '\t' + c + '\t' + (n === c ? '' : n) + '\t' + (Number(i.xdim) || 1) + '.' + (Number(i.ydim) || 1) + (m ? '.' + m : '');
    }).join('\n');
  };
  G.lerCatalogo = function (texto) {
    return String(texto || '').split('\n').filter(Boolean).map((l) => {
      const p = l.split('\t'), k = (p[3] || '1.1').split('.'), m = +k[2] || 0;
      return { id: +p[0], classname: p[1], name: p[2] || p[1], xdim: +k[0] || 1, ydim: +k[1] || 1, canstandon: !!(m & 1), cansiton: !!(m & 2), canlayon: !!(m & 4) };   // mesmos nomes do FurnitureData
    });
  };
  // catálogo novo trazido pela pessoa: acerta o número dos mobis e conta os que sumiram do hotel
  G.acertarNumeros = function (copia, catalogo) {
    const m = catalogo instanceof Map ? catalogo : new Map(catalogo.map((i) => [i.classname, i])), r = { trocados: 0, sumiram: [] };
    for (const f of copia.floor || []) { const i = m.get(f.classname); if (!i) { if (!r.sumiram.includes(f.classname)) r.sumiram.push(f.classname); } else if (i.id && i.id !== f.spriteId) { f.spriteId = i.id; r.trocados++; } }
    return r;
  };

  // ---------- zip sem compressão
  let tabela = null;
  G.crc32 = function (b) {
    if (!tabela) { tabela = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tabela[i] = c >>> 0; } }
    let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = tabela[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
  };
  G.zip = function (arquivos, quando) {                        // [{nome, texto | dados}] → Uint8Array
    const te = new TextEncoder(), d = quando || new Date(), hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const partes = [], indice = []; let pos = 0, tamIndice = 0;
    const cab = (n, campos) => { const b = new Uint8Array(n), v = new DataView(b.buffer); let p = 0; for (const [t, x] of campos) { if (t === 4) v.setUint32(p, x, true); else v.setUint16(p, x, true); p += t; } return b; };
    for (const a of arquivos) {
      const nome = te.encode(a.nome), dados = a.dados || te.encode(a.texto || ''), crc = G.crc32(dados), t = dados.length;
      const l = cab(30, [[4, 0x04034b50], [2, 20], [2, 0x0800], [2, 0], [2, hora], [2, dia], [4, crc], [4, t], [4, t], [2, nome.length], [2, 0]]);
      const c = cab(46, [[4, 0x02014b50], [2, 20], [2, 20], [2, 0x0800], [2, 0], [2, hora], [2, dia], [4, crc], [4, t], [4, t], [2, nome.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]);
      partes.push(l, nome, dados); indice.push(c, nome); pos += 30 + nome.length + t; tamIndice += 46 + nome.length;
    }
    const fim = cab(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, arquivos.length], [2, arquivos.length], [4, tamIndice], [4, pos], [2, 0]]);
    const tudo = partes.concat(indice, [fim]), o = new Uint8Array(pos + tamIndice + 22); let p = 0; for (const b of tudo) { o.set(b, p); p += b.length; } return o;
  };
  G.nomeArquivo = (t) => (String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'quarto');
  const LEIAME = 'GERADOR DE QUARTOS\r\n\r\nCada arquivo .json desta pasta é um quarto.\r\n\r\nComo montar no hotel:\r\n1. Entre no seu quarto no Habblet, com o CobraTools ligado.\r\n2. Abra o painel Copiar quartos do CobraTools e vá na aba Colar.\r\n3. Abra o arquivo .json do quarto.\r\n4. Clique em "Colar tudo".\r\n\r\nQuem constrói é o CobraTools. Ele mostra o que falta e pede a sua confirmação antes de comprar.\r\n\r\nQuartos nesta pasta:\r\n';
  G.zipDosQuartos = function (lista, quando) {
    const n = String(lista.length).length, arq = lista.map((q, i) => ({ nome: String(i + 1).padStart(Math.max(2, n), '0') + '-' + G.nomeArquivo(q.titulo) + '.json', texto: JSON.stringify(q.copia) }));
    const guia = { nome: 'LEIA-ME.txt', texto: '﻿' + LEIAME + lista.map((q, i) => '- ' + arq[i].nome + ': ' + String(q.titulo).replace(/\s+/g, ' ') + ' (' + q.total + ' mobis)').join('\r\n') + '\r\n' };
    return G.zip([guia].concat(arq), quando);
  };

  // A importação para inspeção não dá autorização para colar no quarto.
  G.importarVista=function(texto){
    const c=JSON.parse(texto), linhas=String(c?.room?.heightmap||'').split(/\r\n|\r|\n/);
    const w=linhas[0].length;
    if(c?.format!=='copiador-de-quarto'||c.version!==1||!Array.isArray(c.floor)||!c.floor.length||
        c.floor.length>4000||!w||w>64||linhas.length>64||linhas.some(l=>l.length!==w||!/^[a-z0-9]+$/.test(l))||
        !Array.isArray(c.wall)||c.wall.length)throw Error('Projeto de piso inválido ou acima dos limites.');
    for(const f of c.floor){
      if(!f||typeof f.classname!=='string'||!Object.hasOwn(G.MOBIS,f.classname)||
        !Number.isInteger(f.x)||!Number.isInteger(f.y)||!Number.isFinite(f.z)||f.z< -25||f.z>63||
        ![0,2,4,6].includes(f.rot)||G.celulas({...f,c:f.classname}).some(([x,y])=>!linhas[y]?.[x]||linhas[y][x]==='x'))
        throw Error('Mobi indisponível ou posição inválida na prévia.');
    }
    return c;
  };

  // ---------- montar (roda no ajudante em segundo plano ou aqui mesmo)
  const copiaSimples = (o) => { try { return o === undefined ? null : JSON.parse(JSON.stringify(o)); } catch (_) { return null; } };
  G.reprogramar=function(modelo,tipo,remover,andar){
    const spec=copiaSimples(modelo.spec);
    const salas=modelo.plano.salas.filter(s=>!s.externo&&!s.ponte);
    const comodos=salas.flatMap(s=>[s.tipo,...(s.junto||[])].map(t=>({tipo:t,qtd:1,andar:s.andar,id:s.id})));
    if(remover){
      const i=comodos.findIndex(c=>c.id===remover);
      if(i<0||comodos.length===1)throw Error('Selecione um ambiente interno e mantenha ao menos um.');
      comodos.splice(i,1);
    }else comodos.push({tipo,qtd:1,andar});
    spec.comodos=comodos.map(({tipo,qtd,andar})=>({tipo,qtd,andar}));
    return spec;
  };
  G.edicao=function(q){
    const {plano,spec}=q.modelo;
    const antes=[],depois=[];
    let itens=plano.itens,recorte=[];
    function troca(nova){
      if(!nova.length||nova.length>4000)throw Error('Use de 1 a 4.000 mobis.');
      const p={...plano,itens:nova};
      G.importarVista(JSON.stringify(G.exportar(p,q.titulo)));
      antes.push(itens);if(antes.length>40)antes.shift();
      itens=nova;depois.length=0;
    }
    function aplicar(indices,acao,d={}){
      if(acao==='voltar'){if(antes.length){depois.push(itens);itens=antes.pop();}return;}
      if(acao==='refazer'){if(depois.length){antes.push(itens);itens=depois.pop();}return;}
      const ids=new Set(indices),sel=itens.filter((_,i)=>ids.has(i));
      if(!sel.length&&acao!=='colar')throw Error('Selecione na planta ou na lista.');
      if(acao==='copiar'){recorte=sel;return;}
      if(acao==='excluir')return troca(itens.filter((_,i)=>!ids.has(i)));
      const mover=f=>({...f,x:f.x+d.x,y:f.y+d.y,z:Math.round((f.z+d.z)*100)/100});
      if(acao==='colar'||acao==='duplicar'){
        const v=acao==='colar'?recorte:sel;
        if(!v.length)throw Error('Copie primeiro.');
        return troca(itens.concat(v.map(mover)));
      }
      if(acao==='girar'&&sel.length===1)return troca(itens.map(f=>f===sel[0]?{...f,rot:(f.rot+2)%8}:f));
      const x=Math.min(...sel.map(f=>f.x)), y=Math.min(...sel.map(f=>f.y));
      const ymax=sel.reduce((max,f)=>Math.max(max,...G.celulas(f).map(a=>a[1])),0);
      troca(itens.map((f,i)=>{
        if(!ids.has(i))return f;
        if(acao==='girar'){
          const fim=Math.max(...G.celulas(f).map(a=>a[1]));
          return {...f,rot:(f.rot+2)%8,x:x+ymax-fim,y:y+f.x-x};
        }
        if(acao==='material'){
          const m=Object.hasOwn(G.MOBIS,d.c)&&G.mobi(d.c);
          if(!m)throw Error('Selecione um código medido.');
          return {...f,c:d.c,id:m.id,st:0};
        }
        return mover(f);
      }));
    }
    function regenerar(id,semente){
      const sala=plano.salas.find(s=>s.id===id);
      if(!sala)throw Error('Escolha o ambiente.');
      const manter=itens.filter(f=>f.sala!==id||!/^(movel|tapete|luz|planta|enfeite)$/.test(f.grupo));
      const alvo=copiaSimples({...plano,salas:[sala],itens:manter});
      G.decorar(alvo,copiaSimples(spec),G.sorteio(semente));
      const novos=alvo.itens.slice(manter.length).filter(f=>f.sala===id);
      if(!novos.length)throw Error('Sem espaço para uma nova decoração.');
      troca(manter.concat(novos));
    }
    function resultado(catalogo){
      const p={...plano,itens},relatorio=G.conferir(p,spec,{catalogo,limite:4000});
      if(!relatorio.ok)throw Error('Revisão necessária · '+relatorio.resumo);
      const copia=G.exportar(p,q.titulo);
      G.importarVista(JSON.stringify(copia));
      if(catalogo?.length&&G.acertarNumeros(copia,catalogo).sumiram.length)throw Error('Materiais ausentes do catálogo.');
      return {...q,modelo:{plano:p,spec},copia,relatorio,total:itens.length,grupos:itens.map(f=>f.grupo)};
    }
    return {aplicar,regenerar,resultado,get itens(){return itens;},get copia(){return G.exportar({...plano,itens},q.titulo);}};
  };
  G.enxugar = function (r) {
    if (!r || !r.copia || !Array.isArray(r.copia.floor)) throw new Error('o quarto veio vazio');
    if (!r.copia.floor.length) throw new Error('o quarto veio sem nenhum mobi');
    const p = r.plano || {}, s = r.spec || {}, it = p.itens || [];
    const modelo=p.salas&&p.alt?copiaSimples({plano:p,spec:s}):null;
    return {modelo,editavel:modelo,
      titulo: String(r.titulo || r.copia.title || 'Quarto'), copia: copiaSimples(r.copia), total: r.total || r.copia.floor.length, relatorio: copiaSimples(r.relatorio) || {},
      grupos: it.length === r.copia.floor.length ? it.map((i) => i.grupo || '') : null, andares: p.andares || s.andares || 1, comodos: (p.salas || []).filter((x) => !x.externo).length, areas: (p.salas || []).filter((x) => x.externo).length,
      semente: r.semente, assinatura: p.assinatura || null, largura: p.W || null, profundidade: p.H || null, temas: copiaSimples(p.temas || s.temas) || [],
      arquetipo: p.arquetipo || s.arquetipo || null, tema: p.tema || s.tema || null, tipo: s.tipo || null, entendido: copiaSimples(s.entendido) || [], ignorado: copiaSimples(s.ignorado) || [],
    };
  };
  G.executar = function (pedido, catalogo) {
    const o = Object.assign({}, pedido.opcoes); if (catalogo) o.catalogo = catalogo;
    if (pedido.n > 1) { const l = G.variantes(pedido.texto, pedido.n, o); if (!l || !l.length) throw new Error('nenhuma versão deu certo'); const b = []; let e = null; for (const r of l) { try { b.push(G.enxugar(r)); } catch (x) { e = x; } } if (!b.length) throw e; return b; }
    return [G.enxugar(G.gerar(pedido.texto, o))];
  };
  G.trabalhar = function (eu) {                                // laço do Web Worker
    let cat = null;
    eu.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.catalogo !== undefined) { try { cat = G.CATALOGO = G.lerCatalogo(m.catalogo); } catch (_) { cat = null; } eu.postMessage({ pronto: true }); return; }
      try { eu.postMessage({ id: m.id, ok: G.executar(m.pedido, cat) }); } catch (e) { eu.postMessage({ id: m.id, erro: String((e && e.message) || e) }); }
    };
  };

  // oficina: faz um pedido por vez. Usa Worker por Blob; se o navegador ou o hotel não deixar, trabalha aqui em fatias
  G.criarOficina = function (op) {
    const ESPERA = op.espera || 90000; let w = null, url = null, modo = op.semWorker ? 'aqui' : null, seq = 0, atual = null;
    let abortarAbertura=null;
    const fecha = () => { abortarAbertura?.(); if (w) { try { w.terminate(); } catch (_) { /* já fechou */ } w = null; } if (url) { try { URL.revokeObjectURL(url); } catch (_) { /* tanto faz */ } url = null; } };
    const abre = () => new Promise((ok) => {
      if (modo === 'aqui') return ok(false);
      if (w) return ok(true);
      let feito = false; const sai = (v) => { if (feito) return; feito = true; abortarAbertura=null; clearTimeout(t); if (!v) { fecha(); modo = 'aqui'; } else modo = 'fundo'; ok(v); };
      const t = setTimeout(() => sai(false), 15000);
      abortarAbertura=()=>{feito=true;clearTimeout(t);abortarAbertura=null;ok(false);};
      try { url = URL.createObjectURL(new Blob([op.fonte()], { type: 'text/javascript' })); w = new Worker(url); w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); sai(false); }; w.onmessage = (e) => { if (e.data && e.data.pronto) sai(true); }; w.postMessage({ catalogo: op.catalogo() }); } catch (_) { sai(false); }
    });
    const aqui = (pedido, id) => new Promise((ok, ruim) => setTimeout(() => { if (!atual || atual.id !== id) return; try { ok(G.executar(pedido, op.lista())); } catch (e) { ruim(e); } }, 30));
    return {
      get modo() { return modo; },
      fazer(pedido) {
        const id = ++seq;
        return new Promise((ok, ruim) => {
          let t = null; const fim = (f) => (v) => { if (!atual || atual.id !== id) return; clearTimeout(t); atual = null; f(v); };
          atual = { id, ruim: fim(ruim) };
          const bom = fim(ok), mau = fim(ruim);
          abre().then((fundo) => {
            if (!atual || atual.id !== id) return;
            if (!fundo) return aqui(pedido, id).then(bom, mau);
            t = setTimeout(() => { fecha(); mau(new Error('demorou demais')); }, ESPERA);
            w.onmessage = (e) => { const m = e.data || {}; if (m.id !== id) return; if (m.erro !== undefined) mau(new Error(m.erro)); else bom(m.ok); };
            w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); fecha(); mau(new Error((e && e.message) || 'o ajudante parou')); };
            w.postMessage({ id, pedido });
          });
        });
      },
      cancelar() { if (atual) { const a = atual; fecha(); a.ruim(Object.assign(new Error('cancelado'), { cancelado: true })); } },
      reiniciar() { if (!atual) fecha(); else this.cancelar(); },
    };
  };

  // fila: uma montagem de cada vez; pausar deixa terminar a atual, cancelar larga tudo
  G.criarFila = function (oficina, avisos) {
    let l = [], rodando = false, pausada = false, viva = 0; const conta = (e) => l.filter((i) => i.estado === e).length;
    const muda = () => { try { avisos.mudou(); } catch (_) { /* a tela nunca derruba a fila */ } };
    async function anda() {
      if (rodando) return; rodando = true; const minha = viva;
      while (!pausada && minha === viva) {
        const i = l.find((x) => x.estado === 'espera'); if (!i) break;
        i.estado = 'montando'; muda();
        try { const r = await oficina.fazer(i.pedido); if (minha !== viva) break; i.estado = 'pronto'; i.feitos = r.length; await avisos.pronto(i, r); } catch (e) { if (minha !== viva) break; i.estado = e && e.cancelado ? 'cancelado' : 'erro'; i.erro = String((e && e.message) || e); }
        muda(); await new Promise((r) => setTimeout(r, 12));
      }
      if (minha === viva) { rodando = false; muda(); if (!pausada && !l.some((x) => x.estado === 'espera') && avisos.fim) avisos.fim(); }
    }
    return {
      por(itens) { if (!rodando && !l.some((i) => i.estado === 'espera')) l = []; l = l.concat(itens.map((i) => Object.assign({ estado: 'espera' }, i))); muda(); anda(); },
      pausar() { pausada = true; muda(); }, continuar() { pausada = false; muda(); anda(); },
      cancelar() { viva++; rodando = false; pausada = false; for (const i of l) if (i.estado === 'espera' || i.estado === 'montando') i.estado = 'cancelado'; oficina.cancelar(); muda(); },
      limpar() { if (!rodando) { l = []; muda(); } },
      get itens() { return l; }, get pausada() { return pausada; }, get ativa() { return rodando || l.some((i) => i.estado === 'espera'); }, conta,
    };
  };

  // ---------- relatório da correção em palavras
  const frase = (x) => (typeof x === 'string' ? x : x && typeof x === 'object' ? String(x.texto || x.mensagem || x.resumo || x.nome || '') : '');
  G.resumoRelatorio = function (r) {
    r = r || {}; const nota = Number.isFinite(r.nota) ? Math.round(r.nota) : null, itens = [], nomes = G.NOMES_PROBLEMAS || {};
    const nomeMobi = (c) => { const m = G.mobi && G.mobi(c); return m && m.n ? m.n : String(c || 'mobi'); };
    const conta = (l, f) => { const m = new Map(); for (const x of l || []) { const t = f(x); m.set(t, (m.get(t) || 0) + 1); } return [...m].map(([t, n]) => t + (n > 1 ? ' (' + n + ' vezes)' : '')); };
    if(r.fidelidade){
      itens.push('Fidelidade aos requisitos avaliados · '+r.fidelidade.nota+'%');
      for(const m of r.fidelidade.metas)itens.push((m.ok?'Atendido · ':'Pendente · ')+m.nome);
    }
    if(r.criatividade!=null)itens.push('Diferença geométrica para o melhor candidato anterior · '+r.criatividade+'%');
    if(r.autoavaliacao){
      const a=r.autoavaliacao;
      itens.push('Autoavaliação: '+a.alternativas.length+' tentativas · '+a.redesenhos+' redesenhos · nota combinada '+a.nota+' · funcionalidade '+a.funcionalidade);
      for(const h of a.alternativas){
        itens.push((h.semente===a.selecionada?'Selecionado: ':'Alternativa: ')+h.estrategia+' · '+(h.arquetipo||'—')+(h.erro?' · falhou':' · '+h.total+' mobis · nota '+h.nota+(h.valido?'':' · problemas técnicos')+(h.cabe?'':' · fora do limite'))+(h.causas?.length?' · motivos: '+h.causas.join(', '):''));
      }
    }
    for (const a of r.avisos || []) { const f = frase(a); if (f) itens.push(f); }
    const falta = Object.keys(r.depois || {}).filter((k) => r.depois[k] > 0 && nomes[k]); if (falta.length) itens.push('Ainda dá para melhorar: ' + falta.map((k) => nomes[k] + ' (' + r.depois[k] + ')').join(', '));
    itens.push(...conta(r.trocas, (x) => 'Troquei ' + nomeMobi(x.de) + ' por ' + nomeMobi(x.para) + (x.motivo ? ': ' + x.motivo : '')), ...conta(r.movidos, (x) => 'Mudei de lugar ' + nomeMobi(x.c) + (x.motivo ? ': ' + x.motivo : '')), ...conta(r.removidos, (x) => 'Tirei ' + nomeMobi(x.c) + (x.motivo ? ': ' + x.motivo : '')));
    return { nota, boa: nota === null ? null : nota >= 80 && r.ok !== false, resumo: frase(r.resumo) || 'Sem correção neste quarto.', itens: [...new Set(itens)].slice(0, 60) };
  };
  G.erroSimples = (m) => (/demorou/.test(m) ? 'Demorou demais. Tente um pedido menor.' : /vazio|sem nenhum/.test(m) ? 'O quarto veio vazio. Tente escrever de outro jeito.' : 'Não deu para montar este. Tente de novo ou mude um pouco o pedido.');
  const pl = (n, um, varios) => n.toLocaleString('pt-BR') + ' ' + (n === 1 ? um : varios);
  G.numeroGrande = function (n) {
    if (typeof n === 'bigint') n = Number(n); if (!Number.isFinite(n)) return 'infinitos';
    for (const [v, um, v2] of [[1e18, 'quintilhão', 'quintilhões'], [1e15, 'quatrilhão', 'quatrilhões'], [1e12, 'trilhão', 'trilhões'], [1e9, 'bilhão', 'bilhões'], [1e6, 'milhão', 'milhões']]) if (n >= v) { const q = Math.floor(n / v); return q >= 1000 ? q.toLocaleString('pt-BR') + ' ' + v2 + ' de' : q + ' ' + (q === 1 ? um : v2) + ' de'; }
    return Math.floor(n).toLocaleString('pt-BR');
  };

  // ================================================================ guardar no navegador (se ele deixar)
  function criarGaveta() {
    const P = 'geradorDeQuartos.'; let db = null, falhou = false;
    const abre = () => db || (db = new Promise((ok, ruim) => { try { const r = indexedDB.open('geradorDeQuartos', 1); r.onupgradeneeded = () => { r.result.createObjectStore('quartos', { keyPath: 'id' }); r.result.createObjectStore('coisas'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error); r.onblocked = () => ruim(new Error('ocupado')); } catch (e) { ruim(e); } }));
    const com = (loja, modo, f) => abre().then((d) => new Promise((ok, ruim) => { const t = d.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ruim(t.error); })).catch((e) => { falhou = true; throw e; });
    return {
      get falhou() { return falhou; },
      ler(k, p) { try { const v = localStorage.getItem(P + k); return v == null ? p : JSON.parse(v); } catch (_) { return p; } },
      por(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); return true; } catch (_) { falhou = true; return false; } },
      quartos: () => com('quartos', 'readonly', (s) => s.getAll()).then((l) => l.sort((a, b) => b.quando - a.quando || b.ordem - a.ordem)),
      guardar: (q) => com('quartos', 'readwrite', (s) => s.put(q)), tirar: (id) => com('quartos', 'readwrite', (s) => s.delete(id)), esvaziar: () => com('quartos', 'readwrite', (s) => s.clear()),
      lerCoisa: (k) => com('coisas', 'readonly', (s) => s.get(k)), porCoisa: (k, v) => com('coisas', 'readwrite', (s) => (v === null ? s.delete(k) : s.put(v, k))),
    };
  }

  // ================================================================ tela
  const LIMITE_QUARTOS = 100;
  const TIPOS = [['casa', 'Casa'], ['mansao', 'Mansão'], ['apartamento', 'Apartamento'], ['castelo', 'Castelo'], ['cabana', 'Cabana'], ['taverna', 'Taverna'], ['loja', 'Loja'], ['cafe', 'Café'], ['templo', 'Templo'], ['torre', 'Torre']];
  const TAMANHOS = { p: 'pequeno', m: 'médio', g: 'grande' };
  const EXEMPLOS = ['Casa de praia com 2 quartos, cozinha aberta e piscina', 'Castelo medieval de 3 andares com sala do trono e masmorra', 'Apartamento moderno pequeno, com escritório e muitos livros', 'Café kawaii com jardim e fonte', 'Cabana rústica na floresta com lareira e varanda'];

  // raiz: elemento ou ShadowRoot que já tem o corpo da página. op: {hotel, catalogo (texto compacto), dataCatalogo, fonte() do worker, cobra()}
  G.iniciar = function (raiz, op) {
    op = op || {};
    const doc = raiz.ownerDocument || document, $ = (n) => raiz.querySelector('[data-el="' + n + '"]'), todos = (s) => [...raiz.querySelectorAll(s)], gaveta = criarGaveta();
    const E = (tag, a, ...filhos) => { const e = doc.createElement(tag); for (const k in (a || {})) { const v = a[k]; if (v == null || v === false) continue; if (k === 'classe') e.className = v; else if (k === 'texto') e.textContent = v; else if (k.startsWith('ao')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } for (const f of filhos.flat()) if (f != null && f !== false) e.append(f); return e; };
    const bt = (texto, ao, a) => E('button', Object.assign({ type: 'button', classe: 'bt', texto, aoclick: ao }, a));
    const sementeNova = () => G.sementeNova();
    const nomeTema = (id) => (G.TEMAS && G.TEMAS[id] && G.TEMAS[id].nome) || id || '';
    const tipos = (() => { const t = G.TIPOS; if (!t) return TIPOS; if (Array.isArray(t)) return t.map((x) => (typeof x === 'string' ? [x, (TIPOS.find((y) => y[0] === x) || [0, x])[1]] : Array.isArray(x) ? x : [x.id, x.nome || x.id])); return Object.keys(t).map((k) => [k, typeof t[k] === 'string' ? t[k] : (t[k] && t[k].nome) || k]); })();
    const nomeTipo = (id) => (tipos.find((t) => t[0] === id) || [0, id || ''])[1];

    let avisoT = null;
    function avisar(texto, botao, ao) { const a = $('avisos'); clearTimeout(avisoT); a.replaceChildren(doc.createTextNode(texto)); if (botao) a.append(bt(botao, () => { a.replaceChildren(); ao(); })); avisoT = setTimeout(() => a.replaceChildren(), botao ? 8000 : 4200); }
    function baixar(nome, dados, tipo) { const u = URL.createObjectURL(new Blob([dados], { type: tipo })), a = E('a', { href: u, download: nome }); (doc.body || raiz).append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
    async function copiar(texto) {
      try { await navigator.clipboard.writeText(texto); return true; } catch (_) { /* tenta do jeito antigo */ }
      const t = E('textarea', { 'aria-hidden': 'true', classe: 'so-leitor' }); t.value = texto; raiz.querySelector('.gq').append(t); t.select(); let ok = false; try { ok = doc.execCommand('copy'); } catch (_) { ok = false; } t.remove(); return ok;
    }

    // ---------- catálogo
    let catTexto = op.catalogo || '', catLista = null, catNovo = null;
    const lista = () => catLista || (catLista = G.CATALOGO = G.lerCatalogo(catTexto));
    const qtdCat = () => { let n = catTexto ? 1 : 0; for (let i = catTexto.indexOf('\n'); i >= 0; i = catTexto.indexOf('\n', i + 1)) n++; return n; };
    function mostraCatalogo() { $('cat-info').textContent = pl(qtdCat(), 'mobi', 'mobis') + (catNovo ? ', do arquivo ' + catNovo.nome + '.' : ' do hotel' + (op.dataCatalogo ? ', de ' + op.dataCatalogo : '') + '.'); raiz.querySelector('[data-a="cat-volta"]').hidden = !catNovo; }
    function usaCatalogo(novo) { catNovo = novo; catTexto = novo ? novo.texto : op.catalogo || ''; catLista = null; oficina.reiniciar(); mostraCatalogo(); entender(); }
    async function abreCatalogo(arq) {
      if (!arq) return; if (fila.ativa) return avisar('Espere a fila terminar para trocar o catálogo.');
      try { const texto = G.compactarCatalogo(JSON.parse((await arq.text()).replace(/^﻿/, ''))); usaCatalogo({ nome: arq.name, texto }); avisar('Catálogo novo em uso: ' + pl(qtdCat(), 'mobi', 'mobis') + '.'); gaveta.porCoisa('catalogo', catNovo).catch(() => avisar('Catálogo em uso, mas só até fechar esta página.')); } catch (_) { avisar('Esse arquivo não parece um FurnitureData. Nada mudou.'); }
    }

    // ---------- fila
    const oficina = G.criarOficina({ fonte: op.fonte, catalogo: () => catTexto, lista, semWorker: op.semWorker || !op.fonte, espera: op.espera });
    const fila = G.criarFila(oficina, {
      mudou: () => { desenhaFila(); },
      pronto: (item, r) => { const quartos = r.map(q => guardaPronto(q, item)); if (item.pedido.n > 1) comparar(quartos, item); },
      fim: () => { const e = fila.conta('erro'); if (!e && fila.itens.length) avisar(fila.itens.length === 1 ? 'Quarto pronto.' : 'Tudo pronto.'); },
    });
    function montar(itens) { if (!itens.length) return; fila.por(itens); }
    let filaFechada = false;
    function desenhaFila() {
      const l = fila.itens, n = l.length, caixa = $('fila'); if (fila.ativa) filaFechada = false;
      caixa.hidden = !n || filaFechada; if (!n) return;
      const casas = $('casas'); while (casas.children.length > n) casas.lastChild.remove(); while (casas.children.length < n) casas.append(E('i')); l.forEach((i, k) => { if (casas.children[k].className !== i.estado) casas.children[k].className = i.estado; });
      const agora = l.find((i) => i.estado === 'montando'), feitos = fila.conta('pronto'), erros = l.filter((i) => i.estado === 'erro'), larg = fila.conta('cancelado'), ativa = fila.ativa, pos = agora ? l.indexOf(agora) + 1 : Math.min(n, feitos + erros.length + 1);
      const t = ativa ? (fila.pausada ? (agora ? 'Pausando depois deste quarto' : 'Em pausa') : 'Montando ' + (n > 1 ? pos + ' de ' + n : '')).trim() + (agora ? ': ' + agora.titulo : '') : larg ? 'Montagem cancelada' : feitos ? (feitos === 1 ? 'Quarto pronto' : feitos + ' prontos') : 'Nenhum quarto deu certo';
      const el = $('fila-titulo'); if (el.textContent !== t) el.textContent = t;
      $('fila-sub').textContent = [ativa || larg ? pl(feitos, 'pronto', 'prontos') : '', erros.length ? (erros.length === 1 ? '1 não deu certo' : erros.length + ' não deram certo') : '', larg ? (larg === 1 ? '1 ficou de fora' : larg + ' ficaram de fora') : ''].filter(Boolean).join(', ');
      const b = (a) => caixa.querySelector('[data-a="' + a + '"]'); b('pausar').hidden = !ativa || (n === 1 && !fila.pausada); b('pausar').textContent = fila.pausada ? 'Continuar' : 'Pausar'; b('cancelar').hidden = !ativa; b('ver-prontos').hidden = ativa || !feitos || aba === 'prontos'; b('fechar-fila').hidden = ativa;
      const d = $('erros'); d.hidden = !erros.length; if (erros.length) { $('erros-titulo').textContent = 'O que não deu certo'; $('erros-lista').replaceChildren(...erros.map((i) => E('li', {}, i.titulo + ': ' + G.erroSimples(i.erro), E('div', { classe: 'mini', texto: 'Detalhe: ' + i.erro })))); }
    }

    // ---------- abas
    let aba = 'ideias';
    function abre(qual, foco) {
      aba = qual; for (const b of todos('[role=tab]')) { const s = b.dataset.aba === qual; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; if (s && foco) b.focus(); }
      for (const p of todos('[data-painel]')) p.hidden = p.dataset.painel !== qual;
      gaveta.por('aba', qual); if (qual === 'prontos') redesenha(); desenhaFila();
    }
    raiz.querySelector('[role=tablist]').addEventListener('keydown', (e) => { const l = todos('[role=tab]'), i = l.findIndex((b) => b.dataset.aba === aba), p = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[e.key]; if (p === undefined) return; e.preventDefault(); abre(l[(p + l.length) % l.length].dataset.aba, true); });

    // ---------- ideias
    let novas = [], guardadas = gaveta.ler('ideias', []), vendo = 'novas'; if (!Array.isArray(guardadas)) guardadas = [];
    const chaveIdeia = (i) => i.texto + '|' + i.semente;
    const itemDaIdeia = (i) => ({ titulo: i.titulo || i.texto, pedido: { texto: i.texto, opcoes: { semente: i.semente } }, texto: i.texto, semente: i.semente });
    const filtro = (k) => raiz.querySelector('[data-f="' + k + '"]');
    function gerarIdeias() {
      const q = raiz.querySelector('input[name="gq-quantos"]:checked'), n = q ? +q.value : 10, f = {}; for (const k of ['tema', 'tipo', 'tamanho', 'andares']) { const v = filtro(k).value; if (v) f[k] = k === 'andares' ? +v : v; }
      gaveta.por('filtros', Object.assign({ n }, f));
      try { novas = (G.sugerirPedidos(sementeNova(), n, f) || []).filter((i) => i && i.texto); gaveta.por('ultimas', novas); vendo = 'novas'; desenhaIdeias(); if (!novas.length) avisar('Nenhuma ideia com esses filtros. Deixe algum em "Qualquer".'); } catch (e) { avisar('Não consegui ter ideias agora. Tente outros filtros.'); }
    }
    function cartaoIdeia(i) {
      const g = guardadas.some((x) => chaveIdeia(x) === chaveIdeia(i)), tags = [nomeTema(i.tema), nomeTipo(i.tipo)].concat(i.tags || []).map(String).filter(Boolean), vistos = new Set(), etq = tags.filter((t) => { const k = t.toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, 6);
      const dif = typeof i.dificuldade === 'number' ? ['', 'fácil', 'médio', 'difícil', 'muito difícil', 'muito difícil'][Math.round(i.dificuldade)] || '' : i.dificuldade;
      const guarda = bt(g ? 'Guardada' : 'Guardar', () => { const k = guardadas.findIndex((x) => chaveIdeia(x) === chaveIdeia(i)); if (k >= 0) guardadas.splice(k, 1); else guardadas.unshift(i); const ok = gaveta.por('ideias', guardadas); $('n-guardadas').textContent = guardadas.length; if (vendo === 'guardadas') desenhaIdeias(); else { const s = k < 0; guarda.textContent = s ? 'Guardada' : 'Guardar'; guarda.setAttribute('aria-pressed', s); } if (!ok) avisar('O navegador não deixou guardar. Vale só até fechar a página.'); }, { 'aria-pressed': g });
      return E('li', { classe: 'cartao' }, E('h3', { texto: i.titulo || 'Ideia' }), E('p', { texto: i.texto }), E('div', { classe: 'chips' }, etq.map((t) => E('span', { classe: 'chip', texto: t })), dif ? E('span', { classe: 'chip', texto: 'Montagem: ' + dif }) : null), E('div', { classe: 'pe' }, bt('Montar', () => montar([itemDaIdeia(i)]), { classe: 'bt cheio', 'aria-label': 'Montar: ' + (i.titulo || i.texto) }), guarda));
    }
    function desenhaIdeias() {
      const l = vendo === 'novas' ? novas : guardadas; $('n-guardadas').textContent = guardadas.length;
      for (const [a, v] of [['ver-novas', 'novas'], ['ver-guardadas', 'guardadas']]) raiz.querySelector('[data-a="' + a + '"]').setAttribute('aria-pressed', vendo === v);
      const m = raiz.querySelector('[data-a="montar-todas"]'); m.disabled = !l.length; m.textContent = l.length > 1 ? 'Montar todas (' + l.length + ')' : 'Montar todas';
      $('ideias').replaceChildren(...(l.length ? l.map(cartaoIdeia) : [E('li', { classe: 'vazio' }, E('p', { texto: vendo === 'novas' ? 'Escolha os filtros, ou deixe tudo em "Qualquer", e peça ideias. Cada uma já vem pronta para montar.' : 'Você ainda não guardou nenhuma ideia. Use "Guardar" nas que gostar.' }))]));
    }

    // ---------- meu texto
    const caixa = $('caixa'); let entendeT = null;
    let biblioteca=gaveta.ler('referencias-v1',null);
    if(!Array.isArray(biblioteca)){
      biblioteca=[];
      try{
        const antigos=JSON.parse(localStorage.getItem('cobra-perfis-117'));
        if(Array.isArray(antigos))biblioteca=antigos.filter(b=>b?.perfil?.pesos).slice(0,30)
          .map(({perfil,nome},i)=>({...perfil,nome,chave:'anterior-'+i}));
      }catch(_){}
    }
    const ref=E('select',{'aria-label':'Referência arquitetônica',style:'width:100%'});
    const descricaoRef=E('p',{classe:'mini suave'});
    function exibirRef(){
      const r=biblioteca.find(b=>b.chave===ref.value);
      if(r&&!r.materiais){descricaoRef.textContent=r.n+' mobis reconhecidos · perfil de afinidade';return;}
      descricaoRef.textContent=r?r.materiais.length+' materiais · '+r.pares.length+' combinações · '+r.empilhamentos+' sobreposições verticais · '+(r.usos.parede||0)+' painéis · '+(r.usos.telhado||0)+' peças de telhado · proporção '+r.proporcao.toFixed(2)+' · '+(r.escada||'escada não identificada'):'Use somente quartos próprios ou autorizados. Os padrões ficam neste navegador.';
    }
    function atualizarBiblioteca(id=''){
      ref.replaceChildren(E('option',{value:'',texto:'Sem referência'}),...biblioteca.map(r=>E('option',{value:r.chave,texto:r.nome})));
      ref.value=id;exibirRef();
    }
    ref.addEventListener('change',exibirRef);atualizarBiblioteca();
    const arquivoRef=E('input',{type:'file',multiple:true,accept:'.json,application/json',hidden:true,aochange:async()=>{
      const arquivos=[...arquivoRef.files], erros=[];arquivoRef.value='';
      for(const f of arquivos)try{
        if(f.size>5000000)throw Error('Arquivo acima de 5 MB.');
        const texto=await f.text();
        let r;
        try{r=G.analisarReferencia(texto,f.name);}
        catch(e){
          const c=JSON.parse(texto);
          if(c?.format!=='copiador-de-quarto')throw e;
          r={...G.perfilReferencia(c.floor),nome:f.name};
        }
        r.chave=String(G.semente(JSON.stringify(r)));
        biblioteca=[r,...biblioteca.filter(b=>b.chave!==r.chave)].slice(0,40);
        atualizarBiblioteca(r.chave);
        if(!gaveta.por('referencias-v1',biblioteca))avisar('Biblioteca disponível apenas nesta sessão.');
      }catch(e){erros.push(f.name+' · '+e.message);}
      if(erros.length)avisar(erros.join(' / '));
    }});
    caixa.before(E('details',{},E('summary',{texto:'Biblioteca de referências'}),ref,descricaoRef,arquivoRef,
      bt('Aprender com JSON autorizado',()=>arquivoRef.click()),
      bt('Remover referência',()=>{
        biblioteca=biblioteca.filter(b=>b.chave!==ref.value);gaveta.por('referencias-v1',biblioteca);atualizarBiblioteca();
      })));
    const controles = {};
    const grade=E('div',{style:'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;padding:10px 0'});
    function campo(chave,nome,opcoes,min,max){
      const estilo='width:100%;min-width:0;padding:7px;border-radius:8px;color:inherit;background:var(--alto);border:1px solid var(--forte)';
      const el=opcoes?E('select',{style:estilo},E('option',{value:'',texto:'Pelo texto'}),
        Object.entries(opcoes).map(([value,texto])=>E('option',{value,texto}))):
        E('input',{type:'number',min,max,step:1,placeholder:'Automático',style:estilo});
      controles[chave]=el;
      el.addEventListener('change',entender);
      grade.append(E('label',{},nome,el));
    }
    campo('tema','Estilo',Object.fromEntries(Object.keys(G.TEMAS).map(k=>[k,nomeTema(k)])));
    campo('arquetipo','Planta',G.nomeArquetipo);
    campo('criatividade','Criatividade',{conservador:'Conservador',equilibrado:'Equilibrado',criativo:'Criativo',experimental:'Experimental'});
    campo('perfil','Detalhamento',{minimal:'Minimalista',equilibrado:'Normal',detalhado:'Detalhado',ultra:'Ultra detalhado'});
    campo('tamanho','Tamanho',{p:'Pequeno',m:'Médio',g:'Grande'});
    campo('andares','Andares',{1:'1',2:'2',3:'3',4:'4'});
    campo('limite','Limite de mobis',null,1,4000);
    campo('semente','Semente',null,0,4294967295);
    caixa.after(E('details',{},E('summary',{texto:'Ajustes opcionais do projeto'}),grade,
      bt('Usar só o texto',()=>{Object.values(controles).forEach(el=>el.value='');ref.value='';exibirRef();entender();})));
    const configuracao=()=>Object.fromEntries(Object.entries(controles).filter(([,el])=>el.value!=='').map(([k,el])=>
      [k,el.type==='number'?Math.min(+el.max,Math.max(+el.min,Math.floor(+el.value))):k==='andares'?+el.value:el.value]));
    const pedidos = () => { const t = caixa.value.trim(); if (!t) return []; try { const l = G.separarPedidos(t); if (l && l.length) return l.map(String).filter((x) => x.trim()); } catch (_) { /* cai para linha por linha */ } return t.split(/\n+/).map((x) => x.trim()).filter(Boolean); };
    function entender() {
      const l = pedidos(), o = []; const m = raiz.querySelector('[data-a="montar-texto"]'), q = raiz.querySelector('[data-a="quatro"]'); m.disabled = q.disabled = !l.length; m.textContent = l.length > 1 ? 'Montar ' + l.length + ' quartos' : 'Montar'; q.textContent = l.length > 1 ? 'Comparar 4 versões de cada' : 'Comparar 4 projetos';
      if (!l.length) { $('entendi').replaceChildren(E('div', { classe: 'pedido' }, E('p', { classe: 'suave', texto: 'Aqui aparece, enquanto você escreve, o que eu entendi do seu pedido.' }))); return; }
      for (const t of l.slice(0, 12)) {
        let s = null; try { s = G.interpretar(t, { catalogo: lista() }); } catch (_) { s = null; }
        if (!s) { o.push(E('div', { classe: 'pedido' }, E('b', { texto: t }), E('p', { classe: 'suave', texto: 'Não consegui ler este pedido. Tente com frases mais curtas.' }))); continue; }
        const sim = (s.entendido || []).map(frase).filter(Boolean), nao = (s.ignorado || []).map(frase).filter(Boolean), tem = sim.length ? sim : [nomeTema(s.tema), nomeTipo(s.tipo), s.tamanho ? 'tamanho ' + (TAMANHOS[s.tamanho] || s.tamanho) : '', s.andares ? pl(s.andares, 'andar', 'andares') : ''].filter(Boolean);
        for(const [k,el] of Object.entries(controles))if(el.value!=='')tem.push(k+' escolhido · '+(el.selectedOptions?.[0]?.textContent||el.value));
        o.push(E('div', { classe: 'pedido' }, l.length > 1 ? E('b', { texto: t }) : null, E('div', {}, E('p', { classe: 'mini suave', texto: 'Entendi' }), E('div', { classe: 'chips' }, tem.map((x) => E('span', { classe: 'chip', texto: x })))), nao.length ? E('div', {}, E('p', { classe: 'mini suave', texto: 'Não entendi, vou deixar de fora' }), E('div', { classe: 'chips' }, nao.map((x) => E('span', { classe: 'chip nao', texto: x })))) : null));
      }
      if (l.length > 12) o.push(E('p', { classe: 'suave', texto: 'E mais ' + (l.length - 12) + '. Todos entram na fila.' }));
      $('entendi').replaceChildren(...o);
    }
    caixa.addEventListener('input', () => { clearTimeout(entendeT); entendeT = setTimeout(() => { gaveta.por('texto', caixa.value); entender(); }, 180); });
    const itensDoTexto = (n) => pedidos().map((t) => { const ajustes={...configuracao(),referencia:biblioteca.find(b=>b.chave===ref.value)}, semente = ajustes.semente ?? sementeNova(); return { titulo: t.length > 60 ? t.slice(0, 57) + '…' : t, texto: t, semente, pedido: { texto: t, n, opcoes: { ...ajustes,semente } } }; });

    // ---------- prontos
    let prontos = [], ordem = 0; const cartoes = new Map(), alvo = (q) => q._alvo || (Object.defineProperty(q, '_alvo', { value: { copia: q.copia, grupos: q.grupos } }), q._alvo);
    function guardaPronto(r, item) {
      const conf = (catNovo || op.hotel) ? G.acertarNumeros(r.copia, lista()) : null;
      const q = Object.assign({}, r, { id: 'q' + Date.now().toString(36) + '-' + (++ordem), quando: Date.now(), ordem, ajustes:item.pedido?.opcoes, texto: item.texto, semente: r.semente === undefined ? item.semente : r.semente, sumiram: conf ? conf.sumiram.length : 0 });
      const iguais = prontos.filter((x) => x.base === q.titulo).length; q.base = q.titulo; if (iguais) q.titulo += ' ' + (iguais + 1);
      q.copia.exportedAt = new Date(q.quando).toISOString(); q.copia.title = q.titulo;
      prontos.unshift(q); gaveta.guardar(q).catch(() => avisaGaveta());
      for (const velho of prontos.filter(q=>!q.favorito).slice(LIMITE_QUARTOS)) { prontos.splice(prontos.indexOf(velho),1);cartoes.delete(velho.id); gaveta.tirar(velho.id).catch(() => {}); }
      desenhaProntos(); return q;
    }
    let avisou = false; function avisaGaveta() { if (avisou) return; avisou = true; avisar('O navegador não deixou guardar os quartos. Baixe os que quiser antes de fechar.'); }
    const importar=E('input',{type:'file',accept:'.json,application/json',hidden:true,aochange:async()=>{
      const arq=importar.files[0];importar.value='';
      if(!arq)return;
      try{
        if(arq.size>5000000)throw Error('Arquivo acima de 5 MB.');
        const copia=G.importarVista(await arq.text());
        verGrande({titulo:'Prévia importada · '+arq.name,copia});
      }catch(e){avisar(e.message);}
    }});
    caixa.before(importar,bt('Visualizar projeto JSON',()=>importar.click()));
    const json = (q) => JSON.stringify(q.copia);
    const vista = typeof IntersectionObserver === 'function' ? new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) pintaFoto(e.target); }, { rootMargin: '300px' }) : null;
    function pintaFoto(c) { const q = prontos.find((x) => x.id === c.dataset.id); if (!q || !c.clientWidth) return; const k = c.clientWidth + 'x' + c.clientHeight; if (c._feito === k) return; c._feito = k; try { G.previa(c, alvo(q), { margem: 14, dpr: Math.min(2, devicePixelRatio || 1) }); } catch (_) { /* sem desenho, o resto do cartão continua valendo */ } }
    function redesenha() { for (const c of todos('.foto canvas')) { const r = c.getBoundingClientRect(); if (!vista || r.bottom > -300) if (r.top < (window.innerHeight || 900) + 300) pintaFoto(c); } }
    let largT = null; if (typeof ResizeObserver === 'function') new ResizeObserver(() => { clearTimeout(largT); largT = setTimeout(redesenha, 120); }).observe($('prontos'));

    // O editor mantém o rascunho separado do projeto pronto até validar e salvar.
    function editar(q){
      const ed=G.criarEditor(q.editavel||q.modelo,lista());
      const janela=E('dialog',{'aria-label':'Editor de construção',style:'overflow:auto;color:var(--texto);background:var(--fundo);padding:14px;box-sizing:border-box'});
      const linha=(...l)=>E('div',{style:'display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin:8px 0'},...l);
      const opcao=(value,texto)=>E('option',{value,texto});
      const seletor=(nome,pares)=>E('select',{'aria-label':nome,style:'max-width:100%'},pares.map(([k,t])=>opcao(k,t)));
      const campo=(nome,v)=>E('input',{type:'number','aria-label':nome,value:v,step:'any',style:'width:65px'});
      const nome=E('input',{value:q.titulo+' · edição','aria-label':'Nome do projeto',maxlength:100});
      const status=E('p',{role:'status',style:'overflow-wrap:anywhere'});
      const planta=E('canvas',{'aria-label':'Planta para seleção',style:'width:100%;display:block;cursor:crosshair;touch-action:manipulation'});
      const iso=E('canvas',{'aria-label':'Prévia da edição',style:'width:100%;height:330px;display:block'});
      const andar=seletor('Andar',[['','Todos os andares'],...Array.from({length:ed.plano.andares},(_,i)=>[i,(i+1)+'º andar'])]);
      const grupo=seletor('Camada',[['','Todas as camadas'],...[...new Set(ed.plano.itens.map(i=>i.grupo))].map(k=>[k,k])]);
      const sala=seletor('Ambiente',[]), tipo=seletor('Novo ambiente',['sala','cozinha','quarto','banheiro','cinema','jantar','biblioteca','escritorio','academia','jogos','varanda'].map(k=>[k,k]));
      const listaItens=E('select',{multiple:true,size:7,'aria-label':'Mobis da seleção',style:'width:100%;height:155px'});
      const varios=E('input',{type:'checkbox'}), dx=campo('Deslocamento X',1),dy=campo('Deslocamento Y',0),dz=campo('Altura relativa',0);
      const busca=E('input',{placeholder:'Nome ou classe','aria-label':'Filtrar materiais'});
      const material=seletor('Materiais compatíveis',[]);
      const cor=E('input',{type:'color',value:'#b8b8b7','aria-label':'Cor desejada'});
      const disponiveis=new Set(lista().map(i=>i.classname));
      const ids=()=>Array.from(listaItens.selectedOptions,o=>+o.value);
      let visiveis=[],marcados=new Set(),frame=0;
      const mensagem=t=>status.textContent=t;
      function materiais(){
        material.replaceChildren();
        const i=ed.plano.itens[marcados.values().next().value];if(!i)return;
        const m=G.mobi(i.c),filtro=busca.value.trim().toLowerCase();
        const rgb=h=>[0,2,4].map(n=>parseInt(h.slice(n,n+2),16));
        const alvo=rgb(cor.value.slice(1));
        const dist=h=>/^[\da-f]{6}$/i.test(h)?rgb(h).reduce((s,v,k)=>s+(v-alvo[k])**2,0):1e6;
        const compativeis=Object.entries(G.MOBIS).filter(([c,b])=>
          c!==i.c&&(!disponiveis.size||disponiveis.has(c))&&m.w===b.w&&m.d===b.d&&m.pisa===b.pisa&&
          b.dirs.includes(i.rot)&&(decorativoUI(i)||m.z===b.z&&m.top===b.top)&&
          ((m.p||[]).some(p=>b.p?.includes(p))||c.split('*')[0]===i.c.split('*')[0])&&
          (c+' '+b.n).toLowerCase().includes(filtro));
        compativeis.sort((a,b)=>dist(a[1].cor)-dist(b[1].cor));
        material.append(...compativeis.slice(0,120).map(([c,b])=>opcao(c,b.n+' · '+c)));
      }
      const decorativoUI=i=>['movel','tapete','enfeite','planta','luz','externo'].includes(i.grupo);
      function pintar(){
        const p=ed.plano,ctx=planta.getContext('2d'),d=16;
        planta.width=p.W*d;planta.height=p.H*d;
        for(let y=0;y<p.H;y++)for(let x=0;x<p.W;x++){
          const h=p.alt[y][x];if(h<0)continue;
          ctx.fillStyle=p.reservado[G.chave(x,y)]?'#42625d':'#24322a';ctx.fillRect(x*d,y*d,d-1,d-1);
        }
        for(const selecao of [false,true])for(const k of visiveis){
          if(marcados.has(k)!==selecao)continue;
          const i=p.itens[k],m=G.mobi(i.c),[w,h]=G.pegada(i.c,i.rot);
          ctx.fillStyle=selecao?'#ffcd42':m.cor?'#'+m.cor:'#647566';
          ctx.globalAlpha=selecao?1:i.grupo==='piso'?.28:.78;
          ctx.fillRect(i.x*d+1,i.y*d+1,w*d-2,h*d-2);
        }
        ctx.globalAlpha=1;
        const a=p.porta;ctx.fillStyle='#82ef79';ctx.fillRect(a.x*d,a.y*d,d,d);
        contador.textContent=marcados.size+' selecionados · '+p.itens.length+' / '+ed.dados.spec.limite+' mobis';
      }
      const contador=E('strong');
      function atualizar(){
        const p=ed.plano,anterior=sala.value;
        sala.replaceChildren(opcao('','Todos os ambientes'),...p.salas.filter(s=>andar.value===''||s.andar===+andar.value).map(s=>opcao(s.id,s.id+' · '+s.tipo)));
        if([...sala.options].some(o=>o.value===anterior))sala.value=anterior;
        const salas=new Map(p.salas.map(s=>[s.id,s]));
        const noAndar=i=>andar.value===''||(salas.get(i.sala)?.andar??Math.min(p.andares-1,Math.floor(i.z/p.altAndar)))===+andar.value;
        visiveis=[];
        const opcoes=[];
        p.itens.forEach((i,k)=>{
          if(!noAndar(i)||grupo.value&&grupo.value!==i.grupo||sala.value&&sala.value!==i.sala)return;
          visiveis.push(k);
          const o=opcao(k,(k+1)+' · '+i.grupo+' · '+G.mobi(i.c).n+' ('+i.x+', '+i.y+', '+i.z+')');
          o.selected=marcados.has(k);opcoes.push(o);
        });
        listaItens.replaceChildren(...opcoes);marcados=new Set(ids());pintar();materiais();
        cancelAnimationFrame(frame);
        frame=requestAnimationFrame(()=>{
          const copia=ed.copia;
          const grupos=p.itens.filter(noAndar).map(i=>i.grupo);
          copia.floor=copia.floor.filter((_,k)=>noAndar(p.itens[k]));
          G.previa(iso,{copia,grupos},{margem:18,dpr:1});
        });
      }
      const selecionar=l=>{
        marcados=new Set(l);
        for(const o of listaItens.options)o.selected=marcados.has(+o.value);
        pintar();materiais();
      };
      planta.addEventListener('click',e=>{
        const r=planta.getBoundingClientRect(),p=ed.plano;
        const x=Math.floor((e.clientX-r.left)*p.W/r.width),y=Math.floor((e.clientY-r.top)*p.H/r.height);
        const hits=visiveis.filter(k=>G.celulas(p.itens[k]).some(([a,b])=>a===x&&b===y))
          .sort((a,b)=>p.itens[b].z-p.itens[a].z);
        if(!hits.length)return selecionar([]);
        if(varios.checked||e.ctrlKey||e.metaKey){
          const k=hits[0];if(marcados.has(k))marcados.delete(k);else marcados.add(k);selecionar(marcados);
        }else selecionar([hits[(hits.findIndex(k=>marcados.has(k))+1)%hits.length]]);
      });
      listaItens.addEventListener('change',()=>selecionar(ids()));
      for(const el of [grupo,sala,andar])el.addEventListener('change',()=>{marcados.clear();atualizar();});
      for(const el of [cor,busca])el.addEventListener('input',materiais);
      const executar=fn=>{try{fn();}catch(e){mensagem(e.message);}};
      function mudar(acao){
        executar(()=>{
          const op={dx:+dx.value,dy:+dy.value,dz:+dz.value,sala:sala.value,tipo:tipo.value,c:material.value};
          if(acao==='desfazer'||acao==='refazer')ed[acao]();
          else ed.executar(acao,ids(),op);
          if(!['mover','girar','substituir'].includes(acao))marcados.clear();
          atualizar();mensagem('Rascunho alterado. Valide para salvar uma cópia.');
        });
      }
      function replanejar(remover){
        executar(()=>{
          if(remover&&!sala.value)throw Error('Escolha o ambiente a remover.');
          const spec=G.reprogramar(ed.dados,tipo.value,remover?sala.value:null,andar.value===''?null:+andar.value);
          const semente=sementeNova();
          montar([{titulo:q.titulo,texto:q.texto,semente,pedido:{texto:q.texto,opcoes:{spec,semente}}}]);
          janela.close();
        });
      }
      const acao=(nome,codigo)=>bt(nome,()=>mudar(codigo));
      const salvar=bt('Validar e salvar cópia',()=>executar(()=>{
        const r=ed.salvar(nome.value.trim()||q.titulo);
        r.semente=q.semente;r.relatorio.avisos.push('Projeto editado. A semente reproduz somente a geração inicial.');
        guardaPronto(r,{texto:q.texto,semente:q.semente,pedido:{opcoes:q.ajustes}});
        janela.close();abre('prontos');
      }),{classe:'bt cheio'});
      janela.append(linha(E('h2',{texto:'Editor de construção'}),nome,contador,bt('Fechar',()=>janela.close())),
        linha(andar,grupo,sala,acao('Desfazer','desfazer'),acao('Refazer','refazer'),salvar),status,
        E('div',{style:'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:18px'},
          E('section',{},E('p',{texto:'Clique na planta para selecionar. Repita o clique para alternar peças empilhadas.'}),planta,
            linha(E('label',{},varios,' Seleção múltipla'),bt('Selecionar visíveis',()=>selecionar(visiveis)),bt('Limpar seleção',()=>selecionar([]))),listaItens),
          E('section',{},iso,
            linha('ΔX',dx,'ΔY',dy,'ΔZ',dz,acao('Mover','mover'),acao('Girar','girar')),
            linha(bt('Copiar',()=>executar(()=>{ed.copiar(ids());mensagem('Seleção copiada. Ajuste ΔX, ΔY e ΔZ antes de colar.');})),acao('Colar','colar'),acao('Duplicar','duplicar'),acao('Excluir','excluir')),
            E('h3',{texto:'Materiais e cor aproximada'}),linha(busca,cor),linha(material,acao('Substituir','substituir')),
            E('h3',{texto:'Ambiente selecionado'}),linha(tipo,acao('Dividir zona','dividir'),acao('Reunir zona','unir'),acao('Renovar decoração','regenerar')),
            linha(bt('Adicionar ambiente',()=>replanejar(false)),bt('Remover ambiente selecionado',()=>replanejar(true))),
            bt('Conferir estrutura',()=>executar(()=>mensagem('Verificação local concluída · nota '+ed.validar().nota))))));
      janela.addEventListener('close',()=>{cancelAnimationFrame(frame);janela.remove();},{once:true});
      raiz.querySelector('.gq').append(janela);janela.showModal();atualizar();
    }
    function cartaoPronto(q) {
      if (cartoes.has(q.id)) return cartoes.get(q.id);
      const rel = G.resumoRelatorio(q.relatorio), tela = E('canvas', { 'data-id': q.id, 'aria-hidden': 'true' }), troca = E('div'); if (vista) vista.observe(tela);
      const li = E('li', { classe: 'cartao' },
        E('button', { type: 'button', classe: 'foto', 'aria-label': 'Ver grande: ' + q.titulo, aoclick: () => verGrande(q) }, tela, rel.nota !== null ? E('span', { classe: 'nota' + (rel.boa ? '' : ' media'), texto: 'Nota ' + rel.nota.toLocaleString('pt-BR') }) : null),
        E('h3', { texto: q.titulo }),
        E('p',{classe:'mini suave',texto:(G.nomeArquetipo[q.arquetipo]||'Projeto')+' · Semente '+(q.relatorio?.autoavaliacao?.sementeInicial??q.semente)}),
        E('p', { classe: 'fatos' }, E('span', {}, E('b', { texto: q.total.toLocaleString('pt-BR') }), ' mobis'), E('span', {}, E('b', { texto: q.andares }), q.andares === 1 ? ' andar' : ' andares'), q.comodos ? E('span', {}, E('b', { texto: q.comodos }), q.comodos === 1 ? ' cômodo' : ' cômodos') : null),
        q.sumiram ? E('p', { classe: 'chip nao', texto: pl(q.sumiram, 'tipo de mobi não está', 'tipos de mobi não estão') + ' no seu catálogo' }) : null,
        rel.itens.length ? E('details', {}, E('summary', { texto: rel.resumo }), E('ul', {}, rel.itens.map((t) => E('li', { texto: t })))) : E('p', { classe: 'suave mini', texto: rel.resumo }),
        troca,
        q.relatorio?.afinidade!=null?E('span',{texto:'Afinidade '+Math.round(q.relatorio.afinidade)+'%'}):null,
        (q.editavel||q.modelo)?bt('Editar construção',()=>editar(q)):null,
        op.hotel?bt('Abrir em Floor',()=>noCobra(q,troca,'map')):null,
        bt(q.favorito?'★ Remover dos favoritos':'☆ Favoritar',()=>{
          q.favorito=!q.favorito;
          gaveta.guardar(q).catch(()=>avisaGaveta());
          cartoes.delete(q.id);desenhaProntos();
        }),
        E('div', { classe: 'pe' }, op.hotel ? bt('Usar na aba Colar', () => noCobra(q, troca), { classe: 'bt cheio' }) : null,
          bt('Baixar JSON', () => { baixar(G.nomeArquivo(q.titulo) + '.json', json(q), 'application/json'); }, { classe: op.hotel ? 'bt' : 'bt cheio' }),
          bt('Copiar JSON', async () => { avisar(await copiar(json(q)) ? 'Copiado. Agora é só colar no CobraTools.' : 'O navegador não deixou copiar. Use "Baixar JSON".'); }),
          bt('Outra versão', () => { const semente = sementeNova(); montar([{ titulo: q.base || q.titulo, texto: q.texto, semente, pedido: { texto: q.texto, opcoes: { ...q.ajustes,semente } } }]); }),
          bt('Ver grande', () => verGrande(q)), bt('Apagar', () => apagar(q), { classe: 'bt leve', 'aria-label': 'Apagar ' + q.titulo })));
      cartoes.set(q.id, li); return li;
    }
    function desenhaProntos() {
      const n = prontos.length; $('n-prontos').textContent = n; $('prontos-titulo').textContent = n ? pl(n, 'quarto pronto', 'quartos prontos') : 'Seus quartos'; $('prontos-acoes').hidden = !n; $('como-usar').hidden = !n; if (!n) $('limpar-certeza').hidden = true;
      const casa = $('prontos'), l = n ? [...prontos].sort((a,b)=>Number(!!b.favorito)-Number(!!a.favorito)).map(cartaoPronto) : [E('li', { classe: 'vazio' }, E('p', { texto: 'Os quartos que você montar aparecem aqui, com desenho e arquivo para baixar.' }), bt('Gerar ideias', () => abre('ideias', true), { classe: 'bt cheio' }))];
      const atuais = [...casa.children], fica = new Set(l); for (const c of atuais) if (!fica.has(c)) c.remove(); l.forEach((c, i) => { if (casa.children[i] !== c) casa.insertBefore(c, casa.children[i] || null); });
      if (aba === 'prontos' && !vista) redesenha();
    }
    function apagar(q) { const i = prontos.indexOf(q); if (i < 0) return; prontos.splice(i, 1); desenhaProntos(); gaveta.tirar(q.id).catch(() => {}); avisar('Quarto apagado.', 'Desfazer', () => { prontos.splice(Math.min(i, prontos.length), 0, q); gaveta.guardar(q).catch(() => avisaGaveta()); desenhaProntos(); }); }

    function comparar(quartos, item) {
      const anterior = $('comparacao'); if (anterior) anterior.remove();
      const grade = E('div', { style: 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px' });
      const painel = E('section', { 'data-el': 'comparacao', style: 'margin:12px 0' }, E('h3', { texto: 'Comparar projetos' }), E('p', { texto: item.texto }), E('p', { classe: 'suave', texto: quartos.length + ' de 4 projetos distintos disponíveis. Nota é uma avaliação do motor, não validação no hotel.' }), grade);
      quartos.forEach((q,i) => { const rel = G.resumoRelatorio(q.relatorio), canvas = E('canvas', { style: 'width:100%;height:160px;display:block', 'aria-hidden': 'true' }), troca = E('div');
        const card = E('article', { classe: 'cartao', style: 'min-width:0;overflow-wrap:anywhere;padding:8px' }, E('h3', { texto: String.fromCharCode(65+i) + ' — ' + ((G.nomeArquetipo || {})[q.arquetipo] || q.titulo) }), canvas, E('p', { texto: q.total + ' mobis · ' + (q.largura || '?') + ' × ' + (q.profundidade || '?') + ' · Nota ' + (rel.nota ?? '—') }), E('p', { classe: 'mini suave', texto: 'Semente: ' + q.semente + ' · ' + q.temas.map(nomeTema).join(' + ') }), bt('Ver grande', () => verGrande(q)), op.hotel?bt('Abrir em Floor',()=>noCobra(q,troca,'map')):null, op.hotel ? bt('Usar na aba Colar', () => noCobra(q,troca)) : null, bt('Baixar JSON', () => baixar(G.nomeArquivo(q.titulo)+'.json',json(q),'application/json')), troca);
        grade.append(card); requestAnimationFrame(() => { try { G.previa(canvas, alvo(q), { largura: canvas.clientWidth || 180, altura: 160, margem: 10, dpr: 1 }); } catch (_) { canvas.replaceWith(E('p', { texto: 'Prévia indisponível' })); } });
      });
      painel.append(bt('Fechar comparação', () => painel.remove())); $('prontos').before(painel); abre('prontos'); painel.scrollIntoView({block:'nearest'});
    }

    // ---------- levar para o CobraTools (só carrega a cópia: quem constrói é a pessoa, no botão dele)
    function noCobra(q, lugar,destino='paste') {
      const cobra = op.cobra ? op.cobra() : null, diz = (t, ...b) => lugar.replaceChildren(E('div', { classe: 'troca', role: 'status' }, E('span', { texto: t }), E('div', { classe: 'linha' }, b, bt('Fechar aviso', () => lugar.replaceChildren(), { classe: 'bt leve' }))));
      if (!cobra || !cobra.paste || typeof cobra.paste.setCopy !== 'function' || typeof cobra.paste.normalizeCopy !== 'function') return diz('Não achei o CobraTools nesta página. Ligue ele, recarregue o hotel e tente de novo. Se preferir, baixe o JSON.');
      const poe = () => { try { cobra.paste.setCopy(cobra.paste.normalizeCopy(JSON.parse(json(q))),destino); diz('Pronto, o quarto está no CobraTools. Nada foi construído ainda: entre no seu quarto, abra o painel Copiar quartos, aba Colar, e clique em "Colar tudo". É ele quem constrói.'); } catch (e) { diz('Não foi possível carregar: ' + String(e && e.message || e)); } };
      let tem = null; try { tem = cobra.state && cobra.state.copy; } catch (_) { tem = null; }
      if (!tem) return poe();
      const n = ((tem.floor && tem.floor.length) || 0) + ((tem.wall && tem.wall.length) || 0);
      diz('O CobraTools já tem uma cópia carregada, com ' + pl(n, 'mobi', 'mobis') + '. Se continuar, ela será trocada por este quarto.',
        bt('Baixar a atual', () => { try { baixar('copia-atual-do-cobratools.json', JSON.stringify(Object.assign({ format: 'copiador-de-quarto', version: 1, exportedAt: tem.savedAt }, tem)), 'application/json'); avisar('Cópia atual baixada.'); } catch (_) { avisar('Não consegui baixar a cópia atual.'); } }), bt('Trocar pela nova', poe, { classe: 'bt cheio' }));
    }

    // ---------- ver grande
    const janela = $('janela'), palco = $('palco'), tela = $('ver-canvas'); let ver = null, quadro = 0;
    function pintaVer(rapido) {
      if (!ver) return; const L = palco.clientWidth, A = palco.clientHeight; if (!L || !A) return;
      const r = G.previa(tela, ver.vista, { largura: L, altura: A, escala: ver.escala || undefined, dx: ver.dx, dy: ver.dy, esconder: [...ver.some], margem: 24, dpr: rapido ? 1 : undefined }); ver.cabe = r.cabe; ver.atual = r.escala; ver.lim = r.limites; return r;
    }
    let nitidoT = null; const pede = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; const r = pintaVer(ver && ver.lento); if (r && ver) { ver.lento = ver.lento || r.ms > 22; clearTimeout(nitidoT); if (ver.lento) nitidoT = setTimeout(() => pintaVer(), 140); } }); };
    function zoom(f, px, py) { if (!ver) return; const de = ver.atual || 1, para = Math.max(Math.min(0.15, ver.cabe), Math.min(4, de * f)), L = palco.clientWidth / 2, A = palco.clientHeight / 2, x = (px === undefined ? L : px) - L, y = (py === undefined ? A : py) - A, k = para / de; ver.dx = x - (x - ver.dx) * k; ver.dy = y - (y - ver.dy) * k; ver.escala = para; ver.atual = para; prende(); pede(); }
    function prende() { if (!ver.lim) return; const s = ver.atual, mx = ((ver.lim.x1 - ver.lim.x0) * s + palco.clientWidth) / 2 - 60, my = ((ver.lim.y1 - ver.lim.y0) * s + palco.clientHeight) / 2 - 60; ver.dx = Math.max(-mx, Math.min(mx, ver.dx)); ver.dy = Math.max(-my, Math.min(my, ver.dy)); }
    function verGrande(q) {
      ver = { q, vista:alvo(q), dx: 0, dy: 0, escala: 0, some: new Set() }; $('ver-titulo').textContent = q.titulo;
      const g = new Set(G.previa.grupos(alvo(q))), n = G.previa.andares(alvo(q)), c = [];
      const camada = (nome, grupos) => c.push(E('label', {}, E('input', { type: 'checkbox', checked: true, aochange: (e) => { for (const x of grupos) if (e.target.checked) ver.some.delete(x); else ver.some.add(x); pede(); } }), nome));
      if (g.has('telhado')) camada('Telhado', ['telhado']); if (g.has('parede')) camada('Paredes', ['parede', 'janela', 'porta', 'guarda']); for (let a = 1; a < n; a++) camada((a + 1) + 'º andar', ['andar' + a]); camada('Móveis', ['movel', 'luz', 'tapete', 'enfeite']); camada('Plantas e jardim', ['planta', 'externo']);
      c.unshift(bt('Girar 90°',()=>{
        ver.vista=G.girarVista(ver.vista);
        ver.escala=ver.dx=ver.dy=0;pede();
      }));
      $('camadas').replaceChildren(...c); if (janela.showModal) janela.showModal(); else janela.setAttribute('open', ''); palco.focus(); pintaVer();
    }
    const fechaVer = () => { if (janela.close && janela.open) janela.close(); else janela.removeAttribute('open'); ver = null; };
    janela.addEventListener('close', () => { ver = null; }); janela.addEventListener('click', (e) => { if (e.target === janela) fechaVer(); });
    const dedos = new Map(); let pinca = 0;
    palco.addEventListener('pointerdown', (e) => { dedos.set(e.pointerId, [e.clientX, e.clientY]); try { palco.setPointerCapture(e.pointerId); } catch (_) { /* segue sem prender */ } palco.classList.add('pegou'); pinca = 0; });
    palco.addEventListener('pointermove', (e) => { const p = dedos.get(e.pointerId); if (!p || !ver) return; const nx = e.clientX, ny = e.clientY; if (dedos.size === 1) { ver.dx += nx - p[0]; ver.dy += ny - p[1]; prende(); pede(); } dedos.set(e.pointerId, [nx, ny]); if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = palco.getBoundingClientRect(); if (pinca) zoom(d / pinca, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinca = d; } });
    const solta = (e) => { dedos.delete(e.pointerId); pinca = 0; if (!dedos.size) palco.classList.remove('pegou'); }; palco.addEventListener('pointerup', solta); palco.addEventListener('pointercancel', solta);
    palco.addEventListener('wheel', (e) => { e.preventDefault(); const r = palco.getBoundingClientRect(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    palco.addEventListener('keydown', (e) => { if (!ver) return; const m = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (m) { ver.dx += m[0]; ver.dy += m[1]; prende(); pede(); } else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(0.8); else if (e.key === '0') { ver.escala = ver.dx = ver.dy = 0; pede(); } else return; e.preventDefault(); });
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => { if (ver) pede(); }).observe(palco);

    // ---------- botões fixos
    const acoes = {
      'cat-abrir': () => $('cat-arquivo').click(), 'cat-volta': () => { if (fila.ativa) return avisar('Espere a fila terminar para trocar o catálogo.'); usaCatalogo(null); gaveta.porCoisa('catalogo', null).catch(() => {}); avisar('Catálogo original em uso.'); },
      'ver-novas': () => { vendo = 'novas'; desenhaIdeias(); }, 'ver-guardadas': () => { vendo = 'guardadas'; desenhaIdeias(); }, 'montar-todas': () => montar((vendo === 'novas' ? novas : guardadas).map(itemDaIdeia)),
      'montar-texto': () => montar(itensDoTexto(1)), quatro: () => montar(itensDoTexto(4)), exemplo: () => { caixa.value = EXEMPLOS[nSem++ % EXEMPLOS.length]; gaveta.por('texto', caixa.value); entender(); caixa.focus(); },
      'baixar-todos': () => { try { const d = new Date(), z = G.zipDosQuartos(prontos, d); baixar('quartos-' + d.toISOString().slice(0, 10) + '.zip', z, 'application/zip'); avisar(pl(prontos.length, 'quarto', 'quartos') + ' em um arquivo .zip.'); } catch (_) { avisar('Não consegui juntar tudo. Baixe um por um.'); } },
      limpar: () => { $('limpar-certeza').hidden = false; raiz.querySelector('[data-a="limpar-nao"]').focus(); }, 'limpar-nao': () => { $('limpar-certeza').hidden = true; }, 'limpar-sim': () => { prontos = []; cartoes.clear(); $('limpar-certeza').hidden = true; desenhaProntos(); gaveta.esvaziar().catch(() => {}); },
      pausar: () => (fila.pausada ? fila.continuar() : fila.pausar()), cancelar: () => fila.cancelar(), 'ver-prontos': () => { abre('prontos', true); }, 'fechar-fila': () => { filaFechada = true; desenhaFila(); },
      'ver-fechar': fechaVer, 'zoom-mais': () => zoom(1.35), 'zoom-menos': () => zoom(0.74), 'zoom-cabe': () => { if (ver) { ver.escala = ver.dx = ver.dy = 0; pede(); } },
    };
    raiz.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-a]'), t = e.target.closest && e.target.closest('[data-aba]'); if (t) abre(t.dataset.aba); else if (b && !b.disabled && acoes[b.dataset.a]) acoes[b.dataset.a](); const c = $('cat'); if (c.open && !c.contains(e.target)) c.open = false; });
    $('filtros').addEventListener('submit', (e) => { e.preventDefault(); gerarIdeias(); }); $('cat-arquivo').addEventListener('change', (e) => { abreCatalogo(e.target.files[0]); e.target.value = ''; });

    // ---------- começo
    filtro('tema').append(E('option', { value: '', texto: 'Qualquer' }), ...Object.keys(G.TEMAS || {}).map((k) => E('option', { value: k, texto: nomeTema(k) }))); filtro('tipo').append(E('option', { value: '', texto: 'Qualquer' }), ...tipos.map(([v, n]) => E('option', { value: v, texto: n })));
    const f0 = gaveta.ler('filtros', {}) || {}; for (const k of ['tema', 'tipo', 'tamanho', 'andares']) if (f0[k]) { filtro(k).value = f0[k]; if (filtro(k).selectedIndex < 0) filtro(k).value = ''; } const r0 = raiz.querySelector('input[name="gq-quantos"][value="' + (+f0.n || 10) + '"]'); if (r0) r0.checked = true;
    let quantos = ''; try { quantos = G.numeroGrande(G.totalPossibilidades()); } catch (_) { quantos = ''; } $('possiveis').textContent = (quantos ? 'São mais de ' + quantos + ' quartos possíveis. ' : '') + 'Peça ideias e monte as que gostar.';
    $('como-usar').textContent = op.hotel ? 'Escolha um quarto e clique em "Usar na aba Colar". Depois, no CobraTools, aba Colar, clique em "Colar tudo". É ele quem constrói.' : 'Para construir no hotel: baixe o JSON, abra na aba Colar do CobraTools e clique em "Colar tudo". É ele quem constrói.';
    caixa.value = String(gaveta.ler('texto', '') || ''); const u = gaveta.ler('ultimas', []); if (Array.isArray(u)) novas = u.filter((i) => i && i.texto);
    mostraCatalogo(); desenhaIdeias(); desenhaProntos(); abre(['ideias', 'texto', 'prontos'].includes(gaveta.ler('aba', 'ideias')) ? gaveta.ler('aba', 'ideias') : 'ideias'); setTimeout(entender, 0);
    gaveta.quartos().then((l) => { const tem = new Set(prontos.map((q) => q.id)); prontos = prontos.concat(l.filter((q) => q && q.copia && !tem.has(q.id))); desenhaProntos(); }).catch(() => {});
    if (!op.hotel) gaveta.lerCoisa('catalogo').then((c) => { if (c && c.texto && !fila.ativa) usaCatalogo(c); }).catch(() => {});
    if (op.hotel) {
      const cat = $('cat');
      cat.querySelectorAll('button, input[type="file"]').forEach(el => { el.hidden = true; });
      const dica = cat.querySelector('.suave'); if (dica) dica.textContent = 'Catálogo real carregado do hotel. Os números são conferidos novamente ao enviar para a aba Colar.';
    }
    return { fila, oficina, abre, get prontos() { return prontos; }, redesenha,
      atualizarCatalogo(texto) { if (texto === op.catalogo) return; if (fila.ativa) throw Error('Aguarde ou cancele a fila antes de atualizar o catálogo.'); op.catalogo = texto; usaCatalogo(null); }
    };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(globalThis.GQ = globalThis.GQ || {});
