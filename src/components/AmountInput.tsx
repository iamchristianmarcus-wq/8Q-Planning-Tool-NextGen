import { useState } from 'react';
import { parseAmount } from '../lib/format';

interface Props {
  value: number;
  onChange: (value: number) => void;
  label: string;
  className?: string;
}

/** Amount cell: shows "1,250,000", accepts "1.25m", "250k", "300 000". */
export function AmountInput({ value, onChange, label, className = '' }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const shown = draft ?? (value === 0 ? '' : Math.round(value).toLocaleString('en-US'));

  const commit = () => {
    if (draft === null) return;
    const parsed = parseAmount(draft);
    if (parsed === null) {
      setInvalid(true);
      setTimeout(() => setInvalid(false), 1200);
    } else if (parsed !== value) {
      onChange(parsed);
    }
    setDraft(null);
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={label}
      title={invalid ? 'Not a number. Try 250000, 250k or 1.5m' : undefined}
      value={shown}
      placeholder="0"
      onFocus={(e) => {
        setDraft(value === 0 ? '' : String(Math.round(value)));
        requestAnimationFrame(() => e.target.select());
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') {
          setDraft(null);
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={`num w-full rounded-md border bg-white px-2 py-1 text-right text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 ${
        invalid ? 'border-red-500 bg-red-50' : value < 0 ? 'border-slate-200 text-red-700' : 'border-slate-200 hover:border-slate-300'
      } ${className}`}
    />
  );
}
