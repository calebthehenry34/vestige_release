import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Text,
  Image as RNImage,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  TextInput,
  Platform,
  Modal,
  KeyboardAvoidingView,
  StatusBar,
} from 'react-native'; // Renamed Image to RNImage
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { format } from 'date-fns';
import UploadProgress from '../components/Common/UploadProgress';
import type { MainStackScreenProps } from '../types/navigation';
import type { MediaPost, AspectRatio, MediaItem } from '../types/post';
import { useAuth } from '../context/AuthContext';
import { useUploadManager } from '../hooks/useUploadManager';
import { useUpload } from '../context/UploadContext';
import {
  preprocessImage,
  preprocessImageWithAspectRatio,
  normalizeVerticalImage,
} from '../utils/enhancedImageUtils';
import { DraftImage, Draft } from '../types/draft'; // Added Draft type
import draftService from '../services/draftService'; // Added draftService
import { router, useLocalSearchParams } from 'expo-router';

type PostReviewParams = {
  images: DraftImage[];
  caption?: string;
  location?: string;
  draftId?: string; // Added draftId to handle editing existing drafts
  createdAt?: string; // Added createdAt for existing drafts
};

const MAX_CAPTION_LENGTH = 500;

const Tag = React.memo(
  ({ prefix, text }: { prefix: string; text: string }): JSX.Element => (
    <View style={styles.tag}>
      <Text style={styles.tagText}>
        {prefix}
        {text}
      </Text>
    </View>
  )
);

const TagSection = React.memo(
  ({
    title,
    tags,
    prefix,
  }: {
    title: string;
    tags: string[];
    prefix: string;
  }): JSX.Element => (
    <View style={styles.tagSection}>
      <Text style={styles.tagSectionTitle}>{title}</Text>
      <View style={styles.tagList}>
        {tags.map((tag, index) => (
          <Tag key={`${prefix}-${tag}-${index}`} prefix={prefix} text={tag} />
        ))}
      </View>
    </View>
  )
);

