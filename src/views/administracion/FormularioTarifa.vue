<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import InterruptorAdministracion from '../../components/administracion/InterruptorAdministracion.vue'
import SelectorVuelo from '../../components/administracion/SelectorVuelo.vue'
import ResumenEquipajePack from '../../components/administracion/ResumenEquipajePack.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import {
  clasesCabina, crearTarifa, vueloDesdeConsulta, etiquetaVuelo, consultaVuelo, obtenerTarifa, listarPacks, interpretarClaseCabina,
  actualizarPrecioTarifa, validarId, type ClaseCabina, type SeleccionVuelo,
} from '../../services/administracion/tarifas'
import fieldLine from '../../assets/administracion/campo-tarifa.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const id = validarId(route.params.id)
const editing = route.name === 'admin-tarifa-editar'
const editFlight = validarId(route.params.vueloId)
const queryFlight = vueloDesdeConsulta(route.query.vuelo, route.query.codigo)
const requestedCabin = interpretarClaseCabina(route.query.clase)
const initial = editing
  ? editFlight ? { id: editFlight, code: queryFlight?.id === editFlight ? queryFlight.code : undefined } : undefined
  : queryFlight
const flight = shallowRef<SeleccionVuelo | undefined>(initial)
const cabin = ref<ClaseCabina | ''>(editing ? '' : requestedCabin)
const packId = ref<number | ''>('')
const price = ref<number | ''>('')
const saving = ref(false)
const showPicker = ref(false)
const errorGuardado = ref('')
const baseline = ref('')
const { data: packs, error: packError, loading: loadingPacks, refresh: refreshPacks } = usarDatosAdministracion(listarPacks)
const { data: fare, error: fareError, loading: loadingFare, refresh: refreshFare } = usarDatosAdministracion(signal =>
  editing && editFlight && id ? obtenerTarifa(editFlight, id, signal) : undefined,
)
const pack = computed(() => packs.value?.find(item => item.id === packId.value))
const optionPacks = computed(() => packs.value?.filter(item => item.activo || item.id === packId.value) ?? [])
const key = computed(() => JSON.stringify([flight.value?.id, cabin.value, packId.value, price.value]))
const dirty = computed(() => baseline.value !== key.value)
const blocking = computed(() => !sesionAdministracion.value || saving.value || loadingFare.value || (editing && !fare.value))
const ready = computed(() => !blocking.value && !!flight.value && (editing || (!!cabin.value && !!pack.value?.activo)))
const returnQuery = computed(() => ({ ...consultaVuelo(flight.value), ...(requestedCabin ? { clase: requestedCabin } : {}) }))
baseline.value = key.value

watch(fare, record => {
  if (!record || dirty.value) return
  cabin.value = record.claseCabina
  packId.value = record.packId
  price.value = record.precio
  baseline.value = key.value
})

function selectFlight(selection: SeleccionVuelo) {
  flight.value = selection
  showPicker.value = false
}

async function submit() {
  if (!ready.value || !flight.value || price.value === '') return
  const amount = Number(price.value)
  if (!Number.isInteger(amount) || amount < 0 || amount > 99_999_999) {
    errorGuardado.value = 'Ingresa un precio en pesos enteros de hasta ocho dígitos.'
    return
  }
  const selection = flight.value
  saving.value = true
  errorGuardado.value = ''
  try {
    if (editing && id) await actualizarPrecioTarifa(selection.id, id, amount)
    else if (cabin.value && packId.value) {
      await crearTarifa(selection.id, { claseCabina: cabin.value, packId: packId.value, precio: amount })
    }
    baseline.value = key.value
  } catch (cause) {
    errorGuardado.value = mensajeError(cause)
    return
  } finally {
    saving.value = false
  }
  const clase = requestedCabin ? cabin.value : ''
  await router.push({ name: 'admin-tarifas', query: { ...consultaVuelo(selection), ...(clase ? { clase } : {}), guardada: '1' } })
}
</script>

<template>
  <EncabezadoPagina class="admin-fare-header" :title="editing ? 'Editar tarifa' : 'Crear tarifa'" subtitle="Define pack, precio, selección de asiento y equipaje incluido." />

  <form class="admin-card admin-route-form admin-fare-form" @submit.prevent="submit">
    <div class="admin-form-intro">
      <h2>Datos de la tarifa</h2>
      <p v-if="editing">Puedes cambiar el precio de esta tarifa.</p>
    </div>
    <div class="admin-form-grid admin-grid-four">
      <CampoAdministracion label="Vuelo *" arrow :line-asset="fieldLine">
        <button type="button" class="admin-field-button" :class="{ placeholder: !flight }"
          :disabled="blocking || editing" @click="showPicker = true">
          {{ flight ? etiquetaVuelo(flight) : 'Seleccionar vuelo' }}
        </button>
      </CampoAdministracion>
      <CampoAdministracion label="Clase de cabina *" arrow :line-asset="fieldLine">
        <select v-model="cabin" :class="{ placeholder: !cabin }" :disabled="blocking || editing" required>
          <option value="" disabled>Economy</option>
          <option v-for="(label, value) in clasesCabina" :key="value" :value="value">{{ label }}</option>
        </select>
      </CampoAdministracion>
      <CampoAdministracion label="Pack *" arrow :line-asset="fieldLine">
        <select v-model="packId" :class="{ placeholder: !packId }" :disabled="blocking || editing || loadingPacks || !packs" required>
          <option value="" disabled>Seleccionar pack</option>
          <option v-if="fare && !pack" :value="fare.packId">{{ fare.nombrePack }}</option>
          <option v-for="item in optionPacks" :key="item.id" :value="item.id">{{ item.nombre }}</option>
        </select>
      </CampoAdministracion>
      <CampoAdministracion label="Precio *" :line-asset="fieldLine">
        <input v-model.number="price" type="number" min="0" max="99999999" step="1" placeholder="$" :disabled="blocking" required>
      </CampoAdministracion>
    </div>

    <InterruptorAdministracion :model-value="pack?.incluyeSeleccionAsiento ?? false" label="Incluye selección de asiento" disabled />
    <ResumenEquipajePack :baggage="pack" />
    <RouterLink v-if="pack && router.hasRoute('admin-equipaje')" class="admin-related-link" :to="{ name: 'admin-equipaje', query: { pack: pack.id } }">Ver equipaje del pack</RouterLink>

    <p v-if="!sesionAdministracion" class="admin-form-status">
      Inicia sesión para acceder al formulario.
      <button class="admin-text-button" type="button" @click="emit('request-login')">Iniciar sesión</button>
    </p>
    <p v-else-if="loadingFare || loadingPacks" role="status" class="admin-form-status">Cargando datos…</p>
    <p v-if="fareError" class="admin-error" role="alert">{{ fareError }} <button class="admin-text-button" type="button" @click="refreshFare">Reintentar</button></p>
    <p v-if="packError" class="admin-error" role="alert">{{ packError }} <button class="admin-text-button" type="button" @click="refreshPacks">Reintentar packs</button></p>
    <AvisoAdministracion v-if="errorGuardado" title="No se pudo guardar la tarifa" :message="errorGuardado" tone="error" @dismiss="errorGuardado = ''" />

    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-tarifas', query: returnQuery }">Cancelar</RouterLink>
      <button type="submit" class="admin-button primary" :disabled="!ready">{{ saving ? 'Guardando…' : 'Guardar tarifa' }}</button>
    </div>
  </form>

  <SelectorVuelo :open="showPicker" @dismiss="showPicker = false" @select="selectFlight" />
  <DialogoCambiosSinGuardar :dirty="dirty" :saving="saving" />
</template>
