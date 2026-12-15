import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';

// Prueba de humo: la aplicación monta y muestra el encabezado principal.
describe('App', () => {
  it('muestra el h1', () => {
    render(<MemoryRouter><App /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1, name: 'Donaciones' })).toBeInTheDocument();
  });
});