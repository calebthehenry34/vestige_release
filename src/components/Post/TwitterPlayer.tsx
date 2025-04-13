import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import TwitterPreview from './TwitterPreview';

interface TwitterPlayerProps {
  tweetId: string;
  style?: StyleProp<ViewStyle>;
}

const TwitterPlayer: React.FC<TwitterPlayerProps> = ({ tweetId, style }) => {
  return <TwitterPreview tweetId={tweetId} style={style} />;
};

export default TwitterPlayer;
