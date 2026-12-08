import { useSyncExternalStore } from 'react';

// Evento de Chrome/Edge/Android (no existe en Safari ni en Firefox)
interface EventoInstalacion extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// iPadOS 13+ dice ser "MacIntel", pero a diferencia de una Mac tiene pantalla tactil
export const esIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// navigator.standalone es exclusivo de iOS; display-mode es el estandar (Android / escritorio)
export const estaInstalada = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;

// beforeinstallprompt puede llegar antes de que React monte: se escucha desde que carga el modulo
let diferido: EventoInstalacion | null = null;
const suscriptores = new Set<() => void>();
const avisar = () => suscriptores.forEach((f) => f());

window.addEventListener('beforeinstallprompt', (event) => {
  // Evita el mini-banner automatico; se guarda para lanzarlo desde nuestro boton
  event.preventDefault();
  diferido = event as EventoInstalacion;
  avisar();
});

// Se dispara al terminar la instalacion (por nuestro boton o por el menu del navegador)
window.addEventListener('appinstalled', () => {
  diferido = null;
  avisar();
});

const suscribir = (f: () => void) => {
  suscriptores.add(f);
  return () => {
    suscriptores.delete(f);
  };
};

export function useInstalacion() {
  const evento = useSyncExternalStore(suscribir, () => diferido);
  const instalada = estaInstalada();

  const instalar = async (): Promise<'accepted' | 'dismissed' | null> => {
    if (!evento) return null;
    await evento.prompt();
    const { outcome } = await evento.userChoice;
    // El evento solo sirve una vez; si el navegador vuelve a ofrecerla, mandara otro
    diferido = null;
    avisar();
    return outcome;
  };

  return {
    // Android / Chrome / Edge: hay dialogo nativo
    puedeInstalar: !!evento && !instalada,
    // iPhone / iPad: Safari nunca dispara beforeinstallprompt, se instala desde Compartir
    mostrarGuiaIOS: !evento && !instalada && esIOS(),
    instalar,
  };
}
