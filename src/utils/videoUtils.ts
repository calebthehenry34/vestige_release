export const validateVideoUrl = (url: string): boolean => {
  if (!url) return false;
  try {
    // Normalize URL by ensuring it has a protocol
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return false;
    
    const normalizedUrl = trimmedUrl.startsWith('http') ? trimmedUrl : `https://${trimmedUrl}`;
    
    const youtubeMatch = normalizedUrl.match(/(?:youtube\.com\/(?:.*?[?&]v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
    const vimeoMatch = normalizedUrl.match(/(?:vimeo\.com\/)(\d+)/);
    
    const isYouTube = youtubeMatch && typeof youtubeMatch[1] === 'string';
    const isVimeo = vimeoMatch && typeof vimeoMatch[1] === 'string';
    
    return Boolean(isYouTube || isVimeo);
  } catch (error) {
    console.error('Error validating URL:', error);
    return false;
  }
};
