import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/steam': {
        target: 'https://store.steampowered.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/steam/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            // Представляемся обычным браузером и обходим age-gate
            proxyReq.setHeader('Accept-Language', 'en-US,en;q=0.9')
            proxyReq.setHeader(
                'Cookie',
                'birthtime=0; mature_content=1; lastagecheckage=1-0-1990; Steam_Language=english'
            )
          })
        },
      },
    },
  },
})
