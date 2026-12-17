/* CRM Soluaço: recebe o que o WhatsApp compartilha e entrega para a página. */
const CACHE = 'crm-soluaco-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html', './manifest.json', './icon-192.png']))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/compartilhar')) {
    e.respondWith((async () => {
      const f = await e.request.formData();
      const arq = f.get('arquivo');
      const item = { titulo: f.get('titulo') || '', texto: f.get('texto') || '', quando: Date.now() };
      if (arq && typeof arq !== 'string') {
        item.arquivo = arq.name || '';
        if (/\.zip$/i.test(item.arquivo) || /zip/.test(arq.type)) {
          const buf = new Uint8Array(await arq.arrayBuffer()); let s = '';
          for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
          item.zipBase64 = btoa(s);
        } else item.texto = (item.texto ? item.texto + '\n' : '') + await arq.text();
      }
      const c = await caches.open(CACHE);
      await c.put('./_recebido', new Response(JSON.stringify(item), { headers: { 'Content-Type': 'application/json' } }));
      return Response.redirect('./index.html?recebido=1', 303);
    })());
    return;
  }
  if (e.request.method === 'GET' && url.origin === location.origin) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
  }
});
