import { useState } from 'react';
import { formatMXN } from '../utils/format';

// Graficas sencillas con divs (como el ejemplo): una sola serie en el color primario,
// tooltip al pasar el mouse y la tabla de datos al lado en cada pantalla.

export interface PuntoDia {
  etiqueta: string;
  // Etiqueta corta del eje (se muestran solo algunas para no encimarse)
  eje: string;
  valor: number;
  detalle: string;
}

export function BarrasPorDia({ puntos, alto = 180 }: { puntos: PuntoDia[]; alto?: number }) {
  const [activo, setActivo] = useState<number | null>(null);
  const max = Math.max(...puntos.map((p) => p.valor), 0);
  // Cada cuantas barras se rotula el eje
  const paso = Math.max(1, Math.ceil(puntos.length / 8));

  if (max === 0) {
    return <p className="font-body text-body-sm text-on-surface-variant py-8 text-center">Sin ventas en el periodo.</p>;
  }

  const punto = activo !== null ? puntos[activo] : null;

  return (
    <div className="relative" onMouseLeave={() => setActivo(null)}>
      <div className="flex items-stretch gap-[2px] border-b border-outline-variant" style={{ height: alto }} role="img"
        aria-label={`Ventas por día, máximo ${formatMXN(max)}`}>
        {puntos.map((p, i) => (
          <div key={p.etiqueta} className="flex-1 flex flex-col justify-end h-full cursor-default" onMouseEnter={() => setActivo(i)}>
            <div
              className={`w-full rounded-t-[4px] ${activo === null || activo === i ? 'bg-primary' : 'bg-primary/40'}`}
              style={{ height: p.valor > 0 ? `max(${(p.valor / max) * 100}%, 2px)` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-[2px] mt-1">
        {puntos.map((p, i) => (
          <span key={p.etiqueta} className="flex-1 text-center font-body text-[10px] text-on-surface-variant tabular-nums overflow-visible whitespace-nowrap">
            {i % paso === 0 ? p.eje : ''}
          </span>
        ))}
      </div>
      {punto && activo !== null && (
        <div
          className="absolute -top-2 z-10 pointer-events-none bg-inverse-surface text-inverse-on-surface rounded px-3 py-2 shadow-lg font-body text-body-sm tabular-nums -translate-x-1/2 -translate-y-full"
          style={{ left: `${((activo + 0.5) / puntos.length) * 100}%` }}
        >
          <p className="font-label text-label-md">{punto.etiqueta}</p>
          <p>{formatMXN(punto.valor)}</p>
          <p className="opacity-80">{punto.detalle}</p>
        </div>
      )}
    </div>
  );
}

export interface FilaRanking {
  id: number;
  etiqueta: string;
  secundaria?: string;
  valor: number;
  texto: string;
  detalle?: string;
}

// Barras horizontales para rankings (marcas, productos)
export function BarrasRanking({ filas }: { filas: FilaRanking[] }) {
  const max = Math.max(...filas.map((f) => f.valor), 0);
  if (filas.length === 0 || max === 0) {
    return <p className="font-body text-body-sm text-on-surface-variant py-4">Sin datos en el periodo.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {filas.map((f) => (
        <li key={f.id} className="group" title={f.detalle}>
          <div className="flex items-baseline justify-between gap-2 font-body text-body-sm">
            <span className="text-on-surface truncate">
              {f.etiqueta}
              {f.secundaria && <span className="text-on-surface-variant"> · {f.secundaria}</span>}
            </span>
            <span className="font-mono tabular-nums text-on-surface shrink-0">{f.texto}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-surface-container">
            <div className="h-2 rounded-full bg-primary group-hover:bg-primary-container" style={{ width: `${(f.valor / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
