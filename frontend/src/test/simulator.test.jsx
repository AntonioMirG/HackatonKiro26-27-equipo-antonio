import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { axe } from 'vitest-axe';
import SimulatorPage from '../pages/SimulatorPage.jsx';

afterEach(cleanup);
const setup = () => render(<MemoryRouter><SimulatorPage /></MemoryRouter>);

describe('SimulatorPage', () => {
  it('muestra el desglose con el 40 % si no es recurrente', async () => {
    const user = userEvent.setup();
    const { container } = setup();
    await user.type(screen.getByLabelText(/Importe donado/), '1.000,00');
    await user.click(screen.getByRole('button', { name: 'Calcular deducción' }));
    expect(screen.getByRole('row', { name: /40 % del resto.*750,00 EUR.*300,00 EUR/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Total de la deducción.*500,00 EUR/ })).toBeInTheDocument();
    expect((await axe(container)).violations).toHaveLength(0);
  });

  it('usa el 45 % si es donante recurrente', async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByLabelText(/Importe donado/), '1000');
    await user.click(screen.getByLabelText('Soy donante recurrente'));
    await user.click(screen.getByRole('button', { name: 'Calcular deducción' }));
    expect(screen.getByRole('row', { name: /45 % del resto.*337,50 EUR/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Total de la deducción.*537,50 EUR/ })).toBeInTheDocument();
  });

  it('avisa si el importe no es válido y no calcula', async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByLabelText(/Importe donado/), 'abc');
    await user.click(screen.getByRole('button', { name: 'Calcular deducción' }));
    expect(screen.getByRole('heading', { name: /error/i })).toBeInTheDocument();
    expect(screen.queryByText('Resultado')).toBeNull();
  });
});