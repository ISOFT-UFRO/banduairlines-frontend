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

<style scoped>
.boleta-sheet {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: 28px 40px 24px;
  background-color: #ffffff;
  border: 1px solid #d1d5db;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.06);
  box-sizing: border-box;
  color: #111827;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
}

.boleta-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.brand-wing {
  width: 38px;
  height: 26px;
}

.brand-name {
  font-size: 15px;
  font-weight: 800;
  font-style: italic;
  letter-spacing: 0.02em;
  color: #00449e;
}

.emisor-razon {
  margin: 0 0 3px;
  font-size: 22px;
  font-weight: 800;
  line-height: 1.15;
  color: #111827;
}

.emisor-detalle {
  margin: 0;
  font-size: 12px;
  line-height: 1.35;
  color: #4b5563;
}

.sii-box {
  min-width: 280px;
  padding: 8px 20px 10px;
  border: 2px solid #d63638;
  background-color: #ffffff;
  color: #d63638;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.sii-rut {
  font-size: 13px;
  font-weight: 800;
  line-height: 1.2;
}

.sii-tipo {
  margin: 4px 0;
  display: flex;
  flex-direction: column;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: 0.02em;
}

.sii-folio {
  font-size: 13px;
  font-weight: 800;
  line-height: 1.2;
}

.header-divider {
  margin: 12px 0 10px;
  border: none;
  border-top: 1px solid #9ca3af;
}

.emision-meta {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  align-items: center;
  font-size: 13px;
  margin-bottom: 10px;
}

.meta-label {
  color: #4b5563;
}

.meta-value {
  color: #111827;
  font-weight: 700;
}

.meta-center {
  text-align: center;
}

.meta-right {
  text-align: right;
}

.checkin-alert {
  padding: 7px 14px;
  margin-bottom: 12px;
  background-color: #fef7d6;
  border-left: 5px solid #e5a93c;
  border-radius: 3px;
  color: #78550c;
  font-size: 12.5px;
  font-weight: 700;
}

.receptor-card {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 16px;
  padding: 12px 18px;
  margin-bottom: 14px;
  background-color: #f3f4f6;
  border-radius: 6px;
}

.receptor-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-group {
  display: flex;
  flex-direction: column;
}

.field-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #6b7280;
}

.field-value-bold {
  font-size: 13.5px;
  font-weight: 800;
  color: #111827;
}

.field-value-sub {
  font-size: 12px;
  color: #374151;
}

.section-block {
  margin-bottom: 14px;
}

.section-title {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 800;
  color: #111827;
}

.itinerario-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 8px;
}

.itinerario-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 18px 8px 16px;
  background-color: #f3f4f6;
  border-left: 4px solid #00449e;
  border-radius: 4px;
}

.tramo-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.iata-code {
  font-size: 15px;
  font-weight: 800;
  color: #111827;
}

.route-arrow {
  width: 32px;
  height: 12px;
}

.tramo-datetime {
  font-size: 13px;
  color: #4b5563;
}

.tramo-right {
  display: flex;
  align-items: center;
  gap: 48px;
}

.flight-code {
  font-size: 14px;
  font-weight: 800;
  color: #00449e;
}

.flight-status {
  font-size: 14px;
  font-weight: 800;
  color: #15803d;
}

.tarifa-meta-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.badge-no-reembolsable {
  display: inline-block;
  padding: 4px 24px;
  background-color: #fee2e2;
  color: #b91c1c;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.03em;
}

.ticket-iata {
  font-size: 12.5px;
  color: #4b5563;
}

.detalle-table-wrapper {
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 10px;
}

.detalle-table {
  width: 100%;
  border-collapse: collapse;
}

.detalle-table thead tr {
  background-color: #f1f5f9;
}

.detalle-table th {
  padding: 8px 16px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #475569;
  text-align: left;
}

.detalle-table td {
  padding: 10px 16px;
  font-size: 13px;
  vertical-align: top;
  background-color: #ffffff;
}

.detalle-table .col-cant {
  width: 80px;
  text-align: center;
}

.detalle-table .col-num {
  width: 140px;
  text-align: right;
}

.item-desc-main {
  font-weight: 600;
  color: #111827;
}

.item-desc-sub {
  font-size: 12px;
  color: #6b7280;
  margin-top: 2px;
}

.green-amount {
  font-weight: 800;
  font-size: 14px;
  color: #15803d;
}

.totales-wrapper {
  display: flex;
  justify-content: flex-end;
}

.totales-box {
  width: 100%;
  max-width: 340px;
  padding: 10px 18px;
  background-color: #f1f5f9;
  border-radius: 6px;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.total-label {
  font-size: 13px;
  color: #374151;
}

.total-val-sm {
  font-size: 14px;
  font-weight: 800;
  color: #15803d;
}

.total-divider {
  margin: 6px 0;
  border-top: 1px solid #cbd5e1;
}

.total-final-row {
  margin-bottom: 0;
}

.total-final-label {
  font-size: 17px;
  font-weight: 800;
  color: #111827;
}

.total-final-val {
  font-size: 18px;
  font-weight: 800;
  color: #15803d;
}

.pago-status-card {
  display: grid;
  grid-template-columns: 1.3fr 0.9fr auto;
  align-items: center;
  gap: 16px;
  padding: 14px 20px;
  margin-bottom: 16px;
  background-color: #f1f5f9;
  border-radius: 8px;
}

.pago-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pago-metodo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 800;
  color: #111827;
}

.card-icon {
  width: 22px;
  height: 16px;
  flex-shrink: 0;
}

.pago-orden {
  font-size: 14px;
  font-weight: 800;
  color: #111827;
}

.badge-aprobado {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 36px;
  background-color: #16803c;
  color: #ffffff;
  border-radius: 9999px;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.03em;
}

.timbre-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.timbre-barcode {
  width: 210px;
  height: 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  margin-bottom: 6px;
}

.timbre-bar {
  width: 100%;
  height: 2.2px;
  background-color: #374151;
}

.timbre-bar:nth-child(n + 7) {
  display: none;
}

.timbre-text {
  margin: 0;
  font-size: 11px;
  line-height: 1.35;
  color: #374151;
}

.timbre-subtext {
  margin: 2px 0 0;
  font-size: 10.5px;
  color: #6b7280;
}

@media (max-width: 768px) {
  .boleta-sheet {
    padding: 20px 16px;
  }

  .boleta-header {
    flex-direction: column;
  }

  .sii-box {
    width: 100%;
    box-sizing: border-box;
  }

  .emision-meta {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .meta-center,
  .meta-right {
    text-align: left;
  }

  .receptor-card,
  .pago-status-card {
    grid-template-columns: 1fr;
  }

  .itinerario-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
}

@media print {
  @page {
    size: letter portrait;
    margin: 10mm;
  }

  .boleta-sheet {
    max-width: 100%;
    padding: 0;
    border: none;
    box-shadow: none;
  }
}
</style>