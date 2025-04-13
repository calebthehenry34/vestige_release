export interface SocialMediaMatch {
  type: 'youtube' | 'vimeo' | 'tiktok' | 'instagram' | 'twitter';
  id: string;
}

const patterns = {
  youtube: /(?:https?:\/\/)?(?:(?:www|m)\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  vimeo: /(?:https?:\/\/)?(?:www\.)?vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|)(\d+)(?:|\/\?)/,
  tiktok: /(?:https?:\/\/)?(?:www\.)?(?:tiktok\.com\/@[\w.-]+\/video\/)(\d+)/,
  instagram: /(?:https?:\/\/)?(?:www\.)?instagram\.com(?:(?:\/p\/|\/reel\/)([A-Za-z0-9_-]+)|\/stories\/([A-Za-z0-9._]+)\/([A-Za-z0-9_-]+))/,
  twitter: /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/(?:\w+)\/status(?:es)?\/(\d+)/
};

export const extractSocialMediaContent = (text: string): { 
  cleanedText: string;
  match: SocialMediaMatch | null;
} => {
  // Try each pattern
  for (const [platform, pattern] of Object.entries(patterns)) {
    const match = text.match(pattern);
    if (match) {
      // Remove the entire URL and any surrounding whitespace
      const cleanedText = text.replace(new RegExp(`.*${pattern.source}.*`), '').trim();
      let id: string;
      if (platform === 'instagram') {
        // Handle Instagram's multiple capture groups
        const [_, postId, username, storyId] = match;
        if (username && storyId) {
          // It's a story
          id = `${username},${storyId}`;
        } else {
          // It's a post or reel
          id = postId;
        }
      } else {
        // For other platforms, just use the first capture group
        id = match[1];
      }

      return {
        cleanedText,
        match: {
          type: platform as SocialMediaMatch['type'],
          id
        }
      };
    }
  }

  // No social media content found
  return {
    cleanedText: text,
    match: null
  };
};

export const getSocialMediaPreviewUrl = (match: SocialMediaMatch): string => {
  switch (match.type) {
    case 'youtube':
      return `https://img.youtube.com/vi/${match.id}/maxresdefault.jpg`;
    case 'vimeo':
      // Note: This is a thumbnail API endpoint, actual URL will be fetched at runtime
      return `https://vimeo.com/api/v2/video/${match.id}.json`;
    case 'tiktok':
      // TikTok doesn't have a direct thumbnail API, will need to be handled differently
      return '';
    case 'instagram':
      // Instagram requires authentication for their API
      return '';
    default:
      return '';
  }
};

export const getSocialMediaEmbedUrl = (match: SocialMediaMatch): string => {
  switch (match.type) {
    case 'youtube':
      return `https://www.youtube.com/embed/${match.id}`;
    case 'vimeo':
      return `https://player.vimeo.com/video/${match.id}`;
    case 'tiktok':
      return `https://www.tiktok.com/embed/v2/${match.id}`;
    case 'instagram':
      const [postId, username, storyId] = match.id.split(',');
      if (username && storyId) {
        // It's a story
        return `https://www.instagram.com/stories/${username}/${storyId}/embed`;
      }
      // It's a regular post or reel
      return `https://www.instagram.com/p/${postId}/embed/`;
    default:
      return '';
  }
};

export const isSocialMediaUrl = (text: string): boolean => {
  return Object.values(patterns).some(pattern => pattern.test(text));
};
