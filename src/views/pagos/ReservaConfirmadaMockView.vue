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
