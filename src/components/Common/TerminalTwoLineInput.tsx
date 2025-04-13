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

interface TerminalTwoLineInputProps extends TextInputProps {
  prompt?: string;
  promptStyle?: TextStyle;
  inputStyle?: TextStyle;
  cursorColor?: string;
  containerStyle?: ViewStyle;
  onSubmit?: () => void; // Optional: Handle submit action
  toggleElement?: React.ReactNode; // Optional element to render at the end
}

const TerminalTwoLineInput: React.FC<TerminalTwoLineInputProps> = ({
  prompt = '> ',
  promptStyle,
  inputStyle,
  cursorColor = '#00FF00',
  containerStyle,
  onSubmit,
  value, // Ensure value and onChangeText are passed down
  onChangeText,
  toggleElement, // For password visibility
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
    <View style={combinedContainerStyle}>
      {/* Prompt line */}
      <View style={styles.promptLine}>
        <Text style={combinedPromptStyle}>{prompt}</Text>
      </View>
      
      {/* Input line with blinking cursor */}
      <View style={styles.inputLine}>
        <TouchableOpacity 
          onPress={focusInput} 
          activeOpacity={1} 
          style={styles.inputWrapper}
        >
          {/* Render cursor *before* input only if focused and empty */}
          {isFocused && !value && (
            <BlinkingCursor
              isFocused={true}
              cursorColor={cursorColor}
              cursorHeight={cursorHeight}
              style={{ marginLeft: 0 }}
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
            blurOnSubmit={false} // Keep keyboard open on submit if needed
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 4,
  },
  promptLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2, // Small gap between prompt and input
  },
  inputLine: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10, // Indent the input line to simulate terminal
    marginBottom:15,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1, // Allow this part to take up most space
  },
  prompt: {
    color: '#f1f1f2',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', // Monospaced font
    fontSize: 14,
  },
  input: {
    color: '#f1f1f2', // Green text
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', // Monospaced font
    fontSize: 13,
    paddingVertical: 0, // Remove default padding
    paddingHorizontal: 0,
    margin: 0,
    borderWidth: 0, // No border
    backgroundColor: 'transparent', // No background
    minHeight: 20, // Ensure it has some height
    flexShrink: 1, 
  },
  toggleContainer: {
    marginLeft: 8, // Add some space before the toggle
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default TerminalTwoLineInput;
