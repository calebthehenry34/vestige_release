import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native'; 
import { MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';


interface VimeoThumbnailProps {
  videoId: string;
  width: number;
  style?: any;
}

const VimeoThumbnail: React.FC<VimeoThumbnailProps> = ({ videoId, width, style }) => {
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchThumbnail = async () => {
      try {
        const response = await axios.get(`https://vimeo.com/api/v2/video/${videoId}.json`);
        if (response.data && response.data[0] && response.data[0].thumbnail_large) {
          setThumbnailUrl(response.data[0].thumbnail_large);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Error fetching Vimeo thumbnail:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchThumbnail();
  }, [videoId]);

  if (error || !thumbnailUrl) {
    return (
      <View style={[styles.placeholderContainer, style]}>
        <MaterialCommunityIcons 
          name="video" 
          size={48} 
          color="#ffffff" 
        />
        <Text style={styles.placeholderText}>Vimeo Video</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Image // Changed from ScalableImage
        source={{ uri: thumbnailUrl }}
        // Removed width prop
        style={styles.thumbnail} // Keep existing style
        resizeMode="cover" // Added resizeMode
      />
      <View style={styles.playButtonOverlay}>
        <MaterialCommunityIcons 
          name="play-circle" 
          size={64} 
          color="#ffffff" 
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    width: '100%',
    aspectRatio: 16/9,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
  },
  placeholderText: {
    color: '#ffffff',
    fontFamily: 'Roobert-Regular',
    fontSize: 16,
    marginTop: 8,
  },
  playButtonOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
});

export default VimeoThumbnail;
