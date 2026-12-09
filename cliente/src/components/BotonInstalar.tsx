import { useState } from 'react';
import { useVendora } from '../context/VendoraContext';
import { useInstalacion } from '../hooks/useInstalacion';
import { Modal } from './Modal';

// Instalar la PWA: dialogo nativo en Android/Chrome/Edge, guia manual en iPhone/iPad
export function BotonInstalar({ claro = false }: { claro?: boolean }) {
  const { mostrarToast } = useVendora();
  const { puedeInstalar, mostrarGuiaIOS, instalar } = useInstalacion();
  const [guiaAbierta, setGuiaAbierta] = useState(false);

  if (!puedeInstalar && !mostrarGuiaIOS) return null;

  const alClic = async () => {
    if (mostrarGuiaIOS) {
      setGuiaAbierta(true);
      return;
    }
    const resultado = await instalar();
    if (resultado === 'accepted') mostrarToast('Instalando Vendora… búscala en tu pantalla de inicio.');
  };

  return (
    <>
      <button type="button" onClick={alClic}
        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full border font-label text-label-sm whitespace-nowrap cursor-pointer ${
          claro ? 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low' : 'border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container'
        }`}>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">install_mobile</span>
        <span>Instalar app</span>
      </button>

      {guiaAbierta && (
        <Modal titulo="Instalar en iPhone / iPad" onCerrar={() => setGuiaAbierta(false)}>
          <div className="p-6 flex flex-col gap-3 font-body text-body-md text-on-surface">
            <ol className="list-decimal pl-5 flex flex-col gap-2">
              <li>
                Abre esta página en <b>Safari</b>.
              </li>
              <li>
                Toca el botón <b>Compartir</b>{' '}
                <span className="material-symbols-outlined text-[18px] align-middle" aria-hidden="true">ios_share</span>{' '}
                en la barra de Safari.
              </li>
              <li>
                Elige <b>«Agregar a inicio»</b> y confirma.
              </li>
            </ol>
            <p className="font-body text-body-sm text-on-surface-variant">
              En iPhone la app instalada guarda sus datos aparte de Safari: inicia sesión una vez dentro de la app,
              con internet, para que descargue el catálogo y puedas vender sin conexión.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
