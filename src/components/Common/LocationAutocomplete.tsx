import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Icon } from '@rneui/themed';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  onSelectLocation: (location: string) => void;
  placeholder?: string;
}

const LocationAutocomplete: React.FC<Props> = ({
  onSelectLocation,
  placeholder = 'Add location...',
}) => {
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  const styles = StyleSheet.create({
    container: {
      position: 'relative',
      width: '100%',
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: isDark ? '#404040' : '#E5E5E5',
      borderRadius: 8,
      backgroundColor: isDark ? '#262626' : '#FFFFFF',
      paddingHorizontal: 16,
    },
    icon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      paddingVertical: 12,
      fontFamily: 'Roobert-Regular',
      fontSize: 16,
      color: isDark ? '#F4F4F5' : '#262626',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <Icon
          name="map-marker"
          type="material-community"
          size={20}
          color={isDark ? '#A3A3A3' : '#737373'}
          style={styles.icon}
        />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={isDark ? '#A3A3A3' : '#737373'}
          style={styles.input}
          onChangeText={onSelectLocation}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>
    </View>
  );
};

export default LocationAutocomplete;
