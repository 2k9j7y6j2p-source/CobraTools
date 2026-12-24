const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const fp = require('./fake-packets.js');
const { furnidata, packet } = fp;

// 💬 Chat do app: o script fala com o ajudante "Script do VINIPETTER – Chat" por eventos vinichat:… no document
// (o ajudante é quem fala com o bot). Aqui o ajudante é de mentira, para conferir o que o script manda e mostra.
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
// o ajudante de mentira: responde como o de verdade
function ajudante(doc, resposta = () => ({ ok: true })) {
  const enviados = [];
  let id = 100;
  const avisar = (nome, dados) => doc.dispatchEvent(new CustomEvent(nome, { detail: JSON.stringify(dados) }));
  doc.addEventListener('vinichat:ola', () => avisar('vinichat:pronto', { versao: '1.0.0' }));
  doc.addEventListener('vinichat:enviar', (e) => {
    const d = JSON.parse(e.detail);
    enviados.push(d);
    const r = resposta(d);
    setTimeout(() => {
      avisar('vinichat:resposta', { id: d.id, ...r });
      if (r.ok) avisar('vinichat:mensagens', { ok: true, lista: [{ id: ++id, nick: d.nick, texto: d.texto, em: Date.now() }] });
    }, 5);
  });
  return { enviados, chegou: (nick, texto) => avisar('vinichat:mensagens', { ok: true, lista: [{ id: ++id, nick, texto, em: Date.now() }] }) };
}
const entrar = (ctx, nick) => {
  const ws = new ctx.WebSocket('wss://hotel');
  ws.dispatchEvent(new MessageEvent('message', { data: packet(2725, (w) => w.int(1).str(nick)).slice().buffer }));
};

(async () => {
  // 1) com o ajudante: manda com o nick do hotel e conta as novas dos outros
  {
    const { ctx, doc, api } = novoAmbiente();
    const aj = ajudante(doc, (d) => (d.texto === 'spam' ? { ok: false, erro: 'devagar' } : { ok: true }));
    assert.match(await api.chat.enviar('oi'), /entre no hotel/, 'sem nick ainda');
    entrar(ctx, 'Cobra');
    assert.strictEqual(await api.chat.enviar('   '), 'Mensagem vazia ou longa demais (até 250 letras)');
    assert.match(await api.chat.enviar('x'.repeat(251)), /longa demais/);
    assert.strictEqual(await api.chat.enviar('  oi   gente  '), null);
    assert.deepStrictEqual(aj.enviados.map((d) => [d.nick, d.texto]), [['Cobra', 'oi gente']]);
    await sleep(20);
    assert.strictEqual(api.chat.estado.msgs.length, 1);
    assert.strictEqual(api.chat.novas(), 0, 'a minha mensagem não conta como nova');
    aj.chegou('Martinha', 'oii');
    aj.chegou('Sugarfriend', 'bem-vinda');
    assert.strictEqual(api.chat.novas(), 2);
    api.chat.modo(true); // abriu a janela: leu tudo
    assert.strictEqual(api.chat.novas(), 0);
    api.chat.modo(false);
    aj.chegou('Martinha', 'cadê?');
    assert.strictEqual(api.chat.novas(), 1);
    // a mesma mensagem duas vezes não duplica
    doc.dispatchEvent(new CustomEvent('vinichat:mensagens', { detail: JSON.stringify({ ok: true, lista: api.chat.estado.msgs.slice(-1) }) }));
    assert.strictEqual(api.chat.estado.msgs.length, 4);
    // erros do bot viram frases
    assert.strictEqual(await api.chat.enviar('spam'), 'Calma: espere um pouquinho para mandar de novo');
    // chat de voz: quem está no canal de voz do Discord e o convite; um erro mantém o último; link estranho é recusado
    const voz = (d) => doc.dispatchEvent(new CustomEvent('vinichat:voz', { detail: JSON.stringify(d) }));
    voz({ ok: true, voz: { canal: 'Chat do app', link: 'https://discord.gg/voz123', total: 2, nomes: ['Cobra', 'Martinha'] } });
    assert.strictEqual(JSON.stringify(api.chat.estado.voz), JSON.stringify({ canal: 'Chat do app', link: 'https://discord.gg/voz123', total: 2, nomes: ['Cobra', 'Martinha'] }));
    voz({ ok: false, voz: null });
    assert.strictEqual(api.chat.estado.voz.total, 2, 'um erro mantém o último');
    voz({ ok: true, voz: { canal: 'x', link: 'javascript:alert(1)', total: 1, nomes: [] } });
    assert.strictEqual(api.chat.estado.voz, null, 'só aceita link do Discord');
    voz({ ok: true, voz: null });
    assert.strictEqual(api.chat.estado.voz, null, 'sem canal de voz escolhido no painel: some a linha');
  }

  // 2) sem o ajudante instalado: pede para instalar
  {
    const { ctx, api } = novoAmbiente();
    entrar(ctx, 'Fulano');
    assert.match(await api.chat.enviar('oi'), /Instale o ajudante do chat/);
  }

  // 3) bloqueado no painel do bot
  {
    const { ctx, doc, api } = novoAmbiente();
    ajudante(doc, () => ({ ok: false, erro: 'bloqueado' }));
    entrar(ctx, 'Fulano');
    assert.match(await api.chat.enviar('oi'), /bloqueado no Chat čøbřǎ ťööłs\. Entrar em contato DC: vinipetter/);
  }
  console.log('ok: chat do app (enviar com o nick, novas, sem ajudante, erros)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
