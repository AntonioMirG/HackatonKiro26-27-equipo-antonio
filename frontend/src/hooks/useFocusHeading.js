import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Al navegar: pone el título del documento según el h1 y mueve el foco al h1 (req. 15.12).
 */
export function useFocusHeading() {
  const { pathname } = useLocation();
  useEffect(() => {
    const id = setTimeout(() => {
      const h1 = document.querySelector('main h1');
      if (!h1) return;
      document.title = `${h1.textContent} · Donaciones`;
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: false });
    }, 0);
    return () => clearTimeout(id);
  }, [pathname]);
}