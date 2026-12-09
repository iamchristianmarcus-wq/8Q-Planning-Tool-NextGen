/**
 * Monthly usage limits for AI Insights, stored in Netlify Blobs.
 *   AI_LIMIT_PER_CLIENT     calls per browser per month (default 4)
 *   AI_MONTHLY_CALL_LIMIT   calls for the whole app per month (default 200)
 * The per-browser id can be reset by a user, so the global limit is the real cost ceiling.
 * Also set a spend limit in your AI provider's console.
 */
import { getStore } from '@netlify/blobs';

export interface QuotaDecision {
  allowed: boolean;
  reason?: string;
  remaining?: number;
}

interface Usage {
  total: number;
  clients: Record<string, number>;
}

const intEnv = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
};

const monthKey = (d = new Date()) => `usage-${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

/** Check the limits and count the call if allowed. */
export async function consumeQuota(clientId: string): Promise<QuotaDecision> {
  const perClient = intEnv('AI_LIMIT_PER_CLIENT', 4);
  const global = intEnv('AI_MONTHLY_CALL_LIMIT', 200);

  try {
    const store = getStore('ai-usage');
    const key = monthKey();
    const usage = ((await store.get(key, { type: 'json' })) as Usage | null) ?? { total: 0, clients: {} };
    const used = usage.clients[clientId] ?? 0;

    if (usage.total >= global) return { allowed: false, reason: 'AI Insights has reached its monthly limit for this app. It resets on the 1st.' };
    if (used >= perClient) return { allowed: false, reason: `You have used your ${perClient} AI Insights for this month. They reset on the 1st.` };

    usage.total += 1;
    usage.clients[clientId] = used + 1;
    await store.setJSON(key, usage);
    return { allowed: true, remaining: perClient - used - 1 };
  } catch (err) {
    // Blobs exist only on Netlify (and `netlify dev`). If the store is unreachable, allow the call:
    // the provider's spend limit is the hard backstop.
    console.warn('Quota store unavailable, skipping quota check', err);
    return { allowed: true };
  }
}

/** Give the call back if the AI request failed, so users are not charged for errors. */
export async function refundQuota(clientId: string): Promise<void> {
  try {
    const store = getStore('ai-usage');
    const key = monthKey();
    const usage = (await store.get(key, { type: 'json' })) as Usage | null;
    if (!usage || !usage.clients[clientId]) return;
    usage.total = Math.max(0, usage.total - 1);
    usage.clients[clientId] -= 1;
    await store.setJSON(key, usage);
  } catch {
    // Best effort.
  }
}
