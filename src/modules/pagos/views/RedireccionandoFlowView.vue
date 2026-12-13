<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';

interface Props {
  urlFlow?: string;
  autoRedirigir?: boolean;
  delayMs?: number;
}

const props = withDefaults(defineProps<Props>(), {
  urlFlow: '',
  autoRedirigir: false,
  delayMs: 2500,
});

const emit = defineEmits<{
  (e: 'redirigir'): void;
}>();

let timerRedireccion: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  if (props.autoRedirigir) {
    timerRedireccion = setTimeout(() => {
      emit('redirigir');
      if (props.urlFlow) {
        window.location.href = props.urlFlow;
      }
    }, props.delayMs);
  }
});

onUnmounted(() => {
  if (timerRedireccion !== null) {
    clearTimeout(timerRedireccion);
    timerRedireccion = null;
  }
});
</script>

<template>
  <main class="flow-redirect-screen" role="status" aria-live="polite">
    <div class="flow-redirect-content">
      <div class="flow-spinner-wrapper" aria-hidden="true">
        <svg class="flow-spinner-ring" viewBox="0 0 100 100">
          <circle
            class="flow-spinner-track"
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke-width="6"
          />
          <circle
            class="flow-spinner-arc"
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke-width="6"
            stroke-linecap="round"
          />
        </svg>

        <svg
          class="flow-brand-logo"
          viewBox="0 0 120 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <text
            x="50%"
            y="31"
            text-anchor="middle"
            fill="#C7D900"
            font-family="'Trebuchet MS', 'Arial Rounded MT Bold', 'Segoe UI', sans-serif"
            font-size="31"
            font-weight="900"
            font-style="italic"
            letter-spacing="-1.2"
          >
            flow
          </text>
        </svg>
      </div>

      <h1 class="flow-redirect-title">Redireccionando a Flow</h1>

      <p class="flow-redirect-subtitle">
        Flow terminó de procesar tu pago.<br />
        Estamos confirmando tu transacción, no cierres esta ventana.
      </p>

      <p class="flow-security-caption">
        Conexión segura &middot; Verificado por Flow
      </p>

      <div class="flow-notice-banner">
        Esto puede tardar unos segundos. Serás redirigido automáticamente.
      </div>
    </div>
  </main>
</template>

<style scoped>
