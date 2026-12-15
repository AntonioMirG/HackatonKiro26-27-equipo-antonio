import { useCallback, useEffect, useState } from 'react';

/**
 * Carga datos al montar y permite reintentar.
 * @param {() => Promise<any>} loader
 * @param {any[]} [deps] Dependencias que vuelven a lanzar la carga.
 * @returns {{data: any, error: Error | null, loading: boolean, reload: () => void}}
 */
export function useLoad(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: useCallback(() => setTick((t) => t + 1), []) };
}