import type { Rol, Usuario, UsuarioForm } from '../types';
import { http } from './http';

export const usuariosApi = {
  todos: () => http.get<Usuario[]>('/usuarios/all'),
  registrar: (usuario: UsuarioForm) => http.post<Usuario>('/usuarios/save', usuario),
  actualizar: (usuario: UsuarioForm) => http.put<Usuario>('/usuarios/update', usuario),
  // El backend alterna activo/inactivo
  cambiarEstado: (id: number) => http.put<Usuario>('/usuarios/status', { id }),
  roles: () => http.get<Rol[]>('/roles/all'),
};

// Comentario de prueba webhook