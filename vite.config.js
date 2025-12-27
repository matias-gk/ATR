import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Todo lo que empiece con /api se manda al servidor PHP
      "/api": {
        target: "http://localhost",  // <- tu servidor PHP en local (Apache)
        changeOrigin: true,
        secure: false,
      },
    },
  },
})