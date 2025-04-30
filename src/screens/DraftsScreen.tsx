import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Animated,
} from 'react-native';
import DraftSkeletonLoader from '../components/Post/DraftSkeletonLoader';
import { Swipeable } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { MainStackScreenProps } from '../types/navigation';
import { DraftPreview, Draft } from '../types/draft';
import draftService from '../services/draftService';
import { useRoute } from '@react-navigation/native';
import { router } from 'expo-router/build/exports';

const DraftsScreen: React.FC = () => {
  const navigation =
    useNavigation<MainStackScreenProps<'Drafts'>['navigation']>();
  const route = useRoute<MainStackScreenProps<'Drafts'>['route']>();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';
  const [drafts, setDrafts] = useState<DraftPreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDrafts = useCallback(async () => {
    try {
      const loadedDrafts = await draftService.getDrafts();
      setDrafts(loadedDrafts);
    } catch (error) {
      console.error('[DraftsScreen] Failed to load drafts:', error);
      Alert.alert('Error', 'Failed to load drafts');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  // Handle new draft from route params
  useEffect(() => {
    const newDraft = route.params?.newDraft;
    if (newDraft) {
      const saveDraft = async () => {
        try {
          const draft: Draft = {
            id: Date.now().toString(), // Generate temporary ID
            images: [newDraft.image],
            caption: newDraft.caption,
            location: newDraft.location,
            createdAt: newDraft.timestamp,
            updatedAt: newDraft.timestamp,
          };
          await draftService.createDraft(draft);
          // Reload drafts to show the new one
          loadDrafts();
          // Clear the route params
          navigation.setParams({ newDraft: undefined });
        } catch (error) {
          console.error('[DraftsScreen] Failed to save new draft:', error);
          Alert.alert('Error', 'Failed to save draft');
        }
      };
      saveDraft();
    }
  }, [route.params?.newDraft, loadDrafts, navigation]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadDrafts();
  }, [loadDrafts]);

  const handleEditDraft = useCallback(
    async (draftId: string) => {
      try {
        const draft = await draftService.getDraft(draftId);
        if (!draft) {
          throw new Error('Draft not found');
        }

        router.push({
          pathname: '/post-review',
          params: {
              images: draft.images.map((image) => ({
                ...image,
                adjustments: image.adjustments || {
                  brightness: 0,
                  contrast: 0,
                  saturation: 0,
                  temperature: 0,
                  fade: 0,
                  highlights: 0,
                  shadows: 0,
                  vignette: 0,
                },
                filter: image.filter || 'normal',
              })),
              caption: draft.caption,
              location: draft.location,
              draftId,
          },
        }); 

        // Navigate to PostReview with all draft data
        // navigation.navigate('PostReview', {
        //   images: draft.images.map((image) => ({
        //     ...image,
        //     adjustments: image.adjustments || {
        //       brightness: 0,
        //       contrast: 0,
        //       saturation: 0,
        //       temperature: 0,
        //       fade: 0,
        //       highlights: 0,
        //       shadows: 0,
        //       vignette: 0,
        //     },
        //     filter: image.filter || 'normal',
        //   })),
        //   caption: draft.caption,
        //   location: draft.location,
        //   draftId,
        // });
      } catch (error) {
        console.error('[DraftsScreen] Failed to edit draft:', error);
        Alert.alert('Error', 'Failed to load draft');
      }
    },
    [navigation]
  );

  const handleDeleteDraft = useCallback((draft: DraftPreview) => {
    Alert.alert('Delete Draft', 'Are you sure you want to delete this draft?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await draftService.deleteDraft(draft.id);
            setDrafts((prevDrafts) =>
              prevDrafts.filter((d) => d.id !== draft.id)
            );
          } catch (error) {
            console.error('[DraftsScreen] Failed to delete draft:', error);
            Alert.alert('Error', 'Failed to delete draft');
          }
        },
      },
    ]);
  }, []);

  // Keep track of open swipeable items to close them when another one is opened
  const swipeableRefs = useRef<Map<string, Swipeable>>(new Map());

  const renderRightActions = (
    progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
    draft: DraftPreview
  ) => {
    // Create smoother animations with multiple interpolations
    const trans = dragX.interpolate({
      inputRange: [-80, 0],
      outputRange: [0, 80],
      extrapolate: 'clamp',
    });

    // Add scale animation for better feedback
    const scale = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0.9, 1],
      extrapolate: 'clamp',
    });

    // Add opacity animation for smoother appearance
    const opacity = progress.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0, 0.6, 1],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View
        style={[
          styles.deleteActionContainer,
          {
            transform: [{ translateX: trans }, { scale: scale }],
            opacity: opacity,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.deleteAction}
          onPress={() => handleDeleteDraft(draft)}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={24}
            color="#FFFFFF"
          />
          <Text style={styles.actionText}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderDraftItem = useCallback(
    ({ item: draft }: { item: DraftPreview }) => {
      const date = new Date(draft.updatedAt);
      const formattedDate = date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });

      return (
        <Swipeable
          ref={(ref) => {
            if (ref) {
              swipeableRefs.current.set(draft.id, ref);
            } else {
              swipeableRefs.current.delete(draft.id);
            }
          }}
          renderRightActions={(progress, dragX) =>
            renderRightActions(progress, dragX, draft)
          }
          onSwipeableOpen={() => {
            // Close other open swipeables
            swipeableRefs.current.forEach((ref, id) => {
              if (id !== draft.id) {
                ref.close();
              }
            });
          }}
          friction={2} // Add some resistance for better feel
          overshootRight={false} // Prevent overshooting to the right
          rightThreshold={30} // Make it easier to trigger
          containerStyle={styles.swipeableContainer} // Added container style
        >
          <TouchableOpacity
            style={[
              styles.draftItem,
              isDark ? styles.draftItemDark : styles.draftItemLight,
            ]}
            onPress={() => handleEditDraft(draft.id)}
            activeOpacity={0.7}
          >
            <Image
              source={{ uri: draft.thumbnailUri }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
            <View style={styles.draftInfo}>
              <Text
                style={[
                  styles.draftTitle,
                  { color: isDark ? '#FFFFFF' : '#000000' },
                ]}
              >
                {draft.caption?.slice(0, 50) || 'Untitled Draft'}
                {(draft.caption?.length || 0) > 50 ? '...' : ''}
              </Text>
              <Text style={styles.draftMeta}>
                {draft.imageCount} {draft.imageCount === 1 ? 'photo' : 'photos'}{' '}
                • {formattedDate}
              </Text>
              {draft.location && (
                <Text style={styles.draftLocation}>
                  <MaterialCommunityIcons name="map-marker" size={14} />
                  {' ' + draft.location}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </Swipeable>
      );
    },
    [handleEditDraft, handleDeleteDraft, isDark]
  );

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <DraftSkeletonLoader count={5} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
      ]}
    >
      <View
        style={[
          styles.header,
          { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
        ]}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
          style={styles.backButton}
        >
          <MaterialCommunityIcons
            name="chevron-left"
            size={28}
            color={isDark ? '#FFFFFF' : '#000000'}
          />
        </TouchableOpacity>
        <Text
          style={[
            styles.headerTitle,
            { color: isDark ? '#FFFFFF' : '#000000' },
          ]}
        >
          Drafts
        </Text>
      </View>
      <FlatList
        data={drafts}
        renderItem={renderDraftItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={isDark ? '#FFFFFF' : '#000000'}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons
              name="file-outline"
              size={40}
              color={isDark ? '#666666' : '#999999'}
            />
            <Text
              style={[
                styles.emptyText,
                { color: isDark ? '#FFFFFF' : '#000000' },
              ]}
            >
              No drafts yet
            </Text>
            <Text style={styles.emptySubtext}>
              Your saved drafts will appear here
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  swipeableContainer: {
    overflow: 'hidden', // Ensure content doesn't spill out
    borderRadius: 12,
    marginBottom: 16, // Move margin from draftItem to container
  },
  deleteActionContainer: {
    width: 80, // Narrower for better appearance
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteAction: {
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%', // Match exact height
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  actionText: {
    color: '#FFFFFF',
    fontFamily: 'Roobert-Medium',
    fontSize: 12,
    marginTop: 4,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2C2C2E',
  },
  backButton: {
    marginRight: 8,
  },
  headerTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 20,
    fontWeight: '600',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  draftItem: {
    flexDirection: 'row',
    padding: 16,
    marginBottom: 0, // Moved margin to swipeableContainer
    alignItems: 'center',
    minHeight: 112, // Ensure minimum height (for consistency with thumbnail + padding)
  },
  draftItemDark: {
    backgroundColor: '#1A1A1A',
  },
  draftItemLight: {
    backgroundColor: '#F5F5F5',
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#111111',
  },
  draftInfo: {
    flex: 1,
    marginLeft: 12,
  },
  draftTitle: {
    fontFamily: 'Roobert-Medium',
    fontSize: 16,
    marginBottom: 8,
    lineHeight: 22,
  },
  draftMeta: {
    fontFamily: 'Roobert-Regular',
    color: '#999999',
    fontSize: 14,
    marginBottom: 6,
    lineHeight: 20,
  },
  draftLocation: {
    fontFamily: 'Roobert-Regular',
    color: '#999999',
    fontSize: 14,
    lineHeight: 20,
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#999999',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default DraftsScreen;
