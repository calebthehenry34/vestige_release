import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');
const TERMINAL_FONT = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

interface BootSequenceProps {
  onComplete: () => void;
  username?: string;
}

const DesktopBootSequence: React.FC<BootSequenceProps> = ({ onComplete, username = 'user' }) => {
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scanlineAnim = useRef(new Animated.Value(0)).current;
  const bootProgress = useRef(new Animated.Value(0)).current;
  
  // Boot sequence states
  const [currentPhase, setCurrentPhase] = useState(0);
  const [biosLines, setBiosLines] = useState<string[]>([]);
  const [bootLines, setBootLines] = useState<string[]>([]);
  const [progressBar, setProgressBar] = useState(0);
  const [showWelcome, setShowWelcome] = useState(false);

  // BIOS text messages
  const biosMessages = [
    'VESTIGE BIOS v3.2.1',
    'Copyright (C) 2025 Wild Sky Technologies',
    '',
    'Performing system checks...',
    'CPU: Quantum 9000 @ 5.2GHz',
    'Memory Test: 16384K OK',
    'Storage: 1TB SSD Detected',
    'Network: Connected',
    '',
    'System POST completed successfully.',
    'Initializing boot sequence...',
    '',
    'Loading Vestige OS...',
  ];

  // Boot text messages
  const bootMessages = [
    'Mounting social filesystem... OK',
    'Initializing user interface... OK',
    'Loading profile data... OK',
    'Connecting to cloud services... OK', 
    'Starting feed services... OK',
    'Preparing notification system... OK',
    'Loading media assets... OK',
    'Initializing user session... OK',
    `Welcome back, ${username}!`,
    'Launching Vestige desktop environment...',
  ];

  // Scanline animation
  useEffect(() => {
    Animated.loop(
      Animated.timing(scanlineAnim, {
        toValue: height,
        duration: 8000,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  // Main boot sequence animation
  useEffect(() => {
    // Start with a fade in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();

    // Phase 1: BIOS screen
    const biosInterval = setInterval(() => {
      setBiosLines(prev => {
        if (prev.length >= biosMessages.length) {
          clearInterval(biosInterval);
          setTimeout(() => setCurrentPhase(1), 1000); // Move to next phase
          return prev;
        }
        // Fix: Ensure we're returning a string[] without undefined values
        return [...prev, biosMessages[prev.length] || ''];
      });
    }, 180); // Speed of BIOS text appearance

    return () => clearInterval(biosInterval);
  }, []);

  // Phase 2: Boot messages and progress
  useEffect(() => {
    if (currentPhase !== 1) return;
    
    // Progress bar animation
    Animated.timing(bootProgress, {
      toValue: 100,
      duration: 6000, // Total boot time
      useNativeDriver: false,
    }).start();
    
    // Boot messages
    const bootInterval = setInterval(() => {
      setBootLines(prev => {
        if (prev.length >= bootMessages.length) {
          clearInterval(bootInterval);
          setTimeout(() => setCurrentPhase(2), 500); // Move to welcome screen
          return prev;
        }
        // Fix: Ensure we're returning a string[] without undefined values
        return [...prev, bootMessages[prev.length] || ''];
      });
    }, 500); // Speed of boot messages
    
    // Progress bar update
    const progressInterval = setInterval(() => {
      bootProgress.addListener(({ value }) => {
        setProgressBar(value);
      });
    }, 100);

    return () => {
      clearInterval(bootInterval);
      clearInterval(progressInterval);
    };
  }, [currentPhase]);

  // Phase 3: Welcome and fade to desktop
  useEffect(() => {
    if (currentPhase !== 2) return;

    setShowWelcome(true);
    
    // Fade out to desktop
    setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }).start(() => {
        onComplete(); // Boot sequence complete, go to real app
      });
    }, 1500);
  }, [currentPhase]);

  // Render BIOS screen
  const renderBiosScreen = () => (
    <View style={styles.biosContainer}>
      {biosLines.map((line, index) => (
        <Text key={index} style={styles.biosText}>
          {line}
        </Text>
      ))}
    </View>
  );

  // Render boot screen with progress
  const renderBootScreen = () => (
    <View style={styles.bootContainer}>
      <View style={styles.bootTextContainer}>
        {bootLines.map((line, index) => (
          <Text key={index} style={styles.bootText}>
            {line}
          </Text>
        ))}
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progressBar}%` }]} />
        </View>
        <Text style={styles.progressText}>{Math.floor(progressBar)}%</Text>
      </View>
    </View>
  );

  // Render welcome screen
  const renderWelcomeScreen = () => (
    <LinearGradient
      colors={['#000080', '#0000C0']} // Classic Windows/DOS blue
      style={styles.welcomeContainer}
    >
      <Text style={styles.welcomeText}>Welcome to Vestige</Text>
    </LinearGradient>
  );

  return (
    <Animated.View 
      style={[
        styles.container, 
        { opacity: fadeAnim }
      ]}
    >
      {/* CRT Scanline effect */}
      <Animated.View 
        style={[
          styles.scanline, 
          { transform: [{ translateY: scanlineAnim }] }
        ]} 
      />
      
      {/* Main content based on current phase */}
      {currentPhase === 0 && renderBiosScreen()}
      {currentPhase === 1 && renderBootScreen()}
      {currentPhase === 2 && showWelcome && renderWelcomeScreen()}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    zIndex: 1000,
  },
  scanline: {
    position: 'absolute',
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    zIndex: 1001,
  },
  biosContainer: {
    flex: 1,
    padding: 15,
  },
  biosText: {
    fontFamily: TERMINAL_FONT,
    fontSize: 14,
    color: '#C0C0C0', // Light gray
    marginBottom: 5,
  },
  bootContainer: {
    flex: 1,
    backgroundColor: '#000',
    paddingHorizontal: 15,
    justifyContent: 'space-between',
    paddingBottom: 40,
    paddingTop: 20,
  },
  bootTextContainer: {
    flex: 1,
  },
  bootText: {
    fontFamily: TERMINAL_FONT,
    fontSize: 14,
    color: '#00FF00', // Green
    marginBottom: 8,
  },
  progressContainer: {
    marginTop: 20,
  },
  progressBarContainer: {
    height: 15,
    backgroundColor: '#333',
    borderRadius: 5,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#666',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#00AA00', // Dark green
  },
  progressText: {
    fontFamily: TERMINAL_FONT,
    fontSize: 12,
    color: '#00FF00',
    textAlign: 'center',
    marginTop: 5,
  },
  welcomeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeText: {
    fontFamily: TERMINAL_FONT,
    fontSize: 32,
    color: 'white',
    fontWeight: 'bold',
  },
});

export default DesktopBootSequence;
