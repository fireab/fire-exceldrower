import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';

// Excalidraw's fonts must be served by the app itself (it is offline, and
// would otherwise try to load them from a CDN). Copy them into src/public/
// once; Vite then serves them in dev and copies them into dist/ on build.
const fonts = 'node_modules/@excalidraw/excalidraw/dist/prod/fonts';
if (!fs.existsSync('src/public/fonts')) fs.cpSync(fonts, 'src/public/fonts', { recursive: true });

// The UI lives in src/ and is built into dist/, which Electron loads.
export default defineConfig({
  root: 'src',
  base: './',
  plugins: [react()],
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 5000 },
  define: { 'process.env.IS_PREACT': JSON.stringify('false') },
});
