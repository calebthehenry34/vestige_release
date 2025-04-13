import React, { useState, useEffect } from 'react';
import { Text, StyleSheet, Platform, View } from 'react-native';
import BlinkingCursor from './BlinkingCursor'; // Import cursor for effect

const TERMINAL_FONT = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
const TERMINAL_COLOR = '#ae25c3';

// Simple ASCII Art for "Vestige" - Adjust spacing/characters for desired look
// Escaped backslashes
const logoString = `
==========================================================================
|                                                                        |
| ____    ____  _______     _______.___________. __    _______  _______  |
| \\   \\  /   / |   ____|   /       |           ||  |  /  _____||   ____| |
|  \\   \\/   /  |  |__     |   (---- ---|  |---- |  | |  |  __  |  |__    |
|   \\      /   |   __|     \\   \\       |  |     |  | |  | |_ | |   __|   |
|    \\    /    |  |____.----)   |      |  |     |  | |  |__| | |  |____  |
|     \\__/     |_______|_______/       |__|     |__|  \\______| |_______| |
|                                                                        |
==========================================================================
`;

// Split the logo into lines, removing the initial blank line from template literal
const logoLines = logoString.split('\n').slice(1);

interface TerminalLogoHeaderProps {
  onComplete: () => void; // Callback when animation finishes
  color?: string;
  fontFamily?: string;
  fontSize?: number;
  lineDelay?: number; // Delay between lines
}

const TerminalLogoHeader: React.FC<TerminalLogoHeaderProps> = ({
  onComplete,
  color = TERMINAL_COLOR,
  fontFamily = TERMINAL_FONT,
  fontSize = 10,
  lineDelay = 50, // Short delay between lines (e.g., 50ms)
}) => {
  const [displayedLines, setDisplayedLines] = useState<string[]>([]);
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    let currentDelay = 0;
    const timeouts: NodeJS.Timeout[] = [];

    logoLines.forEach((line, index) => {
      const timeoutId = setTimeout(() => {
        // Use functional update to ensure we have the latest state
        setDisplayedLines(prevLines => [...prevLines, line]);

        // If it's the last line, trigger completion and hide cursor
        if (index === logoLines.length - 1) {
          setShowCursor(false);
          const finalTimeoutId = setTimeout(onComplete, 300); // Short pause after logo finishes
           timeouts.push(finalTimeoutId);
        }
      }, currentDelay);
      timeouts.push(timeoutId);
      currentDelay += lineDelay;
    });

    // Cleanup function
    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [onComplete, lineDelay]);

  const logoStyle = {
    fontFamily: fontFamily,
    color: color,
    fontSize: fontSize,
    lineHeight: fontSize * 1.2, // Keep adjusted line height
  };

  return (
    <View style={styles.container}>
      {/* Render displayed lines */}
      {displayedLines.map((line, index) => (
         // Use index as key since lines might not be unique if empty
        <Text key={index} style={logoStyle}>{line}</Text>
      ))}
      {/* Show cursor only while animating */}
      {showCursor && (
         <View style={styles.cursorContainer}>
            <BlinkingCursor isFocused={true} cursorColor={color} cursorHeight={fontSize * 1.2}/>
         </View>
       )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 50,
    marginBottom: 20,
    alignItems: 'flex-start',
  },
   cursorContainer: {
     flexDirection: 'row', // Needed for BlinkingCursor positioning
   },
});

export default TerminalLogoHeader;
