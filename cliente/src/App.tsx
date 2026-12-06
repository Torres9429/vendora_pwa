import type { ComponentType } from 'react';
import { CashRegisterView } from './components/CashRegisterView';
import { BrandsView, CategoriesView } from './components/CatalogViews';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { LoginView } from './components/LoginView';
import { ModuloPendiente } from './components/ModuloPendiente';
import { ProductsView } from './components/ProductsView';
import { ReportsView } from './components/ReportsView';
import { SalesView } from './components/SalesView';
import { SettlementsView } from './components/SettlementsView';
import { Shell } from './components/Shell';
import { UsersView } from './components/UsersView';
import { VendoraProvider, useVendora } from './context/VendoraContext';
import type { ModuleId } from './types';

// Pantalla de cada modulo; los que faltan muestran "Modulo pendiente"
const PANTALLAS: Partial<Record<ModuleId, ComponentType>> = {
  dashboard: DashboardView,
  caja: CashRegisterView,
  ventas: SalesView,
  productos: ProductsView,
  marcas: BrandsView,
  categorias: CategoriesView,
  inventario: InventoryView,
  liquidaciones: SettlementsView,
  reportes: ReportsView,
  usuarios: UsersView,
};

function ActiveScreen() {
  const { usuario, cargandoSesion, activeModule, toast } = useVendora();

  if (cargandoSesion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <p className="font-body text-body-md text-on-surface-variant">Cargando…</p>
      </div>
    );
  }

  if (!usuario) {
    return (
      <>
        <LoginView />
        {toast && (
          <div role="status" aria-live="polite"
            className="fixed bottom-5 right-5 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-md font-label text-label-md shadow-lg">
            {toast.mensaje}
          </div>
        )}
      </>
    );
  }

  const Pantalla = PANTALLAS[activeModule];
  return <Shell>{Pantalla ? <Pantalla /> : <ModuloPendiente id={activeModule} />}</Shell>;
}

export default function App() {
  return (
    <VendoraProvider>
      <ActiveScreen />
    </VendoraProvider>
  );
}
