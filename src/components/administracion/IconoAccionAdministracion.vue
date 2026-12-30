<script setup lang="ts">
defineProps<{
  nombre: 'avion' | 'ruta' | 'tarifa' | 'promocion' | 'calendario' | 'administradores'
}>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path v-if="nombre === 'avion'" fill="currentColor" stroke="none"
      d="M12 1c1 0 1.6 1.4 1.6 3.5V9l8.4 5v2l-8.4-2.6v5.4l2.4 2V22l-4-1-4 1v-1.2l2.4-2v-5.4L2 16v-2l8.4-5V4.5C10.4 2.4 11 1 12 1Z" />
    <g v-else-if="nombre === 'ruta'">
      <circle cx="5" cy="7" r="2" />
      <circle cx="19" cy="17" r="2" />
      <path d="M7 7h10a2.5 2.5 0 0 1 0 5H7a2.5 2.5 0 0 0 0 5h10" />
    </g>
    <path v-else-if="nombre === 'tarifa'" d="M3 3h9l9 9-9 9-9-9V3Zm5 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
    <path v-else-if="nombre === 'promocion'"
      d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4V7Zm6 8 6-6m-5.5.5h.01m5 5h.01" />
    <path v-else-if="nombre === 'calendario'"
      d="M7 3v4m10-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    <g v-else-if="nombre === 'administradores'">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m5 9v-2a4 4 0 0 0-3-3.9" />
    </g>
  </svg>
</template>
