import type { Parametro, SesionUsuario } from '../types';
import { http } from './http';

export interface RegistroInicial {
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
}

export const authApi = {
  login: (correo: string, contrasena: string) => http.post<SesionUsuario>('/auth/login', { correo, contrasena }),
  perfil: () => http.get<SesionUsuario>('/auth/perfil'),
  estado: () => http.get<{ registroInicialPendiente: boolean }>('/auth/estado'),
  registroInicial: (datos: RegistroInicial) => http.post<unknown>('/auth/registro-inicial', datos),
  parametros: () => http.get<Parametro[]>('/parametros/all'),
};
