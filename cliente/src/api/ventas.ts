import type { NuevaVenta, Producto, Venta } from '../types';
import { http } from './http';

export const ventasApi = {
  todas: () => http.get<Venta[]>('/ventas/all'),
  misVentas: () => http.get<Venta[]>('/ventas/mis-ventas'),
  porId: (id: number) => http.get<Venta>(`/ventas/${id}`),
  registrar: (venta: NuevaVenta) => http.post<Venta>('/ventas/save', venta),
  cancelar: (id: number, motivoCancelacion: string) => http.put<Venta>('/ventas/cancelar', { id, motivoCancelacion }),
};

export const productosApi = {
  activos: () => http.get<Producto[]>('/productos/all/enable'),
};
