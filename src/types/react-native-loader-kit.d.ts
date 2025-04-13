declare module 'react-native-loader-kit' {
  import React from 'react';
  import { ViewStyle } from 'react-native';
  
  interface LoaderKitProps {
    name: string; // Type of animation
    size?: number; // Size of the loader
    color?: string; // Color of the loader
    style?: ViewStyle; // Additional styles
  }
  
  export class LoaderKit extends React.Component<LoaderKitProps> {}
}
