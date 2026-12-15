<script setup lang="ts">
import active from '../../assets/administracion/interruptor-activo.svg'
import inactive from '../../assets/administracion/interruptor-inactivo.svg'

defineProps<{ label: string; disabled?: boolean }>()
const value = defineModel<boolean>({ required: true })
</script>

<template>
  <button type="button" class="admin-switch" role="switch" :aria-checked="value" :disabled="disabled" @click="value = !value">
    <img :src="value ? active : inactive" alt="">{{ label }}
  </button>
</template>
