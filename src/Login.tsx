import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
export type Mode = 'login' | 'signup' | 'forgot' | 'reset';
type Auth = Pick<
  SupabaseClient['auth'],
  'signInWithOAuth' | 'signInWithPassword' | 'signUp' | 'resetPasswordForEmail' | 'updateUser'
>;
export async function authenticate(
  auth: Auth,
  action: Mode | 'google',
  email: string,
  password: string,
  origin: string,
) {
  const credentials = { email: email.trim(), password };
  switch (action) {
    case 'google':
      return auth.signInWithOAuth({ provider: 'google', options: { redirectTo: origin } });
    case 'login':
      return auth.signInWithPassword(credentials);
    case 'signup':
      return auth.signUp({ ...credentials, options: { emailRedirectTo: origin } });
    case 'forgot':
      return auth.resetPasswordForEmail(credentials.email, { redirectTo: origin + '/?reset=1' });
    case 'reset':
      return auth.updateUser({ password });
  }
}
const labels = {
  login: 'Sign in',
  signup: 'Create account',
  forgot: 'Send reset link',
  reset: 'Save new password',
};
const errors = {
  login: 'Check your email and password or reset your password.',
  signup: 'Could not create an account. Check the email and password or try signing in.',
  forgot: 'Could not request a reset. Please try again later.',
  reset: 'Could not change your password. Try a stronger password or request a fresh link.',
  google: 'Google sign-in is unavailable. Try email and password.',
};
export function Login({
  auth,
  recovery = false,
  done,
  cancel,
}: {
  auth: Auth | null;
  recovery?: boolean;
  done: () => void;
  cancel: () => void;
}) {
  const [mode, change] = useState<Mode>('login'),
    [email, E] = useState(''),
    [password, P] = useState(''),
    [msg, M] = useState(''),
    [busy, B] = useState(false);
  const view = recovery ? 'reset' : mode;
  const go = (m: Mode) => {
    change(m);
    P('');
    M('');
  };
  const submit = async (action: Mode | 'google') => {
    if (!auth || busy) return;
    B(true);
    M('');
    try {
      const result = await authenticate(auth, action, email, password, location.origin);
      if (result.error) {
        M(errors[action]);
        return;
      }
      if (action === 'reset') {
        P('');
        done();
      }
      if (action === 'signup' && !('session' in result.data && result.data.session)) {
        go('login');
        M('Check your email to confirm your new account, then sign in.');
      }
      if (action === 'forgot') {
        go('login');
        M('If an account exists, check your email for a reset link.');
      }
    } catch {
      M('Check your connection and try again.');
    } finally {
      B(false);
    }
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit(view);
      }}
      className="space-y-4"
    >
      <fieldset disabled={busy || !auth} className="space-y-4 disabled:opacity-70">
        {(view === 'login' || view === 'signup') && (
          <>
            <button
              type="button"
              className="flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 w-full rounded-xl py-3.5 text-white font-semibold"
              onClick={() => void submit('google')}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="w-6 h-6 rounded-full bg-white p-1">
                <path
                  fill="#4285F4"
                  d="M23 12.25c0-.8-.07-1.57-.2-2.32H12v4.39h6.17a5.28 5.28 0 0 1-2.29 3.46v2.92h3.71C21.76 18.7 23 15.75 23 12.25Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.5c3.1 0 5.71-1.03 7.61-2.8l-3.72-2.92c-1.03.69-2.34 1.1-3.89 1.1a6.9 6.9 0 0 1-6.49-4.76H1.7v3A11.5 11.5 0 0 0 12 23.5Z"
                />
                <path fill="#FBBC05" d="M5.51 14.12a7 7 0 0 1 0-4.24v-3H1.7a11.5 11.5 0 0 0 0 10.24Z" />
                <path
                  fill="#EA4335"
                  d="M12 5.12c1.7 0 3.22.58 4.42 1.73l3.3-3.31A11.5 11.5 0 0 0 1.7 6.88l3.81 3A6.9 6.9 0 0 1 12 5.12Z"
                />
              </svg>
              Continue with Google
            </button>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <hr className="grow border-slate-200" />
              or use email
              <hr className="grow border-slate-200" />
            </div>
          </>
        )}
        {view !== 'reset' && (
          <label className="block text-sm font-medium">
            Email
            <input
              className="block mt-1 border border-slate-300 p-3 w-full rounded-lg"
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => E(e.target.value)}
            />
          </label>
        )}
        {view !== 'forgot' && (
          <label className="block text-sm font-medium">
            {view === 'reset' ? 'New password' : 'Password'}
            <input
              className="block mt-1 border border-slate-300 p-3 w-full rounded-lg"
              name="password"
              type="password"
              autoComplete={view === 'login' ? 'current-password' : 'new-password'}
              minLength={view === 'login' ? undefined : 10}
              required
              value={password}
              onChange={(e) => P(e.target.value)}
            />
            {view !== 'login' && <small>Use at least 10 characters.</small>}
          </label>
        )}
        <button
          type="submit"
          className="w-full border border-slate-300 rounded-lg py-3 font-semibold hover:bg-slate-50"
        >
          {busy ? 'Please wait…' : labels[view]}
        </button>
        <div className="flex justify-between gap-2 text-sm text-brand font-semibold">
          {view === 'login' ? (
            <>
              <button type="button" onClick={() => go('signup')}>
                Create account
              </button>
              <button type="button" onClick={() => go('forgot')}>
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => (recovery ? cancel() : go('login'))}>
              Back to sign in
            </button>
          )}
        </div>
      </fieldset>
      {msg && (
        <p role="status" className="text-sm">
          {msg}
        </p>
      )}
    </form>
  );
}
