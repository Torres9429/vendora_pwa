import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { liquidacionesApi } from '../api/liquidaciones';
import { useVendora } from '../context/VendoraContext';
import { useEnvio } from '../hooks/useEnvio';
import type { DetalleVenta, EstadoLiquidacion, Liquidacion, ResumenMarca } from '../types';
import { downloadCSV, fechaLocalISO, formatDia, formatFecha, formatMXN } from '../utils/format';
import { Campo, PieFormulario, botonFila } from './CatalogViews';
import { Modal, inputClass } from './Modal';

const ESTADO_CLASE: Record<EstadoLiquidacion, string> = {
  PENDIENTE: 'bg-warning-container text-on-warning-container',
  PAGADA: 'bg-success-container text-on-success-container',
  CANCELADA: 'bg-surface-container text-on-surface-variant',
};

const ESTADO_ETIQUETA: Record<EstadoLiquidacion, string> = {
  PENDIENTE: 'Por pagar',
  PAGADA: 'Pagada',
  CANCELADA: 'Cancelada',
};

export function SettlementsView() {
  const { tienePermiso, mostrarToast } = useVendora();
  const gestionar = tienePermiso('LIQUIDACIONES_GESTIONAR');
  const [pendientes, setPendientes] = useState<ResumenMarca[]>([]);
  const [liquidaciones, setLiquidaciones] = useState<Liquidacion[] | null>(null);
  const [filtro, setFiltro] = useState<EstadoLiquidacion | 'TODAS'>('TODAS');
  const [generar, setGenerar] = useState<ResumenMarca | null>(null);
  const [pagar, setPagar] = useState<Liquidacion | null>(null);
  const [detalle, setDetalle] = useState<Liquidacion | null>(null);

  const cargar = useCallback(
    () =>
      Promise.all([liquidacionesApi.pendientes(), liquidacionesApi.todas()])
        .then(([pend, liqs]) => {
          setPendientes(pend.result);
          setLiquidaciones(liqs.result);
        })
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setLiquidaciones([]);
        }),
    [mostrarToast],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cancelar = async (l: Liquidacion) => {
    if (!window.confirm(`¿Cancelar la liquidación de ${l.marca.nombre}? Sus ventas volverán a quedar pendientes.`)) return;
    try {
      const { text } = await liquidacionesApi.cancelar(l.id);
      mostrarToast(text);
      cargar();
    } catch (err) {
      mostrarToast(err instanceof Error ? err.message : 'No se pudo cancelar', 'error');
    }
  };

  const lista = liquidaciones ?? [];
  const filtradas = lista.filter((l) => filtro === 'TODAS' || l.estado === filtro);
  const sinLiquidar = pendientes.reduce((s, p) => s + p.montoMarca, 0);
  const porPagar = lista.filter((l) => l.estado === 'PENDIENTE').reduce((s, l) => s + l.montoNeto, 0);
  const pagado = lista.filter((l) => l.estado === 'PAGADA').reduce((s, l) => s + l.montoNeto, 0);

  const exportar = () =>
    downloadCSV(
      `vendora_liquidaciones_${fechaLocalISO()}.csv`,
      ['Marca', 'Inicio', 'Fin', 'Venta bruta', 'Comisión', 'Neto a marca', 'Estado', 'Referencia', 'Fecha de pago'],
      filtradas.map((l) => [
        l.marca.nombre, l.fechaInicio, l.fechaFin, l.montoBruto.toFixed(2), l.montoComision.toFixed(2), l.montoNeto.toFixed(2),
        ESTADO_ETIQUETA[l.estado], l.referenciaPago ?? '', l.fechaPago ? formatFecha(l.fechaPago) : '',
      ]),
    );

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Liquidaciones</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Pago a cada marca de lo vendido, descontando la comisión de la tienda.
          </p>
        </div>
        <button type="button" onClick={exportar} disabled={filtradas.length === 0}
          className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low font-label text-label-lg cursor-pointer disabled:opacity-40">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
          <span>Descargar CSV</span>
        </button>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <Kpi etiqueta="Vendido sin liquidar" valor={sinLiquidar} detalle={`${pendientes.length} marca(s) con ventas pendientes`} />
        <Kpi etiqueta="Liquidaciones por pagar" valor={porPagar} detalle="Generadas, falta registrar el pago" clase="text-warning" />
        <Kpi etiqueta="Pagado a marcas" valor={pagado} detalle="Total histórico" clase="text-success" />
      </section>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant">
          <h2 className="font-headline text-headline-sm text-on-surface">Pendiente de liquidar por marca</h2>
        </div>
        {pendientes.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface-variant">
            No hay ventas pendientes de liquidar. Todas las ventas completadas ya están en una liquidación.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md p-gutter-md">
            {pendientes.map((p) => (
              <article key={p.marcaId} className="border border-outline-variant rounded-md p-gutter-md flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-headline text-title-md text-on-surface">{p.marca}</h3>
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{p.unidades} pza · {p.lineas} línea(s)</span>
                </div>
                <dl className="grid grid-cols-3 gap-2 font-body text-body-sm">
                  <div><dt className="text-on-surface-variant">Venta</dt><dd className="font-mono tabular-nums">{formatMXN(p.importe)}</dd></div>
                  <div><dt className="text-on-surface-variant">Comisión</dt><dd className="font-mono tabular-nums">{formatMXN(p.comision)}</dd></div>
                  <div><dt className="text-on-surface-variant">A la marca</dt><dd className="font-mono tabular-nums font-semibold">{formatMXN(p.montoMarca)}</dd></div>
                </dl>
                {gestionar && (
                  <button type="button" onClick={() => setGenerar(p)}
                    className="min-h-[38px] rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer">
                    Generar liquidación
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-on-surface">Historial de liquidaciones</h2>
          <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-md border border-outline-variant">
            {(['TODAS', 'PENDIENTE', 'PAGADA', 'CANCELADA'] as const).map((e) => (
              <button key={e} type="button" onClick={() => setFiltro(e)} aria-pressed={filtro === e}
                className={`px-3 py-1.5 rounded text-label-sm font-label cursor-pointer whitespace-nowrap ${
                  filtro === e ? 'bg-surface-container-lowest text-on-surface border border-outline-variant' : 'text-on-surface-variant hover:text-on-surface'}`}>
                {e === 'TODAS' ? 'Todas' : ESTADO_ETIQUETA[e]}
              </button>
            ))}
          </div>
        </div>
        {liquidaciones === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando liquidaciones…</p>
        ) : filtradas.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface-variant">No hay liquidaciones.</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Marca</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Periodo</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Venta bruta</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Comisión</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Neto a marca</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Estado</th>
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtradas.map((l) => (
                <tr key={l.id} className="hover:bg-surface-container-low/50">
                  <td className="px-gutter-lg py-3">
                    <p className="font-body text-body-md font-semibold text-on-surface">{l.marca.nombre}</p>
                    {l.referenciaPago && <p className="font-mono text-body-sm text-on-surface-variant">Ref: {l.referenciaPago}</p>}
                  </td>
                  <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant tabular-nums">
                    {formatDia(l.fechaInicio)} – {formatDia(l.fechaFin)}
                  </td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums">{formatMXN(l.montoBruto)}</td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums text-on-surface-variant">{formatMXN(l.montoComision)}</td>
                  <td className="px-gutter-md py-3 text-right font-mono text-mono-md font-semibold tabular-nums">{formatMXN(l.montoNeto)}</td>
                  <td className="px-gutter-md py-3">
                    <span className={`inline-flex px-2.5 py-1 rounded-full font-label text-label-sm ${ESTADO_CLASE[l.estado]}`}>
                      {ESTADO_ETIQUETA[l.estado]}
                    </span>
                  </td>
                  <td className="px-gutter-lg py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => setDetalle(l)} className={botonFila}>Ver detalle</button>
                    {gestionar && l.estado === 'PENDIENTE' && (
                      <>
                        <button type="button" onClick={() => setPagar(l)}
                          className="ml-2 min-h-[34px] px-3 rounded bg-accent text-on-accent hover:opacity-90 font-label text-label-sm cursor-pointer">
                          Registrar pago
                        </button>
                        <button type="button" onClick={() => cancelar(l)} className={`${botonFila} ml-2`}>Cancelar</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {generar && (
        <ModalGenerar resumen={generar} onCerrar={() => setGenerar(null)} onGuardado={() => { setGenerar(null); cargar(); }} />
      )}
      {pagar && <ModalPagar liquidacion={pagar} onCerrar={() => setPagar(null)} onGuardado={() => { setPagar(null); cargar(); }} />}
      {detalle && <ModalDetalle liquidacion={detalle} onCerrar={() => setDetalle(null)} />}
    </div>
  );
}

function Kpi({ etiqueta, valor, detalle, clase = 'text-on-surface' }: { etiqueta: string; valor: number; detalle: string; clase?: string }) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
      <p className="font-label text-label-md text-on-surface-variant">{etiqueta}</p>
      <p className={`font-headline text-headline-md tabular-nums mt-2 ${clase}`}>{formatMXN(valor)}</p>
      <p className="font-body text-body-sm text-on-surface-variant mt-1">{detalle}</p>
    </div>
  );
}

function TablaLineas({ lineas }: { lineas: DetalleVenta[] }) {
  return (
    <table className="w-full text-left border-collapse">
      <thead>
        <tr className="border-b border-outline-variant bg-surface-container-low">
          <th className="px-3 py-2 font-label text-label-sm text-on-surface-variant">Producto</th>
          <th className="px-3 py-2 font-label text-label-sm text-on-surface-variant text-right">Cant.</th>
          <th className="px-3 py-2 font-label text-label-sm text-on-surface-variant text-right">Importe</th>
          <th className="px-3 py-2 font-label text-label-sm text-on-surface-variant text-right">Comisión</th>
          <th className="px-3 py-2 font-label text-label-sm text-on-surface-variant text-right">A la marca</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-outline-variant">
        {lineas.map((d) => (
          <tr key={d.id}>
            <td className="px-3 py-2 font-body text-body-sm">
              {d.nombreProducto} <span className="font-mono text-on-surface-variant">{d.producto.sku}</span>
            </td>
            <td className="px-3 py-2 text-right font-mono text-body-sm tabular-nums">{d.cantidad}</td>
            <td className="px-3 py-2 text-right font-mono text-body-sm tabular-nums">{formatMXN(d.importe)}</td>
            <td className="px-3 py-2 text-right font-mono text-body-sm tabular-nums text-on-surface-variant">
              {formatMXN(d.montoComision)} <span className="text-label-sm">({d.porcentajeComision}%)</span>
            </td>
            <td className="px-3 py-2 text-right font-mono text-body-sm tabular-nums font-semibold">{formatMXN(d.montoMarca)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Totales({ bruto, comision, neto }: { bruto: number; comision: number; neto: number }) {
  return (
    <div className="grid grid-cols-3 gap-2 border border-outline-variant rounded p-3 bg-surface-container-low">
      <div><p className="font-label text-label-sm text-on-surface-variant">Venta bruta</p><p className="font-mono tabular-nums">{formatMXN(bruto)}</p></div>
      <div><p className="font-label text-label-sm text-on-surface-variant">Comisión tienda</p><p className="font-mono tabular-nums">-{formatMXN(comision)}</p></div>
      <div><p className="font-label text-label-sm text-on-surface-variant">Neto a pagar</p><p className="font-mono tabular-nums font-semibold text-mono-lg">{formatMXN(neto)}</p></div>
    </div>
  );
}

// Elige el periodo, muestra la vista previa de las lineas y genera la liquidacion
function ModalGenerar({ resumen, onCerrar, onGuardado }: { resumen: ResumenMarca; onCerrar: () => void; onGuardado: () => void }) {
  const hoy = new Date();
  const [inicio, setInicio] = useState(fechaLocalISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1)));
  const [fin, setFin] = useState(fechaLocalISO(hoy));
  const [lineas, setLineas] = useState<DetalleVenta[] | null>(null);
  const [errorPrevia, setErrorPrevia] = useState('');
  const { error, enviando, enviar } = useEnvio(onGuardado);

  useEffect(() => {
    if (!inicio || !fin) return;
    liquidacionesApi
      .pendientesMarca(resumen.marcaId, inicio, fin)
      .then(({ result }) => {
        setLineas(result);
        setErrorPrevia('');
      })
      .catch((err: Error) => {
        setLineas([]);
        setErrorPrevia(err.message);
      });
  }, [resumen.marcaId, inicio, fin]);

  const total = (campo: 'importe' | 'montoComision' | 'montoMarca') => (lineas ?? []).reduce((s, d) => s + d[campo], 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    enviar(() => liquidacionesApi.generar(resumen.marcaId, inicio, fin));
  };

  return (
    <Modal titulo="Generar liquidación" subtitulo={resumen.marca} onCerrar={onCerrar} ancho="max-w-3xl">
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Campo id="liq-inicio" etiqueta="Desde">
            <input id="liq-inicio" type="date" value={inicio} max={fin} onChange={(e) => setInicio(e.target.value)} className={inputClass} />
          </Campo>
          <Campo id="liq-fin" etiqueta="Hasta">
            <input id="liq-fin" type="date" value={fin} min={inicio} max={fechaLocalISO()} onChange={(e) => setFin(e.target.value)} className={inputClass} />
          </Campo>
        </div>
        {errorPrevia && <p className="font-body text-body-sm text-error">{errorPrevia}</p>}
        {lineas === null ? (
          <p className="font-body text-body-sm text-on-surface-variant">Cargando ventas del periodo…</p>
        ) : lineas.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            No hay ventas pendientes de esta marca en el periodo. Amplía las fechas.
          </p>
        ) : (
          <>
            <div className="border border-outline-variant rounded overflow-auto max-h-[40vh]">
              <TablaLineas lineas={lineas} />
            </div>
            <Totales bruto={total('importe')} comision={total('montoComision')} neto={total('montoMarca')} />
            <p className="font-body text-body-sm text-on-surface-variant">
              Las {lineas.length} línea(s) quedarán apartadas en esta liquidación y ya no aparecerán como pendientes.
            </p>
          </>
        )}
        <PieFormulario onCerrar={onCerrar} enviando={enviando} error={error} texto="Generar liquidación" />
      </form>
    </Modal>
  );
}

function ModalPagar({ liquidacion, onCerrar, onGuardado }: { liquidacion: Liquidacion; onCerrar: () => void; onGuardado: () => void }) {
  const [referencia, setReferencia] = useState('');
  const { errores, error, enviando, enviar } = useEnvio(onGuardado);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    enviar(() => liquidacionesApi.pagar(liquidacion.id, referencia.trim()));
  };

  return (
    <Modal titulo="Registrar pago" subtitulo={`${liquidacion.marca.nombre} · ${formatDia(liquidacion.fechaInicio)} – ${formatDia(liquidacion.fechaFin)}`} onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <Totales bruto={liquidacion.montoBruto} comision={liquidacion.montoComision} neto={liquidacion.montoNeto} />
        <Campo id="liq-ref" etiqueta="Referencia del pago" error={errores.referenciaPago}
          ayuda="Folio de la transferencia, número de cheque o recibo firmado por la marca.">
          <input id="liq-ref" value={referencia} maxLength={100} autoFocus onChange={(e) => setReferencia(e.target.value)}
            placeholder="Ej. SPEI 0012345" className={`${inputClass} font-mono`} />
        </Campo>
        <PieFormulario onCerrar={onCerrar} enviando={enviando} error={error} texto="Marcar como pagada" />
      </form>
    </Modal>
  );
}

function ModalDetalle({ liquidacion: l, onCerrar }: { liquidacion: Liquidacion; onCerrar: () => void }) {
  const { nombreTienda } = useVendora();
  return (
    <Modal titulo={`Liquidación ${l.marca.nombre}`} subtitulo={`${formatDia(l.fechaInicio)} – ${formatDia(l.fechaFin)}`} onCerrar={onCerrar} ancho="max-w-3xl">
      <div className="p-6 flex flex-col gap-4">
        <div className="zona-impresion flex flex-col gap-4">
          <div className="flex flex-wrap justify-between gap-2 font-body text-body-sm">
            <div>
              <p className="font-headline text-headline-sm text-on-surface">{nombreTienda} · Liquidación a {l.marca.nombre}</p>
              <p className="text-on-surface-variant">Periodo {formatDia(l.fechaInicio)} – {formatDia(l.fechaFin)}</p>
              <p className="text-on-surface-variant">
                Generada {formatFecha(l.fechaCreacion)}{l.creadoPor && ` por ${l.creadoPor.nombre} ${l.creadoPor.apellidos}`}
              </p>
            </div>
            <div className="text-right">
              <span className={`inline-flex px-2.5 py-1 rounded-full font-label text-label-sm ${ESTADO_CLASE[l.estado]}`}>{ESTADO_ETIQUETA[l.estado]}</span>
              {l.estado === 'PAGADA' && (
                <p className="text-on-surface-variant mt-1">Pagada {formatFecha(l.fechaPago)}<br />Ref: <span className="font-mono">{l.referenciaPago}</span></p>
              )}
            </div>
          </div>
          <div className="border border-outline-variant rounded overflow-auto">
            <TablaLineas lineas={l.detalles.map((d) => d.detalleVenta)} />
          </div>
          <Totales bruto={l.montoBruto} comision={l.montoComision} neto={l.montoNeto} />
        </div>
        <div className="flex justify-end no-imprimir">
          <button type="button" onClick={() => window.print()}
            className="inline-flex items-center gap-1 min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md cursor-pointer">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">print</span>
            Imprimir
          </button>
        </div>
      </div>
    </Modal>
  );
}
