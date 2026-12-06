import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { cajaApi } from '../api/caja';
import { ApiError } from '../api/http';
import { useVendora } from '../context/VendoraContext';
import type { ResumenCaja, SesionCaja, TipoMovimientoCaja } from '../types';
import { formatFecha, formatMXN } from '../utils/format';
import { Modal, botonAcento, botonPrimario, botonSecundario, inputClass } from './Modal';

const TERMINAL_KEY = 'vendora.terminal';

// El cajero opera su propia caja; administradores solo consultan las sesiones
export function CashRegisterView() {
  const { tienePermiso } = useVendora();
  return tienePermiso('CAJA_OPERAR') ? <CajaCajero /> : <SesionesCaja />;
}

// ---------------------------------------------------------------------------
// Cajero
// ---------------------------------------------------------------------------

async function obtenerCaja(avisar: (mensaje: string, tipo: 'error') => void) {
  let resumen: ResumenCaja | null = null;
  let historial: SesionCaja[] = [];
  try {
    resumen = (await cajaApi.actual()).result;
  } catch (err) {
    // 404 = no tiene caja abierta
    if (!(err instanceof ApiError && err.status === 404)) {
      avisar(err instanceof Error ? err.message : 'No se pudo cargar la caja', 'error');
    }
  }
  try {
    historial = (await cajaApi.misSesiones()).result;
  } catch {
    // El historial es informativo
  }
  return { resumen, historial };
}

function CajaCajero() {
  const { mostrarToast } = useVendora();
  const [cargando, setCargando] = useState(true);
  const [resumen, setResumen] = useState<ResumenCaja | null>(null);
  const [historial, setHistorial] = useState<SesionCaja[]>([]);
  const [modal, setModal] = useState<'movimiento' | 'corte' | null>(null);
  const [sesionDetalle, setSesionDetalle] = useState<number | null>(null);

  // El estado se actualiza solo en el .then para no hacer setState sincrono dentro del efecto
  const cargar = useCallback(
    () =>
      obtenerCaja(mostrarToast).then(({ resumen, historial }) => {
        setResumen(resumen);
        setHistorial(historial);
        setCargando(false);
      }),
    [mostrarToast],
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (cargando) {
    return <p className="font-body text-body-md text-on-surface-variant">Cargando caja…</p>;
  }

  const sesion = resumen?.sesion;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Caja</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {sesion
              ? `${sesion.terminal} · Apertura ${formatFecha(sesion.fechaApertura)} por ${sesion.usuario.nombre} ${sesion.usuario.apellidos}`
              : 'No tienes una caja abierta. Ábrela para empezar a vender.'}
          </p>
        </div>
        {sesion && (
          <div className="flex items-center gap-gutter-sm">
            <button type="button" onClick={() => setModal('movimiento')} className={botonSecundario}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">swap_vert</span>
              <span>Registrar movimiento</span>
            </button>
            <button type="button" onClick={() => setModal('corte')} className={botonPrimario}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock</span>
              <span>Ejecutar corte de caja</span>
            </button>
          </div>
        )}
      </div>

      {resumen ? <PanelResumen resumen={resumen} /> : <AbrirCaja onAbierta={cargar} />}

      <HistorialSesiones sesiones={historial} titulo="Mis cortes anteriores" onVer={setSesionDetalle} />

      {modal === 'movimiento' && resumen && (
        <ModalMovimiento disponible={resumen.efectivoEsperado} onCerrar={() => setModal(null)}
          onGuardado={() => { setModal(null); cargar(); }} />
      )}
      {modal === 'corte' && resumen && (
        <ModalCorte resumen={resumen} onCerrar={() => setModal(null)}
          onCerrada={() => { setModal(null); cargar(); }} />
      )}
      {sesionDetalle !== null && <ModalDetalleSesion id={sesionDetalle} onCerrar={() => setSesionDetalle(null)} />}
    </div>
  );
}

