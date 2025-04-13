import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

type LocationSelectorProps = {
  currentLocation: any;
  onLocationSelect: (location: any) => void;
  onNext: () => void;
};

const LocationSelector = ({ 
  currentLocation,
  onLocationSelect,
  onNext
}: LocationSelectorProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add Location</Text>
      
      <TouchableOpacity
        style={styles.button}
        onPress={() => {
          // TODO: Implement location selection
          onLocationSelect({ name: 'Sample Location' });
        }}
      >
        <Text style={styles.buttonText}>Select Location</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.nextButton]}
        onPress={onNext}
      >
        <Text style={styles.buttonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 16,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#333',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  nextButton: {
    backgroundColor: '#444',
    marginTop: 'auto',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  }
});

export default LocationSelector;
