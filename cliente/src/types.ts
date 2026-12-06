// Respuesta estandar del backend (clase Message)
export type TipoRespuesta = 'SUCCESS' | 'ERROR' | 'WARNING';

export interface ApiMessage<T> {
  result: T;
  text: string;
  type: TipoRespuesta;
}

export type RolNombre = 'SUPER_ADMIN' | 'ADMIN' | 'CASHIER';

// Login y perfil (/auth/login, /auth/perfil)
export interface SesionUsuario {
  token: string | null;
  tipo: string | null;
  expiraEn: number | null;
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  rol: RolNombre;
  permisos: string[];
}

export interface Parametro {
  clave: string;
  valor: string;
  descripcion: string | null;
}

export type ModuleId =
  | 'dashboard'
  | 'usuarios'
  | 'roles'
  | 'marcas'
  | 'categorias'
  | 'productos'
  | 'inventario'
  | 'ventas'
  | 'caja'
  | 'liquidaciones'
  | 'reportes'
  | 'configuracion'
  | 'auditoria';
