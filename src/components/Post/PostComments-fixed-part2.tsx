// State management
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [previousComments, setPreviousComments] = useState<Comment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLikingComment, setIsLikingComment] = useState<{[key: string]: boolean}>({});
  const [showEmojiPicker, setShowEmojiPicker] = useState<{
    commentId: string;
    isReply: boolean;
    parentCommentId?: string;
  } | null>(null);
  const [likeModalVisible, setLikeModalVisible] = useState(false);
  const [expandedCommentIds, setExpandedCommentIds] = useState<string[]>([]);
  // Add a force update counter to ensure re-renders when toggling comments
  const [forceUpdateCounter, setForceUpdateCounter] = useState(0);

  // States for @mention and hashtag functionality
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [filteredUsers, setFilteredUsers] = useState<SimplifiedUser[]>([]);
  const [hashtagQuery, setHashtagQuery] = useState<string | null>(null);
  const [recentHashtags] = useState<string[]>(['trending', 'photography', 'vestige']);

  const scrollViewRef = useRef<ScrollView>(null);
  const flatListRef = useRef<FlatList>(null);
  const inScrollView = true; // Default to true to allow scrolling
  const inputRef = useRef<TextInput>(null);

  // Direct state toggle approach
  const [directExpandedState, setDirectExpandedState] = useState<{[key: string]: boolean}>({});

  // Ultra simple toggle function that uses a direct mapping instead of an array
  const toggleCommentExpansion = (commentId: string) => {
    console.log(`TOGGLE DIRECT: ${commentId}`);
    
    // Use direct object state instead of array membership checks
    const currentValue = directExpandedState[commentId] || false;
    const newValue = !currentValue;
    
    console.log(`Toggle ${commentId}: ${currentValue ? 'expanded' : 'collapsed'} -> ${newValue ? 'expanded' : 'collapsed'}`);
    
    // Set both state mechanisms for maximum reliability
    setDirectExpandedState(prev => ({
      ...prev,
      [commentId]: newValue
    }));
    
    // Also update the array-based state as a backup
    if (newValue) {
      setExpandedCommentIds(prev => [...prev, commentId]);
    } else {
      setExpandedCommentIds(prev => prev.filter(id => id !== commentId));
    }
    
    // Force update with new counter
    const newCounter = forceUpdateCounter + 1;
    console.log(`Setting force counter to ${newCounter}`);
    setForceUpdateCounter(newCounter);
    
    // Strong haptic feedback 
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  // Initialize comments as collapsed by default when comments change
  useEffect(() => {
    if (post.comments && post.comments.length > 0) {
      // Reset expanded comments - we'll keep everything collapsed by default
      console.log('Resetting expanded comments state');
      setExpandedCommentIds([]);
    }
  }, [post.comments]);
  
  // Initialize the component and immediately begin loading comments
  useEffect(() => {
    console.log('PostComments mounted with comments:', post.comments?.length || 0);
    
    // If this is an initial render and we already have comments, display them immediately
    if (isInitialRender && post.comments?.length > 0) {
      console.log('Initial render with comments, displaying immediately');
      setPreviousComments(post.comments);
      setIsLoadingComments(false);
      return;
    }
    
    // Initialize with existing comments and set loading to true
    setIsLoadingComments(true);
    setPreviousComments(post.comments || []);
    
    // Immediately fetch the latest comments
    const fetchComments = async () => {
      if (!post || !post._id) {
        setIsLoadingComments(false);
        return;
      }
      
      try {
        console.log('Fetching latest comments for post:', post._id);
        const fetchedPost = await postService.getPost(post._id);
        console.log('Fetched comments:', fetchedPost.comments?.length || 0);
        
        // Process comments to ensure replies are properly nested
        const processedComments = processComments(fetchedPost.comments || []);
        console.log('Processed fetched comments with replies:', 
          processedComments.reduce((total: number, comment: Comment) => total + (comment.replies?.length || 0), 0)
        );
        
        setPreviousComments(processedComments);
        onComment({
          ...post,
          comments: processedComments
        });
      } catch (error) {
        console.error('Error fetching comments:', error);
      } finally {
        setIsLoadingComments(false);
      }
    };

    fetchComments();
    
    console.log('Comments initialization started:', {
      commentsCount: post.comments?.length || 0,
      isInitialized: true,
      isLoading: true
    });
  }, []);

  // Update local comments state when post comments change
  useEffect(() => {
    if (post.comments) {
      console.log('Post comments updated:', {
        count: post.comments.length,
        hasReplies: post.comments.some(c => c.replies && c.replies.length > 0),
        replyCount: post.comments.reduce(
          (total: number, comment: Comment) => total + (comment.replies?.length || 0), 
          0
        )
      });
      
      // Process comments to ensure replies are properly nested
      const processedComments = processComments(post.comments);
      console.log('Processed comments with replies:', 
        processedComments.reduce((total: number, comment: Comment) => total + (comment.replies?.length || 0), 0)
      );
      
      setPreviousComments(processedComments);
      setIsLoadingComments(false);
    }
  }, [post.comments]);

  // Scroll to bottom when keyboard appears
  useEffect(() => {
    const keyboardDidShow = () => {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    };

    const showSubscription = Keyboard.addListener(
      'keyboardDidShow',
      keyboardDidShow
    );

    return () => {
      showSubscription.remove();
    };
  }, []);

  // Check for @ or # symbol in the comment
  useEffect(() => {
    if (!newComment) {
      setMentionQuery(null);
      setHashtagQuery(null);
      setFilteredUsers([]);
      return;
    }
    
    // Extract and handle @mentions
    const mentionMatch = newComment.match(/(?:^|\s)@(\w+)$/);
    if (mentionMatch && mentionMatch[1]) {
      setMentionQuery(mentionMatch[1]);
      setHashtagQuery(null);
      
      // Filter users based on the mention query
      if (post && post.likes && post.comments) {
        const uniqueUsers = new Map<string, SimplifiedUser>();
        
        // Add post likes
        post.likes.forEach((user: SimplifiedUser) => {
          if (user._id && user.username && !uniqueUsers.has(user._id)) {
            uniqueUsers.set(user._id, user);
          }
        });
        
        // Add comment authors
        post.comments.forEach((comment: Comment) => {
          if (comment.user && comment.user._id && !uniqueUsers.has(comment.user._id)) {
            uniqueUsers.set(comment.user._id, {
              _id: comment.user._id,
              username: comment.user.username,
              profilePicture: comment.user.profilePicture
            });
          }
          
          // Add reply authors
          comment.replies?.forEach((reply: Comment) => {
            if (reply.user && reply.user._id && !uniqueUsers.has(reply.user._id)) {
              uniqueUsers.set(reply.user._id, {
                _id: reply.user._id,
                username: reply.user.username,
                profilePicture: reply.user.profilePicture
              });
            }
          });
        });
        
        // Filter users by matching username
        const query = mentionMatch[1].toLowerCase();
        const filtered = Array.from(uniqueUsers.values()).filter(
          user => user.username && user.username.toLowerCase().includes(query)
        );
        
        setFilteredUsers(filtered.slice(0, 5)); // Limit to 5 suggestions
      }
    } else {
      setMentionQuery(null);
      setFilteredUsers([]);
    }
    
    // Extract and handle #hashtags
    const hashtagMatch = newComment.match(/(?:^|\s)#(\w+)$/);
    if (hashtagMatch && hashtagMatch[1]) {
      setHashtagQuery(hashtagMatch[1]);
      setMentionQuery(null);
    } else {
      setHashtagQuery(null);
    }
  }, [newComment, post]);

  const handleSubmit = async () => {
    const trimmedComment = newComment.trim();
    if (!trimmedComment || !post?._id || isSubmitting || !user?.id || !user?.username) return;

    setIsSubmitting(true);
    const savedComment = trimmedComment; // Save for retry
    setNewComment('');
    Keyboard.dismiss();

    // Maximum number of retry attempts for comment submission
    const MAX_RETRIES = 2;
    let retries = 0;
    let success = false;

    while (retries <= MAX_RETRIES && !success) {
      try {
        console.log(`Submitting comment [attempt ${retries + 1}/${MAX_RETRIES + 1}]:`, {
          postId: post._id,
          replyToId: replyTo?._id,
          contentLength: trimmedComment.length,
          isReply: !!replyTo
        });
        
        // Add the comment or reply with timeout
        const updatedPost = await Promise.race([
          postService.addComment(post._id, trimmedComment, replyTo?._id),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Comment submission timeout')), 15000)
          )
        ]) as Post & { likes: SimplifiedUser[]; comments: Comment[] };
        
        console.log('Comment submitted successfully');
        success = true;
        
        // Special handling for replies - make sure they appear under parent comments correctly
        if (replyTo?._id) {
          console.log('Processing reply to comment:', replyTo._id);
          // Find the newly added reply in the response
          const newReply = updatedPost.comments.find(c => 
            c.user?._id === user.id && 
            c.content === trimmedComment &&
            !previousComments.some(pc => pc._id === c._id)
          );
          
          if (newReply) {
            console.log('Found new reply comment:', newReply._id);
            // Create a modified comments array where replies are properly nested
            const modifiedComments = updatedPost.comments.map(c => {
              // If this is the parent comment that was replied to
              if (c._id === replyTo._id) {
                return {
                  ...c,
                  replies: [...(c.replies || []), {
                    ...newReply,
                    parentCommentId: replyTo._id
                  }]
                };
              }
              // Skip the loose reply comment that should be nested
              if (newReply && c._id === newReply._id) {
                return null;
              }
              return c;
            }).filter(Boolean) as Comment[];
            
            // Update with our modified comments structure
            onComment({
              ...updatedPost,
              comments: modifiedComments
            });
          } else {
            onComment(updatedPost);
          }
        } else {
          // For regular comments (not replies), just pass the updated post
          onComment(updatedPost);
        }

        // Try to send notifications for comments, but handle errors gracefully
        try {
          // Send notification for reply
          if (replyTo?.user?._id && replyTo.user._id !== user.id) {
            console.log('Sending reply notification to:', replyTo.user._id);
            await postService.sendNotification({
              type: 'comment_reply',
              commentId: replyTo._id,
              userId: replyTo.user._id  // Using userId as expected by the API
            });
          }
          // Send notification for comment to post owner
          else if (!replyTo && post.user?._id && post.user._id !== user.id) {
            // Make sure there are comments before trying to access the last one
            const lastComment = updatedPost.comments && updatedPost.comments.length > 0 
              ? updatedPost.comments[updatedPost.comments.length - 1] 
              : null;
              
            if (lastComment && lastComment._id) {
              console.log('Sending comment notification to post owner:', post.user._id);
              await postService.sendNotification({
                type: 'new_comment',
                commentId: lastComment._id,
                userId: post.user._id  // Using userId as expected by the API
              });
            }
          }
        } catch (notificationError: any) {
          // Just log notification errors but don't block the comment from being posted
          console.log('Notification failed but comment was posted:', notificationError.message || 'Unknown error');
        }

        setReplyTo(null);

        // Scroll to bottom after a short delay to ensure the keyboard is dismissed
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, Platform.OS === 'ios' ? 300 : 150);
        
        break; // Exit the retry loop on success
      } catch (error: any) {
        console.error(`Error submitting comment [attempt ${retries + 1}/${MAX_RETRIES + 1}]:`, {
          error: error.message,
          code: error.code,
          status: error.response?.status,
          responseData: error.response?.data
        });
        
        // If this is the last retry, show error and restore comment
        if (retries === MAX_RETRIES) {
          Alert.alert(
            'Comment Error', 
            'Your comment couldn\'t be posted. Would you like to try again?',
            [
              {
                text: 'Cancel',
                style: 'cancel'
              },
              {
                text: 'Try Again',
                onPress: () => {
                  setNewComment(savedComment);
                  setIsSubmitting(false);
                }
              }
            ]
          );
        } else {
          // Wait before retry with exponential backoff
          const delay = 1000 * Math.pow(2, retries);
          console.log(`Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          retries++;
        }
      }
    }
    
    setIsSubmitting(false);
  };

  const handleReport = async (commentId: string) => {
    try {
      await postService.reportComment(post._id, commentId);
      Alert.alert('Success', 'Comment reported successfully');
    } catch (error) {
      console.error('Error reporting comment:', error);
      Alert.alert('Error', 'Failed to report comment. Please try again.');
    }
  };

  const handleLikeComment = async (
    commentId: string, 
    isReply: boolean = false, 
    parentCommentId: string | null = null, 
    emoji?: string
  ): Promise<void> => {
    const likeKey = isReply ? `${parentCommentId}-${commentId}` : commentId;
    if (isLikingComment[likeKey] || !user?.id) return;
    
    try {
      setIsLikingComment(prev => ({ ...prev, [likeKey]: true }));

      const updatedComments = previousComments.map(comment => {
        if (isReply && comment._id === parentCommentId) {
          return {
            ...comment,
            replies: comment.replies?.map(reply => {
              if (reply._id === commentId) {
                const currentLikes = reply.likes || [];
                const isLiked = currentLikes.some(like => like._id === user.id);
                return {
                  ...reply,
                  likes: isLiked
                    ? currentLikes.filter(like => like._id !== user.id)
                    : [...currentLikes, { 
                        _id: user.id,
                        username: user.username,
                        profilePicture: user.profilePicture
                      } as SimplifiedUser],
                  emoji: emoji || '❤️'
                };
              }
              return reply;
            })
          };
        } else if (!isReply && comment._id === commentId) {
          const currentLikes = comment.likes || [];
          const isLiked = currentLikes.some(like => like._id === user.id);
          return {
            ...comment,
            likes: isLiked
              ? currentLikes.filter(like => like._id !== user.id)
              : [...currentLikes, { 
                  _id: user.id,
                  username: user.username,
                  profilePicture: user.profilePicture
                } as SimplifiedUser],
            emoji: emoji || '❤️'
          };
        }
        return comment;
      });

      onComment({
        ...post,
        comments: updatedComments
      });

      // Send notification to comment owner
      const comment = isReply 
        ? previousComments.find(c => c._id === parentCommentId)?.replies?.find(r => r._id === commentId)
        : previousComments.find(c => c._id === commentId);

      if (comment?.user?._id && user && comment.user._id !== user.id) {
        try {
          await postService.sendNotification({
            type: 'comment_reaction',
            commentId: commentId,
            userId: comment.user._id
          });
        } catch (error) {
          console.log('Failed to send like notification, but like was registered:', error);
        }
      }
    } catch (error) {
      console.error('Error liking comment:', error);
      Alert.alert('Error', 'Failed to like comment. Please try again.');
    } finally {
      setIsLikingComment(prev => ({ ...prev, [likeKey]: false }));
    }
  };

  const handleEmojiSelect = async (emoji: string) => {
    if (!showEmojiPicker || !user?.id) return;
    
    const { commentId, isReply, parentCommentId } = showEmojiPicker;
    await handleLikeComment(commentId, isReply, parentCommentId || null, emoji);
    setShowEmojiPicker(null);
  };

  const handleReply = (comment: Comment) => {
    if (!comment?.user?._id || !comment?.user?.username || !user?.id) return;
    
    console.log('PostComments: Handling reply to', comment.user.username, 
      comment.parentCommentId ? '(nested reply)' : '(top-level comment)');
    
    // Provide immediate haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // Call the parent's onReply if provided, otherwise handle internally
    if (onReply) {
      // Make sure we force an update by creating a new object
      onReply({...comment});
    } else {
      // Update the reply context without clearing the comment text
      setReplyTo({...comment});
      
      // Ensure the parent comment is expanded if replying to a nested reply
      if (comment.parentCommentId) {
        console.log('Expanding parent comment for nested reply:', comment.parentCommentId);
        setExpandedCommentIds(prevIds => {
          if (!prevIds.includes(comment.parentCommentId as string)) {
            return [...prevIds, comment.parentCommentId as string];
          }
          return prevIds;
        });
      }
      
      // Focus the input field with minimal delay
      setTimeout(() => {
        inputRef.current?.focus();
      }, 10);
    }
  };

  // Insert mention into comment
  const handleMentionSelect = (username: string) => {
    if (!mentionQuery) return;
    
    const regex = new RegExp(`@${mentionQuery}$`);
    const updatedComment = newComment.replace(regex, `@${username} `);
    setNewComment(updatedComment);
    setMentionQuery(null);
    setFilteredUsers([]);
    
    // Focus the input after selection
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  // Insert hashtag into comment
  const handleHashtagSelect = (hashtag: string) => {
    if (!hashtagQuery) return;
    
    const regex = new RegExp(`#${hashtagQuery}$`);
    const updatedComment = newComment.replace(regex, `#${hashtag} `);
    setNewComment(updatedComment);
    setHashtagQuery(null);
    
    // Focus the input after selection
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const handleDeleteComment = async (commentId: string, isReply: boolean = false, parentCommentId?: string) => {
    try {
      console.log('Deleting comment:', { commentId, isReply, parentCommentId });
      
      // If this is a parent comment, add a confirmation dialog since it will delete all replies too
      const commentWithReplies = post.comments?.find(c => c._id === commentId);
      if (!isReply && commentWithReplies?.replies && commentWithReplies.replies.length > 0) {
        Alert.alert(
          'Delete Comment',
          'This will also delete all replies. Are you sure?',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Delete', 
              style: 'destructive',
              onPress: async () => {
                const updatedPost = await postService.deleteComment(post._id, commentId);
                onComment(updatedPost);
              }
            }
          ]
        );
      } else {
        // For replies or comments without replies, delete directly
        const updatedPost = await postService.deleteComment(post._id, commentId);
        onComment(updatedPost);
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      Alert.alert('Error', 'Failed to delete comment');
    }
  };

  // Handle mention and hashtag presses
  const handleMentionPress = (username: string) => {
    navigation.navigate('Profile', { username });
  };

  // IMPORTANT FIX: For the HashtagFeed navigation issue, make sure 'HashtagFeed' route is defined
  // in your MainStackParamList. If you can't modify navigation types, use navigate as any
  const handleHashtagPress = (tag: string) => {
    // Change this from:
    // navigation.navigate('HashtagFeed', { hashtag: tag });
    
    // To this temporary fix for type safety:
    (navigation.navigate as any)('HashtagFeed', { hashtag: tag });
  };

  // Render hashtag suggestions
  const renderHashtagSuggestions = () => {
    if (!hashtagQuery) return null;
    
    // Filter hashtags based on query
    const filteredTags = recentHashtags.filter(
      tag => tag.toLowerCase().includes(hashtagQuery.toLowerCase())
    );
    
    if (filteredTags.length === 0) return null;
    
    return (
      <View style={styles.suggestionsContainer}>
        <FlatList
          data={filteredTags}
          keyExtractor={(item, index) => `hashtag-${item}-${index}`}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.suggestionItem}
              onPress={() => handleHashtagSelect(item)}
            >
              <View style={styles.hashtagIconContainer}>
                <Text style={styles.hashtagIcon}>#</Text>
              </View>
              <Text style={[
                styles.suggestionText,
                { color: isDarkMode ? '#ffffff' : '#000000' }
              ]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
          style={{ maxHeight: 200 }}
        />
      </View>
    );
  };

  // Render mention suggestions
  const renderMentionSuggestions = () => {
    if (!mentionQuery || filteredUsers.length === 0) return null;
    
    return (
      <View style={styles.suggestionsContainer}>
        <FlatList
          data={filteredUsers}
          keyExtractor={(item, index) => `mention-${item._id || item.username || index}`}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.suggestionItem}
              onPress={() => handleMentionSelect(item.username || '')}
            >
              <ProfileAvatar
                username={item.username || 'unknown'}
                profilePicture={item.profilePicture}
                size={32}
                rounded
                updatedAt={new Date().toISOString()}
              />
              <Text style={[
                styles.suggestionText,
                { color: isDarkMode ? '#ffffff' : '#000000' }
              ]}>
                {item.username}
              </Text>
            </TouchableOpacity>
          )}
          style={{ maxHeight: 200 }}
        />
      </View>
    );
  };

  // Render comment input area
  const renderInputArea = () => {
    return (
      <View style={styles.inputContainer}>
        {replyTo && replyTo.user && (
          <View style={styles.replyToContainer}>
            <View style={styles.replyInfo}>
              <Ionicons 
                name="return-down-back-outline" 
                size={14} 
                color={isDarkMode ? '#ffffff99' : '#00000099'} 
                style={{ marginRight: 4 }}
              />
              <Text style={[
                styles.replyText,
                { color: isDarkMode ? '#ffffff99' : '#00000099' }
              ]}>
                Replying to{' '}
                <Text style={{ color: '#ae52e3', fontWeight: '600' }}>
                  @{replyTo.user.username || 'unknown'}
                </Text>
              </Text>
            </View>
            <TouchableOpacity 
              onPress={() => setReplyTo(null)}
              style={styles.cancelReplyButton}
            >
              <Ionicons
                name="close"
                size={18}
                color={isDarkMode ? '#ffffff99' : '#00000099'}
              />
            </TouchableOpacity>
          </View>
        )}
        
        {/* Mention or hashtag suggestions */}
        {mentionQuery && renderMentionSuggestions()}
        {hashtagQuery && renderHashtagSuggestions()}
        
        <View style={styles.inputWrapper}>
          {/* Emoji button - opens native keyboard emoji selector */}
          <TouchableOpacity
            onPress={() => {
              inputRef.current?.focus();
              // This helps show the emoji keyboard on iOS
              if (Platform.OS === 'ios') {
                setTimeout(() => {
                  Keyboard.dismiss();
                  setTimeout(() => {
                    inputRef.current?.focus();
                  }, 100);
                }, 100);
              }
            }}
            style={styles.emojiButton}
          >
            <Ionicons 
              name="happy-outline" 
              size={24} 
              color={isDarkMode ? '#ffffff99' : '#00000099'} 
            />
          </TouchableOpacity>
          
          <TextInput
            ref={inputRef}
            value={newComment}
            onChangeText={setNewComment}
            placeholder={replyTo ? `Reply to @${replyTo.user?.username || 'user'}...` : "Add a comment..."}
            placeholderTextColor={isDarkMode ? '#ffffff66' : '#00000066'}
            style={[
              styles.input,
              {
                color: isDarkMode ? '#ffffff' : '#000000',
                backgroundColor: isDarkMode ? '#1a1a1a' : '#f3f4f6'
              }
            ]}
            multiline={true}
            maxLength={1000}
            returnKeyType="default"
          />
          
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isSubmitting || !newComment.trim()}
            style={[
              styles.submitButton,
              (!newComment.trim() || isSubmitting) && styles.disabledButton
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="send" size={20} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Main render function for a comment
  const renderComment = (item: Comment, isReply = false, parentCommentId?: string) => {
    // Generate a unique key for mapping
    const commentId = item._id;
    
    // Use both expanded state mechanisms for maximum reliability
    const isExpandedDirect = directExpandedState[commentId] || false;
    const isExpandedArray = expandedCommentIds.includes(commentId);
    console.log(`Expansion state for ${commentId}: direct=${isExpandedDirect}, array=${isExpandedArray}`);
    
    // Either mechanism should allow showing replies
    const showReplies = isExpandedDirect || isExpandedArray;
    
    return (
      <View 
        key={`comment-${commentId}`} 
        style={[
          styles.commentContainer,
          isReply && styles.replyContainer
        ]}
      >
        <SwipeableComment
          comment={item}
          isReply={isReply}
          parentCommentId={parentCommentId}
          onReply={handleReply}
          onReport={handleReport}
          onDelete={handleDeleteComment}
          onLike={handleLikeComment}
          currentUserId={user?.id}
          postOwnerId={post.user?._id}
          isDarkMode={isDarkMode}
        />

        {/* Show nested replies */}
        {!isReply && item.replies && item.replies.length > 0 && (
          <View style={styles.repliesContainer}>
            {/* Show first reply always */}
            {item.replies.length > 0 && item.replies[0] && renderComment(item.replies[0], true, commentId)}
            
            {/* Use both expanded state mechanisms for maximum reliability */
