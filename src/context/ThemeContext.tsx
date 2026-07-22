import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'dark' | 'light';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  toggleTheme: () => {},
});

/** Read theme from localStorage synchronously so the initial render is already correct.
 *  This prevents the "stale first render" that makes users feel like they need 2 clicks. */
function getInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem('nsl-theme') as Theme | null;
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // localStorage not available (SSR / private browsing edge case)
  }
  return 'dark';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // ✅ Initialise from localStorage synchronously — no two-step flicker
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    // Keep <html> classes and localStorage in sync whenever theme changes.
    // Using the functional updater in toggleTheme guarantees `theme` here is always current.
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    document.body.classList.toggle('light', theme === 'light');
    localStorage.setItem('nsl-theme', theme);
  }, [theme]);

  // ✅ Functional updater — never reads stale closure value
  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
