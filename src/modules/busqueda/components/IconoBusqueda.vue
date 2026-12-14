<script setup lang="ts">
defineProps<{
  nombre: 'avion' | 'origen' | 'destino' | 'calendario' | 'personas' | 'cambiar'
    | 'flecha' | 'reloj' | 'chevron' | 'moneda' | 'escalas' | 'buscar'
}>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-if="nombre === 'avion'" d="M22 2 9.8 14.2M22 2 14.2 22l-4.4-7.8L2 9.8 22 2Z" />
    <path v-else-if="nombre === 'origen'" d="M3 19h18M3 12l4 2 14-6a1.5 1.5 0 0 0-1.2-2.8l-5 2.2L9 4 7 5l3.3 4.3-3.6 1.6-2.3-1L3 12Z" />
    <path v-else-if="nombre === 'destino'" d="M3 19h18M3 7l3 4 15 3a1.5 1.5 0 0 0 .6-2.9l-5.1-1-3.3-5.1-2.2-.4 1.2 4.6-4-.8-1.8-2.8L3 7Z" />
    <path v-else-if="nombre === 'calendario'" d="M7 3v4m10-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    <path v-else-if="nombre === 'personas'" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M15.5 3.2a4 4 0 0 1 0 7.6M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
    <path v-else-if="nombre === 'cambiar'" d="M3 8h17m-4-4 4 4-4 4m5 4H4m4-4-4 4 4 4" />
    <path v-else-if="nombre === 'flecha'" d="M4 12h15m-6-6 6 6-6 6" />
    <path v-else-if="nombre === 'reloj'" d="M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    <path v-else-if="nombre === 'chevron'" d="m6 9 6 6 6-6" />
    <path v-else-if="nombre === 'moneda'" d="M12 6v12m3-9h-4.5a1.5 1.5 0 0 0 0 3h3a1.5 1.5 0 0 1 0 3H9m12-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    <path v-else-if="nombre === 'escalas'" d="M3 6h10a4 4 0 1 1 0 8H8a3 3 0 0 0 0 6h10m-3-3 3 3-3 3" />
    <path v-else d="m21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
  </svg>
</template>
