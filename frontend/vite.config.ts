import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The backend only accepts requests from this port (FRONTEND_URL in backend/.env),
    // so fail loudly instead of quietly moving to another port if 5173 is taken.
    port: 5173,
    strictPort: true,
    // In GitHub Codespaces the page is opened through an address like
    // https://<codespace-name>-5173.app.github.dev. Vite blocks addresses it doesn't know,
    // so allow that domain (the leading dot means "and every address ending in it").
    allowedHosts: ['.app.github.dev'],
  },
})
