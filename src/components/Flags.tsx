import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { Flag } from '../lib/flags';

const STYLE = {
  critical: { icon: AlertOctagon, box: 'border-red-200 bg-red-50', icon_: 'text-red-600' },
  warning: { icon: AlertTriangle, box: 'border-amber-200 bg-amber-50', icon_: 'text-amber-600' },
  info: { icon: Info, box: 'border-slate-200 bg-white', icon_: 'text-slate-500' },
  good: { icon: CheckCircle2, box: 'border-emerald-200 bg-emerald-50', icon_: 'text-emerald-600' },
};

export function Flags({ flags }: { flags: Flag[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-slate-900">Accountant notes</h2>
      <p className="mb-3 text-xs text-slate-500">Checked automatically on every change.</p>
      {flags.length === 0 ? (
        <p className="text-sm text-slate-500">Nothing to flag. Add numbers to the plan below.</p>
      ) : (
        <ul className="space-y-2">
          {flags.map((f) => {
            const s = STYLE[f.severity];
            const Icon = s.icon;
            return (
              <li key={f.id} className={`flex gap-3 rounded-lg border p-3 ${s.box}`}>
                <Icon size={18} className={`mt-0.5 shrink-0 ${s.icon_}`} aria-hidden />
                <div>
                  <div className="text-sm font-semibold">{f.title}</div>
                  <div className="text-sm text-slate-700">{f.detail}</div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
