declare module '@pqina/react-native-pintura' {
  import { ComponentType } from 'react';
  import { ViewStyle } from 'react-native';

  interface PinturaEditorProps {
    ref?: any;
    style?: ViewStyle;
    styleRules?: string;
    markupEditorToolStyles?: any;
    utils?: string[];
    imageCropAspectRatio?: number | undefined;
    cropSelectPresetOptions?: Array<[number | undefined, string]>;
    src?: string;
    onLoaderror?: (error: Error) => void;
    onLoad?: (data: { size: { width: number; height: number } }) => void;
    onClose?: () => void;
    onProcess?: (result: { dest: string; imageState: any }) => void;
  }

  export interface PinturaEditorRef {
    editor: {
      history: {
        undo: () => void;
      };
    };
  }

  const PinturaEditor: ComponentType<PinturaEditorProps>;
  export default PinturaEditor;
}

declare module '@pqina/pintura' {
  export function createMarkupEditorToolStyle(
    name: string,
    options: Record<string, any>
  ): any;

  export function createMarkupEditorToolStyles(
    styles: Record<string, any>
  ): any;
}
