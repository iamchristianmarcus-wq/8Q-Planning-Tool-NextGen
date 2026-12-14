import { it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Login, authenticate } from './Login';
function fake() {
  return {
    signInWithOAuth: vi.fn(),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
  };
}
it('puts Google above the normal password form', () => {
  const h = renderToStaticMarkup(<Login auth={fake()} done={() => {}} cancel={() => {}} />);
  expect(h.indexOf('Continue with Google')).toBeGreaterThan(0);
  expect(h.indexOf('Continue with Google')).toBeLessThan(h.indexOf('type="email"'));
  expect(h).toContain('current-password');
  expect(h).not.toContain('one-time');
});
it('uses Google OAuth without sending typed credentials', async () => {
  const f = fake();
  await authenticate(f, 'google', 'ignored', 'ignored', 'https://example.org');
  expect(f.signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'https://example.org' },
  });
});
it('sends email and password directly, preserving password spaces', async () => {
  const f = fake();
  await authenticate(f, 'login', ' a@example.org ', ' pass ', 'https://example.org');
  expect(f.signInWithPassword).toHaveBeenCalledWith({ email: 'a@example.org', password: ' pass ' });
  expect(f.resetPasswordForEmail).not.toHaveBeenCalled();
});
it('keeps new accounts separate from returning users', async () => {
  const f = fake();
  await authenticate(f, 'signup', 'a@example.org', 'test', 'https://example.org');
  expect(f.signUp).toHaveBeenCalledWith({
    email: 'a@example.org',
    password: 'test',
    options: { emailRedirectTo: 'https://example.org' },
  });
});
it('requests a recovery link only for password resets', async () => {
  const f = fake();
  await authenticate(f, 'forgot', 'a@example.org', '', 'https://example.org');
  expect(f.resetPasswordForEmail).toHaveBeenCalledWith('a@example.org', {
    redirectTo: 'https://example.org/?reset=1',
  });
  await authenticate(f, 'reset', '', 'test', 'https://example.org');
  expect(f.updateUser).toHaveBeenCalledWith({ password: 'test' });
});
