<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import HelloWorld from './components/HelloWorld.vue'
import rutasCuentas from './modules/cuentas/routes'

const rutaActual = ref(window.location.pathname)
const vistaActual = computed(() =>
  rutasCuentas.find(({ path }) => path === rutaActual.value)?.component ?? HelloWorld,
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
  <component :is="vistaActual" @crear-cuenta="navegar('/cuentas/registro')" />
import BusquedaVuelos from './modules/busqueda/views/BusquedaVuelos.vue'
</script>

<template>
  <BusquedaVuelos />
</template>
