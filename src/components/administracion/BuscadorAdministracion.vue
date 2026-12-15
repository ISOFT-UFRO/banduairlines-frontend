<script setup lang="ts">
import searchIcon from '../assets/buscar.svg'
import searchLine from '../assets/linea-busqueda.svg'

defineProps<{ label: string }>()
const value = defineModel<string>({ required: true })
</script>

<template>
  <label class="admin-search">
    <img :src="searchIcon" alt="">
    <span>
      <input v-model="value" type="search" :aria-label="label" :placeholder="label">
      <img :src="searchLine" alt="">
    </span>
  </label>
</template>
