import { Comment } from '../types/post';

/**
 * Process a flat list of comments and replies into a properly nested structure.
 * This organizes replies under their parent comments.
 * 
 * @param comments Array of comments which may include both top-level comments and replies
 * @returns Processed array with comments and their nested replies
 */
export const processComments = (comments: Comment[]): Comment[] => {
  if (!comments || comments.length === 0) {
    return [];
  }
  
  console.log('Processing comments:', { 
    count: comments.length,
    topLevelComments: comments.filter(c => !c.parentCommentId).length,
    potentialReplies: comments.filter(c => c.parentCommentId).length
  });
  
  // Create a map of comments by ID for faster lookups
  const commentMap = new Map<string, Comment>();
  
  // First pass: initialize all parent comments and build the map
  const result: Comment[] = [];
  
  // Add all regular comments to the result and map
  comments.forEach(comment => {
    if (!comment || !comment._id) return; // Skip invalid comments
    
    // Initialize an entry in our map regardless of whether it's a parent or reply
    commentMap.set(comment._id, {
      ...comment,
      replies: comment.replies || [] // Ensure replies array exists
    });
    
    // If it's not a reply (doesn't have parentCommentId), add to our result array
    if (!comment.parentCommentId) {
      result.push({
        ...comment,
        replies: comment.replies || [] // Ensure replies array exists
      });
    }
  });
  
  // Second pass: process all replies
  comments.forEach(comment => {
    if (!comment || !comment._id) return;
    
    const parentId = comment.parentCommentId;
    if (parentId) {
      console.log(`Found reply with parentId: ${parentId}, commentId: ${comment._id}`);
      
      // Skip if this comment doesn't have required fields
      if (!comment.content || !comment.user || !comment.likes || !comment.createdAt) {
        console.error('Reply missing required fields', comment);
        return;
      }
      
      // Find the parent comment
      const parentComment = commentMap.get(parentId);
      
      if (parentComment) {
        // Check if this reply is already in the parent's replies
        const alreadyExists = parentComment.replies?.some(r => r._id === comment._id) || false;
        
        if (!alreadyExists) {
          // Create a clean reply object without the parentCommentId property
          const cleanReply = {
            _id: comment._id,
            content: comment.content,
            user: comment.user,
            likes: comment.likes,
            createdAt: comment.createdAt,
            ...(comment.replies && { replies: comment.replies }),
            ...(comment.isOptimistic !== undefined && { isOptimistic: comment.isOptimistic }),
            ...(comment.emoji && { emoji: comment.emoji }),
            parentCommentId: parentId // Keep parentCommentId for reference
          };
          
          // Add reply to parent's replies array
          if (!parentComment.replies) {
            parentComment.replies = [];
          }
          parentComment.replies.push(cleanReply);
          console.log(`Added reply ${comment._id} to parent ${parentId}`);
        }
      } else {
        // Parent not found, add as a regular comment
        console.log(`Parent comment ${parentId} not found for reply ${comment._id}, adding as regular comment`);
        
        // Only add if it's not already in the result array
        if (!result.some(c => c._id === comment._id)) {
          result.push(comment);
        }
      }
    }
  });
  
  // Log the final structure
  console.log('Processed comments results:', {
    topLevelCount: result.length,
    totalRepliesCount: result.reduce((sum, comment) => sum + (comment.replies?.length || 0), 0)
  });
  
  return result;
};
