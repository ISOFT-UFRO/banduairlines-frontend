<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const leerQuery = (valor: unknown): string => {
  if (Array.isArray(valor)) {
    return typeof valor[0] === 'string' ? valor[0] : '';
  }
  return typeof valor === 'string' ? valor : '';
};

const reservaId = computed(() => leerQuery(route.query.reservaId) || 'RES-DEMO-1042');
const ordenMostrar = computed(() => leerQuery(route.query.orden) || 'FLW-2026-009481');

const montoNumerico = computed(() => {
  const raw = leerQuery(route.query.monto);
  const parsed = Number(raw);
  return raw && Number.isFinite(parsed) && parsed > 0 ? parsed : 189990;
});

const montoFormateado = computed(() => {
  return `$${montoNumerico.value.toLocaleString('es-CL')} CLP`;
});

const correoPagador = ref(leerQuery(route.query.email) || 'pasajero@banduairlines.cl');

const mediosPago = [
  {
    id: 'webpay',
    titulo: 'Webpay Plus (Débito / Crédito)',
    subtitulo: 'Redcompra, Visa, Mastercard, Amex',
  },
  {
    id: 'transferencia',
    titulo: 'Transferencia bancaria',
    subtitulo: 'Aprobación en línea simulada',
  },
  {
    id: 'prepago',
    titulo: 'Tarjeta prepago / MACH',
    subtitulo: 'Saldo disponible simulado',
  },
] as const;

type MedioPagoId = (typeof mediosPago)[number]['id'];

const medioSeleccionado = ref<MedioPagoId>('webpay');
const procesando = ref(false);
const mostrarPanelError = ref(false);
const segundosRestantes = ref(179);
const clicsOcultos = ref(0);

let timerInterval: number | null = null;
let timerProceso: number | null = null;
let timerClicks: number | null = null;

const tiempoFormateado = computed(() => {
  const min = Math.floor(segundosRestantes.value / 60);
  const seg = segundosRestantes.value % 60;
  return `${min}:${seg.toString().padStart(2, '0')}`;
});

const construirQuery = (estado?: string): Record<string, string> => {
  const query: Record<string, string> = {
    reservaId: reservaId.value,
    orden: ordenMostrar.value,
    monto: String(montoNumerico.value),
  };

  const correoLimpio = correoPagador.value.trim();
  if (correoLimpio) {
    query.email = correoLimpio;
  }
  if (estado) {
    query.estado = estado;
  }
  const codigo = leerQuery(route.query.codigo);
if (codigo) {
  query.codigo = codigo;
}
    if (leerQuery(route.query.mock) === 'true') {
  query.mock = 'true';
}

  return query;
};

const irAEscenario = (
  destino: '/pago/resultado' | '/pago/error' | '/pago/tiempo-agotado' | '/pago/boleta',
  estado?: string,
) => {
  mostrarPanelError.value = false;
  void router.push({
    path: destino,
    query: construirQuery(estado),
  });
};

const confirmarPago = () => {
  if (procesando.value) return;
  procesando.value = true;

  timerProceso = window.setTimeout(() => {
    irAEscenario('/pago/resultado', 'aprobado');
  }, 1200);
};

const cancelarPago = () => {
  irAEscenario('/pago/error', 'cancelado');
};

const manejarClicOculto = () => {
  clicsOcultos.value += 1;
  if (timerClicks !== null) {
    window.clearTimeout(timerClicks);
  }
  if (clicsOcultos.value >= 3) {
    clicsOcultos.value = 0;
    mostrarPanelError.value = !mostrarPanelError.value;
    return;
  }
  timerClicks = window.setTimeout(() => {
    clicsOcultos.value = 0;
  }, 800);
};

const manejarAtajoTeclado = (event: KeyboardEvent) => {
  if (event.altKey && event.shiftKey && event.key.toLowerCase() === 'e') {
    event.preventDefault();
    mostrarPanelError.value = !mostrarPanelError.value;
  }
};

onMounted(() => {
  window.addEventListener('keydown', manejarAtajoTeclado);
  timerInterval = window.setInterval(() => {
    if (segundosRestantes.value > 0) {
      segundosRestantes.value -= 1;
    } else if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }, 1000);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', manejarAtajoTeclado);
  if (timerInterval !== null) window.clearInterval(timerInterval);
  if (timerProceso !== null) window.clearTimeout(timerProceso);
  if (timerClicks !== null) window.clearTimeout(timerClicks);
});
</script>

