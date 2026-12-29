<script setup lang="ts" generic="Row extends { id: number }, Input">
import { computed, ref, shallowRef, watch } from 'vue'
import { onBeforeRouteLeave, RouterLink, useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import DialogoAdministracion from './DialogoAdministracion.vue'
import InterruptorAdministracion from './InterruptorAdministracion.vue'
import EncabezadoPagina from './EncabezadoPagina.vue'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import type { Catalogo } from '../../services/administracion/catalogos'

const props = defineProps<{
  catalog: Catalogo<Row, Input>
  resource: 'servicios' | 'promociones' | 'packs'
  title: string
  subtitle: string
  section: string
  activeLabel: string
  saveLabel: string
  draft: () => Input
  hydrate: (row: Row) => void
  validate: (input: Input) => string
  readOnly?: boolean
  savedCode?: (row: Row) => string
  returnQuery?: LocationQueryRaw
}>()
const emit = defineEmits<{ 'request-login': [] }>()

const route = useRoute()
const router = useRouter()
const id = typeof route.params.id === 'string' ? Number(route.params.id) : undefined
const saved = shallowRef<Row>()
const active = ref(true)
const baseline = ref(JSON.stringify(props.draft()))
const baselineActive = ref(true)
const loading = ref(false)
const errorCarga = ref('')
const errorGuardado = ref('')
const saving = ref(false)
const reload = ref(0)
const leaving = shallowRef<(decision: boolean) => void>()
const blocked = computed(() => !sesionAdministracion.value || loading.value || saving.value || !!errorCarga.value)
const dirty = computed(() => !props.readOnly
  && (JSON.stringify(props.draft()) !== baseline.value || active.value !== baselineActive.value))

watch([sesionAdministracion, reload], async ([session], _, onCleanup) => {
  if (!session || id === undefined || saved.value) {
    loading.value = false
    return
  }
  const controller = new AbortController()
  const signal = controller.signal
  onCleanup(() => controller.abort())
  loading.value = true
  errorCarga.value = ''
  try {
    const result = await props.catalog.get(id, signal)
    if (signal.aborted) return
    saved.value = result
    props.hydrate(result)
    active.value = props.catalog.isActive(result)
    baseline.value = JSON.stringify(props.draft())
    baselineActive.value = active.value
  } catch (error) {
    if (!signal.aborted) errorCarga.value = mensajeError(error)
  } finally {
    if (!signal.aborted) loading.value = false
  }
}, { immediate: true })

onBeforeRouteLeave(() => {
  if (saving.value) return false
  if (!dirty.value) return true
  leaving.value?.(false)
  return new Promise<boolean>(resolve => { leaving.value = resolve })
})

function finishLeave(decision: boolean) {
  leaving.value?.(decision)
  leaving.value = undefined
}

async function submit() {
  if (blocked.value || props.readOnly) return
  const input = props.draft()
  errorGuardado.value = props.validate(input)
  if (errorGuardado.value) return

  saving.value = true
  try {
    const snapshot = JSON.stringify(input)
    if (!saved.value || snapshot !== baseline.value) {
      saved.value = await props.catalog.save(input, saved.value?.id ?? id)
      baseline.value = snapshot
      baselineActive.value = props.catalog.isActive(saved.value)
    }
    if (active.value !== baselineActive.value) {
      try {
        saved.value = await props.catalog.setActive(saved.value.id, active.value)
        baselineActive.value = props.catalog.isActive(saved.value)
      } catch (error) {
        errorGuardado.value = 'Los datos se guardaron, pero el estado sigue pendiente. ' + mensajeError(error)
        return
      }
    }
  } catch (error) {
    errorGuardado.value = mensajeError(error)
    return
  } finally {
    saving.value = false
  }

  const codigo = props.savedCode?.(saved.value)
  await router.push({
    name: 'admin-' + props.resource,
    query: { ...props.returnQuery, guardado: '1', ...(codigo ? { codigo } : {}), ...(active.value ? {} : { estado: 'todas' }) },
  })
}
</script>

<template>
  <EncabezadoPagina :title="title" :subtitle="subtitle" />

  <form class="admin-card admin-route-form admin-catalog-form" @submit.prevent="submit">
    <h2>{{ section }}</h2>
    <slot :disabled="blocked || !!readOnly" />
    <div v-if="$slots.campoFinal" class="admin-form-grid admin-form-grid-pair">
      <slot name="campoFinal" :disabled="blocked || !!readOnly" />
      <InterruptorAdministracion v-model="active" class="admin-switch-field" :label="activeLabel" :disabled="blocked || !!readOnly" />
    </div>
    <div v-else class="admin-switches">
      <slot name="switches" :disabled="blocked || !!readOnly" />
      <InterruptorAdministracion v-model="active" :label="activeLabel" :disabled="blocked || !!readOnly" />
    </div>
    <slot name="guidance" />

    <p v-if="!sesionAdministracion" class="admin-form-status">
      Inicia sesión para acceder al formulario.
      <button type="button" class="admin-text-button" @click="emit('request-login')">Iniciar sesión</button>
    </p>
    <p v-else-if="loading" class="admin-form-status" role="status">Cargando datos…</p>
    <p v-else-if="errorCarga" class="admin-error" role="alert">
      {{ errorCarga }} <button type="button" class="admin-text-button" @click="reload++">Reintentar</button>
    </p>
    <p v-if="errorGuardado" class="admin-error" role="alert">{{ errorGuardado }}</p>

    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-' + resource, query: returnQuery }">{{ readOnly ? 'Volver' : 'Cancelar' }}</RouterLink>
      <button v-if="!readOnly" type="submit" class="admin-button primary" :disabled="blocked">{{ saving ? 'Guardando…' : saveLabel }}</button>
    </div>
  </form>

  <DialogoAdministracion :open="!!leaving" title="Cambios sin guardar" warning @dismiss="finishLeave(false)">
    <p>Si sales ahora, perderás la información ingresada.</p>
    <div class="admin-actions">
      <button type="button" class="admin-button" autofocus @click="finishLeave(false)">Volver</button>
      <button type="button" class="admin-button danger" @click="finishLeave(true)">Salir sin guardar</button>
    </div>
  </DialogoAdministracion>
</template>
