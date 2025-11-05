import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: {
    port: 5174,
  proxy: {
    "/api": { target: "http://localhost:4000", changeOrigin: true, secure: false }
    },
  },

  preview: {
    port: 4173,                         // for vite preview command
    open: true,
  },
})
