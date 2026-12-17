<script setup lang="ts">
import { computed, ref } from 'vue'
import { fechaLocal, semana } from '../../utils/reportes/fechas'
import type { FiltroReportesParams } from '../../types/reportes/reportes.types.ts'
import '../../styles/reportes.css'

defineProps<{ loading: boolean }>()
const emit = defineEmits<{ apply: [filtros: FiltroReportesParams] }>()

const fecha = ref(fechaLocal(new Date()))
const rango = computed(() => semana(fecha.value))
const ruta = ref('')
const origen = ref('')
const destino = ref('')
const pack = ref('')
const reserva = ref('')
const pago = ref('')
const pasajero = ref('')
const clase = ref('')

function aplicar() {
  if (!fecha.value) return
  emit('apply', {
    ...rango.value,
    agrupacion: 'SEMANAL',
    ...(ruta.value !== '' ? { rutaId: Number(ruta.value) } : {}),
    ...(pack.value !== '' ? { packTarifarioId: Number(pack.value) } : {}),
    origenIata: origen.value.trim().toUpperCase(),
    destinoIata: destino.value.trim().toUpperCase(),
    estadoReserva: reserva.value,
    estadoPago: pago.value,
    tipoPasajero: pasajero.value,
    claseCabina: clase.value,
  })
}

function limpiar() {
  fecha.value = fechaLocal(new Date())
  ruta.value = ''
  origen.value = ''
  destino.value = ''
  pack.value = ''
  reserva.value = ''
  pago.value = ''
  pasajero.value = ''
  clase.value = ''
  aplicar()
}

function mover(n: number) {
  const d = new Date(`${fecha.value}T12:00:00`)
  d.setDate(d.getDate() + n * 7)
  fecha.value = fechaLocal(d)
}
</script>

<template>
  <section class="resumen-card filtros-panel">
    <h2 class="resumen-card__titulo">Filtros comerciales</h2>
    <form @submit.prevent="aplicar">
      <fieldset :disabled="loading">
        <div class="filtros-grid">
          <label class="filtros-campo">
            Semana de referencia
            <input v-model="fecha" type="date" required />
          </label>
          <label class="filtros-campo">
            ID de ruta
            <input v-model="ruta" type="number" min="1" placeholder="Todas" />
          </label>
          <label class="filtros-campo">
            Origen IATA
            <input v-model="origen" pattern="[A-Za-z]{3}" maxlength="3" placeholder="Todos" />
          </label>
          <label class="filtros-campo">
            Destino IATA
            <input v-model="destino" pattern="[A-Za-z]{3}" maxlength="3" placeholder="Todos" />
          </label>
          <label class="filtros-campo">
            Estado de reserva
            <select v-model="reserva">
              <option value="">Todos</option>
              <option>PENDIENTE_PAGO</option>
              <option>CONFIRMADA</option>
              <option>CANCELADA</option>
            </select>
          </label>
          <label class="filtros-campo">
            Estado de pago
            <select v-model="pago">
              <option value="">Todos</option>
              <option>PENDIENTE</option>
              <option>PAGADO</option>
              <option>RECHAZADO</option>
            </select>
          </label>
          <label class="filtros-campo">
            Tipo de pasajero
            <select v-model="pasajero">
              <option value="">Todos</option>
              <option>ADULTO</option>
              <option>NINO</option>
              <option>BEBE</option>
            </select>
          </label>
          <label class="filtros-campo">
            ID de pack tarifario
            <input v-model="pack" type="number" min="1" placeholder="Todos" />
          </label>
          <label class="filtros-campo">
            Clase de cabina
            <select v-model="clase">
              <option value="">Todas</option>
              <option>ECONOMY</option>
              <option>PREMIUM_ECONOMY</option>
              <option>BUSINESS</option>
            </select>
          </label>
        </div>

        <div class="filtros-acciones">
          <button
            type="button"
            class="boton-reporte boton-reporte--secundario"
            :disabled="!fecha"
            @click="mover(-1)"
          >
            ← Semana anterior
          </button>
          <strong v-if="fecha">{{ rango.fechaInicio }} al {{ rango.fechaFin }}</strong>
          <button
            type="button"
            class="boton-reporte boton-reporte--secundario"
            :disabled="!fecha"
            @click="mover(1)"
          >
            Semana siguiente →
          </button>
        </div>

        <div class="filtros-acciones">
          <button
            type="button"
            class="boton-reporte boton-reporte--secundario"
            @click="limpiar"
          >
            Limpiar filtros
          </button>
          <button class="btn-primario" type="submit">Aplicar filtros</button>
        </div>
      </fieldset>
    </form>
  </section>
</template>
