<script setup lang="ts" generic="Row extends { id: number }, Input">
import { computed, ref, shallowRef, watch, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import DialogoAdministracion from './DialogoAdministracion.vue'
import TablaAdministracion from './TablaAdministracion.vue'
import AvisoAdministracion from './AvisoAdministracion.vue'
import BotonBorrarFiltros from './BotonBorrarFiltros.vue'
import BuscadorAdministracion from './BuscadorAdministracion.vue'
import EncabezadoPagina from './EncabezadoPagina.vue'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import type { Catalogo } from '../../services/administracion/catalogos'

const props = defineProps<{
  catalog: Catalogo<Row, Input>
  resource: 'servicios' | 'promociones'
  title: string
  subtitle: string
  singular: string
  createLabel: string
  searchLabel: string
  headers: string[]
  tableClass: string
  filterOptions?: Record<string, string>
  searchText: (row: Row) => string
  filterValue?: (row: Row) => string
  readOnly?: (row: Row) => boolean
  showStateAction?: boolean
}>()
const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()

const route = useRoute()
const router = useRouter()
const allRows = shallowRef<Row[]>([])
const search = ref('')
const status = ref(route.query.estado === 'todas' ? 'all' : 'active')
const type = ref('')
const loading = ref(false)
const errorCarga = ref('')
const actionError = ref('')
const reload = ref(0)
const target = shallowRef<Row>()
const saving = ref(false)
const notice = ref(route.query.guardado === '1' ? 'Guardado correctamente' : '')
const committedLabel = computed(() => typeof route.query.codigo === 'string' && route.query.guardado === '1'
  ? 'El código ' + route.query.codigo + ' fue guardado correctamente.'
  : undefined)

const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return allRows.value.filter(row =>
    props.searchText(row).toLocaleLowerCase('es-CL').includes(term)
    && (!type.value || props.filterValue?.(row) === type.value),
  )
})

watch([sesionAdministracion, status, reload], async ([session, selected], _, onCleanup) => {
  allRows.value = []
  loading.value = false
  errorCarga.value = ''
  if (!session) return
  const controller = new AbortController()
  const signal = controller.signal
  onCleanup(() => controller.abort())
  loading.value = true
  const active = !props.filterOptions || selected === 'all' ? undefined : selected === 'active'
  try {
    const result = await props.catalog.list(signal, active)
    if (!signal.aborted) allRows.value = result
  } catch (error) {
    if (!signal.aborted) errorCarga.value = mensajeError(error)
  } finally {
    if (!signal.aborted) loading.value = false
  }
}, { immediate: true })

async function changeState(row: Row) {
  if (saving.value) return
  saving.value = true
  actionError.value = ''
  dismissNotice()
  const next = !props.catalog.isActive(row)
  try {
    await props.catalog.setActive(row.id, next)
    notice.value = next ? 'Activación guardada' : 'Desactivación guardada'
    reload.value++
  } catch (error) {
    actionError.value = mensajeError(error)
  } finally {
    target.value = undefined
    saving.value = false
  }
}

function dismissNotice() {
  notice.value = ''
  if (route.query.guardado) {
    const query = { ...route.query }
    delete query.guardado
    delete query.codigo
    void router.replace({ query })
  }
}

function clearFilters() {
  search.value = type.value = ''
  if (status.value === 'inactive') status.value = 'active'
}
</script>

<template>
  <EncabezadoPagina :title="title" :subtitle="subtitle">
    <RouterLink class="admin-button primary admin-catalog-create" :to="{ name: 'admin-' + resource + '-nuevo' }">{{ createLabel }}</RouterLink>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" :label="searchLabel" />
    <template v-if="filterOptions">
      <select v-model="status" class="admin-button admin-filter" aria-label="Filtrar por estado">
        <option value="active">Activas</option>
        <option value="all">Todas</option>
        <option value="inactive">Inactivas</option>
      </select>
      <select v-model="type" class="admin-button admin-filter" aria-label="Filtrar por tipo de descuento">
        <option value="">Tipo descuento</option>
        <option v-for="(label, key) in filterOptions" :key="key" :value="key">{{ label }}</option>
      </select>
      <BotonBorrarFiltros :active="!!(search || type) || status === 'inactive'" @clear="clearFilters" />
    </template>
  </div>

  <AvisoAdministracion v-if="notice" :title="notice" :message="committedLabel" @dismiss="dismissNotice" />
  <p v-if="actionError" class="admin-error" role="alert">{{ actionError }}</p>

  <TablaAdministracion :label="title" :headers="headers" :table-class="tableClass" :filas="rows" :barra-filtros="barraFiltros"
    :loading="loading" :error="errorCarga" empty-message="No hay resultados."
    @retry="reload++" @request-login="emit('request-login')">
    <template #columns><slot name="columns" /></template>
    <template #default="{ filasVisibles }">
      <tr v-for="row in filasVisibles" :key="row.id">
        <slot :row="row" />
        <td>
          <div class="admin-row-actions">
            <RouterLink class="admin-button compact" :to="{
              name: 'admin-' + resource + '-editar', params: { id: row.id }, query: readOnly?.(row) ? { ver: '1' } : {},
            }">{{ readOnly?.(row) ? 'Ver' : 'Editar' }}</RouterLink>
            <template v-if="showStateAction && !readOnly?.(row)">
              <button v-if="catalog.isActive(row)" type="button" class="admin-button danger compact"
                :disabled="saving" @click="target = row">Desactivar</button>
              <button v-else type="button" class="admin-button compact" :disabled="saving" @click="changeState(row)">Activar</button>
            </template>
          </div>
        </td>
      </tr>
    </template>
  </TablaAdministracion>

  <DialogoAdministracion :open="!!target" :title="'Desactivar ' + singular" warning :busy="saving" @dismiss="target = undefined">
    <p>El registro dejará de estar disponible para nuevas operaciones.</p>
    <div class="admin-actions">
      <button type="button" class="admin-button" autofocus :disabled="saving" @click="target = undefined">Cancelar</button>
      <button type="button" class="admin-button primary" :disabled="saving" @click="target && changeState(target)">
        {{ saving ? 'Desactivando…' : 'Desactivar' }}
      </button>
    </div>
  </DialogoAdministracion>
</template>
