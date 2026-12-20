import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import {
  applyThemeToDocument,
  resolveInitialTheme,
  THEMES,
  toggleTheme
} from "./theme";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => resolveInitialTheme());

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const flip = useCallback(() => {
    setTheme((current) => toggleTheme(current));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme: flip,
      isDark: theme === THEMES.dark
    }),
    [theme, flip]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
