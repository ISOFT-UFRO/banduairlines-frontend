<script setup lang="ts">
import { computed } from 'vue'
import type { Itinerario, PasajerosItinerario, TarifaItinerario } from '../types/itinerarios'
import DisponibilidadCabinas from './DisponibilidadCabinas.vue'
import {
  diaDe, duracion, etiquetaCabina, fechaDeViaje, horaLocal, precioClp, textoEscalas,
} from '../utils/formatoItinerario'

const props = defineProps<{
  itinerario: Itinerario
  pasajeros: PasajerosItinerario
}>()

const emit = defineEmits<{

  seleccionar: [itinerario: Itinerario, tarifa: TarifaItinerario]
}>()

const primero = computed(() => props.itinerario.tramos[0])
const ultimo = computed(() => props.itinerario.tramos[props.itinerario.tramos.length - 1])
const llegaOtroDia = computed(() => diaDe(props.itinerario.horarioLlegada) !== diaDe(props.itinerario.horarioSalida))
const esDirecto = computed(() => props.itinerario.cantidadEscalas === 0)
const desde = computed(() => Math.min(...props.itinerario.tarifas.map(t => t.precioPorPasajero)))

function beneficios(tarifa: TarifaItinerario) {
  const { pack } = tarifa
  const lista: string[] = []
  if (pack.incluyeEquipajeCabina) lista.push('Equipaje de cabina')
  if (pack.piezasBodegaIncluidas > 0) {
    lista.push(pack.piezasBodegaIncluidas + ' x ' + (pack.kgPorPiezaBodega ?? '') + ' kg en bodega')
  }
  if (pack.incluyeSeleccionAsiento) lista.push('Selección de asiento')
  if (pack.incluyeEmbarquePrioritario) lista.push('Embarque prioritario')
  if (pack.permiteCambios) lista.push('Permite cambios')
  return lista
}

function nombreCabinas(tarifa: TarifaItinerario) {
  return [...new Set(tarifa.tramos.map(t => etiquetaCabina(t.claseCabina)))].join(' / ')
}
</script>

<template>
  <article class="itinerario">
    <div class="itinerario__resumen">
      <div class="itinerario__hora">
        <time :datetime="itinerario.horarioSalida">{{ horaLocal(itinerario.horarioSalida) }}</time>
        <span>{{ primero?.origenCodigoIata }}</span>
      </div>

      <div class="itinerario__trayecto">
        <span>{{ duracion(itinerario.duracionTotalMinutos) }}</span>
        <div class="itinerario__linea" aria-hidden="true"></div>
        <strong class="insignia" :class="esDirecto ? 'insignia--directo' : 'insignia--conexion'">
          {{ textoEscalas(itinerario.cantidadEscalas) }}
        </strong>
        <small v-if="!esDirecto && itinerario.ciudadEscala">
          en {{ itinerario.ciudadEscala }} ({{ itinerario.aeropuertoEscalaIata }})
          <template v-if="itinerario.tiempoEscalaMinutos">· {{ duracion(itinerario.tiempoEscalaMinutos) }}</template>
        </small>
      </div>

      <div class="itinerario__hora">
        <time :datetime="itinerario.horarioLlegada">{{ horaLocal(itinerario.horarioLlegada) }}</time>
        <span>{{ ultimo?.destinoCodigoIata }}</span>
        <small v-if="llegaOtroDia">{{ fechaDeViaje(diaDe(itinerario.horarioLlegada)) }}</small>
      </div>

      <div class="itinerario__desde">
        <span>Desde</span>
        <strong>{{ precioClp(desde) }}</strong>
        <small>por pasajero</small>
      </div>
    </div>

    <ul class="tarifas" aria-label="Tarifas disponibles">
      <li v-for="tarifa in itinerario.tarifas" :key="tarifa.tramos.map(t => t.tarifaId).join('-')" class="tarifa">
        <h3>{{ tarifa.pack.nombre }}</h3>
        <p class="tarifa__cabina">{{ nombreCabinas(tarifa) }}</p>
        <p class="tarifa__precio">{{ precioClp(tarifa.precioPorPasajero) }}</p>
        <p class="tarifa__total">Total: {{ precioClp(tarifa.precioTotalTarifas) }}</p>
        <ul class="tarifa__beneficios">
          <li v-for="beneficio in beneficios(tarifa)" :key="beneficio">{{ beneficio }}</li>
        </ul>
        <button type="button" class="boton-primario" @click="emit('seleccionar', itinerario, tarifa)">
          Seleccionar
        </button>
      </li>
    </ul>

    <details class="itinerario__detalle">
      <summary>Ver detalle de los vuelos</summary>
      <ol>
        <li v-for="tramo in itinerario.tramos" :key="tramo.vueloId">
          <strong>{{ tramo.codigoVuelo }}</strong>
          <span>
            {{ tramo.origenCiudad }} ({{ tramo.origenCodigoIata }}) → {{ tramo.destinoCiudad }} ({{ tramo.destinoCodigoIata }})
          </span>
          <span>
            {{ horaLocal(tramo.salidaProgramada) }} – {{ horaLocal(tramo.llegadaProgramada) }}
            · {{ duracion(tramo.duracionMinutos) }}
            <template v-if="tramo.aeronaveModelo">· {{ tramo.aeronaveModelo }}</template>
          </span>
          <details class="itinerario__cabinas">
            <summary>Ver disponibilidad por cabina</summary>
            <DisponibilidadCabinas :vuelo-id="tramo.vueloId" :pasajeros="pasajeros" />
          </details>
        </li>
      </ol>
    </details>
  </article>
