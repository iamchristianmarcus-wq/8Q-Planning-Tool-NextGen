import type { Analysis } from '../lib/engine';
import { compact, money } from '../lib/format';
import { monthLabel } from '../lib/quarters';
import type { FundraisingSettings, Plan } from '../lib/types';
import { AmountInput } from './AmountInput';
import { InfoButton } from './Guide';

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <div className="flex justify-between text-xs">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="num font-semibold text-slate-900">{value} {unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-brand" />
    </label>
  );
}

export function FundraisingPanel({ plan, analysis, onChange }: { plan: Plan; analysis: Analysis; onChange: (f: FundraisingSettings) => void }) {
  const f = plan.fundraising;
  const r = analysis.fundraising;
  const c = plan.currency;
  const set = (patch: Partial<FundraisingSettings>) => onChange({ ...f, ...patch });
  const talksNow = r.startTalksMonth !== null && r.startTalksMonth <= 0;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-slate-900">Fundraising</h2>
      <p className="text-xs text-slate-500">Worked out from your plan. Change the assumptions to test alternatives.</p>

      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">How much to raise <InfoButton topic="raise-amount" /></div>
          <div className="num mt-1 text-3xl font-bold text-brand-dark">{r.raiseTarget > 0 ? money(r.raiseTarget, c) : 'No raise needed for burn'}</div>
          {r.raiseTarget > 0 && (
            <p className="num mt-1 text-xs text-slate-600">
              {compact(r.postRaiseBurn)}/month × {f.targetRunwayMonths} months = {compact(r.base)}, + {f.bufferPct}% buffer ({compact(r.buffer)})
            </p>
          )}
          <div className="mt-4 space-y-3">
            <label className="block">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">Net burn after the round, per month <InfoButton topic="burn" /></span>
                {r.burnFromPlan ? (
                  <span className="text-slate-500">from plan (avg. last 4 quarters)</span>
                ) : (
                  <button onClick={() => set({ postRaiseBurn: null })} className="font-medium text-brand hover:underline">Use plan average</button>
                )}
              </div>
              <AmountInput label="Net burn after the round" value={r.postRaiseBurn} onChange={(v) => set({ postRaiseBurn: v })} className="mt-1" />
            </label>
            <Slider label="Runway the round should buy" value={f.targetRunwayMonths} min={12} max={30} step={1} unit="months" onChange={(v) => set({ targetRunwayMonths: v })} />
            <Slider label="Buffer for things that slip" value={f.bufferPct} min={0} max={50} step={5} unit="%" onChange={(v) => set({ bufferPct: v })} />
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">When to start investor talks <InfoButton topic="raise-timing" /></div>
          {r.securedCashOutMonth === null ? (
            <>
              <div className="mt-1 text-3xl font-bold text-emerald-700">No deadline in the plan</div>
              <p className="mt-1 text-xs text-slate-600">Secured money lasts through the plan. Start talks at least {f.leadMonths} months before you need new money.</p>
            </>
          ) : (
            <>
              <div className={`mt-1 text-3xl font-bold ${talksNow ? 'text-red-700' : 'text-slate-900'}`}>
                {talksNow ? 'Now' : `By ${monthLabel(plan.start, r.startTalksMonth!)}`}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Cash runs out in {monthLabel(plan.start, r.securedCashOutMonth)} on secured money only <InfoButton topic="secured-money" />, minus {f.leadMonths} months of lead time.
              </p>
            </>
          )}
          <div className="mt-4 space-y-3">
            <Slider label="Lead time: first investor talk to money in the bank" value={f.leadMonths} min={3} max={18} step={1} unit="months" onChange={(v) => set({ leadMonths: v })} />
            <p className="text-xs text-slate-500">Early-stage rounds often take 9 months or more from first conversation to cash. Set this to fit your market and network.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
