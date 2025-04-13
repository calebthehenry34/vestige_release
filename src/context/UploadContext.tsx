import React, { createContext, useContext, useState, useRef, useCallback } from 'react';

interface UploadState {
  isUploading: boolean;
  progress: number;
  error: boolean;
  success: boolean;
  lastUploadTimestamp: number;
}

interface UploadContextType {
  uploadState: UploadState;
  startUpload: () => void;
  updateProgress: (progress: number) => void;
  completeUpload: (success: boolean) => void;
  resetUpload: () => void;
}

const initialState: UploadState = {
  isUploading: false,
  progress: 0,
  error: false,
  success: false,
  lastUploadTimestamp: 0
};

const UploadContext = createContext<UploadContextType | undefined>(undefined);

export const UploadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [uploadState, setUploadState] = useState<UploadState>(initialState);
  const resetTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startUpload = useCallback(() => {
    // Clear any existing reset timeout
    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }

    console.log('[UploadContext] Starting upload');

    // Force immediate state update
    setUploadState({
      isUploading: true,
      progress: 0,
      error: false,
      success: false,
      lastUploadTimestamp: 0
    });

    // Verify state update
    requestAnimationFrame(() => {
      console.log('[UploadContext] Upload state after start:', uploadState);
    });
  }, [uploadState]);

  const updateProgress = useCallback((progress: number): void => {
    // Clear any existing reset timeout
    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }

    const newProgress = Math.min(Math.max(progress, 0), 100);
    const newState = {
      isUploading: true,
      progress: newProgress,
      error: false,
      success: false,
      lastUploadTimestamp: uploadState.lastUploadTimestamp
    };
    
    console.log('[UploadContext] Updating progress:', {
      progress: newProgress,
      state: newState,
      currentState: uploadState
    });
    
    // Always update progress to ensure state changes
    setUploadState(newState);

    // Verify state was updated
    requestAnimationFrame(() => {
      console.log('[UploadContext] Current state after progress update:', uploadState);
    });
  }, [uploadState]);

  const completeUpload = useCallback((success: boolean): void => {
    // Clear any existing reset timeout
    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }

    const newState = {
      isUploading: false,
      progress: success ? 100 : 0,
      error: !success,
      success,
      lastUploadTimestamp: success ? Date.now() : 0
    };

    console.log('[UploadContext] Completing upload:', {
      success,
      state: newState,
      currentState: uploadState
    });

    // Keep the progress at 100% when showing success
    setUploadState(newState);

    // Verify state was updated
    requestAnimationFrame(() => {
      console.log('[UploadContext] Current state after complete:', uploadState);
    });

    // If successful, show success state for 4 seconds before resetting
    if (success) {
      console.log('[UploadContext] Scheduling reset after 4 seconds for success state');
      resetTimeoutRef.current = setTimeout(() => {
        console.log('[UploadContext] Resetting after success delay');
        setUploadState(initialState);
        resetTimeoutRef.current = null;
      }, 4000); // 4 seconds delay
    } else {
      // If failed, reset immediately
      console.log('[UploadContext] Resetting immediately on failure');
      setUploadState(initialState);
    }
    
    // Verify state after potential reset scheduling
    requestAnimationFrame(() => {
      console.log('[UploadContext] Current state after complete logic:', uploadState);
    });
  }, [uploadState]);

  const resetUpload = useCallback((): void => {
    // Clear any existing reset timeout
    if (resetTimeoutRef.current) {
      clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }

    console.log('[UploadContext] Manual reset');
    setUploadState(initialState);
  }, []);

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (resetTimeoutRef.current) {
        clearTimeout(resetTimeoutRef.current);
      }
    };
  }, []);

  return (
    <UploadContext.Provider 
      value={{ 
        uploadState,
        startUpload,
        updateProgress,
        completeUpload,
        resetUpload
      }}
    >
      {children}
    </UploadContext.Provider>
  );
};

export const useUpload = () => {
  const context = useContext(UploadContext);
  if (context === undefined) {
    throw new Error('useUpload must be used within an UploadProvider');
  }
  return context;
};