</template>

<style scoped>
.itinerario { background: #fff; border: 1px solid #d8e0ef; border-radius: 14px; padding: 20px; display: grid; gap: 16px; }
.itinerario__resumen { display: grid; grid-template-columns: auto 1fr auto auto; gap: 24px; align-items: center; }
.itinerario__hora { display: grid; text-align: center; }
.itinerario__hora time { font-size: 1.6rem; font-weight: 700; }
.itinerario__hora span { color: #51607d; font-weight: 600; }
.itinerario__hora small { color: #b45309; }
.itinerario__trayecto { display: grid; gap: 4px; justify-items: center; color: #51607d; }
.itinerario__linea { width: 100%; height: 2px; background: #c3cee6; }
.itinerario__desde { display: grid; text-align: right; }
.itinerario__desde strong { font-size: 1.4rem; color: #2b6de8; }
.itinerario__desde span, .itinerario__desde small { color: #51607d; }
.insignia { border-radius: 999px; padding: 2px 10px; font-size: .8rem; }
.insignia--directo { background: #dcfce7; color: #166534; }
.insignia--conexion { background: #fef3c7; color: #92400e; }
.tarifas { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
.tarifa { text-align: left; border: 1px solid #d8e0ef; border-radius: 12px; padding: 14px; display: grid; gap: 6px; align-content: start; }
.tarifa h3 { margin: 0; font-size: 1.05rem; }
.tarifa p { margin: 0; }
.tarifa__cabina, .tarifa__total { color: #51607d; font-size: .85rem; }
.tarifa__precio { font-size: 1.3rem; font-weight: 700; }
.tarifa__beneficios { margin: 4px 0 8px; padding-left: 18px; font-size: .85rem; color: #33415f; }
.boton-primario { border: 0; border-radius: 10px; background: #2b6de8; color: #fff; font-weight: 600; padding: 10px 14px; }
.boton-primario:hover { background: #1f57c2; }
.itinerario__cabinas summary { font-size: .85rem; color: #2b6de8; }
.itinerario__detalle ol, .itinerario__detalle li { text-align: left; }
.itinerario__detalle summary { font-weight: 600; color: #2b6de8; }
.itinerario__detalle ol { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 10px; }
.itinerario__detalle li { display: grid; gap: 2px; font-size: .9rem; }
@media (max-width: 720px) {
  .itinerario__resumen { grid-template-columns: 1fr 1fr; }
  .itinerario__trayecto { grid-column: 1 / -1; order: 3; }
  .itinerario__desde { text-align: left; }
}
</style>
