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
  background-color: #d8dade;
  padding: 40px 16px 56px;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
  color: #111827;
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
  background-color: #bbf7d0;
  color: #111827;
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
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #111827;
}

.confirmada-subtitle {
  margin: 0;
  font-size: 14px;
  color: #6b7280;
}

.reserva-card {
  background-color: #ffffff;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(15, 23, 42, 0.08);
  margin-bottom: 26px;
}

.codigo-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 24px 32px;
  background-color: #00449e;
  color: #ffffff;
  flex-wrap: wrap;
}

.codigo-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.codigo-eyebrow {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: #dbeafe;
}

.codigo-valor {
  font-size: 38px;
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: 0.08em;
}

.codigo-caption {
  font-size: 12.5px;
  color: #dbeafe;
}

.btn-copiar {
  height: 40px;
  padding: 0 26px;
  border: none;
  border-radius: 9999px;
  background-color: #ffffff;
  color: #00449e;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}

.btn-copiar:hover {
  background-color: #eff6ff;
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
  font-size: 20px;
  font-weight: 700;
  color: #111827;
}

.vuelo-meta {
  margin: 0;
  font-size: 13px;
  color: #6b7280;
}

.badge-pago {
  display: inline-flex;
  align-items: center;
  padding: 6px 16px;
  border-radius: 9999px;
  background-color: #bbf7d0;
  color: #166534;
  font-size: 12.5px;
  font-weight: 700;
}

.tabla-wrapper {
  overflow-x: auto;
  margin-bottom: 22px;
}

.pasajeros-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}

.pasajeros-table thead th {
  padding: 0 16px 8px 0;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-align: left;
  color: #6b7280;
}

.pasajeros-table tbody td {
  padding: 7px 16px 7px 0;
  color: #111827;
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
  font-size: 14px;
  font-weight: 700;
  color: #111827;
}

.total-valor {
  font-size: 22px;
  font-weight: 800;
  color: #00449e;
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
  background-color: #00449e;
  color: #ffffff;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: background-color 0.15s ease;
}

.btn-primario:hover {
  background-color: #00357a;
}

.btn-icon {
  width: 18px;
  height: 18px;
}

.btn-secundario {
  height: 44px;
  padding: 0 26px;
  border: 1.5px solid #00449e;
  border-radius: 9999px;
  background-color: #ffffff;
  color: #00449e;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-secundario:hover {
  background-color: #eff6ff;
}

.checkin-hint {
  font-size: 12.5px;
  color: #6b7280;
}

.cuenta-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 22px;
  border: 1.5px dashed #9ca3af;
  border-radius: 12px;
  font-size: 13px;
  color: #374151;
  flex-wrap: wrap;
}

.crear-cuenta-link {
  color: #00449e;
  font-weight: 700;
  text-decoration: underline;
  white-space: nowrap;
}

@media (max-width: 600px) {
  .confirmada-title {
    font-size: 24px;
  }

  .codigo-banner,
  .reserva-detalle {
    padding: 20px;
  }

  .codigo-valor {
    font-size: 30px;
  }
}
</style>