<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { listarAeropuertos } from '../../services/administracion/rutas'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const createdCode = computed(() => typeof route.query.registrado === 'string' ? route.query.registrado : '')
const search = ref('')
const country = ref('')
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
</script>

<template>
  <EncabezadoPagina title="Aeropuertos" subtitle="Mantén los aeropuertos disponibles para crear rutas.">
    <RouterLink class="admin-button primary" :to="{ name: 'admin-aeropuerto-nuevo' }">Registrar aeropuerto</RouterLink>
  </EncabezadoPagina>

  <div class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar por código, nombre o ciudad" />
    <select v-model="country" class="admin-button admin-filter" aria-label="Filtrar por país">
      <option value="">País</option>
      <option v-for="item in countries" :key="item">{{ item }}</option>
    </select>
  </div>

  <AvisoAdministracion v-if="createdCode" title="Aeropuerto guardado" :message="createdCode" @dismiss="router.replace({ query: {} })" />
  <TablaAdministracion label="Aeropuertos" :headers="['IATA', 'Nombre', 'Ciudad', 'País', 'Acciones']"
    table-class="admin-airport-table" :empty="!rows.length" :loading="loading" :error="error"
    empty-message="No hay aeropuertos que coincidan con la búsqueda."
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 8.6%"><col style="width: 20.9%"><col style="width: 13.7%"><col style="width: 11.2%"><col></colgroup>
    </template>
    <tr v-for="airport in rows" :key="airport.id">
      <td>{{ airport.codigoIata }}</td><td>{{ airport.nombre }}</td><td>{{ airport.ciudad }}</td><td>{{ airport.pais ?? '—' }}</td>
      <td>
        <div class="admin-row-actions admin-toolbar-wrap">
          <button type="button" class="admin-button compact" disabled title="La API aún no permite editar aeropuertos">Editar</button>
          <button type="button" class="admin-button danger compact" disabled title="La API aún no permite eliminar aeropuertos">Eliminar</button>
        </div>
      </td>
    </tr>
  </TablaAdministracion>
</template>
