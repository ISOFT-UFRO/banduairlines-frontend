<script setup lang="ts">
import { computed } from 'vue';
import { destinoReintento, usarNavegacionPagos } from '../../services/pagos/navegacion';

interface Props {
  tipo?: 'procesamiento' | 'tiempo-agotado';
  reservaId?: number | null;
}

const props = withDefaults(defineProps<Props>(), {
  tipo: 'procesamiento',
  reservaId: null,
});

const emit = defineEmits<{
  (e: 'reintentar'): void;
}>();

const { router, escuchaPadre } = usarNavegacionPagos();

function reintentar(): void {
  emit('reintentar');
  if (router && !escuchaPadre('reintentar')) {
    const queryActual = router.currentRoute?.value.query;
    if (queryActual?.mock === 'true') {
      void router.push({
        path: '/pago/resumen-mock',
        query: {
          ...queryActual,
          mock: 'true',
        },
      });
      return;
    }
    void router.push(destinoReintento(props.reservaId));
  }
}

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
        @click="reintentar"
      >
        Volver a intentar
      </button>
    </div>
  </main>
</template>

<style scoped>
.error-screen {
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

.error-content {
  width: 100%;
  max-width: 560px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.error-icon-wrapper {
  width: 104px;
  height: 104px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 24px;
}

.error-icon {
  width: 100%;
  height: 100%;
}

.error-title {
  margin: 0 0 24px;
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.retry-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 210px;
  height: 44px;
  padding: 0 28px;
  border: none;
  border-radius: 9999px;
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  font-family: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.retry-button:hover {
  background-color: var(--color-primary-hover);
}

.retry-button:active {
  background-color: var(--color-primary-active);
}

@media (max-width: 480px) {
  .error-title {
    font-size: var(--font-size-2xl);
  }

  .retry-button {
    width: 100%;
    max-width: 240px;
  }
}
</style>