function AbrirCaja({ onAbierta }: { onAbierta: () => void }) {
  const { mostrarToast } = useVendora();
  // La terminal se recuerda por equipo
  const [terminal, setTerminal] = useState(() => localStorage.getItem(TERMINAL_KEY) ?? 'CAJA-1');
  const [montoInicial, setMontoInicial] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrores({});
    setEnviando(true);
    try {
      const { text } = await cajaApi.abrir(terminal.trim(), Number(montoInicial || 0));
      localStorage.setItem(TERMINAL_KEY, terminal.trim().toUpperCase());
      mostrarToast(text);
      onAbierta();
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrores(err.camposInvalidos);
      mostrarToast(err instanceof Error ? err.message : 'No se pudo abrir la caja', 'error');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}
      className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md max-w-xl">
      <div className="flex items-center gap-gutter-sm">
        <span className="material-symbols-outlined text-[22px] text-secondary" aria-hidden="true">lock_open</span>
        <h2 className="font-headline text-headline-sm text-on-surface">Abrir nueva caja</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <div className="flex flex-col gap-1">
          <label htmlFor="caja-terminal" className="font-label text-label-md text-on-surface">Terminal</label>
          <input id="caja-terminal" value={terminal} onChange={(e) => setTerminal(e.target.value)}
            className={`${inputClass} font-mono uppercase`} maxLength={30} />
          {errores.terminal && <p className="font-body text-body-sm text-error">{errores.terminal}</p>}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="caja-fondo" className="font-label text-label-md text-on-surface">Fondo inicial (MXN)</label>
          <input id="caja-fondo" type="number" min={0} step="0.01" inputMode="decimal" value={montoInicial}
            onChange={(e) => setMontoInicial(e.target.value)} placeholder="0.00" className={`${inputClass} font-mono`} />
          {errores.montoInicial && <p className="font-body text-body-sm text-error">{errores.montoInicial}</p>}
        </div>
      </div>
      <button type="submit" disabled={enviando} className={`${botonAcento} self-start`}>
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock_open</span>
        <span>{enviando ? 'Abriendo…' : 'Abrir caja'}</span>
      </button>
    </form>
  );
}

