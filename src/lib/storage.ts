import { sanitizePlan } from './sanitize';
import type { Plan } from './types';

const PLAN_KEY = '8q-plan-v1';
const CLIENT_KEY = '8q-client-id';

export function loadPlan(): Plan | null {
  try {
    const raw = localStorage.getItem(PLAN_KEY);
    return raw ? sanitizePlan(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function savePlan(plan: Plan): boolean {
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
    return true;
  } catch {
    return false;
  }
}

/** Anonymous id used only for the AI usage quota. */
export function clientId(): string {
  try {
    let v = localStorage.getItem(CLIENT_KEY);
    if (!v) {
      v = crypto.randomUUID();
      localStorage.setItem(CLIENT_KEY, v);
    }
    return v;
  } catch {
    return 'anonymous';
  }
}