<template>
  <main class="flow-mock-page">
    <section class="flow-card" aria-label="Pasarela de pago simulada">
      <header class="flow-header">
        <div class="flow-brand">
          <span class="flow-logo-dot" aria-hidden="true"></span>
          <span class="flow-brand-text">flow</span>
          <span class="flow-badge">Sandbox Mock</span>
        </div>
        <div class="flow-timer" aria-live="polite">
          Expira en <strong>{{ tiempoFormateado }}</strong>
        </div>
      </header>

      <div class="flow-body">
        <aside class="resumen-compra">
          <p class="resumen-eyebrow">Comercio adherido</p>
          <h1 class="comercio-nombre">BanduAirlines</h1>

          <dl class="resumen-lista">
            <div class="resumen-fila">
              <dt>Orden de pago</dt>
              <dd>{{ ordenMostrar }}</dd>
            </div>
            <div class="resumen-fila">
              <dt>Reserva</dt>
              <dd>{{ reservaId }}</dd>
            </div>
          </dl>

          <div class="monto-box">
            <span class="monto-label">Total a pagar</span>
            <strong class="monto-valor">{{ montoFormateado }}</strong>
          </div>
        </aside>

        <form class="pago-form" @submit.prevent="confirmarPago">
          <h2 class="section-title">Selecciona tu medio de pago</h2>

          <div class="medios-lista" role="radiogroup" aria-label="Medios de pago">
            <label
              v-for="medio in mediosPago"
              :key="medio.id"
              class="medio-opcion"
              :class="{ 'medio-activo': medioSeleccionado === medio.id }"
            >
              <input
                v-model="medioSeleccionado"
                type="radio"
                name="medio-pago"
                :value="medio.id"
                :disabled="procesando"
              />
              <div class="medio-info">
                <span class="medio-titulo">{{ medio.titulo }}</span>
                <span class="medio-subtitulo">{{ medio.subtitulo }}</span>
              </div>
            </label>
          </div>

          <div class="campo-email">
            <label for="flow-mock-email">Correo para comprobante</label>
            <input
              id="flow-mock-email"
              v-model="correoPagador"
              type="email"
              required
              autocomplete="email"
              placeholder="tu-correo@ejemplo.cl"
              :disabled="procesando"
            />
          </div>

          <button type="submit" class="btn-pagar" :disabled="procesando">
            <span v-if="procesando" class="btn-spinner" aria-hidden="true"></span>
            <span>{{ procesando ? 'Procesando pago...' : `Pagar ${montoFormateado}` }}</span>
          </button>

          <button
            type="button"
            class="btn-cancelar"
            :disabled="procesando"
            @click="cancelarPago"
          >
            Cancelar y volver al comercio
          </button>
        </form>
      </div>

      <footer class="flow-footer">
        <p class="footer-texto" @click="manejarClicOculto">
          Transacción simulada · Entorno de desarrollo local BanduAirlines
        </p>
      </footer>
    </section>

    <button
      type="button"
      class="qa-trigger-oculto"
      aria-label="Mostrar controles de prueba"
      @click="mostrarPanelError = !mostrarPanelError"
    >
      •
    </button>

    <aside
      v-if="mostrarPanelError"
      class="qa-panel"
      aria-label="Simulador oculto de escenarios"
    >
      <div class="qa-panel-header">
        <strong>Escenarios de prueba (Demo)</strong>
        <button
          type="button"
          class="qa-cerrar"
          aria-label="Cerrar panel"
          @click="mostrarPanelError = false"
        >
          ×
        </button>
      </div>
      <div class="qa-acciones">
        <button
          type="button"
          class="qa-btn qa-btn-ok"
          @click="irAEscenario('/pago/resultado', 'aprobado')"
        >
          Flujo feliz (Aprobado)
        </button>
        <button
          type="button"
          class="qa-btn qa-btn-error"
          @click="irAEscenario('/pago/error', 'rechazado')"
        >
          Error de procesamiento
        </button>
        <button
          type="button"
          class="qa-btn qa-btn-timeout"
          @click="irAEscenario('/pago/tiempo-agotado', 'timeout')"
        >
          Tiempo agotado
        </button>
        <button
          type="button"
          class="qa-btn qa-btn-neutral"
          @click="irAEscenario('/pago/boleta', 'aprobado')"
        >
          Saltar directo a Boleta
        </button>
      </div>
    </aside>
  </main>
</template>

<style scoped>
.flow-mock-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: var(--color-bg-page);
  font-family: var(--font-family-base);
  color: var(--color-text-primary);
  position: relative;
}

.flow-card {
  width: 100%;
  max-width: 820px;
  background: var(--color-bg-surface);
  border-radius: 16px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.flow-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 28px;
  background: var(--color-text-primary);
  color: var(--color-text-inverse);
  gap: 12px;
  flex-wrap: wrap;
}

.flow-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.flow-logo-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-accent), var(--color-primary));
}

.flow-brand-text {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
}

