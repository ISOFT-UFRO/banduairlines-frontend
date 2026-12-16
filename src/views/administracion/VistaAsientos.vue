<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import DialogoEliminar from '../../components/administracion/DialogoEliminar.vue'
import InterruptorAdministracion from '../../components/administracion/InterruptorAdministracion.vue'
import CuadriculaAsientos from '../../components/administracion/CuadriculaAsientos.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import { actualizarAsiento, crearAsiento, eliminarAsiento, obtenerAeronave, listarAsientos, codigoAsiento, type Asiento } from '../../services/administracion/aeronaves'
import { clasesCabina, validarId, type ClaseCabina } from '../../services/administracion/tarifas'
import line from '../../assets/administracion/campo-asiento.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const id = validarId(useRoute().params.id)
const { data: aircraft, loading: aircraftLoading, error: aircraftError, refresh: refreshAircraft } = usarDatosAdministracion(signal =>
  id ? obtenerAeronave(id, signal) : undefined,
)
const { data: seats, loading: seatsLoading, error: seatsError, refresh: refreshSeats } = usarDatosAdministracion(signal =>
  id ? listarAsientos(id, signal) : undefined,
)

const guard = useTemplateRef('guard')
const selectedId = ref<number>()
const adding = ref(false)
const removing = ref(false)
const code = ref('')
const cabin = ref<ClaseCabina>('ECONOMY')
const preferred = ref(false)
const error = ref('')
const saving = ref(false)
const notice = ref<{ title: string; message: string }>()
const selected = computed(() => seats.value?.find(seat => seat.id === selectedId.value))
const selectedCodes = computed(() => new Set(selected.value ? [codigoAsiento(selected.value)] : []))
const dirty = computed(() => {
  if (adding.value) return !!(code.value.trim() || cabin.value !== 'ECONOMY' || preferred.value)
  const seat = selected.value
  return !!seat && (code.value.trim().toUpperCase() !== codigoAsiento(seat)
    || cabin.value !== seat.claseCabina || preferred.value !== seat.esPreferente)
})
const canEdit = computed(() => !!sesionAdministracion.value && !!aircraft.value && !!seats.value && !saving.value)

const editable = computed(() => canEdit.value && (adding.value || !!selected.value))

function reset(seat?: Asiento) {
  code.value = seat ? codigoAsiento(seat) : ''
  preferred.value = seat?.esPreferente ?? false
  cabin.value = seat?.claseCabina ?? 'ECONOMY'
  error.value = ''
}

async function startAdd() {
  if (!canEdit.value || adding.value || (dirty.value && !await guard.value?.confirmDiscard())) return
  reset()
  selectedId.value = undefined
  adding.value = true
}

async function pick(seat?: Asiento) {
  if (saving.value || (dirty.value && !await guard.value?.confirmDiscard())) return
  adding.value = false
  selectedId.value = seat?.id
  reset(seat)
}

async function submit() {
  if (!id || !editable.value) return
  const match = /^([1-9]\d*)([A-Z])$/.exec(code.value.trim().toUpperCase())
  const row = Number(match?.[1])
  const letter = match?.[2]
  if (!match || !letter || row > 2_147_483_647) {
    error.value = 'Ingresa un código con número de fila y letra, por ejemplo 1A.'
    return
  }
  if (seats.value?.some(seat => seat.id !== selectedId.value && seat.fila === row && seat.letra === letter)) {
    error.value = 'Ya existe un asiento con ese código en esta aeronave.'
    return
  }

  saving.value = true
  error.value = ''
  try {
    const input = { fila: row, letra: letter, claseCabina: cabin.value, esPreferente: preferred.value }
    const record = selectedId.value ? await actualizarAsiento(selectedId.value, input) : await crearAsiento(id, input)
    notice.value = {
      title: 'Asiento guardado',
      message: (adding.value ? 'Se registró' : 'Se actualizó') + ' el asiento ' + codigoAsiento(record) + '.',
    }
    adding.value = false
    selectedId.value = record.id
    reset(record)
    reload()
  } catch (cause) {
    error.value = mensajeError(cause)
  } finally {
    saving.value = false
  }
}

