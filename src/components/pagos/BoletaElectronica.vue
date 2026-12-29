<script setup lang="ts">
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
        <div v-if="props.boleta.receptorDireccion" class="field-group">
          <span class="field-label">DIRECCIÓN</span>
          <span class="field-value-sub">{{ props.boleta.receptorDireccion }}</span>
        </div>
      </div>

      <div class="receptor-col">
        <div v-if="props.boleta.receptorRut" class="field-group">
          <span class="field-label">RUT</span>
          <span class="field-value-bold">{{ props.boleta.receptorRut }}</span>
        </div>
        <div class="field-group">
          <span class="field-label">LOCALIZADOR (PNR)</span>
          <span class="field-value-bold">{{ props.boleta.codigoReserva }}</span>
        </div>
      </div>
    </section>

    <section v-if="props.boleta.itinerario.length" class="section-block">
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

      <div v-if="props.boleta.condicionTarifa || props.boleta.billeteIata" class="tarifa-meta-row">
        <span v-if="props.boleta.condicionTarifa" class="badge-no-reembolsable">{{ props.boleta.condicionTarifa }}</span>
        <span v-if="props.boleta.billeteIata" class="ticket-iata">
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
                <div v-if="item.pasajero" class="item-desc-sub">Pasajero: {{ item.pasajero }}</div>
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
          </div>        </div>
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
  </article>
</template>

<style scoped>
.boleta-sheet {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
  padding: 28px 40px 24px;
  background-color: var(--color-bg-surface);
  border: 1px solid var(--color-border-strong);
  box-shadow: var(--shadow-md);
  box-sizing: border-box;
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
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
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  font-style: italic;
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-secondary);
}

.emisor-razon {
  margin: 0 0 3px;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  color: var(--color-text-primary);
}

.emisor-detalle {
  margin: 0;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-text-secondary);
}

.sii-box {
  min-width: 280px;
  padding: 8px 20px 10px;
  border: 2px solid var(--color-danger);
  background-color: var(--color-bg-surface);
  color: var(--color-danger);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.sii-rut {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.sii-tipo {
  margin: 4px 0;
  display: flex;
  flex-direction: column;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-wide);
}

.sii-folio {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.header-divider {
  margin: 12px 0 10px;
  border: none;
  border-top: 1px solid var(--color-border-strong);
}

.emision-meta {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  align-items: center;
  font-size: var(--font-size-sm);
  margin-bottom: 10px;
}

.meta-label {
  color: var(--color-text-secondary);
}

.meta-value {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-bold);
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
  background-color: var(--color-warning-bg);
  border-left: 5px solid var(--color-warning-accent);
  border-radius: 3px;
  color: var(--color-warning);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.receptor-card {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 16px;
  padding: 12px 18px;
  margin-bottom: 14px;
  background-color: var(--color-bg-subtle);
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
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.field-value-bold {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.field-value-sub {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.section-block {
  margin-bottom: 14px;
}

.section-title {
  margin: 0 0 8px;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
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
  background-color: var(--color-bg-subtle);
  border-left: 4px solid var(--color-secondary);
  border-radius: 4px;
}

.tramo-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.iata-code {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.route-arrow {
  width: 32px;
  height: 12px;
}

.tramo-datetime {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.tramo-right {
  display: flex;
  align-items: center;
  gap: 48px;
}

.flight-code {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-secondary);
}

.flight-status {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

.tarifa-meta-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.badge-no-reembolsable {
  display: inline-block;
  padding: 4px 24px;
  background-color: var(--color-danger-bg);
  color: var(--color-danger);
  border-radius: 4px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
}

.ticket-iata {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.detalle-table-wrapper {
  border: 1px solid var(--color-border);
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 10px;
}

.detalle-table {
  width: 100%;
  border-collapse: collapse;
}

.detalle-table thead tr {
  background-color: var(--color-bg-subtle);
}

.detalle-table th {
  padding: 8px 16px;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--color-text-secondary);
  text-align: left;
}

.detalle-table td {
  padding: 10px 16px;
  font-size: var(--font-size-sm);
  vertical-align: top;
  background-color: var(--color-bg-surface);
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
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.item-desc-sub {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-top: 2px;
}

.green-amount {
  font-weight: var(--font-weight-bold);
  font-size: var(--font-size-sm);
  color: var(--color-success);
}

.totales-wrapper {
  display: flex;
  justify-content: flex-end;
}

.totales-box {
  width: 100%;
  max-width: 340px;
  padding: 10px 18px;
  background-color: var(--color-bg-subtle);
  border-radius: 6px;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.total-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.total-val-sm {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

.total-divider {
  margin: 6px 0;
  border-top: 1px solid var(--color-border-strong);
}

.total-final-row {
  margin-bottom: 0;
}

.total-final-label {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.total-final-val {
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-success);
}

.pago-status-card {
  display: grid;
  grid-template-columns: 1.3fr 0.9fr auto;
  align-items: center;
  gap: 16px;
  padding: 14px 20px;
  margin-bottom: 16px;
  background-color: var(--color-bg-subtle);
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
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.card-icon {
  width: 22px;
  height: 16px;
  flex-shrink: 0;
}

.pago-orden {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.badge-aprobado {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px 36px;
  background-color: var(--color-success);
  color: var(--color-text-inverse);
  border-radius: 9999px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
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
  background-color: var(--color-text-secondary);
}

.timbre-bar:nth-child(n + 7) {
  display: none;
}

.timbre-text {
  margin: 0;
  font-size: var(--font-size-2xs);
  line-height: var(--line-height-normal);
  color: var(--color-text-secondary);
}

.timbre-subtext {
  margin: 2px 0 0;
  font-size: var(--font-size-2xs);
  color: var(--color-text-muted);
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