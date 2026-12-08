import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { parametrosApi } from '../api/administracion';
import { useVendora } from '../context/VendoraContext';
import type { Parametro } from '../types';
import { formatMXN } from '../utils/format';
import { botonPrimario, inputClass } from './Modal';

// El backend los regresa por clave; se muestran en el orden en que se leen en el ticket
const ORDEN = ['TIENDA_NOMBRE', 'TIENDA_DIRECCION', 'TIENDA_TELEFONO', 'TICKET_MENSAJE'];
const posicion = (clave: string) => (ORDEN.includes(clave) ? ORDEN.indexOf(clave) : ORDEN.length);
const ordenar = (lista: Parametro[]) => [...lista].sort((a, b) => posicion(a.clave) - posicion(b.clave) || a.clave.localeCompare(b.clave));

export function ConfigView() {
  const { mostrarToast, recargarParametros } = useVendora();
  const [parametros, setParametros] = useState<Parametro[] | null>(null);
  const [valores, setValores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    parametrosApi
      .todos()
      .then(({ result }) => {
        setParametros(ordenar(result));
        setValores(Object.fromEntries(result.map((p) => [p.clave, p.valor ?? ''])));
      })
      .catch((err: Error) => {
        mostrarToast(err.message, 'error');
        setParametros([]);
      });
  }, [mostrarToast]);

  const cambiados = (parametros ?? []).filter((p) => (p.valor ?? '') !== (valores[p.clave] ?? ''));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cambiados.length === 0) return;
    setGuardando(true);
    try {
      // El backend actualiza un parametro por peticion
      for (const p of cambiados) {
        await parametrosApi.actualizar(p.clave, valores[p.clave].trim());
      }
      const { result } = await parametrosApi.todos();
      setParametros(ordenar(result));
      setValores(Object.fromEntries(result.map((p) => [p.clave, p.valor ?? ''])));
      await recargarParametros();
      mostrarToast(`${cambiados.length} parámetro(s) actualizado(s)`);
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'No se pudo guardar', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const v = (clave: string) => valores[clave] ?? '';

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Configuración</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Datos de la tienda que aparecen en el encabezado y en los tickets de venta.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form onSubmit={handleSubmit}
          className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">Parámetros generales</h2>
          {parametros === null ? (
            <p className="font-body text-body-md text-on-surface-variant">Cargando…</p>
          ) : (
            parametros.map((p) => (
              <div key={p.clave} className="flex flex-col gap-1">
                <label htmlFor={`param-${p.clave}`} className="font-label text-label-md text-on-surface">
                  {p.descripcion || p.clave}
                </label>
                <input id={`param-${p.clave}`} value={v(p.clave)} maxLength={255}
                  onChange={(e) => setValores((prev) => ({ ...prev, [p.clave]: e.target.value }))} className={inputClass} />
                <p className="font-mono text-body-sm text-on-surface-variant">{p.clave}</p>
              </div>
            ))
          )}
          <div className="flex items-center justify-end gap-gutter-sm pt-2 border-t border-outline-variant">
            {cambiados.length > 0 && (
              <span className="font-body text-body-sm text-on-surface-variant">{cambiados.length} cambio(s) sin guardar</span>
            )}
            <button type="submit" disabled={guardando || cambiados.length === 0} className={botonPrimario}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">save</span>
              <span>{guardando ? 'Guardando…' : 'Guardar cambios'}</span>
            </button>
          </div>
        </form>

        {/* Vista previa del ticket con los valores capturados */}
        <aside className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">Vista previa del ticket</h2>
          <div className="mx-auto w-full max-w-[300px] border border-dashed border-outline rounded p-4 font-body text-body-sm text-on-surface flex flex-col gap-2 bg-surface">
            <div className="text-center">
              <p className="font-headline text-headline-sm">{v('TIENDA_NOMBRE') || 'Vendora'}</p>
              {v('TIENDA_DIRECCION') && <p className="text-on-surface-variant">{v('TIENDA_DIRECCION')}</p>}
              {v('TIENDA_TELEFONO') && <p className="text-on-surface-variant">Tel. {v('TIENDA_TELEFONO')}</p>}
              <p className="font-mono mt-1">V00000123 · {new Date().toLocaleDateString('es-MX')}</p>
            </div>
            <div className="border-t border-dashed border-outline pt-2 flex justify-between font-mono">
              <span>1 × Producto de ejemplo</span><span>{formatMXN(450)}</span>
            </div>
            <div className="flex justify-between font-mono font-semibold"><span>TOTAL</span><span>{formatMXN(450)}</span></div>
            {v('TICKET_MENSAJE') && <p className="text-center text-on-surface-variant pt-2 border-t border-dashed border-outline">{v('TICKET_MENSAJE')}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
