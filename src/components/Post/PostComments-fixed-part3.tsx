{/* Use both expanded state mechanisms for maximum reliability */}
            {/* Use either mechanism for determining if expanded */}
            {!(isExpandedDirect || isExpandedArray) || !item.replies || item.replies.length <= 1 ? (
              // Show "Show more replies" button if there are additional replies to show
              item.replies.length > 1 && (
                <TouchableOpacity
                  style={styles.showMoreButton}
                  onPress={() => {
                    console.log('Show/hide button pressed for comment:', commentId);
                    // Provide stronger haptic feedback to ensure user knows the button was pressed
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    
                    // Use setTimeout to ensure we're out of the current render cycle
                    setTimeout(() => {
                      toggleCommentExpansion(commentId);
                      
                      // Force update immediately after toggle
                      setForceUpdateCounter(prev => {
                        const newCount = prev + 1;
                        console.log('Force update counter set to:', newCount);
                        return newCount;
                      });
                    }, 10);
                  }}
                >
                  <Text style={styles.showMoreText}>
                    {`Show ${item.replies.length - 1} more ${item.replies.length - 1 === 1 ? 'reply' : 'replies'}`}
                  </Text>
                </TouchableOpacity>
              )
            ) : (
              // Show all additional replies when expanded
              <>
                {item.replies.slice(1).map(reply => renderComment(reply, true, commentId))}
                
                {/* Show "Show less" button when expanded */}
                <TouchableOpacity
                  style={styles.showMoreButton}
                  onPress={() => {
                    console.log('Show/hide button pressed for comment:', commentId);
                    // Provide stronger haptic feedback to ensure user knows the button was pressed
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    
                    // Use setTimeout to ensure we're out of the current render cycle
                    setTimeout(() => {
                      toggleCommentExpansion(commentId);
                      
                      // Force update immediately after toggle
                      setForceUpdateCounter(prev => {
                        const newCount = prev + 1;
                        console.log('Force update counter set to:', newCount);
                        return newCount;
                      });
                    }, 10);
                  }}
                >
                  <Text style={styles.showMoreText}>Show less</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </View>
    );
  };

  // Render likes modal
  const renderLikesModal = () => {
    return (
      <Modal
        visible={likeModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setLikeModalVisible(false)}
      >
        <SafeAreaView style={[
          styles.modalContainer,
          { backgroundColor: isDarkMode ? '#000000' : '#ffffff' }
        ]}>
          <View style={[
            styles.modalHeader,
            { borderBottomColor: isDarkMode ? '#333333' : '#e5e5e5' }
          ]}>
            <Text style={[
              styles.modalTitle,
              { color: isDarkMode ? '#ffffff' : '#000000' }
            ]}>
              Likes
            </Text>
            <TouchableOpacity 
              onPress={() => setLikeModalVisible(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={isDarkMode ? '#ffffff' : '#000000'} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            {post.likes && post.likes.length > 0 ? (
              post.likes.map((like, index) => (
                <TouchableOpacity 
                  key={`like-${like._id || index}`}
                  style={styles.likeItem}
                  onPress={() => {
                    setLikeModalVisible(false);
                    navigation.navigate('Profile', { userId: like._id });
                  }}
                >
                  <ProfileAvatar
                    username={like.username || 'Unknown'}
                    profilePicture={like.profilePicture}
                    size={40}
                    updatedAt={new Date().toISOString()}
                    rounded={true}
                  />
                  <Text style={[
                    styles.likeUsername,
                    { color: isDarkMode ? '#ffffff' : '#000000' }
                  ]}>
                    {like.username}
                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={{
                fontFamily: 'Roobert-Regular',
                fontSize: 14,
                textAlign: 'center',
                marginTop: 20,
                color: isDarkMode ? '#ffffff99' : '#00000099'
              }}>
                No likes yet
              </Text>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  // Main component render
  return (
    <View style={styles.container}>
      {/* Display loading if needed */}
      {isLoadingComments ? (
        <ActivityIndicator size="large" color="#ae52e3" style={styles.loadingIndicator} />
      ) : post.comments && post.comments.length > 0 ? (
        // List of comments
        <>
          <FlatList
            ref={flatListRef}
            data={post.comments}
            renderItem={({ item }) => renderComment(item)}
            keyExtractor={item => `comment-${item._id}`}
            contentContainerStyle={styles.commentsList}
            scrollEnabled={inScrollView} // Only allow scrolling if in ScrollView
            showsVerticalScrollIndicator={true}
          />
          {/* Force update counter invisible element */}
          <Text style={{ width: 0, height: 0, opacity: 0 }}>{forceUpdateCounter}</Text>
        </>
      ) : (
        // No comments state
        <View style={styles.noCommentsContainer}>
          <Ionicons 
            name="chatbubble-ellipses-outline" 
            size={48} 
            color={isDarkMode ? '#ffffff33' : '#00000033'} 
          />
          <Text style={[
            styles.noCommentsText,
            { color: isDarkMode ? '#ffffff99' : '#00000099' }
          ]}>
            No comments yet
          </Text>
          <Text style={[
            styles.noCommentsSubtext,
            { color: isDarkMode ? '#ffffff66' : '#00000066' }
          ]}>
            Be the first to share your thoughts
          </Text>
        </View>
      )}
          
      {/* Comment input field - fixed position at bottom */}
      {!hideInput && (
        <View style={[
          styles.commentBottom,
          { 
            backgroundColor: isDarkMode ? '#000000' : '#ffffff',
            borderTopColor: isDarkMode ? '#333333' : '#e5e5e5',
            paddingBottom: Platform.OS === 'ios' ? 20 : 10
          }
        ]}>
          {renderInputArea()}
        </View>
      )}
      
      {/* Likes modal */}
      {renderLikesModal()}
    </View>
  );
};

// IMPORTANT FIX: Make sure to export the component properly
// This should be export default PostComments (if using default exports)
// or keep it as export const PostComments (if using named exports)
export default PostComments;

// IMPORTANT: If you're keeping the named export, make sure to update import statements in files using this component:
// Change this: import PostComments from '../../components/Post/PostComments';
// To this: import { PostComments } from '../../components/Post/PostComments';
