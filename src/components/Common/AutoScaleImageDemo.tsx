import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import AutoScaleImage from './AutoScaleImage';

/**
 * Demonstration component showing how to use the AutoScaleImage component
 * This serves as a replacement for react-native-auto-scale-image or react-native-scalable-image
 */
const AutoScaleImageDemo: React.FC = () => {
  // Example image URLs
  const remoteImageUrl = 'https://picsum.photos/800/600';
  
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>AutoScaleImage Usage Examples</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fixed width (200px)</Text>
        <AutoScaleImage
          source={{ uri: remoteImageUrl }}
          width={200}
          style={styles.image}
        />
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fixed height (150px)</Text>
        <AutoScaleImage
          source={{ uri: remoteImageUrl }}
          height={150}
          style={styles.image}
        />
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Both width (250px) and height (100px)</Text>
        <AutoScaleImage
          source={{ uri: remoteImageUrl }}
          width={250}
          height={100}
          style={styles.image}
        />
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>With maxWidth (300px)</Text>
        <AutoScaleImage
          source={{ uri: remoteImageUrl }}
          maxWidth={300}
          style={styles.image}
        />
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>With custom container style</Text>
        <AutoScaleImage
          source={{ uri: remoteImageUrl }}
          width={200}
          containerStyle={styles.customContainer}
          style={styles.image}
        />
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Local image example</Text>
        <Text style={styles.note}>
          Replace require('./path/to/image.jpg') with your local image path
        </Text>
        {/* Uncomment and replace with your local image
        <AutoScaleImage
          source={require('../../assets/images/logo.png')}
          width={150}
          style={styles.image}
        />
        */}
      </View>
      
      <View style={styles.codeExample}>
        <Text style={styles.codeTitle}>Example usage:</Text>
        <Text style={styles.code}>
          {`import AutoScaleImage from '../components/Common/AutoScaleImage';

// In your component:
<AutoScaleImage
  source={{ uri: 'https://example.com/image.jpg' }}
  width={200}  // Set only width, height will be calculated
  // OR
  height={150}  // Set only height, width will be calculated
  // OR set both for exact dimensions
  style={{ borderRadius: 10 }}  // Optional additional styling
/>`}
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  image: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
  },
  customContainer: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  note: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
    color: '#666',
  },
  codeExample: {
    backgroundColor: '#202020',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  codeTitle: {
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  code: {
    color: '#f0f0f0',
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 18,
  },
});

export default AutoScaleImageDemo;
