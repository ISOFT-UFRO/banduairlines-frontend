<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import { useRoute } from 'vue-router';
import BoletaElectronica, { type DatosBoleta } from '../../components/pagos/BoletaElectronica.vue';
import { aDatosBoleta } from '../../services/pagos/boleta';
import { ErrorPagos } from '../../services/pagos/http';
import { pagosService } from '../../services/pagos/pagosService';
import { obtenerTokenCompra } from '../../services/pagos/sesion';
import type { BoletaApi } from '../../types/pagos/pagos';

const route = useRoute();

/** Id numérico positivo de la query, o null si no viene, se repite o no es válido. */
function leerId(nombre: string): number | null {
  const valor = route.query[nombre];
  const id = typeof valor === 'string' ? Number(valor) : NaN;
  return Number.isInteger(id) && id > 0 ? id : null;
}

const reservaId = leerId('reservaId');
const boletaId = leerId('boletaId');
const compraToken = computed(() => obtenerTokenCompra(reservaId));

const boleta = shallowRef<BoletaApi | null>(null);
const datosBoleta = computed<DatosBoleta | null>(() => (boleta.value ? aDatosBoleta(boleta.value) : null));
const cargando = ref(false);
const error = ref('');
const descargando = ref(false);
const errorDescarga = ref('');

function mensaje(causa: unknown, respaldo: string): string {
  if (!(causa instanceof ErrorPagos)) return respaldo;
  if (causa.status === 401) return 'Inicia sesión para ver esta boleta.';
  if (causa.status === 403) return 'No tienes permiso para ver esta boleta.';
  if (causa.status === 404) return 'No encontramos una boleta para esta compra. Si acabas de pagar, espera unos segundos y vuelve a intentarlo.';
  return causa.message || respaldo;
}

async function cargar(): Promise<void> {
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

onMounted(cargar);
</script>

<template>
  <main class="boleta-page">
    <p v-if="cargando" class="estado-boleta" role="status">Cargando boleta…</p>
    <div v-else-if="error" class="estado-boleta" role="alert">
      <p>{{ error }}</p>
      <button v-if="reservaId !== null || boletaId !== null" type="button" class="btn-descargar" @click="cargar">
        Reintentar
      </button>
    </div>
    <template v-else-if="datosBoleta">
      <div class="boleta-actions no-print">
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
  background-color: #e5e7eb;
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
}

.boleta-actions {
  max-width: 960px;
  margin: 0 auto 16px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 16px;
}

.estado-boleta {
  max-width: 560px;
  margin: 48px auto;
  padding: 24px;
  border-radius: 8px;
  background-color: #ffffff;
  display: grid;
  justify-items: center;
  gap: 16px;
  text-align: center;
  color: #111827;
}

.estado-boleta p {
  margin: 0;
}

.error-descarga {
  margin: 0;
  color: #b42318;
  font-size: 14px;
}

.btn-descargar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding: 0 22px;
  border: none;
  border-radius: 9999px;
  background-color: #00449e;
  color: #ffffff;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-descargar:hover {
  background-color: #00357a;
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
    background-color: #ffffff;
  }
}
</style>
