<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, RouterLink, useRoute, useRouter } from 'vue-router'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoAdministracion from '../../components/administracion/DialogoAdministracion.vue'
import { sesionAdministracion, mensajeError, esDependenciaRuta } from '../../services/administracion/api'
import { obtenerRuta, listarAeropuertos, guardarRuta, type Aeropuerto, type Ruta } from '../../services/administracion/rutas'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import InterruptorAdministracion from '../../components/administracion/InterruptorAdministracion.vue'

const emit = defineEmits<{ 'request-login': [] }>()
const router = useRouter()
const route = useRoute()
const id = computed(() => typeof route.params.id === 'string' ? route.params.id : undefined)
const existing = shallowRef<Ruta>()
const airports = shallowRef<Aeropuerto[]>([])
const origin = ref<number | ''>('')
const destination = ref<number | ''>('')
const active = ref(true)
const loading = ref(false)
const saving = ref(false)
const errorCarga = ref('')
const submitError = ref('')
const dependency = ref('')
const reload = ref(0)
const leaving = shallowRef<(answer: boolean) => void>()
const dirty = computed(() => origin.value !== (existing.value?.origenId ?? '')
  || destination.value !== (existing.value?.destinoId ?? '') || active.value !== (existing.value?.activa ?? true))
const code = computed(() => {
  const from = airports.value.find(item => item.id === origin.value)
  const to = airports.value.find(item => item.id === destination.value)
  return from && to ? from.codigoIata + '-' + to.codigoIata : ''
})
const blocked = computed(() => !sesionAdministracion.value || loading.value || saving.value || !!errorCarga.value)

watch([id, sesionAdministracion, reload], async ([routeId, session], _, onCleanup) => {
  if (!session) {
    loading.value = false
    return
  }
  const controller = new AbortController()
  const signal = controller.signal
  onCleanup(() => controller.abort())
  loading.value = true
  errorCarga.value = ''
  try {
    const [catalog, data] = await Promise.all([
      listarAeropuertos(signal),
      routeId ? obtenerRuta(routeId, signal) : Promise.resolve(undefined),
    ])
    if (signal.aborted) return
    const previous = existing.value
    const refreshed = !previous && !data || previous?.id === data?.id
    if (!dirty.value || !refreshed) {
      origin.value = data?.origenId ?? ''
      destination.value = data?.destinoId ?? ''
      active.value = data?.activa ?? true
    }
    existing.value = data
    airports.value = catalog
  } catch (error) {
    if (!signal.aborted) errorCarga.value = mensajeError(error)
  } finally {
    if (!signal.aborted) loading.value = false
  }
}, { immediate: true })

function confirmLeave() {
  if (saving.value) return false
  if (!dirty.value) return true
  leaving.value?.(false)
  return new Promise<boolean>(resolve => { leaving.value = resolve })
}

function finishLeave(answer: boolean) {
  leaving.value?.(answer)
  leaving.value = undefined
}

onBeforeRouteLeave(confirmLeave)
onBeforeRouteUpdate((to, from) => to.path === from.path || confirmLeave())

async function submit() {
  if (blocked.value || !origin.value || !destination.value) return
  if (origin.value === destination.value) {
    submitError.value = 'El aeropuerto de origen y destino no pueden ser el mismo.'
    return
  }

  saving.value = true
  submitError.value = ''
  try {
    existing.value = await guardarRuta({
      origenId: origin.value,
      destinoId: destination.value,
      distanciaKm: existing.value?.distanciaKm ?? null,
      duracionMin: existing.value?.duracionMin ?? null,
      activa: active.value,
    }, id.value)
  } catch (error) {
    if (esDependenciaRuta(error)) dependency.value = mensajeError(error)
    else submitError.value = mensajeError(error)
    return
  } finally {
    saving.value = false
  }
  await router.push({ name: 'admin-rutas', query: { guardada: '1', ...(active.value ? {} : { estado: 'todas' }) } })
}
</script>

<template>
  <EncabezadoPagina :title="id ? 'Editar ruta' : 'Crear ruta'" subtitle="La ruta conecta dos aeropuertos registrados." />

  <form class="admin-card admin-route-form" @submit.prevent="submit">
    <h2>Datos de la ruta</h2>
    <p>El aeropuerto de origen y destino no pueden ser el mismo.</p>
    <div class="admin-form-grid">
      <CampoAdministracion label="Código de ruta">
        <output :class="{ 'admin-field-value-empty': !code }">{{ code || 'Elige origen y destino' }}</output>
      </CampoAdministracion>
      <CampoAdministracion label="Aeropuerto de origen *" kind="origin" arrow>
        <select v-model="origin" :disabled="blocked" :class="{ placeholder: !origin }" required>
          <option value="" disabled>Seleccionar aeropuerto</option>
          <option v-for="airport in airports" :key="airport.id" :value="airport.id">{{ airport.ciudad }} ({{ airport.codigoIata }})</option>
        </select>
      </CampoAdministracion>
      <CampoAdministracion label="Aeropuerto de destino *" arrow>
        <select v-model="destination" :disabled="blocked" :class="{ placeholder: !destination }" required>
          <option value="" disabled>Seleccionar aeropuerto</option>
          <option v-for="airport in airports" :key="airport.id" :value="airport.id">{{ airport.ciudad }} ({{ airport.codigoIata }})</option>
        </select>
      </CampoAdministracion>
    </div>

    <InterruptorAdministracion v-model="active" label="Ruta activa" :disabled="blocked" />

    <p v-if="!sesionAdministracion" class="admin-form-status">
      Inicia sesión para guardar rutas.
      <button type="button" class="admin-text-button" @click="emit('request-login')">Iniciar sesión</button>
    </p>
    <p v-else-if="loading" class="admin-form-status" role="status">Cargando datos de la ruta…</p>
    <p v-else-if="errorCarga" class="admin-error" role="alert">
      {{ errorCarga }} <button type="button" class="admin-text-button" @click="reload++">Reintentar</button>
    </p>
    <p v-if="submitError" class="admin-error" role="alert">{{ submitError }}</p>

    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-rutas' }">Cancelar</RouterLink>
      <button class="admin-button primary" :disabled="blocked">{{ saving ? 'Guardando…' : 'Guardar ruta' }}</button>
    </div>
  </form>

  <DialogoAdministracion :open="!!leaving" title="Cambios sin guardar" warning @dismiss="finishLeave(false)">
    <p>Si sales ahora, perderás la información ingresada.</p>
    <div class="admin-actions">
      <button class="admin-button" autofocus @click="finishLeave(false)">Volver</button>
      <button class="admin-button danger" @click="finishLeave(true)">Salir sin guardar</button>
    </div>
  </DialogoAdministracion>

  <DialogoAdministracion :open="!!dependency" title="Registro con dependencias" warning @dismiss="dependency = ''">
    <p>{{ dependency }}</p>
    <div class="admin-actions"><button class="admin-button" autofocus @click="dependency = ''">Cerrar</button></div>
  </DialogoAdministracion>
</template>

<style scoped>
select.placeholder { color: var(--admin-muted); }
select option:not(:disabled) { color: var(--admin-text); }
</style>
