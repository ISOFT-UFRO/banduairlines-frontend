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
.bv-tarjeta { background: var(--color-bg-surface); border: 1px solid var(--color-border); border-radius: 12px; padding: 24px; box-shadow: var(--shadow-sm); display: grid; gap: 16px; }
.bv-busqueda { grid-template-columns: 1fr 1fr 1fr auto; align-items: end; }
.bv-busqueda label { display: grid; gap: 6px; font-size: var(--font-size-xs); font-weight: var(--font-weight-semibold); color: var(--color-text-secondary); }
.bv-busqueda select, .bv-busqueda input { min-height: 42px; padding: 0 12px; border: 1px solid var(--color-border-strong); border-radius: 8px; background: var(--color-bg-surface); font: inherit; font-weight: var(--font-weight-medium); color: var(--color-text-primary); }
.bv-lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.bv-lista li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--color-border); border-radius: 10px; }
.bv-lista li div { display: grid; gap: 2px; font-size: var(--font-size-sm); }
.bv-lista small { color: var(--color-text-secondary); }
.bv-vacio { margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.bv-alerta { margin: 0; padding: 12px 14px; border: 1px solid var(--color-danger-border); border-radius: 8px; background: var(--color-danger-bg); color: var(--color-danger); font-size: var(--font-size-sm); }
.bv-boton { min-height: 42px; padding: 0 22px; border: 0; border-radius: 8px; background: var(--color-primary); color: var(--color-text-inverse); font-weight: var(--font-weight-bold); }
.bv-boton:disabled { opacity: .6; }
.bv-boton-borde { min-height: 38px; padding: 0 18px; border: 1.5px solid var(--color-primary); border-radius: 8px; background: var(--color-bg-surface); color: var(--color-primary); font-weight: var(--font-weight-bold); }
@media (max-width: 720px) { .bv-busqueda { grid-template-columns: 1fr; } }
</style>
