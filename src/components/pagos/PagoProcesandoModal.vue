<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';

interface Props {
  visible: boolean;
  duracionSegundos?: number;
}

const props = withDefaults(defineProps<Props>(), {
  duracionSegundos: 179,
});

const emit = defineEmits<{
  (e: 'timeout'): void;
}>();

const segundosRestantes = ref<number>(props.duracionSegundos);
let temporizador: ReturnType<typeof setInterval> | null = null;

const tiempoFormateado = computed<string>(() => {
  const minutos = Math.floor(segundosRestantes.value / 60);
  const segundos = segundosRestantes.value % 60;
  return `${minutos}:${segundos.toString().padStart(2, '0')}`;
});

function detenerTemporizador(): void {
  if (temporizador !== null) {
    clearInterval(temporizador);
    temporizador = null;
  }
}

function iniciarTemporizador(): void {
  detenerTemporizador();
  segundosRestantes.value = props.duracionSegundos;

  temporizador = setInterval(() => {
    if (segundosRestantes.value > 0) {
      segundosRestantes.value -= 1;
    }

    if (segundosRestantes.value <= 0) {
      detenerTemporizador();
      emit('timeout');
    }
  }, 1000);
}

watch(
  () => props.visible,
  (estaVisible) => {
    if (estaVisible) {
      iniciarTemporizador();
    } else {
      detenerTemporizador();
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  detenerTemporizador();
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="pago-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pago-modal-titulo"
      aria-describedby="pago-modal-subtitulo"
    >
      <div class="pago-modal-card">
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

        <h2 id="pago-modal-titulo" class="pago-modal-titulo">
          El pago esta siendo procesado
        </h2>

        <p id="pago-modal-subtitulo" class="pago-modal-subtitulo">
          Flow está procesando tu pago.
        </p>

        <div class="countdown-pill" aria-live="polite">
          {{ tiempoFormateado }}
        </div>

        <p class="security-caption">
          Conexión segura &middot; Verificado por Flow
        </p>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.pago-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background-color: var(--color-bg-overlay);
  backdrop-filter: blur(1.5px);
}

.pago-modal-card {
  width: 100%;
  max-width: 560px;
  min-height: 500px;
  padding: 56px 36px;
  background-color: var(--color-bg-surface);
  border: 1px solid var(--color-border);
  border-radius: 4px;
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: var(--font-family-base);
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
  stroke-dasharray: 118 277;
  stroke-dashoffset: 0;
}

.brand-wing-icon {
  width: 54px;
  height: 38px;
  z-index: 1;
}

.pago-modal-titulo {
  margin: 0 0 10px;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.pago-modal-subtitulo {
  margin: 0 0 20px;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-regular);
  line-height: var(--line-height-normal);
  color: var(--color-text-muted);
}

.countdown-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 240px;
  height: 38px;
  border-radius: 9999px;
  background-color: var(--color-text-secondary);
  color: var(--color-text-inverse);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--letter-spacing-wide);
}

.security-caption {
  margin: 26px 0 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-secondary);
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
  .pago-modal-card {
    min-height: 420px;
    padding: 40px 20px;
  }

  .pago-modal-titulo {
    font-size: 24px;
  }

  .countdown-pill {
    width: 200px;
  }
}
</style>