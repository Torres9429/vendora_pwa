import type { ConflictoStock, Parametro, RegistroAuditoria } from '../types';
import { http } from './http';

export const parametrosApi = {
  todos: () => http.get<Parametro[]>('/parametros/all'),
  actualizar: (clave: string, valor: string) => http.put<Parametro>('/parametros/update', { clave, valor }),
};

export const auditoriaApi = {
  // Ultimos 200 registros
  recientes: () => http.get<RegistroAuditoria[]>('/auditoria/all'),
};

export const conflictosApi = {
  pendientes: () => http.get<ConflictoStock[]>('/ventas/conflictos'),
  resolver: (id: number, notaResolucion: string) => http.put<ConflictoStock>('/ventas/conflictos/resolver', { id, notaResolucion }),
};
