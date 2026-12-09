import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { cajaApi } from '../api/caja';
import { productosApi } from '../api/ventas';
import { useVendora } from '../context/VendoraContext';
import { escucharServiceWorker, solicitarSincronizacion } from '../offline/sincronizacion';
import type { ResumenSincronizacion } from '../offline/sincronizacion';
import { obtenerEstadoPendientes, suscribirPendientes } from '../offline/ventasPendientes';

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

// Sincroniza las ventas pendientes solo al iniciar y al recuperar la conexion (desde la pagina).
// Si la app esta cerrada, lo hace el service worker con Background Sync y avisa por postMessage.
// Se usa una sola vez (en el Shell); devuelve tambien la sincronizacion manual.
export function useSincronizacionAutomatica() {
  const { usuario, tienePermiso, mostrarToast } = useVendora();
  const { ventas, sincronizando } = useVentasPendientes();
  const activo = !!usuario && tienePermiso('VENTAS_CREAR');

  const avisar = useCallback(
    (resumen: ResumenSincronizacion, manual: boolean) => {
      if (resumen.sinConexion) {
        if (manual) mostrarToast('Sin conexión con el servidor; se enviarán al volver la conexión', 'aviso');
        return;
      }
      // Los reintentos automaticos solo avisan si algo cambio, para no repetir el mismo aviso
      if (!manual && resumen.registradas === 0 && !resumen.enSegundoPlano) return;
      const mensaje = mensajeResumen(resumen);
      if (mensaje) mostrarToast(mensaje.texto, mensaje.tipo);
    },
    [mostrarToast],
  );

  const sincronizar = useCallback(
    (manual = false) => {
      if (!usuario) return Promise.resolve();
      return solicitarSincronizacion(usuario.id).then((resumen) => {
        if (resumen) avisar(resumen, manual);
      });
    },
    [usuario, avisar],
  );

  // Resultado de la sincronizacion en segundo plano del service worker
  useEffect(() => escucharServiceWorker((resumen) => avisar(resumen, false)), [avisar]);

  useEffect(() => {
    if (!activo) return;
    // Al iniciar (o al volver a entrar): quedaron pendientes de antes
    if (navigator.onLine) sincronizar();
    // Al recuperar internet
    const alConectar = () => sincronizar();
    window.addEventListener('online', alConectar);
    // iOS/Safari congela la app instalada en segundo plano y puede perderse el evento 'online':
    // al volver a abrirla cuenta como iniciar
    const alVolver = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) sincronizar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      window.removeEventListener('online', alConectar);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [activo, sincronizar]);

  return { ventas, sincronizando, sincronizar: () => sincronizar(true), activo };
}

// Descarga en segundo plano lo necesario para vender sin conexion (catalogo y caja abierta):
// al iniciar sesion y cada vez que vuelve la conexion, sin esperar a que se abra el POS
export function usePrecargaSinConexion() {
  const { usuario, tienePermiso } = useVendora();
  const activo = !!usuario && tienePermiso('VENTAS_CREAR');

  useEffect(() => {
    if (!activo) return;
    const precargar = () => {
      productosApi.activos().catch(() => undefined);
      cajaApi.actual().catch(() => undefined);
    };
    if (navigator.onLine) precargar();
    window.addEventListener('online', precargar);
    return () => window.removeEventListener('online', precargar);
  }, [activo]);
}
