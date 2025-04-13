// Type definitions for Pintura React Native

declare module '@pqina/react-native-pintura' {
  import { Component } from 'react';
  import { ViewStyle } from 'react-native';

  interface PinturaEditorProps {
    // Core properties
    src?: string;
    style?: ViewStyle;
    styleRules?: string;
    utils?: string[];

    // Options and callbacks
    markupEditorToolStyles?: any;
    stickers?: string[];
    imageCropAspectRatio?: number;
    cropSelectPresetOptions?: Array<[number, string]>;
    
    // Event handlers
    onLoad?: (args: {size: {width: number; height: number}}) => void;
    onLoaderror?: (err: any) => void;
    onProcess?: (args: {dest: string; imageState: any}) => void;
    onClose?: () => void;
  }

  // Update navigation params
  interface PhotoEditorRouteParams {
    uri: string;
    theme?: 'light' | 'dark';
    utils?: string[];
    AIenhanced?: boolean;
    location?: string;
    taggedUsers?: string;
    onComplete?: (editedUri: string) => void;
    quickMode?: boolean; // Added quickMode flag
  }

  // Export as default class component that can be used with refs
  export default class PinturaEditor extends Component<PinturaEditorProps> {
    editor: any;
  }
}