const PostReviewScreen = (): JSX.Element => {
  const params = useLocalSearchParams();
  const paramsData = JSON.parse(params?.images as string);

  console.log('[PostReviewScreen] Params: -----------------', params);
  const [imagePreviewVisible, setImagePreviewVisible] = useState(false);
  const [images] = useState<DraftImage[]>(() => {
    // Keep images in state
    if (!paramsData?.length) return [];
    return paramsData.map((img: any) => ({
      ...img,
      order: img.order ?? 0,
      scale: img.scale ?? 1,
      translateY: img.translateY ?? 0,
      aspectRatio: img.aspectRatio ?? '4:5',
      filter: img.filter ?? 'normal',
      adjustments: img.adjustments ?? {
        brightness: 0,
        contrast: 0,
        saturation: 0,
        temperature: 0,
        fade: 0,
        highlights: 0,
        shadows: 0,
        vignette: 0,
      },
      // createdAt belongs to the Draft, not DraftImage
    }));
  });
  const [caption, setCaption] = useState<string>('');
  const captionLength = useMemo(() => caption.length, [caption]);
  const [location, setLocation] = useState<string>(params.location || '');
  const { accessToken } = useAuth();

  // Initialize caption from params
  useEffect(() => {
    setCaption(params.caption || '');
  }, [params.caption]);

  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [draftSaveSuccess, setDraftSaveSuccess] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState<Date>(new Date());
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);
  const { uploadPost, schedulePost } = useUploadManager();
  const {
    uploadState: { progress },
    resetUpload,
  } = useUpload();

  // Reset upload state when unmounting
  useEffect(() => {
    return () => {
      resetUpload();
    };
  }, [resetUpload]);

  // Extract hashtags and mentions from caption
  const extractTags = useCallback(
    (text: string): { hashtags: string[]; mentions: string[] } => {
      const hashtags = Array.from(
        new Set(
          (text.match(/#[\w\u0590-\u05ff]+/g) || []).map((tag) =>
            tag.substring(1)
          )
        )
      );
      const mentions = Array.from(
        new Set(
          (text.match(/@[\w\u0590-\u05ff]+/g) || []).map((tag) =>
            tag.substring(1)
          )
        )
      );
      return { hashtags, mentions };
    },
    []
  );

  // Memoize extracted tags
  const { hashtags, mentions } = useMemo(
    () => extractTags(caption || ''),
    [caption, extractTags]
  );

  // Normalize and validate file URI (remains the same)
  const normalizeFileUri = async (uri: string): Promise<string> => {
    if (!uri) {
      throw new Error('No image URI provided');
    }
    if (uri.startsWith('http')) {
      // Don't normalize remote URIs
      return uri;
    }
    if (uri.startsWith('data:')) {
      const tempUri = `${FileSystem.cacheDirectory}temp_${Date.now()}.jpg`;
      const base64Data = uri.split(',')[1] || '';
      try {
        await FileSystem.writeAsStringAsync(tempUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const fileInfo = await FileSystem.getInfoAsync(tempUri);
        if (!fileInfo.exists || !fileInfo.size) {
          throw new Error('Failed to write temp file from data URI');
        }
        return tempUri; // Return cache URI for further processing
      } catch (error) {
        console.error(
          '[PostReviewScreen] Failed to write data URI to temp file:',
          error
        );
        throw new Error('Failed to process image data');
      }
    }
    // Check if it's already a local file URI
    if (uri.startsWith('file://')) {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        console.warn(`[PostReviewScreen] File URI does not exist: ${uri}`);
        // Attempt to handle cases where file:// prefix might be missing on Android
        if (Platform.OS === 'android' && uri.startsWith('/')) {
          const correctedUri = `file://${uri}`;
          const correctedInfo = await FileSystem.getInfoAsync(correctedUri);
          if (correctedInfo.exists) return correctedUri;
        }
        throw new Error(`Image file not found at URI: ${uri}`);
      }
      return uri; // Already a valid file URI
    }
    // Assume it's a path that needs prefixing (common on Android)
    if (Platform.OS === 'android' && uri.startsWith('/')) {
      const fileUri = `file://${uri}`;
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      if (!fileInfo.exists) {
        throw new Error(`Image file not found at path: ${uri}`);
      }
      return fileUri;
    }
    // If it's not http, data, or file URI, it's likely invalid or needs platform-specific handling
    console.warn(
      `[PostReviewScreen] Unrecognized URI format, attempting direct use: ${uri}`
    );
    // As a last resort, try to get info, might throw if invalid
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (!fileInfo.exists) {
      throw new Error(`Image file not found or invalid URI: ${uri}`);
    }
    return uri; // Return as-is if info check passes
  };

  // --- Helper Function for Image Processing and Local Saving ---
  const processAndSaveImageLocally = useCallback(
    async (originalImage: DraftImage | undefined): Promise<DraftImage> => {
      // Allow undefined input
      // Explicit check for undefined input or missing URI
      if (!originalImage?.uri) {
        console.error(
          '[processAndSaveImageLocally] Invalid input:',
          originalImage
        );
        throw new Error('Original image or URI is missing');
      }
      console.log(
        '[processAndSaveImageLocally] Starting for image:',
        originalImage.uri
      );
      let normalizedUri = '';
      try {
        normalizedUri = await normalizeFileUri(originalImage.uri); // Use existing normalization
        console.log(
          '[processAndSaveImageLocally] Normalized URI:',
          normalizedUri
        );

        // Get dimensions and aspect ratio
        const dimensions = await new Promise<{
          width: number;
          height: number;
          aspectRatio: string;
        }>((resolve) => {
          RNImage.getSize(
            // Use RNImage
            normalizedUri,
            (width, height) => {
              const ratio = width / height;
              // Prioritize stored aspect ratio if available
              const aspectRatio =
                originalImage.aspectRatio ||
                (ratio > 1 ? '16:9' : ratio < 0.8 ? '9:16' : '4:5');
              console.log('[processAndSaveImageLocally] Got dimensions:', {
                width,
                height,
                aspectRatio,
              });
              resolve({ width, height, aspectRatio });
            },
            (error) => {
              console.error(
                '[processAndSaveImageLocally] Failed to get image dimensions, using fallback:',
                error
              );
              resolve({
                width: 1080,
                height: 1350,
                aspectRatio: originalImage.aspectRatio || '4:5',
              });
            }
          );
        });

        // Process the image (aspect ratio crop + normalization/enhancement)
        let processedUri: string;
        const aspectRatioString = dimensions.aspectRatio;
        const aspectRatioParts = aspectRatioString.includes(':')
          ? aspectRatioString.split(':').map(Number)
          : [4, 5];
        const aspectRatioNumber =
          aspectRatioParts.length === 2 && aspectRatioParts[1] !== 0
            ? aspectRatioParts[0] / aspectRatioParts[1]
            : 4 / 5; // Default fallback

        console.log(
          '[processAndSaveImageLocally] Preprocessing with aspect ratio:',
          dimensions.aspectRatio,
          `(${aspectRatioNumber})`
        );
        processedUri = await preprocessImageWithAspectRatio(
          normalizedUri,
          aspectRatioNumber,
          2048
        );

        // Apply normalization if needed (especially for vertical positioning)
        if (dimensions.height > dimensions.width) {
          const verticalPosition =
            typeof originalImage.cropPosition === 'number'
              ? originalImage.cropPosition
              : typeof originalImage.translateY === 'number'
                ? originalImage.translateY
                : 0;
          console.log(
            '[processAndSaveImageLocally] Normalizing vertical image with position:',
            verticalPosition
          );
          processedUri = await normalizeVerticalImage(
            processedUri,
            verticalPosition
          );
        } else {
          console.log(
            '[processAndSaveImageLocally] Horizontal image, skipping vertical normalization.'
          );
        }

        console.log(
          '[processAndSaveImageLocally] Image processed, final temp URI:',
          processedUri
        );

        // Define persistent storage directory
        const localDir =
          (FileSystem.documentDirectory || FileSystem.cacheDirectory || '') +
          'post_media/'; // Fallback to cache dir if doc dir is null
        await FileSystem.makeDirectoryAsync(localDir, { intermediates: true });

        // Generate unique filename
        const filename = `draft-image-${Date.now()}.jpg`;
        const localUri = localDir + filename;

        // Copy processed image to persistent storage
        console.log(
          `[processAndSaveImageLocally] Copying processed image from ${processedUri} to ${localUri}`
        );
        await FileSystem.copyAsync({
          from: processedUri,
          to: localUri,
        });
        console.log('[processAndSaveImageLocally] Image copied successfully.');

        // Clean up temporary processed file from cache if it's different from normalizedUri and exists
        if (
          processedUri !== normalizedUri &&
          processedUri.startsWith(FileSystem.cacheDirectory || '------')
        ) {
          try {
            await FileSystem.deleteAsync(processedUri, { idempotent: true });
            console.log(
              '[processAndSaveImageLocally] Cleaned up temp processed file:',
              processedUri
            );
          } catch (deleteError) {
            console.warn(
              '[processAndSaveImageLocally] Could not delete temp processed file:',
              deleteError
            );
          }
        }
        // Clean up temp file created from data URI if applicable
        if (
          originalImage.uri.startsWith('data:') &&
          normalizedUri.startsWith(FileSystem.cacheDirectory || '------')
        ) {
          try {
            await FileSystem.deleteAsync(normalizedUri, { idempotent: true });
            console.log(
              '[processAndSaveImageLocally] Cleaned up temp file from data URI:',
              normalizedUri
            );
          } catch (deleteError) {
            console.warn(
              '[processAndSaveImageLocally] Could not delete temp file from data URI:',
              deleteError
            );
          }
        }

        // Return new DraftImage object with local URI and updated metadata
        const finalDraftImage: DraftImage = {
          ...originalImage,
          uri: localUri, // Use the persistent local URI
          width: dimensions.width,
          height: dimensions.height,
          aspectRatio: dimensions.aspectRatio,
        };
        console.log(
          '[processAndSaveImageLocally] Finished, returning:',
          finalDraftImage
        );
        return finalDraftImage;
      } catch (error) {
        console.error(
          '[processAndSaveImageLocally] Error processing/saving image:',
          error
        );
        // Safely access originalImage.uri in the error log, checking originalImage first
        const failedUri =
          normalizedUri ||
          (originalImage ? originalImage.uri : 'URI unavailable');
        console.error('[processAndSaveImageLocally] Failed URI:', failedUri);
        // Fallback to original image if processing fails, but log the error
        throw new Error(
          `Failed to process image: ${error instanceof Error ? error.message : String(error)}`
        );
        // return originalImage; // Avoid returning original if processing failed, let the caller handle error
      }
    },
    []
  );
  // --- End Helper Function ---

  const handlePost = async () => {
    if (!accessToken) {
      setError('Not authenticated. Please log in again.');
      return;
    }

    try {
      setError(null);
      setIsPosting(true);

      if (!images?.[0]) {
        // Use optional chaining
        setError('No image found to upload');
        setIsPosting(false); // Stop loading indicator
        return;
      }

      // Get image and normalize URI (this URI might be local or remote)
      const image = images[0];
      let uploadUri = image.uri; // Start with the URI we have

      // If the URI points to our local draft storage, use it directly.
      // Otherwise, process and save it locally first for consistency.
      const localDirPrefix =
        (FileSystem.documentDirectory || FileSystem.cacheDirectory || '') +
        'post_media/';
      if (!uploadUri.startsWith(localDirPrefix)) {
        console.log(
          '[handlePost] Image URI is not local, processing and saving locally first...'
        );
        try {
          const processedImage = await processAndSaveImageLocally(image);
          uploadUri = processedImage.uri; // Use the newly saved local URI
          console.log(
            '[handlePost] Using locally saved processed image for upload:',
            uploadUri
          );
        } catch (processingError) {
          console.error(
            '[handlePost] Failed to process/save image locally before posting:',
            processingError
          );
          setError(
            `Failed to prepare image for upload: ${processingError instanceof Error ? processingError.message : String(processingError)}`
          );
          setIsPosting(false);
          return;
        }
      } else {
        // Ensure the local file exists before attempting upload
        const fileInfo = await FileSystem.getInfoAsync(uploadUri);
        if (!fileInfo.exists) {
          console.error(
            `[handlePost] Local draft image file not found: ${uploadUri}`
          );
          setError(
            'Draft image file is missing. Please edit the draft and re-select the image.'
          );
          setIsPosting(false);
          return;
        }
        console.log(
          '[handlePost] Using existing local draft image URI for upload:',
          uploadUri
        );
      }

      // Get the image's aspect ratio and dimensions (should be reliable now if processed)
      const dimensions = await new Promise<{
        width: number;
        height: number;
        aspectRatio: string;
      }>((resolve) => {
        RNImage.getSize(
          uploadUri, // Use the potentially local URI
          (width, height) => {
            const ratio = width / height;
            const aspectRatio =
              image.aspectRatio ||
              (ratio > 1 ? '16:9' : ratio < 0.8 ? '9:16' : '4:5');
            resolve({ width, height, aspectRatio });
          },
          (error) => {
            console.error(
              '[handlePost] Failed to get image dimensions for upload, using fallback:',
              error
            );
            resolve({
              width: image.width || 1080,
              height: image.height || 1350,
              aspectRatio: image.aspectRatio || '4:5',
            });
          }
        );
      });

      console.log(
        '[handlePost] Final image dimensions for upload:',
        dimensions
      );

      // Create FormData with all required fields
      const formData = new FormData();
      const fileName = `image-${Date.now()}.jpg`; // Keep filename simple

      // Create content object with correct structure
      const content = {
        type: 'media',
        mediaType: 'image',
        mediaItems: [
          {
            type: 'image',
            width: dimensions.width,
            height: dimensions.height,
            aspectRatio: dimensions.aspectRatio,
          },
        ],
      };

      // Add text fields to FormData first
      formData.append('content', JSON.stringify(content));
      formData.append('caption', caption || '');
      if (hashtags.length > 0)
        formData.append('hashtags', JSON.stringify(hashtags));
      if (mentions.length > 0)
        formData.append('mentions', JSON.stringify(mentions));
      if (location) formData.append('location', location);

      // Add the media file field last, using the final upload URI (should be local)
      // @ts-ignore: React Native specific FormData
      formData.append('media', {
        uri: uploadUri, // Use the final (likely local) URI
        type: 'image/jpeg',
        name: fileName,
      });

      // Log FormData contents for debugging
      console.log('[handlePost] FormData for upload:', {
        parts: [...(formData as any)._parts].map(
          ([key, value]: [string, any]) => ({
            key,
            type: typeof value,
            value:
              key === 'media'
                ? value.uri
                : typeof value === 'string'
                  ? value
                  : '[Object]',
          })
        ),
      });

      // Navigate back immediately while upload continues
      // navigation.navigate('Home', { refresh: false });
      router.push(`/(app)/(stacks)/(tabs)?refresh=true`);

      // Start the upload in background
      // uploadPost(formData)
      //   .then(() => {
      //     // Optional: Clean up local draft file after successful upload
      //     if (uploadUri.startsWith(localDirPrefix)) {
      //       FileSystem.deleteAsync(uploadUri, { idempotent: true }).catch((e) =>
      //         console.warn(
      //           'Failed to clean up local draft image after upload:',
      //           e
      //         )
      //       );
      //     }
      //     // Refresh feed after a short delay
      //     setTimeout(() => {
      //       router.replace(`/(app)/(stacks)/(tabs)?refresh=true`);
      //     }, 1000);
      //   })
      //   .catch((error) => {
      //     console.error('[PostReviewScreen] Background upload failed:', error);
      //     setError('Upload failed: ' + error.message);
      //     // Keep the local file if upload fails so user can retry
      //   });
    } catch (error: any) {
      console.error('[PostReviewScreen] Error during handlePost setup:', error);
      setError(error.message || 'Failed to prepare post. Please try again.');
      setIsPosting(false); // Ensure loading stops
    }
    // Removed finally block that set setIsPosting(false) - upload runs in background
  };

  // Calculate preview dimensions based on aspect ratio
  const screenWidth = Dimensions.get('window').width - 32; // Account for padding
  const screenHeight = Dimensions.get('window').height * 0.4; // Use 40% of screen height for image
  const [previewDimensions, setPreviewDimensions] = useState({
    width: screenWidth,
    height: screenWidth,
  });

  // State for managing image loading
  const [imageLoading, setImageLoading] = useState<boolean>(true);

  // Update preview dimensions when image loads
  const handleImageLoad = useCallback(() => {
    setImageLoading(false);

    if (images?.[0]) {
      // Use optional chaining
      const imageUri = images[0].uri;
      if (!imageUri || typeof imageUri !== 'string') {
        console.error('Invalid image URI for preview');
        return;
      }

      // Use RNImage.getSize for preview dimensions
      RNImage.getSize(
        imageUri,
        (width, height) => {
          const ratio = width / height;
          let previewWidth = screenWidth;
          let previewHeight = screenWidth / ratio;

          if (previewHeight > screenHeight * 0.55) {
            previewHeight = screenHeight * 0.55;
            previewWidth = previewHeight * ratio;
          }
          setPreviewDimensions({ width: previewWidth, height: previewHeight });
        },
        (error) => {
          console.error('Failed to get image size for preview:', error);
          // Keep default preview dimensions on error
        }
      );
    }
  }, [images, screenWidth, screenHeight]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 100}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={router.back} style={styles.backButton}>
            <MaterialCommunityIcons
              name="arrow-left"
              size={18}
              color="#ffffff"
            />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>New Post</Text>
            {isPosting && <UploadProgress />}
          </View>
          <TouchableOpacity
            style={[
              styles.postButton,
              captionLength > MAX_CAPTION_LENGTH && styles.postButtonDisabled,
            ]}
            onPress={handlePost}
            onLongPress={() => setMenuVisible(true)}
            disabled={isPosting || captionLength > MAX_CAPTION_LENGTH}
          >
            <View style={styles.postButtonContent}>
              <Text
                style={[
                  styles.postButtonText,
                  captionLength > MAX_CAPTION_LENGTH &&
                    styles.postButtonTextDisabled,
                ]}
              >
                Share
              </Text>
              <MaterialIcons
                name="keyboard-arrow-down"
                size={18}
                color="#ffffff"
              />
            </View>
          </TouchableOpacity>

          {/* Menu Modal */}
          <Modal
            visible={menuVisible}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setMenuVisible(false)}
          >
            <TouchableOpacity
              style={styles.modalOverlay}
              activeOpacity={1}
              onPress={() => setMenuVisible(false)}
            >
              <View
                style={[
                  styles.menuContainer,
                  {
                    position: 'absolute',
                    top: 70, // Position below header
                    right: 16,
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={async () => {
                    if (!images?.[0]) {
                      // Use optional chaining
                      setError('No image found to save as draft');
                      return;
                    }
                    setMenuVisible(false);
                    setIsSavingDraft(true);
                    setDraftSaveSuccess(false);
                    setError(null); // Clear previous errors

                    try {
                      // Process and save image locally BEFORE creating draft object
                      const processedImage = await processAndSaveImageLocally(
                        images[0]
                      );

                      const draftData: Draft = {
                        // Use Draft type
                        id: params.draftId || Date.now().toString(), // Use existing ID or generate new
                        images: [processedImage], // Use the processed image with local URI
                        caption: caption || undefined,
                        location: location || undefined,
                        // Use params.createdAt if editing, otherwise generate new
                        createdAt: params.createdAt || new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        hashtags: hashtags,
                        mentions: mentions,
                      };

                      // Save draft using the correct service method
                      if (params.draftId) {
                        // Update existing draft (remove fields that shouldn't be updated directly)
                        const { id, createdAt, ...updateData } = draftData;
                        await draftService.updateDraft(
                          params.draftId,
                          updateData
                        );
                        console.log(
                          '[PostReviewScreen] Draft updated successfully with ID:',
                          params.draftId
                        );
                      } else {
                        // Create new draft (remove fields that are auto-generated)
                        const { id, createdAt, updatedAt, ...createData } =
                          draftData;
                        await draftService.createDraft(createData);
                        console.log(
                          '[PostReviewScreen] New draft created successfully.'
                        );
                      }

                      // Show success message
                      setDraftSaveSuccess(true);

                      // Hide success message and navigate to drafts screen after 2 seconds
                      setTimeout(() => {
                        setDraftSaveSuccess(false);
                        setIsSavingDraft(false);
                        router.push(`/drafts?refresh=true`);
                        // navigation.navigate('Drafts', { refresh: true }); // Navigate with refresh param
                      }, 2000);
                    } catch (error) {
                      console.error('Error saving draft:', error);
                      setError(
                        `Failed to save draft: ${error instanceof Error ? error.message : String(error)}`
                      );
                      setIsSavingDraft(false);
                    }
                  }}
                >
                  <MaterialCommunityIcons
                    name="file-document-outline"
                    size={20}
                    color="#ffffff"
                  />
                  <Text style={styles.menuItemText}>Save as Draft</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    if (!images?.[0]) {
                      // Use optional chaining
                      setError('No image found to schedule');
                      return;
                    }

                    setMenuVisible(false);
                    // Set scheduled date to be 1 hour from now by default
                    const defaultScheduledDate = new Date();
                    defaultScheduledDate.setHours(
                      defaultScheduledDate.getHours() + 1
                    );
                    setScheduledDateTime(defaultScheduledDate);
                    setDatePickerVisible(true);
                  }}
                >
                  <MaterialCommunityIcons
                    name="calendar-clock"
                    size={20}
                    color="#ffffff"
                  />
                  <Text style={styles.menuItemText}>Schedule Post</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 }]} // Extra padding at bottom
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <View style={styles.contentContainer}>
            {/* Image with tap to preview */}
            {images?.[0] && ( // Use optional chaining
              <TouchableOpacity
                style={styles.imageContainer}
                onPress={() => setImagePreviewVisible(true)}
                activeOpacity={0.9}
              >
                {imageLoading && (
                  <View style={styles.imageLoadingContainer}>
                    <ActivityIndicator size="large" color="#ae52e4" />
                  </View>
                )}
                <RNImage // Use RNImage
                  source={{ uri: images[0].uri }} // URI should be correct for RNImage now
                  style={[
                    styles.image,
                    {
                      width: previewDimensions.width,
                      height: previewDimensions.height,
                    },
                  ]} // Use state for dimensions
                  resizeMode="cover" // Changed to cover for better fit
                  onError={(error) => {
                    console.error(
                      'PostReviewScreen image loading error:',
                      error.nativeEvent.error
                    ); // Log error message
                    console.log('Platform:', Platform.OS);
                    console.log('Image URI:', images[0]?.uri); // Use optional chaining
                    setImageLoading(false);
                    setError('Failed to load image preview.'); // Inform user
                  }}
                  onLoad={handleImageLoad} // Use callback to set dimensions
                />
                <View style={styles.imageTapHint}>
                  <MaterialCommunityIcons
                    name="magnify-plus-outline"
                    size={24}
                    color="#ffffff"
                  />
                  <Text style={styles.imageTapText}>Tap to preview</Text>
                </View>
              </TouchableOpacity>
            )}

            {/* Caption input */}
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.captionInput}
                value={caption}
                onChangeText={setCaption}
                placeholder="Write a caption... (use # for hashtags, @ for mentions)"
                placeholderTextColor="#666"
                multiline
                maxLength={MAX_CAPTION_LENGTH + 100} // Allow some buffer
              />
              <Text
                style={[
                  styles.characterCount,
                  captionLength > MAX_CAPTION_LENGTH &&
                    styles.characterCountError,
                ]}
              >
                {captionLength}/{MAX_CAPTION_LENGTH}
              </Text>
            </View>

            {/* Location input - full width */}
            <View style={styles.inputContainer}>
              <View style={styles.locationRow}>
                <MaterialCommunityIcons
                  name="map-marker"
                  size={20}
                  color="#ffffff"
                />
                <TextInput
                  style={styles.locationInput}
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Add location"
                  placeholderTextColor="#666"
                />
              </View>
            </View>
          </View>

          {/* Full-screen image preview modal */}
          <Modal
            visible={imagePreviewVisible}
            transparent={false}
            animationType="slide"
            onRequestClose={() => setImagePreviewVisible(false)}
            statusBarTranslucent={true}
          >
            <View style={styles.previewModalContainer}>
              <StatusBar translucent backgroundColor="rgba(0,0,0,0.8)" />

              {/* Close button */}
              <TouchableOpacity
                style={styles.previewCloseButton}
                onPress={() => setImagePreviewVisible(false)}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={30}
                  color="#ffffff"
                />
              </TouchableOpacity>

              {/* Background tap to close */}
              <TouchableOpacity
                activeOpacity={1}
                style={styles.previewBackdrop}
                onPress={() => setImagePreviewVisible(false)}
              >
                {/* High quality image */}
                <RNImage // Use RNImage
                  source={{ uri: images?.[0]?.uri }} // Use optional chaining
                  style={styles.fullScreenImage}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              </TouchableOpacity>
            </View>
          </Modal>

          {/* Preview extracted tags */}
          {(hashtags.length > 0 || mentions.length > 0) && (
            <View style={styles.tagsPreview}>
              {hashtags.length > 0 && (
                <TagSection title="Hashtags" tags={hashtags} prefix="#" />
              )}
              {mentions.length > 0 && (
                <TagSection title="Mentions" tags={mentions} prefix="@" />
              )}
            </View>
          )}

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </ScrollView>

        {/* Loading/Success Overlay - Draft Saving */}
        {isSavingDraft && (
          <View style={styles.overlayContainer}>
            <View style={styles.overlayContent}>
              {draftSaveSuccess ? (
                <MaterialCommunityIcons
                  name="check-circle"
                  size={50}
                  color="#4CAF50"
                />
              ) : (
                <ActivityIndicator size="large" color="#ae52e4" />
              )}
              <Text style={styles.overlayText}>
                {draftSaveSuccess ? 'Draft Saved!' : 'Saving Draft...'}
              </Text>
            </View>
          </View>
        )}

        {/* Loading/Success Overlay - Scheduling */}
        {isScheduling && (
          <View style={styles.overlayContainer}>
            <View style={styles.overlayContent}>
              {scheduleSuccess ? (
                <MaterialCommunityIcons
                  name="check-circle"
                  size={50}
                  color="#4CAF50"
                />
              ) : (
                <ActivityIndicator size="large" color="#ae52e4" />
              )}
              <Text style={styles.overlayText}>
                {scheduleSuccess ? 'Post Scheduled!' : 'Scheduling Post...'}
              </Text>
              {scheduleSuccess && (
                <Text style={styles.scheduledTimeText}>
                  {format(scheduledDateTime, 'MMM d, yyyy h:mm a')}
                </Text>
              )}
            </View>
          </View>
        )}

        <DateTimePickerModal
          isVisible={datePickerVisible}
          mode="datetime"
          onConfirm={async (date) => {
            setDatePickerVisible(false);
            setScheduledDateTime(date);
            setIsScheduling(true);
            setScheduleSuccess(false); // Reset success state
            setError(null); // Clear previous errors

            try {
              if (!images?.[0]) {
                // Use optional chaining
                throw new Error('No image found to schedule');
              }

              if (!accessToken) {
                throw new Error('Not authenticated. Please log in again.');
              }

              // Process and save image locally BEFORE creating FormData
              const processedImage = await processAndSaveImageLocally(
                images[0]
              );
              console.log(
                '[PostReviewScreen] Image processed and saved locally for scheduling:',
                processedImage.uri
              );

              // Create FormData with all required fields using the LOCAL URI
              const formData = new FormData();
              const fileName = `scheduled-${Date.now()}.jpg`;

              // Create content object with correct structure using processed image metadata
              const content = {
                type: 'media',
                mediaType: 'image',
                mediaItems: [
                  {
                    type: 'image',
                    width: processedImage.width,
                    height: processedImage.height,
                    aspectRatio: processedImage.aspectRatio,
                  },
                ],
              };

              // Add text fields to FormData first
              formData.append('content', JSON.stringify(content));
              formData.append('caption', caption || '');
              if (hashtags.length > 0)
                formData.append('hashtags', JSON.stringify(hashtags));
              if (mentions.length > 0)
                formData.append('mentions', JSON.stringify(mentions));
              if (location) formData.append('location', location);

              // Now, add the media file field last, using the LOCAL processed URI
              // @ts-ignore: React Native specific FormData
              formData.append('media', {
                uri: processedImage.uri, // Use the LOCAL URI
                type: 'image/jpeg', // Assume JPEG
                name: fileName,
              });

              console.log(
                '[PostReviewScreen] Scheduling post with FormData containing local URI:',
                processedImage.uri
              );

              try {
                // Schedule the post using the FormData with the local URI
                await schedulePost(formData, date.toISOString());

                setScheduleSuccess(true);

                // Clean up the locally saved processed image after successful schedule (optional but recommended)
                FileSystem.deleteAsync(processedImage.uri, {
                  idempotent: true,
                }).catch((e) =>
                  console.warn(
                    'Failed to clean up local scheduled image after success:',
                    e
                  )
                );

                setTimeout(() => {
                  setScheduleSuccess(false);
                  setIsScheduling(false);
                  router.push(`/(app)/(stacks)/(tabs)?refresh=false`);
                  // navigation.navigate('Home', { refresh: false });
                }, 3000); // Show success for 3 seconds
              } catch (error: any) {
                console.log('[PostReviewScreen] Schedule API error:', error);

                // Handle specific scheduling errors (e.g., feature unavailable)
                // If scheduling fails but image was processed, it's already saved locally for the draft fallback
                if (
                  error.message?.includes('not available') ||
                  error.message?.includes('saved as a draft') ||
                  error.response?.status === 404 || // Assuming 404 means endpoint not ready
                  error.response?.status === 501
                ) {
                  // Assuming 501 Not Implemented
                  setError(
                    'Scheduling feature is pending backend implementation. Your post has been saved as a draft instead.'
                  );
                  setIsScheduling(false); // Stop scheduling indicator

                  try {
                    // Create draft data using the ALREADY processed local image
                    const draftData: Draft = {
                      id: params.draftId || Date.now().toString(),
                      images: [processedImage], // Use the processed image
                      caption: caption || undefined,
                      location: location || undefined,
                      // Use params.createdAt if editing, otherwise generate new
                      createdAt: params.createdAt || new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                      hashtags: hashtags,
                      mentions: mentions,
                    };
                    // Use correct draft service method based on context
                    if (params.draftId) {
                      const { id, createdAt, ...updateData } = draftData;
                      await draftService.updateDraft(
                        params.draftId,
                        updateData
                      );
                    } else {
                      const { id, createdAt, updatedAt, ...createData } =
                        draftData;
                      await draftService.createDraft(createData);
                    }
                    console.log(
                      '[PostReviewScreen] Saved as draft after scheduling failed.'
                    );

                    // Navigate to drafts after showing the error message briefly
                    setTimeout(() => {
                      router.push(`/drafts?refresh=true`);
                      // navigation.navigate('Drafts', { refresh: true }); // Navigate with refresh
                    }, 2500); // Show error slightly longer
                  } catch (draftError) {
                    console.error(
                      'Error saving as draft after scheduling failed:',
                      draftError
                    );
                    setError(
                      'Scheduling failed, and saving as draft also failed. Please try again.'
                    );
                    // Keep the local file in case user wants to try again manually
                  }
                } else {
                  // Rethrow other errors
                  setError(
                    `Failed to schedule post: ${error.message || 'Unknown error'}`
                  );
                  // Keep the local file if schedule fails for other reasons
                }
              }
            } catch (error: any) {
              console.error(
                '[PostReviewScreen] Scheduling error (outer catch):',
                error
              );
              setError(
                `Failed to schedule post: ${error.message || 'Please try again.'}`
              );
              setIsScheduling(false); // Ensure loading stops
              // Consider cleanup logic here if needed, but might be better to keep the file for retry
            }
          }}
          onCancel={() => {
            setDatePickerVisible(false);
          }}
          minimumDate={new Date()} // Can schedule for the future
          date={scheduledDateTime} // Default selected date
        />
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

