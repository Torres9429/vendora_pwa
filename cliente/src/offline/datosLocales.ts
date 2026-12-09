import { ApiError, esSinServidor } from '../api/http';
import type { ApiMessage } from '../types';
import { ALMACENES, operar } from './bd';

// Ultima respuesta de las consultas que se necesitan sin conexion (catalogo, caja, perfil),
// guardada en IndexedDB por la app. No depende del service worker: tambien funciona en
// desarrollo y si la pestana ya estaba abierta cuando se fue la red.
interface Respaldo<T> {
  clave: string;
  valor: T;
  fecha: string;
}

// Las consultas personales (su caja, sus ventas) se guardan por usuario
let usuarioId: number | null = null;

export function usuarioLocal(id: number | null) {
  usuarioId = id;
}

const llave = (clave: string, porUsuario: boolean) => (porUsuario ? `u${usuarioId ?? 0}.${clave}` : clave);

const leer = <T>(clave: string) =>
  operar(ALMACENES.respaldos, 'readonly', (a) => a.get(clave) as IDBRequest<Respaldo<T> | undefined>).catch(() => undefined);

const guardar = <T>(clave: string, valor: T) =>
  operar(ALMACENES.respaldos, 'readwrite', (a) => a.put({ clave, valor, fecha: new Date().toISOString() } satisfies Respaldo<T>)).catch(() => undefined);

const borrar = (clave: string) => operar(ALMACENES.respaldos, 'readwrite', (a) => a.delete(clave)).catch(() => undefined);

// Network First desde la app: hace la consulta y guarda el resultado; si no hay servidor
// responde con lo ultimo guardado
export async function conRespaldo<T>(clave: string, peticion: () => Promise<ApiMessage<T>>, porUsuario = false): Promise<ApiMessage<T>> {
  const k = llave(clave, porUsuario);
  try {
    const respuesta = await peticion();
    await guardar(k, respuesta.result);
    return respuesta;
  } catch (err) {
    // Ya no existe (p. ej. la caja se cerro): no se debe ofrecer la copia vieja
    if (err instanceof ApiError && err.status === 404) await borrar(k);
    if (esSinServidor(err)) {
      const guardado = await leer<T>(k);
      if (guardado) return { result: guardado.valor, text: 'Datos guardados en este dispositivo', type: 'WARNING' };
    }
    throw err;
  }
}

// ---------- Sesion para el service worker (Background Sync) ----------

// El service worker no puede leer localStorage: el token se le deja en IndexedDB
export const guardarSesionParaSW = (token: string, id: number) =>
  operar(ALMACENES.sesion, 'readwrite', (a) => a.put({ clave: 'actual', token, usuarioId: id })).catch(() => undefined);

// Al cerrar sesion se olvida lo personal y el token; el catalogo se conserva
export async function olvidarDatosDeUsuario(id: number) {
  await operar(ALMACENES.sesion, 'readwrite', (a) => a.delete('actual')).catch(() => undefined);
  await operar(ALMACENES.respaldos, 'readwrite', (a) => {
    const cursor = a.openCursor();
    cursor.onsuccess = () => {
      const c = cursor.result;
      if (!c) return;
      const clave = String(c.key);
      if (clave.startsWith(`u${id}.`) || clave === 'perfil') c.delete();
      c.continue();
    };
  }).catch(() => undefined);
}
