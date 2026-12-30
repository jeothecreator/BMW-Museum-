import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (/node_modules\/(three|postprocessing)\//.test(id)) return 'three';
          if (/node_modules\/(@react-three|three-stdlib|camera-controls|troika|maath)/.test(id)) return 'r3f';
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|zustand|gsap|@gsap)\//.test(id)) return 'vendor';
        },
      },
    },
  },
});
