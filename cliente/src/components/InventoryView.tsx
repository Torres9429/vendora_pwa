import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { catalogoProductosApi, inventarioApi } from '../api/catalogos';
import { useVendora } from '../context/VendoraContext';
import { useEnvio } from '../hooks/useEnvio';
import type { MovimientoInventario, Producto, TipoMovimientoInventario } from '../types';
import { downloadCSV, formatFecha } from '../utils/format';
import { Campo, PieFormulario, botonFila } from './CatalogViews';
import { Modal, botonSecundario, inputClass } from './Modal';

type TipoManual = 'ENTRADA' | 'SALIDA' | 'AJUSTE';

const TIPO_ETIQUETA: Record<TipoMovimientoInventario, string> = {
  ENTRADA: 'Entrada',
  SALIDA: 'Salida',
  AJUSTE: 'Ajuste',
  VENTA: 'Venta',
  CANCELACION_VENTA: 'Cancelación de venta',
};

const TIPO_CLASE: Record<TipoMovimientoInventario, string> = {
  ENTRADA: 'bg-success-container text-on-success-container',
  CANCELACION_VENTA: 'bg-success-container text-on-success-container',
  SALIDA: 'bg-error-container text-on-error-container',
  VENTA: 'bg-tertiary-container text-on-tertiary-container',
  AJUSTE: 'bg-warning-container text-on-warning-container',
};

