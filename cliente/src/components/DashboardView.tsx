import { useEffect, useState } from 'react';
import { inventarioApi } from '../api/catalogos';
import { reportesApi } from '../api/reportes';
import { useVendora } from '../context/VendoraContext';
import type { Dashboard, ModuleId, Producto, ProductoVendido, VentaDia } from '../types';
import { fechaLocalISO, formatMXN } from '../utils/format';
import { BarrasPorDia, BarrasRanking } from './Graficas';
import { botonSecundario } from './Modal';

const DIAS_GRAFICA = 14;

export function DashboardView() {
  const { tienePermiso, mostrarToast, setActiveModule, usuario } = useVendora();
  const [resumen, setResumen] = useState<Dashboard | null>(null);
  const [dias, setDias] = useState<VentaDia[]>([]);
  const [top, setTop] = useState<ProductoVendido[]>([]);
  const [stockBajo, setStockBajo] = useState<Producto[]>([]);

  useEffect(() => {
    const hoy = new Date();
    const desde = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (DIAS_GRAFICA - 1));
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    reportesApi.dashboard().then(({ result }) => setResumen(result)).catch((err: Error) => mostrarToast(err.message, 'error'));
    reportesApi.ventasPorDia(fechaLocalISO(desde), fechaLocalISO(hoy)).then(({ result }) => setDias(result)).catch(() => setDias([]));
    reportesApi.productosMasVendidos(fechaLocalISO(inicioMes), fechaLocalISO(hoy), 5).then(({ result }) => setTop(result)).catch(() => setTop([]));
    if (tienePermiso('INVENTARIO_VER', 'INVENTARIO_GESTIONAR')) {
      inventarioApi.stockBajo().then(({ result }) => setStockBajo(result)).catch(() => setStockBajo([]));
    }
  }, [mostrarToast, tienePermiso]);

  const ir = (id: ModuleId) => setActiveModule(id);
  const mesNombre = new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  const totalDias = dias.reduce((s, d) => s + d.total, 0);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Dashboard general</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Hola, {usuario?.nombre}. Visión global de ventas, comisiones y control operativo.
          </p>
        </div>
        {tienePermiso('REPORTES_VER') && (
          <button type="button" onClick={() => ir('reportes')} className={botonSecundario}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">bar_chart</span>
            <span>Ver reportes</span>
          </button>
        )}
      </div>

      <section aria-label="Indicadores principales" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <Kpi titulo="Ventas del día" icono="payments" valor={resumen ? formatMXN(resumen.hoy.total) : '—'}
          detalle={resumen ? `${resumen.hoy.ventas} transacción(es) hoy` : ''} detalleClase="text-success" />
        <Kpi titulo="Ventas del mes" icono="calendar_month" valor={resumen ? formatMXN(resumen.mes.total) : '—'}
          detalle={resumen ? `${resumen.mes.ventas} transacción(es) · ${mesNombre}` : ''} />
        <Kpi titulo="Comisiones del mes" icono="percent" valor={resumen ? formatMXN(resumen.mes.comision) : '—'}
          detalle={resumen && resumen.mes.total > 0 ? `${((resumen.mes.comision / resumen.mes.total) * 100).toFixed(1)}% de lo vendido` : 'Ingreso de la tienda'} />
        <Kpi titulo="Por liquidar a marcas" icono="account_balance_wallet" valorClase="text-warning"
          valor={resumen ? formatMXN(resumen.montoPorLiquidar) : '—'}
          detalle={resumen ? `${resumen.liquidacionesPorPagar} liquidación(es) generada(s) por pagar` : ''} />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        <Alerta icono="inventory" texto="Productos con stock bajo" valor={resumen?.productosStockBajo ?? 0}
          aviso={(resumen?.productosStockBajo ?? 0) > 0}
          onClick={tienePermiso('INVENTARIO_VER', 'INVENTARIO_GESTIONAR') ? () => ir('inventario') : undefined} />
        <Alerta icono="point_of_sale" texto="Cajas abiertas ahora" valor={resumen?.cajasAbiertas ?? 0}
          onClick={tienePermiso('CAJA_VER_TODAS') ? () => ir('caja') : undefined} />
        <Alerta icono="sync_problem" texto="Conflictos de ventas sin conexión" valor={resumen?.conflictosPendientes ?? 0}
          aviso={(resumen?.conflictosPendientes ?? 0) > 0} />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-on-surface">Ventas de los últimos {DIAS_GRAFICA} días</h2>
            <span className="font-mono text-body-sm text-on-surface-variant tabular-nums">{formatMXN(totalDias)}</span>
          </div>
          <BarrasPorDia
            puntos={dias.map((d) => {
              const [a, m, dd] = d.fecha.split('-').map(Number);
              const fecha = new Date(a, m - 1, dd);
              return {
                etiqueta: fecha.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }),
                eje: String(dd),
                valor: d.total,
                detalle: `${d.ventas} venta(s) · comisión ${formatMXN(d.comision)}`,
              };
            })}
          />
        </div>
        <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">Más vendidos del mes</h2>
          <BarrasRanking
            filas={top.map((p) => ({
              // El backend los ordena por piezas vendidas
              id: p.productoId, etiqueta: p.producto, secundaria: p.marca, valor: p.unidades,
              texto: `${p.unidades} pza`, detalle: formatMXN(p.importe),
            }))}
          />
        </div>
      </section>

      {stockBajo.length > 0 && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
          <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">Stock bajo prioritario</h2>
            <button type="button" onClick={() => ir('inventario')} className="font-label text-label-md text-secondary hover:underline cursor-pointer">
              Ir a inventario
            </button>
          </div>
          <ul className="divide-y divide-outline-variant">
            {stockBajo.slice(0, 5).map((p) => (
              <li key={p.id} className="px-gutter-lg py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-body text-body-md text-on-surface">{p.nombre}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">{p.marca.nombre} · <span className="font-mono">{p.sku}</span></p>
                </div>
                <span className={`font-mono text-mono-md tabular-nums ${p.stock === 0 ? 'text-error' : 'text-warning'}`}>
                  {p.stock} / mín. {p.stockMinimo}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Kpi({ titulo, icono, valor, detalle, valorClase = 'text-on-surface', detalleClase = 'text-on-surface-variant' }: {
  titulo: string; icono: string; valor: string; detalle: string; valorClase?: string; detalleClase?: string;
}) {
  return (
    <article className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
      <header className="flex items-center justify-between">
        <h2 className="font-label text-label-md text-on-surface-variant">{titulo}</h2>
        <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">{icono}</span>
      </header>
      <p className={`font-headline text-headline-lg tabular-nums ${valorClase}`}>{valor}</p>
      <p className={`font-body text-body-sm tabular-nums ${detalleClase}`}>{detalle}</p>
    </article>
  );
}

function Alerta({ icono, texto, valor, aviso = false, onClick }: {
  icono: string; texto: string; valor: number; aviso?: boolean; onClick?: () => void;
}) {
  const clase = `rounded-md border p-gutter-lg flex items-center justify-between gap-gutter-md text-left ${
    aviso ? 'bg-warning-container border-warning text-on-warning-container' : 'bg-surface-container-lowest border-outline-variant text-on-surface'}`;
  const contenido = (
    <>
      <div className="flex items-center gap-3">
        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{icono}</span>
        <span className="font-label text-label-md">{texto}</span>
      </div>
      <span className="font-headline text-headline-md tabular-nums">{valor}</span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={`${clase} cursor-pointer hover:opacity-90`}>{contenido}</button>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}
