<script setup lang="ts">
import type { Component } from 'vue'
import BarraCuentas from './BarraCuentas.vue'
import { navegarCuentas } from '../../services/cuentas/navegacionCuentas'

defineOptions({ inheritAttrs: false })
defineProps<{ vista: Component }>()
</script>

<template>
  <BarraCuentas />
  <component :is="vista" v-bind="$attrs" @crear-cuenta="navegarCuentas('/cuentas/registro')" @iniciar-sesion="navegarCuentas('/cuentas/inicio-sesion')" />
</template>
