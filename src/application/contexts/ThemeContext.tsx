import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

interface ThemeContextValue {
  /** Tema escolhido pelo usuário (claro por padrão). */
  theme: Theme;
  /** true quando o tema aplicado na tela é o escuro. */
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  /** Usado por <ForceLightTheme> nas telas públicas (login/cadastro). */
  setForceLight: (force: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

/** Tema salvo pelo usuário; sem escolha salva, o padrão é o claro. */
function getInitialTheme(): Theme {
  return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b1220' : '#0f172a');
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);
  const [forceLight, setForceLight] = useState(false);
  const effectiveTheme: Theme = forceLight ? 'light' : theme;

  useEffect(() => {
    applyTheme(effectiveTheme);
  }, [effectiveTheme]);

  const setTheme = useCallback((next: Theme) => {
    const root = document.documentElement;
    root.classList.add('theme-transition');
    window.setTimeout(() => root.classList.remove('theme-transition'), 300);
    localStorage.setItem(STORAGE_KEY, next);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider
      value={{ theme, isDark: effectiveTheme === 'dark', toggleTheme, setTheme, setForceLight }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme deve ser usado dentro de ThemeProvider');
  return ctx;
}

/** Mantém a tela sempre no modo claro enquanto montada (login, cadastro), sem alterar a escolha do usuário. */
export function ForceLightTheme({ children }: { children: ReactNode }) {
  const { setForceLight } = useTheme();

  useEffect(() => {
    setForceLight(true);
    return () => setForceLight(false);
  }, [setForceLight]);

  return <>{children}</>;
}
