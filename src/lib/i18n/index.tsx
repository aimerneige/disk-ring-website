import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './locales/en';
import zhCN from './locales/zh-CN';
import ja from './locales/ja';
import { storage } from '../storage';
import type { LocaleModule, MessageKey, Messages } from './types';

export type { MessageKey };

export const locales: LocaleModule[] = [zhCN, ja, en].sort((a, b) => a.meta.order - b.meta.order);
const byCode = new Map(locales.map((l) => [l.meta.code, l]));

function detectLocale(): string {
  const saved = storage.get<string | null>('locale', null);
  if (saved && byCode.has(saved)) return saved;
  for (const lang of navigator.languages ?? [navigator.language]) {
    const lower = (lang || '').toLowerCase();
    const exact = locales.find((l) => l.meta.code.toLowerCase() === lower);
    if (exact) return exact.meta.code;
    const base = locales.find((l) => l.meta.match.some((p) => lower.startsWith(p)));
    if (base) return base.meta.code;
  }
  return 'en';
}

interface I18nContextValue {
  locale: string;
  current: LocaleModule;
  setLocale: (code: string) => void;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<string>(detectLocale);
  const current = byCode.get(locale) ?? en;

  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>): string => {
      const msgs = current.messages as Partial<Messages>;
      let text = msgs[key] ?? (en.messages as Messages)[key] ?? key;
      if (params) {
        text = text.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
      }
      return text;
    },
    [current],
  );

  const setLocale = useCallback((code: string) => {
    if (!byCode.has(code)) return;
    setLocaleState(code);
    storage.set('locale', code);
  }, []);

  useEffect(() => {
    document.documentElement.lang = current.meta.code;
    document.title = `${t('app.name')} · ${t('app.tagline')}`;
  }, [current, t]);

  const value = useMemo(() => ({ locale, current, setLocale, t }), [locale, current, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
