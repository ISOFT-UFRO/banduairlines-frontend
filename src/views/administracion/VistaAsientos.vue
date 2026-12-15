<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import InterruptorAdministracion from '../../components/administracion/InterruptorAdministracion.vue'
import CuadriculaAsientos from '../../components/administracion/CuadriculaAsientos.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import { crearAsiento, obtenerAeronave, listarAsientos, recordarAeronave, codigoAsiento, type Asiento } from '../../services/administracion/aeronaves'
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
const code = ref('')
const cabin = ref<ClaseCabina>('ECONOMY')
const preferred = ref(false)
const error = ref('')
const saving = ref(false)
const notice = ref('')
const selected = computed(() => seats.value?.find(seat => seat.id === selectedId.value))
const selectedCodes = computed(() => new Set(selected.value ? [codigoAsiento(selected.value)] : []))
const dirty = computed(() => adding.value && !!(code.value.trim() || cabin.value !== 'ECONOMY' || preferred.value))
const canAdd = computed(() => !!sesionAdministracion.value && !!aircraft.value && !!seats.value && !saving.value)

watch(aircraft, value => { if (value) recordarAeronave(value) })

function reset() {
  code.value = ''
  preferred.value = false
  cabin.value = 'ECONOMY'
  error.value = ''
}

function startAdd() {
  if (!canAdd.value || adding.value) return
  reset()
  selectedId.value = undefined
  adding.value = true
}

async function pick(seat?: Asiento) {
  if (saving.value || (dirty.value && !await guard.value?.confirmDiscard())) return
  adding.value = false
  selectedId.value = seat?.id
  reset()
}

async function submit() {
  if (!id || !adding.value || !canAdd.value) return
  const match = /^([1-9]\d*)([A-Z])$/.exec(code.value.trim().toUpperCase())
  const row = Number(match?.[1])
  const letter = match?.[2]
  if (!match || !letter || row > 2_147_483_647) {
    error.value = 'Ingresa un código con número de fila y letra, por ejemplo 1A.'
    return
  }
  if (seats.value?.some(seat => seat.fila === row && seat.letra === letter)) {
    error.value = 'Ya existe un asiento con ese código en esta aeronave.'
    return
  }

  saving.value = true
  error.value = ''
  try {
    const record = await crearAsiento(id, { fila: row, letra: letter, claseCabina: cabin.value, esPreferente: preferred.value })
    selectedId.value = record.id
    adding.value = false
    reset()
    notice.value = 'Se registró el asiento ' + codigoAsiento(record) + '.'
    refreshSeats()
    refreshAircraft()
  } catch (cause) {
    error.value = mensajeError(cause)
  } finally {
    saving.value = false
  }
}

function retry() {
  if (aircraftError.value) refreshAircraft()
  if (seatsError.value) refreshSeats()
}
</script>

<template>
  <EncabezadoPagina class="admin-seat-header" title="Mapa de asientos" subtitle="Consulta la distribución de la aeronave y agrega nuevos asientos.">
    <button type="button" class="admin-button primary" :disabled="!canAdd || adding" @click="startAdd">Agregar asiento</button>
  </EncabezadoPagina>

  <AvisoAdministracion v-if="notice" title="Asiento guardado" :message="notice" @dismiss="notice = ''" />
  <EstadoFormulario :loading="aircraftLoading || seatsLoading" :error="aircraftError || seatsError"
    @request-login="emit('request-login')" @retry="retry" />

  <div class="admin-seating-layout">
    <section class="admin-card admin-seat-map">
      <h2>{{ aircraft ? aircraft.modelo + ' · ' + aircraft.matricula : 'Distribución de asientos' }}</h2>
      <p>Selecciona un asiento para consultar su configuración.</p>
      <CuadriculaAsientos v-if="seats?.length && aircraft" :seats="seats"
        :selected-codes="selectedCodes" :disabled="saving" @select="pick" />
      <p v-else-if="seats && aircraft && !seatsLoading" role="status">Todavía no hay asientos registrados.</p>
    </section>

    <form class="admin-card admin-route-form admin-seat-form" @submit.prevent="submit">
      <div class="admin-form-intro">
        <h2>{{ adding ? 'Agregar asiento' : 'Detalle del asiento' }}</h2>
        <p>Propiedades del asiento seleccionado.</p>
      </div>
      <CampoAdministracion label="Código" :line-asset="line">
        <input v-if="adding" v-model="code" maxlength="11" placeholder="Ej. 1A" pattern="[1-9][0-9]*[A-Za-z]" :disabled="saving || !sesionAdministracion" required>
        <input v-else :value="selected ? codigoAsiento(selected) : ''" placeholder="—" readonly>
      </CampoAdministracion>
      <CampoAdministracion label="Precio" :line-asset="line"><input value="—" readonly></CampoAdministracion>
      <CampoAdministracion label="Clase" arrow :line-asset="line">
        <select v-if="adding" v-model="cabin" :disabled="saving || !sesionAdministracion">
          <option v-for="(label, value) in clasesCabina" :key="value" :value="value">{{ label }}</option>
        </select>
        <input v-else :value="selected ? clasesCabina[selected.claseCabina] : ''" placeholder="—" readonly>
      </CampoAdministracion>

      <InterruptorAdministracion v-if="adding" v-model="preferred" label="Asiento preferente" :disabled="saving || !sesionAdministracion" />
      <InterruptorAdministracion v-else :model-value="selected?.esPreferente ?? false" label="Asiento preferente" disabled />
      <p class="admin-list-note">La API aún no admite editar asientos, su precio ni su disponibilidad.</p>

      <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
      <div v-if="adding" class="admin-actions">
        <button type="button" class="admin-button" :disabled="saving" @click="pick()">Cancelar</button>
        <button type="submit" class="admin-button primary" :disabled="!canAdd">{{ saving ? 'Guardando…' : 'Guardar asiento' }}</button>
      </div>
      <div v-else class="admin-actions">
        <RouterLink class="admin-button" :to="id ? { name: 'admin-aeronave-detalle', params: { id } } : { name: 'admin-aeronaves' }">
          Volver a aeronave
        </RouterLink>
      </div>
    </form>
  </div>
  <DialogoCambiosSinGuardar ref="guard" :dirty="dirty" :saving="saving" />
</template>
