import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useVendora } from '../context/VendoraContext';
import { sincronizarVentas } from '../offline/sincronizacion';
import type { ResumenSincronizacion } from '../offline/sincronizacion';
import { obtenerEstadoPendientes, suscribirPendientes } from '../offline/ventasPendientes';

// Cada cuanto se reintenta mientras haya ventas pendientes
const INTERVALO_MS = 30_000;

// Ventas sin conexion del usuario en sesion
export function useVentasPendientes() {
  const { usuario } = useVendora();
  const estado = useSyncExternalStore(suscribirPendientes, obtenerEstadoPendientes);
  const ventas = useMemo(() => estado.ventas.filter((v) => v.usuarioId === usuario?.id), [estado.ventas, usuario?.id]);
  return { ventas, sincronizando: estado.sincronizando };
}

function mensajeResumen(r: ResumenSincronizacion): { texto: string; tipo: 'exito' | 'aviso' | 'error' } | null {
  if (r.fallo) return { texto: `No se pudieron sincronizar las ventas: ${r.fallo}`, tipo: 'error' };
  const partes: string[] = [];
  if (r.registradas > 0) partes.push(`${r.registradas} venta(s) sin conexión sincronizada(s)`);
  if (r.conflictos > 0) partes.push(`${r.conflictos} con faltante de stock en revisión`);
  if (r.rechazadas > 0) partes.push(`${r.rechazadas} rechazada(s), revisa Ventas`);
  if (partes.length === 0) return null;
  return { texto: partes.join('; '), tipo: r.rechazadas > 0 || r.conflictos > 0 ? 'aviso' : 'exito' };
}

// Envia las ventas pendientes al recuperar la conexion, al abrir la app y cada 30 s.
// Se usa una sola vez (en el Shell); devuelve tambien la sincronizacion manual.
export function useSincronizacionAutomatica() {
  const { usuario, tienePermiso, mostrarToast } = useVendora();
  const { ventas, sincronizando } = useVentasPendientes();
  const activo = !!usuario && tienePermiso('VENTAS_CREAR');
  const hayPendientes = ventas.length > 0;

  const sincronizar = useCallback(
    (manual = false) => {
      if (!usuario) return Promise.resolve();
      return sincronizarVentas(usuario.id).then((resumen) => {
        if (resumen.sinConexion) {
          if (manual) mostrarToast('Sin conexión con el servidor; se enviarán al volver la conexión', 'aviso');
          return;
        }
        // Los reintentos automaticos solo avisan si algo se registro, para no repetir el mismo aviso
        if (!manual && resumen.registradas === 0) return;
        const mensaje = mensajeResumen(resumen);
        if (mensaje) mostrarToast(mensaje.texto, mensaje.tipo);
      });
    },
    [usuario, mostrarToast],
  );

  useEffect(() => {
    if (!activo || !hayPendientes) return;
    if (navigator.onLine) sincronizar();
    const alConectar = () => sincronizar();
    window.addEventListener('online', alConectar);
    const id = window.setInterval(() => {
      if (navigator.onLine) sincronizar();
    }, INTERVALO_MS);
    return () => {
      window.removeEventListener('online', alConectar);
      window.clearInterval(id);
    };
  }, [activo, hayPendientes, sincronizar]);

  return { ventas, sincronizando, sincronizar: () => sincronizar(true), activo };
}
