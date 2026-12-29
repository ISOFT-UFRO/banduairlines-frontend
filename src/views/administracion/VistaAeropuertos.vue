<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BotonBorrarFiltros from '../../components/administracion/BotonBorrarFiltros.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import DialogoEliminar from '../../components/administracion/DialogoEliminar.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { eliminarAeropuerto } from '../../services/administracion/aeropuertos'
import { listarAeropuertos, type Aeropuerto } from '../../services/administracion/rutas'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const createdCode = computed(() => typeof route.query.registrado === 'string' ? route.query.registrado : '')
const search = ref('')
const country = ref('')
const target = shallowRef<Aeropuerto>()
const removedCode = ref('')
const { data: airports, loading, error, refresh } = usarDatosAdministracion(listarAeropuertos)

const countries = computed(() => [...new Set(
  (airports.value ?? []).map(item => item.pais).filter((name): name is string => !!name),
)].sort((left, right) => left.localeCompare(right, 'es-CL')))

const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return (airports.value ?? []).filter(item =>
    (!country.value || item.pais === country.value)
    && [item.codigoIata, item.nombre, item.ciudad].some(value => value.toLocaleLowerCase('es-CL').includes(term)),
  )
})

function removed() {
  removedCode.value = target.value?.codigoIata ?? ''
  target.value = undefined
  refresh()
}

function clearFilters() {
  search.value = country.value = ''
}
</script>

<template>
  <EncabezadoPagina title="Aeropuertos" subtitle="Mantén los aeropuertos disponibles para crear rutas.">
    <RouterLink class="admin-button primary" :to="{ name: 'admin-aeropuerto-nuevo' }">Registrar aeropuerto</RouterLink>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar por código, nombre o ciudad" />
    <select v-model="country" class="admin-button admin-filter" aria-label="Filtrar por país">
      <option value="">País</option>
      <option v-for="item in countries" :key="item">{{ item }}</option>
    </select>
    <BotonBorrarFiltros :active="!!(search || country)" @clear="clearFilters" />
  </div>

  <AvisoAdministracion v-if="createdCode" title="Aeropuerto guardado" :message="createdCode" @dismiss="router.replace({ query: {} })" />
  <AvisoAdministracion v-if="removedCode" title="Aeropuerto eliminado" :message="removedCode" @dismiss="removedCode = ''" />
  <TablaAdministracion label="Aeropuertos" :headers="['IATA', 'Nombre', 'Ciudad', 'País', 'Acciones']"
    table-class="admin-airport-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
    empty-message="No hay aeropuertos que coincidan con la búsqueda."
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 8.6%"><col style="width: 20.9%"><col style="width: 13.7%"><col style="width: 11.2%"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="airport in filasVisibles" :key="airport.id">
        <td>{{ airport.codigoIata }}</td><td>{{ airport.nombre }}</td><td>{{ airport.ciudad }}</td><td>{{ airport.pais ?? '—' }}</td>
        <td>
          <div class="admin-row-actions admin-toolbar-wrap">
            <RouterLink class="admin-button compact" :to="{ name: 'admin-aeropuerto-detalle', params: { id: airport.id } }">Ver</RouterLink>
            <RouterLink class="admin-button compact" :to="{ name: 'admin-aeropuerto-editar', params: { id: airport.id } }">Editar</RouterLink>
            <button type="button" class="admin-button danger compact" @click="target = airport">Eliminar</button>
          </div>
        </td>
      </tr>
    </template>
  </TablaAdministracion>

  <DialogoEliminar :open="!!target" title="Eliminar aeropuerto" :remove="() => eliminarAeropuerto(target!.id)"
    @dismiss="target = undefined" @removed="removed">
    <p>Se eliminará {{ target?.nombre }} ({{ target?.codigoIata }}). Esta acción no se puede deshacer.</p>
  </DialogoEliminar>
</template>
