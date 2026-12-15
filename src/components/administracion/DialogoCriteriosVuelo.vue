<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DialogoAdministracion from './DialogoAdministracion.vue'
import CampoAdministracion from './CampoAdministracion.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { listarAeropuertos } from '../../services/administracion/rutas'
import type { CriteriosVuelo } from '../../services/administracion/vuelos'

const props = defineProps<{ open: boolean; initial?: CriteriosVuelo; title?: string }>()
const emit = defineEmits<{ dismiss: []; select: [criteria: CriteriosVuelo] }>()
const origin = ref<number | ''>('')
const destination = ref<number | ''>('')
const date = ref('')
const attempted = ref(false)
const { data: airports, loading, error, refresh } = usarDatosAdministracion(signal => props.open ? listarAeropuertos(signal) : undefined)
const sameAirport = computed(() => !!origin.value && origin.value === destination.value)

watch(() => props.open, visible => {
  if (!visible) return
  origin.value = props.initial?.origin ?? ''
  destination.value = props.initial?.destination ?? ''
  date.value = props.initial?.date ?? ''
  attempted.value = false
})

function submit() {
  attempted.value = true
  if (!origin.value || !destination.value || !date.value || sameAirport.value) return
  emit('select', { origin: origin.value, destination: destination.value, date: date.value })
}
</script>

<template>
  <DialogoAdministracion :open="open" :title="title ?? 'Buscar por ruta y fecha'" class="admin-flight-picker" @dismiss="emit('dismiss')">
    <form class="admin-picker-form" @submit.prevent="submit">
      <div class="admin-form-grid">
        <CampoAdministracion label="Origen" arrow>
          <select v-model="origin" :disabled="!airports" required>
            <option value="" disabled>Seleccionar</option>
            <option v-for="airport in airports" :key="airport.id" :value="airport.id">{{ airport.ciudad }} ({{ airport.codigoIata }})</option>
          </select>
        </CampoAdministracion>
        <CampoAdministracion label="Destino" arrow>
          <select v-model="destination" :disabled="!airports" required>
            <option value="" disabled>Seleccionar</option>
            <option v-for="airport in airports" :key="airport.id" :value="airport.id">{{ airport.ciudad }} ({{ airport.codigoIata }})</option>
          </select>
        </CampoAdministracion>
        <CampoAdministracion label="Fecha de salida"><input v-model="date" type="date" required></CampoAdministracion>
      </div>
      <p v-if="loading" role="status">Cargando aeropuertos…</p>
      <p v-else-if="error" class="admin-error" role="alert">{{ error }} <button type="button" class="admin-text-button" @click="refresh">Reintentar</button></p>
      <p v-else-if="airports && airports.length < 2" role="status">Se requieren al menos dos aeropuertos para iniciar la búsqueda.</p>
      <p v-if="attempted && sameAirport" class="admin-error" role="alert">Selecciona aeropuertos distintos.</p>
      <div class="admin-actions">
        <button type="button" class="admin-button" @click="emit('dismiss')">Cancelar</button>
        <button type="submit" class="admin-button primary" :disabled="loading || !airports || airports.length < 2">Buscar</button>
      </div>
    </form>
  </DialogoAdministracion>
</template>
