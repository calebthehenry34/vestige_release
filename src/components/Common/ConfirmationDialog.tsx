import React from 'react';
import { Alert } from 'react-native';

interface ConfirmationDialogProps {
  title: string;
  message: string;
  cancelText?: string;
  confirmText?: string;
  confirmStyle?: 'default' | 'cancel' | 'destructive';
  onCancel?: () => void;
  onConfirm: () => void;
}

/**
 * A reusable confirmation dialog component that can be used throughout the app
 */
const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  title,
  message,
  cancelText = 'Cancel',
  confirmText = 'Confirm',
  confirmStyle = 'destructive',
  onCancel,
  onConfirm,
}) => {
  // Show the dialog immediately when component is rendered
  React.useEffect(() => {
    Alert.alert(
      title,
      message,
      [
        {
          text: cancelText,
          style: 'cancel',
          onPress: onCancel
        },
        {
          text: confirmText,
          style: confirmStyle,
          onPress: onConfirm
        }
      ]
    );
  }, []);

  // This component doesn't render anything visible
  return null;
};

/**
 * Utility function to show a confirmation dialog without having to render the component
 */
export const showConfirmationDialog = ({
  title,
  message,
  cancelText = 'Cancel',
  confirmText = 'Confirm',
  confirmStyle = 'destructive',
  onCancel,
  onConfirm
}: ConfirmationDialogProps) => {
  Alert.alert(
    title,
    message,
    [
      {
        text: cancelText,
        style: 'cancel',
        onPress: onCancel
      },
      {
        text: confirmText,
        style: confirmStyle,
        onPress: onConfirm
      }
    ]
  );
};

export default ConfirmationDialog;
