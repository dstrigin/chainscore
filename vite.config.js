import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/chainscore/',
  plugins: [react()],
  server: {
    proxy: {
      '^/api/publicaml/enrich$': {
        target: 'https://intelapi.publicaml.org',
        changeOrigin: true,
        rewrite: () => '/v2/enrich',
      },
      '^/api/publicaml/address-transactions$': {
        target: 'https://intelapi.publicaml.org',
        changeOrigin: true,
        rewrite: () => '/v1/address-transactions',
      },
    },
  },
})
