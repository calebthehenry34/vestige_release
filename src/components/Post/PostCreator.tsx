import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Text } from '@rneui/themed';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import BottomSheet, { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { MainStackNavigationProp } from '../../types/navigation';
import { usePostCreator } from '../../context/PostCreatorContext';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  withSpring,
  useSharedValue,
  interpolate,
} from 'react-native-reanimated';

import type { Post } from '../../types/post';
import { router } from 'expo-router';

interface PostCreatorProps {
  isVisible: boolean;
  onClose: () => void;
  onPostCreated?: (post: Post) => void;
}

// Fixed type definitions
type AssetRef = string | null | undefined;

interface GetAssetsResult {
  assets: MediaLibrary.Asset[];
  endCursor: string | null;
  hasNextPage: boolean;
  totalCount: number;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const THUMB_SIZE = SCREEN_WIDTH / 4;

// Supported aspect ratios
const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  WIDE: 9 / 16,
} as const;

type AspectRatio = keyof typeof ASPECT_RATIOS;

// Maximum number of URIs to cache (reduced to prevent memory issues)
const MAX_CACHED_URIS = 20;

// Initial load count
const INITIAL_LOAD_COUNT = 30;
const LOAD_MORE_COUNT = 50;

// Helper function to cleanup URIs that aren't visible or selected
const cleanupURIs = (
  uris: Record<string, string>,
  visibleIds: Set<string>,
  selectedId: string | null
): Record<string, string> => {
  const entries = Object.entries(uris);
  if (entries.length <= MAX_CACHED_URIS) return uris;

  // Keep visible and selected URIs
  const keptUris = entries.filter(
    ([id]) => visibleIds.has(id) || id === selectedId
  );

  // If we still have too many, keep only the most recent ones
  const sliceEnd = Math.min(MAX_CACHED_URIS, keptUris.length);
  const keptEntries = keptUris.slice(-sliceEnd);

  return Object.fromEntries(keptEntries);
};

