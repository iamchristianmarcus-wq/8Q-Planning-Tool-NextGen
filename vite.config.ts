import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build also works when served from a sub-path.
  base: './',
  plugins: [react(), tailwindcss()],
});
