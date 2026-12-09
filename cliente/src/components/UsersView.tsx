import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../api/http';
import { usuariosApi } from '../api/usuarios';
import { ROL_ETIQUETA } from '../config/modules';
import { useVendora } from '../context/VendoraContext';
import type { Rol, RolNombre, Usuario } from '../types';
import { formatFecha, iniciales } from '../utils/format';
import { Modal, botonPrimario, inputClass } from './Modal';

export function UsersView() {
  const { usuario: sesion, mostrarToast } = useVendora();
  const [usuarios, setUsuarios] = useState<Usuario[] | null>(null);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<RolNombre | 'TODOS'>('TODOS');
  // null = cerrado, 'nuevo' = alta, Usuario = edicion
  const [editando, setEditando] = useState<Usuario | 'nuevo' | null>(null);

  const cargar = useCallback(
    () =>
      usuariosApi
        .todos()
        .then(({ result }) => setUsuarios(result))
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setUsuarios([]);
        }),
    [mostrarToast],
  );

  useEffect(() => {
    cargar();
    usuariosApi.roles().then(({ result }) => setRoles(result)).catch(() => setRoles([]));
  }, [cargar]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (usuarios ?? []).filter(
      (u) =>
        (filtroRol === 'TODOS' || u.rol.nombre === filtroRol) &&
        (!q || `${u.nombre} ${u.apellidos}`.toLowerCase().includes(q) || u.correo.toLowerCase().includes(q)),
    );
  }, [usuarios, busqueda, filtroRol]);

  const cambiarEstado = async (u: Usuario) => {
    try {
      const { text } = await usuariosApi.cambiarEstado(u.id);
      mostrarToast(text);
      cargar();
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'No se pudo cambiar el estado', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Usuarios</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Alta de administradores y cajeros, asignación de rol y acceso al sistema.
          </p>
        </div>
        <button type="button" onClick={() => setEditando('nuevo')} className={botonPrimario}>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
          <span>Nuevo usuario</span>
        </button>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative flex-1 min-w-[220px]">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true">
            search
          </span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar usuario"
            placeholder="Buscar por nombre o correo..." className={`${inputClass} w-full pl-9`} />
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-container-low rounded-md border border-outline-variant">
          {(['TODOS', 'SUPER_ADMIN', 'ADMIN', 'CASHIER'] as const).map((r) => (
            <button key={r} type="button" onClick={() => setFiltroRol(r)} aria-pressed={filtroRol === r}
              className={`px-3 py-1.5 rounded text-label-sm font-label cursor-pointer whitespace-nowrap ${
                filtroRol === r
                  ? 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                  : 'text-on-surface-variant hover:text-on-surface'}`}>
              {r === 'TODOS' ? 'Todos' : ROL_ETIQUETA[r]}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {usuarios === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando usuarios…</p>
        ) : filtrados.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">No hay usuarios que coincidan.</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Usuario</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Rol asignado</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Último acceso</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Estado</th>
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtrados.map((u) => {
                const esYo = u.id === sesion?.id;
                return (
                  <tr key={u.id} className="hover:bg-surface-container-low/50">
                    <td className="px-gutter-lg py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label text-label-md shrink-0">
                          {iniciales(u.nombre, u.apellidos)}
                        </div>
                        <div>
                          <p className="font-body text-body-md text-on-surface font-medium">
                            {u.nombre} {u.apellidos}{esYo && <span className="text-on-surface-variant font-normal"> (tú)</span>}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant">{u.correo}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-gutter-md py-3 font-body text-body-md text-on-surface">{ROL_ETIQUETA[u.rol.nombre] ?? u.rol.nombre}</td>
                    <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant tabular-nums">
                      {u.ultimoAcceso ? formatFecha(u.ultimoAcceso) : 'Nunca'}
                    </td>
                    <td className="px-gutter-md py-3">
                      <span className={`inline-flex px-2.5 py-1 rounded-full font-label text-label-sm ${
                        u.estado ? 'bg-success-container text-on-success-container' : 'bg-surface-container text-on-surface-variant'}`}>
                        {u.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => setEditando(u)}
                        className="min-h-[36px] px-3 mr-2 rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-sm text-on-surface cursor-pointer">
                        Editar
                      </button>
                      {!esYo && (
                        <button type="button" onClick={() => cambiarEstado(u)}
                          className="min-h-[36px] px-3 rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-sm text-on-surface cursor-pointer">
                          {u.estado ? 'Desactivar' : 'Activar'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {editando && (
        <ModalUsuario usuario={editando === 'nuevo' ? null : editando} roles={roles}
          onCerrar={() => setEditando(null)} onGuardado={() => { setEditando(null); cargar(); }} />
      )}
    </div>
  );
}

function ModalUsuario({ usuario, roles, onCerrar, onGuardado }: {
  usuario: Usuario | null; roles: Rol[]; onCerrar: () => void; onGuardado: () => void;
}) {
  const { mostrarToast } = useVendora();
  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [apellidos, setApellidos] = useState(usuario?.apellidos ?? '');
  const [correo, setCorreo] = useState(usuario?.correo ?? '');
  const [contrasena, setContrasena] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);
  // Por defecto se da de alta como cajero, el caso mas comun
  const [rolId, setRolId] = useState<number | ''>(usuario?.rol.id ?? '');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const rolElegido = rolId === '' ? roles.find((r) => r.nombre === 'CASHIER')?.id ?? '' : rolId;
  const rolActual = roles.find((r) => r.id === rolElegido);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrores({});
    setError('');
    if (rolElegido === '') {
      setError('Selecciona un rol.');
      return;
    }
    setEnviando(true);
    const datos = { nombre: nombre.trim(), apellidos: apellidos.trim(), correo: correo.trim(), contrasena, rolId: rolElegido };
    try {
      const { text } = usuario
        ? await usuariosApi.actualizar({ ...datos, id: usuario.id })
        : await usuariosApi.registrar(datos);
      mostrarToast(text);
      onGuardado();
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrores(err.camposInvalidos);
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setEnviando(false);
    }
  };

  const campo = (id: string, etiqueta: string, valor: string, set: (v: string) => void, tipo = 'text', extra = '') => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`usr-${id}`} className="font-label text-label-md text-on-surface">{etiqueta}</label>
      <input id={`usr-${id}`} type={tipo} value={valor} onChange={(e) => set(e.target.value)} className={`${inputClass} ${extra}`} />
      {errores[id] && <p className="font-body text-body-sm text-error">{errores[id]}</p>}
    </div>
  );

  return (
    <Modal titulo={usuario ? 'Editar usuario' : 'Registrar nuevo usuario'} subtitulo={usuario?.correo} onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {campo('nombre', 'Nombre', nombre, setNombre)}
          {campo('apellidos', 'Apellidos', apellidos, setApellidos)}
        </div>
        {campo('correo', 'Correo', correo, setCorreo, 'email')}

        <div className="flex flex-col gap-1">
          <label htmlFor="usr-contrasena" className="font-label text-label-md text-on-surface">
            {usuario ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}
          </label>
          <div className="relative">
            <input id="usr-contrasena" type={verContrasena ? 'text' : 'password'} value={contrasena} autoComplete="new-password"
              onChange={(e) => setContrasena(e.target.value)} className={`${inputClass} w-full pr-11`} />
            <button type="button" onClick={() => setVerContrasena((v) => !v)}
              aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded hover:bg-surface-container-low cursor-pointer">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                {verContrasena ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            {usuario ? 'Déjala vacía para conservar la actual. ' : 'Compártela con el usuario. '}
            De 8 a 64 caracteres, con al menos una letra y un número.
          </p>
          {errores.contrasena && <p className="font-body text-body-sm text-error">{errores.contrasena}</p>}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="usr-rol" className="font-label text-label-md text-on-surface">Rol</label>
          <select id="usr-rol" value={rolElegido} onChange={(e) => setRolId(Number(e.target.value))} className={inputClass}>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{ROL_ETIQUETA[r.nombre] ?? r.nombre}</option>
            ))}
          </select>
          {rolActual && (
            <p className="font-body text-body-sm text-on-surface-variant">
              {rolActual.descripcion} · {rolActual.permisos.length} permiso(s)
            </p>
          )}
        </div>

        {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onCerrar}
            className="min-h-[42px] px-4 rounded border border-outline-variant font-label text-label-md cursor-pointer">
            Cancelar
          </button>
          <button type="submit" disabled={enviando}
            className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md cursor-pointer disabled:opacity-40">
            {enviando ? 'Guardando…' : usuario ? 'Guardar cambios' : 'Registrar usuario'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
