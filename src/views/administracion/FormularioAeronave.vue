<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import EditorAsientos from '../../components/administracion/EditorAsientos.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import { actualizarAeronave, crearAeronave, estadosAeronave, obtenerAeronave } from '../../services/administracion/aeronaves'
import { mapaAsientosPredeterminado } from '../../services/administracion/mapaAsientos'
import { validarId } from '../../services/administracion/tarifas'
import line from '../../assets/administracion/linea-campo-doble.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const editing = route.name === 'admin-aeronave-editar'
const existing = editing || route.name === 'admin-aeronave-detalle'
const readonly = existing && !editing
const editingMap = computed(() => !existing && route.query.mapa === '1')
const mapHeader = useTemplateRef<InstanceType<typeof EncabezadoPagina>>('mapHeader')
const editMapButton = useTemplateRef<HTMLButtonElement>('editMapButton')
const id = validarId(route.params.id)
const registration = ref('')
const model = ref('')
const seats = ref(mapaAsientosPredeterminado())
const originalLayout = JSON.stringify(seats.value)
const saving = ref(false)
const saved = ref(false)
const errorGuardado = ref('')
const { data: aircraft, loading, error, refresh } = usarDatosAdministracion(signal =>
  existing && id ? obtenerAeronave(id, signal) : undefined,
)

const blocked = computed(() => !sesionAdministracion.value || saving.value || (existing && !aircraft.value))
const dirty = computed(() => {
  if (readonly || saved.value) return false
  if (editing) return !!aircraft.value && (registration.value !== aircraft.value.matricula || model.value !== aircraft.value.modelo)
  return !!(registration.value.trim() || model.value.trim() || JSON.stringify(seats.value) !== originalLayout)
})

watch(aircraft, value => {
  if (!value) return
  registration.value = value.matricula
  model.value = value.modelo
})
watch(editingMap, open => {
  if (open) mapHeader.value?.$el.focus()
  else editMapButton.value?.focus()
}, { flush: 'post' })

function showMap(open: boolean) {
  const query = { ...route.query }
  if (open) query.mapa = '1'
  else delete query.mapa
  return router.replace({ query })
}

async function submit() {
  if (blocked.value || readonly || editingMap.value) return
  const matricula = registration.value.trim().toUpperCase()
  const modelo = model.value.trim()
  if (!matricula || !modelo) {
    errorGuardado.value = 'Completa la matrícula y el modelo.'
    return
  }

  saving.value = true
  errorGuardado.value = ''
  try {
    if (id && editing) await actualizarAeronave(id, matricula, modelo)
    else await crearAeronave(matricula, modelo, seats.value)
    saved.value = true
  } catch (cause) {
    errorGuardado.value = mensajeError(cause)
    return
  } finally {
    saving.value = false
  }
  await router.push({ name: 'admin-aeronaves', query: { guardada: '1' } })
}
</script>

<template>
  <template v-if="editingMap">
    <EncabezadoPagina ref="mapHeader" tabindex="-1" class="admin-seat-header" title="Mapa de asientos"
      subtitle="Ajusta la distribución de la aeronave antes de registrarla." />
    <EstadoFormulario v-if="!sesionAdministracion" @request-login="emit('request-login')" />
    <EditorAsientos v-model="seats"
      :aircraft-label="[model.trim(), registration.trim().toUpperCase()].filter(Boolean).join(' · ')"
      :disabled="!sesionAdministracion || saving">
      <template #actions>
        <button type="button" class="admin-button compact" @click="showMap(false)">Volver a aeronave</button>
      </template>
    </EditorAsientos>
  </template>
  <EncabezadoPagina v-else :title="editing ? 'Editar aeronave' : existing ? 'Detalle de aeronave' : 'Registrar aeronave'"
    :subtitle="existing ? 'ID de aeronave: ' + (id ?? 'inválido') : 'Registra los datos básicos de la aeronave.'" />

  <form v-if="!editingMap" class="admin-card admin-route-form" @submit.prevent="submit">
    <div class="admin-form-intro">
      <h2>Datos de la aeronave</h2>
    </div>

    <div class="admin-form-grid admin-form-grid-pair">
      <CampoAdministracion label="Matrícula *" :line-asset="line">
        <input v-if="readonly" :value="aircraft?.matricula ?? ''" readonly>
        <input v-else v-model="registration" maxlength="15" placeholder="Ej. CC-BA01" :disabled="blocked" required>
      </CampoAdministracion>
      <CampoAdministracion label="Modelo *" :line-asset="line">
        <input v-if="readonly" :value="aircraft?.modelo ?? ''" readonly>
        <input v-else v-model="model" maxlength="60" placeholder="Ej. Airbus A320" :disabled="blocked" required>
      </CampoAdministracion>
    </div>
    <div class="admin-form-grid admin-form-grid-pair">
      <CampoAdministracion label="Mapa de asientos" :line-asset="line">
        <input :value="existing ? (aircraft ? aircraft.totalAsientos + ' asientos registrados' : '—') : seats.length + ' asientos en el borrador'" readonly>
      </CampoAdministracion>
      <CampoAdministracion v-if="existing" label="Estado" :line-asset="line">
        <input :value="aircraft ? estadosAeronave[aircraft.estado] : '—'" readonly>
      </CampoAdministracion>
    </div>

    <div class="admin-form-intro">
      <h2>Mapa de asientos</h2>
      <p>{{ existing ? 'Consulta, agrega, edita o elimina asientos desde el configurador.' : 'Revisa la distribución antes de guardar la aeronave.' }}</p>
    </div>
    <div>
      <template v-if="existing">
        <RouterLink v-if="aircraft" class="admin-button compact"
          :to="{ name: 'admin-aeronave-asientos', params: { id: aircraft.id } }">Abrir configurador de asientos</RouterLink>
        <button v-else type="button" class="admin-button compact" disabled>Abrir configurador de asientos</button>
      </template>
      <button v-else ref="editMapButton" type="button" class="admin-button compact" :disabled="!sesionAdministracion || saving"
        @click="showMap(true)">Editar mapa de asientos</button>
    </div>

    <EstadoFormulario :loading="loading" :error="error" @request-login="emit('request-login')" @retry="refresh" />
    <p v-if="errorGuardado" class="admin-error" role="alert">{{ errorGuardado }}</p>
    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-aeronaves' }">{{ readonly ? 'Volver' : 'Cancelar' }}</RouterLink>
      <RouterLink v-if="readonly && aircraft" class="admin-button primary" :to="{ name: 'admin-aeronave-editar', params: { id: aircraft.id } }">Editar</RouterLink>
      <button v-if="!readonly" type="submit" class="admin-button primary" :disabled="blocked">
        {{ saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar aeronave' }}
      </button>
    </div>
  </form>
  <DialogoCambiosSinGuardar :dirty="dirty" :saving="saving" />
</template>
