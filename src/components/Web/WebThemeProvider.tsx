import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { lightColors, darkColors } from '../../theme/theme';

export const WebThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isDarkMode, theme } = useTheme();
  
  useEffect(() => {
    if (Platform.OS === 'web') {
      const htmlEl = document.documentElement;
      const bodyEl = document.body;
      
      // Set HTML and body background
      if (isDarkMode) {
        htmlEl.style.backgroundColor = darkColors.background;
        bodyEl.style.backgroundColor = darkColors.background;
        bodyEl.classList.add('dark-theme');
        bodyEl.classList.remove('light-theme');
      } else {
        htmlEl.style.backgroundColor = lightColors.background;
        bodyEl.style.backgroundColor = lightColors.background;
        bodyEl.classList.add('light-theme');
        bodyEl.classList.remove('dark-theme');
      }
      
      // Set CSS variables for use in web-specific styling
      htmlEl.style.setProperty('--primary-color', isDarkMode ? darkColors.primary : lightColors.primary);
      htmlEl.style.setProperty('--background-color', isDarkMode ? darkColors.background : lightColors.background);
      htmlEl.style.setProperty('--text-color', isDarkMode ? darkColors.text : lightColors.text);
      htmlEl.style.setProperty('--card-color', isDarkMode ? darkColors.card : lightColors.card);
      htmlEl.style.setProperty('--border-color', isDarkMode ? darkColors.border : lightColors.border);
      htmlEl.style.setProperty('--muted-color', isDarkMode ? darkColors.muted : lightColors.muted);
      
      // Update meta theme-color for browser chrome
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.setAttribute('content', isDarkMode ? darkColors.background : lightColors.background);
      } else {
        // Create meta tag if it doesn't exist
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.content = isDarkMode ? darkColors.background : lightColors.background;
        document.head.appendChild(meta);
      }
    }
  }, [isDarkMode]);
  
  // Just pass children through on non-web platforms
  return <>{children}</>;
};

export default WebThemeProvider;
