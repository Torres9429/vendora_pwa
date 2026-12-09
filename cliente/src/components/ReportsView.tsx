import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { reportesApi } from '../api/reportes';
import { useVendora } from '../context/VendoraContext';
import type { ComisionMarca, ProductoVendido, ResumenMarca, VentaDia } from '../types';
import { downloadCSV, fechaLocalISO, formatMXN } from '../utils/format';
import { BarrasPorDia, BarrasRanking } from './Graficas';
import { inputClass } from './Modal';

type Preset = 'mes' | '7' | '30' | 'mesAnterior' | 'personalizado';

function rangoPreset(preset: Preset): [string, string] {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = hoy.getMonth();
  switch (preset) {
    case '7': return [fechaLocalISO(new Date(y, m, hoy.getDate() - 6)), fechaLocalISO(hoy)];
    case '30': return [fechaLocalISO(new Date(y, m, hoy.getDate() - 29)), fechaLocalISO(hoy)];
    case 'mesAnterior': return [fechaLocalISO(new Date(y, m - 1, 1)), fechaLocalISO(new Date(y, m, 0))];
    default: return [fechaLocalISO(new Date(y, m, 1)), fechaLocalISO(hoy)];
  }
}

interface Datos {
  dias: VentaDia[];
  marcas: ResumenMarca[];
  productos: ProductoVendido[];
  comisiones: ComisionMarca[];
}

