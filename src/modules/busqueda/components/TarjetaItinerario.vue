<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Itinerario, PasajerosItinerario, TarifaItinerario } from '../types/itinerarios'
import {
  diaDe, duracion, etiquetaCabina, horaLocal, precioClp, textoEscalas,
} from '../utils/formatoItinerario'
import DisponibilidadCabinas from './DisponibilidadCabinas.vue'
import IconoBusqueda from './IconoBusqueda.vue'

const props = defineProps<{
  itinerario: Itinerario
  pasajeros: PasajerosItinerario
}>()

const emit = defineEmits<{
  seleccionar: [itinerario: Itinerario, tarifa: TarifaItinerario]
}>()

const detalleAbierto = ref(false)
const primero = computed(() => props.itinerario.tramos[0])
const ultimo = computed(() => props.itinerario.tramos[props.itinerario.tramos.length - 1])
const esDirecto = computed(() => props.itinerario.cantidadEscalas === 0)
const llegaOtroDia = computed(() => diaDe(props.itinerario.horarioLlegada) !== diaDe(props.itinerario.horarioSalida))

const columnas = computed(() => {
  const porPack = new Map<number, TarifaItinerario>()
  for (const tarifa of props.itinerario.tarifas) {
    const actual = porPack.get(tarifa.pack.id)
    if (!actual || tarifa.precioPorPasajero < actual.precioPorPasajero) porPack.set(tarifa.pack.id, tarifa)
  }
  return [...porPack.values()].sort((a, b) => a.precioPorPasajero - b.precioPorPasajero)
})

interface Beneficio { texto: string, incluido: boolean }

function unir(partes: string[]) {
  return partes.length > 1 ? partes.slice(0, -1).join(', ') + ' y ' + partes[partes.length - 1] : (partes[0] ?? '')
}

function beneficios(tarifa: TarifaItinerario): Beneficio[] {
  const { pack } = tarifa
  const lista: Beneficio[] = []
  if (pack.piezasBodegaIncluidas > 0) {
    const piezas = pack.piezasBodegaIncluidas
    lista.push({
      texto: piezas + (piezas === 1 ? ' maleta' : ' maletas') + ' en bodega' + (pack.kgPorPiezaBodega ? ' ' + pack.kgPorPiezaBodega + ' kg' : ''),
      incluido: true,
    })
  } else {
    if (pack.incluyeEquipajeCabina) lista.push({ texto: 'Equipaje de mano', incluido: true })
    lista.push({ texto: 'Sin maleta en bodega', incluido: false })
  }
  const extras: string[] = []
  if (pack.incluyeEmbarquePrioritario) extras.push('Embarque prioritario')
  if (pack.incluyeSeleccionAsiento) extras.push('Selección de asiento')
  if (pack.permiteCambios) extras.push('cambios')
  if (extras.length) lista.push({ texto: unir(extras), incluido: true })
  return lista
}

function cabinas(tarifa: TarifaItinerario) {
  return [...new Set(tarifa.tramos.map(t => etiquetaCabina(t.claseCabina)))].join(' / ')
}
</script>

<template>
  <article class="it-tarjeta">
    <header class="it-tarjeta__cabecera">
      <div class="it-ruta">
        <div class="it-ruta__punto">
          <time :datetime="itinerario.horarioSalida">{{ horaLocal(itinerario.horarioSalida) }}</time>
          <span>{{ primero?.origenCodigoIata }}</span>
        </div>
        <div class="it-ruta__linea" aria-hidden="true"><IconoBusqueda nombre="avion" /></div>
        <div class="it-ruta__punto it-ruta__punto--llegada">
          <span>{{ ultimo?.destinoCodigoIata }}</span>
          <time :datetime="itinerario.horarioLlegada">{{ horaLocal(itinerario.horarioLlegada) }}</time>
          <small v-if="llegaOtroDia">+1</small>
        </div>
      </div>

      <div class="it-tarjeta__meta">
        <span class="it-duracion">
          {{ duracion(itinerario.duracionTotalMinutos) }}
          <template v-if="!esDirecto && itinerario.aeropuertoEscalaIata"> · vía {{ itinerario.aeropuertoEscalaIata }}</template>
        </span>
        <strong class="it-insignia" :class="esDirecto ? 'it-insignia--directo' : 'it-insignia--conexion'">
          {{ textoEscalas(itinerario.cantidadEscalas) }}
        </strong>
        <slot name="comparar" :itinerario="itinerario" />
      </div>
    </header>

    <ul class="it-packs" aria-label="Tarifas disponibles">
      <li v-for="tarifa in columnas" :key="tarifa.pack.id" class="it-pack">
        <h3>{{ tarifa.pack.nombre }}</h3>
        <p class="it-pack__precio">{{ precioClp(tarifa.precioPorPasajero) }}</p>
        <p v-if="tarifa.tramos.some(t => t.claseCabina !== 'ECONOMY')" class="it-pack__cabina">{{ cabinas(tarifa) }}</p>
        <ul class="it-pack__beneficios">
          <li v-for="b in beneficios(tarifa)" :key="b.texto" :class="{ 'it-pack__beneficio--no': !b.incluido }">
            <span aria-hidden="true">{{ b.incluido ? '✓' : '✕' }}</span>
            <span class="solo-lectores">{{ b.incluido ? 'Incluye:' : 'No incluye:' }}</span>
            {{ b.texto }}
          </li>
        </ul>
        <button type="button" class="it-boton" @click="emit('seleccionar', itinerario, tarifa)">Seleccionar</button>
      </li>
    </ul>

    <div class="it-tarjeta__pie">
      <button type="button" class="it-enlace" :aria-expanded="detalleAbierto" @click="detalleAbierto = !detalleAbierto">
        {{ detalleAbierto ? 'Ocultar detalle' : 'Ver detalle y disponibilidad' }}
        <IconoBusqueda nombre="chevron" class="it-enlace__icono" :class="{ 'it-enlace__icono--abierto': detalleAbierto }" />
      </button>
    </div>

    <ol v-if="detalleAbierto" class="it-detalle">
      <li v-for="tramo in itinerario.tramos" :key="tramo.vueloId">
        <div class="it-detalle__vuelo">
          <strong>{{ tramo.codigoVuelo }}</strong>
          <span>{{ tramo.origenCiudad }} ({{ tramo.origenCodigoIata }}) → {{ tramo.destinoCiudad }} ({{ tramo.destinoCodigoIata }})</span>
          <span>
            {{ horaLocal(tramo.salidaProgramada) }} – {{ horaLocal(tramo.llegadaProgramada) }}
            · {{ duracion(tramo.duracionMinutos) }}<template v-if="tramo.aeronaveModelo"> · {{ tramo.aeronaveModelo }}</template>
          </span>
        </div>
        <p v-if="!esDirecto && tramo.vueloId === itinerario.tramos[0]?.vueloId && itinerario.tiempoEscalaMinutos" class="it-detalle__escala">
          Conexión en {{ itinerario.ciudadEscala }} ({{ itinerario.aeropuertoEscalaIata }}): {{ duracion(itinerario.tiempoEscalaMinutos) }}
        </p>
        <DisponibilidadCabinas :vuelo-id="tramo.vueloId" :pasajeros="pasajeros" />
      </li>
    </ol>
  </article>