// Styles remain largely the same, ensure RNImage is used where Image was before if needed by styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    fontFamily: 'Roobert-Medium',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ffffff11',
  },
  contentContainer: {
    width: '100%',
    paddingBottom: 24,
  },
  horizontalLayout: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 24,
    gap: 16,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButtonText: {
    fontFamily: 'Roobert-Medium',
    color: '#ffffff',
    fontSize: 14,
    marginLeft: 8,
  },
  headerTitle: {
    fontFamily: 'Roobert-Bold',
    color: '#ffffff',
    fontSize: 19,
  },
  postButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#000',
    borderRadius: 8,
    borderColor: '#fff', // Corrected typo
    borderWidth: 1,
    borderStyle: 'solid',
  },
  postButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  postButtonDisabled: {
    backgroundColor: '#333333',
    borderColor: '#555', // Dim border when disabled
  },
  postButtonText: {
    fontFamily: 'Roobert-Medium',
    color: '#ffffff',
    fontSize: 14,
  },
  postButtonTextDisabled: {
    color: '#666666',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  imageContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: '#111', // Add a background for loading state
    borderRadius: 8,
    overflow: 'hidden', // Ensure image stays within bounds
  },
  image: {
    // Style for RNImage
    // Dimensions are set dynamically via state
    borderRadius: 8, // Keep border radius
  },
  formContainer: {
    width: '55%', // This might be unused now? Check layout if needed.
    gap: 12,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 16,
  },
  captionInput: {
    fontFamily: 'Roobert-Medium',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 12,
    color: '#ffffff',
    fontSize: 16,
    minHeight: 100,
    maxHeight: 120,
    textAlignVertical: 'top',
  },
  characterCount: {
    color: '#666666',
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
  },
  characterCountError: {
    color: '#ff0000',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 12,
    gap: 12,
  },
  locationInput: {
    fontFamily: 'Roobert-Medium',
    flex: 1,
    color: '#ffffff',
    fontSize: 16,
  },
  tagsPreview: {
    fontFamily: 'Roobert-Medium',
    gap: 16,
    marginBottom: 16,
  },
  tagSection: {
    fontFamily: 'Roobert-Medium',
    gap: 8,
  },
  tagSectionTitle: {
    fontFamily: 'Roobert-Medium',
    color: '#ffffff',
    fontSize: 14,
  },
  tagList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    fontFamily: 'Roobert-Medium',
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  tagText: {
    fontFamily: 'Roobert-Medium',
    color: '#ae52e4',
    fontSize: 14,
  },
  loadingOverlay: {
    // This style might be redundant with overlayContainer
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    // This style might be redundant with overlayText
    fontFamily: 'Roobert-Medium',
    color: '#ffffff',
    fontSize: 16,
    marginTop: 16,
  },
  errorContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#ff000022',
    borderRadius: 8,
    width: '100%',
  },
  errorText: {
    color: '#ff0000',
    textAlign: 'center',
    fontFamily: 'Roobert-Medium', // Use consistent font
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  menuContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 8,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  menuItemText: {
    fontFamily: 'Roobert-Medium',
    color: '#ffffff',
    fontSize: 16,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000, // Ensure it's on top
  },
  overlayContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    gap: 16,
    minWidth: 200, // Give it some minimum width
  },
  overlayText: {
    fontFamily: 'Roobert-Medium',
    color: '#ffffff',
    fontSize: 18,
    textAlign: 'center',
  },
  progressText: {
    // Style for upload progress text if needed
    fontFamily: 'Roobert-Medium',
    color: '#ffffff',
    fontSize: 14,
    marginTop: 8,
  },
  scheduledTimeText: {
    fontFamily: 'Roobert-Regular',
    color: '#ffffff',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  previewModalContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewCloseButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 30, // Adjust for status bar
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 5,
  },
  previewBackdrop: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    // Style for RNImage
    width: '100%',
    height: '90%', // Adjust height as needed
  },
  imageLoadingContainer: {
    ...StyleSheet.absoluteFillObject, // Cover the container
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 5, // Ensure it's above the image container background
    borderRadius: 8, // Match container radius
  },
  imageTapHint: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  imageTapText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: 'Roobert-Medium',
  },
});

export default PostReviewScreen;
