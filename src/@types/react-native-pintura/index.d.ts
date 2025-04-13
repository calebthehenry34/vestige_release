declare module '@pqina/react-native-pintura' {
  import { ComponentType } from 'react';
  import { ViewStyle } from 'react-native';

  export interface PinturaEditorRef {
    editor: any;
  }

  export interface PinturaEditorProps {
    style?: ViewStyle;
    styleRules?: string;
    src?: string;
    utils?: string[];
    stickers?: string[];
    imageCropAspectRatio?: number;
    cropSelectPresetOptions?: [number, string][];
    markupEditorToolStyles?: any;
    onLoaderror?: (error: Error) => void;
    onLoad?: (data: { size: { width: number; height: number } }) => void;
    onClose?: () => void;
    onProcess?: (data: { dest: string; imageState: any }) => Promise<void>;
  }

  const PinturaEditor: ComponentType<PinturaEditorProps>;

  export function createMarkupEditorToolStyle(type: string, options: any): any;
  export function createMarkupEditorToolStyles(styles: any): any;
  export default PinturaEditor;
}
