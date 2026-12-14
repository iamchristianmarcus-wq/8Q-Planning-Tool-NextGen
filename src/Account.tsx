import { Login } from './Login';
import { currentQuarter } from './lib/quarters';
import { createClient, type Session } from '@supabase/supabase-js';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sanitizePlan } from './lib/sanitize';
import { blankPlan } from './lib/sample';
import type { Plan } from './lib/types';
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env;
const db = url && key ? createClient(url, key, { auth: { storage: sessionStorage } }) : null;
export type Account = { session: Session; initial: Plan; revision: number };
export function Gate({ children }: { children: (a: Account) => ReactNode }) {
  const [s, set] = useState<Session | null>(null),
    [recover, R] = useState(false),
    [msg, M] = useState(''),
    [data, D] = useState<Account | null>(null),
    [requested, request] = useState(
      () => typeof window !== 'undefined' && new URLSearchParams(location.search).get('reset') === '1',
    );
  const finish = () => {
    R(false);
    request(false);
    history.replaceState(null, '', location.pathname);
  };
  useEffect(() => {
    const sub = db?.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') R(true);
      if (event === 'SIGNED_OUT') finish();
      if (event === 'INITIAL_SESSION' && !next && requested) {
        finish();
        M('This reset link has expired. Request a new one.');
        return;
      }
      set(next);
      if (!next) D(null);
      M('');
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  const id = s?.user.id;
  useEffect(() => {
    if (recover || requested || !id || !db || !s) return;
    let live = true;
    const session = s;
    db.from('plans')
      .select('plan,revision')
      .eq('owner', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!live) return;
        const initial = data ? sanitizePlan(data.plan) : blankPlan(currentQuarter());
        if (error || !initial) {
          M('Could not open your plan. Reload to retry.');
          return;
        }
        D({ session, initial, revision: data?.revision ?? 0 });
      });
    return () => {
      live = false;
    };
  }, [id, recover, requested]);
  if (!recover && !requested && data && s && data.session.user.id === id) return children({ ...data, session: s });
  return (
    <main className="min-h-screen grid place-items-center bg-slate-50 p-5">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-slate-200 space-y-5">
        <h1 className="text-3xl font-bold tracking-tight">8Q Operating Plan</h1>
        <p>Plan your next eight quarters. See when cash runs low, assign milestones and review what changed.</p>
        {!db && <p role="alert">Sign-in is unavailable until cloud storage is configured.</p>}
        {s && !recover && !requested ? (
          <button onClick={signOut}>Sign out</button>
        ) : (
          <Login
            key={s ? 'reset' : 'login'}
            auth={db?.auth ?? null}
            recovery={!!s && (recover || requested)}
            done={finish}
            cancel={() => void signOut()}
          />
        )}
        <p role="status">{msg || (s && !recover && !requested ? 'Opening your plan…' : '')}</p>
        <small>
          Free for founders ·{' '}
          <a
            className="font-semibold text-slate-600 hover:underline"
            href="https://www.itunextgen.dk/"
            target="_blank"
            rel="noopener noreferrer"
          >
            ITU NextGen
          </a>
        </small>
      </section>
    </main>
  );
}
export async function signOut() {
  const res = await db?.auth.signOut({ scope: 'local' });
  if (res?.error) window.alert('Sign-out failed. Close this tab before leaving this device.');
}
export function useSave(account: Account, plan: Plan) {
  const [saved, S] = useState(account.initial),
    [error, X] = useState(''),
    [retry, R] = useState(0);
  const revision = useRef(account.revision),
    writing = useRef(false);
  const dirty = saved !== plan;
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    if (!dirty || error || writing.current) return;
    const timer = setTimeout(async () => {
      writing.current = true;
      try {
        const table = db!.from('plans'),
          r = revision.current;
        const query = r
          ? table
              .update({ plan, revision: r + 1 })
              .eq('owner', account.session.user.id)
              .eq('revision', r)
          : table.insert({ plan, owner: account.session.user.id });
        const { data, error } = await query.select('revision').maybeSingle();
        if (error || !data) {
          X(
            !error || error.code === '23505'
              ? 'Another tab changed this plan. Export your copy before reloading.'
              : 'Save failed. Check your connection or export a copy.',
          );
          return;
        }
        revision.current = data.revision;
        S(plan);
      } catch {
        X('Save failed. Export a copy or retry.');
      } finally {
        writing.current = false;
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [plan, saved, dirty, error, retry]);
  return (
    <span className="text-xs" role="status">
      {error ? (
        <strong className="text-red-700">
          {error}{' '}
          <button
            onClick={() => {
              X('');
              R(retry + 1);
            }}
          >
            Retry
          </button>
        </strong>
      ) : dirty ? (
        'Saving…'
      ) : revision.current ? (
        'Saved to your account'
      ) : (
        'Ready'
      )}{' '}
      ·{' '}
      <button
        title={account.session.user.email}
        onClick={() => {
          if (!dirty || confirm('Changes may still be saving. Sign out anyway?')) void signOut();
        }}
      >
        Sign out
      </button>
    </span>
  );
}
