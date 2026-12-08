// Base IndexedDB de Vendora. La usan la app y el service worker (pwa/sw.js repite esta
// misma estructura): si cambias un almacen aqui, sube VERSION en los dos lados.
export const BD_NOMBRE = 'vendora';
const VERSION = 2;

export const ALMACENES = {
  // Outbox: ventas cobradas sin conexion (clave: idOperacion)
  ventasPendientes: 'ventasPendientes',
  // Ultima respuesta de consultas necesarias sin conexion: catalogo, caja, perfil (clave: clave)
  respaldos: 'respaldos',
  // Token y usuario para que el service worker sincronice en segundo plano (clave: clave)
  sesion: 'sesion',
} as const;

type Almacen = (typeof ALMACENES)[keyof typeof ALMACENES];

let conexion: Promise<IDBDatabase> | null = null;

export function abrirBD(): Promise<IDBDatabase> {
  conexion ??= new Promise((resolve, reject) => {
    const peticion = indexedDB.open(BD_NOMBRE, VERSION);
    // Solo corre si la base no existe o si sube VERSION: aqui se crean los almacenes
    peticion.onupgradeneeded = () => {
      const bd = peticion.result;
      if (!bd.objectStoreNames.contains(ALMACENES.ventasPendientes)) bd.createObjectStore(ALMACENES.ventasPendientes, { keyPath: 'idOperacion' });
      if (!bd.objectStoreNames.contains(ALMACENES.respaldos)) bd.createObjectStore(ALMACENES.respaldos, { keyPath: 'clave' });
      if (!bd.objectStoreNames.contains(ALMACENES.sesion)) bd.createObjectStore(ALMACENES.sesion, { keyPath: 'clave' });
    };
    peticion.onsuccess = () => resolve(peticion.result);
    peticion.onerror = () => {
      conexion = null;
      reject(peticion.error);
    };
  });
  return conexion;
}

// Ejecuta una operacion y resuelve cuando la transaccion termina (el dato ya quedo en disco)
export async function operar<T>(
  almacen: Almacen,
  modo: IDBTransactionMode,
  accion: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const bd = await abrirBD();
  return new Promise((resolve, reject) => {
    const tx = bd.transaction(almacen, modo);
    const peticion = accion(tx.objectStore(almacen));
    tx.oncomplete = () => resolve(peticion ? peticion.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
}
