/* Service worker de Vendora.
 * Es una plantilla: al hacer el build, vite.config.ts pone la version, la lista de archivos y la
 * ruta del API, y lo publica como sw.js junto a index.html. En desarrollo no se registra.
 *
 * - La app (HTML, JS, CSS, iconos) se guarda al instalar para abrir sin internet.
 * - Las consultas GET al API van primero a la red y guardan la ultima respuesta; sin conexion
 *   se responde con lo guardado, asi se puede seguir navegando con los ultimos datos.
 * - Los POST/PUT no se interceptan: las ventas sin conexion las encola la app (IndexedDB).
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE_APP = `vendora-app-${VERSION}`;
const CACHE_API = 'vendora-api';
const CACHE_FUENTES = 'vendora-fuentes';

const BASE = self.registration.scope;
const INDEX = new URL('index.html', BASE).href;
const API = new URL('__API__', self.location.origin).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_APP)
      .then((cache) => cache.addAll(PRECACHE.map((archivo) => new URL(archivo, BASE).href)))
      .then(() => self.skipWaiting()),
  );
});

// Borra la app de versiones anteriores y toma control de las pestanas abiertas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(
        nombres.filter((n) => n.startsWith('vendora-app-') && n !== CACHE_APP).map((n) => caches.delete(n)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.url.startsWith(API)) {
    event.respondWith(redPrimeroApi(request));
  } else if (request.mode === 'navigate') {
    event.respondWith(navegacion(request));
  } else if (url.origin === self.location.origin) {
    event.respondWith(cachePrimero(request, CACHE_APP));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cachePrimero(request, CACHE_FUENTES));
  }
});

async function redPrimeroApi(request) {
  const cache = await caches.open(CACHE_API);
  try {
    const respuesta = await fetch(request);
    if (respuesta.ok) {
      await cache.put(request, respuesta.clone());
    } else if ([502, 503, 504].includes(respuesta.status)) {
      // El proxy no alcanza al backend: igual que sin conexion
      return (await cache.match(request, { ignoreVary: true })) ?? respuesta;
    } else if ([401, 403, 404].includes(respuesta.status)) {
      // Ya no existe o ya no hay acceso (p. ej. la caja se cerro): no se debe mostrar lo viejo
      await cache.delete(request, { ignoreVary: true });
    }
    return respuesta;
  } catch (error) {
    const guardada = await cache.match(request, { ignoreVary: true });
    if (guardada) return guardada;
    throw error;
  }
}

// Siempre intenta la version nueva de la app; sin conexion abre la guardada
async function navegacion(request) {
  try {
    const respuesta = await fetch(request);
    if (respuesta.ok) {
      const cache = await caches.open(CACHE_APP);
      await cache.put(INDEX, respuesta.clone());
    }
    return respuesta;
  } catch {
    return (await caches.match(INDEX)) ?? Response.error();
  }
}

// Archivos con hash en el nombre, iconos y fuentes: no cambian, se sirven de la cache
async function cachePrimero(request, nombreCache) {
  const guardada = await caches.match(request);
  if (guardada) return guardada;
  const respuesta = await fetch(request);
  if (respuesta.ok || respuesta.type === 'opaque') {
    const cache = await caches.open(nombreCache);
    await cache.put(request, respuesta.clone());
  }
  return respuesta;
}
