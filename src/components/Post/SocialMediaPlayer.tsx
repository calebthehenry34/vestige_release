import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { SocialMediaMatch } from '../../utils/socialMediaUtils';
import YouTubePlayer from './YouTubePlayer';
import VimeoPlayer from './VimeoPlayer';
import TikTokPlayer from './TikTokPlayer';
import InstagramPlayer from './InstagramPlayer';
import TwitterPlayer from './TwitterPlayer';

interface SocialMediaPlayerProps {
  match: SocialMediaMatch;
  style?: StyleProp<ViewStyle>;
}

const SocialMediaPlayer: React.FC<SocialMediaPlayerProps> = ({ match, style }) => {
  switch (match.type) {
    case 'youtube':
      return <YouTubePlayer videoId={match.id} style={style} />;
    case 'vimeo':
      return <VimeoPlayer videoId={match.id} style={style} />;
    case 'tiktok':
      return <TikTokPlayer videoId={match.id} style={style} />;
    case 'instagram':
      return <InstagramPlayer postId={match.id} style={style} />;
    case 'twitter':
      return <TwitterPlayer tweetId={match.id} style={style} />;
    default:
      return null;
  }
};

export default SocialMediaPlayer;
