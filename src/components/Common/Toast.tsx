import React, { useEffect, useRef, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  Animated, 
  TouchableOpacity, 
  Platform,
  SafeAreaView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Toast types
export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastConfig {
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
  actionText?: string;
  onAction?: () => void;
}

// Singleton for Toast management
class ToastManager {
  private static instance: ToastManager;
  private onShowCallback?: (config: ToastConfig) => void;
  private onHideCallback?: () => void;
  
  private constructor() {}
  
  static getInstance(): ToastManager {
    if (!ToastManager.instance) {
      ToastManager.instance = new ToastManager();
    }
    return ToastManager.instance;
  }
  
  setCallbacks(onShow: (config: ToastConfig) => void, onHide: () => void) {
    this.onShowCallback = onShow;
    this.onHideCallback = onHide;
  }
  
  show(config: ToastConfig) {
    if (this.onShowCallback) {
      this.onShowCallback(config);
    }
  }
  
  hide() {
    if (this.onHideCallback) {
      this.onHideCallback();
    }
  }
}

export const toastManager = ToastManager.getInstance();

// Helper function to show toast
export const showToast = (config: ToastConfig) => {
  toastManager.show(config);
};

// Helper function to hide toast
export const hideToast = () => {
  toastManager.hide();
};

// Toast colors
const toastColors = {
  success: '#4CAF50',
  error: '#F44336',
  info: '#2196F3',
  warning: '#FF9800',
  text: '#FFFFFF',
  actionButtonText: '#FFFFFF',
  backdrop: 'rgba(0, 0, 0, 0.6)',
};

const Toast: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<ToastConfig | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const insets = useSafeAreaInsets();
  
  useEffect(() => {
    // Set callbacks for the toast manager
    toastManager.setCallbacks(
      (newConfig) => {
        // Clear any existing timers
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
        
        // Set new config and show toast
        setConfig(newConfig);
        setVisible(true);
        
        // Animate in
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
        
        // Set timer for auto-dismiss
        const duration = newConfig.duration || 3000;
        timerRef.current = setTimeout(() => {
          hideToast();
        }, duration);
      },
      () => {
        // Animate out
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(() => {
          setVisible(false);
          setConfig(null);
        });
      }
    );
    
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [fadeAnim]);
  
  if (!visible || !config) return null;
  
  return (
    <SafeAreaView style={styles.container}>
      <Animated.View 
        style={[
          styles.toast, 
          { 
            opacity: fadeAnim,
            backgroundColor: toastColors[config.type],
            marginTop: insets.top,
            marginBottom: insets.bottom,
          }
        ]}
      >
        <View style={styles.content}>
          <Text style={styles.title}>{config.title}</Text>
          <Text style={styles.message}>{config.message}</Text>
        </View>
        
        {config.actionText && config.onAction && (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              hideToast();
              config.onAction && config.onAction();
            }}
          >
            <Text style={styles.actionButtonText}>{config.actionText}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    margin: 10,
    padding: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  content: {
    flex: 1,
  },
  title: {
    color: toastColors.text,
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 5,
  },
  message: {
    color: toastColors.text,
    fontSize: 14,
  },
  actionButton: {
    justifyContent: 'center',
    paddingLeft: 15,
  },
  actionButtonText: {
    color: toastColors.actionButtonText,
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default Toast;
