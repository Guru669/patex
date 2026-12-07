import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from './api';
import { LanguageProvider, useTranslation } from './i18n.jsx';

const AuthContext = createContext(null);
const ThemeContext = createContext(null);

export function AppProviders({ children }) {
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem('patex_theme') || 'light');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('patex_theme', theme);
  }, [theme]);

  useEffect(() => {
    const token = localStorage.getItem('patex_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setOwner(res.data.owner))
      .catch(() => {
        localStorage.removeItem('patex_token');
        setOwner(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const auth = useMemo(
    () => ({
      owner,
      loading,
      login(token, nextOwner) {
        localStorage.setItem('patex_token', token);
        setOwner(nextOwner);
      },
      logout() {
        localStorage.removeItem('patex_token');
        setOwner(null);
      }
    }),
    [owner, loading]
  );

  return (
    <LanguageProvider>
      <ThemeContext.Provider value={{ theme, setTheme }}>
        <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
      </ThemeContext.Provider>
    </LanguageProvider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useTheme() {
  return useContext(ThemeContext);
}

export { useTranslation };