</template>

<style scoped>
.it-tarjeta { background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgb(20 38 71 / .06); text-align: left; }
.it-tarjeta__cabecera { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 14px 20px; border-bottom: 1px solid #e8edf6; flex-wrap: wrap; }
.it-ruta { display: flex; align-items: center; gap: 14px; flex: 1 1 280px; max-width: 420px; }
.it-ruta__punto { display: flex; align-items: baseline; gap: 8px; }
.it-ruta__punto time { font-size: 1.15rem; font-weight: 750; color: #142647; }
.it-ruta__punto span { font-size: .72rem; font-weight: 650; color: #51607d; }
.it-ruta__punto small { font-size: .7rem; color: #b45309; font-weight: 700; }
.it-ruta__linea { flex: 1; display: flex; align-items: center; color: #1452cc; min-width: 60px; }
.it-ruta__linea::before, .it-ruta__linea::after { content: ''; flex: 1; height: 1px; background: #c3cee6; }
.it-ruta__linea svg { width: 16px; height: 16px; margin-inline: 6px; }
.it-tarjeta__meta { display: flex; align-items: center; gap: 14px; font-size: .78rem; color: #51607d; }
.it-insignia { border-radius: 999px; padding: 3px 10px; font-size: .72rem; font-weight: 700; }
.it-insignia--directo { background: #dff3e8; color: #137350; }
.it-insignia--conexion { background: #fdeccf; color: #9a5a00; }
.it-packs { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); }
.it-pack { padding: 16px 20px 18px; display: grid; gap: 6px; align-content: start; }
.it-pack + .it-pack { border-left: 1px solid #e8edf6; }
.it-pack h3 { margin: 0; font-size: .8rem; font-weight: 650; color: #33415f; }
.it-pack__precio { margin: 0; font-size: 1.4rem; font-weight: 800; color: #142647; }
.it-pack__cabina { margin: 0; font-size: .72rem; color: #51607d; }
.it-pack__beneficios { list-style: none; margin: 4px 0 8px; padding: 0; display: grid; gap: 4px; font-size: .76rem; color: #51607d; }
.it-pack__beneficios li { display: flex; gap: 6px; }
.it-pack__beneficio--no { color: #6b7894; }
.it-boton { min-height: 38px; border: 0; border-radius: 8px; background: #1452cc; color: #fff; font-weight: 720; font-size: .85rem; }
.it-boton:hover { background: #0b43b0; }
.it-tarjeta__pie { border-top: 1px solid #e8edf6; padding: 8px 20px; }
.it-enlace { display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; color: #1452cc; font-weight: 650; font-size: .8rem; padding: 4px 0; }
.it-enlace__icono { width: 14px; height: 14px; transition: transform .15s; }
.it-enlace__icono--abierto { transform: rotate(180deg); }
.it-detalle { list-style: none; margin: 0; padding: 4px 20px 18px; display: grid; gap: 16px; }
.it-detalle__vuelo { display: grid; gap: 2px; font-size: .85rem; color: #33415f; }
.it-detalle__escala { margin: 6px 0 0; font-size: .8rem; color: #9a5a00; }
@media (max-width: 720px) {
  .it-pack + .it-pack { border-left: 0; border-top: 1px solid #e8edf6; }
}
</style>
