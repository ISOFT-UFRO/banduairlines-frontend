<script setup lang="ts">
import { computed, ref, shallowRef, watch, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoAdministracion from '../../components/administracion/DialogoAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import { sesionAdministracion, mensajeError, esDependenciaRuta } from '../../services/administracion/api'
import { listarRutas, codigoRuta, cambiarEstadoRuta, type Ruta } from '../../services/administracion/rutas'
import BotonBorrarFiltros from '../../components/administracion/BotonBorrarFiltros.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const rows = shallowRef<Ruta[]>([])
const search = ref('')
const filter = ref(route.query.estado === 'todas' ? 'todas' : 'activas')
const filters = { todas: 'Todas', activas: 'Activas', inactivas: 'Inactivas' }
const page = ref(0)
const pageSize = ref(5)
const pageCount = ref(0)
const loading = ref(false)
const errorCarga = ref('')
const mutationError = ref('')
const notice = ref(route.query.guardada === '1' ? 'Ruta guardada correctamente.' : '')
const reload = ref(0)
const target = shallowRef<Ruta>()
const saving = ref(false)
const dependency = ref('')
const active = computed(() => filter.value === 'todas' ? undefined : filter.value === 'activas')

watch([sesionAdministracion, search, filter], () => { page.value = 0 })

function paginar(pagina: number, tamano: number) {
  page.value = pagina
  pageSize.value = tamano
}

watch([sesionAdministracion, search, filter, page, pageSize, reload], ([session, term, , currentPage, size], previous, onCleanup) => {
  rows.value = []
  errorCarga.value = ''
  loading.value = false
  if (!session) return

  const controller = new AbortController()
  const signal = controller.signal
  loading.value = true
  const timer = setTimeout(async () => {
    try {
      const result = await listarRutas({ page: currentPage, size, search: term, active: active.value }, signal)
      if (signal.aborted) return
      pageCount.value = result.totalPages
      const ultimaPagina = Math.max(0, result.totalPages - 1)
      if (currentPage > ultimaPagina) {
        page.value = ultimaPagina
        return
      }
      rows.value = result.content
    } catch (error) {
      if (!signal.aborted) {
        errorCarga.value = mensajeError(error)
        pageCount.value = 0
      }
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }, previous[0] === session && previous[1] !== term ? 250 : 0)
  onCleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
}, { immediate: true })

async function changeState(row: Ruta) {
  if (saving.value) return
  saving.value = true
  mutationError.value = ''
  notice.value = ''
  try {
    await cambiarEstadoRuta(row.id, !row.activa)
    notice.value = row.activa ? 'Ruta desactivada correctamente.' : 'Ruta activada correctamente.'
    reload.value++
  } catch (error) {
    if (esDependenciaRuta(error)) dependency.value = mensajeError(error)
    else mutationError.value = mensajeError(error)
  } finally {
    saving.value = false
    target.value = undefined
  }
}

function dismissNotice() {
  notice.value = ''
  if (route.query.guardada) {
    const query = { ...route.query }
    delete query.guardada
    void router.replace({ query })
  }
}

function clearFilters() {
  search.value = ''
  if (filter.value === 'inactivas') filter.value = 'activas'
}
</script>

<template>
  <EncabezadoPagina title="Rutas" subtitle="Define origen, destino y disponibilidad de cada ruta.">
    <RouterLink class="admin-button primary" :to="{ name: 'admin-ruta-nueva' }">Crear ruta</RouterLink>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar por código, origen o destino" />
    <select v-model="filter" class="admin-button admin-filter" aria-label="Filtrar por estado">
      <option v-for="(label, value) in filters" :key="value" :value="value">{{ label }}</option>
    </select>
    <BotonBorrarFiltros :active="!!search || filter === 'inactivas'" @clear="clearFilters" />
  </div>

  <AvisoAdministracion v-if="notice" :title="notice" @dismiss="dismissNotice" />
  <p v-if="mutationError" class="admin-error" role="alert">{{ mutationError }}</p>

  <TablaAdministracion label="Listado de rutas" :headers="['Código', 'Origen', 'Destino', 'Estado', 'Acciones']"
    table-class="admin-route-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="errorCarga"
    :paginacion-remota="{ pagina: page, tamano: pageSize, totalPaginas: pageCount }" @paginar="paginar"
    empty-message="No hay rutas que coincidan con la búsqueda." @retry="reload++" @request-login="emit('request-login')">
    <template #columns>
      <colgroup><col class="route-code"><col class="route-airport"><col class="route-airport"><col class="route-status"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="row in filasVisibles" :key="row.id">
        <td>{{ codigoRuta(row) }}</td>
        <td>{{ row.origenCiudad }} ({{ row.origenCodigoIata }})</td>
        <td>{{ row.destinoCiudad }} ({{ row.destinoCodigoIata }})</td>
        <td>{{ row.activa ? 'Activa' : 'Inactiva' }}</td>
        <td>
          <div class="admin-row-actions">
            <RouterLink class="admin-button compact" :to="{ name: 'admin-ruta-editar', params: { id: row.id } }">Editar</RouterLink>
            <button v-if="row.activa" class="admin-button danger compact" :disabled="saving" @click="target = row">Desactivar</button>
            <button v-else class="admin-button compact" :disabled="saving" @click="changeState(row)">Activar</button>
          </div>
        </td>
      </tr>
    </template>
  </TablaAdministracion>

  <DialogoAdministracion :open="!!target" title="Desactivar ruta" warning :busy="saving" @dismiss="target = undefined">
    <p>La ruta dejará de estar disponible para nuevas programaciones.</p>
    <div class="admin-actions">
      <button class="admin-button" autofocus :disabled="saving" @click="target = undefined">Cancelar</button>
      <button class="admin-button primary" :disabled="saving" @click="target && changeState(target)">{{ saving ? 'Desactivando…' : 'Desactivar' }}</button>
    </div>
  </DialogoAdministracion>

  <DialogoAdministracion :open="!!dependency" title="No se puede desactivar la ruta" warning @dismiss="dependency = ''">
    <p>{{ dependency }}</p>
    <div class="admin-actions"><button class="admin-button" autofocus @click="dependency = ''">Cerrar</button></div>
  </DialogoAdministracion>
</template>
