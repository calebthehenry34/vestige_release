import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';

type Adjustments = {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  sharpness: number;
};

type ImageAdjustmentsProps = {
  initialAdjustments?: Adjustments;
  onAdjustmentsChange: (adjustments: Adjustments) => void;
  onClose?: () => void;
};

const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  sharpness: 0,
};

const ImageAdjustments: React.FC<ImageAdjustmentsProps> = ({ 
  initialAdjustments,
  onAdjustmentsChange,
  onClose 
}) => {
  const [adjustments, setAdjustments] = React.useState<Adjustments>(
    initialAdjustments || DEFAULT_ADJUSTMENTS
  );

  const ADJUSTMENT_CONFIG = [
    { key: 'brightness' as const, name: 'Brightness', min: -100, max: 100 },
    { key: 'contrast' as const, name: 'Contrast', min: -100, max: 100 },
    { key: 'saturation' as const, name: 'Saturation', min: -100, max: 100 },
    { key: 'temperature' as const, name: 'Temperature', min: -100, max: 100 },
    { key: 'sharpness' as const, name: 'Sharpness', min: -100, max: 100 },
  ];

  const handleAdjustmentChange = (key: keyof Adjustments, value: number) => {
    const newAdjustments = {
      ...adjustments,
      [key]: value,
    };
    setAdjustments(newAdjustments);
    onAdjustmentsChange(newAdjustments);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Adjustments</Text>
      </View>

      {/* Adjustments */}
      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {ADJUSTMENT_CONFIG.map((config) => (
          <View key={config.key} style={styles.adjustmentContainer}>
            <View style={styles.labelContainer}>
              <Text style={styles.adjustmentName}>
                {config.name}
              </Text>
              <Text style={styles.adjustmentValue}>
                {Math.round(adjustments[config.key])}
              </Text>
            </View>
            <View style={styles.sliderContainer}>
              <Slider
                style={styles.slider}
                minimumValue={config.min}
                maximumValue={config.max}
                value={adjustments[config.key]}
                onValueChange={(value) => handleAdjustmentChange(config.key, value)}
                minimumTrackTintColor="#007AFF"
                maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
                thumbTintColor="#fff"
              />
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 16,
  },
  closeButton: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  adjustmentContainer: {
    marginBottom: 20,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  adjustmentName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  adjustmentValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    width: 40,
    textAlign: 'right',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
  },
  slider: {
    flex: 1,
    height: 40,
  },
});

export default ImageAdjustments;
