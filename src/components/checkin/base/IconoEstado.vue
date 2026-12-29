<script setup lang="ts">
defineProps<{
  tono: 'exito' | 'advertencia' | 'peligro'
}>()
</script>

<template>
  <svg class="icono" :class="`icono--${tono}`" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <circle class="icono__halo" cx="32" cy="32" r="32" />
    <circle class="icono__centro" cx="32" cy="32" r="22" />
    <path v-if="tono === 'exito'" d="M22 32.5l6.5 6.5L42 25.5" class="icono__trazo" />
    <template v-else-if="tono === 'advertencia'">
      <path d="M32 21v14" class="icono__trazo" />
      <circle cx="32" cy="42.5" r="2.5" fill="#ffffff" />
    </template>
    <path v-else d="M25 25l14 14M39 25L25 39" class="icono__trazo" />
  </svg>
</template>

<style scoped>
.icono {
  flex-shrink: 0;
}

.icono--exito {
  --halo: var(--color-exito-suave);
  --centro: var(--color-exito);
}

.icono--advertencia {
  --halo: var(--color-advertencia-suave);
  --centro: var(--color-advertencia);
}

.icono--peligro {
  --halo: var(--color-peligro-suave);
  --centro: var(--color-peligro);
}

.icono__halo {
  fill: var(--halo);
}

.icono__centro {
  fill: var(--centro);
}

.icono__trazo {
  fill: none;
  stroke: var(--color-text-inverse);
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
