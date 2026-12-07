import type { ReactNode } from 'react';

/** Minimal, safe Markdown renderer for AI output: headings, lists, bold, paragraphs. No raw HTML. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  );
}

export function Markdown({ source }: { source: string }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) blocks.push(<p key={blocks.length} className="my-2">{inline(para.join(' '))}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const items = list.items.map((it, i) => <li key={i} className="my-1">{inline(it)}</li>);
    blocks.push(list.ordered ? <ol key={blocks.length} className="my-2 list-decimal pl-5">{items}</ol> : <ul key={blocks.length} className="my-2 list-disc pl-5">{items}</ul>);
    list = null;
  };

  for (const raw of source.split('\n')) {
    const line = raw.trim();
    const heading = line.match(/^#{1,4}\s+(.*)$/);
    const bullet = line.match(/^[-*]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (heading) {
      flushPara(); flushList();
      blocks.push(<h3 key={blocks.length} className="mt-5 mb-1 text-sm font-bold uppercase tracking-wide text-brand-dark first:mt-0">{inline(heading[1])}</h3>);
    } else if (bullet || numbered) {
      flushPara();
      const ordered = !!numbered;
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
    } else if (line === '') {
      flushPara(); flushList();
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara(); flushList();
  return <div className="text-sm leading-relaxed text-slate-800">{blocks}</div>;
}
