import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEMES } from '../constants/colors';
import { Appearance } from 'react-native';

const ThemeContext = createContext();

export const ThemeProvider = ({ children, themeName = 'default' }) => {
  const [currentTheme, setCurrentTheme] = useState(themeName);
  const [theme, setTheme] = useState(THEMES[currentTheme]);
  const [isDark, setIsDark] = useState(currentTheme === 'moonlight');
  const userToggledRef = useRef(false);

  // Set theme based on device color scheme unless user toggled manually
  const setThemeFromDevice = async () => {
    const savedTheme = await AsyncStorage.getItem('appTheme');
    if (!userToggledRef.current && (!savedTheme || savedTheme === 'default' || savedTheme === 'moonlight')) {
      const deviceScheme = Appearance.getColorScheme(); // "dark" or "light"
      const initialTheme = deviceScheme === 'dark' ? 'moonlight' : 'default';
      setCurrentTheme(initialTheme);
      setTheme(THEMES[initialTheme]);
      setIsDark(initialTheme === 'moonlight');
      await AsyncStorage.setItem('appTheme', initialTheme);
    } else if (savedTheme && THEMES[savedTheme]) {
      setCurrentTheme(savedTheme);
      setTheme(THEMES[savedTheme]);
      setIsDark(savedTheme === 'moonlight');
    }
  };

  useEffect(() => {
    setThemeFromDevice();

    const listener = Appearance.addChangeListener(() => {
      if (!userToggledRef.current) {
        setThemeFromDevice();
      }
    });

    return () => {
      listener.remove();
    };
  }, []);

  const toggleTheme = async () => {
    userToggledRef.current = true;
    const newTheme = currentTheme === 'default' ? 'moonlight' : 'default';
    const newIsDark = newTheme === 'moonlight';
    
    // Update all state together to avoid multiple renders
    setCurrentTheme(newTheme);
    setTheme(THEMES[newTheme]);
    setIsDark(newIsDark);
    
    // Save to storage asynchronously without blocking
    AsyncStorage.setItem('appTheme', newTheme).catch(err => 
      console.error('Error saving theme:', err)
    );
  };

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    theme,
    toggleTheme,
    isDark,
    currentTheme,
  }), [theme, isDark, currentTheme]);

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};