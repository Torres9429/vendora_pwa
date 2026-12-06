import { LoginView } from './components/LoginView';
import { ModuloPendiente } from './components/ModuloPendiente';
import { Shell } from './components/Shell';
import { VendoraProvider, useVendora } from './context/VendoraContext';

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

  // Cada modulo se ira reemplazando por su vista real
  return (
    <Shell>
      <ModuloPendiente id={activeModule} />
    </Shell>
  );
}

export default function App() {
  return (
    <VendoraProvider>
      <ActiveScreen />
    </VendoraProvider>
  );
}
