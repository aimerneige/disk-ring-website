import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'neutral' | 'success' | 'error';
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
}

interface FeedbackContextValue {
  toasts: ToastItem[];
  toast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: number) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  pendingConfirm: (ConfirmOptions & { resolve: (ok: boolean) => void }) | null;
  resolveConfirm: (ok: boolean) => void;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<
    (ConfirmOptions & { resolve: (ok: boolean) => void }) | null
  >(null);
  const seq = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'neutral') => {
    const id = seq.current++;
    setToasts((list) => [...list.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPendingConfirm({ ...opts, resolve });
    });
  }, []);

  const resolveConfirm = useCallback((ok: boolean) => {
    setPendingConfirm((cur) => {
      cur?.resolve(ok);
      return null;
    });
  }, []);

  const value = useMemo(
    () => ({ toasts, toast, dismissToast, confirm, pendingConfirm, resolveConfirm }),
    [toasts, toast, dismissToast, confirm, pendingConfirm, resolveConfirm],
  );

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback must be used inside FeedbackProvider');
  return ctx;
}
