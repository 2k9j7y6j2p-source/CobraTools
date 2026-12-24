const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const fp = require('./fake-packets.js');
const { furnidata, packet } = fp;

// 🔒 Chats privados: o script pede ao ajudante (vinichat:priv) e o ajudante responde (vinichat:priv-resposta).
// Aqui o ajudante + bot são de mentira, guardando tudo na memória, para conferir o fluxo do app.
const code = fs.readFileSync(process.argv[2], 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class FakeWS extends EventTarget {
  constructor(url) { super(); this.url = url; this.readyState = 1; }
  send() {}
}
function novoAmbiente() {
  const doc = new EventTarget();
  doc.getElementById = () => null;
  doc.querySelector = () => null;
  const ctx = {
    console: { ...console, info: () => {}, warn: () => {} }, TextDecoder, TextEncoder, Blob, Promise, setTimeout, clearTimeout, URL, MessageEvent,
    CustomEvent, document: doc,
    WebSocket: FakeWS, fetch: async () => new Response(JSON.stringify(furnidata)), XMLHttpRequest: class { open() {} }, confirm: () => true,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return { ctx, doc, api: ctx.__roomCopier };
}
// bot de mentira: vincula pelo código, grupos, convites e mensagens
function botFalso(doc, versao = '1.2.0') {
  const bot = { vinculado: null, codigo: null, grupos: [], msgs: [], links: { martinha: 'Martinha' }, pedidos: [] };
  const avisar = (nome, dados) => doc.dispatchEvent(new CustomEvent(nome, { detail: JSON.stringify(dados) }));
  doc.addEventListener('vinichat:ola', () => avisar('vinichat:pronto', { versao }));
  if (versao < '1.2.0') return bot;
  const resp = (method, path, body) => {
    if (path === '/app-chat/conta/codigo') { bot.codigo = bot.proximo || 'ABC234'; return [200, { codigo: bot.codigo, expira: Date.now() + 900000 }]; }
    if (path === '/app-chat/conta') return [200, { conta: bot.vinculado ? { nick: bot.vinculado, discord: bot.discord || null } : null }];
    if (path === '/app-chat/conta/entrar') { if (bot.semEntrar) return [400, { erro: 'nick' }]; bot.vinculado = body.nick; return [200, { conta: { nick: body.nick, discord: null } }]; }
    if (!bot.vinculado) return [401, { erro: 'nao_vinculado' }];
    if (path.startsWith('/app-chat/pessoas')) { const q = decodeURIComponent(path.split('q=')[1] || ''); return [200, { pessoas: ['Martinha', 'Sugarfriend'].filter((n) => n.toLowerCase().includes(q.toLowerCase())) }]; }
    if (path.startsWith('/app-chat/discord/membros')) return [200, { membros: [{ id: '999999999999999999', nome: 'Martinha' }] }];
    if (path === '/app-chat/conta/discord') { if (body.discordId !== '888888888888888888') return [400, { erro: 'discord' }]; bot.discord = 'cobra_dc'; return [200, { nome: 'cobra_dc' }]; }
    if (path === '/app-chat/grupos' && method === 'GET') {
      return [200, { grupos: bot.grupos.map((g) => ({ ...g, ultima: bot.msgs.filter((m) => m.g === g.id).slice(-1).map((m) => ({ id: m.id, nick: m.nick }))[0] || null })) }];
    }
    if (path === '/app-chat/grupos') {
      if (!body.nome) return [400, { erro: 'nome' }];
      const id = bot.grupos.length + 1;
      bot.grupos.push({ id, nome: body.nome, dono: true, membros: [bot.vinculado], voz: { link: 'https://discord.com/channels/1/99', total: 0 } });
      return [200, { grupo: id }];
    }
    const m = path.match(/^\/app-chat\/grupos\/(\d+)\/(\w+)(?:\?desde=(\d+))?$/);
    const g = m && bot.grupos.find((x) => x.id === Number(m[1]));
    if (!g) return [404, { erro: 'grupo' }];
    if (m[2] === 'convidar') {
      const alvo = bot.links[String(body.nick).toLowerCase()];
      if (!alvo) return [404, { erro: 'nao_vinculado' }];
      g.membros.push(alvo);
      return [200, { nick: alvo }];
    }
    if (m[2] === 'enviar') { const id = bot.msgs.length + 1; bot.msgs.push({ id, g: g.id, nick: bot.vinculado, texto: body.texto, em: Date.now() }); return [200, { mensagem: {} }]; }
    if (m[2] === 'mensagens') return [200, { mensagens: bot.msgs.filter((x) => x.g === g.id && x.id > Number(m[3] || 0)) }];
    if (m[2] === 'sair') { bot.grupos = bot.grupos.filter((x) => x !== g); return [200, { apagado: true }]; }
    return [404, {}];
  };
  doc.addEventListener('vinichat:priv', (e) => {
    const d = JSON.parse(e.detail);
    bot.pedidos.push(`${d.method} ${d.path}`);
    const [status, json] = resp(d.method, d.path, d.body || {});
    setTimeout(() => avisar('vinichat:priv-resposta', { id: d.id, status, json }), 2);
  });
  bot.chega = (gid, nick, texto) => bot.msgs.push({ id: bot.msgs.length + 1, g: gid, nick, texto, em: Date.now() });
  return bot;
}
const entrar = (ctx, nick) => {
  const ws = new ctx.WebSocket('wss://hotel');
  ws.dispatchEvent(new MessageEvent('message', { data: packet(2725, (w) => w.int(1).str(nick)).slice().buffer }));
};

(async () => {
  {
    const { ctx, doc, api } = novoAmbiente();
    const bot = botFalso(doc);
    entrar(ctx, 'Cobra');
    api.chat.ola();
    await sleep(10);
    bot.semEntrar = true; // primeiro: o bot recusa entrar, para testar o código antigo
    await api.chat.ciclo();
    assert.strictEqual(api.chat.priv.conta, null, 'ainda não vinculou');
    assert.ok(bot.pedidos.includes('POST /app-chat/conta/entrar'), 'tenta entrar sozinho com o nick do hotel');
    // gera o código e vincula
    assert.strictEqual(await api.chat.codigo(), null);
    assert.strictEqual(api.chat.priv.codigo.codigo, 'ABC234');
    assert.ok(bot.pedidos.includes('POST /app-chat/conta/codigo'));
    // pedir outro código: troca o que aparece
    bot.proximo = 'XYZ789';
    assert.strictEqual(await api.chat.codigo(), null);
    assert.strictEqual(api.chat.priv.codigo.codigo, 'XYZ789', 'novo código substitui o anterior');
    bot.semEntrar = false;
    api.chat.priv.rodando = false;
    await api.chat.ciclo();
    assert.deepStrictEqual(JSON.parse(JSON.stringify(api.chat.priv.conta)), { nick: 'Cobra', discord: null }, 'entrou sozinho pelo nick');
    assert.strictEqual(api.chat.priv.codigo, null, 'some o código depois de vincular');
    // cria, convida, manda
    assert.strictEqual(await api.chat.criar(''), 'Escreva um nome para o chat (até 40 letras)');
    assert.strictEqual(await api.chat.criar('Amigas'), null);
    assert.strictEqual(api.chat.priv.aba, 1, 'abre o chat novo');
    assert.strictEqual(api.chat.priv.grupos[0].voz.link, 'https://discord.com/channels/1/99');
    assert.match(await api.chat.convidar(1, 'Ninguem'), /ainda não abriu o 💬 Chat čøbřǎ ťööłs/);
    assert.strictEqual(await api.chat.convidar(1, 'martinha'), null);
    assert.deepStrictEqual([...api.chat.priv.grupos[0].membros], ['Cobra', 'Martinha']);
    assert.strictEqual(await api.chat.enviar('  oi   amiga '), null);
    assert.deepStrictEqual(bot.msgs.map((m) => [m.g, m.texto]), [[1, 'oi amiga']], 'vai para o chat privado, não para o geral');
    assert.strictEqual(api.chat.priv.msgs[1].length, 1);
    // mensagem nova de outra pessoa com o chat fechado conta no 💬
    api.chat.aba(0);
    bot.chega(1, 'Martinha', 'oii');
    api.chat.priv.rodando = false;
    await api.chat.ciclo();
    assert.strictEqual(api.chat.novas(), 1, 'conta a nova do chat privado');
    api.chat.aba(1);
    await sleep(10);
    assert.strictEqual(api.chat.novas(), 0, 'abriu o chat: leu');
    // grupo com link de voz estranho é ignorado
    bot.grupos[0].voz = { link: 'javascript:alert(1)', total: 1 };
    api.chat.priv.rodando = false;
    await api.chat.ciclo();
    assert.strictEqual(api.chat.priv.grupos[0].voz, null);
    // sair/apagar volta para o Geral
    assert.strictEqual(await api.chat.sair(1), null);
    assert.strictEqual(api.chat.priv.aba, 0);
    assert.strictEqual(api.chat.priv.grupos.length, 0);
    clearTimeout(api.chat.priv.timer);
  }
  // ajudante antigo (1.1.0): não pede nada e o app pede para atualizar
  {
    const { ctx, doc, api } = novoAmbiente();
    const bot = botFalso(doc, '1.1.0');
    entrar(ctx, 'Cobra');
    api.chat.ola();
    await sleep(10);
    await api.chat.ciclo();
    assert.strictEqual(api.chat.priv.conta, undefined);
    assert.deepStrictEqual(bot.pedidos, []);
    clearTimeout(api.chat.priv.timer);
  }
  // ajudante novo + um antigo instalado junto (o antigo responde depois com 1.1.0): continua liberado
  {
    const { ctx, doc, api } = novoAmbiente();
    const bot = botFalso(doc, '1.2.0');
    bot.vinculado = 'Cobra';
    doc.addEventListener('vinichat:ola', () => doc.dispatchEvent(new CustomEvent('vinichat:pronto', { detail: JSON.stringify({ versao: '1.1.0' }) })));
    entrar(ctx, 'Cobra');
    api.chat.ola();
    await sleep(10);
    assert.strictEqual(api.chat.estado.versao, '1.2.0', 'fica a maior versão');
    api.chat.priv.rodando = false;
    await api.chat.ciclo();
    assert.deepStrictEqual(JSON.parse(JSON.stringify(api.chat.priv.conta)), { nick: 'Cobra', discord: null });
    clearTimeout(api.chat.priv.timer);
  }
  // ajudante que já sabe os chats privados mas a versão chegou depois (só as mensagens chegaram): libera quando responde
  {
    const { ctx, doc, api } = novoAmbiente();
    const bot = botFalso(doc, '1.2.0');
    bot.vinculado = 'Cobra';
    entrar(ctx, 'Cobra');
    doc.dispatchEvent(new CustomEvent('vinichat:mensagens', { detail: JSON.stringify({ ok: true, lista: [] }) }));
    assert.strictEqual(api.chat.estado.versao, '');
    api.chat.priv.rodando = false;
    await api.chat.ciclo();
    assert.strictEqual(api.chat.priv.respondeu, true);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(api.chat.priv.conta)), { nick: 'Cobra', discord: null });
    clearTimeout(api.chat.priv.timer);
  }
  console.log('ok: chats privados (vincular, criar, convidar, mandar, novas, sair)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
