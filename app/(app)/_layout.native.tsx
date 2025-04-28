import React, { useEffect } from 'react';
import { Drawer } from 'expo-router/drawer';
import { StatusBar } from 'react-native';
import DrawerContent from '../../src/navigation/DrawerContent'; // Adjust path if needed
import { useTheme } from '../../src/context/ThemeContext'; // Adjust path if needed
// This layout is specifically for native platforms (iOS, Android)
export default function AppNativeLayout() {
  const { isDarkMode } = useTheme();

  // Set status bar transparent for native layout based on theme

  useEffect(() => {
    StatusBar.setBarStyle(isDarkMode ? 'light-content' : 'dark-content', true);
    StatusBar.setBackgroundColor('transparent', true);
    StatusBar.setTranslucent(true);
  }, [isDarkMode]);

  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        swipeEdgeWidth: 50,
        swipeEnabled: true,
        drawerStyle: {
          backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
          width: '80%',
        },
        drawerPosition: 'right',
      }}
    >
      <Drawer.Screen name="(stacks)" />
    </Drawer>
    // <Stack screenOptions={{ headerShown: false }}>
    //   {/* <Stack.Screen name="drawer" options={{ headerShown: false }} /> */}
    //   <Drawer
    //     drawerContent={(props) => <DrawerContent {...props} />}
    //     screenOptions={{
    //       headerShown: false,
    //       drawerType: 'front',
    //       swipeEdgeWidth: 50,
    //       swipeEnabled: true,
    //       drawerStyle: {
    //         backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
    //         width: '80%',
    //       },
    //       drawerPosition: 'right',
    //     }}
    //   >
    //     <Drawer.Screen name="index" />
    //   <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    //   </Drawer>
    // </Stack>
    // <Drawer
    //   drawerContent={(props) => <DrawerContent {...props} />}
    //   screenOptions={{
    //     headerShown: false, // Hide header for all screens in the drawer by default
    //     drawerType: 'front',
    //     swipeEdgeWidth: 50,
    //     swipeEnabled: true,
    //     drawerStyle: {
    //       backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
    //       width: '80%', // Adjust width as needed
    //     },
    //     drawerPosition: 'right', // Match AppNavigator setting
    //   }}
    // >
    //   {/*
    //       Screens within the drawer are defined by files/folders in app/(app)/
    //       Expo Router automatically includes routes like (main) and (tabs) here.
    //       We might need to add specific Drawer.Screen entries if we want to
    //       customize options for specific routes within the drawer context.
    //       For example, to ensure the (tabs) layout is the initial route:
    //       <Drawer.Screen name="(tabs)" options={{ title: 'Home' }} />
    //     */}
    // </Drawer>
  );
}
