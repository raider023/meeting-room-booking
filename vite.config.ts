import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueDevTools from 'vite-plugin-vue-devtools';
import { bookingPlugin } from './server/booking-plugin.ts';

export default defineConfig({
  plugins: [vue(), vueDevTools(), bookingPlugin],
  server: {
    watch: { ignored: ['**/.data/**'] },
    fs: {
      // Vite заменяет список целиком, поэтому сохраняем стандартные исключения.
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
        '**/.data/**',
      ],
    },
  },
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
