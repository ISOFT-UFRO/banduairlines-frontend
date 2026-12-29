<script setup lang="ts">
import { computed, ref, shallowRef, watch, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BotonBorrarFiltros from '../../components/administracion/BotonBorrarFiltros.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import DialogoEliminar from '../../components/administracion/DialogoEliminar.vue'
import SelectorVuelo from '../../components/administracion/SelectorVuelo.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion } from '../../services/administracion/api'
import { formatoMoneda } from '../../services/administracion/catalogos'
import {
  clasesCabina, eliminarTarifa, vueloDesdeConsulta, etiquetaVuelo, consultaVuelo, listarTarifas, listarPacks, interpretarClaseCabina,
  type SeleccionVuelo, type Tarifa,
} from '../../services/administracion/tarifas'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const flight = computed(() => vueloDesdeConsulta(route.query.vuelo, route.query.codigo))
const showPicker = ref(false)
const search = ref('')
const cabin = ref(interpretarClaseCabina(route.query.clase))
const packFilter = ref<number | ''>('')
const notice = computed(() => route.query.guardada === '1')
const target = shallowRef<Tarifa>()
const didRemove = ref(false)
const { data: packs } = usarDatosAdministracion(listarPacks)
const { data: fares, loading, error, refresh } = usarDatosAdministracion(signal =>
  flight.value ? listarTarifas(flight.value.id, cabin.value, signal) : undefined,
)
watch(() => route.query.clase, value => { cabin.value = interpretarClaseCabina(value) })

function listQuery(selection = flight.value) {
  return { ...consultaVuelo(selection), ...(cabin.value ? { clase: cabin.value } : {}) }
}

const packOptions = computed(() => {
  const options = new Map(packs.value?.map(pack => [pack.id, pack.nombre]))
  for (const fare of fares.value ?? []) options.set(fare.packId, fare.nombrePack)
  return options
})

const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return (fares.value ?? []).filter(fare =>
    (!packFilter.value || fare.packId === packFilter.value)
    && [fare.nombrePack, clasesCabina[fare.claseCabina], flight.value ? etiquetaVuelo(flight.value) : '', String(fare.vueloId)]
      .some(value => value.toLocaleLowerCase('es-CL').includes(term)),
  )
})

function selectFlight(selection: SeleccionVuelo) {
  showPicker.value = false
  search.value = ''
  packFilter.value = ''
  void router.replace({ query: listQuery(selection) })
}

function removed() {
  target.value = undefined
  didRemove.value = true
  refresh()
}

function dismissNotice() {
  void router.replace({ query: listQuery() })
}

function seatSelection(packId: number): string {
  const pack = packs.value?.find(item => item.id === packId)
  return pack ? (pack.incluyeSeleccionAsiento ? 'Sí' : 'No') : '—'
}

function clearFilters() {
  search.value = packFilter.value = cabin.value = ''
}
</script>

<template>
  <EncabezadoPagina title="Tarifas" subtitle="Asigna precios por vuelo, clase de cabina y pack.">
    <div class="admin-row-actions admin-toolbar-wrap">
      <RouterLink v-if="router.hasRoute('admin-packs')" class="admin-button" :to="{ name: 'admin-packs', query: listQuery() }">Ver packs</RouterLink>
      <RouterLink class="admin-button primary" :to="{ name: 'admin-tarifa-nueva', query: listQuery() }">Crear tarifa</RouterLink>
    </div>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <button class="admin-button" type="button" @click="sesionAdministracion ? showPicker = true : emit('request-login')">
      {{ flight ? etiquetaVuelo(flight) : 'Seleccionar vuelo' }}
    </button>
    <BuscadorAdministracion v-model="search" label="Buscar vuelo o tarifa" />
    <select v-model="packFilter" class="admin-button admin-filter" aria-label="Filtrar por pack" :disabled="!flight">
      <option value="">Todos los packs</option>
      <option v-for="[id, name] in packOptions" :key="id" :value="id">Pack {{ name }}</option>
    </select>
    <select v-model="cabin" class="admin-button admin-filter" aria-label="Filtrar por clase de cabina" :disabled="!flight">
      <option value="">Todas las cabinas</option>
      <option v-for="(label, value) in clasesCabina" :key="value" :value="value">Cabina {{ label }}</option>
    </select>
    <BotonBorrarFiltros :active="!!(search || packFilter || cabin)" @clear="clearFilters" />
  </div>

  <AvisoAdministracion v-if="notice" title="Tarifa guardada" @dismiss="dismissNotice" />
  <AvisoAdministracion v-if="didRemove" title="Tarifa eliminada" @dismiss="didRemove = false" />

  <TablaAdministracion label="Tarifas" :headers="['Vuelo', 'Clase', 'Pack', 'Precio', 'Selección asiento', 'Acciones']"
    table-class="admin-fare-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
    :empty-message="flight ? 'No hay tarifas que coincidan con la búsqueda.' : 'Selecciona un vuelo para consultar sus tarifas.'"
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 9.2%"><col style="width: 13.7%"><col style="width: 10%"><col style="width: 11.2%"><col style="width: 14.3%"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="fare in filasVisibles" :key="fare.id">
        <td>{{ flight ? etiquetaVuelo(flight) : fare.vueloId }}</td>
        <td>{{ clasesCabina[fare.claseCabina] }}</td>
        <td>{{ fare.nombrePack }}</td>
        <td>{{ formatoMoneda.format(fare.precio) }}</td>
        <td>{{ seatSelection(fare.packId) }}</td>
        <td>
          <div class="admin-row-actions">
            <RouterLink class="admin-button compact" :to="{ name: 'admin-tarifa-editar', params: { vueloId: fare.vueloId, id: fare.id }, query: listQuery() }">Editar</RouterLink>
            <button type="button" class="admin-button danger compact" @click="target = fare">Eliminar</button>
          </div>
        </td>
      </tr>
    </template>
  </TablaAdministracion>

  <DialogoEliminar :open="!!target" title="Eliminar tarifa" :remove="() => eliminarTarifa(target!.vueloId, target!.id)"
    @dismiss="target = undefined" @removed="removed">
    <p v-if="target">Se eliminará la tarifa {{ target.nombrePack }} en {{ clasesCabina[target.claseCabina] }}. Esta acción no se puede deshacer.</p>
  </DialogoEliminar>
  <SelectorVuelo :open="showPicker" @dismiss="showPicker = false" @select="selectFlight" />
</template>
