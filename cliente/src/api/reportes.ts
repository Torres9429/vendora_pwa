import type { ComisionMarca, Dashboard, ProductoVendido, ResumenMarca, VentaDia } from '../types';
import { http } from './http';

// Fechas yyyy-mm-dd; si no se mandan, el backend usa del dia 1 del mes a hoy
const rango = (inicio: string, fin: string) => `inicio=${inicio}&fin=${fin}`;

export const reportesApi = {
  dashboard: () => http.get<Dashboard>('/reportes/dashboard'),
  ventasPorDia: (inicio: string, fin: string) => http.get<VentaDia[]>(`/reportes/ventas-por-dia?${rango(inicio, fin)}`),
  ventasPorMarca: (inicio: string, fin: string) => http.get<ResumenMarca[]>(`/reportes/ventas-por-marca?${rango(inicio, fin)}`),
  productosMasVendidos: (inicio: string, fin: string, limite = 10) =>
    http.get<ProductoVendido[]>(`/reportes/productos-mas-vendidos?${rango(inicio, fin)}&limite=${limite}`),
  comisiones: (inicio: string, fin: string) => http.get<ComisionMarca[]>(`/reportes/comisiones?${rango(inicio, fin)}`),
};
