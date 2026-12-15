import { Routes, Route } from 'react-router-dom';

/** Marcador inicial: las páginas reales se añaden en las tareas 11 a 15. */
export default function App() {
  return (
    <Routes>
      <Route path="*" element={<main id="contenido"><h1>Donaciones</h1></main>} />
    </Routes>
  );
}