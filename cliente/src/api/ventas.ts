import type { NuevaVenta, Producto, ResultadoSincronizacion, Venta } from '../types';
import { http } from './http';

export const ventasApi = {
  todas: () => http.get<Venta[]>('/ventas/all'),
  misVentas: () => http.get<Venta[]>('/ventas/mis-ventas'),
  porId: (id: number) => http.get<Venta>(`/ventas/${id}`),
  registrar: (venta: NuevaVenta) => http.post<Venta>('/ventas/save', venta),
  // Ventas cobradas sin conexion (maximo 200 por peticion)
  sincronizar: (ventas: NuevaVenta[]) => http.post<ResultadoSincronizacion[]>('/ventas/sincronizar', ventas),
  cancelar: (id: number, motivoCancelacion: string) => http.put<Venta>('/ventas/cancelar', { id, motivoCancelacion }),
};

export const productosApi = {
  activos: () => http.get<Producto[]>('/productos/all/enable'),
};
