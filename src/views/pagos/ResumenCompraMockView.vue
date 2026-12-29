<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import PagoProcesandoModal from '../../components/pagos/PagoProcesandoModal.vue';

const router = useRouter();

const RESERVA_ID_DEMO = '1042';
const CODIGO_RESERVA_DEMO = 'K7M4QX';
const ORDEN_FLOW_DEMO = 'FLW-2026-009481';
const EMAIL_CONTACTO_DEMO = 'camila.rojas@correo.cl';
const DELAY_MODAL_MS = 2800;

interface PasajeroResumen {
  nombre: string;
  documento: string;
  asiento: string;
  adicionales: string;
}

const pasajeros: PasajeroResumen[] = [
  {
    nombre: 'Camila Rojas Pérez',
    documento: 'RUT 18.456.237-K',
    asiento: '12C',
    adicionales: '1 maleta 23 kg',
  },
  {
    nombre: 'Sofía Rojas Pérez',
    documento: 'RUT 25.103.448-6',
    asiento: '13C',
    adicionales: 'Sin adicionales',
  },
  {
    nombre: 'Tomás Rojas Pérez',
    documento: 'RUT 19.874.112-3',
    asiento: '12D',
    adicionales: 'Sin adicionales',
  },
];

const subtotalTarifa = 148000;
const tasasYCargos = 24600;
const totalAsientos = 19500;
const totalEquipaje = 22000;
const subtotalBase = subtotalTarifa + tasasYCargos + totalAsientos + totalEquipaje;

const segundosReserva = ref(8 * 60 + 41);
const codigoPromo = ref('');
const descuentoCLP = ref(0);
const mensajePromo = ref('');
const errorPromo = ref('');
const mostrandoModalPago = ref(false);
const notaEdicion = ref('');

let timerReserva: ReturnType<typeof setInterval> | null = null;
let timerRedireccion: ReturnType<typeof setTimeout> | null = null;

