import { useState } from 'react';
import { quarterLabel } from './lib/quarters';
import type { Plan, Task } from './lib/types';
import { closeQuarter, empty } from './lib/close';
import { newId } from './lib/sample';
import { computePlan } from './lib/engine';
export function Execution({ plan: p, set }: { plan: Plan; set: (p: Plan) => void }) {
  const [a, A] = useState<Record<string, string>>({}),
    [note, N] = useState(''),
    [err, E] = useState('');
  const [kind, K] = useState<'cost' | 'revenue'>('revenue'),
    [units, U] = useState(1),
    [price, P] = useState(0),
    [q, Q] = useState(0);
  const label = (i: number) => quarterLabel(p.start, i);
  const risks = p.risks ?? [];
  const items = p.milestones
    .flatMap((m) => m.values.flatMap((v, i) => (v.trim() ? [{ m, v, i }] : [])))
    .sort((a, b) => a.i - b.i);
  const due = items.filter(({ m, i }) => m.tasks?.[i]?.status !== 'Done' && i === 0).length;
  const projected = computePlan(p.openingCash, p.lines).quarters[0].endCash;
  return (
    <section className="exec rounded-xl border border-slate-200 bg-white px-4 text-sm">
      <details>
        <summary>Execution · {due} open this quarter</summary>
        <p>
          Enter milestones in the grid below. Assign an owner and link any funding round that depends on the
          outcome.
        </p>
        {items.map(({ m, v, i }) => {
          const t = m.tasks?.[i] ?? empty();
          const change = (x: Partial<Task>) =>
            set({
              ...p,
              milestones: p.milestones.map((r) =>
                r !== m
                  ? r
                  : {
                      ...m,
                      tasks: Array.from({ length: 8 }, (_, j) =>
                        j === i ? { ...t, ...x } : (r.tasks?.[j] ?? empty()),
                      ),
                    },
              ),
            });
          return (
            <div className="flex flex-wrap gap-2 items-center" key={m.id + i}>
              <span className="flex-1 min-w-48">
                {label(i)} · {v}
              </span>
              <input
                aria-label={'Owner of ' + v}
                placeholder="Owner"
                maxLength={80}
                value={t.owner}
                onChange={(e) => change({ owner: e.target.value })}
              />
              <input
                aria-label={'Due date for ' + v}
                type="date"
                value={t.due}
                onChange={(e) => change({ due: e.target.value })}
              />
              <select
                aria-label={'Status of ' + v}
                value={t.status}
                onChange={(e) => change({ status: e.target.value })}
              >
                {['Planned', 'In progress', 'Blocked', 'Done', 'Missed'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <select
                aria-label={'Funding dependent on ' + v}
                value={t.fundingId}
                onChange={(e) => change({ fundingId: e.target.value })}
              >
                <option value="">No linked round</option>
                {p.lines
                  .filter((l) => l.kind === 'funding')
                  .map((l) => (
                    <option value={l.id} key={l.id}>
                      {l.label}
                    </option>
                  ))}
              </select>
            </div>
          );
        })}
      </details>
      <details>
        <summary>Assumptions and evidence · {risks.length}</summary>
        {risks.map((r, i) => {
          const change = (x: Partial<typeof r>) =>
            set({ ...p, risks: risks.map((b, j) => (i === j ? { ...b, ...x } : b)) });
          return (
            <div key={i} className="flex flex-wrap gap-2">
              {(['claim', 'evidence'] as const).map((k) => (
                <input
                  key={k}
                  className="flex-1"
                  aria-label={k}
                  placeholder={k === 'claim' ? 'What must be true?' : 'Evidence so far'}
                  maxLength={240}
                  value={r[k]}
                  onChange={(e) => change({ [k]: e.target.value })}
                />
              ))}
              <select
                aria-label="Confidence"
                value={r.confidence}
                onChange={(e) => change({ confidence: e.target.value })}
              >
                {['Low', 'Medium', 'High'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <button onClick={() => set({ ...p, risks: risks.filter((x) => x !== r) })}>Remove</button>
            </div>
          );
        })}
        <button
          disabled={risks.length >= 30}
          onClick={() => set({ ...p, risks: [...risks, { claim: '', evidence: '', confidence: 'Low' }] })}
        >
          + Add assumption
        </button>
      </details>
      <details>
        <summary>Estimate sales or payroll</summary>
        <div className="flex flex-wrap items-end gap-3">
          <select aria-label="Estimate type" value={kind} onChange={(e) => K(e.target.value as typeof kind)}>
            <option value="revenue">Monthly subscribers</option>
            <option value="cost">Employees</option>
          </select>
          <label>
            Count{' '}
            <input className="w-20" type="number" min="0" value={units} onChange={(e) => U(+e.target.value)} />
          </label>
          <label>
            {kind === 'cost' ? 'Monthly cost per hire' : 'Monthly price'}{' '}
            <input className="w-28" type="number" min="0" value={price} onChange={(e) => P(+e.target.value)} />
          </label>
          <select aria-label="Start quarter" value={q} onChange={(e) => Q(+e.target.value)}>
            {Array.from({ length: 8 }, (_, i) => (
              <option value={i} key={i}>
                {label(i)}
              </option>
            ))}
          </select>
          <button
            disabled={
              p.lines.length >= 40 ||
              !Number.isInteger(units) ||
              units <= 0 ||
              price <= 0 ||
              units * price * 3 > 1e12
            }
            onClick={() =>
              set({
                ...p,
                lines: [
                  ...p.lines,
                  {
                    kind,
                    id: newId(),
                    label: (kind === 'cost' ? 'Payroll ' : 'Sales ') + units + ' × ' + price + ' × 3',
                    values: Array.from({ length: 8 }, (_, i) =>
                      i < q ? 0 : Math.round(units * price * 300) / 100,
                    ),
                  },
                ],
              })
            }
          >
            Add {units * price * 3} {p.currency} per quarter
          </button>
        </div>
        <p>Creates an editable line from the selected quarter through the end of the plan.</p>
      </details>
      <details>
        <summary>
          Review {label(0)} and roll forward · {p.reviews?.length ?? 0} archived
        </summary>
        <p>
          Enter cash received and paid in {p.currency}. Use zero for missed receipts. Check milestone statuses
          above before closing.
        </p>
        {p.lines.map((l) => (
          <label key={l.id} className="flex flex-wrap justify-between items-center gap-2">
            {l.label} · planned {l.values[0]}
            <input
              aria-label={'Actual ' + l.label}
              placeholder="Actual"
              type="number"
              value={a[l.id] ?? ''}
              onChange={(e) => A({ ...a, [l.id]: e.target.value })}
            />
          </label>
        ))}
        <textarea
          className="w-full"
          aria-label="Review notes"
          maxLength={4000}
          placeholder="What changed? Which assumptions failed? What will you do next?"
          value={note}
          onChange={(e) => N(e.target.value)}
        />
        <button
          onClick={() => {
            try {
              const next = closeQuarter(p, a, note);
              if (
                confirm(
                  'Closing cash ' +
                    next.openingCash +
                    ' ' +
                    p.currency +
                    ' vs planned ' +
                    projected +
                    '. Archive ' +
                    label(0) +
                    ' and append a blank quarter? This cannot be undone.',
                )
              )
                set(next);
            } catch (e) {
              E(String(e));
            }
          }}
        >
          Check closing balance and roll forward
        </button>
        <span role="alert">{err}</span>
        {p.reviews?.map((r, i) => (
          <details key={i}>
            <summary>
              {r.period} · {r.opening} → {r.closing} {r.currency}
            </summary>
            {r.rows.map((x, j) => (
              <p key={j}>
                {x.label} · planned {x.planned} · actual {x.actual} · variance {x.actual - x.planned}
              </p>
            ))}
            {r.outcomes.map((o, j) => (
              <p key={j}>{o}</p>
            ))}
            <p>{r.notes}</p>
          </details>
        ))}
      </details>
    </section>
  );
}
