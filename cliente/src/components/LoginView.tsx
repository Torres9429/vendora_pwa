import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { authApi } from '../api/auth';
import { ApiError } from '../api/http';
import { useVendora } from '../context/VendoraContext';
import { BotonInstalar } from './BotonInstalar';

type Modo = 'cargando' | 'login' | 'registro';

const inputClass =
  'min-h-[44px] px-3 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:outline-none focus:ring-2 focus:ring-primary';

export function LoginView() {
  const { login, mostrarToast } = useVendora();
  const [modo, setModo] = useState<Modo>('cargando');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ nombre: '', apellidos: '', correo: '', contrasena: '' });

  // Si no hay usuarios todavia, se muestra el registro del primer super administrador
  useEffect(() => {
    authApi
      .estado()
      .then(({ result }) => setModo(result.registroInicialPendiente ? 'registro' : 'login'))
      .catch(() => {
        setModo('login');
        setError('No hay conexion con el servidor');
      });
  }, []);

  const actualizar = (campo: keyof typeof form, valor: string) => setForm((f) => ({ ...f, [campo]: valor }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setErrores({});
    if (!form.correo.trim() || !form.contrasena) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }
    setEnviando(true);
    try {
      if (modo === 'registro') {
        const { text } = await authApi.registroInicial(form);
        mostrarToast(text);
        setModo('login');
        setForm((f) => ({ ...f, contrasena: '' }));
      } else {
        await login(form.correo, form.contrasena);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.status === 400) setErrores(err.camposInvalidos);
      } else {
        setError('Ocurrio un error inesperado');
      }
    } finally {
      setEnviando(false);
    }
  };

  const esRegistro = modo === 'registro';

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-4 p-6">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
        <div className="bg-primary text-on-primary p-6 flex items-center gap-3 border-b border-primary-container">
          <div className="w-10 h-10 rounded bg-accent text-on-accent flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              storefront
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-sm text-on-primary leading-tight">Vendora</h1>
            <p className="font-label text-label-sm text-on-primary-container">Acceso al sistema</p>
          </div>
        </div>

        {modo === 'cargando' ? (
          <p className="p-6 font-body text-body-md text-on-surface-variant">Cargando…</p>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5" noValidate>
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                {esRegistro ? 'Registro inicial' : 'Iniciar sesión'}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant mt-1">
                {esRegistro
                  ? 'Aún no hay usuarios. Crea la cuenta del super administrador.'
                  : 'Ingresa con tu correo y contraseña.'}
              </p>
            </div>

            {esRegistro && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Campo id="reg-nombre" label="Nombre" error={errores.nombre}>
                  <input id="reg-nombre" className={inputClass} value={form.nombre} autoComplete="given-name"
                    onChange={(e) => actualizar('nombre', e.target.value)} />
                </Campo>
                <Campo id="reg-apellidos" label="Apellidos" error={errores.apellidos}>
                  <input id="reg-apellidos" className={inputClass} value={form.apellidos} autoComplete="family-name"
                    onChange={(e) => actualizar('apellidos', e.target.value)} />
                </Campo>
              </div>
            )}

            <Campo id="login-correo" label="Correo" error={errores.correo}>
              <input id="login-correo" type="email" className={inputClass} value={form.correo} autoComplete="username"
                onChange={(e) => actualizar('correo', e.target.value)} />
            </Campo>

            <Campo id="login-contrasena" label="Contraseña" error={errores.contrasena}
              ayuda={esRegistro ? 'Mínimo 8 caracteres, con letras y números.' : undefined}>
              <input id="login-contrasena" type="password" className={inputClass} value={form.contrasena}
                autoComplete={esRegistro ? 'new-password' : 'current-password'}
                onChange={(e) => actualizar('contrasena', e.target.value)} />
            </Campo>

            {error && (
              <p role="alert" className="font-body text-body-sm text-on-error-container bg-error-container rounded px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container disabled:opacity-60 font-label text-label-lg flex items-center justify-center gap-2 transition-colors duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {esRegistro ? 'person_add' : 'login'}
              </span>
              <span>{enviando ? 'Enviando…' : esRegistro ? 'Crear super administrador' : 'Entrar al panel'}</span>
            </button>
          </form>
        )}
      </div>
      <BotonInstalar claro />
    </div>
  );
}

function Campo({ id, label, error, ayuda, children }: {
  id: string; label: string; error?: string; ayuda?: string; children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-md text-on-surface">{label}</label>
      {children}
      {error ? (
        <p className="font-body text-body-sm text-error">{error}</p>
      ) : (
        ayuda && <p className="font-body text-body-sm text-on-surface-variant">{ayuda}</p>
      )}
    </div>
  );
}
