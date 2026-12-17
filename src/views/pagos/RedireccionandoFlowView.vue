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
  background-color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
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
  stroke: #e2e5e9;
}

.flow-spinner-arc {
  stroke: #586923;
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
  font-size: 32px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: #111827;
}

.flow-redirect-subtitle {
  margin: 0 0 24px;
  font-size: 16px;
  font-weight: 400;
  line-height: 1.5;
  color: #6b7280;
}

.flow-security-caption {
  margin: 0 0 20px;
  font-size: 15px;
  font-weight: 700;
  color: #586923;
}

.flow-notice-banner {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  background-color: #fef7d6;
  border: 1px solid #e5c158;
  border-radius: 8px;
  color: #786011;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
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
    font-size: 26px;
  }

  .flow-redirect-subtitle {
    font-size: 15px;
  }

  .flow-notice-banner {
    padding: 12px 16px;
    font-size: 13px;
  }
}
</style>