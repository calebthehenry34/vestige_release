import { Platform } from 'react-native'; // Import Platform
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Draft, DraftPreview } from '../types/draft';
import * as FileSystem from 'expo-file-system';
import * as ImageUtils from '../utils/imageUtils';
const { createThumbnail } = ImageUtils;

const DRAFTS_KEY = '@vestige/drafts';
const DRAFTS_DIRECTORY = `${FileSystem.documentDirectory}drafts/`;

class DraftService {
  private static instance: DraftService;
  private draftsCache: Draft[] | null = null;

  private constructor() {
    this.ensureDraftsDirectory();
  }

  public static getInstance(): DraftService {
    if (!DraftService.instance) {
      DraftService.instance = new DraftService();
    }
    return DraftService.instance;
  }

  private async ensureDraftsDirectory() {
    if (Platform.OS === 'web') {
      console.warn('[DraftService] File system operations for drafts are not supported on web.');
      return; // Skip directory creation on web
    }
    try {
      const dirInfo = await FileSystem.getInfoAsync(DRAFTS_DIRECTORY);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(DRAFTS_DIRECTORY, { intermediates: true });
      }
    } catch (error) {
      console.error('[DraftService] Failed to create drafts directory:', error);
    }
  }

  private async saveDraftImages(draftId: string, images: Draft['images']): Promise<Draft['images']> {
    if (Platform.OS === 'web') {
      console.warn('[DraftService] Skipping image saving on web.');
      // On web, return original image URIs as we can't save them locally
      return images; 
    }

    const draftDir = `${DRAFTS_DIRECTORY}${draftId}/`;
    
    try {
      // Create draft directory (Native only)
      const dirInfo = await FileSystem.getInfoAsync(draftDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(draftDir, { intermediates: true });
      }

      // Save each image (Native only)
      const savedImages = await Promise.all(
        images.map(async (image, index) => {
          if (!image.uri) {
            throw new Error('Image URI is required');
          }

          let sourceUri = image.uri;
          let sourceInfo = null;

          // Handle data URIs by converting to file
          if (sourceUri.startsWith('data:')) {
            const tempUri = `${FileSystem.cacheDirectory}temp_${Date.now()}.jpg`;
            const base64Data = sourceUri.split(',')[1];
            if (!base64Data) {
              throw new Error('Invalid data URI format');
            }
            try {
              await FileSystem.writeAsStringAsync(tempUri, base64Data, {
                encoding: FileSystem.EncodingType.Base64,
              });
              sourceUri = tempUri;
              sourceInfo = await FileSystem.getInfoAsync(tempUri);
            } catch (error) {
              console.error('[DraftService] Failed to convert data URI:', error);
              throw new Error('Failed to process image data');
            }
          } else {
            // For regular URIs, verify they exist and are readable
            sourceInfo = await FileSystem.getInfoAsync(sourceUri);
            if (!sourceInfo.exists) {
              console.error('[DraftService] Source image not found:', sourceUri);
              throw new Error('Source image not found or not readable');
            }
          }

          const extension = 'jpg'; // Always use jpg for consistency
          const newUri = `${draftDir}image_${index}.${extension}`;
          
          // Log the file operation for debugging
          console.log('[DraftService] Copying image:', {
            from: sourceUri,
            to: newUri,
            sourceInfo
          });

          try {
            if (sourceUri.startsWith('data:')) {
              // For data URIs, we already wrote the file, just move it
              await FileSystem.moveAsync({
                from: sourceUri,
                to: newUri
              });
            } else {
              // For regular URIs, copy the file
              await FileSystem.copyAsync({
                from: sourceUri,
                to: newUri
              });
            }
          } catch (error) {
            console.error('[DraftService] Failed to save image:', error);
            throw error;
          }

          return {
            ...image,
            uri: newUri
          };
        })
      );

      return savedImages;
    } catch (error) {
      console.error('[DraftService] Failed to save draft images:', error);
      throw error;
    }
  }

  private async loadDraftsFromStorage(): Promise<Draft[]> {
    try {
      const draftsJson = await AsyncStorage.getItem(DRAFTS_KEY);
      return draftsJson ? JSON.parse(draftsJson) : [];
    } catch (error) {
      console.error('[DraftService] Failed to load drafts:', error);
      return [];
    }
  }

  private async saveDraftsToStorage(drafts: Draft[]): Promise<void> {
    try {
      await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
      this.draftsCache = drafts;
    } catch (error) {
      console.error('[DraftService] Failed to save drafts:', error);
      throw error;
    }
  }

  async createDraft(draft: Omit<Draft, 'id' | 'createdAt' | 'updatedAt'>): Promise<Draft> {
    const drafts = await this.loadDraftsFromStorage();
    const newDraft: Draft = {
      ...draft,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Save images to local storage
    newDraft.images = await this.saveDraftImages(newDraft.id, draft.images);

    // Add draft to list and save
    drafts.unshift(newDraft);
    await this.saveDraftsToStorage(drafts);

    return newDraft;
  }

  async getDrafts(): Promise<DraftPreview[]> {
    const drafts = await this.loadDraftsFromStorage();
    
    return Promise.all(
      drafts.map(async (draft) => {
        // Create thumbnail from first image if it exists
        let thumbnailUri = '';
        const firstImage = draft.images[0];
        if (firstImage?.uri) {
          try {
            thumbnailUri = await createThumbnail(firstImage.uri);
          } catch (error) {
            console.error('[DraftService] Failed to create thumbnail:', error);
            thumbnailUri = firstImage.uri;
          }
        }

        return {
          id: draft.id,
          thumbnailUri,
          imageCount: draft.images.length,
          caption: draft.caption,
          location: draft.location,
          createdAt: draft.createdAt,
          updatedAt: draft.updatedAt,
        };
      })
    );
  }

  async getDraft(id: string): Promise<Draft | null> {
    const drafts = await this.loadDraftsFromStorage();
    return drafts.find(draft => draft.id === id) || null;
  }

  async updateDraft(id: string, updates: Partial<Omit<Draft, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Draft> {
    const drafts = await this.loadDraftsFromStorage();
    const index = drafts.findIndex(draft => draft.id === id);
    
    if (index === -1) {
      throw new Error('Draft not found');
    }

    const existingDraft = drafts[index];
    if (!existingDraft) {
      throw new Error('Draft not found');
    }

    // If updating images, save them to storage
    if (updates.images) {
      updates.images = await this.saveDraftImages(id, updates.images);
    }

    const updatedDraft: Draft = {
      ...existingDraft,
      ...updates,
      id, // Use the provided id
      createdAt: existingDraft.createdAt,
      updatedAt: new Date().toISOString(),
    };

    drafts[index] = updatedDraft;
    await this.saveDraftsToStorage(drafts);

    return updatedDraft;
  }

  async deleteDraft(id: string): Promise<void> {
    const drafts = await this.loadDraftsFromStorage();
    const filteredDrafts = drafts.filter(draft => draft.id !== id);
    
    if (drafts.length === filteredDrafts.length) {
      throw new Error('Draft not found');
    }

    // Delete draft directory (Native only)
    if (Platform.OS !== 'web') {
      try {
        await FileSystem.deleteAsync(`${DRAFTS_DIRECTORY}${id}`, { idempotent: true });
      } catch (error) {
        console.error('[DraftService] Failed to delete draft directory:', error);
      }
    } else {
       console.warn('[DraftService] Skipping directory deletion on web.');
    }

    await this.saveDraftsToStorage(filteredDrafts);
  }

  async clearDrafts(): Promise<void> {
    try {
      await AsyncStorage.removeItem(DRAFTS_KEY);
      // Delete drafts directory (Native only)
      if (Platform.OS !== 'web') {
        await FileSystem.deleteAsync(DRAFTS_DIRECTORY, { idempotent: true });
        await this.ensureDraftsDirectory(); // Re-create directory after deletion (native only)
      } else {
        console.warn('[DraftService] Skipping directory deletion on web.');
      }
      this.draftsCache = null;
    } catch (error) {
      console.error('[DraftService] Failed to clear drafts:', error);
      throw error;
    }
  }
}

export default DraftService.getInstance();
