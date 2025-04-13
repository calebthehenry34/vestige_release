import { createTheme, lightColors as rneLightColors, darkColors as rneDarkColors } from '@rneui/themed';

// Define custom color palettes
export const lightColors = {
  ...rneLightColors, // Include default RNE UI light colors
  primary: '#ae52e3',
  secondary: '#6929C4',
  background: '#FFFFFF', // Light background
  white: '#FFFFFF',
  black: '#121212',
  grey0: '#393e42',
  grey1: '#43484d',
  grey2: '#5e6977',
  grey3: '#86939e',
  grey4: '#bdc6cf',
  grey5: '#e1e8ee',
  greyOutline: '#bbb',
  searchBg: '#393e42',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  disabled: 'hsl(208, 8%, 90%)',
  // Custom Vestige colors
  text: '#121212', // Dark text on light background
  muted: '#737373',
  border: '#E5E5E5',
  card: '#FFFFFF', // Light card background (using full white)
  inputBackground: '#FFFFFF',
  placeholder: '#A3A3A3',
};

export const darkColors = {
  ...rneDarkColors, // Include default RNE UI dark colors
  primary: '#ae52e3',
  secondary: '#9B51E0',
  background: '#121212', // Dark background
  white: '#FFFFFF',
  black: '#121212',
  grey0: '#E5E5E5', // Lighter grey for dark mode text
  grey1: '#A3A3A3',
  grey2: '#737373',
  grey3: '#525252',
  grey4: '#3A3A3A', // Darker grey for elements
  grey5: '#1E1E1E', // Very dark grey
  greyOutline: '#525252',
  searchBg: '#393e42',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  disabled: 'hsl(208, 8%, 90%)',
  // Custom Vestige colors
  text: '#F4F4F5', // Light text on dark background
  muted: '#A3A3A3',
  border: '#3A3A3A',
  card: '#1E1E1E', // Dark card background
  inputBackground: '#1E1E1E',
  placeholder: '#737373',
};

export const theme = createTheme({
  lightColors: lightColors,
  darkColors: darkColors,
  mode: 'dark', // Default mode, ThemeProvider will override
  components: {
    Input: {
      containerStyle: {
        paddingHorizontal: 0,
        marginBottom: 16,
      },
      inputContainerStyle: {
        borderWidth: 1,
        borderColor: darkColors.border, // Use dark color for default dark mode
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: darkColors.inputBackground, // Use dark color
      },
      inputStyle: {
        color: darkColors.text, // Use dark color
        fontFamily: 'Roobert-Regular',
        fontSize: 16,
        height: 40,
      },
      labelStyle: {
        color: darkColors.muted, // Use dark color
        fontFamily: 'Roobert-Medium',
        fontSize: 14,
        marginBottom: 8,
      },
      errorStyle: {
        color: darkColors.error, // Use dark color
        fontFamily: 'Roobert-Regular',
        fontSize: 12,
        marginTop: 4,
      },
    },
    Button: {
      raised: true,
      containerStyle: {
        borderRadius: 12,
        marginVertical: 8,
      },
      buttonStyle: {
        backgroundColor: darkColors.primary, // Use dark color
        height: 48,
        borderRadius: 12,
      },
      titleStyle: {
        color: darkColors.white, // Use dark color (assuming white text on primary button)
        fontFamily: 'Roobert-Medium',
        fontSize: 16,
        letterSpacing: 0.5,
      },
      disabledStyle: {
        backgroundColor: darkColors.grey4, // Use dark color
        opacity: 0.5,
      },
      disabledTitleStyle: {
        color: darkColors.grey2, // Use dark color
      },
    },
    Text: {
      style: {
        color: darkColors.text, // Use dark color
        fontFamily: 'Roobert-Regular',
        fontSize: 16,
      },
      h1Style: {
        color: darkColors.text, // Ensure headings also use theme color
        fontFamily: 'Roobert-Regular',
        fontSize: 32,
        letterSpacing: -0.5,
        marginBottom: 16,
      },
      h2Style: {
        color: darkColors.text,
        fontFamily: 'Roobert-Regular',
        fontSize: 24,
        letterSpacing: -0.25,
        marginBottom: 12,
      },
      h3Style: {
        color: darkColors.text,
        fontFamily: 'Roobert-Medium',
        fontSize: 20,
        marginBottom: 8,
      },
      h4Style: {
        color: darkColors.text,
        fontFamily: 'Roobert-Medium',
        fontSize: 18,
        marginBottom: 8,
      },
    },
    // Add other component default styles as needed
  },
});

/* --- Removed the duplicated color blocks below --- */
