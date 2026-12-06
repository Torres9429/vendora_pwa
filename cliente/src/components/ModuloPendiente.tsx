import { NAV_ITEMS } from '../config/modules';
import type { ModuleId } from '../types';

// Marcador temporal mientras se construye cada modulo
export function ModuloPendiente({ id }: { id: ModuleId }) {
  const item = NAV_ITEMS.find((n) => n.id === id);
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
      <span className="material-symbols-outlined text-[40px] text-secondary" aria-hidden="true">
        {item?.icon ?? 'construction'}
      </span>
      <h1 className="font-headline text-headline-md text-on-surface">{item?.label ?? id}</h1>
      <p className="font-body text-body-md text-on-surface-variant">Este módulo se conectará en el siguiente paso.</p>
    </section>
  );
}
