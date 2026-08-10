import React, { createContext, useContext, useMemo, useState } from 'react';

const ThemeContext = createContext({
  theme: {
    background: '#ffffff',
    text: '#111111',
    textLight: '#6b7280',
    accent: '#b91c1c',
    card: '#ffffff',
    border: '#e5e7eb',
    shadow: '#000000',
    black: '#000000',
  },
  isDark: false,
  toggleTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

const lightTheme = {
  background: '#ffffff',
  text: '#111827',
  textLight: '#6b7280',
  accent: '#b91c1c',
  card: '#f8fafc',
  border: '#e5e7eb',
  shadow: '#000000',
  black: '#000000',
};

const darkTheme = {
  background: '#0f172a',
  text: '#f8fafc',
  textLight: '#cbd5e1',
  accent: '#f97316',
  card: '#1e293b',
  border: '#334155',
  shadow: '#000000',
  black: '#000000',
};

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(false);

  const value = useMemo(
    () => ({
      theme: isDark ? darkTheme : lightTheme,
      isDark,
      toggleTheme: () => setIsDark((prev) => !prev),
    }),
    [isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export default ThemeProvider;
