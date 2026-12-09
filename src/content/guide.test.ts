import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GUIDE, topicById } from './guide';

describe('founder guide', () => {
  it('has unique topic ids', () => {
    const ids = GUIDE.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('contains every topic the app links to', () => {
    const files = ['src/lib/flags.ts', 'src/components/Kpis.tsx', 'src/components/PlanGrid.tsx', 'src/components/FundraisingPanel.tsx'];
    const used = new Set<string>();
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/topic(?:=|:\s*)["']([\w-]+)["']/g)) used.add(m[1]);
    }
    expect(used.size).toBeGreaterThan(5);
    for (const id of used) expect(topicById(id), `missing guide topic "${id}"`).toBeDefined();
  });

  it('uses only https links', () => {
    for (const t of GUIDE) for (const r of t.resources ?? []) expect(r.url).toMatch(/^https:\/\//);
  });
});
