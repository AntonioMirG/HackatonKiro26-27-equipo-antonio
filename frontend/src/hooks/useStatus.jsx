import { createContext, useCallback, useContext, useState } from 'react';

const StatusContext = createContext({ announce: () => {} });

/**
 * Proporciona la región aria-live única de la aplicación. Los mensajes se anuncian sin mover el foco.
 */
export function StatusProvider({ children }) {
  const [message, setMessage] = useState('');
  const announce = useCallback((text) => {
    // Vaciar y volver a escribir hace que el lector repita mensajes iguales.
    setMessage('');
    setTimeout(() => setMessage(text), 50);
  }, []);
  return (
    <StatusContext.Provider value={{ announce }}>
      {children}
      <div role="status" aria-live="polite" className="sr-only">{message}</div>
    </StatusContext.Provider>
  );
}

/** @returns {{announce: (text: string) => void}} */
export const useStatus = () => useContext(StatusContext);