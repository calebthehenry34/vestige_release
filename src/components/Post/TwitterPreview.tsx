import React, { useState, useCallback } from 'react';
import { StyleSheet, View, StyleProp, ViewStyle, Text, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';

interface TwitterPreviewProps {
  tweetId: string;
  style?: StyleProp<ViewStyle>;
}

const TwitterPreview: React.FC<TwitterPreviewProps> = ({ tweetId, style }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [containerHeight, setContainerHeight] = useState(200);

  const handleError = useCallback(() => {
    console.log('[TwitterPreview] Error loading tweet:', tweetId);
    setHasError(true);
    setIsLoading(false);
  }, [tweetId]);

  if (!tweetId) {
    return null;
  }

  if (hasError) {
    return (
      <View style={[styles.container, style, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' }]}>
        <MaterialCommunityIcons 
          name="alert-circle-outline" 
          size={24} 
          color="#ffffff" 
        />
        <Text style={{ color: '#ffffff', marginTop: 8, fontFamily: 'Roobert-Regular' }}>
          Unable to load tweet
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style, { height: containerHeight }]}>
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#ffffff" />
        </View>
      )}
      <WebView
        style={styles.player}
        source={{
          html: `
            <html>
              <head>
                <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
                <style>
                  body { 
                    margin: 0; 
                    padding: 0; 
                    background: transparent;
                    display: flex;
                    justify-content: center;
                    align-items: flex-start;
                    overflow: hidden;
                    height: 100%;
                  }
                  .twitter-tweet { 
                    margin: 0 !important;
                    width: 100% !important;
                  }
                  iframe {
                    width: 100% !important;
                  }
                </style>
              </head>
              <body>
                <blockquote class="twitter-tweet" data-theme="dark">
                  <a href="https://twitter.com/x/status/${tweetId}"></a>
                </blockquote>
                <script async src="https://platform.twitter.com/widgets.js"></script>
                <script>
                  function checkHeight() {
                    const iframe = document.querySelector('iframe');
                    if (iframe) {
                      window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'resize',
                        height: iframe.offsetHeight
                      }));
                    }
                  }

                  // Initial check when tweet loads
                  window.addEventListener('load', function() {
                    const observer = new MutationObserver(function(mutations) {
                      mutations.forEach(function(mutation) {
                        if (mutation.addedNodes.length) {
                          const iframe = document.querySelector('iframe');
                          if (iframe) {
                            checkHeight();
                            // Keep observing for dynamic content changes
                            observer.observe(iframe.contentDocument.body, {
                              childList: true,
                              subtree: true,
                              attributes: true
                            });
                          }
                        }
                      });
                    });
                    
                    observer.observe(document.body, {
                      childList: true,
                      subtree: true
                    });
                  });

                  // Check height periodically for dynamic content
                  setInterval(checkHeight, 1000);
                </script>
              </body>
            </html>
          `
        }}
        onError={handleError}
        onLoadEnd={() => setIsLoading(false)}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'resize' && data.height) {
              // Add padding and set minimum height
              // Add extra padding and ensure height is sufficient to prevent overlap
              const newHeight = Math.max(200, data.height + 48);
              if (newHeight !== containerHeight) {
                setContainerHeight(newHeight);
              }
            }
          } catch (error) {
            console.error('Error parsing tweet height:', error);
          }
        }}
        scalesPageToFit={true}
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 200,
    marginBottom: 0, // Add spacing between posts
  },
  player: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 1,
  },
});

export default TwitterPreview;
