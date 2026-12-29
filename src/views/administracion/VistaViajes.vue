<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import BotonBorrarFiltros from '../../components/administracion/BotonBorrarFiltros.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import DialogoCriteriosVuelo from '../../components/administracion/DialogoCriteriosVuelo.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarResultadosViajes } from '../../composables/administracion/usarResultadosViajes'
import { sesionAdministracion } from '../../services/administracion/api'
import { claveViaje } from '../../services/administracion/viajes'
import { consultaCriterios, interpretarCriterios, type CriteriosVuelo } from '../../services/administracion/vuelos'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const criteria = computed(() => interpretarCriterios(route.query))
const { data, loading, error, refresh } = usarResultadosViajes(() => criteria.value)
const finder = ref(false)
const search = ref('')
const kind = ref('')
const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return (data.value ?? []).filter(trip => trip.tramos.length >= 1 && trip.tramos.length <= 2
    && (!kind.value || trip.tramos.length === Number(kind.value))
    && trip.tramos.some(leg => leg.codigoVuelo.toLocaleLowerCase('es-CL').includes(term)))
})

function openFinder() {
  if (sesionAdministracion.value) finder.value = true
  else emit('request-login')
}

function select(value: CriteriosVuelo) {
  finder.value = false
  void router.replace({ query: consultaCriterios(value) })
}

function clearFilters() {
  search.value = kind.value = ''
}
</script>

<template>
  <EncabezadoPagina title="Viajes y conexiones" subtitle="Consulta itinerarios directos o con una conexión disponibles en Búsqueda.">
    <button type="button" class="admin-button primary" @click="openFinder">Buscar itinerarios</button>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar código de vuelo" />
    <select v-model="kind" class="admin-button admin-filter" aria-label="Filtrar viajes directos o con conexión">
      <option value="">Directos / conexión</option>
      <option value="1">Directos</option><option value="2">Con conexión</option>
    </select>
    <button v-if="criteria" class="admin-button" type="button" @click="openFinder">{{ criteria.date }}</button>
    <BotonBorrarFiltros :active="!!(search || kind)" @clear="clearFilters" />
  </div>

  <TablaAdministracion label="Viajes y conexiones" :headers="['Vuelos', 'Origen', 'Destino', 'Tramos', 'Conexión', 'Acciones']"
    table-class="admin-flight-list-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
    :empty-message="criteria ? 'No hay itinerarios que coincidan con la búsqueda.' : 'Selecciona origen, destino y fecha para consultar itinerarios.'"
    @retry="refresh" @request-login="emit('request-login')">
    <template #columns>
      <colgroup><col style="width: 17%"><col style="width: 17%"><col style="width: 17%"><col style="width: 9%"><col style="width: 15%"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="trip in filasVisibles" :key="claveViaje(trip)">
        <td>{{ trip.tramos.map(leg => leg.codigoVuelo).join(' · ') }}</td>
        <td>{{ trip.tramos[0]?.origenCiudad }}</td><td>{{ trip.tramos[trip.tramos.length - 1]?.destinoCiudad }}</td>
        <td>{{ trip.tramos.length }}</td><td>{{ trip.ciudadEscala ?? '—' }}</td>
        <td><RouterLink class="admin-button compact" :to="{ name: 'admin-viaje-detalle', query: { ...consultaCriterios(criteria), tramos: claveViaje(trip) } }">Ver detalle</RouterLink></td>
      </tr>
    </template>
  </TablaAdministracion>

  <DialogoCriteriosVuelo :open="finder" :initial="criteria" title="Buscar itinerarios" @dismiss="finder = false" @select="select" />
</template>
