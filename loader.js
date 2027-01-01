// Recado do Cobra sobre cópias (brincadeira, sem rastreamento)
// Wooops, Copiando depositorio do Cobra? Ele vai saber na proxima vez que ver as notificacoes do celular :D

// Ponte da extensão do Chrome: o script roda dentro da página do jogo, que não pode falar com outros endereços.
// Aqui só passa o pedido da lista de VIP ao background.js, que confere o endereço antes de enviar.
document.addEventListener('cobratools:pedido', (e) => {
  let pedido;
  try { pedido = JSON.parse(e.detail); } catch (_) { return; }
  if (!pedido || typeof pedido.id !== 'string') return;
  const responde = (r) => document.dispatchEvent(new CustomEvent('cobratools:resposta', {
    detail: JSON.stringify({ id: pedido.id, status: (r && r.status) || 0, texto: (r && r.texto) || '' })
  }));
  document.dispatchEvent(new CustomEvent('cobratools:ouvi', { detail: pedido.id }));
  try { chrome.runtime.sendMessage({ tipo: 'vip', pedido }).then(responde, () => responde(null)); } catch (_) { responde(null); }
});
