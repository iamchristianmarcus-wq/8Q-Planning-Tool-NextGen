import { BrainCircuit, Loader2, X } from 'lucide-react';
import { Markdown } from './Markdown';

export interface InsightState {
  status: 'idle' | 'loading' | 'done' | 'error';
  text?: string;
  error?: string;
  createdAt?: string;
  planHash?: string;
  remaining?: number;
}

export function InsightsPanel({ state, stale, onClose, onRun }: { state: InsightState; stale: boolean; onClose: () => void; onRun: () => void }) {
  if (state.status === 'idle') return null;
  return (
    <section className="rounded-xl border border-brand/30 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <BrainCircuit size={18} className="text-brand" />
          <h2 className="text-sm font-bold text-slate-900">AI Insights</h2>
          {state.createdAt && state.status === 'done' && (
            <span className="text-xs text-slate-500">{new Date(state.createdAt).toLocaleString()}</span>
          )}
        </div>
        <button onClick={onClose} title="Close" className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
          <X size={16} />
        </button>
      </div>

      {state.status === 'loading' && (
        <div className="flex items-center gap-2 py-6 text-sm text-slate-600">
          <Loader2 size={16} className="animate-spin text-brand" /> Reading your plan. This can take up to 30 seconds.
        </div>
      )}

      {state.status === 'error' && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{state.error}</p>}

      {state.status === 'done' && state.text && (
        <>
          {stale && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
              The plan has changed since these insights were written.
              <button onClick={onRun} className="font-semibold text-brand hover:underline">Refresh</button>
            </div>
          )}
          <Markdown source={state.text} />
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            AI-generated from your plan. The numbers come from the app's calculations; the interpretation is the AI's. Check it before acting.
            {typeof state.remaining === 'number' && ` ${state.remaining} insight${state.remaining === 1 ? '' : 's'} left this month.`}
          </p>
        </>
      )}
    </section>
  );
}
