<script setup lang="ts">
import chevron from '../assets/flecha-selector.svg'
import line from '../assets/linea-campo.svg'
import pairLine from '../assets/linea-campo-doble.svg'

defineProps<{ label: string; arrow?: boolean; kind?: 'pair' | 'origin'; lineAsset?: string; prompt?: string }>()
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
