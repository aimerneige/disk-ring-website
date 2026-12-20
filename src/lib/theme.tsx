import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  argbFromHex,
  hexFromArgb,
  Hct,
  MaterialDynamicColors,
  SchemeTonalSpot,
  type DynamicScheme,
} from '@material/material-color-utilities';
import { storage } from './storage';

export type ThemeMode = 'light' | 'dark' | 'system';

/** Curated Material 3 seed colors inspired by optical disc reflections & Tessera */
export const SEEDS = [
  '#6750A4', // Optical Violet (DVD-R)
  '#0B6E99', // Cyan Iridescent (CD-R)
  '#2E7D32', // Emerald Disc
  '#B3261E', // Ruby Studio
  '#C26A00', // Amber Gold (Archival Gold CD)
  '#7D5260', // Rose Mauve
] as const;

const TOKENS = [
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
  'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
  'error', 'onError', 'errorContainer', 'onErrorContainer',
  'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
  'surfaceDim', 'surfaceBright',
  'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer',
  'surfaceContainerHigh', 'surfaceContainerHighest',
  'inverseSurface', 'inverseOnSurface', 'inversePrimary',
  'outline', 'outlineVariant', 'shadow', 'scrim',
] as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

function applyMaterialScheme(seed: string, dark: boolean) {
  const scheme: DynamicScheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex(seed)), dark, 0);
  const root = document.documentElement;
  const colorMap = MaterialDynamicColors as unknown as Record<string, { getArgb(s: DynamicScheme): number }>;
  for (const name of TOKENS) {
    const color = colorMap[name];
    if (color) {
      root.style.setProperty('--md-' + kebab(name), hexFromArgb(color.getArgb(scheme)));
    }
  }
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.background = hexFromArgb(MaterialDynamicColors.surface.getArgb(scheme));
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', hexFromArgb(MaterialDynamicColors.surfaceContainer.getArgb(scheme)));
}

interface ThemeContextValue {
  mode: ThemeMode;
  seed: string;
  dark: boolean;
  setTheme: (next: { mode?: ThemeMode; seed?: string }, origin?: { x: number; y: number }) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(() => storage.get<ThemeMode>('theme.mode', 'system'));
  const [seed, setSeed] = useState<string>(() => storage.get<string>('theme.seed', SEEDS[0]));
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const dark = mode === 'system' ? systemDark : mode === 'dark';

  useEffect(() => {
    applyMaterialScheme(seed, dark);
  }, [seed, dark]);

  const setTheme = useCallback(
    (next: { mode?: ThemeMode; seed?: string }, origin?: { x: number; y: number }) => {
      const nextMode = next.mode ?? mode;
      const nextSeed = next.seed ?? seed;
      const nextDark = nextMode === 'system' ? systemDark : nextMode === 'dark';

      const commit = () => {
        setMode(nextMode);
        setSeed(nextSeed);
        storage.set('theme.mode', nextMode);
        storage.set('theme.seed', nextSeed);
        applyMaterialScheme(nextSeed, nextDark);
      };

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!doc.startViewTransition || !origin || reduce) {
        commit();
        return;
      }

      const transition = doc.startViewTransition(commit);
      const radius = Math.hypot(
        Math.max(origin.x, window.innerWidth - origin.x),
        Math.max(origin.y, window.innerHeight - origin.y),
      );
      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0 at ${origin.x}px ${origin.y}px)`,
              `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
            ],
          },
          {
            duration: 550,
            easing: 'cubic-bezier(0.2, 0, 0, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      });
    },
    [mode, seed, systemDark],
  );

  const value = useMemo(() => ({ mode, seed, dark, setTheme }), [mode, seed, dark, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
