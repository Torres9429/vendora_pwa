import { useState } from 'react';
import { ApiError } from '../api/http';
import { useVendora } from '../context/VendoraContext';

// Envia el formulario y reparte los errores del backend por campo
export function useEnvio(onGuardado: () => void) {
  const { mostrarToast } = useVendora();
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (peticion: () => Promise<{ text: string }>) => {
    setErrores({});
    setError('');
    setEnviando(true);
    try {
      const { text } = await peticion();
      mostrarToast(text);
      onGuardado();
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrores(err.camposInvalidos);
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setEnviando(false);
    }
  };

  return { errores, error, enviando, enviar };
}
