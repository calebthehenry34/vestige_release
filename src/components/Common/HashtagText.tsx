import React from 'react';
import { Text, StyleSheet, TextStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../types/navigation';
import { useTheme } from '../../context/ThemeContext';
import { router } from 'expo-router';

type HashtagTextProps = {
  text: string;
  style?: TextStyle;
  hashtagStyle?: TextStyle;
  onHashtagPress?: (hashtag: string) => void;
};

/**
 * A component that renders text with clickable hashtags
 */
const HashtagText: React.FC<HashtagTextProps> = ({
  text,
  style,
  hashtagStyle,
  onHashtagPress,
}) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  if (!text) return null;

  // Function to handle hashtag press
  const handleHashtagPress = (hashtag: string) => {
    if (onHashtagPress) {
      // Use custom handler if provided
      onHashtagPress(hashtag);
    } else {
      // Default behavior: navigate directly to the HashtagResults screen
      const cleanTag = hashtag.startsWith('#') ? hashtag.substring(1) : hashtag;
      router.push(`/hashtag-results?tag=${cleanTag}`);
      // navigation.navigate('HashtagResults', { tag: cleanTag });
    }
  };

  // Split text by hashtags
  const parts = text.split(/(#[a-zA-Z0-9_\-\.]+)/g);

  return (
    <Text
      style={[styles.text, { color: isDark ? '#FFFFFF' : '#000000' }, style]}
    >
      {parts.map((part, index) => {
        // Check if this part is a hashtag
        if (part.startsWith('#')) {
          const hashtag = part.substring(1); // Remove the # symbol
          return (
            <Text
              key={`${hashtag}-${index}`}
              style={[
                styles.hashtag,
                { color: isDark ? '#4B97FF' : '#0F62FE' },
                hashtagStyle,
              ]}
              onPress={() => handleHashtagPress(hashtag)}
            >
              {part}
            </Text>
          );
        }

        // Regular text
        return <Text key={`text-${index}`}>{part}</Text>;
      })}
    </Text>
  );
};

const styles = StyleSheet.create({
  text: {
    fontSize: 16,
    lineHeight: 22,
    // Default color is set dynamically based on theme
  },
  hashtag: {
    // Color is set dynamically based on theme
    fontWeight: '500',
  },
});

export default HashtagText;
