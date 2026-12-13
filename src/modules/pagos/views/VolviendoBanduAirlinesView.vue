<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';

interface Props {
  autoRedirigir?: boolean;
  delayMs?: number;
}

const props = withDefaults(defineProps<Props>(), {
  autoRedirigir: false,
  delayMs: 2500,
});

const emit = defineEmits<{
  (e: 'completado'): void;
}>();

let timer: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  if (props.autoRedirigir) {
    timer = setTimeout(() => {
      emit('completado');
    }, props.delayMs);
  }
});

onUnmounted(() => {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
});
</script>

<template>
  <main class="return-screen" role="status" aria-live="polite">
    <div class="return-content">
      <div class="spinner-wrapper" aria-hidden="true">
        <svg class="spinner-ring" viewBox="0 0 100 100">
          <circle
            class="spinner-track"
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke-width="6"
          />
          <circle
            class="spinner-arc"
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke-width="6"
            stroke-linecap="round"
          />
        </svg>

        <svg
          class="brand-wing-icon"
          viewBox="0 0 64 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 34C18 33 34 27 56 8C48 11 33 15 19 23C14 26 9 30 6 34Z"
            stroke="#00449E"
            stroke-width="3.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M6 34C22 36 41 32 54 15C44 21 29 27 14 31"
            stroke="#00449E"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M17 28C28 25 40 20 51 12"
            stroke="#00449E"
            stroke-width="2.4"
            stroke-linecap="round"
          />
        </svg>
      </div>

      <h1 class="return-title">Volviendo a BanduAirlines</h1>

      <p class="return-subtitle">
        Flow terminó de procesar tu pago.<br />
        Estamos confirmando tu transacción, no cierres esta ventana.
      </p>

      <p class="security-caption">
        Conexión segura &middot; Verificado por Flow
      </p>

      <div class="notice-banner">
        Esto puede tardar unos segundos. Serás redirigido automáticamente.
      </div>
    </div>
  </main>
</template>

