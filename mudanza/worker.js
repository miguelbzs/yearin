/** Atiende la dirección antigua (yearin.miguelbourod.workers.dev): lleva a miguelbzs.com/yearin/ con los datos de este navegador.
 *  Todo lo que cuelga de /yearin/ lo sirven los archivos de la app, sin pasar por aquí. */
const NUEVA = 'https://miguelbzs.com/yearin/';
const CSP = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const PAGINA = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>yearin se ha mudado</title><meta name="robots" content="noindex"><link rel="canonical" href="${NUEVA}">
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;font:17px/1.5 system-ui,sans-serif;background:#fcf7f5;color:#2b1d1a;text-align:center}a{color:inherit}</style></head>
<body><h1>yearin se ha mudado</h1><p>Ahora está en <a id="ir" href="${NUEVA}">miguelbzs.com/yearin</a>. Tus objetivos van contigo.</p><script src="/mudanza.js"></script></body></html>`;

// Los datos viajan comprimidos detrás de la almohadilla (#): esa parte de la dirección nunca sale del navegador.
const GUION = `(async () => {
  const enlace = document.getElementById('ir');
  const ruta = /^\\/(bienvenida|prueba)\\/?$/.test(location.pathname) ? location.pathname.slice(1) : '';
  let destino = '${NUEVA}' + ruta + location.hash;
  try {
    const crudo = localStorage.getItem('yearin-datos');
    if (!location.hash && crudo && Object.keys(JSON.parse(crudo).objetivos || {}).length) {
      const flujo = new Blob([crudo]).stream().pipeThrough(new CompressionStream('gzip'));
      const bytes = new Uint8Array(await new Response(flujo).arrayBuffer());
      let texto = ''; for (let i = 0; i < bytes.length; i += 8192) texto += String.fromCharCode(...bytes.subarray(i, i + 8192));
      destino = '${NUEVA}#mudanza=' + btoa(texto).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
    }
  } catch { /* sin datos que llevar */ }
  enlace.href = destino; location.replace(destino);
})();`;

// Sustituye al service worker antiguo, que seguiría enseñando la app guardada: se borra a sí mismo y recarga.
const SW = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));`;

const responder = (cuerpo, tipo) => new Response(cuerpo, { headers: { 'Content-Type': tipo + '; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': CSP } });

export default {
  fetch(peticion) {
    const { pathname } = new URL(peticion.url);
    if (pathname === '/sw.js') return responder(SW, 'text/javascript');
    if (pathname === '/mudanza.js') return responder(GUION, 'text/javascript');
    if (pathname === '/compartir.png') return Response.redirect(NUEVA + 'compartir.png', 301);
    if (/\.[a-z0-9]+$/i.test(pathname)) return new Response(null, { status: 404 });
    return responder(PAGINA, 'text/html');
  },
};
