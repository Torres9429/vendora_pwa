// Solo en el build de produccion: en desarrollo Vite sirve los modulos sin empaquetar
export function registrarServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((err: unknown) => {
      console.warn('No se pudo registrar el service worker', err);
    });
  });
}
