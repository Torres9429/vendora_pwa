import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { cajaApi } from '../api/caja';
import { ApiError, esSinServidor } from '../api/http';
import { productosApi, ventasApi } from '../api/ventas';
import { useVendora } from '../context/VendoraContext';
import { useEnLinea } from '../hooks/useEnLinea';
import { useVentasPendientes } from '../hooks/useVentasPendientes';
import { EVENTO_SINCRONIZADAS, registrarSyncEnSegundoPlano } from '../offline/sincronizacion';
import { guardarVentaPendiente, quitarVentasPendientes } from '../offline/ventasPendientes';
import type { VentaPendiente } from '../offline/ventasPendientes';
import type { MetodoPago, NuevaVenta, Producto, SesionCaja, Venta } from '../types';
import { METODO_PAGO_ETIQUETA, downloadCSV, fechaHoraLocalISO, fechaLocalISO, formatFecha, formatMXN } from '../utils/format';
import { Modal, botonAcento, botonSecundario, inputClass } from './Modal';

const METODOS: MetodoPago[] = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'];

function esHoy(fecha: string) {
  return new Date(fecha).toDateString() === new Date().toDateString();
}

export function SalesView() {
  const { tienePermiso, mostrarToast } = useVendora();
  const verTodas = tienePermiso('VENTAS_VER_TODAS');
  const [ventas, setVentas] = useState<Venta[] | null>(null);
  const [filtroMetodo, setFiltroMetodo] = useState<MetodoPago | 'TODOS'>('TODOS');
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'COMPLETADA' | 'CANCELADA'>('TODOS');
  const [detalle, setDetalle] = useState<Venta | null>(null);
  const [posAbierto, setPosAbierto] = useState(false);

  const cargar = useCallback(
    () =>
      (verTodas ? ventasApi.todas() : ventasApi.misVentas())
        .then(({ result }) => setVentas(result))
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setVentas([]);
        }),
    [verTodas, mostrarToast],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Al sincronizar ventas hechas sin conexion ya tienen folio: se recarga la lista
  useEffect(() => {
    const alSincronizar = () => cargar();
    window.addEventListener(EVENTO_SINCRONIZADAS, alSincronizar);
    return () => window.removeEventListener(EVENTO_SINCRONIZADAS, alSincronizar);
  }, [cargar]);

  const filtradas = useMemo(
    () =>
      (ventas ?? []).filter(
        (v) => (filtroMetodo === 'TODOS' || v.metodoPago === filtroMetodo) && (filtroEstado === 'TODOS' || v.estado === filtroEstado),
      ),
    [ventas, filtroMetodo, filtroEstado],
  );

  const totalHoy = (ventas ?? [])
    .filter((v) => v.estado === 'COMPLETADA' && esHoy(v.fechaCreacion))
    .reduce((s, v) => s + v.total, 0);

  const exportar = () => {
    downloadCSV(
      `ventas_${fechaLocalISO()}.csv`,
      ['Folio', 'Fecha', 'Cajero', 'Terminal', 'Método', 'Estado', 'Marcas', 'Comisión', 'Total'],
      filtradas.map((v) => [
        v.folio,
        formatFecha(v.fechaCreacion),
        `${v.usuario.nombre} ${v.usuario.apellidos}`,
        v.sesionCaja.terminal,
        METODO_PAGO_ETIQUETA[v.metodoPago],
        v.estado,
        [...new Set(v.detalles.map((d) => d.marca.nombre))].join(' / '),
        v.comisionTotal.toFixed(2),
        v.total.toFixed(2),
      ]),
    );
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">{verTodas ? 'Ventas' : 'Mis ventas'}</h1>
          <p className="font-body text-body-md text-on-surface-variant tabular-nums">
            Total vendido hoy: <span className="font-semibold text-on-surface">{formatMXN(totalHoy, true)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <select value={filtroMetodo} onChange={(e) => setFiltroMetodo(e.target.value as MetodoPago | 'TODOS')}
            aria-label="Filtrar por método de pago" className={inputClass}>
            <option value="TODOS">Todos los métodos</option>
            {METODOS.map((m) => <option key={m} value={m}>{METODO_PAGO_ETIQUETA[m]}</option>)}
          </select>
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
            aria-label="Filtrar por estado" className={inputClass}>
            <option value="TODOS">Todos los estados</option>
            <option value="COMPLETADA">Completadas</option>
            <option value="CANCELADA">Canceladas</option>
          </select>
          <button type="button" onClick={exportar} disabled={filtradas.length === 0} className={botonSecundario}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Descargar CSV</span>
          </button>
          {tienePermiso('VENTAS_CREAR') && (
            <button type="button" onClick={() => setPosAbierto(true)} className={botonAcento}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">point_of_sale</span>
              <span>Nueva venta (POS)</span>
            </button>
          )}
        </div>
      </div>

      <VentasSinSincronizar onVer={setDetalle} />

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
        {ventas === null ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">Cargando ventas…</p>
        ) : filtradas.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-md text-on-surface-variant">No hay ventas que coincidan.</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Ticket</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Fecha / Cajero</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Método</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Detalle multimarca</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Comisión</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Total</th>
                <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtradas.map((v) => {
                const cancelada = v.estado === 'CANCELADA';
                const marcas = [...new Set(v.detalles.map((d) => d.marca.nombre))];
                return (
                  <tr key={v.id} className={`hover:bg-surface-container-low/40 ${cancelada ? 'opacity-60' : ''}`}>
                    <td className="px-gutter-lg py-3">
                      <span className="font-mono text-mono-md font-semibold text-secondary">{v.folio}</span>
                      {cancelada && (
                        <span className="ml-2 inline-flex px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-label-sm">
                          Cancelada
                        </span>
                      )}
                      {v.origen === 'SIN_CONEXION' && (
                        <span className="ml-2 inline-flex px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
                          Offline
                        </span>
                      )}
                    </td>
                    <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant tabular-nums">
                      {formatFecha(v.fechaCreacion)}<br />{v.usuario.nombre} {v.usuario.apellidos} · {v.sesionCaja.terminal}
                    </td>
                    <td className="px-gutter-md py-3 font-body text-body-md text-on-surface">{METODO_PAGO_ETIQUETA[v.metodoPago]}</td>
                    <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant">
                      {v.detalles.length} artículo(s) · {marcas.join(' / ')}
                    </td>
                    <td className="px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums text-on-surface-variant">
                      {formatMXN(v.comisionTotal)}
                    </td>
                    <td className={`px-gutter-md py-3 text-right font-mono text-mono-md font-semibold tabular-nums ${cancelada ? 'line-through' : ''}`}>
                      {formatMXN(v.total)}
                    </td>
                    <td className="px-gutter-lg py-3 text-right">
                      <button type="button" onClick={() => setDetalle(v)}
                        className="min-h-[34px] px-3 rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-sm cursor-pointer">
                        Ver desglose
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {detalle && (
        <ModalDesglose venta={detalle} onCerrar={() => setDetalle(null)}
          onCancelada={(v) => { setDetalle(v); cargar(); }} />
      )}
      {posAbierto && (
        <ModalPos onCerrar={() => setPosAbierto(false)}
          onVendida={(v) => { setPosAbierto(false); setDetalle(v); if (v.id !== 0) cargar(); }} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Ventas cobradas sin conexion que aun no llegan al servidor
// ---------------------------------------------------------------------------

function VentasSinSincronizar({ onVer }: { onVer: (v: Venta) => void }) {
  const { ventas, sincronizando } = useVentasPendientes();
  if (ventas.length === 0) return null;

  const descartar = (v: VentaPendiente) => {
    if (!window.confirm(`¿Descartar la venta ${v.ticket.folio} por ${formatMXN(v.ticket.total)}? No se registrará en el sistema ni en el corte de caja.`)) return;
    quitarVentasPendientes([v.idOperacion]);
  };

  return (
    <section className="bg-surface-container-lowest border border-warning rounded-md overflow-x-auto">
      <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-wrap items-center gap-2">
        <span className="material-symbols-outlined text-[20px] text-warning" aria-hidden="true">cloud_upload</span>
        <h2 className="font-headline text-headline-sm text-on-surface">Ventas sin sincronizar ({ventas.length})</h2>
        <p className="w-full font-body text-body-sm text-on-surface-variant">
          {sincronizando
            ? 'Enviando al servidor…'
            : 'Se cobraron sin conexión y se guardaron en este dispositivo. Se envían solas al volver la conexión; también puedes usar el botón del encabezado.'}
        </p>
      </div>
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-outline-variant bg-surface-container-low">
            <th className="px-gutter-lg py-2 font-label text-label-md text-on-surface-variant">Folio provisional</th>
            <th className="px-gutter-md py-2 font-label text-label-md text-on-surface-variant">Cobrada</th>
            <th className="px-gutter-md py-2 font-label text-label-md text-on-surface-variant">Estado</th>
            <th className="px-gutter-md py-2 font-label text-label-md text-on-surface-variant text-right">Total</th>
            <th className="px-gutter-lg py-2 font-label text-label-md text-on-surface-variant text-right">Acción</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {ventas.map((v) => (
            <tr key={v.idOperacion}>
              <td className="px-gutter-lg py-2 font-mono text-mono-md text-secondary">{v.ticket.folio}</td>
              <td className="px-gutter-md py-2 font-body text-body-sm text-on-surface-variant tabular-nums">
                {formatFecha(v.fechaCliente)} · {METODO_PAGO_ETIQUETA[v.metodoPago]}
              </td>
              <td className="px-gutter-md py-2 font-body text-body-sm">
                {v.error
                  ? <span className="text-error">Rechazada: {v.error}</span>
                  : <span className="text-on-surface-variant">Pendiente de envío</span>}
              </td>
              <td className="px-gutter-md py-2 text-right font-mono text-mono-md font-semibold tabular-nums">{formatMXN(v.ticket.total)}</td>
              <td className="px-gutter-lg py-2 text-right whitespace-nowrap">
                <button type="button" onClick={() => onVer(v.ticket)}
                  className="min-h-[34px] px-3 rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-sm cursor-pointer">
                  Ver ticket
                </button>
                {v.error && (
                  <button type="button" onClick={() => descartar(v)}
                    className="ml-2 min-h-[34px] px-3 rounded border border-error text-error hover:bg-error-container font-label text-label-sm cursor-pointer">
                    Descartar
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Desglose / ticket
// ---------------------------------------------------------------------------

function ModalDesglose({ venta, onCerrar, onCancelada }: {
  venta: Venta; onCerrar: () => void; onCancelada: (v: Venta) => void;
}) {
  const { tienePermiso, mostrarToast } = useVendora();
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Una venta sin conexion (id 0) aun no existe en el servidor
  const pendiente = venta.id === 0;
  const puedeCancelar = !pendiente && venta.estado === 'COMPLETADA' && tienePermiso('VENTAS_CANCELAR');

  const confirmarCancelacion = async (e: FormEvent) => {
    e.preventDefault();
    if (!motivo.trim()) {
      setError('Indica el motivo de la cancelación.');
      return;
    }
    setEnviando(true);
    try {
      const { result, text } = await ventasApi.cancelar(venta.id, motivo.trim());
      mostrarToast(text);
      setCancelando(false);
      onCancelada(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cancelar');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo={`Ticket ${venta.folio}`} subtitulo={formatFecha(venta.fechaCreacion)} onCerrar={onCerrar} ancho="max-w-lg">
      <div className="p-6 flex flex-col gap-4">
        <TicketVenta venta={venta} />

        {pendiente && (
          <div className="rounded border border-warning bg-warning-container text-on-warning-container p-3 font-body text-body-sm no-imprimir">
            Venta cobrada sin conexión. El folio definitivo se asigna al sincronizarla con el servidor.
          </div>
        )}

        {venta.estado === 'CANCELADA' && (
          <div className="rounded border border-error bg-error-container text-on-error-container p-3 font-body text-body-sm">
            Cancelada el {formatFecha(venta.fechaCancelacion)} · {venta.motivoCancelacion}
          </div>
        )}

        {cancelando ? (
          <form onSubmit={confirmarCancelacion} className="flex flex-col gap-2 no-imprimir">
            <label htmlFor="motivo-cancelacion" className="font-label text-label-md text-on-surface">Motivo de cancelación</label>
            <input id="motivo-cancelacion" value={motivo} maxLength={255} autoFocus onChange={(e) => setMotivo(e.target.value)}
              className={inputClass} placeholder="Ej. Error en el cobro" />
            {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
            <p className="font-body text-body-sm text-on-surface-variant">El stock de los productos se devolverá al inventario.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelando(false)}
                className="min-h-[42px] px-4 rounded border border-outline-variant font-label text-label-md cursor-pointer">
                Volver
              </button>
              <button type="submit" disabled={enviando}
                className="min-h-[42px] px-4 rounded bg-error text-on-error font-label text-label-md cursor-pointer disabled:opacity-40">
                {enviando ? 'Cancelando…' : 'Confirmar cancelación'}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex justify-end gap-2 no-imprimir">
            {puedeCancelar && (
              <button type="button" onClick={() => setCancelando(true)}
                className="min-h-[42px] px-4 rounded border border-error text-error hover:bg-error-container font-label text-label-md cursor-pointer">
                Cancelar venta
              </button>
            )}
            <button type="button" onClick={() => window.print()}
              className="inline-flex items-center gap-1 min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md cursor-pointer">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">print</span>
              Imprimir
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function TicketVenta({ venta }: { venta: Venta }) {
  const { nombreTienda, parametros } = useVendora();
  return (
    <div className="zona-impresion flex flex-col gap-3 font-body text-body-sm text-on-surface">
      <div className="text-center">
        <p className="font-headline text-headline-sm">{nombreTienda}</p>
        {parametros.TIENDA_DIRECCION && <p className="text-on-surface-variant">{parametros.TIENDA_DIRECCION}</p>}
        {parametros.TIENDA_TELEFONO && <p className="text-on-surface-variant">Tel. {parametros.TIENDA_TELEFONO}</p>}
        <p className="font-mono mt-1">{venta.folio} · {formatFecha(venta.fechaCreacion)}</p>
        <p className="text-on-surface-variant">
          Atendió {venta.usuario.nombre} {venta.usuario.apellidos} · {venta.sesionCaja.terminal}
        </p>
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-outline-variant">
            <th className="py-1 text-left font-label text-label-sm text-on-surface-variant">Artículo</th>
            <th className="py-1 text-right font-label text-label-sm text-on-surface-variant">Cant.</th>
            <th className="py-1 text-right font-label text-label-sm text-on-surface-variant">Importe</th>
          </tr>
        </thead>
        <tbody>
          {venta.detalles.map((d) => (
            <tr key={d.id} className="border-b border-outline-variant/60 align-top">
              <td className="py-1">
                {d.nombreProducto}
                <span className="block text-on-surface-variant">
                  {d.marca.nombre} · {formatMXN(d.precioUnitario)} c/u
                  <span className="no-imprimir"> · Comisión {d.porcentajeComision}% = {formatMXN(d.montoComision)}</span>
                </span>
              </td>
              <td className="py-1 text-right font-mono tabular-nums">{d.cantidad}</td>
              <td className="py-1 text-right font-mono tabular-nums">{formatMXN(d.importe)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-col gap-0.5 font-mono tabular-nums">
        <div className="flex justify-between text-mono-md font-semibold">
          <span>TOTAL</span><span>{formatMXN(venta.total)}</span>
        </div>
        <div className="flex justify-between"><span>{METODO_PAGO_ETIQUETA[venta.metodoPago]}</span>
          <span>{formatMXN(venta.montoRecibido ?? venta.total)}</span></div>
        {venta.cambio !== null && venta.cambio > 0 && (
          <div className="flex justify-between"><span>Cambio</span><span>{formatMXN(venta.cambio)}</span></div>
        )}
      </div>
      {parametros.TICKET_MENSAJE && <p className="text-center text-on-surface-variant">{parametros.TICKET_MENSAJE}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Punto de venta
// ---------------------------------------------------------------------------

interface LineaCarrito {
  producto: Producto;
  cantidad: number;
}

const redondear = (n: number) => Math.round(n * 100) / 100;

function ModalPos({ onCerrar, onVendida }: { onCerrar: () => void; onVendida: (v: Venta) => void }) {
  const { usuario, mostrarToast } = useVendora();
  const { ventas: pendientes } = useVentasPendientes();
  const enLinea = useEnLinea();
  const [productos, setProductos] = useState<Producto[] | null>(null);
  const [sesion, setSesion] = useState<SesionCaja | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState<LineaCarrito[]>([]);
  const [metodo, setMetodo] = useState<MetodoPago>('EFECTIVO');
  const [recibido, setRecibido] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  // Se conserva entre reintentos para que el backend no duplique la venta
  const idOperacion = useRef<string>(crypto.randomUUID());

  const cargarProductos = useCallback(
    () =>
      productosApi
        .activos()
        .then(({ result }) => setProductos(result))
        .catch((err: Error) => {
          mostrarToast(err.message, 'error');
          setProductos([]);
        }),
    [mostrarToast],
  );

  useEffect(() => {
    cargarProductos();
    cajaApi
      .actual()
      .then(({ result }) => setSesion(result.sesion))
      .catch(() => setSesion(null));
  }, [cargarProductos]);

  // Al sincronizar, el stock del servidor ya incluye esas ventas
  useEffect(() => {
    window.addEventListener(EVENTO_SINCRONIZADAS, cargarProductos);
    return () => window.removeEventListener(EVENTO_SINCRONIZADAS, cargarProductos);
  }, [cargarProductos]);

  // Existencias descontando lo vendido sin conexion que el servidor aun no conoce
  const disponibles = useMemo(() => {
    const apartadas = new Map<number, number>();
    pendientes.forEach((v) => v.detalles.forEach((d) => apartadas.set(d.productoId, (apartadas.get(d.productoId) ?? 0) + d.cantidad)));
    return (productos ?? []).map((p) => ({ ...p, stock: p.stock - (apartadas.get(p.id) ?? 0) })).filter((p) => p.stock > 0);
  }, [productos, pendientes]);

  const resultados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = disponibles;
    if (!q) return lista;
    return lista.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.codigoBarras ?? '').toLowerCase().includes(q) ||
        p.marca.nombre.toLowerCase().includes(q),
    );
  }, [disponibles, busqueda]);

  const agregar = (producto: Producto) => {
    setError('');
    setCarrito((prev) => {
      const existente = prev.find((l) => l.producto.id === producto.id);
      if (!existente) return [...prev, { producto, cantidad: 1 }];
      if (existente.cantidad >= producto.stock) return prev;
      return prev.map((l) => (l.producto.id === producto.id ? { ...l, cantidad: l.cantidad + 1 } : l));
    });
  };

  const cambiarCantidad = (id: number, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((l) => (l.producto.id === id ? { ...l, cantidad: Math.min(l.cantidad + delta, l.producto.stock) } : l))
        .filter((l) => l.cantidad > 0),
    );
  };

  // Lector de codigo de barras: escribe el codigo y manda Enter
  const onBuscarKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = busqueda.trim().toLowerCase();
    const exacto = disponibles.find((p) => p.sku.toLowerCase() === q || (p.codigoBarras ?? '').toLowerCase() === q);
    const elegido = exacto ?? (resultados.length === 1 ? resultados[0] : undefined);
    if (elegido) {
      agregar(elegido);
      setBusqueda('');
    }
  };

  const total = carrito.reduce((s, l) => s + l.producto.precio * l.cantidad, 0);
  const montoRecibido = Number(recibido);
  const cambio = metodo === 'EFECTIVO' && recibido !== '' ? montoRecibido - total : null;
  const faltaEfectivo = metodo === 'EFECTIVO' && recibido !== '' && montoRecibido < total;

  // Sin conexion la venta se guarda en el dispositivo con un ticket provisional
  const guardarSinConexion = async (venta: NuevaVenta) => {
    if (!usuario || !sesion) return;
    const fecha = fechaHoraLocalISO();
    const detalles = carrito.map((l, i) => {
      const importe = redondear(l.producto.precio * l.cantidad);
      const porcentaje = l.producto.marca.porcentajeComision ?? 0;
      const montoComision = redondear((importe * porcentaje) / 100);
      return {
        id: i + 1,
        producto: { id: l.producto.id, sku: l.producto.sku, codigoBarras: l.producto.codigoBarras, nombre: l.producto.nombre },
        marca: { id: l.producto.marca.id, nombre: l.producto.marca.nombre },
        nombreProducto: l.producto.nombre,
        cantidad: l.cantidad,
        precioUnitario: l.producto.precio,
        importe,
        porcentajeComision: porcentaje,
        montoComision,
        montoMarca: redondear(importe - montoComision),
      };
    });
    const ticket: Venta = {
      id: 0,
      idOperacion: venta.idOperacion,
      folio: `SC-${venta.idOperacion.slice(0, 8).toUpperCase()}`,
      sesionCaja: { id: sesion.id, terminal: sesion.terminal },
      usuario: { id: usuario.id, nombre: usuario.nombre, apellidos: usuario.apellidos, correo: usuario.correo },
      total: redondear(total),
      comisionTotal: redondear(detalles.reduce((s, d) => s + d.montoComision, 0)),
      metodoPago: venta.metodoPago,
      montoRecibido: venta.montoRecibido ?? redondear(total),
      cambio: venta.montoRecibido !== undefined ? redondear(venta.montoRecibido - total) : 0,
      estado: 'COMPLETADA',
      origen: 'SIN_CONEXION',
      fechaCliente: fecha,
      fechaCreacion: fecha,
      motivoCancelacion: null,
      fechaCancelacion: null,
      detalles,
    };
    await guardarVentaPendiente({
      idOperacion: venta.idOperacion,
      usuarioId: usuario.id,
      sesionCajaId: sesion.id,
      metodoPago: venta.metodoPago,
      montoRecibido: venta.montoRecibido,
      fechaCliente: fecha,
      detalles: venta.detalles,
      ticket,
      error: null,
    });
    // Con Background Sync el navegador la envia en cuanto vuelva la conexion
    registrarSyncEnSegundoPlano();
    idOperacion.current = crypto.randomUUID();
    mostrarToast('Sin conexión: la venta se guardó en este dispositivo y se enviará al volver la conexión', 'aviso');
    onVendida(ticket);
  };

  const cobrar = async () => {
    setError('');
    if (!sesion) {
      setError('Abre tu caja antes de cobrar.');
      return;
    }
    if (faltaEfectivo) {
      setError('El monto recibido es menor al total.');
      return;
    }
    const venta: NuevaVenta = {
      idOperacion: idOperacion.current,
      metodoPago: metodo,
      // En efectivo el backend exige el monto; si no se capturo, se cobra exacto
      montoRecibido: metodo === 'EFECTIVO' ? (recibido !== '' ? montoRecibido : redondear(total)) : undefined,
      detalles: carrito.map((l) => ({ productoId: l.producto.id, cantidad: l.cantidad })),
    };
    setEnviando(true);
    try {
      if (!navigator.onLine) {
        await guardarSinConexion(venta);
        return;
      }
      const { result, text } = await ventasApi.registrar(venta);
      idOperacion.current = crypto.randomUUID();
      mostrarToast(text);
      onVendida(result);
    } catch (err) {
      // El servidor no respondio: se guarda con el mismo idOperacion; si si alcanzo a
      // registrarla, al sincronizar el backend la reconoce y no la duplica
      if (esSinServidor(err)) {
        try {
          await guardarSinConexion(venta);
        } catch {
          setError('No hay conexión y no se pudo guardar la venta en este dispositivo.');
        }
        return;
      }
      const mensaje = err instanceof Error ? err.message : 'No se pudo registrar la venta';
      setError(mensaje);
      // Stock insuficiente u otro conflicto: refresca existencias
      if (err instanceof ApiError && err.status === 409) cargarProductos();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo="Punto de venta" destacado ancho="max-w-5xl"
      subtitulo={!sesion
        ? 'Caja cerrada: abre tu caja en el módulo Caja para cobrar'
        : enLinea ? `${sesion.terminal} · Caja abierta` : `${sesion.terminal} · Sin conexión: las ventas se guardan en este dispositivo`}
      onCerrar={onCerrar}>
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[60vh]">
        {/* Catalogo */}
        <div className="lg:col-span-7 p-gutter-lg flex flex-col gap-gutter-md border-b lg:border-b-0 lg:border-r border-outline-variant">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant" aria-hidden="true">
              barcode_scanner
            </span>
            <input type="search" value={busqueda} autoFocus onChange={(e) => setBusqueda(e.target.value)} onKeyDown={onBuscarKey}
              aria-label="Buscar producto" placeholder="Buscar por nombre, SKU, código o marca…" className={`${inputClass} w-full pl-10`} />
          </div>
          {productos === null ? (
            <p className="font-body text-body-md text-on-surface-variant">Cargando catálogo…</p>
          ) : resultados.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">
              {(productos ?? []).length === 0 && !enLinea
                ? 'No hay catálogo guardado en este dispositivo. Conéctate una vez con esta sesión para descargarlo.'
                : 'Sin productos disponibles.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm overflow-y-auto max-h-[55vh] pr-1">
              {resultados.map((p) => {
                const enCarrito = carrito.find((l) => l.producto.id === p.id)?.cantidad ?? 0;
                const agotado = enCarrito >= p.stock;
                return (
                  <button key={p.id} type="button" onClick={() => agregar(p)} disabled={agotado}
                    className="text-left p-3 rounded border border-outline-variant bg-surface-container-lowest hover:border-primary hover:bg-surface-container-low cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
                    <p className="font-body text-body-md font-medium text-on-surface line-clamp-1">{p.nombre}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">{p.marca.nombre} · <span className="font-mono">{p.sku}</span></p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="font-mono text-mono-md font-semibold tabular-nums">{formatMXN(p.precio)}</span>
                      <span className={`font-label text-label-sm tabular-nums ${p.stock <= p.stockMinimo ? 'text-warning' : 'text-on-surface-variant'}`}>
                        {p.stock - enCarrito} disp.
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Carrito y cobro */}
        <div className="lg:col-span-5 p-gutter-lg flex flex-col gap-gutter-md bg-surface">
          <h3 className="font-headline text-headline-sm text-on-surface">Carrito</h3>
          {carrito.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant">Escanea o selecciona productos para agregarlos.</p>
          ) : (
            <div className="flex flex-col divide-y divide-outline-variant overflow-y-auto max-h-[30vh]">
              {carrito.map((l) => (
                <div key={l.producto.id} className="py-2 flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-body-md text-on-surface truncate">{l.producto.nombre}</p>
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {l.producto.marca.nombre} · {formatMXN(l.producto.precio)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => cambiarCantidad(l.producto.id, -1)} aria-label={`Quitar uno de ${l.producto.nombre}`}
                      className="min-h-[32px] min-w-[32px] rounded border border-outline-variant hover:bg-surface-container-low cursor-pointer">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">remove</span>
                    </button>
                    <span className="w-8 text-center font-mono tabular-nums">{l.cantidad}</span>
                    <button type="button" onClick={() => cambiarCantidad(l.producto.id, 1)} disabled={l.cantidad >= l.producto.stock}
                      aria-label={`Agregar uno de ${l.producto.nombre}`}
                      className="min-h-[32px] min-w-[32px] rounded border border-outline-variant hover:bg-surface-container-low cursor-pointer disabled:opacity-40">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
                    </button>
                  </div>
                  <span className="w-24 text-right font-mono text-mono-md tabular-nums">{formatMXN(l.producto.precio * l.cantidad)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Método de pago</span>
            <div className="grid grid-cols-3 gap-2">
              {METODOS.map((m) => (
                <button key={m} type="button" onClick={() => setMetodo(m)} aria-pressed={metodo === m}
                  className={`min-h-[40px] rounded border font-label text-label-md cursor-pointer ${
                    metodo === m ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-lowest border-outline-variant'}`}>
                  {METODO_PAGO_ETIQUETA[m]}
                </button>
              ))}
            </div>
          </div>

          {metodo === 'EFECTIVO' && (
            <div className="flex flex-col gap-1">
              <label htmlFor="pos-recibido" className="font-label text-label-md text-on-surface">Efectivo recibido (opcional)</label>
              <input id="pos-recibido" type="number" min={0} step="0.01" inputMode="decimal" value={recibido}
                onChange={(e) => setRecibido(e.target.value)} className={`${inputClass} font-mono`} placeholder={total.toFixed(2)} />
              {cambio !== null && (
                <p className={`font-label text-label-md tabular-nums ${cambio < 0 ? 'text-error' : 'text-success'}`}>
                  {cambio < 0 ? `Faltan ${formatMXN(-cambio)}` : `Cambio: ${formatMXN(cambio)}`}
                </p>
              )}
            </div>
          )}

          <div className="mt-auto flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between border-t border-outline-variant pt-gutter-md">
              <span className="font-label text-label-lg text-on-surface-variant">Total a cobrar</span>
              <span className="font-mono text-mono-lg tabular-nums text-on-surface">{formatMXN(total, true)}</span>
            </div>
            {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
            <button type="button" onClick={cobrar} disabled={!sesion || carrito.length === 0 || faltaEfectivo || enviando}
              className={`${botonAcento} w-full`}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">receipt_long</span>
              <span>{enviando ? 'Cobrando…' : 'Cobrar y emitir ticket'}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
