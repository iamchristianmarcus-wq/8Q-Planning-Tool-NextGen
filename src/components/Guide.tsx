import { BookOpen, ExternalLink, Search, X } from 'lucide-react';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { GUIDE, topicById } from '../content/guide';

const GuideContext = createContext<(topicId?: string) => void>(() => {});

/** Open the founder guide, optionally at a topic. */
export const useGuide = () => useContext(GuideContext);

/** Small "?" button that opens the guide at a topic. */
export function InfoButton({ topic, label }: { topic: string; label?: string }) {
  const open = useGuide();
  const t = topicById(topic);
  return (
    <button
      type="button"
      onClick={() => open(topic)}
      aria-label={`Explain: ${label ?? t?.title ?? topic}`}
      title={t ? `${t.title}: ${t.summary}` : undefined}
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-300 align-middle text-[10px] font-bold leading-none text-slate-500 hover:border-brand hover:text-brand"
    >
      ?
    </button>
  );
}

export function GuideProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ open: boolean; topic: string }>({ open: false, topic: GUIDE[0].id });
  const open = (topicId?: string) => setState({ open: true, topic: topicById(topicId)?.id ?? state.topic });
  return (
    <GuideContext.Provider value={open}>
      {children}
      {state.open && <GuideDrawer topic={state.topic} onSelect={(topic) => setState({ open: true, topic })} onClose={() => setState((s) => ({ ...s, open: false }))} />}
    </GuideContext.Provider>
  );
}

function GuideDrawer({ topic, onSelect, onClose }: { topic: string; onSelect: (id: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const article = useRef<HTMLDivElement>(null);
  const t = topicById(topic)!;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GUIDE;
    return GUIDE.filter((g) => [g.title, g.summary, ...g.tags, ...g.body].join(' ').toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    article.current?.scrollTo({ top: 0 });
  }, [topic]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30" onClick={onClose}>
      <aside
        role="dialog"
        aria-label="Founder guide"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl sm:flex-row"
      >
        <nav className="flex max-h-56 shrink-0 flex-col border-b border-slate-200 bg-slate-50 sm:max-h-none sm:w-64 sm:border-r sm:border-b-0">
          <div className="flex items-center justify-between gap-2 px-4 pt-4">
            <div className="flex items-center gap-2 text-sm font-bold"><BookOpen size={16} className="text-brand" /> Founder guide</div>
            <button onClick={onClose} aria-label="Close guide" className="rounded-md p-1 text-slate-400 hover:bg-slate-200 sm:hidden"><X size={16} /></button>
          </div>
          <label className="mx-4 mt-3 mb-2 flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1.5">
            <Search size={14} className="text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search, e.g. VAT" aria-label="Search the guide" className="w-full text-sm outline-none" />
          </label>
          <ul className="flex-1 overflow-y-auto px-2 pb-3">
            {matches.map((g) => (
              <li key={g.id}>
                <button
                  onClick={() => onSelect(g.id)}
                  className={`w-full rounded-md px-2 py-1.5 text-left text-sm ${g.id === topic ? 'bg-white font-semibold text-brand-dark shadow-sm' : 'text-slate-700 hover:bg-white'}`}
                >
                  {g.title}
                </button>
              </li>
            ))}
            {matches.length === 0 && <li className="px-2 py-1.5 text-sm text-slate-500">No topic matches.</li>}
          </ul>
        </nav>

        <div ref={article} className="flex-1 overflow-y-auto p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">{t.title}</h2>
            <button onClick={onClose} aria-label="Close guide" className="hidden rounded-md p-1 text-slate-400 hover:bg-slate-100 sm:block"><X size={18} /></button>
          </div>
          <p className="mt-1 text-sm font-medium text-slate-600">{t.summary}</p>

          <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-slate-800">
            {t.body.map((p, i) => <p key={i}>{p}</p>)}
          </div>

          {t.formula && <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 px-4 py-3 text-sm text-white">{t.formula}</pre>}

          {t.example && (
            <div className="mt-4 rounded-lg border border-slate-200 p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Example: {t.example.caption}</div>
              <ol className="mt-2 space-y-1 text-sm text-slate-800">
                {t.example.lines.map((l, i) => <li key={i} className="num">{l}</li>)}
              </ol>
            </div>
          )}

          {t.mistakes && (
            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Common mistakes</div>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-800">
                {t.mistakes.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
          )}

          {t.ask && (
            <blockquote className="mt-4 rounded-lg border-l-4 border-brand bg-brand/5 px-4 py-3 text-sm font-medium text-slate-900">
              Ask yourself: {t.ask}
            </blockquote>
          )}

          {t.resources && (
            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Go deeper</div>
              <ul className="mt-1 space-y-1">
                {t.resources.map((r) => (
                  <li key={r.url} className="text-sm">
                    <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                      {r.label} <ExternalLink size={12} />
                    </a>
                    <span className="text-slate-500"> {r.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
