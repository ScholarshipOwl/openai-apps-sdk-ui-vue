import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  root: 'client',
  plugins: [vue(), viteSingleFile()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
})

