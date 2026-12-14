import { it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { examplePlan } from './lib/sample';
import type { Account } from './Account';
import App from './App';
it('gates unconfigured deployments', async () => {
  const { Gate } = await vi.importActual<typeof import('./Account')>('./Account');
  if (!import.meta.env.VITE_SUPABASE_URL)
    expect(renderToStaticMarkup(<Gate>{() => <div>private-content</div>}</Gate>)).not.toContain('private-content');
});
vi.mock('./Account', () => ({
  Gate: ({ children }: { children: (a: unknown) => unknown }) =>
    children({ initial: examplePlan(), session: { user: { id: 'test' } }, revision: 1 } as Account),
  useSave: () => null,
}));
it('renders founder actions for a signed-in sample account', () => {
  const view = renderToStaticMarkup(<App />);
  for (const text of ['Committed runway', 'Execution', 'roll forward', 'Receipt month', 'Key assumptions'])
    expect(view).toContain(text);
});
