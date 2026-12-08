import { useEffect } from 'react';
import type { ReactNode } from 'react';

interface ModalProps {
  titulo: string;
  subtitulo?: string;
  onCerrar: () => void;
  children: ReactNode;
  // Clase de ancho maximo (max-w-md, max-w-lg, max-w-4xl...)
  ancho?: string;
  // Encabezado verde como el POS del ejemplo
  destacado?: boolean;
}

// Misma estructura de modal que el ejemplo; Escape cierra
export function Modal({ titulo, subtitulo, onCerrar, children, ancho = 'max-w-md', destacado = false }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4 no-imprimir-fondo">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`w-full ${ancho} max-h-[90vh] bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col`}
      >
        <div
          className={`px-6 py-4 border-b border-outline-variant flex items-center justify-between no-imprimir ${
            destacado ? 'bg-primary text-on-primary' : ''
          }`}
        >
          <div>
            <h2 className={`font-headline text-headline-sm ${destacado ? '' : 'text-on-surface'}`}>{titulo}</h2>
            {subtitulo && (
              <p className={`font-body text-body-sm ${destacado ? 'opacity-85' : 'text-on-surface-variant'}`}>{subtitulo}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className={`min-h-[36px] min-w-[36px] rounded flex items-center justify-center cursor-pointer ${
              destacado ? 'hover:bg-primary-container' : 'hover:bg-surface-container-low'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// Clases comunes de formularios (mismas del ejemplo)
export const inputClass =
  'min-h-[42px] px-3 rounded border border-outline-variant bg-surface font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary';
export const botonPrimario =
  'inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
export const botonAcento =
  'inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded bg-accent text-on-accent hover:opacity-90 font-label text-label-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
export const botonSecundario =
  'inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low font-label text-label-lg cursor-pointer disabled:opacity-40';
