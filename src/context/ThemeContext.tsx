import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ThemeTransition from '../components/Common/ThemeTransition';
import { lightColors, darkColors } from '../theme/theme'; // Import theme objects

type ThemeMode = 'light' | 'dark'; // Renamed from Theme

// Define the shape of the context value
interface ThemeContextType {
  themeMode: ThemeMode; // The name of the current theme ('light' or 'dark')
  theme: typeof lightColors | typeof darkColors; // The actual theme object with colors
  isDarkMode: boolean;
  toggleTheme: () => void;
  isTransitioning: boolean;
}

// Create the context with a default value
export const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'dark', // Default mode name
  theme: darkColors, // Default theme object
  isDarkMode: true,
  toggleTheme: () => {},
  isTransitioning: false,
});

const THEME_STORAGE_KEY = '@vestige_theme_preference';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // State for the actual theme mode ('light' | 'dark')
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  // State for the visually displayed theme mode during transitions
  const [visualThemeMode, setVisualThemeMode] = useState<ThemeMode>('light');
  // State to track if the initial theme has been loaded from storage
  const [isLoaded, setIsLoaded] = useState(false);
  // State to track if a theme transition animation is in progress
  const [isTransitioning, setIsTransitioning] = useState(false);
  // State to hold the theme mode we are transitioning *to*
  const [pendingThemeMode, setPendingThemeMode] = useState<ThemeMode | null>(
    null
  );

  // Load saved theme preference on component mount
  useEffect(() => {
    const loadSavedTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === 'light' || savedthemeMode === 'dark') {
          setThemeMode(savedTheme);
          setVisualThemeMode(savedTheme); // Initialize visual theme as well
        }
      } catch (error) {
        console.error('Error loading theme preference:', error);
      } finally {
        setIsLoaded(true); // Mark loading as complete
      }
    };
    loadSavedTheme();
  }, []);

  // Update visual theme immediately when a transition starts
  useEffect(() => {
    if (pendingThemeMode) {
      setVisualThemeMode(pendingThemeMode);
    }
  }, [pendingThemeMode]);

  // Update the actual themeMode state *after* the transition animation completes
  useEffect(() => {
    if (pendingThemeMode && !isTransitioning) {
      setThemeMode(pendingThemeMode); // Apply the new theme mode
      // Save the new preference
      AsyncStorage.setItem(THEME_STORAGE_KEY, pendingThemeMode).catch((error) =>
        console.error('Error saving theme preference:', error)
      );
      setPendingThemeMode(null); // Clear the pending state
    }
  }, [pendingThemeMode, isTransitioning]);

  // Function to initiate theme toggling
  const toggleTheme = useCallback(() => {
    const newThemeMode = themeMode === 'light' ? 'dark' : 'light';
    setPendingThemeMode(newThemeMode); // Set the target theme
    setIsTransitioning(true); // Start the transition animation
  }, [themeMode]);

  // Callback for when the transition animation finishes
  const handleTransitionComplete = useCallback(() => {
    setIsTransitioning(false); // Mark transition as complete
  }, []);

  // Determine the current theme object and dark mode status based on the *visual* theme
  const currentThemeObject =
    visualThemeMode === 'dark' ? darkColors : lightColors;
  const isDarkMode = visualThemeMode === 'dark';

  // Don't render children until the initial theme is loaded
  if (!isLoaded) {
    return null; // Or return a loading spinner component
  }

  // Provide the context value to children
  return (
    <ThemeContext.Provider
      value={{
        themeMode: visualThemeMode, // Provide the current visual theme mode name
        theme: currentThemeObject, // Provide the actual theme object
        isDarkMode,
        toggleTheme,
        isTransitioning,
      }}
    >
      {children}
      {/* Render the transition overlay */}
      <ThemeTransition
        isVisible={isTransitioning}
        onAnimationComplete={handleTransitionComplete}
        targetTheme={pendingThemeMode || undefined} // Pass the target theme mode
      />
    </ThemeContext.Provider>
  );
};

// Custom hook to easily access the theme context
export const useTheme = () => useContext(ThemeContext);