export function ReportsView() {
  const { tienePermiso, mostrarToast } = useVendora();
  const verComisiones = tienePermiso('COMISIONES_VER');
  const [preset, setPreset] = useState<Preset>('mes');
  const [[inicio, fin], setRango] = useState<[string, string]>(() => rangoPreset('mes'));
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!inicio || !fin) return;
    Promise.all([
      reportesApi.ventasPorDia(inicio, fin),
      reportesApi.ventasPorMarca(inicio, fin),
      reportesApi.productosMasVendidos(inicio, fin, 10),
      verComisiones ? reportesApi.comisiones(inicio, fin) : Promise.resolve({ result: [] as ComisionMarca[] }),
    ])
      .then(([dias, marcas, productos, comisiones]) => {
        setDatos({ dias: dias.result, marcas: marcas.result, productos: productos.result, comisiones: comisiones.result });
        setError('');
      })
      .catch((err: Error) => {
        setError(err.message);
        mostrarToast(err.message, 'error');
      });
  }, [inicio, fin, verComisiones, mostrarToast]);

  const elegirPreset = (p: Preset) => {
    setPreset(p);
    if (p !== 'personalizado') setRango(rangoPreset(p));
  };

  const dias = datos?.dias ?? [];
  const bruto = dias.reduce((s, d) => s + d.total, 0);
  const comision = dias.reduce((s, d) => s + d.comision, 0);
  const ventas = dias.reduce((s, d) => s + d.ventas, 0);
  const sufijo = `${inicio}_${fin}`;

  const presets: { id: Preset; texto: string }[] = [
    { id: 'mes', texto: 'Este mes' },
    { id: '7', texto: '7 días' },
    { id: '30', texto: '30 días' },
    { id: 'mesAnterior', texto: 'Mes anterior' },
    { id: 'personalizado', texto: 'Personalizado' },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Reportes</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Ventas, comisiones y productos por periodo. Solo cuentan las ventas completadas.
        </p>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-wrap items-center gap-gutter-md">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-container-low rounded-md border border-outline-variant">
          {presets.map((p) => (
            <button key={p.id} type="button" onClick={() => elegirPreset(p.id)} aria-pressed={preset === p.id}
              className={`px-3 py-1.5 rounded text-label-sm font-label cursor-pointer whitespace-nowrap ${
                preset === p.id ? 'bg-surface-container-lowest text-on-surface border border-outline-variant' : 'text-on-surface-variant hover:text-on-surface'}`}>
              {p.texto}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input type="date" aria-label="Desde" value={inicio} max={fin}
            onChange={(e) => { setPreset('personalizado'); setRango([e.target.value, fin]); }} className={inputClass} />
          <span className="text-on-surface-variant">–</span>
          <input type="date" aria-label="Hasta" value={fin} min={inicio} max={fechaLocalISO()}
            onChange={(e) => { setPreset('personalizado'); setRango([inicio, e.target.value]); }} className={inputClass} />
        </div>
      </div>

      {error && <p className="font-body text-body-md text-error">{error}</p>}

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <Kpi etiqueta="Ingreso bruto" valor={formatMXN(bruto)} />
        <Kpi etiqueta="Comisión de la tienda" valor={formatMXN(comision)} clase="text-success"
          detalle={bruto > 0 ? `${((comision / bruto) * 100).toFixed(1)}% de lo vendido` : undefined} />
        <Kpi etiqueta="Ventas" valor={String(ventas)} />
        <Kpi etiqueta="Ticket promedio" valor={formatMXN(ventas ? bruto / ventas : 0)} />
      </section>

      <Panel titulo="Ventas por día" onExportar={dias.length ? () => downloadCSV(`ventas_por_dia_${sufijo}.csv`,
        ['Fecha', 'Ventas', 'Total', 'Comisión'], dias.map((d) => [d.fecha, d.ventas, d.total.toFixed(2), d.comision.toFixed(2)])) : undefined}>
        {datos === null ? <Cargando /> : (
          <BarrasPorDia
            alto={220}
            puntos={dias.map((d) => {
              const [a, m, dd] = d.fecha.split('-').map(Number);
              const fecha = new Date(a, m - 1, dd);
              return {
                etiqueta: fecha.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }),
                eje: fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
                valor: d.total,
                detalle: `${d.ventas} venta(s) · comisión ${formatMXN(d.comision)}`,
              };
            })}
          />
        )}
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <Panel titulo="Ventas por marca" onExportar={datos?.marcas.length ? () => downloadCSV(`ventas_por_marca_${sufijo}.csv`,
          ['Marca', 'Piezas', 'Venta', 'Comisión', 'A la marca'],
          datos.marcas.map((m) => [m.marca, m.unidades, m.importe.toFixed(2), m.comision.toFixed(2), m.montoMarca.toFixed(2)])) : undefined}>
          {datos === null ? <Cargando /> : (
            <BarrasRanking filas={datos.marcas.map((m) => ({
              id: m.marcaId, etiqueta: m.marca, secundaria: `${m.unidades} pza`, valor: m.importe, texto: formatMXN(m.importe),
              detalle: `Comisión ${formatMXN(m.comision)} · a la marca ${formatMXN(m.montoMarca)}`,
            }))} />
          )}
        </Panel>

        <Panel titulo="Productos más vendidos" onExportar={datos?.productos.length ? () => downloadCSV(`productos_mas_vendidos_${sufijo}.csv`,
          ['Producto', 'Marca', 'Piezas', 'Importe'], datos.productos.map((p) => [p.producto, p.marca, p.unidades, p.importe.toFixed(2)])) : undefined}>
          {datos === null ? <Cargando /> : datos.productos.length === 0 ? <SinDatos /> : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant">
                  <th className="py-2 font-label text-label-sm text-on-surface-variant">#</th>
                  <th className="py-2 font-label text-label-sm text-on-surface-variant">Producto</th>
                  <th className="py-2 font-label text-label-sm text-on-surface-variant text-right">Piezas</th>
                  <th className="py-2 font-label text-label-sm text-on-surface-variant text-right">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {datos.productos.map((p, i) => (
                  <tr key={p.productoId}>
                    <td className="py-2 font-mono text-body-sm text-on-surface-variant">{i + 1}</td>
                    <td className="py-2 font-body text-body-sm">{p.producto} <span className="text-on-surface-variant">· {p.marca}</span></td>
                    <td className="py-2 text-right font-mono text-body-sm tabular-nums">{p.unidades}</td>
                    <td className="py-2 text-right font-mono text-body-sm tabular-nums">{formatMXN(p.importe)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>

      {verComisiones && (
        <Panel titulo="Comisiones y pagos por marca" onExportar={datos?.comisiones.length ? () => downloadCSV(`comisiones_${sufijo}.csv`,
          ['Marca', 'Venta', 'Comisión tienda', 'Corresponde a la marca', 'Pagado', 'Pendiente'],
          datos.comisiones.map((c) => [c.marca, c.importe.toFixed(2), c.comision.toFixed(2), c.montoMarca.toFixed(2), c.pagadoAMarca.toFixed(2), c.pendienteAMarca.toFixed(2)])) : undefined}>
          {datos === null ? <Cargando /> : datos.comisiones.length === 0 ? <SinDatos /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant">
                    <th className="py-2 font-label text-label-sm text-on-surface-variant">Marca</th>
                    <th className="py-2 font-label text-label-sm text-on-surface-variant text-right">Venta</th>
                    <th className="py-2 font-label text-label-sm text-on-surface-variant text-right">Comisión tienda</th>
                    <th className="py-2 font-label text-label-sm text-on-surface-variant text-right">A la marca</th>
                    <th className="py-2 font-label text-label-sm text-on-surface-variant text-right">Pagado</th>
                    <th className="py-2 font-label text-label-sm text-on-surface-variant text-right">Pendiente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {datos.comisiones.map((c) => (
                    <tr key={c.marcaId}>
                      <td className="py-2 font-body text-body-sm font-medium">{c.marca}</td>
                      <td className="py-2 text-right font-mono text-body-sm tabular-nums">{formatMXN(c.importe)}</td>
                      <td className="py-2 text-right font-mono text-body-sm tabular-nums">{formatMXN(c.comision)}</td>
                      <td className="py-2 text-right font-mono text-body-sm tabular-nums">{formatMXN(c.montoMarca)}</td>
                      <td className="py-2 text-right font-mono text-body-sm tabular-nums text-success">{formatMXN(c.pagadoAMarca)}</td>
                      <td className={`py-2 text-right font-mono text-body-sm tabular-nums ${c.pendienteAMarca > 0 ? 'text-warning font-semibold' : ''}`}>
                        {formatMXN(c.pendienteAMarca)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}

function Kpi({ etiqueta, valor, detalle, clase = 'text-on-surface' }: { etiqueta: string; valor: string; detalle?: string; clase?: string }) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
      <p className="font-label text-label-md text-on-surface-variant">{etiqueta}</p>
      <p className={`font-headline text-headline-lg tabular-nums mt-1 ${clase}`}>{valor}</p>
      {detalle && <p className="font-body text-body-sm text-on-surface-variant mt-1">{detalle}</p>}
    </div>
  );
}

function Panel({ titulo, onExportar, children }: { titulo: string; onExportar?: () => void; children: ReactNode }) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-headline-sm text-on-surface">{titulo}</h2>
        {onExportar && (
          <button type="button" onClick={onExportar} aria-label={`Descargar CSV de ${titulo}`}
            className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-sm cursor-pointer">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
            CSV
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function Cargando() {
  return <p className="font-body text-body-sm text-on-surface-variant">Cargando…</p>;
}

function SinDatos() {
  return <p className="font-body text-body-sm text-on-surface-variant">Sin datos en el periodo.</p>;
}
