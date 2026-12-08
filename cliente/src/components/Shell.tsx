import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { modulosPermitidos, ROL_ETIQUETA } from '../config/modules';
import { BotonInstalar } from './BotonInstalar';
import { useVendora } from '../context/VendoraContext';
import { useEnLinea } from '../hooks/useEnLinea';
import { usePrecargaSinConexion, useSincronizacionAutomatica } from '../hooks/useVentasPendientes';
import type { ModuleId } from '../types';
import { iniciales } from '../utils/format';

const TOAST_ICONO = { exito: 'check_circle', error: 'error', aviso: 'warning' } as const;

export function Shell({ children }: { children: ReactNode }) {
  const { usuario, nombreTienda, activeModule, setActiveModule, logout, toast } = useVendora();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const enLinea = useEnLinea();
  const ahora = useReloj();
  const pendientes = useSincronizacionAutomatica();
  usePrecargaSinConexion();

  if (!usuario) return null;
  const navItems = modulosPermitidos(usuario.permisos);
  const rol = ROL_ETIQUETA[usuario.rol] ?? usuario.rol;

  // Las ventas sin conexion se quedan en el dispositivo y se envian cuando vuelva a entrar
  const cerrarSesion = () => {
    const n = pendientes.ventas.length;
    if (n > 0 && !window.confirm(`Tienes ${n} venta(s) sin sincronizar. Se enviarán cuando vuelvas a iniciar sesión en este dispositivo. ¿Cerrar sesión?`)) return;
    logout();
  };

  const handleNavClick = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Menu lateral: solo los modulos que permite el rol */}
      <aside className="w-full lg:w-64 shrink-0 bg-primary text-on-primary flex flex-col justify-between lg:min-h-screen border-b lg:border-b-0 lg:border-r border-primary-container">
        <div>
          <div className="px-gutter-lg py-gutter-md lg:p-gutter-lg border-b border-primary-container flex items-center justify-between">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded bg-accent text-on-accent flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">storefront</span>
              </div>
              <div>
                <span className="font-headline text-headline-sm text-on-primary block leading-tight">Vendora</span>
                <span className="font-label text-label-sm text-on-primary opacity-80">{rol}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Abrir menú de navegación"
              className="lg:hidden min-h-[40px] min-w-[40px] rounded bg-primary-container text-on-primary-container flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>

          <nav
            aria-label="Navegación principal"
            className={`${mobileMenuOpen ? 'flex' : 'hidden'} lg:flex p-gutter-sm flex-col gap-gutter-xs`}
          >
            {navItems.map((item) => {
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full text-left flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded font-label text-label-md transition-colors duration-state-change cursor-pointer ${
                    isActive
                      ? 'bg-surface-container-lowest text-on-surface font-semibold'
                      : 'text-on-primary hover:bg-primary-container hover:text-on-primary-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className={`${mobileMenuOpen ? 'block' : 'hidden'} lg:block p-gutter-md border-t border-primary-container`}>
          <button
            type="button"
            onClick={cerrarSesion}
            className="w-full text-left flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded text-on-primary hover:bg-primary-container font-label text-label-md transition-colors duration-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Encabezado: tienda, conexion, fecha y usuario */}
        <header className="bg-surface-container-lowest border-b border-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-surface-container-low border border-outline-variant">
              <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">location_on</span>
              <span className="font-label text-label-md text-on-surface whitespace-nowrap">{nombreTienda}</span>
            </div>
            <span
              role="status"
              className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${
                enLinea ? 'bg-success-container text-on-success-container' : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {enLinea ? 'cloud_done' : 'cloud_off'}
              </span>
              <span className="font-label text-label-sm whitespace-nowrap">{enLinea ? 'En línea' : 'Sin conexión'}</span>
            </span>
            {pendientes.activo && pendientes.ventas.length > 0 && (
              <BotonPendientes total={pendientes.ventas.length} conError={pendientes.ventas.some((v) => v.error)}
                sincronizando={pendientes.sincronizando} onSincronizar={pendientes.sincronizar} />
            )}
            <BotonInstalar />
          </div>

          <div className="flex items-center gap-gutter-md">
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">{ahora}</span>
            <div className="flex items-center gap-gutter-sm pl-gutter-md border-l border-outline-variant">
              <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label text-label-md shrink-0">
                {iniciales(usuario.nombre, usuario.apellidos)}
              </div>
              <div className="hidden sm:block">
                <p className="font-label text-label-md text-on-surface leading-tight">
                  {usuario.nombre} {usuario.apellidos}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">{rol}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="p-gutter-lg flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-md border border-outline flex items-center gap-2.5 shadow-lg"
        >
          <span className="material-symbols-outlined text-[18px] text-accent" aria-hidden="true">
            {TOAST_ICONO[toast.tipo]}
          </span>
          <span className="font-label text-label-md">{toast.mensaje}</span>
        </div>
      )}
    </div>
  );
}

function BotonPendientes({ total, conError, sincronizando, onSincronizar }: {
  total: number; conError: boolean; sincronizando: boolean; onSincronizar: () => void;
}) {
  return (
    <button type="button" onClick={onSincronizar} disabled={sincronizando}
      title="Ventas cobradas sin conexión que aún no llegan al servidor. Clic para enviarlas ahora."
      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border font-label text-label-sm whitespace-nowrap cursor-pointer disabled:cursor-wait ${
        conError ? 'bg-error-container text-on-error-container border-error' : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
      }`}>
      <span className={`material-symbols-outlined text-[16px] ${sincronizando ? 'animate-spin' : ''}`} aria-hidden="true">
        {sincronizando ? 'sync' : 'cloud_upload'}
      </span>
      <span className="tabular-nums">{sincronizando ? 'Sincronizando…' : `${total} venta(s) por sincronizar`}</span>
    </button>
  );
}

// Fecha y hora del encabezado, se actualiza cada minuto
function useReloj(): string {
  const formatear = () =>
    new Date().toLocaleString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const [texto, setTexto] = useState(formatear);
  useEffect(() => {
    const id = window.setInterval(() => setTexto(formatear()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return texto;
}
