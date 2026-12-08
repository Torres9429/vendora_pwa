import type { NuevaVenta, Producto, ResultadoSincronizacion, Venta } from '../types';
import { conRespaldo } from '../offline/datosLocales';
import { http } from './http';

export const ventasApi = {
  todas: () => http.get<Venta[]>('/ventas/all'),
  misVentas: () => conRespaldo('misVentas', () => http.get<Venta[]>('/ventas/mis-ventas'), true),
  porId: (id: number) => http.get<Venta>(`/ventas/${id}`),
  registrar: (venta: NuevaVenta) => http.post<Venta>('/ventas/save', venta),
  // Ventas cobradas sin conexion (maximo 200 por peticion)
  sincronizar: (ventas: NuevaVenta[]) => http.post<ResultadoSincronizacion[]>('/ventas/sincronizar', ventas),
  cancelar: (id: number, motivoCancelacion: string) => http.put<Venta>('/ventas/cancelar', { id, motivoCancelacion }),
};

export const productosApi = {
  // Catalogo del POS: se guarda para poder vender sin conexion
  activos: () => conRespaldo('productos', () => http.get<Producto[]>('/productos/all/enable')),
};
