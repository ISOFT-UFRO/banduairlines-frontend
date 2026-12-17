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
