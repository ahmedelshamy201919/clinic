import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the same build works from a subpath (GitHub Pages project site)
// and from a domain root, and on file:// style previews.
export default defineConfig({
    base: './',
    plugins: [react()],
    build: { outDir: 'dist', sourcemap: false },
});
