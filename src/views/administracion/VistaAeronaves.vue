<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ConsultaAeronave from '../../components/administracion/ConsultaAeronave.vue'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion } from '../../services/administracion/api'
import { aeronavesConocidas, recuperarAeronavesRecientes } from '../../services/administracion/aeronaves'
import { validarId } from '../../services/administracion/tarifas'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const search = ref('')
const model = ref('')
const showLookup = ref(false)
const { loading, error, refresh } = usarDatosAdministracion(recuperarAeronavesRecientes)
const notice = computed(() => route.query.guardada === '1')
const createdId = computed(() => validarId(route.query.registro))
const models = computed(() => [...new Set(aeronavesConocidas.value.map(item => item.modelo))].sort())
const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return aeronavesConocidas.value.filter(item =>
    (!model.value || item.modelo === model.value)
    && (item.modelo + ' ' + item.matricula).toLocaleLowerCase('es-CL').includes(term),
  )
})

function selectAircraft() {
  showLookup.value = false
  search.value = ''
  model.value = ''
}

function openLookup() {
  if (!sesionAdministracion.value) {
    emit('request-login')
    return
  }
  showLookup.value = true
}

</script>

<template>
  <EncabezadoPagina title="Aeronaves" subtitle="Consulta las aeronaves registradas y configura su mapa de asientos.">
    <RouterLink class="admin-button primary" :to="{ name: 'admin-aeronave-nueva' }">Registrar aeronave</RouterLink>
  </EncabezadoPagina>

  <div class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar por matrícula o modelo" />
    <select v-model="model" class="admin-button admin-filter" aria-label="Filtrar por modelo">
      <option value="">Todos los modelos</option>
      <option v-for="item in models" :key="item">{{ item }}</option>
    </select>
    <button type="button" class="admin-button" @click="openLookup">Consultar por ID</button>
  </div>
  <AvisoAdministracion v-if="notice" title="Aeronave guardada"
    :message="createdId ? 'ID de aeronave: ' + createdId : undefined" @dismiss="router.replace({ query: {} })" />

  <TablaAdministracion label="Aeronaves" :headers="['Matrícula', 'Modelo', 'Asientos', 'Acciones']"
    table-class="admin-aircraft-table" :empty="!rows.length" :loading="loading" :error="error"
    :empty-message="aeronavesConocidas.length ? 'No hay resultados para esta búsqueda.' : 'Consulta una aeronave por ID o registra una nueva.'"
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 15%"><col style="width: 22%"><col style="width: 11.6%"><col></colgroup>
    </template>
    <tr v-for="item in rows" :key="item.id">
      <td>{{ item.matricula }}</td><td>{{ item.modelo }}</td><td>{{ item.totalAsientos }}</td>
      <td>
        <div class="admin-row-actions">
          <RouterLink :to="{ name: 'admin-aeronave-detalle', params: { id: item.id } }" class="admin-button compact">Ver</RouterLink>
          <button type="button" class="admin-button compact" disabled title="La API no permite editar aeronaves">Editar</button>
          <button type="button" class="admin-button danger compact" disabled title="La API no permite eliminar aeronaves">Eliminar</button>
        </div>
      </td>
    </tr>
  </TablaAdministracion>
  <p class="admin-list-note">El listado reúne las aeronaves consultadas o registradas en esta pestaña.</p>

  <ConsultaAeronave :open="showLookup" @dismiss="showLookup = false" @select="selectAircraft" />
</template>
