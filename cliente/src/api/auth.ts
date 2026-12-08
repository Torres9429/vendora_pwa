import type { Parametro, SesionUsuario } from '../types';
import { conRespaldo } from '../offline/datosLocales';
import { http } from './http';

export interface RegistroInicial {
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
}

export const authApi = {
  login: (correo: string, contrasena: string) => http.post<SesionUsuario>('/auth/login', { correo, contrasena }),
  // Sin conexion la sesion se recupera con el ultimo perfil guardado
  perfil: () => conRespaldo('perfil', () => http.get<SesionUsuario>('/auth/perfil')),
  estado: () => http.get<{ registroInicialPendiente: boolean }>('/auth/estado'),
  registroInicial: (datos: RegistroInicial) => http.post<unknown>('/auth/registro-inicial', datos),
  parametros: () => conRespaldo('parametros', () => http.get<Parametro[]>('/parametros/all')),
};
