import { useState } from 'react';
import ErrorSummary from '../components/ErrorSummary.jsx';
import Field from '../components/Field.jsx';
import { useFormErrors } from '../hooks/useFormErrors.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { calcDeduction } from '../lib/irpf.js';
import { formatCents, parseEurToCents } from '../lib/money.js';

const pctEs = (n) => `${String(n).replace('.', ',')} %`;

/** Simulador orientativo de la deducción en el IRPF por donativos (Ley 49/2002). Solo frontend. */
export default function SimulatorPage() {
  const [amount, setAmount] = useState('');
  const [recurrent, setRecurrent] = useState(false);
  const [result, setResult] = useState(null);
  const form = useFormErrors();
  const { announce } = useStatus();

  function submit(e) {
    e.preventDefault();
    const cents = parseEurToCents(amount);
    if (cents === null || cents < 1 || cents > 100_000_000) {
      setResult(null);
      return form.fail([{ field: 'amount', message: 'El importe debe estar entre 0,01 y 1.000.000,00 EUR, con coma decimal (por ejemplo 300,50).' }]);
    }
    form.clear();
    const r = calcDeduction(cents, recurrent);
    setResult(r);
    announce(`Deducción estimada: ${formatCents(r.totalCents)}.`);
  }

  return (
    <>
      <h1>Simulador de deducción en el IRPF</h1>
      <p className="notice" role="note">Estimación orientativa con las reglas vigentes desde 2024. No sustituye el asesoramiento fiscal.</p>
      <form onSubmit={submit} noValidate>
        <ErrorSummary errors={form.errors} focusKey={form.focusKey} />
        <Field id="amount" label="Importe donado en el año en EUR" required hint="Por ejemplo 300,50" inputMode="decimal" autoComplete="off"
          value={amount} onChange={(e) => setAmount(e.target.value)} error={form.errMap.amount} />
        <div className="mb-4">
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="checkbox" className="h-6 w-6" checked={recurrent} onChange={(e) => setRecurrent(e.target.checked)} aria-describedby="recurrent-help" />
            <span>Soy donante recurrente</span>
          </label>
          <p id="recurrent-help" className="text-sm text-[#5a6362]">Has donado a la misma entidad en los tres últimos años seguidos, con un importe igual o mayor cada año.</p>
        </div>
        <button type="submit" className="btn btn-primary">Calcular deducción</button>
      </form>
      {result && (
        <section aria-labelledby="resultado" className="mt-6">
          <h2 id="resultado">Resultado</h2>
          <table className="w-full text-left">
            <caption className="sr-only">Desglose de la deducción estimada</caption>
            <thead><tr><th scope="col">Tramo</th><th scope="col" className="text-right">Base</th><th scope="col" className="text-right">Deducción</th></tr></thead>
            <tbody>
              <tr><th scope="row" className="font-normal">80 % de los primeros 250 EUR</th><td className="text-right">{formatCents(result.firstBaseCents)}</td><td className="text-right">{formatCents(result.firstCents)}</td></tr>
              <tr><th scope="row" className="font-normal">{result.restPercent} % del resto{recurrent ? ' (donante recurrente)' : ''}</th><td className="text-right">{formatCents(result.restBaseCents)}</td><td className="text-right">{formatCents(result.restCents)}</td></tr>
            </tbody>
            <tfoot><tr><th scope="row">Total de la deducción</th><td className="text-right">{formatCents(result.baseCents)}</td><td className="text-right font-bold">{formatCents(result.totalCents)}</td></tr></tfoot>
          </table>
          <p className="mt-2">Porcentaje efectivo: <strong>{pctEs(result.effectivePercent)}</strong> de lo donado.</p>
        </section>
      )}
    </>
  );
}