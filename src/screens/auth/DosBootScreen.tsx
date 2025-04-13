import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Platform, ScrollView } from 'react-native';
import BlinkingCursor from '../../components/Common/BlinkingCursor'; // Re-use the cursor

const TERMINAL_FONT = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
const BOOT_COLOR = '#AAAAAA'; // Classic white/grey for DOS boot
const BOOT_HIGHLIGHT_COLOR = '#FFFFFF'; // Brighter white

// Shortened boot sequence (~30% fewer messages and faster delays)
const bootMessages = [
  { text: 'Vestige BIOS v1.0.0', delay: 400 },
  { text: 'Initializing system...', delay: 250 },
  { text: 'Memory check: 640K OK', delay: 600 },
  { text: 'Detecting primary master... Vestige HD', delay: 300 },
  // Removed slave/secondary detection & HIMEM
  { text: 'Loading VDOS...', delay: 500 },
  { text: 'Starting Vestige Network Interface...', delay: 500 },
  { text: 'Network adapter detected.', delay: 300 },
  { text: 'Assigning IP address via DHCP...', delay: 700 },
  { text: 'IP Address: 192.168.1.101', delay: 250 },
  // Removed Subnet Mask
  { text: 'Gateway: 192.168.1.1', delay: 250 },
  { text: 'Loading Authentication Module...', delay: 600 },
  { text: 'Ready.', delay: 400 },
  { text: '', delay: 200 }, // Blank line
];

interface DosBootScreenProps {
  onComplete: () => void; // Callback when the sequence finishes
}

const DosBootScreen: React.FC<DosBootScreenProps> = ({ onComplete }) => {
  const [displayedLines, setDisplayedLines] = useState<string[]>([]);
  const [showCursor, setShowCursor] = useState(true);

  useEffect(() => {
    let currentDelay = 0;
    let lines: string[] = [];
    const timeouts: NodeJS.Timeout[] = []; // Keep track of timeouts

    bootMessages.forEach((msg, index) => {
      const timeoutId = setTimeout(() => {
        lines = [...lines, msg.text];
        setDisplayedLines([...lines]); // Update state with new line

        // If it's the last message, trigger completion and hide cursor
        if (index === bootMessages.length - 1) {
          setShowCursor(false);
          const finalTimeoutId = setTimeout(onComplete, 500); // Short pause before calling onComplete
          timeouts.push(finalTimeoutId);
        }
      }, currentDelay);
      timeouts.push(timeoutId);
      currentDelay += msg.delay;
    });

    // Cleanup function to clear all scheduled timeouts if component unmounts early
    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [onComplete]);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {displayedLines.map((line, index) => (
          <Text key={index} style={styles.bootText}>
            {line}
          </Text>
        ))}
        {showCursor && (
          <View style={styles.cursorContainer}>
            <BlinkingCursor isFocused={true} cursorColor={BOOT_HIGHLIGHT_COLOR} />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000', // Black background
    padding: 10,
    marginTop: 50,
  },
  scrollContent: {
    paddingBottom: 20, // Ensure cursor is visible if content scrolls
  },
  bootText: {
    fontFamily: TERMINAL_FONT,
    color: BOOT_COLOR,
    fontSize: 14,
    marginBottom: 3, // Tighter spacing for boot text
  },
  cursorContainer: {
    flexDirection: 'row', // Needed for BlinkingCursor positioning
  },
});

export default DosBootScreen;
