import type { Config } from '@netlify/functions';
import { AiConfigError, AiProviderError, generateInsights } from '../../server/ai';
import { consumeQuota, refundQuota } from '../../server/quota';
import { buildInsightBrief, INSIGHTS_SYSTEM_PROMPT } from '../../src/lib/brief';
import { analyze } from '../../src/lib/engine';
import { buildFlags } from '../../src/lib/flags';
import { sanitizePlan } from '../../src/lib/sanitize';

const MAX_BODY_BYTES = 100_000;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export default async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { error: 'The plan is too large.' });

  let body: { plan?: unknown; clientId?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  // Never trust the client's numbers: validate the plan and recompute everything here.
  const plan = sanitizePlan(body.plan);
  if (!plan) return json(400, { error: 'Invalid plan.' });
  const clientId = typeof body.clientId === 'string' && /^[\w-]{8,64}$/.test(body.clientId) ? body.clientId : 'anonymous';

  const quota = await consumeQuota(clientId);
  if (!quota.allowed) return json(429, { error: quota.reason });

  const analysis = analyze(plan);
  const brief = buildInsightBrief(plan, analysis, buildFlags(plan, analysis));

  try {
    const result = await generateInsights(INSIGHTS_SYSTEM_PROMPT, brief);
    return json(200, { insights: result.text, model: result.model, remaining: quota.remaining });
  } catch (err) {
    await refundQuota(clientId);
    if (err instanceof AiConfigError) {
      console.error('AI configuration error:', err.message);
      return json(503, { error: 'AI Insights is not configured yet.', detail: err.message });
    }
    if (err instanceof AiProviderError) return json(502, { error: err.message });
    console.error('Unexpected AI error', err);
    return json(500, { error: 'Something went wrong while generating insights.' });
  }
};

export const config: Config = { path: '/api/insights' };
