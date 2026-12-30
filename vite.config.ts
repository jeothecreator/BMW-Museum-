import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // otherwise React ends up in the 3D chunk, and pages of plain text have to load all of it
          includeDependenciesRecursively: false,
          groups: [
            { name: 'three', test: /node_modules\/(three|three-mesh-bvh|camera-controls|@react-three|its-fine|react-use-measure|suspend-react)\/.*\.m?js$/ },
            { name: 'vendor', test: /node_modules\/.*\.m?js$/ },
          ],
        },
      },
    },
  },
});
