<script setup lang="ts">
import { computed } from 'vue';

export interface TramoItinerario {
  origen: string;
  destino: string;
  fechaHora: string;
  vuelo: string;
  estado: string;
}

export interface ItemDetalleBoleta {
  cantidad: number;
  descripcion: string;
  pasajero: string;
  precioUnitarioCLP: number;
  montoCLP: number;
}

export interface DatosBoleta {
  rutEmisor: string;
  numeroBoleta: number;
  fechaEmision: string;
  horaEmision: string;
  formaEmision: string;
  receptorNombre: string;
  receptorRut: string;
  receptorDireccion: string;
  codigoReserva: string;
  itinerario: TramoItinerario[];
  condicionTarifa: string;
  billeteIata: string;
  items: ItemDetalleBoleta[];
  montoNetoCLP: number;
  ivaCLP: number;
  totalCLP: number;
  formaPago: string;
  ordenFlow: string;
  estadoPago: string;
}

const props = defineProps<{
  boleta: DatosBoleta;
}>();

const formatearNumero = (valor: number): string => {
  return valor.toLocaleString('es-CL');
};

const barrasTimbre = computed<number[]>(() => [
  3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 3, 2, 1, 4, 1, 2,
  3, 1, 2, 1, 3, 2, 4, 1, 2, 1, 3, 2, 1, 3, 1, 2, 4, 2, 1, 3, 1, 2, 3, 2, 1, 4, 1, 2,
]);
</script>
<template>
  <article class="boleta-sheet" aria-label="Boleta Electrónica BanduAirlines">
    <header class="boleta-header">
      <div class="emisor-info">
        <div class="brand-row">
          <svg
            class="brand-wing"
            viewBox="0 0 64 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M6 34C18 33 34 27 56 8C48 11 33 15 19 23C14 26 9 30 6 34Z"
              stroke="#00449E"
              stroke-width="3.4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M6 34C22 36 41 32 54 15C44 21 29 27 14 31"
              stroke="#00449E"
              stroke-width="3.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M17 28C28 25 40 20 51 12"
              stroke="#00449E"
              stroke-width="2.6"
              stroke-linecap="round"
            />
          </svg>
          <span class="brand-name">BANDUAIRLINES</span>
        </div>

        <h1 class="emisor-razon">BANDUAIRLINES SpA</h1>
        <p class="emisor-detalle">Giro: Transporte Aéreo de Pasajeros</p>
        <p class="emisor-detalle">
          Casa Matriz: Avenida Francisco Salazar 01145, Temuco, Región de La Araucanía
        </p>
        <p class="emisor-detalle">Fono: (+56 2) 2946 3300</p>
      </div>

      <div class="sii-box">
        <span class="sii-rut">R.U.T.: {{ props.boleta.rutEmisor }}</span>
        <div class="sii-tipo">
          <span>BOLETA</span>
          <span>ELECTRÓNICA</span>
        </div>
        <span class="sii-folio">Nº {{ props.boleta.numeroBoleta }}</span>
      </div>
    </header>

    <hr class="header-divider" />

    <section class="emision-meta">
      <div>
        <span class="meta-label">Fecha Emisión: </span>
        <strong class="meta-value">{{ props.boleta.fechaEmision }}</strong>
      </div>
      <div class="meta-center">
        <span class="meta-label">Hora Emisión: </span>
        <strong class="meta-value">{{ props.boleta.horaEmision }}</strong>
      </div>
      <div class="meta-right">
        <span class="meta-label">Forma de Emisión: </span>
        <strong class="meta-value">{{ props.boleta.formaEmision }}</strong>
      </div>
    </section>

    <div class="checkin-alert">
      Presenta este documento junto a tu identificación en el check-in.
    </div>

    <section class="receptor-card">
      <div class="receptor-col">
        <div class="field-group">
          <span class="field-label">SEÑOR(A)</span>
          <span class="field-value-bold">{{ props.boleta.receptorNombre }}</span>
        </div>
        <div class="field-group">
          <span class="field-label">DIRECCIÓN</span>
          <span class="field-value-sub">{{ props.boleta.receptorDireccion }}</span>
        </div>
      </div>

      <div class="receptor-col">
        <div class="field-group">
          <span class="field-label">RUT</span>
          <span class="field-value-bold">{{ props.boleta.receptorRut }}</span>
        </div>
        <div class="field-group">
          <span class="field-label">LOCALIZADOR (PNR)</span>
          <span class="field-value-bold">{{ props.boleta.codigoReserva }}</span>
        </div>
      </div>
    </section>

    <section class="section-block">
      <h2 class="section-title">Itinerario</h2>

      <div class="itinerario-list">
        <div
          v-for="(tramo, index) in props.boleta.itinerario"
          :key="index"
          class="itinerario-row"
        >
          <div class="tramo-left">
            <span class="iata-code">{{ tramo.origen }}</span>
            <svg
              class="route-arrow"
              viewBox="0 0 36 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M1 7H34M34 7L28 1.5M34 7L28 12.5"
                stroke="#00449E"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span class="iata-code">{{ tramo.destino }}</span>
            <span class="tramo-datetime">{{ tramo.fechaHora }}</span>
          </div>

          <div class="tramo-right">
            <span class="flight-code">{{ tramo.vuelo }}</span>
            <span class="flight-status">{{ tramo.estado }}</span>
          </div>
        </div>
      </div>

      <div class="tarifa-meta-row">
        <span class="badge-no-reembolsable">{{ props.boleta.condicionTarifa }}</span>
        <span class="ticket-iata">
          Billete IATA / Ticket Number: {{ props.boleta.billeteIata }}
        </span>
      </div>
    </section>

    <section class="section-block">
      <h2 class="section-title">Detalle de Compra</h2>

      <div class="detalle-table-wrapper">
        <table class="detalle-table">
          <thead>
            <tr>
              <th class="col-cant">CANT.</th>
              <th class="col-desc">DESCRIPCIÓN</th>
              <th class="col-num">PRECIO UNIT.</th>
              <th class="col-num">MONTO</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in props.boleta.items" :key="idx">
              <td class="col-cant">{{ item.cantidad }}</td>
              <td class="col-desc">
                <div class="item-desc-main">{{ item.descripcion }}</div>
                <div class="item-desc-sub">Pasajero: {{ item.pasajero }}</div>
              </td>
              <td class="col-num green-amount">{{ formatearNumero(item.precioUnitarioCLP) }}</td>
              <td class="col-num green-amount">{{ formatearNumero(item.montoCLP) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="totales-wrapper">
        <div class="totales-box">
          <div class="total-row">
            <span class="total-label">Monto Neto</span>
            <span class="total-val-sm">$ {{ formatearNumero(props.boleta.montoNetoCLP) }}</span>
          </div>
          <div class="total-row">
            <span class="total-label">I.V.A. (19%)</span>
            <span class="total-val-sm">$ {{ formatearNumero(props.boleta.ivaCLP) }}</span>
          </div>
          <div class="total-divider"></div>
          <div class="total-row total-final-row">
            <span class="total-final-label">TOTAL</span>
            <span class="total-final-val">$ {{ formatearNumero(props.boleta.totalCLP) }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="pago-status-card">
      <div class="pago-col">
        <span class="field-label">FORMA DE PAGO</span>
        <div class="pago-metodo">
          <svg
            class="card-icon"
            viewBox="0 0 24 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect
              x="1"
              y="1"
              width="22"
              height="16"
              rx="2.5"
              stroke="#00449E"
              stroke-width="2"
            />
            <line x1="1" y1="6" x2="23" y2="6" stroke="#00449E" stroke-width="2" />
            <line x1="5" y1="12" x2="11" y2="12" stroke="#00449E" stroke-width="2" />
          </svg>
          <span>{{ props.boleta.formaPago }}</span>
        </div>
      </div>

      <div class="pago-col">
        <span class="field-label">ORDEN FLOW</span>
        <span class="pago-orden">{{ props.boleta.ordenFlow }}</span>
      </div>

      <div class="pago-col-badge">
        <span class="badge-aprobado">{{ props.boleta.estadoPago }}</span>
      </div>
    </section>

    <footer class="timbre-footer">
      <div class="timbre-barcode" aria-hidden="true">
        <div v-for="n in 6" :key="n" class="timbre-bar"></div>
      </div>
      <p class="timbre-text">Timbre Electrónico SII</p>
      <p class="timbre-text">Res. 80 de 2014 · Verifique documento: www.sii.cl</p>
      <p class="timbre-subtext">
        BanduAirlines Ventas Web · Folio {{ props.boleta.numeroBoleta }} · PNR
        {{ props.boleta.codigoReserva }}
      </p>
    </footer>
  </article>
</template>
