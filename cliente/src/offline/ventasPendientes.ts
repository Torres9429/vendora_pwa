import type { MetodoPago, Venta } from '../types';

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

const BD = 'vendora';
const ALMACEN = 'ventasPendientes';

let bd: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  bd ??= new Promise((resolve, reject) => {
    const peticion = indexedDB.open(BD, 1);
    peticion.onupgradeneeded = () => peticion.result.createObjectStore(ALMACEN, { keyPath: 'idOperacion' });
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => reject(peticion.error);
  });
  return bd;
}

async function operar<T>(modo: IDBTransactionMode, accion: (almacen: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const conexion = await abrir();
  return new Promise((resolve, reject) => {
    const tx = conexion.transaction(ALMACEN, modo);
    const peticion = accion(tx.objectStore(ALMACEN));
    tx.oncomplete = () => resolve(peticion ? peticion.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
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
  const ventas = ((await operar('readonly', (a) => a.getAll())) ?? []) as VentaPendiente[];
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
  await operar('readwrite', (a) => a.put(venta));
  await recargarPendientes();
}

export async function quitarVentasPendientes(ids: string[]) {
  if (ids.length === 0) return;
  await operar('readwrite', (a) => {
    ids.forEach((id) => a.delete(id));
  });
  await recargarPendientes();
}

export async function marcarErrores(errores: Map<string, string>) {
  if (errores.size === 0) return;
  const actuales = estado.ventas.filter((v) => errores.has(v.idOperacion));
  await operar('readwrite', (a) => {
    actuales.forEach((v) => a.put({ ...v, error: errores.get(v.idOperacion) ?? null }));
  });
  await recargarPendientes();
}
