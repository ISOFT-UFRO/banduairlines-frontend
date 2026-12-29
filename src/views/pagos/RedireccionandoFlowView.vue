<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { urlFlowSegura } from '../../services/pagos/navegacion';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

interface Props {
  urlFlow?: string;
  autoRedirigir?: boolean;
  delayMs?: number;
}

const props = withDefaults(defineProps<Props>(), {
  urlFlow: '',
  autoRedirigir: true,
  delayMs: 2000,
});

const emit = defineEmits<{
  (e: 'redirigir'): void;
}>();

let timerRedireccion: ReturnType<typeof setTimeout> | null = null;

onMounted(() => {
  if (!props.autoRedirigir) return;

  timerRedireccion = setTimeout(() => {
    emit('redirigir');

    // Si no viene una URL externa de Flow, vamos al simulador local.
    if (!props.urlFlow) {
      void router?.push({
        path: '/pago/simulador-flow',
        query: route?.query,
      });
      return;
    }

    // Flow es externo: se sale de la SPA, pero solo hacia http(s) o un fragmento.
    const destino = urlFlowSegura(props.urlFlow);
    if (destino) {
      window.location.href = destino;
    }
  }, props.delayMs);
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
.flow-redirect-screen {
  min-height: 100vh;
  width: 100%;
  background-color: var(--color-bg-surface);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  box-sizing: border-box;
  font-family: var(--font-family-base);
}

.flow-redirect-content {
  width: 100%;
  max-width: 580px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.flow-spinner-wrapper {
  position: relative;
  width: 104px;
  height: 104px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
}

.flow-spinner-ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  animation: girarFlowSpinner 1.35s linear infinite;
}

.flow-spinner-track {
  stroke: var(--color-border);
}

.flow-spinner-arc {
  stroke: var(--color-success);
  stroke-dasharray: 155 277;
  stroke-dashoffset: 0;
}

.flow-brand-logo {
  width: 76px;
  height: 30px;
  z-index: 1;
}

.flow-redirect-title {
  margin: 0 0 12px;
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.flow-redirect-subtitle {
  margin: 0 0 24px;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-regular);
  line-height: var(--line-height-normal);
  color: var(--color-text-muted);
}

.flow-security-caption {
  margin: 0 0 20px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

.flow-notice-banner {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  background-color: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  border-radius: 8px;
  color: var(--color-warning);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-normal);
}

@keyframes girarFlowSpinner {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (max-width: 480px) {
  .flow-redirect-title {
    font-size: var(--font-size-2xl);
  }

  .flow-redirect-subtitle {
    font-size: var(--font-size-sm);
  }

  .flow-notice-banner {
    padding: 12px 16px;
    font-size: var(--font-size-xs);
  }
}
</style>