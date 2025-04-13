import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import TextPostCreator from '../components/Post/TextPostCreator';
import { useTheme } from '../context/ThemeContext';
import { TabParamList } from '../types/navigation';
import { Post } from '../types/post';

type CreateScreenNavigationProp = BottomTabNavigationProp<TabParamList>;

type PostType = 'text' | 'image' | 'video' | null;

const CreateScreen = () => {
  const [selectedPostType, setSelectedPostType] = useState<PostType>(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigation = useNavigation<CreateScreenNavigationProp>();

  const handleClose = () => {
    setSelectedPostType(null);
  };

  const handlePostCreated = (post: Post) => {
    setSelectedPostType(null);
    navigation.navigate('Home');
  };

  if (selectedPostType === 'text') {
    return (
      <View style={{ flex: 1, backgroundColor: isDark ? '#000' : '#fff' }}>
        <TextPostCreator 
          onClose={handleClose}
          onPostCreated={handlePostCreated}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#000' : '#fff' }]}>
      <View style={styles.header}>
        <Text style={[styles.headerText, { color: isDark ? '#fff' : '#000' }]}>
          Create Post
        </Text>
      </View>
      
      <View style={styles.optionsContainer}>
        <Text style={[styles.subtitle, { color: isDark ? '#fff' : '#000' }]}>
          Choose post type
        </Text>
        <TouchableOpacity 
          style={[styles.option, { borderColor: isDark ? '#333' : '#e0e0e0' }]} 
          onPress={() => setSelectedPostType('text')}
        >
          <Ionicons name="text" size={24} color={isDark ? '#fff' : '#000'} />
          <Text style={[styles.optionText, { color: isDark ? '#fff' : '#000' }]}>
            Text Post
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.option, { borderColor: isDark ? '#333' : '#e0e0e0' }]}
          onPress={() => setSelectedPostType('image')}
        >
          <Ionicons name="image" size={24} color={isDark ? '#fff' : '#000'} />
          <Text style={[styles.optionText, { color: isDark ? '#fff' : '#000' }]}>
            Image Post
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.option, { borderColor: isDark ? '#333' : '#e0e0e0' }]}
          onPress={() => setSelectedPostType('video')}
        >
          <Ionicons name="videocam" size={24} color={isDark ? '#fff' : '#000'} />
          <Text style={[styles.optionText, { color: isDark ? '#fff' : '#000' }]}>
            Video Post
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  subtitle: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: '#333',
  },
  headerText: {
    fontSize: 18,
    fontWeight: '600',
  },
  optionsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  option: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    marginVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  optionText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '500',
  }
});

export default CreateScreen;
