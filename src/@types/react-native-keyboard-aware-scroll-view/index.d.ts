declare module 'react-native-keyboard-aware-scroll-view' {
  import { ScrollViewProps, ScrollView } from 'react-native';
  import { ComponentType } from 'react';

  export interface KeyboardAwareScrollViewProps extends ScrollViewProps {
    enableOnAndroid?: boolean;
    extraHeight?: number;
    extraScrollHeight?: number;
    enableAutomaticScroll?: boolean;
    keyboardOpeningTime?: number;
    keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
    viewIsInsideTabBar?: boolean;
  }

  export const KeyboardAwareScrollView: ComponentType<KeyboardAwareScrollViewProps>;
}
