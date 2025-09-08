import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { AppConfig } from './src/utils/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(),],
  
})
