import * as FileSystem from 'expo-file-system';

/**
 * Get file size in bytes
 * Uses base64 encoding to calculate size when FileInfo.size is not available
 */
export async function getFileSize(path: string): Promise<number> {
  try {
    const info = await FileSystem.getInfoAsync(path, { size: true });
    if (!info.exists) return 0;

    // Some platforms might not support size in FileInfo
    if ('size' in info) {
      return (info as any).size || 0;
    }

    // Fallback: calculate size from base64 content
    const base64 = await FileSystem.readAsStringAsync(path, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return Math.ceil((base64.length * 3) / 4);
  } catch (error) {
    console.error('Error getting file size:', error);
    return 0;
  }
}

/**
 * Check if a file exists and get its info
 */
export async function getFileInfo(path: string): Promise<{
  exists: boolean;
  size: number;
  isDirectory: boolean;
}> {
  try {
    const info = await FileSystem.getInfoAsync(path, { size: true });
    if (!info.exists) {
      return { exists: false, size: 0, isDirectory: false };
    }

    const size = await getFileSize(path);
    return {
      exists: true,
      size,
      isDirectory: info.isDirectory || false,
    };
  } catch (error) {
    console.error('Error getting file info:', error);
    return { exists: false, size: 0, isDirectory: false };
  }
}
