import type { MovimientoCaja, ResumenCaja, SesionCaja, TipoMovimientoCaja } from '../types';
import { conRespaldo } from '../offline/datosLocales';
import { http } from './http';

export const cajaApi = {
  // Cajero: su caja abierta (404 si no tiene)
  // Se guarda la caja abierta: sin conexion se sigue cobrando en ella
  actual: () => conRespaldo('cajaActual', () => http.get<ResumenCaja>('/caja/actual'), true),
  misSesiones: () => conRespaldo('misSesiones', () => http.get<SesionCaja[]>('/caja/mis-sesiones'), true),
  abrir: (terminal: string, montoInicial: number) => http.post<SesionCaja>('/caja/abrir', { terminal, montoInicial }),
  movimiento: (tipo: TipoMovimientoCaja, monto: number, motivo: string) =>
    http.post<MovimientoCaja>('/caja/movimiento', { tipo, monto, motivo }),
  cerrar: (montoContado: number, observaciones: string) =>
    http.post<ResumenCaja>('/caja/cerrar', { montoContado, observaciones }),
  // Administracion
  sesiones: () => http.get<SesionCaja[]>('/caja/sesiones'),
  resumen: (id: number) => http.get<ResumenCaja>(`/caja/sesiones/${id}`),
};
