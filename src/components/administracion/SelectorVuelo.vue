<script setup lang="ts">
import { computed, ref, watch, useTemplateRef } from 'vue'
import DialogoAdministracion from './DialogoAdministracion.vue'
import BuscadorAdministracion from './BuscadorAdministracion.vue'
import TablaAdministracion from './TablaAdministracion.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { fechaHoraLocalActual } from '../../services/administracion/catalogos'
import { estadoVuelo, fechaVuelo, listarVuelos, type VueloProgramado } from '../../services/administracion/vuelos'
import type { SeleccionVuelo } from '../../services/administracion/tarifas'

const props = defineProps<{ open: boolean }>()
const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ dismiss: []; select: [flight: SeleccionVuelo] }>()
const search = ref('')
const { data: flights, loading, error, refresh } = usarDatosAdministracion(signal => props.open ? listarVuelos(signal) : undefined)

watch(() => props.open, () => { search.value = '' })

const flightPath = (flight: VueloProgramado) => flight.origenCodigoIata + ' → ' + flight.destinoCodigoIata

// Primero los próximos, del más cercano al más lejano; después los pasados, del más reciente al más antiguo.
const sorted = computed(() => {
  const now = fechaHoraLocalActual()
  const list = [...(flights.value ?? [])].sort((left, right) => left.salidaProgramada.localeCompare(right.salidaProgramada))
  return [...list.filter(item => item.salidaProgramada >= now), ...list.filter(item => item.salidaProgramada < now).reverse()]
})
const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return sorted.value.filter(item =>
    [item.codigoVuelo, flightPath(item), fechaVuelo(item.salidaProgramada)]
      .some(value => value.toLocaleLowerCase('es-CL').includes(term)),
  )
})
</script>

<template>
  <DialogoAdministracion :open="open" title="Seleccionar vuelo" class="admin-flight-picker" @dismiss="emit('dismiss')">
    <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
      <BuscadorAdministracion v-model="search" label="Buscar por código, ruta o fecha" />
    </div>
    <TablaAdministracion class="picker-flights" label="Vuelos disponibles" :headers="['Código', 'Ruta', 'Salida', 'Estado', 'Acción']"
      table-class="picker-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
      :empty-message="flights?.length ? 'No hay vuelos que coincidan con la búsqueda.' : 'Todavía no hay vuelos programados.'"
      @retry="refresh">
      <template #default="{ filasVisibles }">
        <tr v-for="flight in filasVisibles" :key="flight.id">
          <td>{{ flight.codigoVuelo }}</td><td>{{ flightPath(flight) }}</td>
          <td>{{ fechaVuelo(flight.salidaProgramada) }}</td><td>{{ estadoVuelo(flight.estado) }}</td>
          <td>
            <button type="button" class="admin-button compact" :aria-label="'Seleccionar vuelo ' + flight.codigoVuelo"
              @click="emit('select', { id: flight.id, code: flight.codigoVuelo })">Seleccionar</button>
          </td>
        </tr>
      </template>
    </TablaAdministracion>
  </DialogoAdministracion>
</template>

<style scoped>
.picker-flights { min-width: 0; }
.picker-flights :deep(.admin-table-scroll) { max-height: min(420px, 50vh); overflow: auto; }
.picker-flights :deep(.picker-table) { min-width: 680px; }
.picker-flights :deep(th) { position: sticky; top: 0; }
</style>
