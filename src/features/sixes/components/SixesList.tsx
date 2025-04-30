import React, { useState, useEffect, useRef } from 'react'; // Import useRef
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
  TouchableOpacity,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../../types/navigation';
import { useTheme } from '../../../context/ThemeContext';
import { Six } from '../../../types/six';
import SixTile from './SixTile';
import SixTileSkeleton from './SixTileSkeleton';
import sixesService from '../../../services/sixesService';
import { router } from 'expo-router';

interface SixesListProps {
  refreshTrigger?: number;
  onError?: (error: Error) => void;
}

const SixesList: React.FC<SixesListProps> = ({
  refreshTrigger = 0,
  onError,
}) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { themeMode } = useTheme();
  const isDark = themeMode === 'dark';

  const [sixes, setSixes] = useState<Six[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const isInitialLoad = useRef(true); // Ref to track initial load

  useEffect(() => {
    let isMounted = true;
    // console.log(`[SixesList] useEffect RUNNING. Trigger: ${refreshTrigger}`); // Removed log
    const loadSixes = async () => {
      let step = 'start';
      try {
        // Only set loading true on the very first run
        if (isInitialLoad.current) {
          step = 'set_loading_true_initial';
          setLoading(true);
        } else {
          step = 'skip_set_loading_refresh';
          console.log(
            '[SixesList] Background refresh, skipping setLoading(true)'
          );
        }
        step = 'log_fetching';
        console.log(
          `[SixesList] Fetching sixes (Trigger: ${refreshTrigger}, Initial: ${isInitialLoad.current})`
        );
        step = 'call_service';
        const fetchedSixes = await sixesService.getFeedSixes();
        step = 'log_fetched_data';
        console.log(
          `[SixesList] Fetched ${fetchedSixes.length} sixes. IDs:`,
          fetchedSixes.map((s) => s._id)
        );
        step = 'check_mounted_before_set_state';
        if (isMounted) {
          step = 'set_sixes_state';
          setSixes(fetchedSixes);
          step = 'set_error_null';
          setError(null);
        } else {
          step = 'skipped_set_state_unmounted';
          console.log('[SixesList] Component unmounted before setting state.');
        }
      } catch (err: any) {
        console.error(`Error loading sixes (at step: ${step}):`, err); // Log step
        if (isMounted) {
          step = 'set_error_state';
          setError(err);
          onError?.(err);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          // Mark initial load as complete after the first successful fetch/finally block
          if (isInitialLoad.current) {
            isInitialLoad.current = false;
          }
        }
      }
    };

    loadSixes();
    return () => {
      isMounted = false;
    };
  }, [refreshTrigger]); // Removed onError from dependency array

  const handleSixPress = (six: Six) => {
    // Get the parent navigator (MainStack) to navigate outside the TabNavigator
    const parentNav = navigation.getParent();
    if (parentNav) {
      router.push(
        `/sixes-viewer?userId=${six.user._id}&initialSixId=${six._id}`
      );
      // parentNav.navigate('SixesViewer', {
      //   userId: six.user._id, // Pass the user ID from the six object
      //   initialSixId: six._id, // Pass the ID of the six that was tapped
      // });
    } else {
      // Fallback or error handling if parent navigator isn't found
      console.error(
        'Could not find parent navigator to navigate to SixesViewer'
      );
      router.push({
        pathname: '/sixes-viewer',
        params: { userId: six.user._id, initialSixId: six._id },
      });
      // As a fallback, try the original navigation, though it might fail
      // navigation.navigate('SixesViewer', {
      //   userId: six.user._id,
      //   initialSixId: six._id,
      // });
    }
  };

  // If there are no sixes and we're not loading, don't render anything
  if (!loading && sixes.length === 0 && !error) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text
          style={[
            styles.sectionTitle,
            { color: isDark ? '#FFFFFF' : '#000000' },
          ]}
        >
          Sixes
        </Text>
        <TouchableOpacity
          onPress={() => router.push('/sixes-screen')}
          style={styles.seeAllButton}
        >
          <Text
            style={[styles.seeAllText, { color: isDark ? '#999' : '#666' }]}
          >
            See all
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          // Remove explicit height, let content and parent determine it
          contentContainerStyle={styles.scrollContent}
          scrollEnabled={false} // Disable scroll for skeleton
        >
          {/* Render a few skeletons with fixed dimensions from SixTile */}
          {[...Array(3)].map((_, index) => (
            <SixTileSkeleton
              key={`six-skeleton-${index}`}
              width={150} // Use fixed width from SixTile
              height={250} // Use fixed height from SixTile
            />
          ))}
        </ScrollView>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text
            style={[
              styles.errorText,
              { color: isDark ? '#FF6B6B' : '#D32F2F' },
            ]}
          >
            Failed to load sixes
          </Text>
          <TouchableOpacity
            onPress={() => setSixes([])}
            style={styles.retryButton}
          >
            <MaterialCommunityIcons
              name="reload"
              size={16}
              color={isDark ? '#FFFFFF' : '#000000'}
            />
            <Text
              style={[
                styles.retryText,
                { color: isDark ? '#FFFFFF' : '#000000' },
              ]}
            >
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {sixes.map((six) => (
            <SixTile
              key={six._id}
              six={six}
              onPress={() => handleSixPress(six)} // Ensure onPress calls handleSixPress with the six object
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Remove marginBottom: 16 - Let parent control vertical spacing
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 20,
    paddingBottom: 12,
    fontWeight: '600',
    fontFamily: 'Roobert-Medium',
    marginBottom: 12,
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  seeAllButton: {
    padding: 4,
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    color: '#444',
  },
  scrollContent: {
    paddingLeft: 16,
    paddingRight: 8,
  },
  // Removed loadingContainer style
  errorContainer: {
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  errorText: {
    marginBottom: 8,
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
    textAlign: 'center',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  retryText: {
    marginLeft: 4,
    fontSize: 14,
    fontFamily: 'Roobert-Regular',
  },
});

export default SixesList;
