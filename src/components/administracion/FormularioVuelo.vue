<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import ConsultaAeronave from '../../components/administracion/ConsultaAeronave.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { contarAsientosPorCabina, obtenerAeronave, aeronavesConocidas, listarAsientos, recuperarAeronavesRecientes, type Aeronave } from '../../services/administracion/aeronaves'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import { listarRutasActivas, codigoRuta } from '../../services/administracion/rutas'
import { clasesCabina, validarId } from '../../services/administracion/tarifas'
import { borradorVuelo, estadoVuelo, vuelosProgramados, recordarVueloProgramado, guardarVuelo, type BorradorVuelo } from '../../services/administracion/vuelos'
import line1 from '../../assets/administracion/campo-programacion-1.svg'
import line3 from '../../assets/administracion/campo-programacion-3.svg'
import line4 from '../../assets/administracion/campo-programacion-4.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const editing = route.name === 'admin-vuelo-editar'
const id = validarId(route.params.id)
const previous = vuelosProgramados.value.find(item => item.id === id)
const empty: BorradorVuelo = { code: '', route: '', aircraft: '', departureDate: '', departureTime: '', arrivalDate: '', arrivalTime: '' }
const initial: BorradorVuelo = previous ? {
  code: previous.codigoVuelo, route: previous.rutaId, aircraft: previous.aeronaveId,
  departureDate: previous.salidaProgramada.slice(0, 10), departureTime: previous.salidaProgramada.slice(11, 19),
  arrivalDate: previous.llegadaProgramada.slice(0, 10), arrivalTime: previous.llegadaProgramada.slice(11, 19),
} : (!editing ? borradorVuelo.value ?? empty : empty)

const draft = reactive({ ...initial })
const baseline = ref(JSON.stringify(initial))
const dirty = computed(() => JSON.stringify(draft) !== baseline.value)
const lookup = ref(false)
const saving = ref(false)
const failure = ref('')
const notice = ref('')
const { data: routes, loading: loadingRoutes, error: routeError, refresh: refreshRoutes } = usarDatosAdministracion(listarRutasActivas)
const { loading: loadingRecent, error: recentError, refresh: refreshRecent } = usarDatosAdministracion(recuperarAeronavesRecientes)
const { data: aircraft, loading: loadingAircraft, error: aircraftError, refresh: refreshAircraft } = usarDatosAdministracion(signal =>
  draft.aircraft ? obtenerAeronave(draft.aircraft, signal) : undefined,
)
const { data: seats, loading: loadingSeats, error: seatsError, refresh: refreshSeats } = usarDatosAdministracion(signal =>
  draft.aircraft ? listarAsientos(draft.aircraft, signal) : undefined,
)
const blocked = computed(() => !sesionAdministracion.value || saving.value || (editing && !previous))
const canSave = computed(() => !blocked.value && !loadingAircraft.value && aircraft.value?.estado === 'ACTIVA'
  && aircraft.value.id === draft.aircraft && routes.value?.some(item => item.id === draft.route))
const options = computed(() => aeronavesConocidas.value.filter(item => item.estado === 'ACTIVA'))
const capacity = computed(() => contarAsientosPorCabina(seats.value ?? []))

function chooseAircraft(value: Aeronave) {
  draft.aircraft = value.id
  lookup.value = false
}

function saveDraft() {
  if (blocked.value || editing) return
  borradorVuelo.value = { ...draft }
  baseline.value = JSON.stringify(draft)
  notice.value = 'El borrador se guardó en esta sesión.'
}

function retry() {
  refreshRecent()
  if (routeError.value) refreshRoutes()
  if (aircraftError.value) refreshAircraft()
  if (seatsError.value) refreshSeats()
}

async function submit() {
  const session = sesionAdministracion.value
  if (!session || !canSave.value || !draft.route || !draft.aircraft) return
  const codigoVuelo = draft.code.trim().toUpperCase()
  const salidaProgramada = draft.departureDate + 'T' + draft.departureTime.padEnd(8, ':00')
  const llegadaProgramada = draft.arrivalDate + 'T' + draft.arrivalTime.padEnd(8, ':00')
  if (!codigoVuelo || !draft.departureDate || !draft.departureTime || !draft.arrivalDate || !draft.arrivalTime) {
    failure.value = 'Completa el código y los horarios de salida y llegada.'
    return
  }
  if (llegadaProgramada <= salidaProgramada) {
    failure.value = 'La llegada debe ser posterior a la salida.'
    return
  }
  saving.value = true
  failure.value = ''
  let savedId: number
  try {
    const result = await guardarVuelo({ codigoVuelo, rutaId: draft.route, aeronaveId: draft.aircraft, salidaProgramada, llegadaProgramada }, id)
    savedId = result.id
    if (sesionAdministracion.value === session) {
      recordarVueloProgramado(result)
      if (!editing) borradorVuelo.value = undefined
    }
    baseline.value = JSON.stringify(draft)
  } catch (cause) {
    failure.value = mensajeError(cause)
    return
  } finally {
    saving.value = false
  }
  await router.push({ name: 'admin-vuelo-detalle', params: { id: savedId }, query: { guardado: '1' } })
}
</script>