export function InventoryView() {
  const { tienePermiso, mostrarToast } = useVendora();
  const gestionar = tienePermiso('INVENTARIO_GESTIONAR');
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [movimientos, setMovimientos] = useState<MovimientoInventario[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<'todos' | 'bajo' | 'agotados'>('todos');
  const [movimiento, setMovimiento] = useState<{ producto: Producto; tipo: TipoManual } | null>(null);
  const [historial, setHistorial] = useState<Producto | null>(null);

  const cargar = useCallback(
    () =>
      Promise.all([catalogoProductosApi.todos(), inventarioApi.movimientos()])
        .then(([prod, movs]) => {
          // Los inactivos no pueden recibir movimientos
          setProductos(prod.result.filter((p) => p.estado));
          setMovimientos(movs.result);
        })
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setProductos([]);
        }),
    [mostrarToast],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const lista = productos ?? [];
  const bajos = lista.filter((p) => p.stock > 0 && p.stock <= p.stockMinimo);
  const agotados = lista.filter((p) => p.stock === 0);
  const unidades = lista.reduce((s, p) => s + p.stock, 0);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (productos ?? []).filter(
      (p) =>
        (filtro === 'todos' || (filtro === 'agotados' ? p.stock === 0 : p.stock > 0 && p.stock <= p.stockMinimo)) &&
        (!q || p.nombre.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.marca.nombre.toLowerCase().includes(q)),
    );
  }, [productos, busqueda, filtro]);

  const exportar = () =>
    downloadCSV(
      `vendora_inventario_${new Date().toISOString().slice(0, 10)}.csv`,
      ['SKU', 'Producto', 'Marca', 'Categoría', 'Stock actual', 'Stock mínimo', 'Precio MXN'],
      lista.map((p) => [p.sku, p.nombre, p.marca.nombre, p.categoria.nombre, p.stock, p.stockMinimo, p.precio.toFixed(2)]),
    );

  const filtroBoton = (id: typeof filtro, texto: string, activo: string) => (
    <button type="button" onClick={() => setFiltro(id)} aria-pressed={filtro === id}
      className={`px-3 py-1.5 rounded text-label-sm font-label cursor-pointer whitespace-nowrap ${
        filtro === id ? activo : 'text-on-surface-variant hover:text-on-surface'}`}>
      {texto}
    </button>
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Inventario</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Control de existencias en piso, alertas de stock mínimo y ajustes de entrada/salida.
          </p>
        </div>
        <button type="button" onClick={exportar} disabled={lista.length === 0} className={botonSecundario}>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
          <span>Exportar inventario</span>
        </button>
      </div>

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <Kpi etiqueta="SKUs activos" valor={lista.length} />
        <Kpi etiqueta="Unidades en piso" valor={unidades} />
        <Kpi etiqueta="Stock bajo" valor={bajos.length} clase={bajos.length ? 'text-warning' : undefined} />
        <Kpi etiqueta="Agotados" valor={agotados.length} clase={agotados.length ? 'text-error' : undefined} />
      </section>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative flex-1 min-w-[220px]">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true">search</span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar en inventario"
            placeholder="Buscar SKU, producto o marca..." className={`${inputClass} w-full pl-9`} />
        </div>
        <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-md border border-outline-variant">
          {filtroBoton('todos', `Todos (${lista.length})`, 'bg-surface-container-lowest text-on-surface border border-outline-variant')}
          {filtroBoton('bajo', `Stock bajo (${bajos.length})`, 'bg-warning-container text-on-warning-container border border-warning')}
          {filtroBoton('agotados', `Agotados (${agotados.length})`, 'bg-error-container text-on-error-container border border-error')}
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {productos === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando inventario…</p>
        ) : filtrados.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">
            {lista.length === 0 ? 'No hay productos activos. Dalos de alta en Productos.' : 'No hay productos que coincidan.'}
          </p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Producto</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Marca</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Stock actual</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Mínimo</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Estado</th>
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Movimientos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtrados.map((p) => {
                const estado = p.stock === 0 ? 'Agotado' : p.stock <= p.stockMinimo ? 'Stock bajo' : 'Disponible';
                return (
                  <tr key={p.id} className="hover:bg-surface-container-low/50">
                    <td className="px-gutter-lg py-3">
                      <p className="font-body text-body-md text-on-surface font-medium">{p.nombre}</p>
                      <p className="font-mono text-body-sm text-on-surface-variant">{p.sku}</p>
                    </td>
                    <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface">{p.marca.nombre}</td>
                    <td className="px-gutter-md py-3 text-right font-mono text-mono-lg tabular-nums">{p.stock}</td>
                    <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums text-on-surface-variant">{p.stockMinimo}</td>
                    <td className="px-gutter-md py-3">
                      <span className={`inline-flex px-2.5 py-1 rounded-full font-label text-label-sm ${
                        p.stock === 0 ? 'bg-error-container text-on-error-container'
                          : p.stock <= p.stockMinimo ? 'bg-warning-container text-on-warning-container'
                            : 'bg-success-container text-on-success-container'}`}>
                        {estado}
                      </span>
                    </td>
                    <td className="px-gutter-lg py-3 text-right whitespace-nowrap">
                      {gestionar && (
                        <>
                          <button type="button" onClick={() => setMovimiento({ producto: p, tipo: 'ENTRADA' })} className={`${botonFila} mr-2`}>
                            Entrada
                          </button>
                          <button type="button" onClick={() => setMovimiento({ producto: p, tipo: 'SALIDA' })} className={`${botonFila} mr-2`}>
                            Salida
                          </button>
                          <button type="button" onClick={() => setMovimiento({ producto: p, tipo: 'AJUSTE' })} className={`${botonFila} mr-2`}>
                            Ajuste
                          </button>
                        </>
                      )}
                      <button type="button" onClick={() => setHistorial(p)} aria-label={`Historial de ${p.nombre}`} className={botonFila}>
                        <span className="material-symbols-outlined text-[16px] align-middle" aria-hidden="true">history</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-on-surface">Últimos movimientos</h2>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{movimientos.length} registros</span>
        </div>
        <TablaMovimientos movimientos={movimientos.slice(0, 50)} mostrarProducto />
      </div>

      {movimiento && (
        <ModalMovimiento producto={movimiento.producto} tipoInicial={movimiento.tipo} onCerrar={() => setMovimiento(null)}
          onGuardado={() => { setMovimiento(null); cargar(); }} />
      )}
      {historial && <ModalHistorial producto={historial} onCerrar={() => setHistorial(null)} />}
    </div>
  );
}

function Kpi({ etiqueta, valor, clase = 'text-on-surface' }: { etiqueta: string; valor: number; clase?: string }) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
      <p className="font-label text-label-md text-on-surface-variant">{etiqueta}</p>
      <p className={`font-headline text-headline-md tabular-nums mt-2 ${clase}`}>{valor}</p>
    </div>
  );
}

