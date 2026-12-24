// Service worker del Lector: guarda la app y los estudios para usarlos sin conexión.
// Al agregar o cambiar estudios, sube el número de VERSION para que los celulares descarguen lo nuevo.
const VERSION = "lector-v102";
// Fotos, mapas y música de las líneas de tiempo: los guarda lineas.js con su botón y no se borran al cambiar de versión.
const MEDIOS = "lineas-medios";
const BASE = ["./", "index.html", "diccionarios.js", "manifest.webmanifest", "mineria.css", "asistente.js", "asistente.css", "palabras.js", "tema-estudio.css", "enlace.js", "sinc.js", "sinc.css", "apertura.js", "apertura.css", "registro.js", "registro.css", "config.js", "lineas.js", "lineas.css",
  "iconos/icono-192.png", "iconos/icono-512.png", "iconos/icono-maskable-512.png",
  "fuentes/GFSDidot-400-greek-ext.woff2", "fuentes/GFSDidot-400-greek.woff2", "fuentes/GFSDidot-400-latin.woff2", "fuentes/InstrumentSerif-400-latin-ext.woff2", "fuentes/InstrumentSerif-400-latin.woff2", "fuentes/InstrumentSerif-400i-latin-ext.woff2", "fuentes/InstrumentSerif-400i-latin.woff2", "fuentes/NotoSerifHebrew-500-hebrew.woff2", "fuentes/NotoSerifHebrew-500-latin-ext.woff2", "fuentes/NotoSerifHebrew-500-latin.woff2", "fuentes/NotoSerifHebrew-600-hebrew.woff2", "fuentes/NotoSerifHebrew-600-latin-ext.woff2", "fuentes/NotoSerifHebrew-600-latin.woff2", "fuentes/PlusJakartaSans-400-latin-ext.woff2", "fuentes/PlusJakartaSans-400-latin.woff2", "fuentes/PlusJakartaSans-500-latin-ext.woff2", "fuentes/PlusJakartaSans-500-latin.woff2", "fuentes/PlusJakartaSans-600-latin-ext.woff2", "fuentes/PlusJakartaSans-600-latin.woff2", "fuentes/PlusJakartaSans-700-latin-ext.woff2", "fuentes/PlusJakartaSans-700-latin.woff2", "fuentes/PlusJakartaSans-800-latin-ext.woff2", "fuentes/PlusJakartaSans-800-latin.woff2", "fuentes/fuentes.css",
  "iconos/apple-touch-icon.png", "iconos/favicon-32.png",
  "estudio/indice.json", "estudio/libros.json", "estudio/atributos.json", "estudio/pericopas.json", "estudio/versos-he.json", "estudio/conteos.json", "estudio/qumran.json", "estudio/tiempo.json", "estudio/pan.json",
  "lineas/indice.json", "lineas/abraham.json", "lineas/moises.json", "lineas/arca.json", "lineas/david.json", "lineas/jesus.json", "lineas/pablo.json", "lineas/jueces.json", "lineas/reyes.json", "lineas/profetas.json"];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(BASE.map((u) => new Request(u, { cache: "no-cache" })));
    // El servidor redirige index.html a la carpeta: se guarda sin la marca de redirección (el navegador la rechaza al abrir la página).
    await cache.put("index.html", (await cache.match("./")).clone());
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && k !== MEDIOS) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Primero la red (para ver siempre lo último); si no hay conexión, lo guardado.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const fuentes = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com" || url.hostname === "www.sefaria.org";
  if (url.origin !== location.origin && !fuentes) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      // "no-cache": revalida con GitHub en cada carga, así el celular ve lo último apenas se publica.
      const propio = url.origin === location.origin;
      const res = propio
        ? await fetch(req.mode === "navigate" ? req.url : req, { cache: "no-cache" })
        : await fetch(req);
      const sale = res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
      if (sale.ok || sale.type === "opaque") cache.put(req, sale.clone());
      return sale;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: url.origin === location.origin });
      if (hit) return hit;
      const medio = url.pathname.includes("/lineas/") && await (await caches.open(MEDIOS)).match(req, { ignoreSearch: true });
      if (medio) return medio;
      if (req.mode === "navigate") return (await cache.match("index.html")) || Response.error();
      return Response.error();
    }
  })());
});