const tiempoReservaFormateado = computed<string>(() => {
  const minutos = Math.floor(segundosReserva.value / 60);
  const segundos = segundosReserva.value % 60;
  return `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
});

const totalCLP = computed<number>(() => Math.max(0, subtotalBase - descuentoCLP.value));

const formatearCLP = (valor: number): string => {
  return `$${valor.toLocaleString('es-CL')}`;
};

const totalFormateado = computed<string>(() => `CLP ${formatearCLP(totalCLP.value)}`);

function aplicarCodigoPromo(): void {
  const codigo = codigoPromo.value.trim().toUpperCase();
  errorPromo.value = '';
  mensajePromo.value = '';

  if (!codigo) {
    descuentoCLP.value = 0;
    errorPromo.value = 'Ingresa un código promocional.';
    return;
  }

  if (codigo === 'VERANO26') {
    descuentoCLP.value = 10000;
    mensajePromo.value = 'Código VERANO26 aplicado (-$10.000).';
    return;
  }

  descuentoCLP.value = 0;
  errorPromo.value = 'Código no válido en la demo. Prueba con VERANO26.';
}

function mostrarAvisoMock(seccion: string): void {
  notaEdicion.value = `En la demo mock, la edición de "${seccion}" no realiza cambios.`;
}

function construirQueryFlujo(): Record<string, string> {
  return {
    reservaId: RESERVA_ID_DEMO,
    codigo: CODIGO_RESERVA_DEMO,
    orden: ORDEN_FLOW_DEMO,
    monto: String(totalCLP.value),
    email: EMAIL_CONTACTO_DEMO,
    mock: 'true',
  };
}

function continuarAlPago(): void {
  if (mostrandoModalPago.value) return;
  mostrandoModalPago.value = true;

  timerRedireccion = setTimeout(() => {
    timerRedireccion = null;
    mostrandoModalPago.value = false;
    void router.push({
      path: '/pago/redireccionando',
      query: construirQueryFlujo(),
    });
  }, DELAY_MODAL_MS);
}

function manejarTimeoutPago(): void {
  if (timerRedireccion !== null) {
    clearTimeout(timerRedireccion);
    timerRedireccion = null;
  }
  mostrandoModalPago.value = false;
  void router.push({
    path: '/pago/tiempo-agotado',
    // Se conserva mock=true para que "Volver a intentar" regrese al resumen mock y no al flujo real.
    query: construirQueryFlujo(),
  });
}

function volver(): void {
  if (window.history.length > 1) {
    router.back();
  } else {
    void router.push('/');
  }
}

onMounted(() => {
  timerReserva = setInterval(() => {
    if (segundosReserva.value > 0) {
      segundosReserva.value -= 1;
    } else if (timerReserva !== null) {
      clearInterval(timerReserva);
      timerReserva = null;
    }
  }, 1000);
});

onUnmounted(() => {
  if (timerReserva !== null) {
    clearInterval(timerReserva);
    timerReserva = null;
  }
  if (timerRedireccion !== null) {
    clearTimeout(timerRedireccion);
    timerRedireccion = null;
  }
});
</script>

<template>
  <main class="resumen-page">
    <div class="resumen-container">
      <nav class="stepper-bar" aria-label="Progreso de compra">
        <ol class="stepper-list">
          <li class="stepper-item stepper-done">
            <span class="step-circle step-check" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none">
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 5"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
            <span>Pasajeros</span>
          </li>
          <li class="stepper-line" aria-hidden="true"></li>
          <li class="stepper-item stepper-done">
            <span class="step-circle step-check" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none">
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 5"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
            <span>Asientos</span>
          </li>
          <li class="stepper-line" aria-hidden="true"></li>
          <li class="stepper-item stepper-done">
            <span class="step-circle step-check" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none">
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 5"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
            <span>Equipaje</span>
          </li>
          <li class="stepper-line stepper-line-active" aria-hidden="true"></li>
          <li class="stepper-item stepper-active" aria-current="step">
            <span class="step-circle step-number">4</span>
            <span>Resumen</span>
          </li>
        </ol>

        <div class="hold-timer" aria-live="polite">
          <svg class="timer-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.6" />
            <path
              d="M10 6V10.2L12.8 11.8"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
            />
          </svg>
          <span>Tu selección se mantiene por <strong>{{ tiempoReservaFormateado }}</strong></span>
        </div>
      </nav>

      <div class="resumen-grid">
        <div class="resumen-main">
          <header class="page-header">
            <h1 class="page-title">Revisa y confirma tu compra</h1>
            <p class="page-subtitle">Verifica que todo esté correcto antes de ir al pago.</p>
          </header>

          <p v-if="notaEdicion" class="aviso-mock" role="status">{{ notaEdicion }}</p>

          <section class="info-card">
            <div class="card-head">
              <h2 class="card-title">Vuelo</h2>
              <button type="button" class="link-btn" @click="mostrarAvisoMock('Vuelo')">
                Cambiar
              </button>
            </div>
            <p class="vuelo-linea">
              SCL 07:15 → PMC 09:00 · Miércoles 14 de octubre de 2026 · BD 204 · Directo
            </p>
            <p class="vuelo-tarifa">Tarifa Light: artículo personal y bolso de mano de 10 kg</p>
          </section>

          <section class="info-card">
            <div class="card-head">
              <h2 class="card-title">Pasajeros, asientos y equipaje</h2>
              <button
                type="button"
                class="link-btn"
                @click="mostrarAvisoMock('Pasajeros, asientos y equipaje')"
              >
                Editar
              </button>
            </div>
            <div class="tabla-wrapper">
              <table class="pasajeros-table">
                <thead>
                  <tr>
                    <th>PASAJERO</th>
                    <th>DOCUMENTO</th>
                    <th>ASIENTO</th>
                    <th>ADICIONALES</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="pasajero in pasajeros" :key="pasajero.documento">
                    <td>{{ pasajero.nombre }}</td>
                    <td>{{ pasajero.documento }}</td>
                    <td>{{ pasajero.asiento }}</td>
                    <td
                      :class="{
                        'texto-suave': pasajero.adicionales === 'Sin adicionales',
                      }"
                    >
                      {{ pasajero.adicionales }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="info-card">
            <div class="card-head">
              <h2 class="card-title">Contacto</h2>
              <button type="button" class="link-btn" @click="mostrarAvisoMock('Contacto')">
                Editar
              </button>
            </div>
            <p class="contacto-linea">{{ EMAIL_CONTACTO_DEMO }} · +56 9 1234 5678</p>
          </section>

          <section class="info-card">
            <div class="promo-title-row">
              <svg class="promo-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M3 9V7C3 5.9 3.9 5 5 5H19C20.1 5 21 5.9 21 7V9C19.34 9 18 10.34 18 12C18 13.66 19.34 15 21 15V17C21 18.1 20.1 19 19 19H5C3.9 19 3 18.1 3 17V15C4.66 15 6 13.66 6 12C6 10.34 4.66 9 3 9Z"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linejoin="round"
                />
                <path
                  d="M9.5 14.5L14.5 9.5"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                />
              </svg>
              <h2 class="card-title">¿Tienes un código promocional?</h2>
            </div>

            <form class="promo-form" @submit.prevent="aplicarCodigoPromo">
              <div class="promo-input-group">
                <label for="codigo-promo">Código</label>
                <input
                  id="codigo-promo"
                  v-model="codigoPromo"
                  type="text"
                  placeholder="Ej: VERANO26"
                  autocomplete="off"
                />
              </div>
              <button type="submit" class="btn-outline">Aplicar</button>
            </form>

            <p v-if="mensajePromo" class="promo-ok" role="status">{{ mensajePromo }}</p>
            <p v-if="errorPromo" class="promo-error" role="alert">{{ errorPromo }}</p>
          </section>

          <div class="volver-row">
            <button type="button" class="btn-outline btn-volver" @click="volver">Volver</button>
          </div>
        </div>

        <aside class="resumen-sidebar">
          <div class="total-card">
            <h2 class="total-title">Detalle del total</h2>

            <dl class="detalle-lista">
              <div class="detalle-fila">
                <dt>Tarifa Light × 2 adultos + 1 menor</dt>
                <dd>{{ formatearCLP(subtotalTarifa) }}</dd>
              </div>
              <div class="detalle-fila">
                <dt>Tasas y cargos</dt>
                <dd>{{ formatearCLP(tasasYCargos) }}</dd>
              </div>
              <div class="detalle-fila">
                <dt>Asientos 12C, 12D y 13C</dt>
                <dd>{{ formatearCLP(totalAsientos) }}</dd>
              </div>
              <div class="detalle-fila">
                <dt>Maleta 23 kg × 1</dt>
                <dd>{{ formatearCLP(totalEquipaje) }}</dd>
              </div>
              <div v-if="descuentoCLP > 0" class="detalle-fila detalle-descuento">
                <dt>Descuento (VERANO26)</dt>
                <dd>-{{ formatearCLP(descuentoCLP) }}</dd>
              </div>
            </dl>

            <div class="total-divider"></div>

            <div class="total-pagar-row">
              <span class="total-pagar-label">Total a pagar</span>
              <strong class="total-pagar-valor">{{ totalFormateado }}</strong>
            </div>

            <button
              type="button"
              class="btn-continuar"
              :disabled="mostrandoModalPago"
              @click="continuarAlPago"
            >
              <svg class="btn-card-icon" viewBox="0 0 24 18" fill="none" aria-hidden="true">
                <rect
                  x="1.25"
                  y="1.25"
                  width="21.5"
                  height="15.5"
                  rx="2.5"
                  stroke="currentColor"
                  stroke-width="1.8"
                />
                <line x1="1.25" y1="6.25" x2="22.75" y2="6.25" stroke="currentColor" stroke-width="1.8" />
              </svg>
              <span>Continuar al pago</span>
            </button>

            <p class="legal-note">
              Pagarás en una plataforma segura. Al continuar aceptas las condiciones de la tarifa
              Light.
            </p>
          </div>
        </aside>
      </div>
    </div>

    <PagoProcesandoModal
      :visible="mostrandoModalPago"
      :duracion-segundos="179"
      @timeout="manejarTimeoutPago"
    />
  </main>
</template>

<style scoped>
.resumen-page {
  min-height: 100vh;
  background-color: var(--color-bg-muted);
  padding: 28px 16px 48px;
  box-sizing: border-box;
  font-family: var(--font-family-base);
  color: var(--color-text-primary);
}

.resumen-container {
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
}

.stepper-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 14px 24px;
  margin-bottom: 28px;
  background-color: var(--color-bg-surface);
  border-radius: 14px;
  box-shadow: var(--shadow-sm);
  flex-wrap: wrap;
}

.stepper-list {
  display: flex;
  align-items: center;
  gap: 10px;
  list-style: none;
  margin: 0;
  padding: 0;
  flex-wrap: wrap;
}

.stepper-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.stepper-active {
  color: var(--color-secondary);
  font-weight: var(--font-weight-bold);
}

.step-circle {
  width: 26px;
  height: 26px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.step-check {
  background-color: var(--color-success-bg);
  color: var(--color-success);
}

.step-check svg {
  width: 14px;
  height: 14px;
}

.step-number {
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
}

.stepper-line {
  width: 36px;
  height: 1.5px;
  background-color: var(--color-border-strong);
}

.stepper-line-active {
  background-color: var(--color-primary);
}

.hold-timer {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  border: 1px solid var(--color-primary);
  border-radius: 9999px;
  color: var(--color-primary);
  font-size: var(--font-size-sm);
  white-space: nowrap;
}

.hold-timer strong {
  color: var(--color-text-primary);
  font-variant-numeric: tabular-nums;
}

.timer-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--color-text-muted);
}

.resumen-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 310px;
  gap: 24px;
  align-items: start;
}

.resumen-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  margin-bottom: 4px;
}

.page-title {
  margin: 0 0 6px;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.page-subtitle {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.aviso-mock {
  margin: 0;
  padding: 10px 14px;
  border-radius: 8px;
  background-color: var(--color-warning-bg);
  color: var(--color-warning);
  font-size: var(--font-size-xs);
}

.info-card {
  background-color: var(--color-bg-surface);
  border-radius: 14px;
  padding: 20px 24px;
  box-shadow: var(--shadow-sm);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.card-title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.link-btn {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-primary);
  font-family: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-decoration: underline;
  cursor: pointer;
}

.vuelo-linea {
  margin: 0 0 4px;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.vuelo-tarifa {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.tabla-wrapper {
  overflow-x: auto;
}

.pasajeros-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);
}

.pasajeros-table thead th {
  padding: 0 12px 10px 0;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  text-align: left;
  color: var(--color-text-muted);
  border-bottom: 1px solid var(--color-border);
}

.pasajeros-table tbody td {
  padding: 10px 12px 4px 0;
  color: var(--color-text-primary);
  white-space: nowrap;
}

.texto-suave {
  color: var(--color-text-muted);
}

.contacto-linea {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.promo-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.promo-icon {
  width: 20px;
  height: 20px;
  color: var(--color-text-muted);
}

.promo-form {
  display: flex;
  align-items: flex-end;
  gap: 16px;
}

.promo-input-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.promo-input-group label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}

.promo-input-group input {
  width: 100%;
  padding: 8px 2px;
  border: none;
  border-bottom: 1.5px solid var(--color-border-strong);
  font-family: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  background: transparent;
  box-sizing: border-box;
}

.promo-input-group input:focus {
  outline: none;
  border-bottom-color: var(--color-border-focus);
}

.promo-ok {
  margin: 10px 0 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-success);
}

.promo-error {
  margin: 10px 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-danger);
}

.btn-outline {
  height: 40px;
  padding: 0 28px;
  border: 1.5px solid var(--color-primary);
  border-radius: 9999px;
  background-color: var(--color-bg-surface);
  color: var(--color-primary);
  font-family: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-outline:hover {
  background-color: var(--color-primary-soft);
}

.volver-row {
  margin-top: 6px;
}

.btn-volver {
  padding: 0 34px;
}

.total-card {
  background-color: var(--color-bg-surface);
  border-radius: 16px;
  padding: 24px 22px;
  box-shadow: var(--shadow-md);
  position: sticky;
  top: 24px;
}

.total-title {
  margin: 0 0 16px;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.detalle-lista {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.detalle-fila {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.detalle-fila dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.detalle-descuento {
  color: var(--color-success);
  font-weight: var(--font-weight-semibold);
}

.total-divider {
  margin: 16px 0 14px;
  border-top: 1px solid var(--color-border);
}

.total-pagar-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 18px;
}

.total-pagar-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.total-pagar-valor {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-secondary);
  font-variant-numeric: tabular-nums;
}

.btn-continuar {
  width: 100%;
  height: 46px;
  padding: 0 18px;
  border: none;
  border-radius: 9999px;
  background-color: var(--color-primary);
  color: var(--color-text-inverse);
  font-family: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  transition: background-color 0.15s ease;
}

.btn-continuar:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
}

.btn-continuar:disabled {
  opacity: 0.75;
  cursor: wait;
}

.btn-card-icon {
  width: 20px;
  height: 15px;
}

.legal-note {
  margin: 12px 0 0;
  font-size: var(--font-size-2xs);
  line-height: var(--line-height-normal);
  color: var(--color-text-muted);
}

@media (max-width: 880px) {
  .resumen-grid {
    grid-template-columns: 1fr;
  }

  .total-card {
    position: static;
  }
}

@media (max-width: 560px) {
  .stepper-line {
    display: none;
  }

  .promo-form {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>