function TablaMovimientos({ movimientos, mostrarProducto = false }: { movimientos: MovimientoInventario[]; mostrarProducto?: boolean }) {
  if (movimientos.length === 0) {
    return <p className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface-variant">Sin movimientos registrados.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-outline-variant bg-surface-container-low">
            <th className="px-gutter-lg py-2 font-label text-label-md text-on-surface-variant">Fecha</th>
            {mostrarProducto && <th className="px-gutter-md py-2 font-label text-label-md text-on-surface-variant">Producto</th>}
            <th className="px-gutter-md py-2 font-label text-label-md text-on-surface-variant">Tipo</th>
            <th className="px-gutter-md py-2 font-label text-label-md text-on-surface-variant text-right">Cantidad</th>
            <th className="px-gutter-md py-2 font-label text-label-md text-on-surface-variant text-right">Stock resultante</th>
            <th className="px-gutter-lg py-2 font-label text-label-md text-on-surface-variant">Motivo / Usuario</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {movimientos.map((m) => (
            <tr key={m.id}>
              <td className="px-gutter-lg py-2 font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">{formatFecha(m.fecha)}</td>
              {mostrarProducto && (
                <td className="px-gutter-md py-2 font-body text-body-sm text-on-surface">
                  {m.producto.nombre} <span className="font-mono text-on-surface-variant">{m.producto.sku}</span>
                </td>
              )}
              <td className="px-gutter-md py-2">
                <span className={`inline-flex px-2 py-0.5 rounded-full font-label text-label-sm ${TIPO_CLASE[m.tipo]}`}>{TIPO_ETIQUETA[m.tipo]}</span>
              </td>
              <td className={`px-gutter-md py-2 text-right font-mono text-mono-md tabular-nums ${m.cantidad < 0 ? 'text-error' : 'text-success'}`}>
                {m.cantidad > 0 ? '+' : ''}{m.cantidad}
              </td>
              <td className="px-gutter-md py-2 text-right font-mono text-mono-md tabular-nums">{m.stockResultante}</td>
              <td className="px-gutter-lg py-2 font-body text-body-sm text-on-surface-variant">
                {m.motivo || (m.referenciaTipo ? `${m.referenciaTipo} #${m.referenciaId}` : '—')}
                {m.usuario && <span className="block">{m.usuario.nombre} {m.usuario.apellidos}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ModalMovimiento({ producto, tipoInicial, onCerrar, onGuardado }: {
  producto: Producto; tipoInicial: TipoManual; onCerrar: () => void; onGuardado: () => void;
}) {
  const [tipo, setTipo] = useState<TipoManual>(tipoInicial);
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const { errores, error, enviando, enviar } = useEnvio(onGuardado);

  const valor = Number(cantidad);
  const resultante = cantidad === '' ? null : tipo === 'ENTRADA' ? producto.stock + valor : tipo === 'SALIDA' ? producto.stock - valor : valor;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    enviar(() => inventarioApi.registrar({ productoId: producto.id, tipo, cantidad: valor, motivo: motivo.trim() }));
  };

  const opciones: { id: TipoManual; texto: string }[] = [
    { id: 'ENTRADA', texto: 'Entrada' },
    { id: 'SALIDA', texto: 'Salida' },
    { id: 'AJUSTE', texto: 'Ajuste (conteo)' },
  ];

  return (
    <Modal titulo="Movimiento de inventario" subtitulo={`${producto.nombre} · ${producto.sku} · Stock actual ${producto.stock}`} onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2">
          {opciones.map((o) => (
            <button key={o.id} type="button" onClick={() => setTipo(o.id)} aria-pressed={tipo === o.id}
              className={`min-h-[42px] rounded border font-label text-label-md cursor-pointer ${
                tipo === o.id ? 'bg-primary text-on-primary border-primary' : 'bg-surface border-outline-variant'}`}>
              {o.texto}
            </button>
          ))}
        </div>
        <Campo id="inv-cantidad" etiqueta={tipo === 'AJUSTE' ? 'Stock físico contado' : 'Cantidad de piezas'} error={errores.cantidad}
          ayuda={resultante !== null ? `Stock después del movimiento: ${resultante}` : undefined}>
          <input id="inv-cantidad" type="number" min={0} step="1" value={cantidad} autoFocus onChange={(e) => setCantidad(e.target.value)}
            className={`${inputClass} font-mono`} />
        </Campo>
        <Campo id="inv-motivo" etiqueta={tipo === 'ENTRADA' ? 'Motivo (opcional)' : 'Motivo'} error={errores.motivo}>
          <input id="inv-motivo" value={motivo} maxLength={255} onChange={(e) => setMotivo(e.target.value)}
            placeholder={tipo === 'ENTRADA' ? 'Ej. Recepción de mercancía' : tipo === 'SALIDA' ? 'Ej. Devolución a la marca' : 'Ej. Conteo físico mensual'}
            className={inputClass} />
        </Campo>
        <PieFormulario onCerrar={onCerrar} enviando={enviando} error={error} texto="Registrar movimiento" />
      </form>
    </Modal>
  );
}

function ModalHistorial({ producto, onCerrar }: { producto: Producto; onCerrar: () => void }) {
  const [movs, setMovs] = useState<MovimientoInventario[] | null>(null);
  useEffect(() => {
    inventarioApi.porProducto(producto.id).then(({ result }) => setMovs(result)).catch(() => setMovs([]));
  }, [producto.id]);

  return (
    <Modal titulo="Kardex del producto" subtitulo={`${producto.nombre} · ${producto.sku} · Stock ${producto.stock}`} onCerrar={onCerrar} ancho="max-w-4xl">
      {movs === null ? (
        <p className="p-6 font-body text-body-md text-on-surface-variant">Cargando…</p>
      ) : (
        <TablaMovimientos movimientos={movs} />
      )}
    </Modal>
  );
}
