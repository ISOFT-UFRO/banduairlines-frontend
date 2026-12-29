<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BoletaElectronica, { type DatosBoleta } from '../../components/pagos/BoletaElectronica.vue';
import { aDatosBoleta } from '../../services/pagos/boleta';
import { ErrorPagos } from '../../services/pagos/http';
import { pagosService } from '../../services/pagos/pagosService';
import { obtenerTokenCompra } from '../../services/pagos/sesion';
import type { BoletaApi } from '../../types/pagos/pagos';

const route = useRoute();
const router = useRouter();

/** Id numérico positivo de la query, o null si no viene, se repite o no es válido. */
function leerId(nombre: string): number | null {
  const valor = route.query[nombre];
  const id = typeof valor === 'string' ? Number(valor) : NaN;
  return Number.isInteger(id) && id > 0 ? id : null;
}

function leerTexto(nombre: string): string {
  const valor = route.query[nombre];
  if (Array.isArray(valor)) {
    return typeof valor[0] === 'string' ? valor[0] : '';
  }
  return typeof valor === 'string' ? valor : '';
}

const esMock = computed(() => leerTexto('mock') === 'true');
const reservaId = leerId('reservaId');
const boletaId = leerId('boletaId');
const compraToken = computed(() => obtenerTokenCompra(reservaId));

const boleta = shallowRef<BoletaApi | null>(null);
const cargando = ref(false);
const error = ref('');
const descargando = ref(false);
const errorDescarga = ref('');

function construirBoletaMock(): DatosBoleta {
  const rawMonto = Number(leerTexto('monto'));
  const totalCLP = Number.isFinite(rawMonto) && rawMonto > 0 ? Math.round(rawMonto) : 214100;
  const montoNetoCLP = Math.round(totalCLP / 1.19);
  const ivaCLP = totalCLP - montoNetoCLP;
  const ahora = new Date();

  const items: DatosBoleta['items'] = [
    {
      cantidad: 1,
      descripcion: 'Tarifa Light (2 adultos + 1 menor) · SCL → PMC · BD 204',
      pasajero: 'Camila, Sofía y Tomás Rojas Pérez',
      precioUnitarioCLP: 148000,
      montoCLP: 148000,
    },
    {
      cantidad: 1,
      descripcion: 'Tasas y cargos aeronáuticos',
      pasajero: '',
      precioUnitarioCLP: 24600,
      montoCLP: 24600,
    },
    {
      cantidad: 3,
      descripcion: 'Selección de asientos (12C, 12D y 13C)',
      pasajero: '',
      precioUnitarioCLP: 6500,
      montoCLP: 19500,
    },
    {
      cantidad: 1,
      descripcion: 'Equipaje adicional (Maleta 23 kg)',
      pasajero: 'Camila Rojas Pérez',
      precioUnitarioCLP: 22000,
      montoCLP: 22000,
    },
  ];

  const diferencia = totalCLP - 214100;
  if (diferencia < 0) {
    items.push({
      cantidad: 1,
      descripcion: 'Descuento código promocional',
      pasajero: '',
      precioUnitarioCLP: diferencia,
      montoCLP: diferencia,
    });
  } else if (diferencia > 0) {
    items.push({
      cantidad: 1,
      descripcion: 'Ajuste de reserva / servicios adicionales',
      pasajero: '',
      precioUnitarioCLP: diferencia,
      montoCLP: diferencia,
    });
  }

  return {
    rutEmisor: '77.123.456-7',
    numeroBoleta: 2458731,
    fechaEmision: ahora.toLocaleDateString('es-CL'),
    horaEmision: ahora.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
    formaEmision: 'Electrónica',
    receptorNombre: 'ROJAS PÉREZ, CAMILA',
    receptorRut: '18.456.237-K',
    receptorDireccion: 'Avenida Alemania 0420, Temuco',
    codigoReserva: (leerTexto('codigo') || 'K7M4QX').toUpperCase(),
    itinerario: [
      {
        origen: 'SCL',
        destino: 'PMC',
        fechaHora: '14 oct 2026 · 07:15 - 09:00',
        vuelo: 'BD 204',
        estado: 'Confirmado',
      },
    ],
    condicionTarifa: 'NO REEMBOLSABLE',
    billeteIata: '900-2458731042',
    items,
    montoNetoCLP,
    ivaCLP,
    totalCLP,
    formaPago: 'Flow · Webpay Plus',
    ordenFlow: leerTexto('orden') || 'FLW-2026-009481',
    estadoPago: 'APROBADO',
  };
}