.flow-badge {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  padding: 3px 8px;
  border-radius: 999px;
  background: rgb(43 109 232 / 25%);
  color: var(--color-info-bg);
}

.flow-timer {
  font-size: var(--font-size-sm);
  color: var(--color-info-border);
}

.flow-timer strong {
  color: var(--color-text-inverse);
  font-variant-numeric: tabular-nums;
}

.flow-body {
  display: grid;
  grid-template-columns: 1fr 1.35fr;
  gap: 28px;
  padding: 28px;
}

.resumen-compra {
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: 12px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
}

.resumen-eyebrow {
  margin: 0;
  font-size: var(--font-size-xs);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-text-muted);
}

.comercio-nombre {
  margin: 4px 0 0;
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
}

.resumen-lista {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.resumen-fila {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: var(--font-size-sm);
  border-bottom: 1px dashed var(--color-border-strong);
  padding-bottom: 8px;
}

.resumen-fila dt {
  color: var(--color-text-muted);
}

.resumen-fila dd {
  margin: 0;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.monto-box {
  background: var(--color-primary);
  color: var(--color-text-inverse);
  border-radius: 10px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.monto-label {
  font-size: var(--font-size-xs);
  opacity: 0.9;
}

.monto-valor {
  font-size: var(--font-size-xl);
  font-variant-numeric: tabular-nums;
}

.pago-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-title {
  margin: 0;
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
}

.medios-lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.medio-opcion {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border: 1.5px solid var(--color-border-strong);
  border-radius: 10px;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.medio-opcion:hover {
  border-color: var(--color-accent);
}

.medio-activo {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
}

.medio-opcion input[type='radio'] {
  margin-top: 3px;
  accent-color: var(--color-primary);
}

.medio-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.medio-titulo {
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-sm);
}

.medio-subtitulo {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.campo-email {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.campo-email label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.campo-email input {
  padding: 10px 12px;
  border: 1.5px solid var(--color-border-strong);
  border-radius: 8px;
  font-size: var(--font-size-base);
  color: var(--color-text-primary);
}

.campo-email input:focus {
  outline: none;
  border-color: var(--color-border-focus);
  box-shadow: 0 0 0 3px rgb(0 91 234 / 15%);
}

.btn-pagar {
  margin-top: 4px;
  width: 100%;
  padding: 13px 16px;
  border: none;
  border-radius: 10px;
  background: var(--color-primary);
  color: var(--color-text-inverse);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  transition: background-color 0.15s ease;
}

.btn-pagar:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.btn-pagar:disabled {
  opacity: 0.75;
  cursor: wait;
}

.btn-spinner {
  width: 16px;
  height: 16px;
  border: 2.5px solid rgb(255 255 255 / 35%);
  border-top-color: var(--color-text-inverse);
  border-radius: 50%;
  animation: girar 0.7s linear infinite;
}

.btn-cancelar {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--color-border-strong);
  border-radius: 10px;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.btn-cancelar:hover:not(:disabled) {
  background: var(--color-bg-subtle);
  color: var(--color-text-primary);
}

.flow-footer {
  border-top: 1px solid var(--color-border);
  padding: 12px 24px;
  text-align: center;
  background: var(--color-bg-subtle);
}

.footer-texto {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  user-select: none;
}

.qa-trigger-oculto {
  position: fixed;
  right: 12px;
  bottom: 12px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid var(--color-border-strong);
  background: var(--color-bg-surface);
  color: var(--color-text-secondary);
  opacity: 0.15;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-base);
  line-height: 1;
  transition: opacity 0.2s ease;
}

.qa-trigger-oculto:hover,
.qa-trigger-oculto:focus-visible {
  opacity: 0.9;
}

.qa-panel {
  position: fixed;
  right: 16px;
  bottom: 44px;
  width: 240px;
  background: var(--color-text-primary);
  color: var(--color-text-inverse);
  border-radius: 12px;
  padding: 14px;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--color-border-strong);
  z-index: 50;
}

.qa-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: var(--font-size-xs);
}

.qa-cerrar {
  border: none;
  background: transparent;
  color: var(--color-info-border);
  font-size: var(--font-size-md);
  cursor: pointer;
  padding: 0 4px;
}

.qa-acciones {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qa-btn {
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: 8px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  text-align: left;
  color: var(--color-text-inverse);
}

.qa-btn-ok {
  background: var(--color-success);
}

.qa-btn-error {
  background: var(--color-danger);
}

.qa-btn-timeout {
  background: var(--color-warning);
}

.qa-btn-neutral {
  background: var(--color-text-secondary);
}

@keyframes girar {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 720px) {
  .flow-body {
    grid-template-columns: 1fr;
    padding: 20px;
  }
}
</style>