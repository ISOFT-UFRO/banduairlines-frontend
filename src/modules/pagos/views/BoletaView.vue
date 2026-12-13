<script setup lang="ts">
import { ref } from 'vue';
import BoletaElectronica, { type DatosBoleta } from '../components/BoletaElectronica.vue';

const datosBoleta = ref<DatosBoleta>({
  rutEmisor: '76.543.210-8',
  numeroBoleta: 2458731,
  fechaEmision: '26-09-2026',
  horaEmision: '21:52 hrs.',
  formaEmision: 'Venta Web',
  receptorNombre: 'MUÑOZ SOTO, JAVIERA FERNANDA',
  receptorRut: '18.245.673-4',
  receptorDireccion: 'Los Alerces 2140, Depto. 305, Providencia',
  codigoReserva: 'K7QX2M',
  itinerario: [
    {
      origen: 'TCO',
      destino: 'CUN',
      fechaHora: '14 NOV · 08:15 → 15:40',
      vuelo: 'BD 0482',
      estado: 'OK',
    },
    {
      origen: 'CUN',
      destino: 'TCO',
      fechaHora: '21 NOV · 22:40 → 11:55',
      vuelo: 'BD 0483',
      estado: 'OK',
    },
  ],
  condicionTarifa: 'NO REEMBOLSABLE',
  billeteIata: '899-2045871236',
  items: [
    {
      cantidad: 1,
      descripcion: 'Pasaje aéreo SCL–CUN–SCL, vuelos BD0482 / BD0483',
      pasajero: 'Muñoz Soto, Javiera Fernanda',
      precioUnitarioCLP: 214555,
      montoCLP: 214555,
    },
  ],
  montoNetoCLP: 214555,
  ivaCLP: 40765,
  totalCLP: 255320,
  formaPago: 'Flow · Tarjeta de Crédito Visa ····4521',
  ordenFlow: '#FL-3849571',
  estadoPago: 'PAGO APROBADO',
});

function descargarBoleta(): void {
  window.print();
}
</script>

<template>
  <main class="boleta-page">
    <div class="boleta-actions no-print">
      <button type="button" class="btn-descargar" @click="descargarBoleta">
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
        <span>Descargar comprobante</span>
      </button>
    </div>

    <BoletaElectronica :boleta="datosBoleta" />
  </main>
</template>

