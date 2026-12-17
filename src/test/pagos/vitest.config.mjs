import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  // Compila los componentes aunque solo estén instaladas las dependencias de test.
  oxc: { tsconfig: false },
  // Las vistas y las pruebas deben compartir una sola copia de vue y vue-router.
  resolve: { dedupe: ['vue', 'vue-router'] },
  test: {
    environment: 'jsdom',
    setupFiles: ['./setup.js'],
    restoreMocks: true,
  },
})
