import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TextInputProps,
  TouchableOpacity,
  Platform,
} from 'react-native';
import BlinkingCursor from './BlinkingCursor';

interface TerminalInputLineProps extends TextInputProps {
  prompt?: string;
  promptStyle?: TextStyle;
  inputStyle?: TextStyle;
  cursorColor?: string;
  containerStyle?: ViewStyle;
  onSubmit?: () => void; // Optional: Handle submit action
  toggleElement?: React.ReactNode; // Optional element to render at the end
}

const TerminalInputLine: React.FC<TerminalInputLineProps> = ({
  prompt = '> ',
  promptStyle,
  inputStyle,
  cursorColor = '#00FF00',
  containerStyle,
  onSubmit,
  value, // Ensure value and onChangeText are passed down
  onChangeText,
  toggleElement, // Destructure the new prop
  ...rest // Pass remaining TextInput props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const textInputRef = useRef<TextInput>(null);

  const handleFocus = () => setIsFocused(true);
  const handleBlur = () => setIsFocused(false);

  // Combine default and provided styles
  const combinedPromptStyle = [styles.prompt, promptStyle];
  const combinedInputStyle = [styles.input, inputStyle];
  const combinedContainerStyle = [styles.container, containerStyle];

  // Function to focus the TextInput when the line is pressed
  const focusInput = () => {
    textInputRef.current?.focus();
  };

  const cursorHeight = StyleSheet.flatten(combinedInputStyle).fontSize ?? 16;

  return (
    // Use a View for the main container to hold input and toggle side-by-side
    <View style={combinedContainerStyle}>
      {/* TouchableOpacity now wraps only the input part */}
      <TouchableOpacity onPress={focusInput} activeOpacity={1} style={styles.inputWrapper}>
        <Text style={combinedPromptStyle}>{prompt}</Text>
        
        {/* Render cursor *before* input only if focused and empty */}
        {isFocused && !value && (
          <BlinkingCursor
            isFocused={true}
            cursorColor={cursorColor}
            cursorHeight={cursorHeight}
            style={{ marginLeft: 0 }} // Position right after prompt
          />
        )}

        <TextInput
          ref={textInputRef}
          style={combinedInputStyle}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={onSubmit} // Handle submit from keyboard
          blurOnSubmit={false} // Keep keyboard open on submit if needed, adjust as necessary
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          selectionColor={'transparent'} // Hide default selection cursor/highlight
          placeholderTextColor={cursorColor + '80'} // Dimmed cursor color for placeholder
          {...rest} // Pass down other props like placeholder, secureTextEntry, etc.
        />

        {/* Render cursor *after* input only if focused and NOT empty */}
        {isFocused && value && (
          <BlinkingCursor
            isFocused={true}
            cursorColor={cursorColor}
            cursorHeight={cursorHeight}
            style={{ marginLeft: 2 }} // Add slight margin after text
          />
        )}
      </TouchableOpacity>
      
      {/* Render the toggle element if provided, outside the touchable input area */}
      {toggleElement && (
        <View style={styles.toggleContainer}>
          {toggleElement}
        </View>
      )}
     </View>
   );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Platform.OS === 'ios' ? 8 : 4, // Adjust padding for different platforms
    width: '100%',
  },
  inputWrapper: { // New wrapper for prompt, input, and cursor
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1, // Allow this part to take up most space
  },
  prompt: {
    color: '#00FF00', // Green prompt
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', // Monospaced font
    fontSize: 16,
    marginRight: 5, // Space between prompt and input/cursor
  },
  input: {
    // Input takes space but cursor is rendered separately when empty
    color: '#00FF00', // Green text
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', // Monospaced font
    fontSize: 16,
    paddingVertical: 0, // Remove default padding
    paddingHorizontal: 0,
    margin: 0,
    borderWidth: 0, // No border
    backgroundColor: 'transparent', // No background
    minHeight: 20, // Ensure it has some height
    // Allow input to grow horizontally if needed, but cursor handles positioning
    flexShrink: 1, 
  },
  toggleContainer: { // Style for the toggle element container
    marginLeft: 8, // Add some space before the toggle
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default TerminalInputLine;
