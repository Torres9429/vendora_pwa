import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '../api/auth';
import { ApiError, alExpirarSesion, tokenStorage } from '../api/http';
import { modulosPermitidos } from '../config/modules';
import { guardarSesionParaSW, olvidarDatosDeUsuario, usuarioLocal } from '../offline/datosLocales';
import type { ModuleId, SesionUsuario } from '../types';

export type TipoToast = 'exito' | 'error' | 'aviso';

interface Toast {
  mensaje: string;
  tipo: TipoToast;
}

interface VendoraContextValue {
  usuario: SesionUsuario | null;
  // true mientras se revisa si hay un token guardado al abrir la app
  cargandoSesion: boolean;
  nombreTienda: string;
  // Parametros generales (clave -> valor), p. ej. datos del ticket
  parametros: Record<string, string>;
  // Vuelve a leer los parametros (despues de editarlos en Configuracion)
  recargarParametros: () => Promise<void>;
  login: (correo: string, contrasena: string) => Promise<void>;
  logout: (mensaje?: string) => void;
  tienePermiso: (...permisos: string[]) => boolean;
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;
  toast: Toast | null;
  mostrarToast: (mensaje: string, tipo?: TipoToast) => void;
}

const VendoraContext = createContext<VendoraContextValue | null>(null);

export function VendoraProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<SesionUsuario | null>(null);
  // Solo hay algo que revisar si quedo un token guardado
  const [cargandoSesion, setCargandoSesion] = useState(() => !!tokenStorage.get());
  const [parametros, setParametros] = useState<Record<string, string>>({});
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const mostrarToast = useCallback((mensaje: string, tipo: TipoToast = 'exito') => {
    setToast({ mensaje, tipo });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const recargarParametros = useCallback(async () => {
    try {
      const { result } = await authApi.parametros();
      setParametros(Object.fromEntries(result.map((p) => [p.clave, p.valor])));
    } catch {
      // El nombre de la tienda es decorativo; si falla se queda "Vendora"
    }
  }, []);

  const iniciarSesion = useCallback(
    async (sesion: SesionUsuario) => {
      usuarioLocal(sesion.id);
      // El service worker la necesita para sincronizar ventas en segundo plano
      const token = tokenStorage.get();
      if (token) guardarSesionParaSW(token, sesion.id);
      setUsuario(sesion);
      // Primer modulo al que tiene acceso (el cajero entra directo a Caja)
      setActiveModule(modulosPermitidos(sesion.permisos)[0]?.id ?? 'dashboard');
      await recargarParametros();
    },
    [recargarParametros],
  );

  const usuarioId = usuario?.id;
  const logout = useCallback(
    (mensaje?: string) => {
      tokenStorage.clear();
      // Las consultas guardadas para usar sin conexion son del usuario que sale
      if ('caches' in window) caches.delete('vendora-api').catch(() => undefined);
      if (usuarioId !== undefined) olvidarDatosDeUsuario(usuarioId);
      usuarioLocal(null);
      setUsuario(null);
      if (mensaje) mostrarToast(mensaje, 'aviso');
    },
    [mostrarToast, usuarioId],
  );

  // Si el backend responde 401 con token (expirado o usuario desactivado) se cierra la sesion
  useEffect(() => {
    alExpirarSesion(() => logout('Tu sesion expiro, vuelve a iniciar sesion'));
  }, [logout]);

  // Al abrir la app recupera la sesion guardada
  useEffect(() => {
    if (!tokenStorage.get()) return;
    authApi
      .perfil()
      .then(({ result }) => iniciarSesion(result))
      // Sin conexion (y sin copia guardada) se conserva el token para reintentar despues
      .catch((err) => {
        if (!(err instanceof ApiError && err.status === 0)) tokenStorage.clear();
      })
      .finally(() => setCargandoSesion(false));
  }, [iniciarSesion]);

  const login = useCallback(
    async (correo: string, contrasena: string) => {
      const { result, text } = await authApi.login(correo, contrasena);
      if (result.token) tokenStorage.set(result.token);
      await iniciarSesion(result);
      mostrarToast(text);
    },
    [iniciarSesion, mostrarToast],
  );

  const tienePermiso = useCallback(
    (...permisos: string[]) => !!usuario && permisos.some((p) => usuario.permisos.includes(p)),
    [usuario],
  );

  const nombreTienda = parametros.TIENDA_NOMBRE || 'Vendora';

  const value = useMemo(
    () => ({
      usuario,
      cargandoSesion,
      nombreTienda,
      parametros,
      recargarParametros,
      login,
      logout,
      tienePermiso,
      activeModule,
      setActiveModule,
      toast,
      mostrarToast,
    }),
    [usuario, cargandoSesion, nombreTienda, parametros, recargarParametros, login, logout, tienePermiso, activeModule, toast, mostrarToast],
  );

  return <VendoraContext.Provider value={value}>{children}</VendoraContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useVendora(): VendoraContextValue {
  const ctx = useContext(VendoraContext);
  if (!ctx) throw new Error('useVendora debe usarse dentro de VendoraProvider');
  return ctx;
}
