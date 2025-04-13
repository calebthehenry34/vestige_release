/**
 * Utility functions for working with hashtags
 */

/**
 * Extracts hashtags from text
 * @param text The text to extract hashtags from
 * @returns An array of hashtags (without the # symbol)
 */
export const extractHashtags = (text: string): string[] => {
  if (!text) return [];
  
  // Match hashtags (word boundary or start of string, # symbol, then word characters)
  const hashtagRegex = /(?:^|\s)(#[a-zA-Z0-9_\-\.]+)/g;
  const matches = text.match(hashtagRegex);
  
  if (!matches) return [];
  
  // Clean up the hashtags (remove # symbol and trim)
  return matches.map(tag => tag.trim().substring(1).toLowerCase());
};

/**
 * Checks if a string is a valid hashtag
 * @param tag The string to check
 * @returns True if the string is a valid hashtag
 */
export const isValidHashtag = (tag: string): boolean => {
  // Hashtags must start with # and contain only letters, numbers, underscores, hyphens, and periods
  const hashtagRegex = /^#[a-zA-Z0-9_\-\.]+$/;
  return hashtagRegex.test(tag);
};

/**
 * Formats a hashtag string (adds # if missing, removes spaces)
 * @param tag The hashtag to format
 * @returns The formatted hashtag
 */
export const formatHashtag = (tag: string): string => {
  if (!tag) return '';
  
  // Remove spaces and special characters
  const cleanTag = tag.trim().replace(/[^\w\-\.]/g, '');
  
  // Add # if missing
  return cleanTag.startsWith('#') ? cleanTag : `#${cleanTag}`;
};
