import { RotateCcw } from 'lucide-react';
import { NO_SCENARIO } from '../lib/sample';
import type { Scenario } from '../lib/types';

interface Dial {
  key: keyof Scenario;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}

const DIALS: Dial[] = [
  { key: 'revenueDelayQ', label: 'Revenue arrives later', min: 0, max: 4, step: 1, format: (v) => (v === 0 ? 'on plan' : `+${v} quarter${v > 1 ? 's' : ''}`) },
  { key: 'revenueChangePct', label: 'Revenue size', min: -100, max: 100, step: 5, format: (v) => (v === 0 ? 'on plan' : `${v > 0 ? '+' : ''}${v}%`) },
  { key: 'costChangePct', label: 'Costs', min: -50, max: 100, step: 5, format: (v) => (v === 0 ? 'on plan' : `${v > 0 ? '+' : ''}${v}%`) },
  { key: 'fundingDelayQ', label: 'Unsecured money arrives later', min: 0, max: 4, step: 1, format: (v) => (v === 0 ? 'on plan' : `+${v} quarter${v > 1 ? 's' : ''}`) },
];

export function ScenarioPanel({ scenario, onChange }: { scenario: Scenario; onChange: (s: Scenario) => void }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Stress test</h2>
          <p className="text-xs text-slate-500">What if things go slower or cost more? Your plan stays untouched.</p>
        </div>
        <button onClick={() => onChange({ ...NO_SCENARIO })} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100">
          <RotateCcw size={12} /> Reset
        </button>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {DIALS.map((d) => (
          <label key={d.key} className="block">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">{d.label}</span>
              <span className={`num font-semibold ${scenario[d.key] === 0 ? 'text-slate-400' : 'text-rose-700'}`}>{d.format(scenario[d.key])}</span>
            </div>
            <input
              type="range"
              min={d.min}
              max={d.max}
              step={d.step}
              value={scenario[d.key]}
              onChange={(e) => onChange({ ...scenario, [d.key]: Number(e.target.value) })}
              className="mt-1 w-full accent-rose-600"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
