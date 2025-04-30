import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  SafeAreaView,
  TouchableOpacity,
  Text,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  MainStackNavigationProp,
  MainStackParamList,
} from '../types/navigation';
import { router, useLocalSearchParams } from 'expo-router';

type CaptionScreenRouteProp = RouteProp<MainStackParamList, 'Caption'>;

export default function CaptionScreen() {
  const params = useLocalSearchParams();
  const { images, includeLocation } = params;

  const [caption, setCaption] = useState(params.caption || '');
  const [location, setLocation] = useState(params.location || '');

  const handleNext = () => {
    router.push({
      pathname: '/post-review',
      params: {
        images,
        caption,
        location: includeLocation ? location : undefined,
      },
    });
    // navigation.navigate('PostReview', {
    //   images,
    //   caption,
    //   location: includeLocation ? location : undefined,
    // });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <TextInput
          style={styles.captionInput}
          placeholder="Write a caption..."
          placeholderTextColor="#666"
          value={caption}
          onChangeText={setCaption}
          multiline
          maxLength={2200}
          autoFocus
        />

        {includeLocation && (
          <TextInput
            style={styles.locationInput}
            placeholder="Add location"
            placeholderTextColor="#666"
            value={location}
            onChangeText={setLocation}
          />
        )}
      </View>

      <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
        <Text style={styles.nextButtonText}>Next</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  captionInput: {
    color: '#fff',
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  locationInput: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#333',
  },
  nextButton: {
    padding: 16,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
