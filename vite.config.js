import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/yearin/',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    workbox: { globPatterns: ['**/*.{js,css,html,woff2,png}'], globIgnores: ['compartir.png'], navigateFallback: '/yearin/index.html' },
    manifest: {
      name: 'yearin', short_name: 'yearin', description: 'Tus objetivos del año en una cuadrícula que se llena.', lang: 'es', id: '/yearin/', start_url: '/yearin/', scope: '/yearin/', display: 'standalone',
      background_color: '#fcf7f5', theme_color: '#fcf7f5', categories: ['productivity', 'lifestyle'],
      icons: [{ src: '/yearin/icono-192.png', sizes: '192x192', type: 'image/png' }, { src: '/yearin/icono-512.png', sizes: '512x512', type: 'image/png' }, { src: '/yearin/icono-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    },
  })],
});
