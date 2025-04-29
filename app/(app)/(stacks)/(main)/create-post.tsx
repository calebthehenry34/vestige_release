import React from 'react';
import PostCreatorContainer from '@/src/components/Post/PostCreatorContainer';

/**
 * This component serves as the Expo Router entry point for the post creation flow.
 * It renders the ImageEditorOptions screen which is the first step in creating a post.
 */
export default function CreatePostScreen() {
  // const { isMenuVisible } = usePostCreator();

  // // When loaded directly, redirect to the main app since this should be
  // // accessed through the post creator menu
  // useEffect(() => {
  //   if (!isMenuVisible) {
  //     console.log(
  //       '[CreatePostScreen] Menu not visible, redirecting to main app'
  //     );
  //     router.replace('/(app)/(stacks)/(tabs)');
  //   } else {
  //     console.log('[CreatePostScreen] Menu visible, showing post creator');
  //   }
  // }, [isMenuVisible, router]);

  // if (!isMenuVisible) {
  //   return (
  //     <View
  //       style={[
  //         styles.container,
  //         { backgroundColor: isDarkMode ? '#000' : '#fff' },
  //       ]}
  //     >
  //       <ActivityIndicator size="large" color="#ae52e4" />
  //       <Text style={[styles.text, { color: isDarkMode ? '#fff' : '#000' }]}>
  //         Loading post creator...
  //       </Text>
  //     </View>
  //   );
  // }

  return (
    <>
      {/* <Stack.Screen
        options={{
          headerShown: false,
          presentation: 'modal',
        }}
      /> */}
      <PostCreatorContainer />
    </>
  );
}
