// This file is required by expo-router to handle errors
import { View, Text, StyleSheet } from 'react-native';
import React from 'react';

export default function ErrorPage({ error }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.text}>{error?.message || 'An unknown error occurred'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#dc3545',
  },
  text: {
    fontSize: 16,
    color: '#495057',
    textAlign: 'center',
    marginBottom: 24,
  },
});
