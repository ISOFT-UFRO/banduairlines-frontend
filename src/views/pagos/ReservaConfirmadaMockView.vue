<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const leerQuery = (valor: unknown): string => {
  if (Array.isArray(valor)) {
    return typeof valor[0] === 'string' ? valor[0] : '';
  }
  return typeof valor === 'string' ? valor : '';
};

const reservaId = computed(() => leerQuery(route.query.reservaId) || '1042');
const codigoReserva = computed(() => (leerQuery(route.query.codigo) || 'K7M4QX').toUpperCase());
const codigoEspaciado = computed(() => codigoReserva.value.split('').join(' '));
const ordenFlow = computed(() => leerQuery(route.query.orden) || 'FLW-2026-009481');
const emailContacto = computed(() => leerQuery(route.query.email) || 'camila.rojas@correo.cl');

const montoNumerico = computed<number>(() => {
  const raw = leerQuery(route.query.monto);
  const parsed = Number(raw);
  return raw && Number.isFinite(parsed) && parsed > 0 ? parsed : 214100;
});

const totalPagadoFormateado = computed<string>(() => {
  return `CLP $${montoNumerico.value.toLocaleString('es-CL')}`;
});

interface PasajeroConfirmado {
  nombre: string;
  asiento: string;
  equipaje: string;
}

const pasajeros: PasajeroConfirmado[] = [
  {
    nombre: 'Camila Rojas Pérez',
    asiento: '12C',
    equipaje: 'Bolso de mano + 1 maleta 23 kg',
  },
  {
    nombre: 'Tomás Rojas Pérez',
    asiento: '12D',
    equipaje: 'Bolso de mano',
  },
  {
    nombre: 'Sofía Rojas Pérez',
    asiento: '13C',
    equipaje: 'Bolso de mano',
  },
];

const copiado = ref(false);
let timerCopia: ReturnType<typeof setTimeout> | null = null;

async function copiarCodigo(): Promise<void> {
  try {
    await navigator.clipboard?.writeText(codigoReserva.value);
  } catch {
    // Fallback silencioso en entornos sin permiso de portapapeles.
  }
  copiado.value = true;
  if (timerCopia !== null) {
    clearTimeout(timerCopia);
  }
  timerCopia = setTimeout(() => {
    copiado.value = false;
    timerCopia = null;
  }, 2000);
}

function descargarComprobante(): void {
  void router.push({
    path: '/pago/boleta',
    query: {
      mock: 'true',
      reservaId: reservaId.value,
      codigo: codigoReserva.value,
      orden: ordenFlow.value,
      monto: String(montoNumerico.value),
      email: emailContacto.value,
    },
  });
}

function irACheckin(): void {
  void router.push('/checkin/formulario');
}

onUnmounted(() => {
  if (timerCopia !== null) {
    clearTimeout(timerCopia);
    timerCopia = null;
  }
});
</script>

