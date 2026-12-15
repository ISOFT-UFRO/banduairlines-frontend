<script setup lang="ts">

defineProps<{ label: string; arrow?: boolean; kind?: 'pair' | 'origin'; lineAsset?: string; prompt?: string }>()
const chevron = new URL('../../assets/administracion/flecha-selector.svg', import.meta.url).href
const line = new URL('../../assets/administracion/linea-campo.svg', import.meta.url).href
const pairLine = new URL('../../assets/administracion/linea-campo-doble.svg', import.meta.url).href
</script>

<template>
  <label class="admin-form-field">
    <span>{{ label }}</span>
    <span class="admin-field-control">
      <slot />
      <span v-if="prompt" class="admin-field-prompt" aria-hidden="true">{{ prompt }}</span>
      <img v-if="arrow" class="admin-field-arrow" :src="chevron" alt="">
      <img class="admin-field-line" :src="lineAsset ?? (kind === 'pair' ? pairLine : line)" alt="">
    </span>
  </label>
</template>
