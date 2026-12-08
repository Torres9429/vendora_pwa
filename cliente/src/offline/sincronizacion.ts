import { esSinServidor } from '../api/http';
import { ventasApi } from '../api/ventas';
import type { NuevaVenta } from '../types';
import { marcarErrores, marcarSincronizando, quitarVentasPendientes, recargarPendientes } from './ventasPendientes';
import type { VentaPendiente } from './ventasPendientes';

// El backend acepta maximo 200 ventas por peticion
const LOTE = 200;
// Etiqueta del Background Sync (la misma en pwa/sw.js)
export const ETIQUETA_SYNC = 'sync-ventas';
// Aviso para que las pantallas recarguen la lista de ventas
export const EVENTO_SINCRONIZADAS = 'vendora:ventas-sincronizadas';

export interface ResumenSincronizacion {
  registradas: number;
  // Registradas, pero vendieron mas de lo que habia: quedan en Conflictos offline
  conflictos: number;
  rechazadas: number;
  sinConexion: boolean;
  // Error de toda la peticion (p. ej. 403)
  fallo: string | null;
  // La hizo el service worker en segundo plano
  enSegundoPlano?: boolean;
}

interface RegistroConSync extends ServiceWorkerRegistration {
  sync: { register: (etiqueta: string) => Promise<void> };
}

// Background Sync solo existe con un service worker activo y en navegadores Chromium
export function hayBackgroundSync(): boolean {
  return 'serviceWorker' in navigator && !!navigator.serviceWorker.controller && 'SyncManager' in window;
}

// Con la app abierta (al iniciar y al recuperar internet) sincroniza la pagina: es inmediato y
// muestra el resultado. Background Sync queda para cuando la app esta cerrada (ver abajo).
// Reenviar una venta no la duplica: el backend la reconoce por su idOperacion.
export async function solicitarSincronizacion(usuarioId: number): Promise<ResumenSincronizacion | null> {
  const pendientes = (await recargarPendientes()).filter((v) => v.usuarioId === usuarioId);
  if (pendientes.length === 0) return null;
  return sincronizarDesdePagina(usuarioId);
}

// Le pide al navegador que dispare 'sync' en el service worker en cuanto haya conexion, aunque
// se cierre la app. Se llama al guardar una venta sin conexion (como en la practica del outbox).
export async function registrarSyncEnSegundoPlano(): Promise<boolean> {
  if (!hayBackgroundSync()) return false;
  try {
    const registro = (await navigator.serviceWorker.ready) as RegistroConSync;
    await registro.sync.register(ETIQUETA_SYNC);
    return true;
  } catch {
    // Sin permiso de Background Sync: queda el evento 'online' de la pagina
    return false;
  }
}

// Mensajes del service worker al terminar la sincronizacion en segundo plano
export function escucharServiceWorker(alTerminar: (resumen: ResumenSincronizacion) => void): () => void {
  if (!('serviceWorker' in navigator)) return () => undefined;
  const alMensaje = (event: MessageEvent) => {
    const datos = event.data as { tipo?: string; activo?: boolean; resumen?: ResumenSincronizacion } | null;
    if (datos?.tipo === 'VENTAS_SINCRONIZANDO') marcarSincronizando(!!datos.activo);
    if (datos?.tipo === 'VENTAS_SINCRONIZADAS' && datos.resumen) {
      recargarPendientes().catch(() => undefined);
      if (datos.resumen.registradas > 0) window.dispatchEvent(new Event(EVENTO_SINCRONIZADAS));
      alTerminar({ ...datos.resumen, enSegundoPlano: true });
    }
  };
  navigator.serviceWorker.addEventListener('message', alMensaje);
  return () => navigator.serviceWorker.removeEventListener('message', alMensaje);
}

// ---------- Sincronizacion desde la pagina ----------

// Candado compartido con el service worker (Web Locks): si los dos intentan a la vez, el
// segundo espera y ya no encuentra las ventas que envio el primero
export const CANDADO_SYNC = 'vendora-sincronizar-ventas';

const aDto = (v: VentaPendiente): NuevaVenta => ({
  idOperacion: v.idOperacion,
  metodoPago: v.metodoPago,
  montoRecibido: v.montoRecibido,
  fechaCliente: v.fechaCliente,
  sesionCajaId: v.sesionCajaId,
  detalles: v.detalles,
});

let enCurso: Promise<ResumenSincronizacion> | null = null;

function sincronizarDesdePagina(usuarioId: number): Promise<ResumenSincronizacion> {
  const conCandado = () =>
    navigator.locks ? navigator.locks.request(CANDADO_SYNC, () => ejecutar(usuarioId)) : ejecutar(usuarioId);
  enCurso ??= conCandado().finally(() => {
    enCurso = null;
    marcarSincronizando(false);
  });
  return enCurso;
}

async function ejecutar(usuarioId: number): Promise<ResumenSincronizacion> {
  const resumen: ResumenSincronizacion = { registradas: 0, conflictos: 0, rechazadas: 0, sinConexion: false, fallo: null };
  const pendientes = (await recargarPendientes()).filter((v) => v.usuarioId === usuarioId);
  if (pendientes.length === 0) return resumen;
  marcarSincronizando(true);

  for (let i = 0; i < pendientes.length; i += LOTE) {
    const lote = pendientes.slice(i, i + LOTE);
    let resultados;
    try {
      resultados = (await ventasApi.sincronizar(lote.map(aDto))).result;
    } catch (err) {
      if (esSinServidor(err)) resumen.sinConexion = true;
      else resumen.fallo = err instanceof Error ? err.message : 'No se pudo sincronizar';
      break;
    }

    const aceptadas: string[] = [];
    const errores = new Map<string, string>();
    resultados.forEach((r) => {
      if (!r.idOperacion) return;
      // El backend guarda el idOperacion en minusculas; crypto.randomUUID ya lo genera asi
      const id = r.idOperacion.toLowerCase();
      if (r.estado === 'ERROR') {
        errores.set(id, r.mensaje);
        return;
      }
      aceptadas.push(id);
      if (r.estado === 'REGISTRADA' || r.estado === 'CONFLICTO') resumen.registradas++;
      if (r.estado === 'CONFLICTO') resumen.conflictos++;
    });
    resumen.rechazadas += errores.size;
    await quitarVentasPendientes(aceptadas);
    await marcarErrores(errores);
  }

  if (resumen.registradas > 0) window.dispatchEvent(new Event(EVENTO_SINCRONIZADAS));
  return resumen;
}
