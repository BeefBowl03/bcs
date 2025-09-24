import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  plugins: [],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@component': path.resolve(__dirname, './src/javascript/component'),
      '@service': path.resolve(__dirname, './src/javascript/service'),
      '@repository': path.resolve(__dirname, './src/javascript/repository'),
      '@model': path.resolve(__dirname, './src/javascript/model'),
      '@css': path.resolve(__dirname, './src/css'),
    },
  },
  build: {
    outDir: 'assets',
    emptyOutDir: false, // Prevent Vite from clearing the assets directory
    sourcemap: true, // Enable source maps for debugging
    rollupOptions: {
      input: './src/javascript/main.js', // Single entry point
      output: {
        entryFileNames: 'bcs-bundle.js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name].[ext]',
        format: 'iife', // Generate immediately-invoked function expressions
        name: 'BCS', // Global variable name
        inlineDynamicImports: true, // Inline everything into single file
      },
    },
  },
});
