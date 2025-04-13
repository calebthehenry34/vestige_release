const createExpoWebpackConfigAsync = require('@expo/webpack-config');
const path = require('path');

module.exports = async function (env, argv) {
  // Get the default Expo webpack config
  const config = await createExpoWebpackConfigAsync(env, argv);

  // Make sure we handle Hermes properly for web
  if (env.mode === 'development') {
    // Fix MIME type issues with Hermes transformation
    config.devServer = config.devServer || {};
    config.devServer.headers = {
      ...(config.devServer.headers || {}),
      // Set correct MIME type for JavaScript files
      'Content-Type': 'application/javascript',
    };
    
    // Ensure proper resolution of bundle files
    config.output = config.output || {};
    config.output.publicPath = '/';
  }

  // Add specific rules for handling Hermes transformations
  config.module.rules.push({
    test: /\.js$/,
    include: [
      path.resolve(__dirname, 'node_modules/react-native'),
      path.resolve(__dirname, 'node_modules/@react-native'),
      path.resolve(__dirname, 'node_modules/expo-router'),
      path.resolve(__dirname, 'node_modules/@expo'),
    ],
    use: {
      loader: 'babel-loader',
      options: {
        presets: ['babel-preset-expo'],
        plugins: ['react-native-reanimated/plugin']
      }
    }
  });

  // Handle resolving aliases for web
  config.resolve.alias = {
    ...(config.resolve.alias || {}),
    // Ensure Platform is handled correctly
    'react-native/Libraries/Utilities/Platform': 'react-native-web/dist/exports/Platform',
  };

  return config;
};
