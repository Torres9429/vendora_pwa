/* Service worker de Vendora.
 * Es una plantilla: al hacer el build, vite.config.ts pone la version, la lista de archivos y la
 * ruta del API, y lo publica como sw.js junto a index.html. En desarrollo no se registra.
 *
 * Estrategias de cache:
 * - App shell (HTML, JS, CSS, iconos): se guarda al instalar (precache). Cache First para los
 *   archivos con hash en el nombre; Network First para la navegacion (siempre la version nueva).
 * - Consultas GET al API: Network First. Se guarda la ultima respuesta (cache dinamica con limite)
 *   y sin conexion se responde con ella para seguir navegando.
 * - Fuentes de Google: Cache First.
 * - POST/PUT no se interceptan: la app guarda las ventas sin conexion en el outbox (IndexedDB).
 *   Con la app abierta las envia la pagina (al iniciar y al recuperar internet); si se cerro,
 *   este service worker las envia con Background Sync (evento 'sync').
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE_APP = `vendora-app-${VERSION}`;
const CACHE_API = 'vendora-api';
const CACHE_FUENTES = 'vendora-fuentes';
const LIMITE_API = 60; // Maximo de respuestas del API guardadas

const BASE = self.registration.scope;
const INDEX = new URL('index.html', BASE).href;
const API = new URL('__API__', self.location.origin).href;

// ---------- Ciclo de vida ----------

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_APP)
      .then((cache) => cache.addAll(PRECACHE.map((archivo) => new URL(archivo, BASE).href)))
      // Activa la version nueva sin esperar a que se cierren las pestanas
      .then(() => self.skipWaiting()),
  );
});

// Borra la app de versiones anteriores (lista blanca) y toma control de las pestanas abiertas
self.addEventListener('activate', (event) => {
  const listaBlanca = [CACHE_APP, CACHE_API, CACHE_FUENTES];
  event.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => !listaBlanca.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// ---------- Estrategias ----------

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.url.startsWith(API)) {
    event.respondWith(networkFirstApi(request));
  } else if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavegacion(request));
  } else if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request, CACHE_APP));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(request, CACHE_FUENTES));
  }
});

async function networkFirstApi(request) {
  const cache = await caches.open(CACHE_API);
  try {
    const respuesta = await fetch(request);
    if (respuesta.ok) {
      await cache.put(request, respuesta.clone());
      await limitarCache(CACHE_API, LIMITE_API);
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
async function networkFirstNavegacion(request) {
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

// Archivos con hash en el nombre, iconos y fuentes: no cambian, se sirven de la cache.
// No necesitan tiempo de vida: un cambio produce otro nombre y otra VERSION de la cache.
async function cacheFirst(request, nombreCache) {
  const guardada = await caches.match(request);
  if (guardada) return guardada;
  const respuesta = await fetch(request);
  if (respuesta.ok || respuesta.type === 'opaque') {
    const cache = await caches.open(nombreCache);
    await cache.put(request, respuesta.clone());
  }
  return respuesta;
}

// Borra las entradas mas antiguas hasta dejar como maximo maxElementos
async function limitarCache(nombreCache, maxElementos) {
  const cache = await caches.open(nombreCache);
  const llaves = await cache.keys();
  for (let i = 0; i < llaves.length - maxElementos; i++) {
    await cache.delete(llaves[i]);
  }
}

// ---------- IndexedDB (misma estructura que src/offline/bd.ts) ----------

const BD_NOMBRE = 'vendora';
const BD_VERSION = 2;

function abrirBD() {
  return new Promise((resolve, reject) => {
    const peticion = indexedDB.open(BD_NOMBRE, BD_VERSION);
    peticion.onupgradeneeded = () => {
      const bd = peticion.result;
      if (!bd.objectStoreNames.contains('ventasPendientes')) bd.createObjectStore('ventasPendientes', { keyPath: 'idOperacion' });
      if (!bd.objectStoreNames.contains('respaldos')) bd.createObjectStore('respaldos', { keyPath: 'clave' });
      if (!bd.objectStoreNames.contains('sesion')) bd.createObjectStore('sesion', { keyPath: 'clave' });
    };
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => reject(peticion.error);
  });
}

async function operar(almacen, modo, accion) {
  const bd = await abrirBD();
  return new Promise((resolve, reject) => {
    const tx = bd.transaction(almacen, modo);
    const peticion = accion(tx.objectStore(almacen));
    tx.oncomplete = () => resolve(peticion ? peticion.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
}

// ---------- Background Sync del outbox de ventas ----------

const ETIQUETA_SYNC = 'sync-ventas';
const LOTE = 200; // Maximo que acepta POST /ventas/sincronizar

// El navegador dispara 'sync' cuando hay conexion, aunque la pestana este cerrada
const CANDADO_SYNC = 'vendora-sincronizar-ventas'; // El mismo que usa la pagina

self.addEventListener('sync', (event) => {
  if (event.tag !== ETIQUETA_SYNC) return;
  // Con el candado, la pagina y el service worker nunca envian el mismo lote a la vez
  const tarea = self.navigator.locks ? self.navigator.locks.request(CANDADO_SYNC, sincronizarVentas) : sincronizarVentas();
  event.waitUntil(tarea);
});

// El service worker no tiene DOM: avisa a las pestanas y ellas actualizan la pantalla
async function avisarClientes(mensaje) {
  const clientes = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  clientes.forEach((cliente) => cliente.postMessage(mensaje));
}

async function sincronizarVentas() {
  const sesion = await operar('sesion', 'readonly', (a) => a.get('actual'));
  // Sin sesion no hay token: la app sincroniza cuando el usuario vuelva a entrar
  if (!sesion?.token) return;
  const pendientes = ((await operar('ventasPendientes', 'readonly', (a) => a.getAll())) ?? [])
    .filter((v) => v.usuarioId === sesion.usuarioId)
    .sort((a, b) => a.fechaCliente.localeCompare(b.fechaCliente));
  if (pendientes.length === 0) return;

  const resumen = { registradas: 0, conflictos: 0, rechazadas: 0, sinConexion: false, fallo: null };
  await avisarClientes({ tipo: 'VENTAS_SINCRONIZANDO', activo: true });
  try {
    for (let i = 0; i < pendientes.length; i += LOTE) {
      const lote = pendientes.slice(i, i + LOTE);
      const respuesta = await fetch(`${API}/ventas/sincronizar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion.token}` },
        body: JSON.stringify(lote.map((v) => ({
          idOperacion: v.idOperacion,
          metodoPago: v.metodoPago,
          montoRecibido: v.montoRecibido,
          fechaCliente: v.fechaCliente,
          sesionCajaId: v.sesionCajaId,
          detalles: v.detalles,
        }))),
      });
      // Al lanzar el error, waitUntil se rechaza y el navegador reintenta mas tarde
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al sincronizar`);
      const { result } = await respuesta.json();

      // Aceptadas (registrada, duplicada o con conflicto) salen del outbox; las rechazadas se
      // quedan con el motivo. Se lee y escribe en la misma transaccion.
      await operar('ventasPendientes', 'readwrite', (a) => {
        result.forEach((r) => {
          if (!r.idOperacion) return;
          const id = r.idOperacion.toLowerCase();
          if (r.estado === 'ERROR') {
            resumen.rechazadas++;
            const lectura = a.get(id);
            lectura.onsuccess = () => {
              if (lectura.result) a.put({ ...lectura.result, error: r.mensaje });
            };
            return;
          }
          a.delete(id);
          if (r.estado === 'REGISTRADA' || r.estado === 'CONFLICTO') resumen.registradas++;
          if (r.estado === 'CONFLICTO') resumen.conflictos++;
        });
      });
    }
  } catch (error) {
    resumen.sinConexion = resumen.registradas === 0;
    throw error;
  } finally {
    await avisarClientes({ tipo: 'VENTAS_SINCRONIZANDO', activo: false });
    await avisarClientes({ tipo: 'VENTAS_SINCRONIZADAS', resumen });
  }
}
