import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    workbox: { globPatterns: ['**/*.{js,css,html,woff2,png}'], globIgnores: ['compartir.png'], navigateFallback: '/index.html' },
    manifest: {
      name: 'yearin', short_name: 'yearin', description: 'Tus objetivos del año en una cuadrícula que se llena.', lang: 'es', id: '/', start_url: '/', scope: '/', display: 'standalone',
      background_color: '#fcf7f5', theme_color: '#fcf7f5', categories: ['productivity', 'lifestyle'],
      icons: [{ src: '/icono-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icono-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icono-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    },
  })],
});
