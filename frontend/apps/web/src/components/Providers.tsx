'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
export const DEFAULT_HUE = 250;

interface ThemeCtx {
  theme: Theme;
  hue: number;
  toggleTheme: () => void;
  setHue: (nextHue: number) => void;
  resetHue: () => void;
}

const ThemeContext = createContext<ThemeCtx>({
  theme: 'light',
  hue: DEFAULT_HUE,
  toggleTheme: () => {},
  setHue: () => {},
  resetHue: () => {}
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false
          }
        }
      })
  );

  const [theme, setTheme] = useState<Theme>('light');
  const [hue, setHueState] = useState<number>(DEFAULT_HUE);

  useEffect(() => {
    const storedTheme = localStorage.getItem('myblog-theme') as Theme | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme: Theme =
      storedTheme === 'dark' || storedTheme === 'light' ? storedTheme : prefersDark ? 'dark' : 'light';
    setTheme(initialTheme);
    document.documentElement.classList.toggle('dark', initialTheme === 'dark');

    const storedHue = Number(localStorage.getItem('myblog-hue'));
    if (!Number.isNaN(storedHue) && storedHue >= 0 && storedHue <= 360 && localStorage.getItem('myblog-hue')) {
      setHueState(storedHue);
      document.documentElement.style.setProperty('--hue', String(storedHue));
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('myblog-theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  };

  const setHue = (nextHue: number) => {
    const clamped = Math.max(0, Math.min(360, Math.round(nextHue)));
    setHueState(clamped);
    localStorage.setItem('myblog-hue', String(clamped));
    document.documentElement.style.setProperty('--hue', String(clamped));
  };

  const resetHue = () => setHue(DEFAULT_HUE);

  return (
    <ThemeContext.Provider value={{ theme, hue, toggleTheme, setHue, resetHue }}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeContext.Provider>
  );
}
