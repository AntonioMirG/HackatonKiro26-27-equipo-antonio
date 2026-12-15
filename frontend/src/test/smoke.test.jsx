import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { axe } from 'vitest-axe';
import App from '../App.jsx';
import Field from '../components/Field.jsx';

describe('App', () => {
  it('muestra el h1 y el pie legal en la página 404', () => {
    render(<MemoryRouter initialEntries={['/no-existe']}><App /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Aviso legal' })).toHaveAttribute('href', '/aviso-legal');
    expect(screen.getByRole('link', { name: 'Política de privacidad' })).toHaveAttribute('href', '/privacidad');
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toBeInTheDocument();
  });
});

describe('Field', () => {
  it('asocia etiqueta, error y obligatorio sin infracciones de accesibilidad', async () => {
    const { container } = render(<Field id="nif" label="NIF" required error="El NIF no es válido." defaultValue="" />);
    const input = screen.getByLabelText(/NIF/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Error: El NIF no es válido.');
    expect(screen.getByText('(obligatorio)')).toBeInTheDocument();
    expect((await axe(container)).violations).toHaveLength(0);
  });
});