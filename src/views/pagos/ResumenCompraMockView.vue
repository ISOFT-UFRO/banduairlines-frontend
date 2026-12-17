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
    query: { reservaId: RESERVA_ID_DEMO },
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