function removed() {
  notice.value = { title: 'Asiento eliminado', message: selected.value ? 'Se eliminó el asiento ' + codigoAsiento(selected.value) + '.' : '' }
  removing.value = false
  selectedId.value = undefined
  reset()
  reload()
}

function reload() {
  refreshSeats()
  refreshAircraft()
}

function retry() {
  if (aircraftError.value) refreshAircraft()
  if (seatsError.value) refreshSeats()
}
</script>

<template>
  <EncabezadoPagina class="admin-seat-header" title="Mapa de asientos" subtitle="Consulta la distribución de la aeronave y administra sus asientos.">
    <button type="button" class="admin-button primary" :disabled="!canEdit || adding" @click="startAdd">Agregar asiento</button>
  </EncabezadoPagina>

  <AvisoAdministracion v-if="notice" :title="notice.title" :message="notice.message" @dismiss="notice = undefined" />
  <EstadoFormulario :loading="aircraftLoading || seatsLoading" :error="aircraftError || seatsError"
    @request-login="emit('request-login')" @retry="retry" />

  <div class="admin-seating-layout">
    <section class="admin-card admin-seat-map">
      <h2>{{ aircraft ? aircraft.modelo + ' · ' + aircraft.matricula : 'Distribución de asientos' }}</h2>
      <p>Selecciona un asiento para editarlo o eliminarlo.</p>
      <CuadriculaAsientos v-if="seats?.length && aircraft" :seats="seats"
        :selected-codes="selectedCodes" :disabled="saving" @select="pick" />
      <p v-else-if="seats && aircraft && !seatsLoading" role="status">Todavía no hay asientos registrados.</p>
    </section>

    <form class="admin-card admin-route-form admin-seat-form" @submit.prevent="submit">
      <div class="admin-form-intro">
        <h2>{{ adding ? 'Agregar asiento' : 'Editar asiento' }}</h2>
        <p>{{ adding || selectedId ? 'Define el código, la clase y si es preferente.' : 'Selecciona un asiento del mapa.' }}</p>
      </div>
      <CampoAdministracion label="Código" :line-asset="line">
        <input v-model="code" maxlength="11" placeholder="Ej. 1A" pattern="[1-9][0-9]*[A-Za-z]" :disabled="!editable" required>
      </CampoAdministracion>
      <CampoAdministracion label="Clase" arrow :line-asset="line">
        <select v-model="cabin" :disabled="!editable">
          <option v-for="(label, value) in clasesCabina" :key="value" :value="value">{{ label }}</option>
        </select>
      </CampoAdministracion>

      <InterruptorAdministracion v-model="preferred" label="Asiento preferente" :disabled="!editable" />
      <p class="admin-list-note">El pasaje se cobra según la tarifa del vuelo. El cargo por asiento preferente se define en Servicios.</p>

      <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
      <div v-if="adding || selectedId" class="admin-actions">
        <button v-if="!adding" type="button" class="admin-button danger" :disabled="!editable" @click="removing = true">Eliminar</button>
        <button type="button" class="admin-button" :disabled="saving" @click="pick()">Cancelar</button>
        <button type="submit" class="admin-button primary" :disabled="!editable || !dirty">{{ saving ? 'Guardando…' : 'Guardar' }}</button>
      </div>
      <div v-else class="admin-actions">
        <RouterLink class="admin-button" :to="id ? { name: 'admin-aeronave-detalle', params: { id } } : { name: 'admin-aeronaves' }">
          Volver a aeronave
        </RouterLink>
      </div>
    </form>
  </div>
  <DialogoEliminar :open="removing" title="Eliminar asiento" :remove="() => eliminarAsiento(selectedId!)"
    @dismiss="removing = false" @removed="removed">
    <p>Se eliminará el asiento {{ selected ? codigoAsiento(selected) : '' }}. Esta acción no se puede deshacer.</p>
  </DialogoEliminar>
  <DialogoCambiosSinGuardar ref="guard" :dirty="dirty" :saving="saving" />
</template>
