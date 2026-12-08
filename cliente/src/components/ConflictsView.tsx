import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { conflictosApi } from '../api/administracion';
import { inventarioApi } from '../api/catalogos';
import { useVendora } from '../context/VendoraContext';
import type { ConflictoStock } from '../types';
import { formatFecha } from '../utils/format';
import { Campo, PieFormulario } from './CatalogViews';
import { Modal, inputClass } from './Modal';

// Una venta hecha sin conexion se acepta aunque el stock ya no alcance: el inventario
// queda negativo y se registra el conflicto para que el administrador lo revise.
export function ConflictsView() {
  const { mostrarToast } = useVendora();
  const [conflictos, setConflictos] = useState<ConflictoStock[] | null>(null);
  const [resolviendo, setResolviendo] = useState<ConflictoStock | null>(null);

  const cargar = useCallback(
    () =>
      conflictosApi
        .pendientes()
        .then(({ result }) => setConflictos(result))
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setConflictos([]);
        }),
    [mostrarToast],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Conflictos de ventas sin conexión</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Ventas hechas sin internet que, al sincronizarse, vendieron más piezas de las que había en el sistema.
          La venta se respeta; aquí se corrige el inventario.
        </p>
      </div>

      <div className="rounded-md border border-outline-variant bg-surface-container-low p-gutter-md font-body text-body-sm text-on-surface flex gap-3">
        <span className="material-symbols-outlined text-[20px] text-secondary shrink-0" aria-hidden="true">info</span>
        <p>
          Para resolver: cuenta físicamente las piezas del producto, captura el conteo (se registra un ajuste de inventario) y
          describe qué pasó. Si el inventario ya se ajustó por otro lado, deja el conteo vacío y solo agrega la nota.
        </p>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {conflictos === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando conflictos…</p>
        ) : conflictos.length === 0 ? (
          <div className="px-gutter-lg py-gutter-lg flex items-center gap-3">
            <span className="material-symbols-outlined text-[24px] text-success" aria-hidden="true">task_alt</span>
            <p className="font-body text-body-md text-on-surface">No hay conflictos pendientes. El inventario coincide con las ventas sincronizadas.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Producto</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Detectado</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Vendidas</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Había</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Faltante</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Stock actual</th>
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {conflictos.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container-low/40">
                  <td className="px-gutter-lg py-3">
                    <p className="font-body text-body-md text-on-surface font-medium">{c.producto.nombre}</p>
                    <p className="font-mono text-body-sm text-on-surface-variant">{c.producto.sku}</p>
                  </td>
                  <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant tabular-nums">{formatFecha(c.fechaCreacion)}</td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums">{c.cantidadSolicitada}</td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums">{c.stockDisponible}</td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md font-semibold tabular-nums text-error">
                    {c.cantidadSolicitada - c.stockDisponible}
                  </td>
                  <td className={`px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums ${c.producto.stock < 0 ? 'text-error' : ''}`}>
                    {c.producto.stock}
                  </td>
                  <td className="px-gutter-lg py-3 text-right">
                    <button type="button" onClick={() => setResolviendo(c)}
                      className="min-h-[34px] px-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm cursor-pointer whitespace-nowrap">
                      Resolver
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {resolviendo && (
        <ModalResolver conflicto={resolviendo} onCerrar={() => setResolviendo(null)}
          onResuelto={() => { setResolviendo(null); cargar(); }} />
      )}
    </div>
  );
}

function ModalResolver({ conflicto: c, onCerrar, onResuelto }: {
  conflicto: ConflictoStock; onCerrar: () => void; onResuelto: () => void;
}) {
  const { tienePermiso, mostrarToast } = useVendora();
  const puedeAjustar = tienePermiso('INVENTARIO_GESTIONAR');
  const [conteo, setConteo] = useState('');
  const [nota, setNota] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nota.trim()) {
      setError('Describe qué pasó y cómo se corrigió.');
      return;
    }
    setError('');
    setEnviando(true);
    try {
      // Solo se ajusta si el conteo es distinto al stock del sistema
      if (puedeAjustar && conteo !== '' && Number(conteo) !== c.producto.stock) {
        await inventarioApi.registrar({
          productoId: c.producto.id, tipo: 'AJUSTE', cantidad: Number(conteo), motivo: `Conflicto offline #${c.id}: ${nota.trim()}`.slice(0, 255),
        });
      }
      const { text } = await conflictosApi.resolver(c.id, nota.trim());
      mostrarToast(text);
      onResuelto();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo resolver');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo="Resolver conflicto" subtitulo={`${c.producto.nombre} · ${c.producto.sku}`} onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2 border border-outline-variant rounded p-3 bg-surface-container-low font-body text-body-sm">
          <div><p className="text-on-surface-variant">Se vendieron</p><p className="font-mono text-mono-md">{c.cantidadSolicitada}</p></div>
          <div><p className="text-on-surface-variant">Había</p><p className="font-mono text-mono-md">{c.stockDisponible}</p></div>
          <div><p className="text-on-surface-variant">Stock en sistema</p><p className={`font-mono text-mono-md ${c.producto.stock < 0 ? 'text-error' : ''}`}>{c.producto.stock}</p></div>
        </div>
        {puedeAjustar && (
          <Campo id="conf-conteo" etiqueta="Conteo físico (opcional)"
            ayuda={conteo !== '' && Number(conteo) !== c.producto.stock
              ? `Se registrará un ajuste de ${c.producto.stock} a ${conteo} piezas.`
              : 'Piezas que hay realmente en tienda. Vacío = no ajustar inventario.'}>
            <input id="conf-conteo" type="number" min={0} step="1" value={conteo} autoFocus
              onChange={(e) => setConteo(e.target.value)} className={`${inputClass} font-mono`} />
          </Campo>
        )}
        <Campo id="conf-nota" etiqueta="Nota de resolución">
          <textarea id="conf-nota" rows={3} maxLength={255} value={nota} onChange={(e) => setNota(e.target.value)}
            placeholder="Ej. Se encontraron 2 piezas en bodega; se ajustó el inventario tras conteo." className={`${inputClass} py-2`} />
        </Campo>
        <PieFormulario onCerrar={onCerrar} enviando={enviando} error={error} texto="Marcar como resuelto" />
      </form>
    </Modal>
  );
}
