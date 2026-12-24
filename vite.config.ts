import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build`         → normal static build in dist/ (GitHub Pages, any static host)
// `npm run build:single`  → one self-contained index.html in dist-single/ (for previews)
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
    define: { __SINGLE_FILE__: JSON.stringify(single) },
    build: single
      ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000, cssCodeSplit: false }
      : { outDir: 'dist', chunkSizeWarningLimit: 800 },
  }
})