const PostCreator: React.FC<PostCreatorProps> = ({
  isVisible,
  onClose,
  onPostCreated,
}) => {
  const navigation = useNavigation<MainStackNavigationProp<'PostReview'>>();
  const [hasPermission, setHasPermission] = useState(false);
  const [assets, setAssets] = useState<MediaLibrary.Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<MediaLibrary.Asset | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [endCursor, setEndCursor] = useState<string | null>(null);
  const [assetUris, setAssetUris] = useState<Record<string, string>>({});
  const [loadingAssets, setLoadingAssets] = useState<Set<string>>(new Set());
  const [visibleAssets, setVisibleAssets] = useState<Set<string>>(new Set());
  const [isCropping, setIsCropping] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('PORTRAIT');

  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['25%'], []);

  // Animation configs for smoother bottom sheet
  const animationConfigs = useMemo(
    () => ({
      duration: 250,
      dampingRatio: 1,
      mass: 1,
      stiffness: 300,
      restDisplacementThreshold: 0.01,
      restSpeedThreshold: 2,
      velocity: 1,
    }),
    []
  );

  const getCameraRollAlbum = useCallback(async () => {
    try {
      const albums = await MediaLibrary.getAlbumsAsync();
      console.log(
        'Available albums:',
        albums.map((album) => ({
          title: album.title,
          id: album.id,
          assetCount: album.assetCount,
        }))
      );

      const cameraRoll = albums.find(
        (album) =>
          album.title === 'Camera Roll' ||
          album.title === 'All Photos' ||
          album.title === 'Recent' ||
          album.title === 'Recents'
      );

      console.log('Selected camera roll:', cameraRoll);
      return cameraRoll;
    } catch (err) {
      console.error('Error getting camera roll album:', err);
      return null;
    }
  }, []);

  const requestPermissions = useCallback(async () => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      const isGranted = status === 'granted';
      setHasPermission(isGranted);
      return isGranted;
    } catch (err) {
      console.error('Error requesting permissions:', err);
      return false;
    }
  }, []);

  const loadAssetsDebounced = useRef<ReturnType<typeof setTimeout>>();

  const isMounted = useRef(true);

  const loadAssetInfo = useCallback(
    async (asset: MediaLibrary.Asset) => {
      if (!isVisible || assetUris[asset.id]) return;

      // Add to loading set before starting load
      setLoadingAssets((prev) => new Set(prev).add(asset.id));

      try {
        const assetInfo = await MediaLibrary.getAssetInfoAsync(asset.id);
        const uri = assetInfo.localUri || assetInfo.uri || asset.uri;

        if (!isVisible) return; // Don't update state if modal is closed

        setAssetUris((prev) => {
          const next = {
            ...prev,
            [asset.id]: uri,
          };
          // Cleanup if we've exceeded max cache size
          return cleanupURIs(next, visibleAssets, selectedAsset?.id ?? null);
        });
      } catch (err) {
        console.error('Error getting asset info:', err);
        // Fallback to original URI if asset info fails
        if (isVisible) {
          setAssetUris((prev) => ({
            ...prev,
            [asset.id]: asset.uri,
          }));
        }
      } finally {
        // Remove from loading set
        setLoadingAssets((prev) => {
          const next = new Set(prev);
          next.delete(asset.id);
          return next;
        });
      }
    },
    [assetUris, isVisible, visibleAssets, selectedAsset?.id]
  );

  const loadAssets = useCallback(
    async (loadMore = false) => {
      if (
        !hasPermission ||
        loading ||
        loadingMore ||
        (!hasNextPage && loadMore)
      ) {
        return;
      }

      try {
        if (loadMore) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }

        const cameraRoll = await getCameraRollAlbum();
        const result = (await MediaLibrary.getAssetsAsync({
          first: loadMore ? LOAD_MORE_COUNT : INITIAL_LOAD_COUNT,
          mediaType: ['photo'],
          sortBy: ['creationTime'],
          after: endCursor || undefined,
          album: cameraRoll?.id,
        })) as GetAssetsResult;

        console.log('Loading assets:', {
          loadMore,
          count: result.assets.length,
          hasNextPage: result.hasNextPage,
          endCursor: result.endCursor,
        });

        // Filter out any non-image assets
        const imageAssets = result.assets.filter(
          (asset) => asset.mediaType === 'photo'
        );

        if (loadMore) {
          setAssets((prev) => [...prev, ...imageAssets]);
        } else {
          setAssets(imageAssets);
          if (imageAssets.length > 0) {
            setSelectedAsset(imageAssets[0] || null);
          }
        }

        setEndCursor(result.endCursor || null);
        setHasNextPage(result.hasNextPage);
      } catch (err) {
        console.error('Error loading assets:', err);
        setError('Failed to load photos');
      } finally {
        if (loadMore) {
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    },
    [
      loading,
      loadingMore,
      hasNextPage,
      hasPermission,
      requestPermissions,
      endCursor,
      getCameraRollAlbum,
    ]
  );

  useEffect(() => {
    let mounted = true;
    let cleanupInterval: ReturnType<typeof setTimeout>;

    if (isVisible) {
      requestPermissions().then((granted) => {
        if (granted && mounted) {
          loadAssets();
        }
      });

      // Periodically cleanup URIs
      cleanupInterval = setInterval(() => {
        setAssetUris((prev) =>
          cleanupURIs(prev, visibleAssets, selectedAsset?.id ?? null)
        );
      }, 10000); // Cleanup every 10 seconds
    }

    return () => {
      mounted = false;
      if (cleanupInterval) {
        clearInterval(cleanupInterval);
      }
      if (!isVisible) {
        setAssets([]);
        setSelectedAsset(null);
        setError(null);
        setEndCursor(null);
        setHasNextPage(true);
        setHasPermission(false);
        setAssetUris({});
        setLoadingAssets(new Set());
      }
    };
  }, [
    isVisible,
    visibleAssets,
    selectedAsset?.id,
    loadAssets,
    requestPermissions,
  ]);

  const handleAssetPress = useCallback(
    (asset: MediaLibrary.Asset) => {
      setSelectedAsset(asset);
      // Load asset info if we don't have it yet
      if (!assetUris[asset.id]) {
        loadAssetInfo(asset);
      }
      // Collapse bottom sheet when image is selected
      bottomSheetRef.current?.snapToIndex(0);
    },
    [assetUris, loadAssetInfo]
  );

  const handleNext = useCallback(async () => {
    if (!selectedAsset) return;

    try {
      setLoading(true);
      setError(null);

      // Get the best available URI for the image
      const uri = assetUris[selectedAsset.id] || selectedAsset.uri;
      if (!uri) {
        throw new Error('Failed to get image URI');
      }

      // Validate aspect ratio
      const imageRatio = selectedAsset.width / selectedAsset.height;
      const targetRatio = ASPECT_RATIOS[aspectRatio];
      const tolerance = 0.01; // Allow 1% difference

      if (Math.abs(imageRatio - targetRatio) > tolerance) {
        const currentRatio = `${selectedAsset.width}:${selectedAsset.height}`;
        const requiredRatio =
          aspectRatio === 'PORTRAIT'
            ? '4:5'
            : aspectRatio === 'LANDSCAPE'
              ? '16:9'
              : '9:16';
        throw new Error(
          `Image ratio (${currentRatio}) doesn't match the required ${aspectRatio} (${requiredRatio}) ratio. Please crop the image first.`
        );
      }

      console.log('Creating post with:', {
        uri,
        assetId: selectedAsset.id,
        width: selectedAsset.width,
        height: selectedAsset.height,
      });

      // Navigate directly to PostReview screen with the image
      router.push({
        pathname: '/post-review',
        params: {
          images: [
            {
              uri,
              order: 0,
              aspectRatio: aspectRatio.toLowerCase(),
              scale: 1,
              translateY: 0,
              filter: 'Normal',
              adjustments: {
                brightness: 0,
                contrast: 0,
                saturation: 0,
                temperature: 0,
                sharpness: 0,
              },
            },
          ],
          caption: '',
          location: '',
        },
      });
      // navigation.navigate('PostReview', {
      //   images: [{
      //     uri,
      //     order: 0,
      //     aspectRatio: aspectRatio.toLowerCase(),
      //     scale: 1,
      //     translateY: 0,
      //     filter: 'Normal',
      //     adjustments: {
      //       brightness: 0,
      //       contrast: 0,
      //       saturation: 0,
      //       temperature: 0,
      //       sharpness: 0
      //     }
      //   }],
      //   caption: '',
      //   location: ''
      // });

      // Close the modal
      onClose();
    } catch (err: any) {
      console.error('Error creating post:', {
        error: err,
        message: err.message,
        assetId: selectedAsset.id,
        uri: selectedAsset.uri,
      });

      // Handle specific error cases
      if (err.message?.includes('Network')) {
        setError('Network error. Please check your connection and try again.');
      } else if (err.message?.includes('URI')) {
        setError(
          'Failed to access the selected photo. Please try selecting it again.'
        );
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedAsset, assetUris, onClose, onPostCreated, aspectRatio]);

  const handleViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: any[] }) => {
      const newVisibleIds = new Set(viewableItems.map((item) => item.item.id));
      setVisibleAssets(newVisibleIds);

      // Load URIs for newly visible items
      viewableItems.forEach(({ item: asset }) => {
        if (!assetUris[asset.id] && !loadingAssets.has(asset.id)) {
          loadAssetInfo(asset);
        }
      });

      // Cleanup URIs that aren't visible anymore
      setAssetUris((prev) =>
        cleanupURIs(prev, newVisibleIds, selectedAsset?.id ?? null)
      );
    },
    [assetUris, loadingAssets, loadAssetInfo, selectedAsset?.id]
  );

  const viewabilityConfig = useMemo(
    () => ({
      itemVisiblePercentThreshold: 10,
      minimumViewTime: 200,
      waitForInteraction: false,
    }),
    []
  );

  const renderAsset = useCallback(
    ({ item }: { item: MediaLibrary.Asset }) => {
      const isSelected = selectedAsset?.id === item.id;

      return (
        <TouchableOpacity
          onPress={() => handleAssetPress(item)}
          style={[styles.thumb, isSelected && styles.selectedThumb]}
        >
          <Image
            source={{ uri: assetUris[item.id] || item.uri }}
            style={styles.thumbImage}
            resizeMode="cover"
            onError={() => {
              // If the URI fails, try to load the asset info
              if (!assetUris[item.id]) {
                loadAssetInfo(item);
              }
            }}
          />
        </TouchableOpacity>
      );
    },
    [selectedAsset?.id, handleAssetPress, assetUris, loadAssetInfo]
  );

  const handleEndReached = useCallback(() => {
    if (!loadingMore && hasNextPage) {
      console.log('Loading more assets...', {
        currentCount: assets.length,
        loadingMore,
        hasNextPage,
        endCursor,
      });

      // Use setTimeout to ensure we don't trigger multiple loads
      setTimeout(() => {
        if (!loadingMore) {
          loadAssets(true);
        }
      }, 100);
    }
  }, [loadingMore, hasNextPage, loadAssets, assets.length, endCursor]);

  const renderFooter = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator color="#fff" />
      </View>
    );
  }, [loadingMore]);

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={onClose} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create</Text>
          </View>
          {selectedAsset && (
            <TouchableOpacity onPress={handleNext} style={styles.nextButton}>
              <Text style={styles.nextButtonText}>Next</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Preview Area with Crop Controls */}
        <View style={styles.previewContainer}>
          {/* Aspect Ratio Selector */}
          {isCropping && (
            <View style={styles.aspectRatioSelector}>
              {Object.entries(ASPECT_RATIOS).map(([ratio, value]) => (
                <TouchableOpacity
                  key={ratio}
                  style={[
                    styles.aspectRatioButton,
                    aspectRatio === ratio && styles.aspectRatioButtonActive,
                  ]}
                  onPress={() => setAspectRatio(ratio as AspectRatio)}
                >
                  <Text style={styles.aspectRatioText}>{ratio}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {loading ? (
            <ActivityIndicator color="#fff" size="large" />
          ) : selectedAsset ? (
            <View style={styles.previewWrapper}>
              <View
                style={[
                  styles.previewImageWrapper,
                  { aspectRatio: ASPECT_RATIOS[aspectRatio] },
                ]}
              >
                <Image
                  source={{
                    uri: assetUris[selectedAsset.id] || selectedAsset.uri,
                  }}
                  style={styles.preview}
                  resizeMode="contain"
                  onLoadStart={() =>
                    console.log('Preview image loading started')
                  }
                  onLoadEnd={() =>
                    console.log('Preview image loading finished')
                  }
                  onError={(error: any) => {
                    console.error(
                      'Preview image loading error:',
                      error.nativeEvent.error
                    );
                    setError('Failed to load preview image');
                  }}
                />
                {isCropping && (
                  <View style={styles.cropGrid}>
                    <View style={[styles.cropGridRow, { top: '33%' }]} />
                    <View style={[styles.cropGridRow, { top: '66%' }]} />
                    <View style={[styles.cropGridCol, { left: '33%' }]} />
                    <View style={[styles.cropGridCol, { left: '66%' }]} />
                  </View>
                )}
                {!assetUris[selectedAsset.id] && (
                  <View style={styles.previewOverlay}>
                    <ActivityIndicator color="#fff" size="small" />
                  </View>
                )}
              </View>
            </View>
          ) : null}
        </View>

        {/* Action Menu */}
        <View style={styles.actionMenu}>
          <View style={styles.menuLeft}>
            <TouchableOpacity style={styles.menuButton}>
              <Ionicons name="images-outline" size={20} color="#fff" />
              <Text style={styles.menuButtonText}>Multiple</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuButton, isCropping && styles.menuButtonActive]}
              onPress={() => setIsCropping(!isCropping)}
            >
              <Ionicons name="crop-outline" size={20} color="#fff" />
              <Text style={styles.menuButtonText}>Crop</Text>
            </TouchableOpacity>
          </View>
          {selectedAsset && assetUris[selectedAsset.id] && (
            <View style={styles.exifInfo}>
              <Text style={styles.exifText} numberOfLines={1}>
                {/* Location will be added when we implement EXIF reading */}
                Loading location...
              </Text>
            </View>
          )}
        </View>

        {/* Camera Roll Bottom Sheet */}
        <BottomSheet
          ref={bottomSheetRef}
          snapPoints={snapPoints}
          enablePanDownToClose={false}
          backgroundStyle={styles.bottomSheetBackground}
          handleIndicatorStyle={styles.bottomSheetIndicator}
          index={0}
          enableContentPanningGesture={true}
          enableHandlePanningGesture={true}
          animateOnMount={true}
          keyboardBehavior="interactive"
          android_keyboardInputMode="adjustResize"
          animationConfigs={animationConfigs}
        >
          <View style={styles.bottomSheetHeader}>
            <Text style={styles.bottomSheetTitle}>Camera Roll</Text>
          </View>
          {loading && assets.length === 0 ? (
            <View style={styles.centerContent}>
              <ActivityIndicator color="#fff" size="large" />
              <Text style={styles.loadingText}>Loading photos...</Text>
            </View>
          ) : assets.length === 0 ? (
            <View style={styles.centerContent}>
              <Text style={styles.noPhotosText}>No photos found</Text>
            </View>
          ) : (
            <BottomSheetFlatList
              data={assets}
              renderItem={renderAsset}
              keyExtractor={(item) => item.id}
              numColumns={4}
              contentContainerStyle={styles.assetList}
              onEndReached={handleEndReached}
              onEndReachedThreshold={0.1}
              ListFooterComponent={renderFooter}
              onViewableItemsChanged={handleViewableItemsChanged}
              viewabilityConfig={viewabilityConfig}
              windowSize={21}
              maxToRenderPerBatch={20}
              updateCellsBatchingPeriod={50}
              removeClippedSubviews={false}
              initialNumToRender={20}
              getItemLayout={(data, index) => ({
                length: THUMB_SIZE,
                offset: THUMB_SIZE * Math.floor(index / 4),
                index,
              })}
            />
          )}
        </BottomSheet>

        {error && (
          <Animated.View entering={FadeIn} style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </Animated.View>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingBottom: 20,
    backgroundColor: '#000',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#ae52e3',
    borderRadius: 20,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  previewContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.55,
    backgroundColor: '#111',
    overflow: 'hidden',
  },
  actionMenu: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#000',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#222',
  },
  menuLeft: {
    flexDirection: 'row',
    gap: 8,
  },
  menuButton: {
    backgroundColor: '#222',
    borderRadius: 8,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  menuButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  exifInfo: {
    backgroundColor: '#222',
    borderRadius: 8,
    padding: 8,
    maxWidth: '50%',
  },
  exifText: {
    color: '#fff',
    fontSize: 12,
  },
  previewWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImageWrapper: {
    width: '100%',
    position: 'relative',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  preview: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  aspectRatioSelector: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    zIndex: 2,
  },
  aspectRatioButton: {
    backgroundColor: '#222',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  aspectRatioButtonActive: {
    backgroundColor: '#ae52e3',
  },
  aspectRatioText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  cropGrid: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  cropGridRow: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 1,
  },
  cropGridCol: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 1, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 1,
  },
  menuButtonActive: {
    backgroundColor: '#ae52e3',
  },
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSheetBackground: {
    backgroundColor: '#111',
  },
  bottomSheetIndicator: {
    backgroundColor: '#666',
    width: 40,
  },
  bottomSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    minHeight: 60,
  },
  bottomSheetTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  assetList: {
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  thumb: {
    width: THUMB_SIZE - 3,
    height: THUMB_SIZE - 3,
    marginHorizontal: 1.5,
    marginVertical: 1.5,
  },
  selectedThumb: {
    borderWidth: 2,
    borderColor: '#ae52e3',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  errorContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FF0000',
    padding: 16,
  },
  errorText: {
    color: '#fff',
    textAlign: 'center',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 20,
  },
  loadingText: {
    color: '#fff',
    marginTop: 12,
    fontSize: 16,
  },
  noPhotosText: {
    color: '#fff',
    fontSize: 16,
  },
  bottomSheetTitleActive: {
    color: '#ae52e3',
  },
});

export default PostCreator;