<template>
  <main class="confirmada-page">
    <div class="confirmada-container">
      <header class="confirmada-header">
        <span class="check-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M5.5 12.5L10 17L18.5 7.5"
              stroke="currentColor"
              stroke-width="2.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <div>
          <h1 class="confirmada-title">Tu reserva está confirmada</h1>
          <p class="confirmada-subtitle">
            Enviamos el detalle y el comprobante a {{ emailContacto }}
          </p>
        </div>
      </header>

      <section class="reserva-card" aria-label="Detalle de reserva confirmada">
        <div class="codigo-banner">
          <div class="codigo-info">
            <span class="codigo-eyebrow">CÓDIGO DE RESERVA</span>
            <strong class="codigo-valor">{{ codigoEspaciado }}</strong>
            <span class="codigo-caption">Úsalo para hacer check-in y gestionar tu viaje.</span>
          </div>

          <button type="button" class="btn-copiar" @click="copiarCodigo">
            {{ copiado ? 'Código copiado' : 'Copiar código' }}
          </button>
        </div>

        <div class="reserva-detalle">
          <div class="vuelo-header">
            <div>
              <h2 class="vuelo-ruta">SCL 07:15 → PMC 09:00</h2>
              <p class="vuelo-meta">Miércoles 14 de octubre de 2026 · BD 204 · Tarifa Light</p>
            </div>
            <span class="badge-pago">Pago aprobado</span>
          </div>

          <div class="tabla-wrapper">
            <table class="pasajeros-table">
              <thead>
                <tr>
                  <th>PASAJERO</th>
                  <th>ASIENTO</th>
                  <th>EQUIPAJE</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="pasajero in pasajeros" :key="pasajero.asiento">
                  <td>{{ pasajero.nombre }}</td>
                  <td>{{ pasajero.asiento }}</td>
                  <td>{{ pasajero.equipaje }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="total-row">
            <span class="total-label">Total pagado</span>
            <strong class="total-valor">{{ totalPagadoFormateado }}</strong>
          </div>
        </div>
      </section>

      <div class="acciones-row">
        <button type="button" class="btn-primario" @click="descargarComprobante">
          <svg class="btn-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 4V15.5M12 15.5L7.5 11M12 15.5L16.5 11M5 19.5H19"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>Descargar comprobante</span>
        </button>

        <button type="button" class="btn-secundario" @click="irACheckin">
          Ir a check-in
        </button>

        <span class="checkin-hint">El check-in abre 48 horas antes del vuelo.</span>
      </div>

      <aside class="cuenta-banner">
        <span>¿Quieres ver este viaje en Mis Viajes? Crea una cuenta con tu correo.</span>
        <RouterLink to="/cuentas/registro" class="crear-cuenta-link">Crear cuenta</RouterLink>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.confirmada-page {
  min-height: 100vh;
  background-color: var(--color-bg-muted);
  padding: 40px 16px 56px;
  box-sizing: border-box;
  font-family: var(--font-family-base);
  color: var(--color-text-primary);
}

.confirmada-container {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
}

.confirmada-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.check-badge {
  width: 48px;
  height: 48px;
  border-radius: 9999px;
  background-color: var(--color-success-bg);
  color: var(--color-success);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.check-badge svg {
  width: 24px;
  height: 24px;
}

.confirmada-title {
  margin: 0 0 4px;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.confirmada-subtitle {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.reserva-card {
  background-color: var(--color-bg-surface);
  border-radius: 18px;
  overflow: hidden;
  box-shadow: var(--shadow-md);
  margin-bottom: 26px;
}

.codigo-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 24px 32px;
  background-color: var(--color-secondary);
  color: var(--color-text-inverse);
  flex-wrap: wrap;
}

.codigo-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.codigo-eyebrow {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-info-bg);
}

.codigo-valor {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-wide);
}

.codigo-caption {
  font-size: var(--font-size-xs);
  color: var(--color-info-bg);
}

.btn-copiar {
  height: 40px;
  padding: 0 26px;
  border: none;
  border-radius: 9999px;
  background-color: var(--color-bg-surface);
  color: var(--color-secondary);
  font-family: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}

.btn-copiar:hover {
  background-color: var(--color-primary-soft);
}

.reserva-detalle {
  padding: 26px 32px;
}

.vuelo-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.vuelo-ruta {
  margin: 0 0 4px;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.vuelo-meta {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.badge-pago {
  display: inline-flex;
  align-items: center;
  padding: 6px 16px;
  border-radius: 9999px;
  background-color: var(--color-success-bg);
  color: var(--color-success);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.tabla-wrapper {
  overflow-x: auto;
  margin-bottom: 22px;
}

.pasajeros-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);
}

.pasajeros-table thead th {
  padding: 0 16px 8px 0;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  text-align: left;
  color: var(--color-text-muted);
}

.pasajeros-table tbody td {
  padding: 7px 16px 7px 0;
  color: var(--color-text-primary);
  white-space: nowrap;
}

.total-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-top: 8px;
}

.total-label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.total-valor {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-secondary);
  font-variant-numeric: tabular-nums;
}

.acciones-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 22px;
  flex-wrap: wrap;
}

.btn-primario {
  height: 44px;
  padding: 0 24px;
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
  gap: 8px;
  transition: background-color 0.15s ease;
}

.btn-primario:hover {
  background-color: var(--color-primary-hover);
}

.btn-icon {
  width: 18px;
  height: 18px;
}

.btn-secundario {
  height: 44px;
  padding: 0 26px;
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

.btn-secundario:hover {
  background-color: var(--color-primary-soft);
}

.checkin-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.cuenta-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 22px;
  border: 1.5px dashed var(--color-border-strong);
  border-radius: 12px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  flex-wrap: wrap;
}

.crear-cuenta-link {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
  text-decoration: underline;
  white-space: nowrap;
}

@media (max-width: 600px) {
  .confirmada-title {
    font-size: var(--font-size-xl);
  }

  .codigo-banner,
  .reserva-detalle {
    padding: 20px;
  }

  .codigo-valor {
    font-size: var(--font-size-2xl);
  }
}
</style>