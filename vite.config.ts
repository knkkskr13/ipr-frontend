import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8081', // CHANGE THIS TO 8080 OR 8081 TO MATCH YOUR BACKEND!
        changeOrigin: true,
        secure: false,
        // Optional: If you get "404 Not Found" from backend, uncomment the line below:
        // rewrite: (path) => path.replace(/^\/api/, '/api') 
      },
    },
  },
})