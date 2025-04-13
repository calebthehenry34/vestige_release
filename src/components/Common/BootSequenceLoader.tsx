import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

const TERMINAL_FONT = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
const TERMINAL_COLOR = '#00FF00'; // Green

const bootMessages = [
  'Initializing authentication sequence...',
  'Connecting to secure server...',
  'Establishing encrypted tunnel...',
  'Verifying credentials...',
  'Checking security protocols...',
  'Accessing user database...',
  'Processing request...',
  'Finalizing connection...',
  'Almost there...',
];

interface BootSequenceLoaderProps {
  color?: string;
  fontFamily?: string;
  fontSize?: number;
}

const BootSequenceLoader: React.FC<BootSequenceLoaderProps> = ({
  color = TERMINAL_COLOR,
  fontFamily = TERMINAL_FONT,
  fontSize = 14,
}) => {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [displayedMessages, setDisplayedMessages] = useState<string[]>([]);

  useEffect(() => {
    setDisplayedMessages([]); // Reset on mount/remount
    setCurrentMessageIndex(0); // Reset index

    const interval = setInterval(() => {
      setCurrentMessageIndex((prevIndex) => {
        const nextIndex = prevIndex + 1;
        // Add the current message to displayed messages
        setDisplayedMessages((prev) => [...prev, bootMessages[prevIndex % bootMessages.length]]);

        // Stop interval if we've shown all messages once (or loop indefinitely)
        // For a loader, looping might be better. Let's loop.
        return nextIndex; // Continue looping through messages
      });
    }, 750); // Adjust delay as needed (e.g., 750ms)

    return () => clearInterval(interval); // Cleanup on unmount
  }, []); // Run only once on mount

  const textStyle = {
    fontFamily: fontFamily,
    color: color,
    fontSize: fontSize,
    marginBottom: 5,
  };

  return (
    <View style={styles.container}>
      {displayedMessages.map((msg, index) => (
        <Text key={index} style={textStyle}>
          {msg}
        </Text>
      ))}
      {/* Optionally add a blinking cursor at the end */}
      {/* <BlinkingCursor isFocused={true} cursorColor={color} /> */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
    marginBottom: 5,
  },
});

export default BootSequenceLoader;
