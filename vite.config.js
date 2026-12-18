import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths keep the built dist/ folder portable for local offline hosting on the Pi.
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
