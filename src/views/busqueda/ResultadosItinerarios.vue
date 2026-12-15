<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import SinResultados from '../../components/busqueda/SinResultados.vue'
import TarjetaItinerario from '../../components/busqueda/TarjetaItinerario.vue'
import { buscarItinerarios } from '../../services/busqueda/itinerarios'
import type { CriteriosItinerario, Itinerario, TarifaItinerario } from '../../types/busqueda/itinerarios'
import { fechaCorta, resumenPasajeros } from '../../utils/busqueda/formatoItinerario'

const props = withDefaults(defineProps<{
  criterios: CriteriosItinerario
  sentido?: 'ida' | 'regreso'
}>(), { sentido: 'ida' })

const emit = defineEmits<{
  modificar: []
  seleccionar: [itinerario: Itinerario, tarifa: TarifaItinerario]
}>()

const itinerarios = ref<Itinerario[]>([])
const cargando = ref(false)
const error = ref('')
let consulta: AbortController | undefined

const ordenados = computed(() => [...itinerarios.value].sort((a, b) => {
  const precio = (i: Itinerario) => Math.min(...i.tarifas.map(t => t.precioPorPasajero))
  return precio(a) - precio(b) || a.horarioSalida.localeCompare(b.horarioSalida)
}))

const ciudadOrigen = computed(() => itinerarios.value[0]?.tramos[0]?.origenCiudad)
const ciudadDestino = computed(() => itinerarios.value[0]?.tramos.at(-1)?.destinoCiudad)
const rutaTexto = computed(() => {
  const { origen, destino } = props.criterios
  return (ciudadOrigen.value ? ciudadOrigen.value + ' (' + origen + ')' : origen)
    + ' → ' + (ciudadDestino.value ? ciudadDestino.value + ' (' + destino + ')' : destino)
})
const pasajerosTexto = computed(() => {
  const { cantidadAdultos, cantidadNinos, cantidadBebes } = props.criterios.pasajeros
  return resumenPasajeros(cantidadAdultos, cantidadNinos, cantidadBebes)
})

async function cargar() {
  consulta?.abort()
  const actual = new AbortController()
  consulta = actual
  cargando.value = true
  error.value = ''
  try {
    const lista = await buscarItinerarios(props.criterios, actual.signal)
    if (!actual.signal.aborted) itinerarios.value = lista.filter(i => i.tarifas.length > 0)
  } catch (e) {
    if (actual.signal.aborted) return
    itinerarios.value = []
    error.value = e instanceof Error && !(e instanceof TypeError)
      ? e.message
      : 'No se pudo conectar con el servicio de vuelos. Intenta nuevamente.'
  } finally {
    if (!actual.signal.aborted) cargando.value = false
  }
}

watch(() => props.criterios, cargar, { immediate: true, deep: true })
onUnmounted(() => consulta?.abort())
</script>

<template>
  <section class="it-pagina">
    <div class="it-resumen">
      <dl>
        <div><dt>Ruta</dt><dd>{{ rutaTexto }}</dd></div>
        <div><dt>Fecha</dt><dd>{{ fechaCorta(criterios.fecha) }}</dd></div>
        <div><dt>Pasajeros</dt><dd>{{ pasajerosTexto }}</dd></div>
      </dl>
      <button type="button" class="it-boton-borde" @click="emit('modificar')">Modificar búsqueda</button>
    </div>

    <p v-if="cargando" role="status" class="it-mensaje">Buscando vuelos…</p>

    <div v-else-if="error" role="alert" class="it-mensaje it-mensaje--error">
      <p>{{ error }}</p>
      <button type="button" class="it-boton-borde" @click="cargar">Reintentar</button>
    </div>

    <SinResultados v-else-if="ordenados.length === 0" @modificar="emit('modificar')" />

    <template v-else>
      <div class="it-titulo">
        <div>
          <h1>Elige tu vuelo de {{ sentido }}</h1>
          <p role="status">
            {{ ordenados.length }} {{ ordenados.length === 1 ? 'vuelo encontrado' : 'vuelos encontrados' }}
            · {{ fechaCorta(criterios.fecha) }} · {{ ciudadOrigen ?? criterios.origen }} → {{ ciudadDestino ?? criterios.destino }}
          </p>
        </div>
        <small>Precios por pasajero, tasas incluidas</small>
      </div>

      <div class="it-cuerpo">
        <aside v-if="$slots.filtros" class="it-filtros"><slot name="filtros" /></aside>
        <div class="it-lista">
          <TarjetaItinerario
            v-for="itinerario in ordenados"
            :key="itinerario.tramos.map(t => t.vueloId).join('-')"
            :itinerario="itinerario"
            :pasajeros="criterios.pasajeros"
            @seleccionar="(i, t) => emit('seleccionar', i, t)"
          >
            <template #comparar="{ itinerario: it }"><slot name="comparar" :itinerario="it" /></template>
          </TarjetaItinerario>
        </div>
      </div>
      <slot name="barra-comparacion" />
    </template>
  </section>
</template>

<style scoped>
.it-pagina { width: min(1180px, calc(100% - 72px)); margin: 24px auto 64px; display: grid; gap: 20px; text-align: left; color: #142647; }
.it-resumen { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; padding: 12px 20px; box-shadow: 0 1px 3px rgb(20 38 71 / .06); }
.it-resumen dl { display: flex; gap: 0; margin: 0; flex-wrap: wrap; }
.it-resumen dl > div { padding-inline: 20px; border-left: 1px solid #e1e7f2; }
.it-resumen dl > div:first-child { padding-left: 0; border-left: 0; }
.it-resumen dt { font-size: .68rem; color: #51607d; }
.it-resumen dd { margin: 2px 0 0; font-size: .85rem; font-weight: 750; }
.it-boton-borde { min-height: 38px; padding: 0 18px; border: 1.5px solid #1452cc; border-radius: 8px; background: #fff; color: #1452cc; font-weight: 720; font-size: .82rem; }
.it-boton-borde:hover { background: #eef3fd; }
.it-titulo { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.it-titulo h1 { margin: 0; font-size: 1.15rem; }
.it-titulo p { margin: 4px 0 0; font-size: .75rem; color: #51607d; }
.it-titulo small { font-size: .7rem; color: #51607d; }
.it-cuerpo { display: grid; grid-template-columns: 1fr; gap: 20px; align-items: start; }
.it-cuerpo:has(.it-filtros) { grid-template-columns: 220px 1fr; }
.it-filtros { background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; padding: 16px; }
.it-lista { display: grid; gap: 14px; }
.it-mensaje { background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; padding: 28px; text-align: center; }
.it-mensaje--error { border-color: #f1b4b4; color: #991b1b; display: grid; gap: 12px; justify-items: center; }
.it-mensaje p { margin: 0; }
@media (max-width: 860px) {
  .it-pagina { width: calc(100% - 32px); }
  .it-cuerpo:has(.it-filtros) { grid-template-columns: 1fr; }
}
</style>
