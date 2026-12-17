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
