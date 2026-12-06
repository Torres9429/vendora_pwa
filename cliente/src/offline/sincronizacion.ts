import { esSinServidor } from '../api/http';
import { ventasApi } from '../api/ventas';
import type { NuevaVenta } from '../types';
import { marcarErrores, marcarSincronizando, quitarVentasPendientes, recargarPendientes } from './ventasPendientes';
import type { VentaPendiente } from './ventasPendientes';

// El backend acepta maximo 200 ventas por peticion
const LOTE = 200;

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
}

const aDto = (v: VentaPendiente): NuevaVenta => ({
  idOperacion: v.idOperacion,
  metodoPago: v.metodoPago,
  montoRecibido: v.montoRecibido,
  fechaCliente: v.fechaCliente,
  sesionCajaId: v.sesionCajaId,
  detalles: v.detalles,
});

let enCurso: Promise<ResumenSincronizacion> | null = null;

// Envia las ventas pendientes del usuario. Si ya hay una sincronizacion en curso, espera esa.
// Reenviar una venta no la duplica: el backend la reconoce por su idOperacion.
export function sincronizarVentas(usuarioId: number): Promise<ResumenSincronizacion> {
  enCurso ??= ejecutar(usuarioId).finally(() => {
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
