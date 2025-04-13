module.exports = ({config}) => {
  // Ensure we're properly configuring Hermes for all platforms
  const withoutHermes = process.env.WITHOUT_HERMES === '1';
  const platformsUsingHermes = ['android', 'ios', 'web'];

  // Apply specific web configuration for Hermes
  const webConfig = {
    experiments: {
      tsconfigPaths: true,
    },
    output: 'static',
    babel: {
      dangerouslyAddModulePathsToTranspile: [
        // Add modules that need transpilation
        'expo-router',
        '@expo/vector-icons',
        'react-native-reanimated',
      ],
    },
  };

  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
    ],
    // Enhanced web config with Hermes settings
    web: {
      ...(config.web || {}),
      ...webConfig,
    },
    // Ensure Hermes is enabled on all platforms unless explicitly disabled
    jsEngine: withoutHermes ? undefined : platformsUsingHermes.reduce(
      (engines, platform) => ({
        ...engines,
        [platform]: 'hermes',
      }),
      {}
    ),
  };
};
