import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  // Compila los componentes aunque solo estén instaladas las dependencias de test.
  oxc: { tsconfig: false },
  resolve: { dedupe: ['vue'] },
  test: {
    environment: 'jsdom',
    setupFiles: ['./setup.js'],
    restoreMocks: true,
  },
})
