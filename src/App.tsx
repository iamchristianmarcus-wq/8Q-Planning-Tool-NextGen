import {
  BookOpen,
  BrainCircuit,
  Download,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  MoreHorizontal,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { CashChart } from './components/CashChart';
import { Flags } from './components/Flags';
import { type InsightState, InsightsPanel } from './components/InsightsPanel';
import { Kpis } from './components/Kpis';
import { PlanGrid } from './components/PlanGrid';
import { ScenarioPanel } from './components/ScenarioPanel';
import { AmountInput } from './components/AmountInput';
import { useConfirm } from './components/ConfirmDialog';
import { FundraisingPanel } from './components/FundraisingPanel';
import { GuideProvider, useGuide } from './components/Guide';
import { analyze } from './lib/engine';
import { planToCsv } from './lib/exportCsv';
import { buildFlags } from './lib/flags';
import { currentQuarter } from './lib/quarters';
import { blankPlan, examplePlan } from './lib/sample';
import { sanitizePlan } from './lib/sanitize';
import { Gate, useSave, type Account } from './Account';
import { Execution } from './Execution';
import { CURRENCIES, type Currency, type Plan } from './lib/types';

/** Cheap fingerprint to tell whether the plan changed since the last AI insight. */
function fingerprint(plan: Plan): string {
  const s = JSON.stringify(plan);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return String(h);
}

function download(filename: string, content: string | Blob, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'plan';

export default function App() {
  return (
    <GuideProvider>
      <Gate>{(a) => <Planner key={a.session.user.id} account={a} />}</Gate>
    </GuideProvider>
  );
}

function Planner({ account }: { account: Account }) {
  const openGuide = useGuide();
  const [plan, setPlan] = useState(account.initial);
  const status = useSave(account, plan);
  const [epoch, bump] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [insight, setInsight] = useState<InsightState>({ status: 'idle' });
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();
  const fileInput = useRef<HTMLInputElement>(null);
  const demo = import.meta.env.VITE_DEMO === '1';

  const analysis = useMemo(() => analyze(plan), [plan]);
  const flags = useMemo(() => buildFlags(plan, analysis), [plan, analysis]);
  const hash = useMemo(() => fingerprint(plan), [plan]);

  const update = (fn: (p: Plan) => Plan) => setPlan((p) => fn(p));

  const replacePlan = async (next: Plan, message: string) => {
    setMenuOpen(false);
    if (!(await confirm(message, { confirmLabel: 'Replace plan', danger: true }))) return;
    setInsight({ status: 'idle' });
    bump((x) => x + 1);
    setPlan(next);
  };

  const importFile = async (file: File) => {
    try {
      if (file.size > 2000000) throw Error('Size');
      const raw = JSON.parse(await file.text());
      if (raw.version !== 1 || raw.lines?.length > 40 || raw.milestones?.length > 15 || raw.risks?.length > 30)
        throw Error('Unsupported file');
      const parsed = sanitizePlan(raw);
      if (
        !parsed ||
        parsed.lines.length !== raw.lines.length ||
        new Set(parsed.lines.map((l) => l.id)).size !== parsed.lines.length ||
        new Set(parsed.milestones.map((m) => m.id)).size !== parsed.milestones.length
      )
        throw new Error('not a plan');
      await replacePlan(parsed, `Replace the current plan with "${parsed.company}"?`);
    } catch {
      setNotice('That file is not an 8Q plan. Use a file saved with "Save plan file".');
    }
  };

  const copy = async (text: string, done: string) => {
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(text);
      setNotice(done);
    } catch {
      setNotice('Copying was blocked by the browser.');
    }
  };

  const runInsights = async () => {
    if (demo) {
      setInsight({
        status: 'error',
        error:
          'This is a test version without the server, so AI Insights is switched off. Everything else works, with cloud saving.',
      });
      return;
    }
    if (
      !window.confirm(
        'Send this forecast, milestone text, evidence and assumptions to the configured AI provider? Leave out confidential details.',
      )
    )
      return;
    setInsight({ status: 'loading' });
    try {
      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + account.session.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: {
            ...plan,
            reviews: undefined,
            milestones: plan.milestones.map(({ id, label, values }) => ({ id, label, values })),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message =
          res.status === 404
            ? 'AI Insights runs on the server. Start the app with `netlify dev`, or use the deployed site.'
            : (data.error as string) || `AI Insights failed (${res.status}).`;
        setInsight({ status: 'error', error: message });
        return;
      }
      const next: InsightState = {
        status: 'done',
        text: data.insights,
        createdAt: new Date().toISOString(),
        planHash: hash,
        remaining: data.remaining,
      };
      setInsight(next);
    } catch {
      setInsight({ status: 'error', error: 'Could not reach the server. Check your connection and try again.' });
    }
  };

  const yearOptions = Array.from({ length: 16 }, (_, i) => currentQuarter().year - 10 + i);
  if (!yearOptions.includes(plan.start.year)) yearOptions.unshift(plan.start.year);

  const menuItem = 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50';

  return (
    <div className="min-h-screen pb-16">
      {confirmDialog}
      <header className="md:sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-dark text-sm font-black text-white">
            8Q
          </div>
          <input
            aria-label="Company name"
            value={plan.company}
            maxLength={80}
            onChange={(e) => update((p) => ({ ...p, company: e.target.value }))}
            className="min-w-0 flex-1 rounded-md border border-transparent px-2 py-1 text-lg font-bold hover:border-slate-200 focus:border-brand focus:outline-none"
          />
          {status}
          <button
            onClick={() => openGuide()}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BookOpen size={16} /> <span className="hidden sm:inline">Founder guide</span>
          </button>
          <button
            onClick={runInsights}
            disabled={!plan.lines.some((l) => l.values.some(Boolean)) || insight.status === 'loading'}
            className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark disabled:opacity-60"
          >
            <BrainCircuit size={16} /> {insight.status === 'loading' ? 'Thinking...' : 'AI Insights'}
          </button>
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="More"
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
            >
              <MoreHorizontal size={16} />
            </button>
            {menuOpen && (
              <div
                className="absolute right-0 z-40 mt-1 w-56 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                onMouseLeave={() => setMenuOpen(false)}
              >
                {demo ? (
                  <>
                    <button
                      className={menuItem}
                      onClick={() =>
                        copy(
                          planToCsv(plan, analysis).replace(/\r\n/g, '\n'),
                          'Copied as CSV. Paste into Excel, Numbers or Google Sheets.',
                        )
                      }
                    >
                      <FileSpreadsheet size={14} /> Copy for Excel (CSV)
                    </button>
                    <button
                      className={menuItem}
                      onClick={() =>
                        copy(
                          JSON.stringify(plan, null, 2),
                          'Plan copied. Paste it into a text file and save it as .json to open it later.',
                        )
                      }
                    >
                      <Download size={14} /> Copy plan file
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className={menuItem}
                      onClick={async () => {
                        setMenuOpen(false);
                        try {
                          const { workbook } = await import('./lib/xlsx');
                          const b = await workbook(plan, analysis);
                          download(slug(plan.company) + '-8q.xlsx', b, b.type);
                        } catch {
                          setNotice('Excel export failed. Save a JSON copy and retry.');
                        }
                      }}
                    >
                      <FileSpreadsheet size={14} /> Excel snapshot (.xlsx)
                    </button>
                    <button
                      className={menuItem}
                      onClick={() => {
                        download(`${slug(plan.company)}-8q.csv`, planToCsv(plan, analysis), 'text/csv');
                        setMenuOpen(false);
                      }}
                    >
                      <FileSpreadsheet size={14} /> Export for Excel (CSV)
                    </button>
                    <button
                      className={menuItem}
                      onClick={() => {
                        download(
                          `${slug(plan.company)}-8q.json`,
                          JSON.stringify(plan, null, 2),
                          'application/json',
                        );
                        setMenuOpen(false);
                      }}
                    >
                      <Download size={14} /> Save plan file
                    </button>
                  </>
                )}
                <button className={menuItem} onClick={() => fileInput.current?.click()}>
                  <Upload size={14} /> Open plan file
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  className={menuItem}
                  onClick={() =>
                    replacePlan(
                      blankPlan(currentQuarter()),
                      'Start a new, empty plan? The current plan will be replaced. Save it first if you want to keep it.',
                    )
                  }
                >
                  <FilePlus2 size={14} /> New empty plan
                </button>
                <button
                  className={menuItem}
                  onClick={() =>
                    replacePlan(examplePlan(), 'Load the example plan? The current plan will be replaced.')
                  }
                >
                  <FolderOpen size={14} /> Load example plan
                </button>
              </div>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importFile(f);
                e.target.value = '';
              }}
            />
          </div>
        </div>
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-4 px-4 pb-3 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Currency</span>
            <select
              value={plan.currency}
              onChange={(e) => update((p) => ({ ...p, currency: e.target.value as Currency }))}
              className="rounded-md border border-slate-200 bg-white px-2 py-1"
            >
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">First quarter</span>
            <select
              value={plan.start.quarter}
              onChange={(e) => update((p) => ({ ...p, start: { ...p.start, quarter: Number(e.target.value) } }))}
              className="rounded-md border border-slate-200 bg-white px-2 py-1"
            >
              {[1, 2, 3, 4].map((q) => (
                <option key={q} value={q}>
                  Q{q}
                </option>
              ))}
            </select>
            <select
              value={plan.start.year}
              onChange={(e) => update((p) => ({ ...p, start: { ...p.start, year: Number(e.target.value) } }))}
              className="rounded-md border border-slate-200 bg-white px-2 py-1"
            >
              {yearOptions.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Cash in bank at start
            </span>
            <AmountInput
              label="Opening cash"
              value={plan.openingCash}
              onChange={(v) => update((p) => ({ ...p, openingCash: v }))}
              className="w-36"
            />
          </label>
          <span className="text-xs text-slate-400">
            Free for founders ·{' '}
            <a
              className="font-semibold text-slate-600 hover:underline"
              href="https://www.itunextgen.dk/"
              target="_blank"
              rel="noopener noreferrer"
            >
              ITU NextGen
            </a>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] space-y-4 px-4 pt-4">
        {!plan.lines.some((l) => l.values.some(Boolean)) && (
          <p className="rounded-xl bg-white p-4 text-sm">
            Start with your opening cash, then enter customer receipts and costs in{' '}
            <a className="text-brand underline" href="#plan">
              the plan
            </a>
            . Add a measurable milestone and assign an owner under Execution.
          </p>
        )}
        {demo && (
          <p className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs text-slate-600">
            Test version. The example is a fictional company. AI Insights needs the server and is switched off
            here; exports copy to the clipboard instead of downloading.
          </p>
        )}
        {notice && (
          <p
            role="alert"
            className="flex justify-between gap-2 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900"
          >
            {notice}
            <button onClick={() => setNotice(null)} className="font-semibold">
              Dismiss
            </button>
          </p>
        )}
        <InsightsPanel
          state={insight}
          stale={insight.status === 'done' && insight.planHash !== hash}
          onClose={() => {
            setInsight({ status: 'idle' });
          }}
          onRun={runInsights}
        />
        {plan.lines.some((l) => l.values.some(Boolean)) && (
          <>
            <Kpis plan={plan} analysis={analysis} />
            <div className="grid gap-4 lg:grid-cols-2">
              <Flags flags={flags} />
              <div className="space-y-4">
                <CashChart plan={plan} analysis={analysis} />
                <ScenarioPanel
                  scenario={plan.scenario}
                  onChange={(scenario) => update((p) => ({ ...p, scenario }))}
                />
              </div>
            </div>
            <FundraisingPanel
              plan={plan}
              analysis={analysis}
              onChange={(fundraising) => update((p) => ({ ...p, fundraising }))}
            />
          </>
        )}
        <Execution key={epoch + '-' + plan.start.year + '-' + plan.start.quarter} plan={plan} set={setPlan} />
        <PlanGrid plan={plan} analysis={analysis} update={update} confirm={confirm} />
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Key assumptions</h2>
          <p className="mb-2 text-xs text-slate-500">
            What has to be true for this plan to work? Payment terms, prices, conversion, hiring time. AI Insights
            reads these.
          </p>
          <textarea
            aria-label="Key assumptions"
            value={plan.assumptions}
            maxLength={4000}
            rows={7}
            onChange={(e) => update((p) => ({ ...p, assumptions: e.target.value }))}
            placeholder={
              '1. Customers pay 30 days after invoice.\n2. Average deal size DKK 50k.\n3. A sales hire needs 3 months to ramp.'
            }
            className="w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand focus:outline-none"
          />
        </section>
      </main>
    </div>
  );
}
