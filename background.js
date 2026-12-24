// Service worker mínimo: guarda a versão instalada, abre a página de instruções na primeira instalação
// e busca a lista de VIP (a página do jogo não pode falar com outros endereços).
chrome.runtime.onInstalled.addListener((details) => {
  chrome.storage.local.set({ versao: chrome.runtime.getManifest().version });
  if (details.reason === 'install') {
    chrome.tabs.create({ url: 'https://cobratools.shardweb.app/' });
  }
});

const VIP = /^https:\/\/chatdoscrip\.shardweb\.app\/app-chat\/vip(?:\/(?:admin|codigo))?$/;
chrome.runtime.onMessage.addListener((msg, sender, responder) => {
  const p = msg && msg.tipo === 'vip' && sender.id === chrome.runtime.id ? msg.pedido : null;
  if (!p || !VIP.test(p.url) || !['GET', 'POST'].includes(p.method)) return false;
  const headers = {};
  for (const [k, v] of Object.entries(p.headers || {})) if (/^(accept|content-type|x-app-token)$/i.test(k)) headers[k] = String(v);
  fetch(p.url, { method: p.method, headers, body: p.method === 'POST' ? String(p.data || '') : undefined, credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(14000) })
    .then(async (r) => responder({ status: r.status, texto: await r.text() }))
    .catch(() => responder({ status: 0, texto: '' }));
  return true; // a resposta vem depois
});