<template>
  <nav class="admin-crumb" aria-label="Ubicación"><RouterLink :to="{ name: 'admin-vuelos' }">Vuelos</RouterLink> / {{ editing ? 'Editar programación' : 'Programar vuelo' }}</nav>
  <EncabezadoPagina :title="editing ? 'Editar programación' : 'Programar vuelo'" subtitle="Define la ruta, la aeronave y los horarios de un vuelo." class="admin-schedule-header" />

  <AvisoAdministracion v-if="notice" title="Borrador guardado" :message="notice" @dismiss="notice = ''" />

  <form class="admin-card admin-route-form admin-schedule-form" @submit.prevent="submit">
    <h2>Datos del vuelo</h2>
    <div class="admin-form-grid">
      <CampoAdministracion label="Código de vuelo *" :line-asset="line1">
        <input v-model="draft.code" maxlength="10" placeholder="Ej. BA123" :disabled="blocked" required>
      </CampoAdministracion>
      <CampoAdministracion label="Ruta *" arrow :line-asset="line1">
        <select v-model="draft.route" :class="{ placeholder: !draft.route }" :disabled="blocked || !routes" required>
          <option value="" disabled>Seleccionar ruta</option>
          <option v-for="item in routes" :key="item.id" :value="item.id">{{ codigoRuta(item) }}</option>
        </select>
      </CampoAdministracion>
      <div class="admin-aircraft-criterion">
        <CampoAdministracion label="Avión *" arrow :line-asset="line1">
          <select v-model="draft.aircraft" :class="{ placeholder: !draft.aircraft }" :disabled="blocked" required>
            <option value="" disabled>Seleccionar aeronave</option>
            <option v-if="draft.aircraft && !options.some(item => item.id === draft.aircraft)" :value="draft.aircraft">
              {{ aircraft ? aircraft.matricula + ' · ' + aircraft.modelo : 'Aeronave #' + draft.aircraft }}
            </option>
            <option v-for="item in options" :key="item.id" :value="item.id">{{ item.matricula }} · {{ item.modelo }}</option>
          </select>
        </CampoAdministracion>
        <button type="button" class="admin-text-button" :disabled="blocked" @click="lookup = true">Consultar aeronave por ID</button>
      </div>
    </div>
    <div class="admin-form-grid admin-grid-four">
      <CampoAdministracion label="Fecha de salida *" :line-asset="line3" :prompt="draft.departureDate ? undefined : 'dd/mm/aaaa'"><input v-model="draft.departureDate" type="date" :disabled="blocked" required></CampoAdministracion>
      <CampoAdministracion label="Hora de salida *" :line-asset="line3" :prompt="draft.departureTime ? undefined : 'hh:mm'"><input v-model="draft.departureTime" type="time" step="1" :disabled="blocked" required></CampoAdministracion>
      <CampoAdministracion label="Fecha de llegada *" :line-asset="line3" :prompt="draft.arrivalDate ? undefined : 'dd/mm/aaaa'"><input v-model="draft.arrivalDate" type="date" :disabled="blocked" required></CampoAdministracion>
      <CampoAdministracion label="Hora de llegada *" :line-asset="line3" :prompt="draft.arrivalTime ? undefined : 'hh:mm'"><input v-model="draft.arrivalTime" type="time" step="1" :disabled="blocked" required></CampoAdministracion>
    </div>
    <div class="admin-form-grid admin-form-grid-pair">
      <CampoAdministracion label="Puerta de embarque" :line-asset="line4"><output class="admin-field-value-empty">—</output></CampoAdministracion>
      <CampoAdministracion label="Estado de programación" :line-asset="line4"><output>{{ estadoVuelo(previous?.estado ?? 'PROGRAMADO') }}</output></CampoAdministracion>
    </div>
    <div class="admin-form-intro"><h2>Cabinas y capacidad</h2><p>Asientos registrados por clase en la aeronave seleccionada.</p></div>
    <div class="admin-table-scroll">
      <table class="admin-table admin-schedule-table">
        <colgroup><col style="width: 21%"><col style="width: 13%"><col></colgroup>
        <thead><tr><th>Clase</th><th>Disponible</th><th>Capacidad</th></tr></thead>
        <tbody>
          <tr v-for="(label, value) in clasesCabina" :key="value">
            <td>{{ label }}</td><td>{{ seats ? (capacity.get(value) ? 'Sí' : 'No') : '—' }}</td>
            <td>{{ seats ? (capacity.get(value) ?? 0) + (capacity.get(value) === 1 ? ' pasajero' : ' pasajeros') : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <EstadoFormulario :loading="loadingRoutes || loadingAircraft || loadingSeats || loadingRecent" :error="routeError || aircraftError || seatsError || recentError" @retry="retry" @request-login="emit('request-login')" />
    <p v-if="editing && !previous" class="admin-error" role="alert">Los datos de edición están disponibles para vuelos programados en esta sesión.</p>
    <p v-if="aircraft && aircraft.estado !== 'ACTIVA'" class="admin-error" role="alert">La aeronave seleccionada no está activa.</p>
    <p v-if="failure" class="admin-error" role="alert">{{ failure }}</p>
    <div class="admin-actions">
      <RouterLink class="admin-button" :to="id ? { name: 'admin-vuelo-detalle', params: { id } } : { name: 'admin-vuelos' }">Cancelar</RouterLink>
      <button v-if="!editing" class="admin-button" type="button" :disabled="blocked" @click="saveDraft">Guardar borrador</button>
      <button class="admin-button primary" type="submit" :disabled="!canSave">{{ saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Programar vuelo' }}</button>
    </div>
  </form>

  <ConsultaAeronave :open="lookup" @dismiss="lookup = false" @select="chooseAircraft" />
  <DialogoCambiosSinGuardar :dirty="dirty" :saving="saving" />
</template>
