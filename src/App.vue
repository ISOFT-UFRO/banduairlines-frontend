<script setup lang="ts">
import HelloWorld from './components/HelloWorld.vue'
import rutasCuentas from './modules/cuentas/routes'

const rutaActual = rutasCuentas.find(({ path }) => path === window.location.pathname)
const vistaActual = rutaActual?.component ?? HelloWorld
</script>

<template>
  <component :is="vistaActual" />
</template>
