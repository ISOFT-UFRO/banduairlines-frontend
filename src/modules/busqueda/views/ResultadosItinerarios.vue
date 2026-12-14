<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import SinResultados from '../components/SinResultados.vue'
import TarjetaItinerario from '../components/TarjetaItinerario.vue'
import { buscarItinerarios } from '../services/itinerarios'
import type { CriteriosItinerario, Itinerario, TarifaItinerario } from '../types/itinerarios'
import { etiquetaPasajeros, fechaDeViaje } from '../utils/formatoItinerario'

const props = defineProps<{ criterios: CriteriosItinerario }>()

const emit = defineEmits<{
  modificar: []
  
  seleccionar: [itinerario: Itinerario, tarifa: TarifaItinerario]
}>()

const itinerarios = ref<Itinerario[]>([])
const cargando = ref(false)
const error = ref('')
let consulta: AbortController | undefined

const totalPasajeros = computed(() => {
  const { cantidadAdultos, cantidadNinos, cantidadBebes } = props.criterios.pasajeros
  return cantidadAdultos + cantidadNinos + cantidadBebes
})

const ordenados = computed(() => [...itinerarios.value].sort((a, b) => {
  const precio = (i: Itinerario) => Math.min(...i.tarifas.map(t => t.precioPorPasajero))
  return precio(a) - precio(b) || a.horarioSalida.localeCompare(b.horarioSalida)
}))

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
  <main class="resultados">
    <header class="resultados__cabecera">
      <div>
        <h1>{{ criterios.origen }} → {{ criterios.destino }}</h1>
        <p>{{ fechaDeViaje(criterios.fecha) }} · {{ etiquetaPasajeros(totalPasajeros) }}</p>
      </div>
      <button type="button" class="boton-secundario" @click="emit('modificar')">Modificar búsqueda</button>
    </header>

    <p v-if="cargando" role="status" class="mensaje">Buscando vuelos…</p>

    <div v-else-if="error" role="alert" class="mensaje mensaje--error">
      <p>{{ error }}</p>
      <button type="button" class="boton-secundario" @click="cargar">Reintentar</button>
    </div>

    <SinResultados v-else-if="ordenados.length === 0" @modificar="emit('modificar')" />

    <template v-else>
      <p role="status" class="resultados__conteo">
        <strong>{{ ordenados.length }}</strong>
        {{ ordenados.length === 1 ? 'alternativa encontrada' : 'alternativas encontradas' }}
      </p>
      <div class="resultados__lista">
        <TarjetaItinerario
          v-for="itinerario in ordenados"
          :key="itinerario.tramos.map(t => t.vueloId).join('-')"
          :itinerario="itinerario"
          :pasajeros="criterios.pasajeros"
          @seleccionar="(i, t) => emit('seleccionar', i, t)"
        />
      </div>
    </template>
  </main>
</template>

<style scoped>
.resultados { text-align: left; max-width: 1000px; margin: 0 auto; padding: 24px 16px 64px; display: grid; gap: 16px; }
.resultados__cabecera { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
.resultados__cabecera h1 { margin: 0; font-size: 1.6rem; }
.resultados__cabecera p { margin: 4px 0 0; color: #51607d; }
.resultados__conteo { margin: 0; color: #51607d; }
.resultados__lista { display: grid; gap: 16px; }
.mensaje { background: #fff; border: 1px solid #d8e0ef; border-radius: 14px; padding: 24px; text-align: center; }
.mensaje--error { border-color: #fca5a5; color: #991b1b; display: grid; gap: 12px; justify-items: center; }
.boton-secundario { border: 1px solid #2b6de8; border-radius: 10px; background: #fff; color: #2b6de8; font-weight: 600; padding: 10px 16px; }
</style>
