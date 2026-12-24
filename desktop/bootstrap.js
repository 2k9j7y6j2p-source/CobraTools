// Guard executed before the bundled script. Do not inject on login/account pages.
const ctHost = location.hostname.toLowerCase();
const ctPath = location.pathname;
const ctOfficial = location.protocol === 'https:' &&
  (!location.port || location.port === '443') &&
  (ctHost === 'habblet.city' || ctHost.endsWith('.habblet.city'));
const ctGame = /^\/(?:hotel(?:v?\d+)?|client(?:v?\d+)?|nitro|game|play)(?:\/|$)/i.test(ctPath) ||
  (/^(?:nitro|client)\.habblet\.city$/.test(ctHost) && (ctPath === '/' || /^\/index\.html$/i.test(ctPath)));
if (!ctOfficial || !ctGame || /(?:^|\/)(?:login|register|auth|password|reset|account|settings)(?:\/|$)/i.test(ctPath)) return;
