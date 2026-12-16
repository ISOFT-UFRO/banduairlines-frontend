<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { buscarVuelosProgramados, listarAeropuertos } from '../../services/busqueda/programacionService'
import type { AeropuertoAdmin, VueloEncontrado } from '../../types/busqueda/programacion'

defineProps<{
  textoAccion: string
}>()

const emit = defineEmits<{
  seleccionar: [vuelo: VueloEncontrado]
}>()

const aeropuertos = ref<AeropuertoAdmin[]>([])
const origenId = ref<number | ''>('')
const destinoId = ref<number | ''>('')
const fecha = ref('')
const resultados = ref<VueloEncontrado[]>()
const error = ref('')
const buscando = ref(false)
let carga: AbortController | undefined

const puedeBuscar = computed(() =>
  origenId.value !== '' && destinoId.value !== '' && origenId.value !== destinoId.value && !!fecha.value,
)

const hora = (valor: string) => valor.replace('T', ' ').slice(0, 16)

onMounted(async () => {
  const actual = new AbortController()
  carga = actual
  try {
    aeropuertos.value = await listarAeropuertos(actual.signal)
  } catch (e) {
    if (!actual.signal.aborted) error.value = e instanceof Error ? e.message : 'No se pudieron cargar los aeropuertos.'
  }
})
onUnmounted(() => carga?.abort())

async function buscar() {
  if (!puedeBuscar.value) return
  buscando.value = true
  error.value = ''
  resultados.value = undefined
  try {
    resultados.value = await buscarVuelosProgramados(Number(origenId.value), Number(destinoId.value), fecha.value)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo buscar vuelos.'
  } finally {
    buscando.value = false
  }
}
</script>

<template>
  <form class="bv-tarjeta bv-busqueda" @submit.prevent="buscar">
    <label>Origen
      <select v-model="origenId">
        <option value="" disabled>Selecciona</option>
        <option v-for="a in aeropuertos" :key="a.id" :value="a.id">{{ a.ciudad }} ({{ a.codigoIata }})</option>
      </select>
    </label>
    <label>Destino
      <select v-model="destinoId">
        <option value="" disabled>Selecciona</option>
        <option v-for="a in aeropuertos" :key="a.id" :value="a.id">{{ a.ciudad }} ({{ a.codigoIata }})</option>
      </select>
    </label>
    <label>Fecha<input v-model="fecha" type="date" /></label>
    <button type="submit" class="bv-boton" :disabled="!puedeBuscar || buscando">
      {{ buscando ? 'Buscando…' : 'Buscar vuelos' }}
    </button>
  </form>

  <p v-if="error" role="alert" class="bv-alerta">{{ error }}</p>

  <div v-if="resultados" class="bv-tarjeta">
    <p v-if="!resultados.length" role="status" class="bv-vacio">No hay vuelos programados para esa ruta y fecha.</p>
    <ul v-else class="bv-lista">
      <li v-for="v in resultados" :key="v.id">
        <div>
          <strong>{{ v.codigoVuelo }}</strong>
          <span>{{ v.origen.codigoIata }} → {{ v.destino.codigoIata }} · {{ hora(v.salidaProgramada) }} – {{ hora(v.llegadaProgramada) }}</span>
          <small>{{ v.estado }} · ID {{ v.id }}</small>
        </div>
        <button type="button" class="bv-boton-borde" @click="emit('seleccionar', v)">{{ textoAccion }}</button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.bv-tarjeta { background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgb(20 38 71 / .06); display: grid; gap: 16px; }
.bv-busqueda { grid-template-columns: 1fr 1fr 1fr auto; align-items: end; }
.bv-busqueda label { display: grid; gap: 6px; font-size: .8rem; font-weight: 650; color: #33415f; }
.bv-busqueda select, .bv-busqueda input { min-height: 42px; padding: 0 12px; border: 1px solid #c9d3e6; border-radius: 8px; background: #fff; font: inherit; font-weight: 500; color: #142647; }
.bv-lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.bv-lista li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid #e1e7f2; border-radius: 10px; }
.bv-lista li div { display: grid; gap: 2px; font-size: .85rem; }
.bv-lista small { color: #51607d; }
.bv-vacio { margin: 0; font-size: .85rem; color: #51607d; }
.bv-alerta { margin: 0; padding: 12px 14px; border: 1px solid #f1b4b4; border-radius: 8px; background: #fdecec; color: #991b1b; font-size: .85rem; }
.bv-boton { min-height: 42px; padding: 0 22px; border: 0; border-radius: 8px; background: #1452cc; color: #fff; font-weight: 720; }
.bv-boton:disabled { opacity: .6; }
.bv-boton-borde { min-height: 38px; padding: 0 18px; border: 1.5px solid #1452cc; border-radius: 8px; background: #fff; color: #1452cc; font-weight: 720; }
@media (max-width: 720px) { .bv-busqueda { grid-template-columns: 1fr; } }
</style>
