/* global __dirname */
const isProd = (process.env.NODE_ENV === 'production');
const path = require('path');
const TerserPlugin = require('terser-webpack-plugin');

module.exports = {
  entry: ["./src/widget.js"],
  output: {
    path: path.resolve(__dirname, 'build'),
    filename: 'widget.js',
    library: 'Widget',
    libraryTarget: 'umd',
    libraryExport: 'default',
    // Use `globalThis` as the UMD root instead of webpack's default `self`.
    // `self` is not defined in Node/SSR environments, so the eager reference in
    // the UMD wrapper made importing the bundle throw `ReferenceError: self is
    // not defined` (e.g. in SvelteKit/Vite SSR). `globalThis` exists in every
    // environment we support and is `window` in browsers, so the standalone
    // `<script>` global keeps working.
    // See https://github.com/remotestorage/remotestorage-widget/issues/145
    globalObject: 'globalThis'
  },
  mode: isProd ? 'production' : 'development',
  devtool: isProd ? 'source-map' : 'eval-source-map',
  externals: {
    // require("remotestoragejs") is external and available
    // on the global var RemoteStorage
    // this is how peer dependencies are specified
    // in webpack (we need RemoteStorage but we do not include in bundle)
    "remotestoragejs": {
      root: "RemoteStorage", // in browser <script> this will resolve in this.RemoteStorage
      commonjs2: "remotestoragejs", // require('remotestoragejs')
      commonjs: "remotestoragejs", // require('remotestoragejs')
      amd: "remotestoragejs" // define(['remotestoragejs'], ...)
    }
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env']
          }
        }
      },
      {
        test: /\.html$/,
        use: "html-loader"
      },
      {
        test: /\.(css|svg)/,
        type: 'asset/source',
      },
    ]
  },
  optimization: {
    minimizer: [
      // Escape non-ASCII (e.g. Spanish "¿") so translations render correctly
      // even on pages that aren't served as UTF-8
      new TerserPlugin({ terserOptions: { format: { ascii_only: true } } })
    ]
  },
  devServer: {
    static: path.join(__dirname, 'demo'),
    port: 8008,
    hot: true,
    open: true
  },
  // plugins: plugins
};
