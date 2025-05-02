import React, { useEffect } from 'react';
import { View, StyleSheet, Animated, Image } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { useAuth } from '../context/AuthContext';
import { router } from 'expo-router';

const SplashScreen = () => {
  const fadeAnim = new Animated.Value(0);
  const { user, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    const timeout = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }).start(() => {
        if (isAuthenticated && user) {
          router.replace({
            pathname: '/(app)/(stacks)/(tabs)',
          });
        } else {
          router.replace('/(auth)');
        }
      });
    }, 500); // Small delay to ensure smooth transition

    return () => clearTimeout(timeout);
  }, [user, isLoading, isAuthenticated]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <Image
          source={require('../../assets/logov.png')}
          style={{ width: 100, height: 100 }}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 100,
    height: 100,
  },
});

export default SplashScreen;
