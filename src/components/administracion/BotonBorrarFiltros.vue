<script setup lang="ts">
defineProps<{ active: boolean }>()
const emit = defineEmits<{ clear: [] }>()
</script>

<template>
  <button v-if="active" type="button" class="admin-button admin-clear-filters" @click="emit('clear')">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M13 20.5 10 22v-9L2 3h20l-4.5 5.6" /><path d="m16 13 6 6M22 13l-6 6" />
    </svg>
    Borrar filtros
  </button>
</template>
