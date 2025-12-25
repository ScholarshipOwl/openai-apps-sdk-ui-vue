import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  root: 'client',
  plugins: [vue(), viteSingleFile()],
  define: {
    __BUILD_ID__: JSON.stringify(new Date().toISOString()),
  },
  build: {
    outDir: '../dist/client',
    emptyOutDir: true,
  },
})
