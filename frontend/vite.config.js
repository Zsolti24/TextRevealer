import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
    server: {
    host: '0.0.0.0',   // ← ez engedi, hogy hálózatról is elérhető legyen
    // port: 3000,        // opcionális, ha nem akarod az alap 5173-at
    proxy: {
      '/api': 'http://localhost:5000'
    }
  }
})