const datosBoleta = computed<DatosBoleta | null>(() => {
  if (esMock.value) return construirBoletaMock();
  return boleta.value ? aDatosBoleta(boleta.value) : null;
});

function mensaje(causa: unknown, respaldo: string): string {
  if (!(causa instanceof ErrorPagos)) return respaldo;
  if (causa.status === 401) return 'Inicia sesión para ver esta boleta.';
  if (causa.status === 403) return 'No tienes permiso para ver esta boleta.';
  if (causa.status === 404) {
    return 'No encontramos una boleta para esta compra. Si acabas de pagar, espera unos segundos y vuelve a intentarlo.';
  }
  return causa.message || respaldo;
}

async function cargar(): Promise<void> {
  if (esMock.value) {
    cargando.value = false;
    error.value = '';
    return;
  }
  if (reservaId === null && boletaId === null) {
    error.value = 'No indicaste qué boleta quieres ver.';
    return;
  }
  cargando.value = true;
  error.value = '';
  try {
    boleta.value = reservaId !== null
      ? await pagosService.obtenerBoletaPorReserva(reservaId, compraToken.value)
      : await pagosService.obtenerBoleta(boletaId as number);
  } catch (causa) {
    error.value = mensaje(causa, 'No pudimos cargar la boleta.');
  } finally {
    cargando.value = false;
  }
}

async function descargarBoleta(): Promise<void> {
  if (esMock.value) {
    window.print();
    return;
  }
  if (!boleta.value || descargando.value) return;
  descargando.value = true;
  errorDescarga.value = '';
  try {
    const pdf = await pagosService.descargarPdf(boleta.value.boletaId, compraToken.value);
    const url = URL.createObjectURL(pdf);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `boleta-${boleta.value.numeroBoleta}.pdf`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch (causa) {
    errorDescarga.value = mensaje(causa, 'No pudimos descargar la boleta.');
  } finally {
    descargando.value = false;
  }
}

function volver(): void {
  void router.push({
    path: '/pago/confirmado-mock',
    query: route.query,
  });
}

onMounted(cargar);
</script>

<template>
  <main class="boleta-page">
    <p v-if="cargando" class="estado-boleta" role="status">Cargando boleta…</p>
    <div v-else-if="error" class="estado-boleta" role="alert">
      <p>{{ error }}</p>
      <button
        v-if="reservaId !== null || boletaId !== null"
        type="button"
        class="btn-descargar"
        @click="cargar"
      >
        Reintentar
      </button>
    </div>
    <template v-else-if="datosBoleta">
      <div class="boleta-actions no-print">
        <button v-if="esMock" type="button" class="btn-volver-mock" @click="volver">
          Volver a la reserva
        </button>
        <p v-if="errorDescarga" class="error-descarga" role="alert">{{ errorDescarga }}</p>
        <button type="button" class="btn-descargar" :disabled="descargando" @click="descargarBoleta">
          <svg
            class="btn-icon"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M12 4V16M12 16L7 11M12 16L17 11M5 20H19"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>{{ descargando ? 'Descargando…' : 'Descargar comprobante' }}</span>
        </button>
      </div>

      <BoletaElectronica :boleta="datosBoleta" />
    </template>
  </main>
</template>

<style scoped>
.boleta-page {
  min-height: 100vh;
  padding: 24px 16px 40px;
  background-color: var(--color-bg-muted);
  box-sizing: border-box;
  font-family: var(--font-family-base);
}

.boleta-actions {
  max-width: 960px;
  margin: 0 auto 16px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.estado-boleta {
  max-width: 560px;
  margin: 48px auto;
  padding: 24px;
  border-radius: 8px;
  background-color: var(--color-bg-surface);
  display: grid;
  justify-items: center;
  gap: 16px;
  text-align: center;
  color: var(--color-text-primary);
}

.estado-boleta p {
  margin: 0;
}

.error-descarga {
  margin: 0;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.btn-volver-mock {
  margin-right: auto;
  height: 42px;
  padding: 0 20px;
  border: 1.5px solid var(--color-primary);
  border-radius: 9999px;
  background-color: var(--color-bg-surface);
  color: var(--color-primary);
  font-family: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.btn-volver-mock:hover {
  background-color: var(--color-primary-soft);
}

.btn-descargar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding: 0 22px;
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

.btn-descargar:hover {
  background-color: var(--color-primary-hover);
}

.btn-descargar:disabled {
  opacity: 0.7;
  cursor: wait;
}

.btn-icon {
  width: 18px;
  height: 18px;
}

@media print {
  .no-print {
    display: none !important;
  }

  .boleta-page {
    padding: 0;
    background-color: var(--color-bg-surface);
  }
}
</style>