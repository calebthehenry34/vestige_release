import { useLayoutEffect } from 'react';
import { Platform } from 'react-native';

export const useTabBarVisibility = (navigation: any, visible: boolean = true) => {
  useLayoutEffect(() => {
    const parent = navigation.getParent();
    if (!parent) return;

    const unsubscribe = navigation.addListener('focus', () => {
      parent.setOptions({
        tabBarStyle: visible ? undefined : {
          display: 'none',
          height: 0,
          position: 'absolute',
          bottom: Platform.OS === 'ios' ? -100 : 0,
          transform: Platform.OS === 'android' ? [{ translateY: 100 }] : undefined,
        },
      });
    });

    return () => {
      unsubscribe();
      parent.setOptions({
        tabBarStyle: undefined,
      });
    };
  }, [navigation, visible]);
};
