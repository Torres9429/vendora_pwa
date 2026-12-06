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
  | 'conflictos'
  | 'reportes'
  | 'configuracion'
  | 'auditoria';

// ---------- Catalogo ----------
export interface MarcaResumen {
  id: number;
  nombre: string;
  porcentajeComision?: number;
}

export interface Producto {
  id: number;
  sku: string;
  codigoBarras: string | null;
  nombre: string;
  descripcion: string | null;
  precio: number;
  stock: number;
  stockMinimo: number;
  imagenUrl: string | null;
  estado: boolean;
  marca: MarcaResumen;
  categoria: { id: number; nombre: string };
}

// ---------- Caja ----------
export interface UsuarioResumen {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
}

export type EstadoSesionCaja = 'ABIERTA' | 'CERRADA';
export type TipoMovimientoCaja = 'INGRESO' | 'EGRESO';

export interface SesionCaja {
  id: number;
  terminal: string;
  fechaApertura: string;
  montoInicial: number;
  fechaCierre: string | null;
  montoEsperado: number | null;
  montoContado: number | null;
  diferencia: number | null;
  observaciones: string | null;
  estado: EstadoSesionCaja;
  usuario: UsuarioResumen;
}

export interface MovimientoCaja {
  id: number;
  tipo: TipoMovimientoCaja;
  monto: number;
  motivo: string;
  fecha: string;
  usuario: UsuarioResumen;
}

export interface ResumenCaja {
  sesion: SesionCaja;
  movimientos: MovimientoCaja[];
  numeroVentas: number;
  ventasEfectivo: number;
  ventasTarjeta: number;
  ventasTransferencia: number;
  totalIngresos: number;
  totalEgresos: number;
  efectivoEsperado: number;
}

// ---------- Ventas ----------
export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA';
export type EstadoVenta = 'COMPLETADA' | 'CANCELADA';

export interface DetalleVenta {
  id: number;
  producto: { id: number; sku: string; codigoBarras: string | null; nombre: string };
  marca: { id: number; nombre: string };
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  importe: number;
  porcentajeComision: number;
  montoComision: number;
  montoMarca: number;
}

export interface Venta {
  id: number;
  idOperacion: string;
  folio: string;
  sesionCaja: { id: number; terminal: string };
  usuario: UsuarioResumen;
  total: number;
  comisionTotal: number;
  metodoPago: MetodoPago;
  montoRecibido: number | null;
  cambio: number | null;
  estado: EstadoVenta;
  origen: 'EN_LINEA' | 'SIN_CONEXION';
  fechaCliente: string | null;
  fechaCreacion: string;
  motivoCancelacion: string | null;
  fechaCancelacion: string | null;
  detalles: DetalleVenta[];
}

export interface NuevaVenta {
  idOperacion: string;
  metodoPago: MetodoPago;
  montoRecibido?: number;
  // Solo ventas cobradas sin conexion
  fechaCliente?: string;
  sesionCajaId?: number;
  detalles: { productoId: number; cantidad: number }[];
}

// Respuesta de POST /ventas/sincronizar, una por venta enviada
export interface ResultadoSincronizacion {
  idOperacion: string | null;
  estado: 'REGISTRADA' | 'DUPLICADA' | 'CONFLICTO' | 'ERROR';
  ventaId: number | null;
  folio: string | null;
  mensaje: string;
}

// ---------- Usuarios ----------
export interface Permiso {
  id: number;
  clave: string;
  descripcion: string;
}

export interface Rol {
  id: number;
  nombre: RolNombre;
  descripcion: string;
  permisos: Permiso[];
}

export interface Usuario {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  estado: boolean;
  rol: Rol;
  ultimoAcceso: string | null;
  fechaCreacion: string;
}

export interface UsuarioForm {
  id?: number;
  nombre: string;
  apellidos: string;
  correo: string;
  // Vacia al editar = no se cambia
  contrasena: string;
  rolId: number;
}

// ---------- Catalogos e inventario ----------
export interface Marca {
  id: number;
  nombre: string;
  descripcion: string | null;
  contacto: string | null;
  correo: string | null;
  telefono: string | null;
  porcentajeComision: number;
  estado: boolean;
}

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

export interface ProductoForm {
  id?: number;
  sku: string;
  codigoBarras: string;
  nombre: string;
  descripcion: string;
  precio: number;
  stockMinimo: number;
  imagenUrl: string;
  marcaId: number;
  categoriaId: number;
}

export type TipoMovimientoInventario = 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'VENTA' | 'CANCELACION_VENTA';

export interface MovimientoInventario {
  id: number;
  producto: { id: number; sku: string; nombre: string };
  tipo: TipoMovimientoInventario;
  cantidad: number;
  stockResultante: number;
  motivo: string | null;
  referenciaTipo: string | null;
  referenciaId: number | null;
  usuario: { id: number; nombre: string; apellidos: string } | null;
  fecha: string;
}

// ---------- Liquidaciones ----------
export interface ResumenMarca {
  marcaId: number;
  marca: string;
  lineas: number;
  unidades: number;
  importe: number;
  comision: number;
  montoMarca: number;
}

export type EstadoLiquidacion = 'PENDIENTE' | 'PAGADA' | 'CANCELADA';

export interface Liquidacion {
  id: number;
  marca: Marca;
  fechaInicio: string;
  fechaFin: string;
  montoBruto: number;
  montoComision: number;
  montoNeto: number;
  estado: EstadoLiquidacion;
  fechaPago: string | null;
  referenciaPago: string | null;
  creadoPor: { id: number; nombre: string; apellidos: string } | null;
  fechaCreacion: string;
  detalles: { id: number; detalleVenta: DetalleVenta }[];
}

// ---------- Reportes ----------
export interface TotalesVenta {
  ventas: number;
  total: number;
  comision: number;
}

export interface Dashboard {
  hoy: TotalesVenta;
  mes: TotalesVenta;
  productosStockBajo: number;
  cajasAbiertas: number;
  conflictosPendientes: number;
  liquidacionesPorPagar: number;
  montoPorLiquidar: number;
}

export interface VentaDia {
  fecha: string;
  ventas: number;
  total: number;
  comision: number;
}

export interface ProductoVendido {
  productoId: number;
  producto: string;
  marca: string;
  unidades: number;
  importe: number;
}

export interface ComisionMarca {
  marcaId: number;
  marca: string;
  importe: number;
  comision: number;
  montoMarca: number;
  pagadoAMarca: number;
  pendienteAMarca: number;
}

// ---------- Administracion ----------
export interface RegistroAuditoria {
  id: number;
  usuario: { id: number; nombre: string; apellidos: string; correo: string } | null;
  accion: string;
  entidad: string | null;
  entidadId: number | null;
  detalle: string | null;
  ip: string | null;
  fecha: string;
}

export interface ConflictoStock {
  id: number;
  detalleVenta: { id: number; nombreProducto: string; cantidad: number; importe: number } | null;
  producto: { id: number; sku: string; nombre: string; stock: number };
  cantidadSolicitada: number;
  stockDisponible: number;
  estado: 'PENDIENTE' | 'RESUELTO';
  notaResolucion: string | null;
  fechaCreacion: string;
}
