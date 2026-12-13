<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  tipo?: 'procesamiento' | 'tiempo-agotado';
}

const props = withDefaults(defineProps<Props>(), {
  tipo: 'procesamiento',
});

const emit = defineEmits<{
  (e: 'reintentar'): void;
}>();

const tituloError = computed<string>(() => {
  return props.tipo === 'tiempo-agotado'
    ? 'Tiempo de transacción agotado'
    : 'No pudimos procesar el pago';
});
</script>

<template>
  <main class="error-screen" role="alert" aria-live="assertive">
    <div class="error-content">
      <div class="error-icon-wrapper" aria-hidden="true">
        <svg
          class="error-icon"
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="50"
            cy="50"
            r="42"
            stroke="#D63638"
            stroke-width="8"
          />
          <path
            d="M36 36L64 64M64 36L36 64"
            stroke="#D63638"
            stroke-width="8"
            stroke-linecap="round"
          />
        </svg>
      </div>

      <h1 class="error-title">{{ tituloError }}</h1>

      <button
        type="button"
        class="retry-button"
        @click="emit('reintentar')"
      >
        Volver a intentar
      </button>
    </div>
  </main>
</template>
