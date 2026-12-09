import { useCallback, useEffect, useRef, useState } from 'react';

interface Pending {
  message: string;
  confirmLabel: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
}

export type Confirm = (message: string, opts?: { confirmLabel?: string; danger?: boolean }) => Promise<boolean>;

/**
 * In-app confirmation dialog. Replaces window.confirm, which is blocked in
 * sandboxed frames and looks different in every browser.
 */
export function useConfirm(): [Confirm, React.ReactNode] {
  const [pending, setPending] = useState<Pending | null>(null);
  const okButton = useRef<HTMLButtonElement>(null);

  const confirm = useCallback<Confirm>(
    (message, opts = {}) =>
      new Promise((resolve) => setPending({ message, confirmLabel: opts.confirmLabel ?? 'OK', danger: opts.danger ?? false, resolve })),
    [],
  );

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  useEffect(() => {
    if (!pending) return;
    okButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const dialog = pending && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => close(false)}>
      <div role="alertdialog" aria-modal="true" aria-label={pending.message} className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm text-slate-800">{pending.message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => close(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50">Cancel</button>
          <button
            ref={okButton}
            onClick={() => close(true)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${pending.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand hover:bg-brand-dark'}`}
          >
            {pending.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );

  return [confirm, dialog];
}
