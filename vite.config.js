import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The server only accepts requests from this address.
  server: { port: 5173, strictPort: true },
})
