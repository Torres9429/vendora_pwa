import type { Categoria, Marca, MovimientoInventario, Producto, ProductoForm } from '../types';
import { http } from './http';

// Los /status del backend alternan activo/inactivo
export const marcasApi = {
  todas: () => http.get<Marca[]>('/marcas/all'),
  registrar: (marca: Omit<Marca, 'id' | 'estado'>) => http.post<Marca>('/marcas/save', marca),
  actualizar: (marca: Omit<Marca, 'estado'>) => http.put<Marca>('/marcas/update', marca),
  cambiarEstado: (id: number) => http.put<Marca>('/marcas/status', { id }),
};

export const categoriasApi = {
  todas: () => http.get<Categoria[]>('/categorias/all'),
  registrar: (categoria: Omit<Categoria, 'id' | 'estado'>) => http.post<Categoria>('/categorias/save', categoria),
  actualizar: (categoria: Omit<Categoria, 'estado'>) => http.put<Categoria>('/categorias/update', categoria),
  cambiarEstado: (id: number) => http.put<Categoria>('/categorias/status', { id }),
};

export const catalogoProductosApi = {
  todos: () => http.get<Producto[]>('/productos/all'),
  registrar: (producto: ProductoForm) => http.post<Producto>('/productos/save', producto),
  actualizar: (producto: ProductoForm) => http.put<Producto>('/productos/update', producto),
  cambiarEstado: (id: number) => http.put<Producto>('/productos/status', { id }),
};

export const inventarioApi = {
  movimientos: () => http.get<MovimientoInventario[]>('/inventario/movimientos'),
  stockBajo: () => http.get<Producto[]>('/inventario/stock-bajo'),
  porProducto: (productoId: number) => http.get<MovimientoInventario[]>(`/inventario/movimientos/producto/${productoId}`),
  registrar: (mov: { productoId: number; tipo: 'ENTRADA' | 'SALIDA' | 'AJUSTE'; cantidad: number; motivo: string }) =>
    http.post<MovimientoInventario>('/inventario/movimiento', mov),
};
