import type { ApiMessage } from '../types';

// En desarrollo Vite redirige /api al backend; en produccion Nginx comparte dominio
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';
const TOKEN_KEY = 'vendora.token';

// Error con el mensaje del backend y, si es de validacion, el mapa { campo: mensaje } en result
export class ApiError extends Error {
  status: number;
  result: unknown;

  constructor(status: number, message: string, result: unknown) {
    super(message);
    this.status = status;
    this.result = result;
  }

  // Errores por campo cuando el backend responde 400 de validacion
  get camposInvalidos(): Record<string, string> {
    return this.result && typeof this.result === 'object' ? (this.result as Record<string, string>) : {};
  }
}

// Sin red, o el proxy no alcanza al backend (Nginx responde 502/503/504)
export function esSinServidor(err: unknown): boolean {
  return err instanceof ApiError && [0, 502, 503, 504].includes(err.status);
}

let onSesionExpirada: (() => void) | null = null;

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// El contexto de sesion se registra aqui para cerrar sesion cuando el token deja de servir
export function alExpirarSesion(handler: () => void) {
  onSesionExpirada = handler;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<ApiMessage<T>> {
  const token = tokenStorage.get();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'No hay conexion con el servidor', null);
  }

  const data = (await response.json().catch(() => null)) as ApiMessage<T> | null;
  if (!response.ok) {
    if (response.status === 401 && token) {
      onSesionExpirada?.();
    }
    throw new ApiError(response.status, data?.text ?? `Error ${response.status}`, data?.result ?? null);
  }
  return data as ApiMessage<T>;
}

export const http = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
};
