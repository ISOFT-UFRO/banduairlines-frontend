<script setup lang="ts">
defineProps<{
  nombre: 'avion' | 'origen' | 'destino' | 'calendario' | 'cambiar'
    | 'etiqueta' | 'check' | 'flecha' | 'chevron'
}>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-if="nombre === 'avion'" fill="currentColor" stroke="none" d="M12 1c1 0 1.6 1.4 1.6 3.5V9l8.4 5v2l-8.4-2.6v5.4l2.4 2V22l-4-1-4 1v-1.2l2.4-2v-5.4L2 16v-2l8.4-5V4.5C10.4 2.4 11 1 12 1Z" />
    <path v-else-if="nombre === 'etiqueta'" d="M3 3h9l9 9-9 9-9-9V3Zm5 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
    <path v-else-if="nombre === 'check'" d="m5 12 4 4L19 6" stroke-width="3"/>
    <path v-else-if="nombre === 'origen'" d="M3 19h18M3 12l4 2 14-6a1.5 1.5 0 0 0-1.2-2.8l-5 2.2L9 4 7 5l3.3 4.3-3.6 1.6-2.3-1L3 12Z" />
    <path v-else-if="nombre === 'destino'" d="M3 19h18M3 7l3 4 15 3a1.5 1.5 0 0 0 .6-2.9l-5.1-1-3.3-5.1-2.2-.4 1.2 4.6-4-.8-1.8-2.8L3 7Z" />
    <path v-else-if="nombre === 'calendario'" d="M7 3v4m10-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    <path v-else-if="nombre === 'cambiar'" d="M3 8h17m-4-4 4 4-4 4m5 4H4m4-4-4 4 4 4" />
    <path v-else-if="nombre === 'flecha'" d="M4 12h15m-6-6 6 6-6 6" />
    <path v-else-if="nombre === 'chevron'" d="m6 9 6 6 6-6" />
  </svg>
</template>
