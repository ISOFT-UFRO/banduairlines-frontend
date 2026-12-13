<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import rutasCuentas from './modules/cuentas/routes'

const rutaActual = ref(window.location.pathname)
const rutaResolucion = computed(() =>
  rutaActual.value === '/' ? '/cuentas/inicio-sesion' : rutaActual.value,
)
const vistaActual = computed(() =>
  rutasCuentas.find(({ path }) => path === rutaResolucion.value)?.component ?? null,
)

function navegar(ruta: string) {
  if (rutaActual.value === ruta) return
  window.history.pushState({}, '', ruta)
  rutaActual.value = ruta
}

function sincronizarRuta() {
  rutaActual.value = window.location.pathname
}

onMounted(() => window.addEventListener('popstate', sincronizarRuta))
onUnmounted(() => window.removeEventListener('popstate', sincronizarRuta))
</script>

<template>
  <component v-if="vistaActual" :is="vistaActual" @crear-cuenta="navegar('/cuentas/registro')" />
  <main v-else class="ruta-no-encontrada" aria-labelledby="titulo-no-encontrada">
    <h1 id="titulo-no-encontrada">Página no encontrada</h1>
    <p>La dirección no corresponde a una sección disponible.</p>
    <a href="/cuentas/inicio-sesion">Ir al inicio de sesión</a>
  </main>
</template>

<style scoped>
.ruta-no-encontrada {
  min-height: 100svh;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  padding: 2rem;
  background: #f4f6f9;
  color: #102d52;
  text-align: center;
}

.ruta-no-encontrada h1,
.ruta-no-encontrada p {
  margin: 0;
}

.ruta-no-encontrada h1 {
  font-size: clamp(1.75rem, 4vw, 2.5rem);
}

.ruta-no-encontrada a {
  color: #075bd8;
  font-weight: 600;
}

.ruta-no-encontrada a:focus-visible {
  outline: 3px solid #075bd8;
  outline-offset: 3px;
}
</style>
