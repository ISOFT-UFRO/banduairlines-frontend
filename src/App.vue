<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import HelloWorld from './components/HelloWorld.vue'
import rutasCuentas from './modules/cuentas/routes'
import type { UsuarioSesion } from './modules/cuentas/services/inicioSesionService'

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

function manejarSesionIniciada(usuario: UsuarioSesion) {
  if (usuario.rol === 'PASAJERO') {
    navegar('/cuentas/beneficios')
  }
}

onMounted(() => window.addEventListener('popstate', sincronizarRuta))
onUnmounted(() => window.removeEventListener('popstate', sincronizarRuta))
</script>

<template>
  <component
    :is="vistaActual"
    @crear-cuenta="navegar('/cuentas/registro')"
    @sesion-iniciada="manejarSesionIniciada"
    @iniciar-sesion="navegar('/cuentas/inicio-sesion')"
  />
</template>
