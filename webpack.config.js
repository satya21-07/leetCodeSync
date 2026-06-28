const CopyWebpackPlugin = require('copy-webpack-plugin');
const path = require('path');

module.exports = {
  entry: {
    background: { import: './src/background/background.ts', filename: 'background.js' },
    content: { import: './src/content/content.ts', filename: 'content.js' },
    inject: { import: './src/content/inject.ts', filename: 'inject.js' },
  },
  optimization: {
    runtimeChunk: false,
  },
  plugins: [
    new CopyWebpackPlugin({
      patterns: [
        {
          from: path.resolve(__dirname, 'src/manifest.json'),
          to: path.resolve(__dirname, 'dist/leetcode-sync-extension/manifest.json'),
        },
      ],
    }),
  ],
};
