import { useEffect, useMemo, useState } from 'react';
import { usuariosApi } from '../api/usuarios';
import { ROL_ETIQUETA } from '../config/modules';
import { useVendora } from '../context/VendoraContext';
import type { Permiso, Rol, Usuario } from '../types';

// Area de cada permiso segun el prefijo de su clave
const AREAS: Record<string, string> = {
  USUARIOS: 'Administración', ROLES: 'Administración', PARAMETROS: 'Administración', AUDITORIA: 'Administración',
  MARCAS: 'Catálogos', CATEGORIAS: 'Catálogos', PRODUCTOS: 'Catálogos',
  INVENTARIO: 'Inventario',
  VENTAS: 'Ventas y caja', CAJA: 'Ventas y caja', CONFLICTOS: 'Ventas y caja',
  LIQUIDACIONES: 'Finanzas', COMISIONES: 'Finanzas', REPORTES: 'Finanzas',
};
const ORDEN_AREAS = ['Ventas y caja', 'Catálogos', 'Inventario', 'Finanzas', 'Administración', 'Otros'];

export function RolesView() {
  const { mostrarToast } = useVendora();
  const [roles, setRoles] = useState<Rol[] | null>(null);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);

  useEffect(() => {
    usuariosApi.roles().then(({ result }) => setRoles(result)).catch((err: Error) => {
      mostrarToast(err.message, 'error');
      setRoles([]);
    });
    usuariosApi.todos().then(({ result }) => setUsuarios(result)).catch(() => setUsuarios([]));
  }, [mostrarToast]);

  // Todos los permisos existentes agrupados por area
  const grupos = useMemo(() => {
    const todos = new Map<string, Permiso>();
    (roles ?? []).forEach((r) => r.permisos.forEach((p) => todos.set(p.clave, p)));
    const porArea = new Map<string, Permiso[]>();
    [...todos.values()].sort((a, b) => a.clave.localeCompare(b.clave)).forEach((p) => {
      const area = AREAS[p.clave.split('_')[0]] ?? 'Otros';
      porArea.set(area, [...(porArea.get(area) ?? []), p]);
    });
    return ORDEN_AREAS.filter((a) => porArea.has(a)).map((a) => [a, porArea.get(a)!] as const);
  }, [roles]);

  const lista = roles ?? [];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Roles y permisos</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Qué puede hacer cada rol. Los permisos los define el sistema; a cada usuario se le asigna un rol en Usuarios.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        {lista.map((r) => {
          const activos = usuarios.filter((u) => u.rol.id === r.id && u.estado).length;
          return (
            <article key={r.id} className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-2">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">{ROL_ETIQUETA[r.nombre] ?? r.nombre}</h2>
                <span className="font-mono text-body-sm text-on-surface-variant">{r.nombre}</span>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant">{r.descripcion}</p>
              <p className="font-body text-body-sm text-on-surface tabular-nums mt-auto pt-2 border-t border-outline-variant">
                <span className="font-semibold">{r.permisos.length}</span> permisos · <span className="font-semibold">{activos}</span> usuario(s) activo(s)
              </p>
            </article>
          );
        })}
      </section>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {roles === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando roles…</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Permiso</th>
                {lista.map((r) => (
                  <th key={r.id} className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-center whitespace-nowrap">
                    {ROL_ETIQUETA[r.nombre] ?? r.nombre}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grupos.map(([area, permisos]) => (
                <GrupoPermisos key={area} area={area} permisos={permisos} roles={lista} />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function GrupoPermisos({ area, permisos, roles }: { area: string; permisos: Permiso[]; roles: Rol[] }) {
  return (
    <>
      <tr className="bg-surface-container-low/60 border-y border-outline-variant">
        <th colSpan={roles.length + 1} className="px-gutter-lg py-2 font-label text-label-sm text-secondary uppercase tracking-wide">{area}</th>
      </tr>
      {permisos.map((p) => (
        <tr key={p.clave} className="border-b border-outline-variant hover:bg-surface-container-low/40">
          <td className="px-gutter-lg py-2">
            <p className="font-body text-body-md text-on-surface">{p.descripcion}</p>
            <p className="font-mono text-body-sm text-on-surface-variant">{p.clave}</p>
          </td>
          {roles.map((r) => {
            const tiene = r.permisos.some((rp) => rp.clave === p.clave);
            return (
              <td key={r.id} className="px-gutter-md py-2 text-center">
                {tiene ? (
                  <span className="material-symbols-outlined text-[20px] text-success" aria-label="Sí" role="img">check_circle</span>
                ) : (
                  <span className="text-outline" aria-label="No">—</span>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
