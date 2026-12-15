<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import DialogoAdministracion from './DialogoAdministracion.vue'
import CampoAdministracion from './CampoAdministracion.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { mensajeError } from '../../services/administracion/api'
import { listarAeropuertos } from '../../services/administracion/rutas'
import { buscarVuelos, validarId, type SeleccionVuelo } from '../../services/administracion/tarifas'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ dismiss: []; select: [flight: SeleccionVuelo] }>()
const origin = ref<number | ''>('')
const destination = ref<number | ''>('')
const date = ref('')
const knownId = ref<number | ''>('')
const results = shallowRef<Awaited<ReturnType<typeof buscarVuelos>>>()
const queryError = ref('')
const searching = ref(false)
const { data: airports, loading, error, refresh } = usarDatosAdministracion(signal => props.open ? listarAeropuertos(signal) : undefined)
let controller: AbortController | undefined

watch(() => props.open, (open, _, onCleanup) => {
  if (open) onCleanup(() => controller?.abort())
  else searching.value = false
})

async function search() {
  if (searching.value || !origin.value || !destination.value || !date.value) return
  results.value = undefined
  if (origin.value === destination.value) {
    queryError.value = 'Selecciona aeropuertos distintos.'
    return
  }
  queryError.value = ''
  const signal = (controller = new AbortController()).signal
  searching.value = true
  try {
    const flights = await buscarVuelos(origin.value, destination.value, date.value, signal)
    if (!signal.aborted) results.value = flights
  } catch (cause) {
    if (!signal.aborted) queryError.value = mensajeError(cause)
  } finally {
    if (!signal.aborted) searching.value = false
  }
}

function selectKnown() {
  const id = validarId(knownId.value)
  if (id !== undefined) emit('select', { id })
}
</script>

<template>
  <DialogoAdministracion :open="open" title="Seleccionar vuelo" class="admin-flight-picker" @dismiss="emit('dismiss')">
    <form class="admin-picker-form" @submit.prevent="search">
      <p>Busca por origen, destino y fecha de salida.</p>
      <div class="admin-form-grid">
        <CampoAdministracion label="Origen" arrow>
          <select v-model="origin" :disabled="loading || !airports || searching" required>
            <option value="" disabled>Seleccionar</option>
            <option v-for="airport in airports" :key="airport.id" :value="airport.id">{{ airport.ciudad }} ({{ airport.codigoIata }})</option>
          </select>
        </CampoAdministracion>
        <CampoAdministracion label="Destino" arrow>
          <select v-model="destination" :disabled="loading || !airports || searching" required>
            <option value="" disabled>Seleccionar</option>
            <option v-for="airport in airports" :key="airport.id" :value="airport.id">{{ airport.ciudad }} ({{ airport.codigoIata }})</option>
          </select>
        </CampoAdministracion>
        <CampoAdministracion label="Fecha de salida">
          <input v-model="date" type="date" :disabled="searching" required>
        </CampoAdministracion>
      </div>
      <p v-if="error" class="admin-error" role="alert">{{ error }} <button type="button" class="admin-text-button" @click="refresh">Reintentar</button></p>
      <p v-if="queryError" class="admin-error" role="alert">{{ queryError }}</p>
      <div class="admin-actions"><button class="admin-button primary" :disabled="loading || !airports || searching">{{ searching ? 'Buscando…' : 'Buscar vuelos' }}</button></div>
    </form>

    <ul v-if="results?.length" class="admin-flight-results">
      <li v-for="result in results" :key="result.id">
        <button class="admin-button compact" type="button" @click="emit('select', { id: result.id, code: result.codigoVuelo })">
          {{ result.codigoVuelo }} · {{ result.salidaProgramada.slice(11, 16) }}
        </button>
      </li>
    </ul>
    <p v-else-if="results" role="status">No hay vuelos para estos criterios.</p>

    <form class="admin-picker-form admin-picker-id" @submit.prevent="selectKnown">
      <CampoAdministracion label="ID de vuelo" kind="pair">
        <input v-model.number="knownId" type="number" min="1" step="1" :max="Number.MAX_SAFE_INTEGER" placeholder="Si ya conoces el ID" required>
      </CampoAdministracion>
      <button type="submit" class="admin-button" :disabled="!validarId(knownId)">Usar ID</button>
    </form>
  </DialogoAdministracion>
</template>
