import { useCallback, useEffect, useMemo, useState } from 'react';
import { auditoriaApi } from '../api/administracion';
import { useVendora } from '../context/VendoraContext';
import type { RegistroAuditoria } from '../types';
import { downloadCSV, fechaLocalISO, formatFecha } from '../utils/format';
import { botonSecundario, inputClass } from './Modal';

const ACCION_ETIQUETA: Record<string, string> = {
  LOGIN: 'Inicio de sesión',
  LOGIN_FALLIDO: 'Intento de acceso fallido',
  REGISTRO_INICIAL: 'Registro inicial',
  USUARIO_CREAR: 'Usuario creado',
  USUARIO_ACTUALIZAR: 'Usuario actualizado',
  USUARIO_ACTIVAR: 'Usuario activado',
  USUARIO_DESACTIVAR: 'Usuario desactivado',
  PARAMETRO_ACTUALIZAR: 'Configuración modificada',
  MARCA_COMISION: 'Comisión de marca cambiada',
  INVENTARIO_ENTRADA: 'Entrada de inventario',
  INVENTARIO_SALIDA: 'Salida de inventario',
  INVENTARIO_AJUSTE: 'Ajuste de inventario',
  CAJA_ABRIR: 'Apertura de caja',
  CAJA_CERRAR: 'Corte de caja',
  VENTA_CANCELAR: 'Venta cancelada',
  CONFLICTO_RESOLVER: 'Conflicto resuelto',
  LIQUIDACION_CREAR: 'Liquidación generada',
  LIQUIDACION_PAGAR: 'Liquidación pagada',
  LIQUIDACION_CANCELAR: 'Liquidación cancelada',
};

// Acciones nuevas que no esten en el mapa se muestran legibles igual
const etiqueta = (accion: string) => ACCION_ETIQUETA[accion] ?? accion.charAt(0) + accion.slice(1).toLowerCase().replace(/_/g, ' ');

function claseAccion(accion: string) {
  if (accion === 'LOGIN_FALLIDO') return 'bg-error-container text-on-error-container';
  if (accion.endsWith('CANCELAR') || accion.endsWith('DESACTIVAR') || accion === 'MARCA_COMISION') {
    return 'bg-warning-container text-on-warning-container';
  }
  if (accion.startsWith('LOGIN')) return 'bg-surface-container text-on-surface-variant';
  return 'bg-tertiary-container text-on-tertiary-container';
}

export function AuditView() {
  const { mostrarToast } = useVendora();
  const [registros, setRegistros] = useState<RegistroAuditoria[] | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [accion, setAccion] = useState('');
  const [usuarioId, setUsuarioId] = useState('');

  const cargar = useCallback(
    () =>
      auditoriaApi
        .recientes()
        .then(({ result }) => setRegistros(result))
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setRegistros([]);
        }),
    [mostrarToast],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const lista = useMemo(() => registros ?? [], [registros]);
  const acciones = useMemo(() => [...new Set(lista.map((r) => r.accion))].sort((a, b) => etiqueta(a).localeCompare(etiqueta(b))), [lista]);
  const usuarios = useMemo(
    () => [...new Map(lista.filter((r) => r.usuario).map((r) => [r.usuario!.id, `${r.usuario!.nombre} ${r.usuario!.apellidos}`])).entries()],
    [lista],
  );

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return lista.filter(
      (r) =>
        (!accion || r.accion === accion) &&
        (!usuarioId || r.usuario?.id === Number(usuarioId)) &&
        (!q || [r.detalle, r.entidad, r.ip, r.usuario?.correo, etiqueta(r.accion)].some((t) => t?.toLowerCase().includes(q))),
    );
  }, [lista, busqueda, accion, usuarioId]);

  const exportar = () =>
    downloadCSV(
      `vendora_auditoria_${fechaLocalISO()}.csv`,
      ['Fecha', 'Usuario', 'Correo', 'Acción', 'Entidad', 'ID', 'Detalle', 'IP'],
      filtrados.map((r) => [
        formatFecha(r.fecha), r.usuario ? `${r.usuario.nombre} ${r.usuario.apellidos}` : '', r.usuario?.correo ?? '',
        r.accion, r.entidad ?? '', r.entidadId ?? '', r.detalle ?? '', r.ip ?? '',
      ]),
    );

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Auditoría</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Bitácora de acciones sensibles: accesos, cambios de usuarios, inventario, caja, cancelaciones y liquidaciones.
          </p>
        </div>
        <div className="flex gap-gutter-sm">
          <button type="button" onClick={() => cargar()} className={botonSecundario}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
            <span>Actualizar</span>
          </button>
          <button type="button" onClick={exportar} disabled={filtrados.length === 0} className={botonSecundario}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Descargar CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true">search</span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar en la bitácora"
            placeholder="Detalle, correo o IP..." className={`${inputClass} w-full pl-9`} />
        </div>
        <select value={accion} onChange={(e) => setAccion(e.target.value)} aria-label="Filtrar por acción" className={inputClass}>
          <option value="">Todas las acciones</option>
          {acciones.map((a) => <option key={a} value={a}>{etiqueta(a)}</option>)}
        </select>
        <select value={usuarioId} onChange={(e) => setUsuarioId(e.target.value)} aria-label="Filtrar por usuario" className={inputClass}>
          <option value="">Todos los usuarios</option>
          {usuarios.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
        </select>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {registros === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando bitácora…</p>
        ) : filtrados.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">No hay registros que coincidan.</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Fecha</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Usuario</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Acción</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Detalle</th>
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtrados.map((r) => (
                <tr key={r.id} className="hover:bg-surface-container-low/40 align-top">
                  <td className="px-gutter-lg py-3 font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">{formatFecha(r.fecha)}</td>
                  <td className="px-gutter-md py-3 font-body text-body-sm">
                    {r.usuario ? (
                      <>
                        <p className="text-on-surface">{r.usuario.nombre} {r.usuario.apellidos}</p>
                        <p className="text-on-surface-variant">{r.usuario.correo}</p>
                      </>
                    ) : <span className="text-on-surface-variant">Sin usuario</span>}
                  </td>
                  <td className="px-gutter-md py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${claseAccion(r.accion)}`}>
                      {etiqueta(r.accion)}
                    </span>
                  </td>
                  <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface">
                    {r.detalle || '—'}
                    {r.entidad && <span className="block text-on-surface-variant">{r.entidad}{r.entidadId !== null && ` #${r.entidadId}`}</span>}
                  </td>
                  <td className="px-gutter-lg py-3 font-mono text-body-sm text-on-surface-variant">{r.ip ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="font-body text-body-sm text-on-surface-variant">Se muestran los últimos 200 registros.</p>
    </div>
  );
}
