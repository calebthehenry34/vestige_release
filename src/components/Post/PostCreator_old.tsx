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
import { ErrorBoundary } from 'react-error-boundary';
import {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
  interpolate,
} from 'react-native-reanimated';
import postService from '../../services/postService';
import type { Post } from '../../types/post';
import type { Asset, AssetRef } from 'expo-media-library';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

type RootStackParamList = {
  PostEdit: {
    imageUri: string;
    aspectRatio: number;
    metadata: {
      width: number;
      height: number;
      creationTime: number;
    };
  };
};

interface PostCreatorProps {
  isVisible: boolean;
  onClose: () => void;
  onPostCreated?: (post: Post) => void;
}

interface GetAssetsResult {
  assets: MediaLibrary.Asset[];
  endCursor: string | null;
  hasNextPage: boolean;
  totalCount: number;
}

interface AssetInfo extends MediaLibrary.Asset {
  localUri?: string;
  uri: string;
}

interface NextButtonProps {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: object;
}

export const NextButton: React.FC<NextButtonProps> = ({
  onPress,
  loading = false,
  disabled = false,
  style,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.button, style]}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color="#fff" size="small" />
      ) : (
        <Text style={styles.text}>Next</Text>
      )}
    </TouchableOpacity>
  );
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const THUMB_SIZE = SCREEN_WIDTH / 4;

const ASPECT_RATIOS = {
  PORTRAIT: 4 / 5,
  LANDSCAPE: 16 / 9,
  WIDE: 9 / 16,
} as const;

type AspectRatio = keyof typeof ASPECT_RATIOS;

const MAX_CACHED_URIS = 20;
const INITIAL_LOAD_COUNT = 30;
const LOAD_MORE_COUNT = 50;

const cleanupURIs = (
  uris: Record<string, string>,
  visibleIds: Set<string>,
  selectedId: string | null
): Record<string, string> => {
  const entries = Object.entries(uris);
  if (entries.length <= MAX_CACHED_URIS) return uris;

  const keptUris = entries.filter(
    ([id]) => visibleIds.has(id) || id === selectedId
  );

  const sliceEnd = Math.min(MAX_CACHED_URIS, keptUris.length);
  const keptEntries = keptUris.slice(-sliceEnd);

  return Object.fromEntries(keptEntries);
};

