import type { DetalleVenta, Liquidacion, ResumenMarca } from '../types';
import { http } from './http';

export const liquidacionesApi = {
  todas: () => http.get<Liquidacion[]>('/liquidaciones/all'),
  porId: (id: number) => http.get<Liquidacion>(`/liquidaciones/${id}`),
  // Resumen por marca de lo vendido que aun no se liquida
  pendientes: () => http.get<ResumenMarca[]>('/liquidaciones/pendientes'),
  pendientesMarca: (marcaId: number, inicio: string, fin: string) =>
    http.get<DetalleVenta[]>(`/liquidaciones/pendientes/marca/${marcaId}?inicio=${inicio}&fin=${fin}`),
  generar: (marcaId: number, fechaInicio: string, fechaFin: string) =>
    http.post<Liquidacion>('/liquidaciones/save', { marcaId, fechaInicio, fechaFin }),
  pagar: (id: number, referenciaPago: string) => http.put<Liquidacion>('/liquidaciones/pagar', { id, referenciaPago }),
  cancelar: (id: number) => http.put<Liquidacion>('/liquidaciones/cancelar', { id }),
};
