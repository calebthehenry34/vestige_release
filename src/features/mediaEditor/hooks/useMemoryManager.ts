import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { cleanupGL } from '../utils/glProcessing';
import { getFileInfo, getFileSize } from '../utils/fileUtils';

const TEMP_DIR = `${FileSystem.cacheDirectory}temp-media/`;
const MEMORY_THRESHOLD = Platform.OS === 'ios' ? 100 * 1024 * 1024 : 75 * 1024 * 1024; // 100MB iOS, 75MB Android
const CLEANUP_INTERVAL = 30 * 1000; // 30 seconds
const WARNING_THRESHOLD = MEMORY_THRESHOLD * 0.8; // 80% of threshold

interface MemoryUsage {
  tempFiles: number;
  glResources: number;
}

export function useMemoryManager() {
  const memoryUsage = useRef<MemoryUsage>({
    tempFiles: 0,
    glResources: 0,
  });
  const cleanupTimer = useRef<NodeJS.Timeout>();

  // Initialize temp directory
  useEffect(() => {
    const initTempDir = async () => {
      try {
        const dirInfo = await FileSystem.getInfoAsync(TEMP_DIR);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(TEMP_DIR, { intermediates: true });
        }
      } catch (error) {
        console.error('Error initializing temp directory:', error);
      }
    };

    initTempDir();

    return () => {
      if (cleanupTimer.current) {
        clearInterval(cleanupTimer.current);
      }
    };
  }, []);

  // Start periodic cleanup
  useEffect(() => {
    cleanupTimer.current = setInterval(() => {
      checkMemoryUsage().catch(console.error);
    }, CLEANUP_INTERVAL);

    return () => {
      if (cleanupTimer.current) {
        clearInterval(cleanupTimer.current);
      }
    };
  }, []);

  // Check memory usage and cleanup if needed
  const checkMemoryUsage = useCallback(async () => {
    try {
      // Get temp directory size
      const tempFiles = await getTempDirectorySize();
      memoryUsage.current.tempFiles = tempFiles;

      // Check if cleanup is needed
      if (memoryUsage.current.tempFiles > MEMORY_THRESHOLD) {
        console.warn('Memory threshold exceeded, performing cleanup');
        await cleanup();
      } else if (memoryUsage.current.tempFiles > WARNING_THRESHOLD) {
        console.warn('Memory usage approaching threshold, consider cleanup');
        // Perform partial cleanup of older files
        await cleanupOldFiles();
      }
    } catch (error) {
      console.error('Error checking memory usage:', error);
    }
  }, []);

  // Get temp directory size
  const getTempDirectorySize = useCallback(async (): Promise<number> => {
    try {
      const contents = await FileSystem.readDirectoryAsync(TEMP_DIR);
      let totalSize = 0;

      for (const item of contents) {
        const info = await getFileInfo(`${TEMP_DIR}${item}`);
        if (info.exists && !info.isDirectory) {
          totalSize += info.size;
        }
      }

      return totalSize;
    } catch (error) {
      console.error('Error getting temp directory size:', error);
      return 0;
    }
  }, []);

  // Create temp file
  const createTempFile = useCallback(async (
    content: string,
    extension: string = 'jpg'
  ): Promise<string> => {
    try {
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
      const filePath = `${TEMP_DIR}${filename}`;

      await FileSystem.writeAsStringAsync(filePath, content, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Update memory usage
      const fileSize = await getFileSize(filePath);
      memoryUsage.current.tempFiles += fileSize;

      // Check if cleanup is needed
      if (memoryUsage.current.tempFiles > MEMORY_THRESHOLD) {
        await cleanup();
      }

      return filePath;
    } catch (error) {
      console.error('Error creating temp file:', error);
      throw error;
    }
  }, []);

  // Delete temp file
  const deleteTempFile = useCallback(async (path: string) => {
    try {
      const info = await getFileInfo(path);
      if (info.exists) {
        await FileSystem.deleteAsync(path, { idempotent: true });
        memoryUsage.current.tempFiles -= info.size;
      }
    } catch (error) {
      console.error('Error deleting temp file:', error);
    }
  }, []);

  // Cleanup old files
  const cleanupOldFiles = useCallback(async () => {
    try {
      const contents = await FileSystem.readDirectoryAsync(TEMP_DIR);
      const files = await Promise.all(
        contents.map(async (item) => {
          const path = `${TEMP_DIR}${item}`;
          const info = await getFileInfo(path);
          // Extract timestamp from filename (files are named with timestamp prefix)
          const timestamp = parseInt(item.split('-')[0]) || Date.now();
          return { 
            path, 
            info,
            modTime: timestamp
          };
        })
      );

      // Sort by creation time and remove oldest files until below warning threshold
      files.sort((a, b) => a.modTime - b.modTime);
      
      let currentSize = memoryUsage.current.tempFiles;
      for (const file of files) {
        if (currentSize <= WARNING_THRESHOLD) break;
        
        await FileSystem.deleteAsync(file.path, { idempotent: true });
        currentSize -= file.info.size;
      }

      memoryUsage.current.tempFiles = currentSize;
    } catch (error) {
      console.error('Error during old files cleanup:', error);
    }
  }, []);

  // Clean GL resources safely
  const cleanGLResources = useCallback(() => {
    try {
      cleanupGL();
      memoryUsage.current.glResources = 0;
    } catch (error) {
      console.error('Error cleaning GL resources:', error);
    }
  }, []);

  // Full cleanup of all resources
  const cleanup = useCallback(async () => {
    try {
      // Clean GL resources first
      cleanGLResources();

      // Clean temp files
      const contents = await FileSystem.readDirectoryAsync(TEMP_DIR);
      await Promise.all(
        contents.map(item =>
          FileSystem.deleteAsync(`${TEMP_DIR}${item}`, { idempotent: true })
        )
      );
      memoryUsage.current.tempFiles = 0;

      // Recreate temp directory
      await FileSystem.makeDirectoryAsync(TEMP_DIR, { intermediates: true });

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
    } catch (error) {
      console.error('Error during cleanup:', error);
      throw error; // Re-throw to allow caller to handle
    }
  }, []);

  return {
    createTempFile,
    deleteTempFile,
    cleanup,
    memoryUsage: memoryUsage.current,
  };
}
