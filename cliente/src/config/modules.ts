import type { ModuleId, RolNombre } from '../types';

export interface NavItem {
  id: ModuleId;
  label: string;
  icon: string; // nombre de Material Symbols
  // Basta con tener uno de estos permisos (los mismos que valida el backend)
  permisos: string[];
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard general', icon: 'dashboard', permisos: ['REPORTES_VER'] },
  { id: 'caja', label: 'Caja', icon: 'point_of_sale', permisos: ['CAJA_OPERAR', 'CAJA_VER_TODAS'] },
  { id: 'ventas', label: 'Ventas', icon: 'receipt_long', permisos: ['VENTAS_CREAR', 'VENTAS_VER_PROPIAS', 'VENTAS_VER_TODAS'] },
  { id: 'productos', label: 'Productos', icon: 'inventory_2', permisos: ['PRODUCTOS_VER', 'PRODUCTOS_GESTIONAR'] },
  { id: 'marcas', label: 'Marcas', icon: 'loyalty', permisos: ['MARCAS_GESTIONAR'] },
  { id: 'categorias', label: 'Categorías', icon: 'category', permisos: ['CATEGORIAS_GESTIONAR'] },
  { id: 'inventario', label: 'Inventario', icon: 'warehouse', permisos: ['INVENTARIO_VER', 'INVENTARIO_GESTIONAR'] },
  { id: 'conflictos', label: 'Conflictos offline', icon: 'sync_problem', permisos: ['CONFLICTOS_RESOLVER'] },
  { id: 'liquidaciones', label: 'Liquidaciones', icon: 'account_balance_wallet', permisos: ['LIQUIDACIONES_VER', 'LIQUIDACIONES_GESTIONAR'] },
  { id: 'reportes', label: 'Reportes', icon: 'bar_chart', permisos: ['REPORTES_VER', 'COMISIONES_VER'] },
  { id: 'usuarios', label: 'Usuarios', icon: 'group', permisos: ['USUARIOS_GESTIONAR'] },
  { id: 'roles', label: 'Roles y permisos', icon: 'admin_panel_settings', permisos: ['USUARIOS_GESTIONAR'] },
  { id: 'configuracion', label: 'Configuración', icon: 'settings', permisos: ['PARAMETROS_GESTIONAR'] },
  { id: 'auditoria', label: 'Auditoría', icon: 'history_edu', permisos: ['AUDITORIA_VER'] },
];

export const ROL_ETIQUETA: Record<RolNombre, string> = {
  SUPER_ADMIN: 'Super administrador',
  ADMIN: 'Administrador',
  CASHIER: 'Cajero',
};

export function modulosPermitidos(permisos: string[]): NavItem[] {
  return NAV_ITEMS.filter((item) => item.permisos.some((p) => permisos.includes(p)));
}
