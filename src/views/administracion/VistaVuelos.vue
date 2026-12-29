<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import BotonBorrarFiltros from '../../components/administracion/BotonBorrarFiltros.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { fechaVuelo, estadoVuelo, estadosVuelo, listarVuelos, vueloFinalizado, type VueloProgramado } from '../../services/administracion/vuelos'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const { data: flights, loading, error, refresh } = usarDatosAdministracion(listarVuelos)
const queryText = (value: unknown) => typeof value === 'string' ? value : ''
const search = ref(queryText(route.query.codigo))
const path = ref(queryText(route.query.ruta))
const date = ref(queryText(route.query.fecha))
const state = ref(queryText(route.query.estado))
const filtered = computed(() => !!(search.value || path.value || date.value || state.value))

const flightPath = (flight: VueloProgramado) => flight.origenCodigoIata + '-' + flight.destinoCodigoIata
const paths = computed(() => [...new Set((flights.value ?? []).map(flightPath))].sort())
const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return (flights.value ?? []).filter(item =>
    (!state.value || item.estado === state.value)
    && (!path.value || flightPath(item) === path.value)
    && (!date.value || item.salidaProgramada.startsWith(date.value))
    && item.codigoVuelo.toLocaleLowerCase('es-CL').includes(term),
  )
})

// Los filtros quedan en la dirección para conservarlos al volver desde el detalle.
async function openDetail(id: number) {
  const filters = { codigo: search.value, ruta: path.value, fecha: date.value, estado: state.value }
  await router.replace({ query: Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) })
  await router.push({ name: 'admin-vuelo-detalle', params: { id } })
}

function clearFilters() {
  search.value = path.value = date.value = state.value = ''
}
</script>

<template>
  <EncabezadoPagina title="Vuelos" subtitle="Consulta y administra la programación de vuelos.">
    <div class="admin-actions">
      <RouterLink v-if="router.hasRoute('admin-vuelo-cabinas')" class="admin-button" :to="{ name: 'admin-vuelo-cabinas' }">Configurar cabinas</RouterLink>
      <RouterLink class="admin-button primary" :to="{ name: 'admin-vuelo-nuevo' }">Programar vuelo</RouterLink>
    </div>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar código de vuelo" />
    <select v-model="path" class="admin-button admin-filter" aria-label="Filtrar por ruta">
      <option value="">Todas las rutas</option>
      <option v-for="item in paths" :key="item">{{ item }}</option>
    </select>
    <input v-model="date" type="date" class="admin-button admin-filter" aria-label="Filtrar por fecha de salida">
    <select v-model="state" class="admin-button admin-filter" aria-label="Filtrar por estado">
      <option value="">Todos los estados</option>
      <option v-for="(label, value) in estadosVuelo" :key="value" :value="value">{{ label }}</option>
    </select>
    <BotonBorrarFiltros :active="filtered" @clear="clearFilters" />
  </div>

  <TablaAdministracion label="Vuelos" :headers="['Código', 'Ruta', 'Avión', 'Salida', 'Estado', 'Acciones']"
    table-class="admin-flight-list-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
    :empty-message="flights?.length ? 'No hay vuelos que coincidan con la búsqueda.' : 'Todavía no hay vuelos programados.'"
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 11%"><col style="width: 11.7%"><col style="width: 12%"><col style="width: 17%"><col style="width: 12%"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="flight in filasVisibles" :key="flight.id">
        <td>{{ flight.codigoVuelo }}</td><td>{{ flightPath(flight) }}</td><td>{{ flight.aeronaveMatricula }}</td>
        <td>{{ fechaVuelo(flight.salidaProgramada) }}</td><td>{{ estadoVuelo(flight.estado) }}</td>
        <td>
          <div class="admin-row-actions">
            <button type="button" class="admin-button compact" @click="openDetail(flight.id)">Ver detalle</button>
            <RouterLink v-if="!vueloFinalizado(flight)" class="admin-button compact" :to="{ name: 'admin-vuelo-editar', params: { id: flight.id } }">Editar</RouterLink>
          </div>
        </td>
      </tr>
    </template>
  </TablaAdministracion>
</template>
