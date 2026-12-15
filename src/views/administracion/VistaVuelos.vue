<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import DialogoCriteriosVuelo from '../../components/administracion/DialogoCriteriosVuelo.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion } from '../../services/administracion/api'
import { buscarVuelos } from '../../services/administracion/tarifas'
import { consultaCriterios, fechaVuelo, estadoVuelo, estadosVuelo, interpretarCriterios, filaProgramacion, vuelosProgramados, filaBusqueda, type CriteriosVuelo } from '../../services/administracion/vuelos'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const criteria = computed(() => interpretarCriterios(route.query))
const finder = ref(false)
const search = ref('')
const state = ref('')
const didSave = computed(() => route.query.guardado === '1')
const { data, loading, error, refresh } = usarDatosAdministracion(signal => criteria.value
  ? buscarVuelos(criteria.value.origin, criteria.value.destination, criteria.value.date, signal)
  : undefined,
)

const rows = computed(() => {
  const registered = new Map(vuelosProgramados.value.map(item => [item.id, item]))
  const source = criteria.value
    ? (data.value ?? []).map(item => filaBusqueda(item, registered.get(item.id)?.aeronaveMatricula))
    : vuelosProgramados.value.map(filaProgramacion)
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return source.filter(item =>
    (!state.value || item.state === state.value)
    && item.code.toLocaleLowerCase('es-CL').includes(term),
  )
})

function openFinder() {
  if (sesionAdministracion.value) finder.value = true
  else emit('request-login')
}

function select(criteria: CriteriosVuelo) {
  finder.value = false
  void router.replace({ query: consultaCriterios(criteria) })
}
</script>

<template>
  <EncabezadoPagina title="Vuelos" subtitle="Consulta la programación entregada por el módulo Búsqueda.">
    <RouterLink class="admin-button primary" :to="{ name: 'admin-vuelo-nuevo' }">Programar vuelo</RouterLink>
  </EncabezadoPagina>

  <div class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar código de vuelo" />
    <button class="admin-button" type="button" @click="openFinder">Ruta</button>
    <button class="admin-button" type="button" @click="openFinder">{{ criteria ? criteria.date : 'Fecha' }}</button>
    <select v-model="state" class="admin-button admin-filter" aria-label="Filtrar por estado">
      <option value="">Estado</option>
      <option v-for="(label, value) in estadosVuelo" :key="value" :value="value">{{ label }}</option>
    </select>
    <button v-if="criteria" class="admin-text-button" type="button" @click="router.replace({ query: {} })">Quitar ruta y fecha</button>
  </div>

  <AvisoAdministracion v-if="didSave" title="Programación guardada" @dismiss="router.replace({ query: consultaCriterios(criteria) })" />

  <TablaAdministracion label="Vuelos" :headers="['Código', 'Ruta', 'Avión', 'Salida', 'Estado', 'Acciones']"
    table-class="admin-flight-list-table" :empty="!rows.length" :loading="loading" :error="error"
    :empty-message="criteria ? 'No hay vuelos que coincidan con la búsqueda.' : 'Busca por ruta y fecha o programa un vuelo.'"
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 9.2%"><col style="width: 11.7%"><col style="width: 10.6%"><col style="width: 15%"><col style="width: 11.1%"><col></colgroup>
    </template>
    <tr v-for="flight in rows" :key="flight.id">
      <td>{{ flight.code }}</td><td>{{ flight.origin }}-{{ flight.destination }}</td><td>{{ flight.registration ?? '—' }}</td>
      <td>{{ fechaVuelo(flight.departure, false) }}</td><td>{{ estadoVuelo(flight.state) }}</td>
      <td><RouterLink class="admin-button compact" :to="{ name: 'admin-vuelo-detalle', params: { id: flight.id }, query: consultaCriterios(criteria) }">Ver detalle</RouterLink></td>
    </tr>
  </TablaAdministracion>
  <DialogoCriteriosVuelo :open="finder" :initial="criteria" @dismiss="finder = false" @select="select" />
</template>
