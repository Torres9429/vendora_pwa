import type { MetodoPago, Venta } from '../types';
import { ALMACENES, operar } from './bd';

const ALMACEN = ALMACENES.ventasPendientes;

// Venta cobrada sin conexion que espera enviarse a POST /ventas/sincronizar
export interface VentaPendiente {
  idOperacion: string;
  // Solo la sincroniza quien la cobro (el backend la asigna al usuario del token)
  usuarioId: number;
  sesionCajaId: number;
  metodoPago: MetodoPago;
  montoRecibido?: number;
  // Hora local del dispositivo, formato LocalDateTime: 2026-12-05T19:26:00
  fechaCliente: string;
  detalles: { productoId: number; cantidad: number }[];
  // Copia provisional para mostrar e imprimir el ticket mientras no hay folio
  ticket: Venta;
  // Motivo si el servidor la rechazo; se reintenta hasta que se descarte
  error: string | null;
}

export interface EstadoPendientes {
  ventas: VentaPendiente[];
  sincronizando: boolean;
}

// ---------- Estado compartido (useSyncExternalStore) ----------

let estado: EstadoPendientes = { ventas: [], sincronizando: false };
let cargado = false;
const suscriptores = new Set<() => void>();

function publicar(cambios: Partial<EstadoPendientes>) {
  estado = { ...estado, ...cambios };
  suscriptores.forEach((avisar) => avisar());
}

export async function recargarPendientes(): Promise<VentaPendiente[]> {
  const ventas = ((await operar(ALMACEN, 'readonly', (a) => a.getAll())) ?? []) as VentaPendiente[];
  ventas.sort((a, b) => a.fechaCliente.localeCompare(b.fechaCliente));
  cargado = true;
  publicar({ ventas });
  return ventas;
}

export function suscribirPendientes(avisar: () => void) {
  suscriptores.add(avisar);
  if (!cargado) recargarPendientes().catch(() => undefined);
  return () => {
    suscriptores.delete(avisar);
  };
}

export const obtenerEstadoPendientes = () => estado;

export function marcarSincronizando(sincronizando: boolean) {
  publicar({ sincronizando });
}

// ---------- Cambios ----------

export async function guardarVentaPendiente(venta: VentaPendiente) {
  await operar(ALMACEN, 'readwrite', (a) => a.put(venta));
  // Son ventas cobradas: se pide que el navegador no borre este almacenamiento por falta de
  // espacio o inactividad (Safari borra IndexedDB de sitios sin uso tras unos dias)
  navigator.storage?.persist?.().catch(() => undefined);
  await recargarPendientes();
}

export async function quitarVentasPendientes(ids: string[]) {
  if (ids.length === 0) return;
  await operar(ALMACEN, 'readwrite', (a) => {
    ids.forEach((id) => a.delete(id));
  });
  await recargarPendientes();
}

export async function marcarErrores(errores: Map<string, string>) {
  if (errores.size === 0) return;
  // Se lee y escribe en la misma transaccion: si otra sincronizacion ya la quito, no se revive
  await operar(ALMACEN, 'readwrite', (a) => {
    errores.forEach((mensaje, id) => {
      const lectura = a.get(id);
      lectura.onsuccess = () => {
        if (lectura.result) a.put({ ...lectura.result, error: mensaje });
      };
    });
  });
  await recargarPendientes();
}
