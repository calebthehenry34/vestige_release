import React from 'react';
import { Stack, useRouter } from 'expo-router'; // Import useRouter
import { TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons'; // Assuming Feather icons are used
import { useTheme } from '../../../src/context/ThemeContext'; // Import useTheme for color
import { SettingsProvider } from '../../../src/context/SettingsContext'; // Corrected path

// Custom Back Button Component
const BackButton = () => {
  const router = useRouter();
  const { isDarkMode } = useTheme(); // Get theme context
  const color = isDarkMode ? '#FFFFFF' : '#000000'; // Set color based on theme

  return (
    // Navigate explicitly to the root/home tab screen
    <TouchableOpacity onPress={() => router.push('/')} style={{ marginLeft: 10 }}> 
      <Feather name="chevron-left" size={24} color={color} />
    </TouchableOpacity>
  );
};

export default function MainLayout() {
  // The Stack component will automatically render the child routes
  // defined by files in the app/(main)/ directory.
  return (
    <SettingsProvider>
      <Stack screenOptions={{ 
        headerShown: false,
        gestureEnabled: true // Enable swipe-back gestures globally for this stack
      }}>
        {/* 
          You can define specific screen options here if needed.
          For example, to set a title for the post screen:
          <Stack.Screen name="post" options={{ title: 'Post Detail', headerShown: true }} /> 
          
          Or for the microblog detail screen:
          <Stack.Screen name="microblog-detail" options={{ title: 'Microblog', headerShown: true }} /> 
          
          Add similar entries for other screens in app/(main)/ if you want 
          to customize their appearance or behavior in the stack navigator.
          By default, headerShown is false as set in screenOptions above.
        */}
        <Stack.Screen 
          name="chat-list" 
          options={{
            headerShown: true,
            title: 'Messages', // Changed title to Messages
            headerLeft: () => <BackButton />, // Use the custom back button
            // You can customize header styles further here if needed
            // headerStyle: { backgroundColor: '#f4511e' }, // Example style
            // headerTintColor: '#fff', // Example tint color
            // headerTitleStyle: { fontWeight: 'bold' },
          }} 
        />
      </Stack>
    </SettingsProvider>
  );
}
