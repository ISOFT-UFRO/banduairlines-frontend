<script setup lang="ts">

defineProps<{ label: string }>()
const value = defineModel<string>({ required: true })
const searchIcon = new URL('../../assets/administracion/buscar.svg', import.meta.url).href
const searchLine = new URL('../../assets/administracion/linea-busqueda.svg', import.meta.url).href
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
