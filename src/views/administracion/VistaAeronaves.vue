<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BotonBorrarFiltros from '../../components/administracion/BotonBorrarFiltros.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import DialogoAdministracion from '../../components/administracion/DialogoAdministracion.vue'
import DialogoEliminar from '../../components/administracion/DialogoEliminar.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { mensajeError } from '../../services/administracion/api'
import { cambiarEstadoAeronave, eliminarAeronave, estadosAeronave, listarAeronaves, type Aeronave } from '../../services/administracion/aeronaves'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const search = ref('')
const model = ref('')
const state = ref('')
const { data: aircraft, loading, error, refresh } = usarDatosAdministracion(listarAeronaves)
const notice = ref(route.query.guardada === '1' ? 'Aeronave guardada' : '')
const deactivating = shallowRef<Aeronave>()
const removing = shallowRef<Aeronave>()
const saving = ref(false)
const stateError = ref('')
const models = computed(() => [...new Set((aircraft.value ?? []).map(item => item.modelo))].sort())
const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return (aircraft.value ?? []).filter(item =>
    (!model.value || item.modelo === model.value)
    && (!state.value || item.estado === state.value)
    && (item.modelo + ' ' + item.matricula).toLocaleLowerCase('es-CL').includes(term),
  )
})

async function changeState(item: Aeronave) {
  if (saving.value) return
  const activate = item.estado !== 'ACTIVA'
  saving.value = true
  stateError.value = ''
  notice.value = ''
  try {
    await cambiarEstadoAeronave(item.id, activate)
    notice.value = activate ? 'Aeronave activada' : 'Aeronave desactivada'
    refresh()
  } catch (cause) {
    stateError.value = mensajeError(cause)
  } finally {
    saving.value = false
    deactivating.value = undefined
  }
}

function removed() {
  removing.value = undefined
  notice.value = 'Aeronave eliminada'
  refresh()
}

function dismissNotice() {
  notice.value = ''
  if (route.query.guardada) void router.replace({ query: {} })
}

function clearFilters() {
  search.value = model.value = state.value = ''
}
</script>

<template>
  <EncabezadoPagina title="Aeronaves" subtitle="Consulta las aeronaves registradas y configura su mapa de asientos.">
    <RouterLink class="admin-button primary" :to="{ name: 'admin-aeronave-nueva' }">Registrar aeronave</RouterLink>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar por matrícula o modelo" />
    <select v-model="model" class="admin-button admin-filter" aria-label="Filtrar por modelo">
      <option value="">Todos los modelos</option>
      <option v-for="item in models" :key="item">{{ item }}</option>
    </select>
    <select v-model="state" class="admin-button admin-filter" aria-label="Filtrar por estado">
      <option value="">Todos los estados</option>
      <option v-for="(label, value) in estadosAeronave" :key="value" :value="value">{{ label }}</option>
    </select>
    <BotonBorrarFiltros :active="!!(search || model || state)" @clear="clearFilters" />
  </div>
  <AvisoAdministracion v-if="notice" :title="notice" @dismiss="dismissNotice" />
  <p v-if="stateError" class="admin-error" role="alert">{{ stateError }}</p>

  <TablaAdministracion label="Aeronaves" :headers="['Matrícula', 'Modelo', 'Asientos', 'Estado', 'Acciones']"
    table-class="admin-aircraft-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
    :empty-message="aircraft?.length ? 'No hay resultados para esta búsqueda.' : 'Todavía no hay aeronaves registradas.'"
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 15%"><col style="width: 19%"><col style="width: 9%"><col style="width: 15%"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="item in filasVisibles" :key="item.id">
        <td>{{ item.matricula }}</td><td>{{ item.modelo }}</td><td>{{ item.totalAsientos }}</td><td>{{ estadosAeronave[item.estado] }}</td>
        <td>
          <div class="admin-row-actions">
            <RouterLink :to="{ name: 'admin-aeronave-detalle', params: { id: item.id } }" class="admin-button compact">Ver</RouterLink>
            <RouterLink :to="{ name: 'admin-aeronave-editar', params: { id: item.id } }" class="admin-button compact">Editar</RouterLink>
            <button v-if="item.estado === 'ACTIVA'" type="button" class="admin-button danger compact" :disabled="saving" @click="deactivating = item">Desactivar</button>
            <button v-else type="button" class="admin-button compact" :disabled="saving" @click="changeState(item)">Activar</button>
            <button type="button" class="admin-button danger compact" :disabled="saving" @click="removing = item">Eliminar</button>
          </div>
        </td>
      </tr>
    </template>
  </TablaAdministracion>

  <DialogoAdministracion :open="!!deactivating" title="Desactivar aeronave" warning :busy="saving" @dismiss="deactivating = undefined">
    <p>{{ deactivating?.matricula }} quedará en mantenimiento y no se podrá asignar a nuevos vuelos.</p>
    <div class="admin-actions">
      <button type="button" class="admin-button" autofocus :disabled="saving" @click="deactivating = undefined">Cancelar</button>
      <button type="button" class="admin-button danger" :disabled="saving" @click="deactivating && changeState(deactivating)">{{ saving ? 'Desactivando…' : 'Desactivar' }}</button>
    </div>
  </DialogoAdministracion>

  <DialogoEliminar :open="!!removing" title="Eliminar aeronave" :remove="() => eliminarAeronave(removing!.id)"
    @dismiss="removing = undefined" @removed="removed">
    <p>Se eliminará {{ removing?.matricula }} junto con sus asientos. Esta acción no se puede deshacer.</p>
  </DialogoEliminar>
</template>