const PostCreatorContent: React.FC<PostCreatorProps> = ({
  isVisible,
  onClose,
  onPostCreated,
}) => {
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
  const [previewLoading, setPreviewLoading] = useState(false);
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['25%', SCREEN_HEIGHT - 100], []);
  const abortControllerRef = useRef<AbortController>();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();

  const safeAreaHeight = Math.max(insets.top - 10, 0); // Reduce safe area height by 10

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
      const cameraRoll = albums.find(
        (album) =>
          album.title === 'Camera Roll' ||
          album.title === 'All Photos' ||
          album.title === 'Recent' ||
          album.title === 'Recents'
      );
      return cameraRoll;
    } catch (err) {
      console.error('Error getting camera roll album:', err);
      return null;
    }
  }, []);

  const requestPermissions = useCallback(async () => {
    try {
      console.log('Requesting MediaLibrary permissions...');
      const { status, canAskAgain } =
        await MediaLibrary.requestPermissionsAsync();
      console.log('Permission status:', status, 'Can ask again:', canAskAgain);

      if (status !== 'granted' && canAskAgain) {
        console.log('Permission not granted, requesting again...');
        const { status: newStatus } =
          await MediaLibrary.requestPermissionsAsync();
        console.log('New permission status:', newStatus);
        const isGranted = newStatus === 'granted';
        setHasPermission(isGranted);
        return isGranted;
      }

      const isGranted = status === 'granted';
      setHasPermission(isGranted);
      return isGranted;
    } catch (err) {
      console.error('Error requesting permissions:', err);
      return false;
    }
  }, []);

  const loadAssetInfo = useCallback(
    async (asset: MediaLibrary.Asset) => {
      if (assetUris[asset.id]) return;

      try {
        setAssetUris((prev) => ({
          ...prev,
          [asset.id]: asset.uri,
        }));
      } catch (err) {
        console.error('Error getting asset info:', err);
      }
    },
    [assetUris]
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
        const after: string | null = endCursor || null;
        const albumId: string | null = cameraRoll?.id || null;

        console.log('Getting assets with params:', {
          first: loadMore ? LOAD_MORE_COUNT : INITIAL_LOAD_COUNT,
          mediaType: MediaLibrary.MediaType.photo,
          sortBy: [MediaLibrary.SortBy.creationTime],
        });

        const result = (await MediaLibrary.getAssetsAsync({
          first: loadMore ? LOAD_MORE_COUNT : INITIAL_LOAD_COUNT,
          mediaType: MediaLibrary.MediaType.photo,
          sortBy: [MediaLibrary.SortBy.creationTime],
        })) as GetAssetsResult;

        console.log('Got assets result:', {
          totalCount: result.totalCount,
          assetsLength: result.assets.length,
          firstAssetUri: result.assets[0]?.uri,
        });

        if (abortControllerRef.current?.signal.aborted) return;

        const imageAssets = result.assets;

        if (loadMore) {
          setAssets((prev) => [...prev, ...imageAssets]);
        } else {
          setAssets(imageAssets);
          if (imageAssets.length > 0) {
            setSelectedAsset(imageAssets[0]);
          }
        }

        setEndCursor(result.endCursor);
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
      endCursor,
      getCameraRollAlbum,
    ]
  );

  const initializedRef = useRef(false);

  useEffect(() => {
    const init = async () => {
      if (initializedRef.current) return;
      initializedRef.current = true;

      try {
        const granted = await requestPermissions();
        if (granted && isVisible) {
          await loadAssets();
        }
      } catch (error) {
        console.error('Error initializing:', error);
      }
    };

    if (isVisible) {
      init();
    }
  }, [isVisible]);

  const handleAssetPress = useCallback(
    (asset: MediaLibrary.Asset) => {
      setSelectedAsset(asset);
      if (!assetUris[asset.id]) {
        loadAssetInfo(asset);
      }
      bottomSheetRef.current?.snapToIndex(0);
    },
    [assetUris, loadAssetInfo]
  );

  const handleNext = useCallback(() => {
    if (!selectedAsset) return;

    try {
      setLoading(true);

      const imageUri = assetUris[selectedAsset.id] || selectedAsset.uri;
      if (!imageUri) {
        throw new Error('Failed to get image URI');
      }

      router.push({
        pathName: '/post-edit',
        params: {
          imageUri,
          aspectRatio: ASPECT_RATIOS[aspectRatio],
          metadata: {
            width: selectedAsset.width,
            height: selectedAsset.height,
            creationTime: selectedAsset.creationTime,
          },
        },
      });
      // Navigate to next screen with selected image data
      // navigation.navigate('PostEdit', {
      //   imageUri,
      //   aspectRatio: ASPECT_RATIOS[aspectRatio],
      //   metadata: {
      //     width: selectedAsset.width,
      //     height: selectedAsset.height,
      //     creationTime: selectedAsset.creationTime,
      //   }
      // });

      // Close the modal after navigation
      onClose();
    } catch (error) {
      console.error('Error proceeding to next step:', error);
      setError('Failed to proceed to next step');
    } finally {
      setLoading(false);
    }
  }, [selectedAsset, assetUris, aspectRatio, navigation, onClose]);

  const handleViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: any[] }) => {
      viewableItems.forEach(({ item: asset }) => {
        if (!assetUris[asset.id]) {
          loadAssetInfo(asset);
        }
      });
    },
    [assetUris, loadAssetInfo]
  );

  const viewabilityConfig = useMemo(
    () => ({
      itemVisiblePercentThreshold: 10,
      minimumViewTime: 200,
      waitForInteraction: false,
    }),
    []
  );

  const renderAsset = useMemo(
    () =>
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
                if (!assetUris[item.id]) {
                  loadAssetInfo(item);
                }
              }}
            />
          </TouchableOpacity>
        );
      },
    [selectedAsset?.id, assetUris, handleAssetPress, loadAssetInfo]
  );

  const handleEndReached = useCallback(() => {
    if (!loadingMore && hasNextPage) {
      loadAssets(true);
    }
  }, [loadingMore, hasNextPage, loadAssets]);

  const renderFooter = useMemo(() => {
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
      onRequestClose={onClose}
      statusBarTranslucent
      presentationStyle="fullScreen"
    >
      <SafeAreaView
        style={[
          styles.container,
          { marginTop: -70 }, // Adjust this value to reduce safe area height
        ]}
        edges={['top']}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={onClose} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create</Text>
          </View>

          <TouchableOpacity onPress={handleNext} style={styles.nextButton}>
            <Text style={styles.nextButtonText}>Next</Text>
          </TouchableOpacity>
        </View>

        <GestureHandlerRootView style={{ flex: 1 }}>
          <View style={styles.previewContainer}>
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

            {loading && !selectedAsset ? (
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
                    onLoadStart={() => setPreviewLoading(true)}
                    onLoadEnd={() => setPreviewLoading(false)}
                    onError={() => {
                      setPreviewLoading(false);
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
                  {(previewLoading || !assetUris[selectedAsset.id]) && (
                    <View style={styles.previewOverlay}>
                      <ActivityIndicator color="#fff" size="small" />
                    </View>
                  )}
                </View>
              </View>
            ) : null}
          </View>
          <View style={styles.actionMenu}>
            <View style={styles.menuLeft}>
              <TouchableOpacity style={styles.menuButton}>
                <Ionicons name="images-outline" size={20} color="#fff" />
                <Text style={styles.menuButtonText}>Multiple</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.menuButton,
                  isCropping && styles.menuButtonActive,
                ]}
                onPress={() => setIsCropping(!isCropping)}
              >
                <Ionicons name="crop-outline" size={20} color="#fff" />
                <Text style={styles.menuButtonText}>Crop</Text>
              </TouchableOpacity>
            </View>
            {selectedAsset && assetUris[selectedAsset.id] && (
              <View style={styles.exifInfo}>
                <Text style={styles.exifText} numberOfLines={1}>
                  Loading location...
                </Text>
              </View>
            )}
          </View>

          <BottomSheet
            ref={bottomSheetRef}
            snapPoints={snapPoints}
            enablePanDownToClose={false}
            backgroundStyle={styles.bottomSheetBackground}
            handleIndicatorStyle={styles.bottomSheetIndicator}
            index={1}
            enableContentPanningGesture={true}
            enableHandlePanningGesture={true}
            animateOnMount={true}
            keyboardBehavior="interactive"
            android_keyboardInputMode="adjustResize"
            style={styles.bottomSheet}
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
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => handleAssetPress(item)}
                    style={[
                      styles.thumb,
                      selectedAsset?.id === item.id && styles.selectedThumb,
                    ]}
                  >
                    <Image
                      source={{ uri: assetUris[item.id] || item.uri }}
                      style={styles.thumbImage}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                )}
                keyExtractor={(item) => item.id}
                numColumns={3}
                contentContainerStyle={[
                  styles.assetList,
                  { paddingBottom: 100 },
                ]}
                style={{ flex: 1 }}
                onEndReached={() => {
                  if (!loadingMore && hasNextPage) {
                    loadAssets(true);
                  }
                }}
                onEndReachedThreshold={0.5}
                ListFooterComponent={
                  loadingMore ? (
                    <View style={styles.footerLoader}>
                      <ActivityIndicator color="#fff" />
                    </View>
                  ) : null
                }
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
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
        </GestureHandlerRootView>
      </SafeAreaView>
    </Modal>
  );
};

const PostCreator: React.FC<PostCreatorProps> = (props) => {
  return (
    <ErrorBoundary
      fallback={
        <Text style={styles.errorText}>
          We're having trouble loading your camera roll.
        </Text>
      }
    >
      <PostCreatorContent {...props} />
    </ErrorBoundary>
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
    minWidth: 80,
    alignItems: 'center',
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
  menuButtonActive: {
    backgroundColor: '#ae52e3',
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
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSheet: {
    flex: 1,
    backgroundColor: '#111',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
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
    flexGrow: 1,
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
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#ae52e3',
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 20,
    right: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  text: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PostCreator;
