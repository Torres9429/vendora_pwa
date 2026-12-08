// El service worker solo se registra en el build de produccion porque:
// - sw.js lo genera el build (vite.config.ts) con la lista de archivos con hash; en desarrollo no existe.
// - En desarrollo Vite sirve cada modulo de /src por separado y los cambia en caliente (HMR):
//   si un service worker los guardara con Cache First, se verian versiones viejas del codigo.
// Los datos para vender sin conexion (catalogo, caja, outbox) no dependen de el: estan en IndexedDB.
export function registrarServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // Se registra en 'load' para no competir con la carga inicial de la pagina
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch((err: unknown) => {
      console.warn('No se pudo registrar el service worker', err);
    });
  });
}
