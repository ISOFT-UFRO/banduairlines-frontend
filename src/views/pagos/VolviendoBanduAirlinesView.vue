<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { resolverDestinoRetorno, usarNavegacionPagos } from '../../services/pagos/navegacion';

interface Props {
  autoRedirigir?: boolean;
  delayMs?: number;
  /** Lo agrega el backend al redirigir desde Flow: /pago/resultado?pagoId={id}. */
  pagoId?: number | null;
  reservaId?: number | null;
}

const props = withDefaults(defineProps<Props>(), {
  autoRedirigir: true,
  delayMs: 2000,
  pagoId: null,
  reservaId: null,
});

const emit = defineEmits<{
  (e: 'completado'): void;
}>();

const { router, escuchaPadre } = usarNavegacionPagos();
let timer: ReturnType<typeof setTimeout> | null = null;
let activa = true;

onMounted(() => {
  if (!props.autoRedirigir) return;
  const queryActual = router?.currentRoute.value.query;
  const esMock = queryActual?.mock === 'true';
  const navegarSola = router !== null && !escuchaPadre('completado');
  const destino = navegarSola && !esMock ? resolverDestinoRetorno(props.pagoId, props.reservaId) : null;
  timer = setTimeout(async () => {
    timer = null;
    emit('completado');
    if (!navegarSola || !activa) return;
    if (esMock) {
      await router?.replace({
        path: '/pago/confirmado-mock',
        query: queryActual,
      });
      return;
    }
    if (!destino) return;
    const ruta = await destino;
    if (activa) await router?.replace(ruta);
  }, props.delayMs);
});

onUnmounted(() => {
  activa = false;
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

<style scoped>
.return-screen {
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

.return-content {
  width: 100%;
  max-width: 580px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.spinner-wrapper {
  position: relative;
  width: 104px;
  height: 104px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
}

.spinner-ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  animation: girarSpinner 1.35s linear infinite;
}

.spinner-track {
  stroke: var(--color-border);
}

.spinner-arc {
  stroke: var(--color-secondary);
  stroke-dasharray: 155 277;
  stroke-dashoffset: 0;
}

.brand-wing-icon {
  width: 54px;
  height: 38px;
  z-index: 1;
}

.return-title {
  margin: 0 0 12px;
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.return-subtitle {
  margin: 0 0 24px;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-regular);
  line-height: var(--line-height-normal);
  color: var(--color-text-muted);
}

.security-caption {
  margin: 0 0 20px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-secondary);
}

.notice-banner {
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

@keyframes girarSpinner {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (max-width: 480px) {
  .return-title {
    font-size: var(--font-size-2xl);
  }

  .return-subtitle {
    font-size: var(--font-size-sm);
  }

  .notice-banner {
    padding: 12px 16px;
    font-size: var(--font-size-xs);
  }
}
</style>