function ModalMovimiento({ disponible, onCerrar, onGuardado }: {
  disponible: number; onCerrar: () => void; onGuardado: () => void;
}) {
  const { mostrarToast } = useVendora();
  const [tipo, setTipo] = useState<TipoMovimientoCaja>('INGRESO');
  const [motivo, setMotivo] = useState('');
  const [monto, setMonto] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const valor = Number(monto);
    if (!motivo.trim() || !(valor > 0)) {
      setError('Indica el concepto y un monto mayor a 0.');
      return;
    }
    if (tipo === 'EGRESO' && valor > disponible) {
      setError(`El retiro supera el efectivo disponible (${formatMXN(disponible)}).`);
      return;
    }
    setEnviando(true);
    try {
      const { text } = await cajaApi.movimiento(tipo, valor, motivo.trim());
      mostrarToast(text);
      onGuardado();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo="Movimiento de efectivo" onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setTipo('INGRESO')} aria-pressed={tipo === 'INGRESO'}
            className={`min-h-[42px] rounded border font-label text-label-md cursor-pointer ${
              tipo === 'INGRESO' ? 'bg-accent text-on-accent border-accent' : 'bg-surface border-outline-variant'}`}>
            Ingreso
          </button>
          <button type="button" onClick={() => setTipo('EGRESO')} aria-pressed={tipo === 'EGRESO'}
            className={`min-h-[42px] rounded border font-label text-label-md cursor-pointer ${
              tipo === 'EGRESO' ? 'bg-error-container text-on-error-container border-error' : 'bg-surface border-outline-variant'}`}>
            Retiro
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="mov-concepto" className="font-label text-label-md text-on-surface">Concepto</label>
          <input id="mov-concepto" type="text" value={motivo} maxLength={255} onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej. Compra insumos empaque" className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="mov-monto" className="font-label text-label-md text-on-surface">Monto (MXN)</label>
          <input id="mov-monto" type="number" min={0.01} step="0.01" inputMode="decimal" value={monto}
            onChange={(e) => setMonto(e.target.value)} className={`${inputClass} font-mono`} />
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            Efectivo disponible en gaveta: {formatMXN(disponible)}
          </p>
        </div>
        {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onCerrar}
            className="min-h-[42px] px-4 rounded border border-outline-variant font-label text-label-md cursor-pointer">
            Cancelar
          </button>
          <button type="submit" disabled={enviando}
            className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md cursor-pointer disabled:opacity-40">
            {enviando ? 'Guardando…' : 'Guardar movimiento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// Arqueo: el cajero cuenta el efectivo y el sistema calcula la diferencia
function ModalCorte({ resumen, onCerrar, onCerrada }: {
  resumen: ResumenCaja; onCerrar: () => void; onCerrada: () => void;
}) {
  const { mostrarToast } = useVendora();
  const [contado, setContado] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const valor = Number(contado);
  const diferencia = contado === '' ? null : Math.round((valor - resumen.efectivoEsperado) * 100) / 100;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (contado === '' || valor < 0) {
      setError('Captura el efectivo contado en la gaveta.');
      return;
    }
    setEnviando(true);
    try {
      const { text } = await cajaApi.cerrar(valor, observaciones.trim());
      mostrarToast(text, diferencia === 0 ? 'exito' : 'aviso');
      onCerrada();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cerrar la caja');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo="Corte de caja" subtitulo={`${resumen.sesion.terminal} · ${resumen.numeroVentas} venta(s) en el turno`} onCerrar={onCerrar}>
      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        <div className="divide-y divide-outline-variant border border-outline-variant rounded">
          <Fila etiqueta="Fondo inicial" valor={resumen.sesion.montoInicial} />
          <Fila etiqueta="Ventas en efectivo" valor={resumen.ventasEfectivo} />
          <Fila etiqueta="Ingresos" valor={resumen.totalIngresos} />
          <Fila etiqueta="Retiros" valor={-resumen.totalEgresos} />
          <div className="p-3 flex items-center justify-between bg-surface-container-low">
            <span className="font-label text-label-lg text-on-surface">Efectivo esperado</span>
            <span className="font-mono text-mono-md font-semibold tabular-nums">{formatMXN(resumen.efectivoEsperado, true)}</span>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="corte-contado" className="font-label text-label-md text-on-surface">Efectivo contado (MXN)</label>
          <input id="corte-contado" type="number" min={0} step="0.01" inputMode="decimal" value={contado} autoFocus
            onChange={(e) => setContado(e.target.value)} className={`${inputClass} font-mono`} />
          {diferencia !== null && (
            <p className={`font-label text-label-md tabular-nums ${
              diferencia === 0 ? 'text-success' : diferencia > 0 ? 'text-warning' : 'text-error'}`}>
              {diferencia === 0 ? 'Sin diferencias' : diferencia > 0 ? `Sobrante de ${formatMXN(diferencia)}` : `Faltante de ${formatMXN(-diferencia)}`}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="corte-obs" className="font-label text-label-md text-on-surface">Observaciones (opcional)</label>
          <textarea id="corte-obs" rows={2} maxLength={255} value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)} className={`${inputClass} py-2`} />
        </div>
        {error && <p role="alert" className="font-body text-body-sm text-error">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onCerrar}
            className="min-h-[42px] px-4 rounded border border-outline-variant font-label text-label-md cursor-pointer">
            Cancelar
          </button>
          <button type="submit" disabled={enviando}
            className="min-h-[42px] px-4 rounded bg-primary text-on-primary font-label text-label-md cursor-pointer disabled:opacity-40">
            {enviando ? 'Cerrando…' : 'Cerrar caja'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Administracion: todas las sesiones
// ---------------------------------------------------------------------------

function SesionesCaja() {
  const { mostrarToast } = useVendora();
  const [sesiones, setSesiones] = useState<SesionCaja[] | null>(null);
  const [detalle, setDetalle] = useState<number | null>(null);

  useEffect(() => {
    cajaApi
      .sesiones()
      .then(({ result }) => setSesiones(result))
      .catch((err: Error) => {
        mostrarToast(err.message, 'error');
        setSesiones([]);
      });
  }, [mostrarToast]);

  const abiertas = sesiones?.filter((s) => s.estado === 'ABIERTA').length ?? 0;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Caja</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Sesiones de caja de todas las terminales · {abiertas} abierta(s) en este momento.
        </p>
      </div>
      {sesiones === null ? (
        <p className="font-body text-body-md text-on-surface-variant">Cargando sesiones…</p>
      ) : (
        <HistorialSesiones sesiones={sesiones} titulo="Sesiones de caja" onVer={setDetalle} mostrarCajero />
      )}
      {detalle !== null && <ModalDetalleSesion id={detalle} onCerrar={() => setDetalle(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Piezas compartidas
// ---------------------------------------------------------------------------

function PanelResumen({ resumen }: { resumen: ResumenCaja }) {
  const { sesion } = resumen;
  const totalTurno = resumen.ventasEfectivo + resumen.ventasTarjeta + resumen.ventasTransferencia;
  const cerrada = sesion.estado === 'CERRADA';

  return (
    <>
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <Kpi etiqueta="Estado de sesión" valor={cerrada ? 'Cerrada' : 'Abierta'}
          detalle={`Fondo inicial: ${formatMXN(sesion.montoInicial)}`} />
        <Kpi etiqueta={cerrada ? 'Efectivo esperado al corte' : 'Efectivo esperado en gaveta'}
          valor={formatMXN(resumen.efectivoEsperado)}
          detalle={`Ventas efectivo: ${formatMXN(resumen.ventasEfectivo)}`} detalleClase="text-success" />
        <Kpi etiqueta="Tarjeta y transferencia" valor={formatMXN(resumen.ventasTarjeta + resumen.ventasTransferencia)}
          detalle={`Tarjeta ${formatMXN(resumen.ventasTarjeta)} · Transf. ${formatMXN(resumen.ventasTransferencia)}`} />
        <Kpi etiqueta="Total cobrado en turno" valor={formatMXN(totalTurno, true)}
          detalle={cerrada ? `Cerrada ${formatFecha(sesion.fechaCierre)}` : `${resumen.numeroVentas} venta(s) · Turno en curso`} />
      </section>

      {cerrada && sesion.diferencia !== null && (
        <div className={`rounded-md border p-gutter-md font-label text-label-lg tabular-nums ${
          sesion.diferencia === 0
            ? 'bg-success-container text-on-success-container border-success'
            : 'bg-warning-container text-on-warning-container border-warning'}`}>
          Contado {formatMXN(sesion.montoContado ?? 0)} · Diferencia {formatMXN(sesion.diferencia)}
          {sesion.observaciones && <span className="block font-body text-body-sm mt-1">{sesion.observaciones}</span>}
        </div>
      )}

      <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-on-surface">Bitácora de movimientos de caja</h2>
          <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
            {resumen.movimientos.length} movimientos
          </span>
        </div>
        {resumen.movimientos.length === 0 ? (
          <p className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface-variant">
            Sin ingresos ni retiros registrados en este turno.
          </p>
        ) : (
          <div className="divide-y divide-outline-variant">
            {resumen.movimientos.map((mov) => {
              const monto = mov.tipo === 'EGRESO' ? -mov.monto : mov.monto;
              return (
                <div key={mov.id} className="px-gutter-lg py-gutter-md flex items-center justify-between gap-4">
                  <div>
                    <p className="font-body text-body-md text-on-surface font-medium">
                      {mov.tipo === 'EGRESO' ? 'Retiro' : 'Ingreso'} · {mov.motivo}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {mov.usuario.nombre} {mov.usuario.apellidos} · {formatFecha(mov.fecha)}
                    </p>
                  </div>
                  <span className={`font-mono text-mono-md font-semibold tabular-nums ${monto < 0 ? 'text-error' : 'text-success'}`}>
                    {monto >= 0 ? '+' : ''}{formatMXN(monto, true)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function HistorialSesiones({ sesiones, titulo, onVer, mostrarCajero = false }: {
  sesiones: SesionCaja[]; titulo: string; onVer: (id: number) => void; mostrarCajero?: boolean;
}) {
  const cerradas = mostrarCajero ? sesiones : sesiones.filter((s) => s.estado === 'CERRADA');
  if (cerradas.length === 0 && !mostrarCajero) return null;

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-x-auto">
      <div className="px-gutter-lg py-gutter-md border-b border-outline-variant">
        <h2 className="font-headline text-headline-sm text-on-surface">{titulo}</h2>
      </div>
      {cerradas.length === 0 ? (
        <p className="px-gutter-lg py-gutter-md font-body text-body-sm text-on-surface-variant">Aún no hay sesiones registradas.</p>
      ) : (
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-container-low">
              <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant">Terminal</th>
              {mostrarCajero && <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Cajero</th>}
              <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Apertura / Cierre</th>
              <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant">Estado</th>
              <th className="px-gutter-md py-3 font-label text-label-md text-on-surface-variant text-right">Diferencia</th>
              <th className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {cerradas.map((s) => (
              <tr key={s.id} className="hover:bg-surface-container-low/40">
                <td className="px-gutter-lg py-3 font-mono text-mono-md font-semibold text-secondary">{s.terminal}</td>
                {mostrarCajero && (
                  <td className="px-gutter-md py-3 font-body text-body-md text-on-surface">{s.usuario.nombre} {s.usuario.apellidos}</td>
                )}
                <td className="px-gutter-md py-3 font-body text-body-sm text-on-surface-variant tabular-nums">
                  {formatFecha(s.fechaApertura)}<br />{s.fechaCierre ? formatFecha(s.fechaCierre) : 'En curso'}
                </td>
                <td className="px-gutter-md py-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full font-label text-label-sm ${
                    s.estado === 'ABIERTA' ? 'bg-success-container text-on-success-container' : 'bg-surface-container text-on-surface-variant'}`}>
                    {s.estado === 'ABIERTA' ? 'Abierta' : 'Cerrada'}
                  </span>
                </td>
                <td className={`px-gutter-md py-3 text-right font-mono text-mono-md tabular-nums ${
                  s.diferencia === null ? 'text-on-surface-variant' : s.diferencia === 0 ? 'text-success' : 'text-error'}`}>
                  {s.diferencia === null ? '—' : formatMXN(s.diferencia)}
                </td>
                <td className="px-gutter-lg py-3 text-right">
                  <button type="button" onClick={() => onVer(s.id)}
                    className="min-h-[34px] px-3 rounded border border-outline-variant hover:bg-surface-container-low font-label text-label-sm cursor-pointer">
                    Ver corte
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function ModalDetalleSesion({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const [resumen, setResumen] = useState<ResumenCaja | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    cajaApi.resumen(id).then(({ result }) => setResumen(result)).catch((err: Error) => setError(err.message));
  }, [id]);

  return (
    <Modal titulo="Detalle de sesión" subtitulo={resumen ? `${resumen.sesion.terminal} · ${resumen.sesion.usuario.nombre}` : undefined}
      onCerrar={onCerrar} ancho="max-w-5xl">
      <div className="p-6 flex flex-col gap-gutter-lg">
        {error && <p className="font-body text-body-md text-error">{error}</p>}
        {!resumen && !error && <p className="font-body text-body-md text-on-surface-variant">Cargando…</p>}
        {resumen && <PanelResumen resumen={resumen} />}
      </div>
    </Modal>
  );
}

function Kpi({ etiqueta, valor, detalle, detalleClase = 'text-on-surface-variant' }: {
  etiqueta: string; valor: string; detalle: string; detalleClase?: string;
}) {
  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg">
      <p className="font-label text-label-md text-on-surface-variant">{etiqueta}</p>
      <p className="font-headline text-headline-md text-on-surface tabular-nums mt-2">{valor}</p>
      <p className={`font-body text-body-sm mt-1 tabular-nums ${detalleClase}`}>{detalle}</p>
    </div>
  );
}

function Fila({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <div className="p-3 flex items-center justify-between">
      <span className="font-body text-body-md text-on-surface-variant">{etiqueta}</span>
      <span className={`font-mono text-mono-md tabular-nums ${valor < 0 ? 'text-error' : 'text-on-surface'}`}>{formatMXN(valor)}</span>
    </div>
  );
}
