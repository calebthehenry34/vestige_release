import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ScrollView } from 'react-native';
import Slider from '@react-native-community/slider';
import { MediaItem, MediaAdjustments, DEFAULT_ADJUSTMENTS } from '../../utils/types';
import { MediaPreview } from './MediaPreview';
import { initializeGL } from '../../utils/glProcessing';

export interface MediaEditorProps {
  item: MediaItem;
  onSave: (result: { uri: string; adjustments: MediaAdjustments }) => void;
  onCancel: () => void;
}

export const MediaEditor: React.FC<MediaEditorProps> = ({ item, onSave, onCancel }) => {
  const [adjustments, setAdjustments] = useState<MediaAdjustments>(DEFAULT_ADJUSTMENTS);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    initializeGL().catch(console.error);
  }, []);

  const handleAdjustmentChange = useCallback((key: keyof MediaAdjustments, value: number) => {
    setAdjustments(prev => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const handleSave = useCallback(async () => {
    setProcessing(true);
    try {
      // Apply GL adjustments and get processed image URI
      const { applyGLAdjustments } = require('../../utils/glProcessing');
      const processedUri = await applyGLAdjustments(
        item.uri,
        adjustments,
        { width: item.width || 0, height: item.height || 0 }
      );
      
      if (!processedUri) {
        throw new Error('Failed to process image');
      }

      onSave({ uri: processedUri, adjustments });
    } catch (error) {
      console.error('Error saving media:', error);
    } finally {
      setProcessing(false);
    }
  }, [item.uri, item.width, item.height, adjustments, onSave]);

  const adjustmentControls = [
    { key: 'brightness', label: 'Brightness', min: -1, max: 1 },
    { key: 'contrast', label: 'Contrast', min: -1, max: 1 },
    { key: 'saturation', label: 'Saturation', min: -1, max: 1 },
    { key: 'temperature', label: 'Temperature', min: -1, max: 1 },
    { key: 'tint', label: 'Tint', min: -1, max: 1 },
    { key: 'highlights', label: 'Highlights', min: -1, max: 1 },
    { key: 'shadows', label: 'Shadows', min: -1, max: 1 },
    { key: 'sharpness', label: 'Sharpness', min: 0, max: 1 },
    { key: 'vignette', label: 'Vignette', min: 0, max: 1 },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.previewContainer}>
        <MediaPreview
          item={item}
          adjustments={adjustments}
          onLoad={() => console.log('Preview loaded')}
        />
      </View>

      <ScrollView style={styles.controls} showsVerticalScrollIndicator={false}>
        {adjustmentControls.map(({ key, label, min, max }) => (
          <View key={key} style={styles.controlRow}>
            <View style={styles.labelContainer}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value}>
                {adjustments[key as keyof MediaAdjustments].toFixed(2)}
              </Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={min}
              maximumValue={max}
              value={adjustments[key as keyof MediaAdjustments]}
              onValueChange={(value: number) => handleAdjustmentChange(key as keyof MediaAdjustments, value)}
              minimumTrackTintColor="#007AFF"
              maximumTrackTintColor="#CCCCCC"
            />
          </View>
        ))}
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={onCancel}>
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.saveButton]}
          onPress={handleSave}
          disabled={processing}
        >
          <Text style={[styles.buttonText, styles.saveButtonText]}>
            {processing ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewContainer: {
    flex: 1,
    maxHeight: '50%',
  },
  controls: {
    flex: 1,
    padding: 16,
    backgroundColor: '#111',
  },
  controlRow: {
    marginBottom: 16,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: '#FFF',
    fontSize: 14,
  },
  value: {
    color: '#999',
    fontSize: 14,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#111',
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 8,
    backgroundColor: '#333',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    textAlign: 'center',
  },
  saveButtonText: {
    fontWeight: 'bold',
  },
});
