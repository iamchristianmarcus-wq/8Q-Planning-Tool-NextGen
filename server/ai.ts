/**
 * Provider switch for AI Insights. Pick the provider with environment variables:
 *   AI_PROVIDER = "claude" (default) | "gemini"
 *   AI_MODEL    = model id. Defaults to claude-opus-5-5 for Claude; required for Gemini.
 *   ANTHROPIC_API_KEY or GEMINI_API_KEY
 * The rest of the app only calls generateInsights().
 */
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from '@google/genai';

export class AiConfigError extends Error {}
export class AiProviderError extends Error {}

export interface InsightResult {
  text: string;
  provider: string;
  model: string;
}

/** Stay inside Netlify's 30 s synchronous function limit. */
const TIMEOUT_MS = 26_000;
const MAX_OUTPUT_TOKENS = 8_000;

export async function generateInsights(system: string, user: string): Promise<InsightResult> {
  const provider = (process.env.AI_PROVIDER || 'claude').toLowerCase();
  if (provider === 'claude') return claude(system, user);
  if (provider === 'gemini') return gemini(system, user);
  throw new AiConfigError(`Unknown AI_PROVIDER "${provider}". Use "claude" or "gemini".`);
}

async function claude(system: string, user: string): Promise<InsightResult> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AiConfigError('ANTHROPIC_API_KEY is not set.');
  const model = process.env.AI_MODEL || 'claude-opus-5-5';
  const effort = (process.env.AI_EFFORT || 'medium') as 'low' | 'medium' | 'high';
  const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 0 });

  let response;
  try {
    // Server-side fallback: if the model declines, the API retries on a suitable fallback model.
    response = await client.beta.messages.create({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system,
      messages: [{ role: 'user', content: user }],
      output_config: { effort },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new AiConfigError('The Anthropic API key was rejected.');
    if (err instanceof Anthropic.RateLimitError) throw new AiProviderError('The AI provider is rate limiting requests. Try again in a minute.');
    if (err instanceof Anthropic.APIConnectionTimeoutError) throw new AiProviderError('The AI took too long to answer. Try again.');
    if (err instanceof Anthropic.APIError) throw new AiProviderError(`AI provider error (${err.status ?? 'network'}).`);
    throw err;
  }

  if (response.stop_reason === 'refusal') throw new AiProviderError('The AI declined to analyse this plan.');
  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();
  if (!text) throw new AiProviderError('The AI returned an empty answer.');
  return { text, provider: 'claude', model: response.model };
}

async function gemini(system: string, user: string): Promise<InsightResult> {
  if (!process.env.GEMINI_API_KEY) throw new AiConfigError('GEMINI_API_KEY is not set.');
  const model = process.env.AI_MODEL;
  if (!model) throw new AiConfigError('Set AI_MODEL to the Gemini model id you want to use.');
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents: user,
      config: {
        systemInstruction: system,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/api key|permission|unauth/i.test(message)) throw new AiConfigError('The Gemini API key was rejected.');
    if (/abort|timeout/i.test(message)) throw new AiProviderError('The AI took too long to answer. Try again.');
    throw new AiProviderError('AI provider error.');
  }
  const text = (response.text ?? '').trim();
  if (!text) throw new AiProviderError('The AI returned an empty answer.');
  return { text, provider: 'gemini', model };
}
